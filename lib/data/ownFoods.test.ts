import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OwnFoodInput } from "@/lib/rules/ownFood";
import type { OwnFoodRow } from "@/lib/supabase/rows";
import {
  fetchOwnFoods,
  ownFoodsKey,
  useAddOwnFood,
  useDeleteOwnFood,
  useOwnFoods,
  useUpdateOwnFood,
} from "./ownFoods";

type Result = { data: unknown; error: unknown };

// A stand-in for the Supabase client: every builder call is recorded, and each
// awaited request takes the next prepared answer.
const db = vi.hoisted(() => ({
  calls: [] as unknown[][],
  answers: [] as Result[],
}));
// The query client the hooks get: what was put in the cache, and what was
// marked to be read again.
const client = vi.hoisted(() => ({
  setQueryData: vi.fn(),
  invalidateQueries: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  supabase: () => ({
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      for (const name of [
        "select",
        "eq",
        "order",
        "range",
        "limit",
        "insert",
        "update",
        "delete",
        "single",
      ])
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
  useMutation: (options: unknown) => options,
  useQueryClient: () => client,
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
// A bought cereal, with its groups written out of order, a biscuit and a soup.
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
const SUP = row(
  "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03",
  "Súp bí đỏ hộp",
  ["veg", "fat"],
  ["milk"],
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
  client.setQueryData.mockReset();
  client.invalidateQueries.mockReset();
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

type MutationOptions = {
  mutationFn: (input: OwnFoodInput) => Promise<OwnFoodRow>;
  onSuccess: (row: OwnFoodRow) => unknown;
};
const INPUT: OwnFoodInput = {
  name: "Súp bí đỏ hộp",
  groups: ["veg", "fat"],
  allergens: ["milk"],
};
const adding = () => useAddOwnFood("b1") as unknown as MutationOptions;

// Spec 2026-12-30 R17, R40, R111: one food of the family's own, added on the
// server.
describe("useAddOwnFood", () => {
  it("B3 C22: inserts one row for the baby into own_foods and hands back the row the server made", async () => {
    db.answers = [answer(SUP)];
    expect(await adding().mutationFn(INPUT)).toBe(SUP);
    expect(db.calls.every((call) => call[0] === "own_foods")).toBe(true);
    expect(db.calls.filter((call) => call[1] === "insert")).toEqual([
      [
        "own_foods",
        "insert",
        {
          baby_id: "b1",
          name: "Súp bí đỏ hộp",
          groups: ["veg", "fat"],
          allergens: ["milk"],
        },
      ],
    ]);
    expect(db.calls).toContainEqual(["own_foods", "select"]);
    expect(db.calls).toContainEqual(["own_foods", "single"]);
  });

  it("B3 C23: throws the server's error as it is, so a name that is taken can be told", async () => {
    const duplicate = { code: "23505", message: "duplicate key" };
    db.answers = [{ data: null, error: duplicate }];
    await expect(adding().mutationFn(INPUT)).rejects.toBe(duplicate);
  });

  it("B3 C24: once added, the new row is put in the kept list, and the list is marked to be read again", () => {
    // A re-read that never ends: whoever waits for it would wait for good.
    client.invalidateQueries.mockReturnValue(new Promise(() => {}));
    expect(adding().onSuccess(SUP)).toBeUndefined();
    expect(client.setQueryData).toHaveBeenCalledTimes(1);
    const [key, update] = client.setQueryData.mock.calls[0] as [
      unknown,
      (rows: OwnFoodRow[] | undefined) => OwnFoodRow[],
    ];
    expect(key).toEqual(["own-foods", "b1"]);
    expect(typeof update).toBe("function");
    expect(update([GOI])).toStrictEqual([GOI, SUP]);
    expect(update(undefined)).toStrictEqual([SUP]);
    // A list that already has the row (a read that came back first) keeps one.
    expect(update([SUP, GOI])).toStrictEqual([GOI, SUP]);
    expect(client.invalidateQueries).toHaveBeenCalledTimes(1);
    expect(client.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["own-foods", "b1"],
    });
  });
});

type UpdateOptions = {
  mutationFn: (change: {
    id: string;
    input: OwnFoodInput;
  }) => Promise<OwnFoodRow>;
  onSuccess: (row: OwnFoodRow) => unknown;
};
type DeleteOptions = {
  mutationFn: (id: string) => Promise<void>;
  onSuccess: (result: void, id: string) => unknown;
};
const changing = () => useUpdateOwnFood("b1") as unknown as UpdateOptions;
const deleting = () => useDeleteOwnFood("b1") as unknown as DeleteOptions;
// What the kept list becomes: the one change the hook made to it.
const listAfter = (rows: OwnFoodRow[] | undefined) => {
  expect(client.setQueryData).toHaveBeenCalledTimes(1);
  const [key, update] = client.setQueryData.mock.calls[0] as [
    unknown,
    (rows: OwnFoodRow[] | undefined) => OwnFoodRow[] | undefined,
  ];
  expect(key).toEqual(["own-foods", "b1"]);
  return update(rows);
};
const expectReadAgain = () => {
  expect(client.invalidateQueries).toHaveBeenCalledTimes(1);
  expect(client.invalidateQueries).toHaveBeenCalledWith({
    queryKey: ["own-foods", "b1"],
  });
};
const RENAMED: OwnFoodRow = { ...GOI, name: "Bột gói", groups: ["starch"] };

// Spec 2026-12-30 R17, R41, R111 (T14): a food of the family's own, changed
// or deleted on the server.
describe("useUpdateOwnFood", () => {
  const input: OwnFoodInput = {
    name: "Bột gói",
    groups: ["starch"],
    allergens: ["milk"],
  };

  it("E2/C20: changes that one row and hands back the row the server made of it", async () => {
    db.answers = [answer(RENAMED)];
    expect(await changing().mutationFn({ id: GOI.id, input })).toBe(RENAMED);
    expect(db.calls).toEqual([
      ["own_foods", "update", input],
      ["own_foods", "eq", "id", GOI.id],
      ["own_foods", "select"],
      ["own_foods", "single"],
    ]);
  });

  it("E2/C20: throws the server's error as it is: a name that is taken, a row that is gone", async () => {
    for (const error of [
      { code: "23505", message: "duplicate key" },
      { code: "PGRST116", message: "Cannot coerce the result" },
    ]) {
      db.answers = [{ data: null, error }];
      await expect(changing().mutationFn({ id: GOI.id, input })).rejects.toBe(
        error,
      );
    }
  });

  it("E2/C21: once changed, the new row stands in the place of the old one, and nobody waits for the list to be read again", () => {
    client.invalidateQueries.mockReturnValue(new Promise(() => {}));
    expect(changing().onSuccess(RENAMED)).toBeUndefined();
    expect(listAfter([GOI, BANH])).toStrictEqual([RENAMED, BANH]);
    expectReadAgain();
  });
});

describe("useDeleteOwnFood", () => {
  it("E2/C22: deletes that one row and touches nothing else; a row that was gone already is no error", async () => {
    db.answers = [{ data: null, error: null }];
    expect(await deleting().mutationFn(BANH.id)).toBeUndefined();
    expect(db.calls).toEqual([
      ["own_foods", "delete"],
      ["own_foods", "eq", "id", BANH.id],
    ]);
  });

  it("E2/C22: throws the server's error as it is", async () => {
    db.answers = [{ data: null, error: ERROR }];
    await expect(deleting().mutationFn(BANH.id)).rejects.toBe(ERROR);
  });

  it("E2/C21: once deleted, the row leaves the kept list, and nobody waits for the list to be read again", () => {
    client.invalidateQueries.mockReturnValue(new Promise(() => {}));
    expect(deleting().onSuccess(undefined, BANH.id)).toBeUndefined();
    expect(listAfter([GOI, BANH])).toStrictEqual([GOI]);
    expectReadAgain();
  });
});
