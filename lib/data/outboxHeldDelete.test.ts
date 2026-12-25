import {
  onlineManager,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import {
  cancelHeldDelete,
  DELETE_HOLD_MS,
  enqueueHeldDelete,
  enqueueLogChange,
  releaseHold,
  withPending,
} from "./outbox";
import { isHeld, type OutboxEntry } from "./outboxCore";
import { flushRequests } from "./outboxEvents";

// A stand-in for the device's IndexedDB outbox table. Its transaction runs
// the work in one go, as IndexedDB does for one "rw" transaction.
const store = vi.hoisted(() => ({ entries: [] as OutboxEntry[] }));

vi.mock("./localDb", () => {
  const outbox = {
    add: async (entry: OutboxEntry) => {
      store.entries.push(entry);
    },
    get: async (id: string) => store.entries.find((entry) => entry.id === id),
    delete: async (id: string) => {
      store.entries = store.entries.filter((entry) => entry.id !== id);
    },
    orderBy: () => ({ last: async () => store.entries.at(-1) }),
    where: (field: keyof OutboxEntry) => ({
      equals: (value: unknown) => ({
        toArray: async () =>
          store.entries.filter((entry) => entry[field] === value),
        modify: async (change: (entry: OutboxEntry) => void) => {
          for (const entry of store.entries)
            if (entry[field] === value) change(entry);
        },
      }),
    }),
  };
  return {
    localDb: () => ({
      outbox,
      transaction: async <T>(
        _mode: string,
        _table: unknown,
        work: () => Promise<T>,
      ) => work(),
    }),
  };
});

const NOW = new Date("2026-12-24T08:00:00.000Z");
const log = (id: string, start: string): LogRow => ({
  id,
  baby_id: "b1",
  type: "diaper",
  started_at: start,
  ended_at: start,
  details: { wet: true, dirty: false },
  note: null,
  created_by: "u2",
  created_at: start,
  updated_at: start,
});
const a = log("a", "2026-12-24T07:00:00.000Z");
const b = log("b", "2026-12-24T06:00:00.000Z");
const c = log("c", "2026-12-24T07:30:00.000Z");
const old = log("o", "2026-12-10T06:00:00.000Z");
const RECENT = ["logs", "b1"];
const HISTORY = ["logs", "b1", "history"];
const OTHER_BABY = ["logs", "b2"];
const pages = (...of: LogRow[][]) => ({
  pages: of,
  pageParams: of.map((_, i) => i),
});

// A cache with the row in the home list and on the first page of Nhật ký.
function cache() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(RECENT, [a, b]);
  queryClient.setQueryData(HISTORY, pages([a, b], [old]));
  queryClient.setQueryData(OTHER_BABY, [a]);
  return queryClient;
}
const ids = (queryClient: QueryClient, key: string[]) =>
  queryClient.getQueryData<LogRow[]>(key)?.map((row) => row.id);
const pageIds = (queryClient: QueryClient) =>
  queryClient
    .getQueryData<{ pages: LogRow[][] }>(HISTORY)
    ?.pages.map((page) => page.map((row) => row.id));
const hold = (queryClient: QueryClient) =>
  enqueueHeldDelete(queryClient, { rowId: "a", babyId: "b1", userId: "u1" });

let flushed = vi.fn();
let stopListening = () => {};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  store.entries = [];
  flushed = vi.fn();
  stopListening = flushRequests.listen(flushed);
});
afterEach(() => {
  stopListening();
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

// Spec 2026-12-24 (lần 2) R74, R75 (T19).
describe("enqueueHeldDelete", () => {
  it("R75: queues a delete that is held for 5 seconds, and asks for a flush", async () => {
    expect(DELETE_HOLD_MS).toBe(5000);
    const held = await hold(cache());
    expect(store.entries).toHaveLength(1);
    expect(store.entries[0]).toMatchObject({
      table: "logs",
      op: "delete",
      rowId: "a",
      babyId: "b1",
      userId: "u1",
      row: null,
      attempts: 0,
      holdUntil: NOW.getTime() + 5000,
    });
    expect(held).toMatchObject({
      entryId: store.entries[0].id,
      babyId: "b1",
      holdUntil: NOW.getTime() + 5000,
    });
    // The flush this asks for is what sets the runner's wake.
    expect(flushed).toHaveBeenCalledOnce();
  });

  it("R74: the row leaves every list of that baby at once; where it was is kept, with the very row", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    expect(ids(queryClient, RECENT)).toEqual(["b"]);
    expect(pageIds(queryClient)).toEqual([["b"], ["o"]]);
    expect(ids(queryClient, OTHER_BABY)).toEqual(["a"]);
    expect(held.places).toEqual([
      { key: RECENT, page: null, row: a },
      { key: HISTORY, page: 0, row: a },
    ]);
    expect(held.places[0].row).toBe(a);
  });

  it("R74: a fresh load while it waits comes back without the row", async () => {
    await hold(cache());
    expect(await withPending("b1", [a, b], () => true)).toEqual([b]);
    // Another baby's lists are not touched by it.
    expect(await withPending("b2", [a, b], () => true)).toEqual([a, b]);
  });

  it("a plain change still queues without a hold", async () => {
    await enqueueLogChange(cache(), {
      op: "delete",
      rowId: "a",
      babyId: "b1",
      userId: "u1",
      row: null,
    });
    expect("holdUntil" in store.entries[0]).toBe(false);
    expect(isHeld(store.entries[0], NOW.getTime())).toBe(false);
  });
});

// R76 (T19).
describe("cancelHeldDelete", () => {
  it("R76: within the hold it takes the entry out; nothing was or will be sent, and no flush is asked for", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    flushed.mockClear();
    vi.setSystemTime(NOW.getTime() + 4999);
    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
    expect(store.entries).toEqual([]);
    expect(flushed).not.toHaveBeenCalled();
  });

  it("R76: the row is back, as it was, in every list it was in, without a word from the server", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
    expect(ids(queryClient, RECENT)).toEqual(["a", "b"]);
    expect(pageIds(queryClient)).toEqual([["a", "b"], ["o"]]);
    // Not a new row: id, created_by, the times and the details are the row's
    // own. (React Query shares structure with what it held, so the object in
    // the list is equal to the row, not the row itself.)
    expect(queryClient.getQueryData<LogRow[]>(RECENT)?.[0]).toEqual(a);
    expect(
      queryClient.getQueryData<{ pages: LogRow[][] }>(HISTORY)?.pages[0][0],
    ).toEqual(a);
    expect(a.created_by).toBe("u2");
    expect(ids(queryClient, OTHER_BABY)).toEqual(["a"]);
    // With the entry gone a fresh load shows the row again.
    expect(await withPending("b1", [a, b], () => true)).toEqual([a, b]);
  });

  // The home list is on screen (it has an observer) and reloads when asked to.
  function onScreen(queryClient: QueryClient) {
    const answers: ((rows: LogRow[]) => void)[] = [];
    const load = vi.fn(
      () => new Promise<LogRow[]>((resolve) => answers.push(resolve)),
    );
    const observer = new QueryObserver<LogRow[]>(queryClient, {
      queryKey: RECENT,
      queryFn: load,
      staleTime: Infinity,
    });
    return { load, answers, leave: observer.subscribe(() => {}) };
  }

  it("R76: with no network the row is back at once, and the reload it asks for waits for the network", async () => {
    const queryClient = cache();
    const screen = onScreen(queryClient);
    const held = await hold(queryClient);
    onlineManager.setOnline(false);
    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(ids(queryClient, RECENT)).toEqual(["a", "b"]);
    expect(screen.load).not.toHaveBeenCalled();
    expect(queryClient.getQueryState(RECENT)?.fetchStatus).toBe("paused");
    screen.leave();
  });

  it("R76: a reload under way when Hoàn tác is pressed cannot bring the list back without the row", async () => {
    const queryClient = cache();
    const screen = onScreen(queryClient);
    const held = await hold(queryClient);
    // A realtime event: a reload starts while the delete still waits.
    void queryClient.invalidateQueries({ queryKey: RECENT });
    await vi.advanceTimersByTimeAsync(0);
    expect(screen.load).toHaveBeenCalledOnce();
    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
    // It answers late, as loaded under the delete: without the row.
    screen.answers[0]([b]);
    await vi.advanceTimersByTimeAsync(0);
    expect(ids(queryClient, RECENT)).toEqual(["a", "b"]);
    // The reload asked for after the row came back is the one that counts.
    expect(screen.load).toHaveBeenCalledTimes(2);
    screen.answers[1]([c, a, b]);
    await vi.advanceTimersByTimeAsync(0);
    expect(ids(queryClient, RECENT)).toEqual(["c", "a", "b"]);
    screen.leave();
  });

  it("R76: a load that came in during the hold gets the row back too, in its place by time", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    // A realtime event reloaded the home list: one new row, and no "a".
    queryClient.setQueryData(RECENT, [c, b]);
    await cancelHeldDelete(queryClient, held);
    expect(ids(queryClient, RECENT)).toEqual(["c", "a", "b"]);
  });

  it("R76: stops the loads under way first, and marks the lists to be loaded anew", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    const order: string[] = [];
    const cancel = vi
      .spyOn(queryClient, "cancelQueries")
      .mockImplementation(async () => {
        order.push(`cancel:${ids(queryClient, RECENT)?.join()}`);
      });
    const invalidate = vi
      .spyOn(queryClient, "invalidateQueries")
      .mockImplementation(async () => {
        order.push(`invalidate:${ids(queryClient, RECENT)?.join()}`);
      });
    await cancelHeldDelete(queryClient, held);
    expect(cancel).toHaveBeenCalledExactlyOnceWith({
      queryKey: ["logs", "b1"],
    });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith({
      queryKey: ["logs", "b1"],
    });
    expect(order).toEqual(["cancel:b", "invalidate:a,b"]);
  });

  it("R76: refuses an entry whose time has come: it stays queued and the row stays hidden", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    vi.setSystemTime(NOW.getTime() + 5000);
    expect(await cancelHeldDelete(queryClient, held)).toBe(false);
    expect(store.entries).toHaveLength(1);
    expect(ids(queryClient, RECENT)).toEqual(["b"]);
    expect(pageIds(queryClient)).toEqual([["b"], ["o"]]);
  });

  it("R76: refuses an entry that was sent already", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    // The flush sent it and took it out of the outbox.
    store.entries = [];
    vi.setSystemTime(NOW.getTime() + 1000);
    expect(await cancelHeldDelete(queryClient, held)).toBe(false);
    expect(ids(queryClient, RECENT)).toEqual(["b"]);
  });

  it("R76: refuses an entry that was let go early, though its first time has not come", async () => {
    const queryClient = cache();
    const held = await hold(queryClient);
    vi.setSystemTime(NOW.getTime() + 1000);
    await releaseHold(held.entryId);
    vi.setSystemTime(NOW.getTime() + 1001);
    expect(await cancelHeldDelete(queryClient, held)).toBe(false);
    expect(store.entries).toHaveLength(1);
  });
});

// R75 (T19): the toast of the delete was replaced before its time.
describe("releaseHold", () => {
  it("R75: the hold ends now, and a flush is asked for", async () => {
    const held = await hold(cache());
    flushed.mockClear();
    vi.setSystemTime(NOW.getTime() + 1200);
    await releaseHold(held.entryId);
    expect(store.entries[0].holdUntil).toBe(NOW.getTime() + 1200);
    expect(isHeld(store.entries[0], NOW.getTime() + 1200)).toBe(false);
    expect(flushed).toHaveBeenCalledOnce();
  });

  it("never makes a hold longer, and does nothing to an entry that is gone", async () => {
    const held = await hold(cache());
    vi.setSystemTime(NOW.getTime() + 9000);
    await releaseHold(held.entryId);
    expect(store.entries[0].holdUntil).toBe(NOW.getTime() + 5000);
    store.entries = [];
    await expect(releaseHold(held.entryId)).resolves.toBeUndefined();
    expect(store.entries).toEqual([]);
  });
});
