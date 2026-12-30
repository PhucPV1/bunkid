import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OwnFoodRow } from "@/lib/supabase/rows";
import { fetchOwnFoods, ownFoodsKey, useOwnFoods } from "./ownFoods";

type Result = { data: unknown; error: unknown };

// A stand-in for the Supabase client: every builder call is recorded, and each
// awaited request takes the next prepared answer.
const db = vi.hoisted(() => ({
  calls: [] as unknown[][],
  answers: [] as Result[],
}));

vi.mock("@/lib/supabase/client", () => ({
  supabase: () => ({
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      for (const name of ["select", "eq", "order", "range", "limit"])
        chain[name] = (...args: unknown[]) => {
          db.calls.push([table, name, ...args]);
          return chain;
        };
      chain.then = (resolve: (value: Result) => void) =>
        resolve(db.answers.shift() ?? { data: [], error: null });
      return chain;
    },
  }),
}));
// Each hook hands back the options it was given.
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: unknown) => options,
}));

const row = (
  id: string,
  name: string,
  groups: string[],
  allergens: string[],
): OwnFoodRow => ({
  id,
  name,
  groups,
  allergens,
  baby_id: "b1",
  created_by: "u1",
  created_at: "2026-12-20T02:00:00.000Z",
  updated_at: "2026-12-20T02:00:00.000Z",
});
// A bought cereal, with its groups written out of order, and a biscuit.
const GOI = row(
  "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01",
  "Bột gói gạo sữa",
  ["protein", "starch"],
  ["milk"],
);
const BANH = row(
  "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02",
  "Bánh ăn dặm",
  ["starch"],
  ["wheat"],
);
const answer = (data: unknown): Result => ({ data, error: null });
const ERROR = { code: "42501", message: "denied" };

// What one read of the list asks the server: every row of the baby in
// own_foods. It may ask for an order; whoever shows the foods sorts them.
const expectListRead = () => {
  expect(db.calls.every((call) => call[0] === "own_foods")).toBe(true);
  expect(db.calls).toContainEqual(["own_foods", "select", "*"]);
  expect(db.calls).toContainEqual(["own_foods", "eq", "baby_id", "b1"]);
  expect(
    db.calls
      .map((call) => call[1])
      .filter((name) => name !== "order")
      .sort(),
  ).toEqual(["eq", "select"]);
};

beforeEach(() => {
  db.calls = [];
  db.answers = [];
});

// Spec 2026-12-30 R16, R17, R115: the foods of the family's own, read.
describe("fetchOwnFoods", () => {
  it("B3 C1: reads every own food of the baby from own_foods", async () => {
    db.answers = [answer([GOI, BANH])];
    expect(await fetchOwnFoods("b1")).toStrictEqual([GOI, BANH]);
    expectListRead();
  });

  it("B3 C2: throws the server's error as it is", async () => {
    db.answers = [{ data: null, error: ERROR }];
    await expect(fetchOwnFoods("b1")).rejects.toBe(ERROR);
  });
});

type QueryOptions = {
  queryKey: unknown[];
  queryFn: () => Promise<unknown>;
  enabled: boolean;
  staleTime?: number;
};

describe("useOwnFoods", () => {
  it("B3 C3: has its own key for each baby, stays fresh for a minute and reads through fetchOwnFoods", async () => {
    const on = useOwnFoods("b1", true) as unknown as QueryOptions;
    expect(on.queryKey).toEqual(["own-foods", "b1"]);
    expect(ownFoodsKey("b1")).toEqual(["own-foods", "b1"]);
    expect(on.staleTime).toBe(60_000);
    expect(on.enabled).toBe(true);
    db.answers = [answer([GOI, BANH])];
    expect(await on.queryFn()).toStrictEqual([GOI, BANH]);
    expectListRead();
    const off = useOwnFoods("b1", false) as unknown as QueryOptions;
    expect(off.queryKey).toEqual(["own-foods", "b1"]);
    expect(off.enabled).toBe(false);
  });
});
