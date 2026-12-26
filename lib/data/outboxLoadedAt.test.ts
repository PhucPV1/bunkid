import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import { enqueueLogChange } from "./outbox";
import type { OutboxEntry } from "./outboxCore";

const store = vi.hoisted(() => ({ entries: [] as OutboxEntry[] }));
vi.mock("./localDb", () => ({
  localDb: () => ({
    outbox: {
      add: async (entry: OutboxEntry) => {
        store.entries.push(entry);
      },
      orderBy: () => ({ last: async () => store.entries.at(-1) }),
    },
  }),
}));

const NOW = new Date("2026-12-26T03:00:00.000Z");
const RECENT = ["logs", "b1"];
const RANGE = ["logs", "b1", "range", "2026-12-01T17:00:00.000Z", "open"];
const HISTORY = ["logs", "b1", "history"];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  store.entries = [];
});
afterEach(() => vi.useRealTimers());

// Spec 2026-12-26 (tăng tốc) R13 (T7): R11 throws lists away by the time they
// were last loaded, so a tap must not make them look freshly loaded.
describe("a queued change and the time a list was loaded", () => {
  it("shows the change in every list and leaves the time alone", async () => {
    const queryClient = new QueryClient();
    const loaded = (daysAgo: number) => NOW.getTime() - daysAgo * 86_400_000;
    queryClient.setQueryData(RECENT, [], { updatedAt: loaded(1) });
    queryClient.setQueryData(RANGE, [], { updatedAt: loaded(9) });
    queryClient.setQueryData(
      HISTORY,
      { pages: [[], []], pageParams: [0, 1] },
      { updatedAt: loaded(3) },
    );
    await enqueueLogChange(queryClient, {
      op: "insert",
      rowId: "new",
      babyId: "b1",
      userId: "u1",
      row: {
        type: "bath",
        started_at: NOW.toISOString(),
        ended_at: NOW.toISOString(),
        details: {},
      },
    });
    const at = (key: string[]) => queryClient.getQueryState(key)?.dataUpdatedAt;
    expect([at(RECENT), at(RANGE), at(HISTORY)]).toEqual([
      loaded(1),
      loaded(9),
      loaded(3),
    ]);
    for (const key of [RECENT, RANGE])
      expect(
        queryClient.getQueryData<LogRow[]>(key)?.map((row) => row.id),
      ).toEqual(["new"]);
    expect(
      queryClient
        .getQueryData<{ pages: LogRow[][] }>(HISTORY)
        ?.pages.map((page) => page.map((row) => row.id)),
    ).toEqual([["new"], []]);
    queryClient.clear();
  });

  it("a list that is still loading for the first time stays without data", async () => {
    const queryClient = new QueryClient();
    queryClient.getQueryCache().build(queryClient, { queryKey: RECENT });
    await enqueueLogChange(queryClient, {
      op: "delete",
      rowId: "a",
      babyId: "b1",
      userId: "u1",
      row: null,
    });
    expect(queryClient.getQueryState(RECENT)?.status).toBe("pending");
    queryClient.clear();
  });
});
