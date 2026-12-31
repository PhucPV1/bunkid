import { describe, expect, it } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import {
  bowl,
  logOn,
  mealOn,
  PACK,
  TODAY,
  TYPED_MEAL,
  weekOfMeals,
} from "./testMeals";
import { allergenRows, type BookRow, bookRows, foodFacts } from "./triedFoods";

// Three rows of own_foods: a bought cereal, with its groups written out of
// order, a biscuit and a soup.
const CEREAL = {
  id: PACK.own,
  name: "Bột gói gạo sữa",
  groups: ["protein", "starch"],
  allergens: ["milk"],
};
const BISCUIT = {
  id: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02",
  name: "Bánh ăn dặm",
  groups: ["starch"],
  allergens: ["wheat"],
};
const SOUP = {
  id: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03",
  name: "Súp bí đỏ hộp",
  groups: ["veg", "fat"],
  allergens: ["milk"],
};
// A food of the family's own that was deleted since, under the name each of
// its two meals kept.
const gone = (name: string) => ({
  own: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e04",
  name,
  groups: ["protein"],
  allergens: [],
});
const reaction = (day: string, id: string, signs = ["rash"]) =>
  logOn(day, "reaction", { foods: [{ id }], signs }, "11:00");
const meal = (day: string, ...items: object[]) =>
  mealOn(day, { items, amount: "some" });

// Spec 2026-12-30 R51, R119 (T16, T17): the nine rows of "Nhóm dễ dị ứng".
describe("allergenRows", () => {
  it("E2/C1: with nothing logged, nine rows in the order of the content, none tried", () => {
    const rows = allergenRows([]);
    expect(rows.map((row) => row.name)).toEqual([
      "Trứng",
      "Sữa bò",
      "Cá",
      "Tôm, cua",
      "Đậu phộng",
      "Lúa mì",
      "Đậu nành",
      "Mè",
      "Hạt cây",
    ]);
    for (const row of rows) {
      expect(row.detail).toBeNull();
      expect(row.chip).toStrictEqual({ text: "Chưa thử", tone: "neutral" });
    }
  });

  it("E2/C2: a group with a reaction says which food, when and the first sign; a tried one how many times; and they come first", () => {
    const logs = (signs: string[]): LogRow[] => [
      mealOn("2026-12-23", bowl("trung")),
      mealOn("2026-12-24", bowl("trung", "chao")),
      mealOn("2026-12-25", bowl("sua_chua")),
      reaction("2026-12-25", "sua_chua", signs),
    ];
    const rows = allergenRows(logs(["vomit", "rash"]));
    expect(rows).toHaveLength(9);
    expect(rows.slice(0, 2)).toStrictEqual([
      {
        code: "milk",
        name: "Sữa bò",
        detail: "Sữa chua 25/12: nôn",
        chip: { text: "Có phản ứng", tone: "danger" },
      },
      {
        code: "egg",
        name: "Trứng",
        detail: "Đã ăn 2 lần",
        chip: { text: "Ổn", tone: "good" },
      },
    ]);
    for (const row of rows.slice(2)) expect(row.chip.text).toBe("Chưa thử");
    // A sign the content no longer has is not named.
    expect(allergenRows(logs(["la_lam"]))[0].detail).toBe("Sữa chua 25/12");
  });
});

// The state of a food of the book by its name, wherever it stands.
const stateOf = (rows: BookRow[], name: string) =>
  rows.flatMap((row) => row.foods).find((food) => food.name === name)?.state;
// The family's own foods of a row, in order: the name and the state of each.
const ownOf = (rows: BookRow[], index: number) =>
  rows[index].foods
    .filter((food) => food.own)
    .map((food) => [food.name, food.state]);

// Spec 2026-12-30 R53, R115, R119 (T17): the chips of "Theo nhóm chất".
describe("bookRows", () => {
  it("E2/C3: with nothing logged, the 49 foods of the catalogue in their four rows, none tried", () => {
    const rows = bookRows([], []);
    expect(rows.map((row) => row.group)).toEqual([
      "starch",
      "protein",
      "veg",
      "fat",
    ]);
    expect(rows.map((row) => row.foods.length)).toEqual([10, 12, 18, 9]);
    expect(rows.map((row) => row.tried)).toEqual([0, 0, 0, 0]);
    expect(rows[0].foods.slice(0, 2)).toStrictEqual([
      { key: "id chao", name: "Cháo", own: false, state: "untried" },
      { key: "id bot_gao", name: "Bột gạo", own: false, state: "untried" },
    ]);
    for (const food of rows.flatMap((row) => row.foods)) {
      expect(food.state).toBe("untried");
      expect(food.own).toBe(false);
    }
  });

  it("E2/C4: a tried food, one that caused a reaction, and how many of each row were tried; one with a reaction still counts as tried", () => {
    const rows = bookRows(
      [...weekOfMeals(TODAY), reaction(TODAY, "sua_chua")],
      [],
    );
    expect(rows.map((row) => row.tried)).toEqual([1, 5, 1, 1]);
    for (const name of ["Cháo", "Thịt lợn"])
      expect(stateOf(rows, name), name).toBe("tried");
    expect(stateOf(rows, "Sữa chua")).toBe("reacted");
    expect(stateOf(rows, "Ngô")).toBe("untried");
  });

  // The newer of the two meals of the deleted food comes first in the list:
  // the list has no order to rely on.
  const LOGS = [
    meal("2026-12-26", { id: "chao" }, PACK),
    meal("2026-12-28", gone("Cháo tươi SG")),
    meal("2026-12-27", gone("Cháo tươi")),
    mealOn("2026-12-28", TYPED_MEAL),
    reaction("2026-12-28", "khoai_lang"),
  ];

  it("E2/C5: after the catalogue the family's own foods by name, each in the row of its first group; a deleted one as its latest meal kept it", () => {
    const rows = bookRows(LOGS, [SOUP, CEREAL, BISCUIT]);
    // A food with a reaction but no meal is not counted as tried.
    expect(rows.map((row) => row.tried)).toEqual([2, 1, 0, 0]);
    expect(stateOf(rows, "Khoai lang")).toBe("reacted");
    expect(ownOf(rows, 0)).toEqual([
      ["Bánh ăn dặm", "untried"],
      ["Bột gói gạo sữa", "tried"],
    ]);
    expect(ownOf(rows, 1)).toEqual([["Cháo tươi SG", "tried"]]);
    expect(ownOf(rows, 2)).toEqual([["Súp bí đỏ hộp", "untried"]]);
    expect(ownOf(rows, 3)).toEqual([]);
    expect(rows.map((row) => row.foods.length)).toEqual([12, 13, 19, 9]);
    expect(rows[0].foods.at(-1)?.key).toBe(`own ${PACK.own}`);
    // The catalogue comes first.
    expect(rows[0].foods.findIndex((food) => food.own)).toBe(10);
  });

  it("E2/C5: a food still in the list goes by its row there, not by what its meals kept", () => {
    const edited = { ...CEREAL, name: "Bột gói", groups: ["fat"] };
    const rows = bookRows(LOGS, [edited]);
    expect(ownOf(rows, 0)).toEqual([]);
    expect(ownOf(rows, 3)).toEqual([["Bột gói", "tried"]]);
    expect(rows[3].tried).toBe(1);
  });

  it("E2/C6: while the family's list has not loaded, the own foods of the meals are there all the same", () => {
    const rows = bookRows(LOGS, []);
    expect(ownOf(rows, 0)).toEqual([["Bột gói gạo sữa", "tried"]]);
    expect(ownOf(rows, 1)).toEqual([["Cháo tươi SG", "tried"]]);
    expect(ownOf(rows, 2)).toEqual([]);
  });
});

// Spec 2026-12-30 R54, R13 (T17): what the popup of a food says.
describe("foodFacts", () => {
  const LOGS = [
    mealOn("2026-12-24", bowl("trung", "chao")),
    mealOn("2026-12-23", bowl("trung")),
    mealOn("2026-12-25", bowl("sua_chua")),
    logOn(
      "2026-12-25",
      "reaction",
      {
        foods: [{ id: "sua_chua" }],
        signs: ["rash", "swelling"],
        note: "quanh miệng",
      },
      "11:00",
    ),
    // No meal of the list has beef, and the content has no such sign.
    reaction("2026-12-26", "thit_bo", ["la_lam"]),
  ];
  const facts = (key: string) => foodFacts(key, LOGS, "Bun");

  it("E2/C16: a tried food says since when and how many times, and its latest reaction with the signs and the note", () => {
    expect(facts("id trung")).toStrictEqual({
      tried: true,
      lines: ["Lần đầu 23/12/2026", "Đã ăn 2 lần"],
      note: null,
    });
    expect(facts("id sua_chua")).toStrictEqual({
      tried: true,
      lines: [
        "Lần đầu 25/12/2026",
        "Đã ăn 1 lần",
        "Phản ứng 25/12: mẩn đỏ; sưng mặt, môi, lưỡi hoặc họng",
      ],
      note: "quanh miệng",
    });
  });

  it("E2/C16: a food the baby has not had says so, and still tells of a reaction whose meal is gone", () => {
    expect(facts("id ngo")).toStrictEqual({
      tried: false,
      lines: ["Bun chưa thử món này."],
      note: null,
    });
    expect(facts("id thit_bo")).toStrictEqual({
      tried: false,
      lines: ["Bun chưa thử món này.", "Phản ứng 26/12"],
      note: null,
    });
  });
});
