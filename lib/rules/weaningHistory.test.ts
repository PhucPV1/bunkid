import { describe, expect, it } from "vitest";
import {
  foodHistory,
  isLearningDay,
  latestReactions,
  learningStart,
  reactedDays,
  solidsTimes,
  type FoodHistory,
} from "./weaningHistory";

const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";

// A log as the lists hold it.
const log = (id: string, type: string, at: string, details: unknown) => ({
  id,
  baby_id: "b1",
  type,
  started_at: at,
  ended_at: at,
  details,
  note: null,
  created_by: "u1",
  created_at: at,
  updated_at: at,
});
const meal = (id: string, at: string, ...ids: string[]) =>
  log(id, "solids", at, {
    items: ids.map((food) => ({ id: food })),
    amount: "some",
  });

const MEAL1 = meal("m1", "2026-12-20T02:00:00.000Z", "chao", "thit_lon");
const MEAL2 = meal("m2", "2026-12-28T02:00:00.000Z", "chao", "bi_do");
const REACTION1 = log("r1", "reaction", "2026-12-21T02:00:00.000Z", {
  foods: [{ id: "trung" }],
  signs: ["rash"],
});
const REACTION2 = log("r2", "reaction", "2026-12-27T02:00:00.000Z", {
  foods: [{ id: "trung" }, { id: "sua_chua" }],
  signs: ["hives", "vomit"],
  note: "Sau 20 phút",
});
// A meal typed by hand, a log of another type, a meal this build cannot read.
const TYPED = log("t1", "solids", "2026-12-22T02:00:00.000Z", {
  food: "Cháo bí đỏ",
  amount: "some",
  isNew: false,
});
const BOTTLE = log("b1", "bottle", "2026-12-23T02:00:00.000Z", {
  ml: 90,
  milk: "formula",
});
const ODD = log("o1", "solids", "2026-12-24T02:00:00.000Z", {
  items: [{ id: "chao", grams: 20 }],
  amount: "some",
});

const TWO_MEALS: [string, FoodHistory][] = [
  ["id chao", { meals: 2, firstAt: "2026-12-20T02:00:00.000Z" }],
  ["id thit_lon", { meals: 1, firstAt: "2026-12-20T02:00:00.000Z" }],
  ["id bi_do", { meals: 1, firstAt: "2026-12-28T02:00:00.000Z" }],
];
// The entries of a Map, and the entries it should have, in one order.
const sorted = <T>(map: Map<string, T>) =>
  [...map].sort(([a], [b]) => a.localeCompare(b));
const expected = <T>(entries: [string, T][]) =>
  [...entries].sort(([a], [b]) => a.localeCompare(b));

// Spec 2026-12-30 §7.0 (T16): which foods the baby has had, and how often.
describe("foodHistory", () => {
  it("B2a C1: by food: the meals it was in and when the first of them started, whatever the order of the list", () => {
    for (const logs of [
      [MEAL2, MEAL1],
      [MEAL1, MEAL2],
    ])
      expect(sorted(foodHistory(logs))).toStrictEqual(expected(TWO_MEALS));
  });

  it("B2a C2: a meal typed by hand, another type, a reaction and a meal it cannot read add nothing", () => {
    expect(
      sorted(foodHistory([MEAL2, TYPED, BOTTLE, MEAL1, REACTION1, ODD])),
    ).toStrictEqual(expected(TWO_MEALS));
  });

  it("B2a C3: a food of the family's own is kept under its own id, in lower case", () => {
    const history = foodHistory([
      log("m3", "solids", "2026-12-29T02:00:00.000Z", {
        items: [
          {
            own: U.toUpperCase(),
            name: "Bột gói",
            groups: ["starch"],
            allergens: [],
          },
        ],
        amount: "some",
      }),
    ]);
    expect([...history.keys()]).toEqual([`own ${U}`]);
    expect(history.get(`own ${U}`)?.meals).toBe(1);
  });
});

// Spec 2026-12-30 §7.0, R37: the latest reaction of each food.
describe("latestReactions", () => {
  const LATEST = {
    at: "2026-12-27T02:00:00.000Z",
    signs: ["hives", "vomit"],
    note: "Sau 20 phút",
  };

  it("B2a C4: each food of a reaction log gets the latest log that names it", () => {
    expect(sorted(latestReactions([REACTION2, REACTION1]))).toStrictEqual(
      expected([
        ["id trung", LATEST],
        ["id sua_chua", LATEST],
      ]),
    );
  });

  it("B2a C5: the order of the list does not matter", () => {
    expect(sorted(latestReactions([REACTION1, REACTION2]))).toStrictEqual(
      expected([
        ["id trung", LATEST],
        ["id sua_chua", LATEST],
      ]),
    );
  });

  it("B2a C6: a meal, another type and a reaction it cannot read give nothing", () => {
    expect(
      latestReactions([
        MEAL1,
        BOTTLE,
        log("r3", "reaction", "2026-12-29T02:00:00.000Z", { foods: [] }),
      ]).size,
    ).toBe(0);
  });

  // A reaction without a note has no note key at all.
  it("B2a C4, C5: a reaction without a note is kept without one", () => {
    expect(latestReactions([REACTION1]).get("id trung")).toStrictEqual({
      at: "2026-12-21T02:00:00.000Z",
      signs: ["rash"],
    });
  });
});

// Spec 2026-12-30 §7.0: a meal is a solids log, typed by hand or with foods.
describe("solidsTimes", () => {
  it("B2a C7: when every solids log started, and no other log", () => {
    expect(solidsTimes([MEAL1, TYPED, REACTION1, BOTTLE]).sort()).toEqual([
      "2026-12-20T02:00:00.000Z",
      "2026-12-22T02:00:00.000Z",
    ]);
  });
});

// Spec 2026-12-30 §7.0, D15, R114 (T25): the 14 learning days.
describe("learningStart", () => {
  it("B2a C8: while the first-solids query has no answer the day is not known, even with a meal in hand", () => {
    expect(learningStart(undefined, ["2026-12-30T02:00:00.000Z"])).toBeNull();
  });

  it("B2a C9: no meal on the server and none in hand: no day", () => {
    expect(learningStart(null, [])).toBeNull();
  });

  it("B2a C10: no meal on the server: the day of the meal in hand", () => {
    expect(learningStart(null, ["2026-12-30T02:00:00.000Z"])).toBe(
      "2026-12-30",
    );
  });

  it("B2a C11: the day of the server's first meal, when nothing in hand is earlier", () => {
    const first = "2026-12-20T02:00:00.000Z";
    expect(learningStart(first, [])).toBe("2026-12-20");
    expect(learningStart(first, ["2026-12-25T02:00:00.000Z"])).toBe(
      "2026-12-20",
    );
  });

  it("B2a C12: a meal in hand that started earlier moves the day back", () => {
    // 06:30 on the 19th in Vietnam.
    expect(
      learningStart("2026-12-20T02:00:00.000Z", ["2026-12-18T23:30:00.000Z"]),
    ).toBe("2026-12-19");
  });

  it("B2a C13: the day is Vietnam's", () => {
    // 00:30 on the 20th in Vietnam.
    expect(learningStart("2026-12-19T17:30:00.000Z", [])).toBe("2026-12-20");
  });
});

describe("isLearningDay", () => {
  it("B2a C14: the first day and the 14th are learning days; the 15th and the day before are not", () => {
    const start = "2026-12-20";
    expect(isLearningDay("2026-12-20", start)).toBe(true);
    expect(isLearningDay("2027-01-02", start)).toBe(true);
    expect(isLearningDay("2027-01-03", start)).toBe(false);
    expect(isLearningDay("2026-12-19", start)).toBe(false);
  });
});

// Spec 2026-12-30 R37: the day of each food's latest reaction, as the sheet writes it.
describe("reactedDays", () => {
  it("B2b C1: each food gets the day of its latest reaction, as dd/mm", () => {
    expect(
      sorted(reactedDays(latestReactions([REACTION1, REACTION2]))),
    ).toStrictEqual(
      expected([
        ["id trung", "27/12"],
        ["id sua_chua", "27/12"],
      ]),
    );
  });

  it("B2b C2: the day is Vietnam's", () => {
    // 00:30 on the 27th in Vietnam.
    const late = log("r4", "reaction", "2026-12-26T17:30:00.000Z", {
      foods: [{ id: "trung" }],
      signs: ["rash"],
    });
    expect(reactedDays(latestReactions([late])).get("id trung")).toBe("27/12");
  });
});
