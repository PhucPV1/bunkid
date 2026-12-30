import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OutboxEntry } from "./outboxCore";
import { outboxDeps } from "./outboxDeps";
import { listenToLogs } from "./realtime";

type Handler = (payload: Record<string, unknown>) => void;
const db = vi.hoisted(() => ({
  handlers: {} as Record<string, Handler>,
  // The answer of the next write.
  error: null as { message: string } | null,
}));

vi.mock("@/lib/supabase/client", () => {
  const channel = {
    on: (_kind: string, filter: { event: string }, handler: Handler) => {
      db.handlers[filter.event] = handler;
      return channel;
    },
    subscribe: () => channel,
  };
  const answer = async () => ({
    data: [{ id: "a" }],
    error: db.error,
    status: db.error ? 500 : 200,
  });
  const update = {
    eq: () => update,
    select: answer,
  };
  return {
    supabase: () => ({
      channel: () => channel,
      from: () => ({ upsert: answer, update: () => update }),
      rpc: answer,
    }),
  };
});

const entry = (op: OutboxEntry["op"], rowId: string): OutboxEntry => ({
  id: `entry-${rowId}`,
  table: "logs",
  op,
  rowId,
  babyId: "b1",
  userId: "u1",
  row: { type: "bath", started_at: "2026-12-26T03:00:00Z", details: {} },
  createdAt: 1,
  attempts: 0,
});
const send = (op: OutboxEntry["op"], rowId: string) =>
  outboxDeps().send(entry(op, rowId));

let refreshed: string[] = [];
beforeEach(() => {
  db.error = null;
  refreshed = [];
  const queryClient = new QueryClient();
  queryClient.setQueryData(["logs", "b1"], [{ id: "seen" }]);
  vi.spyOn(queryClient, "invalidateQueries").mockImplementation(
    async (filters) => {
      refreshed.push(String(filters?.queryKey?.[0]));
    },
  );
  listenToLogs(queryClient, "b1");
});
const event = (kind: "INSERT" | "UPDATE", id?: string) =>
  db.handlers[kind]({ new: id ? { id } : {}, old: {} });
// Spec 2026-12-30 R28: the day of the first meal is loaded again with them.
const BOTH = ["logs", "first-log", "first-solids"];

// Spec 2026-12-26 (tăng tốc) R16–R18 (T9).
describe("listenToLogs", () => {
  it.each([
    ["insert", "INSERT"],
    ["update", "UPDATE"],
    ["stop", "UPDATE"],
  ] as const)(
    "R16: the echo of this phone's own %s loads nothing, the next change of that row does",
    async (op, kind) => {
      await send(op, `own-${op}`);
      event(kind, `own-${op}`);
      expect(refreshed).toEqual([]);
      event("UPDATE", `own-${op}`);
      expect(refreshed).toEqual(BOTH);
    },
  );

  it("R17: after a write that failed, a change of that row loads the lists", async () => {
    db.error = { message: "down" };
    expect((await send("insert", "lost")).ok).toBe(false);
    event("INSERT", "lost");
    expect(refreshed).toEqual(BOTH);
  });

  it("R18: a change made on another phone loads the lists", () => {
    event("INSERT", "theirs");
    expect(refreshed).toEqual(BOTH);
    event("UPDATE");
    expect(refreshed).toEqual([...BOTH, ...BOTH]);
  });

  it("R18: a delete loads the lists only for a row some list shows", () => {
    db.handlers.DELETE({ old: { id: "unknown" } });
    expect(refreshed).toEqual([]);
    db.handlers.DELETE({ old: { id: "seen" } });
    expect(refreshed).toEqual(BOTH);
  });

  it("B2a C9: a change made on another phone loads the three keys of this baby, in this order", () => {
    const queryClient = new QueryClient();
    const keys: unknown[] = [];
    vi.spyOn(queryClient, "invalidateQueries").mockImplementation(
      async (filters) => {
        keys.push(filters?.queryKey);
      },
    );
    // The newest listener takes the place of the one beforeEach set up.
    listenToLogs(queryClient, "b1");
    event("INSERT", "theirs");
    expect(keys).toEqual([
      ["logs", "b1"],
      ["first-log", "b1"],
      ["first-solids", "b1"],
    ]);
    expect(refreshed).toEqual([]);
  });
});
