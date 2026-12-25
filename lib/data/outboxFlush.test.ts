import { describe, expect, it, vi } from "vitest";
import type { OutboxEntry } from "./outboxCore";
import { flushOutbox, type FlushDeps, type SendOutcome } from "./outboxFlush";

const entry = (id: string, createdAt: number): OutboxEntry => ({
  id,
  table: "logs",
  op: "insert",
  rowId: `row-${id}`,
  babyId: "b1",
  userId: "u1",
  row: {},
  createdAt,
  attempts: 0,
});

// The clock of a flush, in epoch ms.
const NOW = 1_000_000;

function deps(
  outcomes: Record<string, SendOutcome>,
  over: Partial<FlushDeps> = {},
  queue: OutboxEntry[] = [entry("1", 1), entry("2", 2), entry("3", 3)],
) {
  const d = {
    currentUserId: async () => "u1",
    now: () => NOW,
    pending: async () => queue,
    send: vi.fn(
      async (e: OutboxEntry) => outcomes[e.id] ?? { ok: true as const },
    ),
    remove: vi.fn(async () => undefined),
    bumpAttempts: vi.fn(async () => undefined),
    refreshSession: vi.fn(async () => true),
    onDropped: vi.fn(),
    onSignedOut: vi.fn(),
    ...over,
  };
  return d;
}

describe("flushOutbox (spec §9)", () => {
  it("sends everything oldest first", async () => {
    const d = deps({});
    expect(await flushOutbox(d)).toEqual({
      sent: 3,
      dropped: 0,
      blocked: false,
    });
    expect(vi.mocked(d.send).mock.calls.map(([e]) => e.id)).toEqual([
      "1",
      "2",
      "3",
    ]);
    expect(d.remove).toHaveBeenCalledTimes(3);
  });

  it("does nothing without a signed-in user", async () => {
    const d = deps({}, { currentUserId: async () => null });
    expect(await flushOutbox(d)).toEqual({
      sent: 0,
      dropped: 0,
      blocked: false,
    });
    expect(d.send).not.toHaveBeenCalled();
  });

  it("drops a permanent error, reports it and keeps going", async () => {
    const d = deps({
      "2": { ok: false, failure: { status: 409, code: "23505", message: "" } },
    });
    expect(await flushOutbox(d)).toEqual({
      sent: 2,
      dropped: 1,
      blocked: false,
    });
    expect(d.onDropped).toHaveBeenCalledWith(
      expect.objectContaining({ id: "2" }),
      "Đã có người bắt đầu trước",
    );
  });

  it("stops at the first temporary error and keeps the rest", async () => {
    const d = deps({
      "2": {
        ok: false,
        failure: { status: 0, code: null, message: "Failed to fetch" },
      },
    });
    expect(await flushOutbox(d)).toEqual({
      sent: 1,
      dropped: 0,
      blocked: true,
    });
    expect(d.send).toHaveBeenCalledTimes(2);
    expect(d.bumpAttempts).toHaveBeenCalledWith("2");
    expect(d.remove).toHaveBeenCalledTimes(1);
  });

  it("on 401 refreshes the session; if that fails it signs out but keeps the outbox", async () => {
    const expired = {
      ok: false as const,
      failure: { status: 401, code: "PGRST303", message: "" },
    };
    const ok = deps({ "1": expired });
    expect(await flushOutbox(ok)).toEqual({
      sent: 0,
      dropped: 0,
      blocked: true,
    });
    expect(ok.refreshSession).toHaveBeenCalled();
    expect(ok.onSignedOut).not.toHaveBeenCalled();

    const failed = deps(
      { "1": expired },
      { refreshSession: vi.fn(async () => false) },
    );
    await flushOutbox(failed);
    expect(failed.onSignedOut).toHaveBeenCalled();
    expect(failed.remove).not.toHaveBeenCalled();
  });

  it("quietly drops later changes to a row whose insert was refused", async () => {
    const stop: OutboxEntry = { ...entry("2", 2), op: "stop", rowId: "row-1" };
    const d = deps(
      {
        "1": {
          ok: false,
          failure: { status: 409, code: "23505", message: "" },
        },
      },
      {},
      [entry("1", 1), stop, entry("3", 3)],
    );
    expect(await flushOutbox(d)).toEqual({
      sent: 1,
      dropped: 2,
      blocked: false,
    });
    expect(vi.mocked(d.send).mock.calls.map(([e]) => e.id)).toEqual(["1", "3"]);
    expect(d.onDropped).toHaveBeenCalledTimes(1);
  });
});

// Spec 2026-12-24 (lần 2) R75, R84 (T19): a delete the user can still take
// back waits in the outbox with a time before which it is not sent.
describe("flushOutbox and a held entry", () => {
  const held = (id: string, createdAt: number, holdUntil: number) =>
    ({
      ...entry(id, createdAt),
      op: "delete",
      row: null,
      holdUntil,
    }) satisfies OutboxEntry;
  const sentIds = (d: ReturnType<typeof deps>) =>
    vi.mocked(d.send).mock.calls.map(([e]) => e.id);

  it("R75: leaves it alone before its time and still sends the entries around it", async () => {
    const d = deps({}, {}, [
      entry("1", 1),
      held("2", 2, NOW + 5000),
      entry("3", 3),
    ]);
    expect(await flushOutbox(d)).toEqual({
      sent: 2,
      dropped: 0,
      blocked: false,
      heldUntil: NOW + 5000,
    });
    expect(sentIds(d)).toEqual(["1", "3"]);
    expect(vi.mocked(d.remove).mock.calls).toEqual([["1"], ["3"]]);
    expect(d.bumpAttempts).not.toHaveBeenCalled();
    expect(d.onDropped).not.toHaveBeenCalled();
  });

  it("R75: says when the earliest hold ends, so a flush can be asked for then", async () => {
    const d = deps({}, {}, [
      held("1", 1, NOW + 4000),
      held("2", 2, NOW + 1),
      held("3", 3, NOW + 9000),
    ]);
    expect(await flushOutbox(d)).toEqual({
      sent: 0,
      dropped: 0,
      blocked: false,
      heldUntil: NOW + 1,
    });
    expect(d.send).not.toHaveBeenCalled();
  });

  it("R84: sends it once its time has come, from that very millisecond", async () => {
    const d = deps({}, {}, [held("1", 1, NOW), held("2", 2, NOW - 60_000)]);
    const result = await flushOutbox(d);
    expect(result).toEqual({ sent: 2, dropped: 0, blocked: false });
    expect("heldUntil" in result).toBe(false);
    expect(sentIds(d)).toEqual(["1", "2"]);
  });

  it("R84: an entry read back from the device keeps its hold; one saved without the field is not held", async () => {
    const stored = (e: OutboxEntry) => JSON.parse(JSON.stringify(e));
    const queue = [stored(held("1", 1, NOW + 5000)), stored(entry("2", 2))];
    expect("holdUntil" in queue[1]).toBe(false);
    const early = deps({}, {}, queue);
    expect(await flushOutbox(early)).toMatchObject({
      sent: 1,
      heldUntil: NOW + 5000,
    });
    expect(sentIds(early)).toEqual(["2"]);
    // The app was closed during the hold and opened again later.
    const late = deps({}, { now: () => NOW + 5000 }, [queue[0]]);
    expect(await flushOutbox(late)).toEqual({
      sent: 1,
      dropped: 0,
      blocked: false,
    });
    expect(sentIds(late)).toEqual(["1"]);
  });

  it("R76: reads the clock once, before the queue, so an entry found held stays held for the whole flush", async () => {
    const order: string[] = [];
    let clock = NOW;
    const d = deps(
      {},
      {
        now: () => {
          order.push("now");
          return clock;
        },
        pending: async () => {
          order.push("pending");
          // The hold ends while the queue is being read and sent.
          clock = NOW + 6000;
          return [held("1", 1, NOW + 5000), entry("2", 2)];
        },
      },
    );
    expect(await flushOutbox(d)).toMatchObject({
      sent: 1,
      heldUntil: NOW + 5000,
    });
    expect(order).toEqual(["now", "pending"]);
    expect(sentIds(d)).toEqual(["2"]);
  });

  it("a temporary error before it still stops the flush; nothing is said about the hold", async () => {
    const d = deps(
      {
        "1": {
          ok: false,
          failure: { status: 0, code: null, message: "Failed to fetch" },
        },
      },
      {},
      [entry("1", 1), held("2", 2, NOW + 5000)],
    );
    expect(await flushOutbox(d)).toEqual({
      sent: 0,
      dropped: 0,
      blocked: true,
    });
  });
});
