import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import {
  fetchFirstSolidsAt,
  fetchWeaningLogs,
  firstSolidsKey,
  useFirstSolidsAt,
  useWeaningLogs,
  weaningLogsKey,
} from "./weaning";

type Result = { data: unknown; error: unknown };

// A stand-in for the Supabase client: every builder call is recorded, and each
// awaited request takes the next prepared page.
const db = vi.hoisted(() => ({
  calls: [] as unknown[][],
  pages: [] as Result[],
}));
const withPending = vi.hoisted(() =>
  vi.fn(
    async (
      _babyId: string,
      rows: unknown[],
      _keep: (row: { type: string }) => boolean,
    ) => rows,
  ),
);

vi.mock("@/lib/supabase/client", () => ({
  supabase: () => ({
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      for (const name of ["select", "eq", "in", "order", "range", "limit"])
        chain[name] = (...args: unknown[]) => {
          db.calls.push([table, name, ...args]);
          return chain;
        };
      chain.then = (resolve: (value: Result) => void) =>
        resolve(db.pages.shift() ?? { data: [], error: null });
      return chain;
    },
  }),
}));
// Each hook hands back the options it was given.
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: unknown) => options,
  useInfiniteQuery: (options: unknown) => options,
  useMutation: (options: unknown) => options,
  useQueryClient: () => ({}),
}));
vi.mock("./outbox", () => ({ enqueueLogChange: vi.fn(), withPending }));

const rows = (count: number, prefix: string) =>
  Array.from({ length: count }, (_, i) => ({
    id: `${prefix}${i}`,
    type: "solids",
    started_at: "2026-12-20T02:00:00.000Z",
  })) as LogRow[];
const page = (data: unknown): Result => ({ data, error: null });
const ERROR = { code: "42501", message: "denied" };
// What one read of the whole-life list asks the server.
const LIST_CALLS = [
  ["logs", "select", "*"],
  ["logs", "eq", "baby_id", "b1"],
  ["logs", "in", "type", ["solids", "reaction"]],
  ["logs", "order", "started_at", { ascending: true }],
  ["logs", "order", "id"],
  ["logs", "range", 0, 999],
];

beforeEach(() => {
  db.calls = [];
  db.pages = [];
  withPending.mockClear();
});

// Spec 2026-12-30 R18: every solids and reaction log of the baby.
describe("fetchWeaningLogs", () => {
  it("B2a C1: one short page: the baby's solids and reaction logs, oldest first then id, rows 0–999", async () => {
    db.pages = [page(rows(2, "a"))];
    const result = await fetchWeaningLogs("b1");
    expect(result.map((row) => row.id)).toEqual(["a0", "a1"]);
    expect(db.calls).toEqual(LIST_CALLS);
  });

  it("B2a C2: reads on while a page comes back full", async () => {
    db.pages = [page(rows(1000, "a")), page(rows(3, "b"))];
    const result = await fetchWeaningLogs("b1");
    expect(result).toHaveLength(1003);
    expect(result[1002].id).toBe("b2");
    expect(
      db.calls
        .filter((call) => call[1] === "range")
        .map((call) => call.slice(2)),
    ).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
  });

  it("B2a C3: throws the server's error, also on a later page", async () => {
    db.pages = [page(rows(1000, "a")), { data: null, error: ERROR }];
    await expect(fetchWeaningLogs("b1")).rejects.toBe(ERROR);
  });

  it("B2a C4: the unsent solids and reaction logs of this device are laid over, and no other type", async () => {
    db.pages = [page(rows(1, "a"))];
    await fetchWeaningLogs("b1");
    expect(withPending).toHaveBeenCalledTimes(1);
    const [babyId, passed, keep] = withPending.mock.calls[0];
    expect(babyId).toBe("b1");
    expect(passed).toEqual(rows(1, "a"));
    expect(keep({ type: "solids" })).toBe(true);
    expect(keep({ type: "reaction" })).toBe(true);
    expect(keep({ type: "bottle" })).toBe(false);
    expect(keep({ type: "water" })).toBe(false);
  });
});

// Spec 2026-12-30 R28: when the baby's first meal started.
describe("fetchFirstSolidsAt", () => {
  it("B2a C5: the start of the earliest solids log, null when there is none, and the server's error", async () => {
    db.pages = [
      page([{ started_at: "2026-12-20T02:00:00.000Z" }]),
      page([]),
      { data: null, error: ERROR },
    ];
    expect(await fetchFirstSolidsAt("b1")).toBe("2026-12-20T02:00:00.000Z");
    expect(db.calls).toEqual([
      ["logs", "select", "started_at"],
      ["logs", "eq", "baby_id", "b1"],
      ["logs", "eq", "type", "solids"],
      ["logs", "order", "started_at", { ascending: true }],
      ["logs", "limit", 1],
    ]);
    expect(await fetchFirstSolidsAt("b1")).toBeNull();
    await expect(fetchFirstSolidsAt("b1")).rejects.toBe(ERROR);
    // Not laid over the outbox: an unsent meal is counted where the day is used.
    expect(withPending).not.toHaveBeenCalled();
  });
});

type QueryOptions = {
  queryKey: unknown[];
  queryFn: () => Promise<unknown>;
  enabled: boolean;
  staleTime?: number;
};

describe("the two hooks", () => {
  it("B2a C6: useWeaningLogs keys the list under the baby's logs and reads through fetchWeaningLogs", async () => {
    const on = useWeaningLogs("b1", true) as unknown as QueryOptions;
    expect(on.queryKey).toEqual(["logs", "b1", "weaning"]);
    expect(weaningLogsKey("b1")).toEqual(["logs", "b1", "weaning"]);
    expect(on.enabled).toBe(true);
    // No staleTime: the list is read again each time the sheet opens.
    expect(on.staleTime).toBeUndefined();
    const off = useWeaningLogs("b1", false) as unknown as QueryOptions;
    expect(off.enabled).toBe(false);
    db.pages = [page(rows(2, "a"))];
    expect(await on.queryFn()).toHaveLength(2);
    expect(db.calls).toEqual(LIST_CALLS);
  });

  it("B2a C7: useFirstSolidsAt has its own key, and stays fresh for ten minutes", () => {
    const on = useFirstSolidsAt("b1", true) as unknown as QueryOptions;
    expect(on.queryKey).toEqual(["first-solids", "b1"]);
    expect(firstSolidsKey("b1")).toEqual(["first-solids", "b1"]);
    expect(on.enabled).toBe(true);
    expect(on.staleTime).toBe(600_000);
    const off = useFirstSolidsAt("b1", false) as unknown as QueryOptions;
    expect(off.enabled).toBe(false);
  });
});
