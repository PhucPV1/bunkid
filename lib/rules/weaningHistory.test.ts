import { describe, expect, it } from "vitest";
import {
  allergenStates,
  foodHistory,
  isLearningDay,
  latestReactions,
  learningStart,
  reactedDays,
  solidsTimes,
  triedCount,
  type AllergenState,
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

// The data of plan B4a: a food of the family's own as a meal keeps it, meals
// and reactions at 09:00 in Vietnam on a day of December 2026.
const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
const PACK = {
  own: U1,
  name: "Bột gói gạo sữa",
  groups: ["starch", "protein"],
  allergens: ["milk"],
};
const at = (day: number) => `2026-12-${day}T02:00:00.000Z`;
const bowl = (id: string, day: number, items: unknown[]) =>
  log(id, "solids", at(day), { items, amount: "some" });
const ate = (id: string, day: number, ...ids: string[]) =>
  bowl(
    id,
    day,
    ids.map((food) => ({ id: food })),
  );
const reaction = (id: string, day: number, foods: unknown[], signs: string[]) =>
  log(id, "reaction", at(day), { foods, signs });
// Three meals: four foods the book can show, and an id the catalogue no
// longer has.
const THREE_MEALS = [
  ate("m1", 20, "chao", "thit_lon"),
  ate("m2", 21, "chao", "bi_do"),
  bowl("m3", 22, [PACK, { id: "mon_da_bo" }]),
];

// Spec 2026-12-30 R50 (T16): how many foods the baby has tried, and how many
// of them caused a reaction.
describe("triedCount", () => {
  it("B4a C28: no meal with foods: nothing tried", () => {
    const none = { tried: 0, reacted: 0, text: "Chưa thử món nào" };
    expect(triedCount([])).toEqual(none);
    expect(triedCount([TYPED, BOTTLE])).toEqual(none);
  });

  it("B4a C29: each food of the catalogue and each food of the family's own counts once; an id the catalogue no longer has does not", () => {
    expect(triedCount(THREE_MEALS)).toEqual({
      tried: 4,
      reacted: 0,
      text: "4 món",
    });
  });

  it("B4a C30: the foods a reaction names are counted, one of the family's own too", () => {
    expect(
      triedCount([
        ...THREE_MEALS,
        reaction(
          "r1",
          23,
          [{ id: "thit_lon" }, { own: U1, name: "Bột gói gạo sữa" }],
          ["rash"],
        ),
      ]),
    ).toEqual({ tried: 4, reacted: 2, text: "4 món · 2 món có phản ứng" });
  });

  it("B4a C31: a reaction whose meal is gone is still counted, and the line still says nothing was tried", () => {
    expect(
      triedCount([reaction("r1", 21, [{ id: "trung" }], ["rash"])]),
    ).toEqual({ tried: 0, reacted: 1, text: "Chưa thử món nào" });
  });

  // The row says "as C28", which cannot give four foods: its list is the
  // three meals of C29 (plan B4a, Execution Log). Both lists are tried here.
  it("B4a C42: a reaction to a food the catalogue no longer has is not counted", () => {
    const gone = reaction("r9", 23, [{ id: "mon_da_bo" }], ["rash"]);
    expect(triedCount([...THREE_MEALS, gone])).toEqual({
      tried: 4,
      reacted: 0,
      text: "4 món",
    });
    expect(triedCount([TYPED, BOTTLE, gone])).toEqual({
      tried: 0,
      reacted: 0,
      text: "Chưa thử món nào",
    });
  });
});

// Spec 2026-12-30 R51 (T16): the nine groups of common allergens: those with
// a reaction first, then those tried, then the rest.
describe("allergenStates", () => {
  const untried = (...codes: string[]) =>
    codes.map((code) => ({ code, state: "untried" }));
  const of = (states: AllergenState[], code: string) =>
    states.find((state) => state.code === code);
  // An egg reaction, two meals with dairy (one of them with two dairy foods).
  const EGG_AND_MILK = [
    ate("m1", 20, "trung", "chao"),
    ate("m2", 21, "sua_chua", "pho_mai"),
    ate("m3", 22, "sua_chua"),
    reaction("r1", 21, [{ id: "trung" }], ["rash", "hives"]),
  ];
  const EGG_THEN_MILK = [
    {
      code: "egg",
      state: "reacted",
      food: "Trứng",
      day: "21/12",
      sign: "mẩn đỏ",
    },
    { code: "milk", state: "tried", meals: 2 },
    ...untried(
      "fish",
      "shellfish",
      "peanut",
      "wheat",
      "soy",
      "sesame",
      "treenut",
    ),
  ];

  it("B4a C32: with no log the nine groups are untried, in the spec's order", () => {
    expect(allergenStates([])).toEqual(
      untried(
        "egg",
        "milk",
        "fish",
        "shellfish",
        "peanut",
        "wheat",
        "soy",
        "sesame",
        "treenut",
      ),
    );
  });

  it("B4a C33: a group with a reaction comes first with the food, the day and the first sign; a group only eaten counts its meals", () => {
    expect(allergenStates(EGG_AND_MILK)).toEqual(EGG_THEN_MILK);
  });

  it("B4a C34: the latest reaction of the group is the one shown, whatever the order of the list", () => {
    const states = allergenStates([
      reaction("r2", 27, [{ id: "trung" }], ["vomit", "hives"]),
      ate("m1", 20, "trung"),
      reaction("r1", 21, [{ id: "trung" }], ["rash"]),
    ]);
    expect(states[0]).toEqual({
      code: "egg",
      state: "reacted",
      food: "Trứng",
      day: "27/12",
      sign: "nôn",
    });
  });

  it("B4a C35: each group names its own food of the log, and a sign the content no longer has is passed over", () => {
    const states = allergenStates([
      ate("m1", 26, "ca", "tom"),
      reaction("r1", 27, [{ id: "ca" }, { id: "tom" }], ["dau_la", "hives"]),
    ]);
    expect(states.slice(0, 2)).toEqual([
      {
        code: "fish",
        state: "reacted",
        food: "Cá",
        day: "27/12",
        sign: "nổi mề đay",
      },
      {
        code: "shellfish",
        state: "reacted",
        food: "Tôm",
        day: "27/12",
        sign: "nổi mề đay",
      },
    ]);
    expect(states.slice(2).every((state) => state.state === "untried")).toBe(
      true,
    );
  });

  it("B4a C36: a food of the family's own carries, for a reaction, the allergens its latest meal kept, under the name the reaction kept", () => {
    const states = allergenStates([
      bowl("m1", 20, [PACK]),
      bowl("m2", 25, [
        {
          own: U1,
          name: "Bột gói mới",
          groups: ["starch"],
          allergens: ["milk", "soy"],
        },
      ]),
      reaction("r1", 26, [{ own: U1, name: "Bột gói gạo sữa" }], ["rash"]),
    ]);
    const shown = {
      state: "reacted",
      food: "Bột gói gạo sữa",
      day: "26/12",
      sign: "mẩn đỏ",
    };
    expect(states.slice(0, 2)).toEqual([
      { code: "milk", ...shown },
      { code: "soy", ...shown },
    ]);
    expect(states.slice(2).every((state) => state.state === "untried")).toBe(
      true,
    );
  });

  it("B4a C37: a reaction to a food of the family's own that no meal of the list has touches no group", () => {
    const states = allergenStates([
      reaction("r1", 26, [{ own: U1, name: "Bột gói gạo sữa" }], ["rash"]),
    ]);
    expect(states).toHaveLength(9);
    expect(states.every((state) => state.state === "untried")).toBe(true);
  });

  // Plan E2, Spec Deviations: a family that adds "Sữa bò" to a food after a
  // reaction must see it in the groups at once, and in what is suggested.
  describe("with the family's list of foods", () => {
    const listed = (over: object = {}) => ({
      id: U1,
      name: "Bột gói gạo sữa",
      groups: ["protein", "starch"],
      allergens: ["milk"],
      ...over,
    });
    // The food as its meals kept it before the family changed it.
    const OLD = { ...PACK, allergens: [] };
    const OLD_REACTION = reaction(
      "r1",
      24,
      [{ own: U1, name: "Bột gói gạo sữa" }],
      ["vomit"],
    );
    const only = (states: AllergenState[]) =>
      states.filter((state) => state.state !== "untried");

    it("E2/C30: a food still in the list carries the allergens it has there, also for the reaction logged before", () => {
      const logs = [bowl("m1", 23, [OLD]), bowl("m2", 24, [OLD]), OLD_REACTION];
      const states = allergenStates(logs, [listed()]);
      expect(states[0]).toEqual({
        code: "milk",
        state: "reacted",
        food: "Bột gói gạo sữa",
        day: "24/12",
        sign: "nôn",
      });
      expect(states).toHaveLength(9);
      expect(only(states)).toHaveLength(1);
      expect(only(allergenStates(logs))).toEqual([]);
      expect(only(allergenStates(logs, []))).toEqual([]);
    });

    it("E2/C31: its row decides alone, for the count of meals and for the name too; a food that was deleted goes by what its meals kept", () => {
      const row = listed({ name: "Bột gói", allergens: ["wheat"] });
      const meals = [bowl("m1", 23, [PACK])];
      expect(only(allergenStates(meals, [row]))).toEqual([
        { code: "wheat", state: "tried", meals: 1 },
      ]);
      expect(only(allergenStates(meals, []))).toEqual([
        { code: "milk", state: "tried", meals: 1 },
      ]);
      // A reaction whose meal is gone is about the food all the same.
      expect(only(allergenStates([OLD_REACTION], [row]))).toEqual([
        {
          code: "wheat",
          state: "reacted",
          food: "Bột gói",
          day: "24/12",
          sign: "nôn",
        },
      ]);
    });
  });

  it("B4a C38: a reaction none of whose signs the content still has shows no sign", () => {
    const states = allergenStates([
      ate("m1", 20, "trung"),
      reaction("r1", 21, [{ id: "trung" }], ["dau_la"]),
    ]);
    expect(states[0]).toEqual({
      code: "egg",
      state: "reacted",
      food: "Trứng",
      day: "21/12",
      sign: null,
    });
  });

  it("B4a C39: a log of another type, a meal typed by hand and a meal it cannot read change nothing", () => {
    const more = [BOTTLE, ...EGG_AND_MILK, TYPED, ODD];
    expect(allergenStates(more)).toEqual(EGG_THEN_MILK);
    expect(allergenStates(more)).toEqual(allergenStates(EGG_AND_MILK));
    expect(triedCount(more)).toEqual(triedCount(EGG_AND_MILK));
    expect(triedCount(more)).toEqual({
      tried: 4,
      reacted: 1,
      text: "4 món · 1 món có phản ứng",
    });
  });

  it("B4a C40: a group that was eaten comes before the groups that were not", () => {
    expect(allergenStates([ate("m1", 20, "banh_mi")])).toEqual([
      { code: "wheat", state: "tried", meals: 1 },
      ...untried(
        "egg",
        "milk",
        "fish",
        "shellfish",
        "peanut",
        "soy",
        "sesame",
        "treenut",
      ),
    ]);
  });

  it("B4a C41: in a meal, a food of the family's own carries the allergens that meal kept", () => {
    const states = allergenStates([bowl("m1", 20, [PACK])]);
    expect(states[0]).toEqual({ code: "milk", state: "tried", meals: 1 });
    expect(of(states, "soy")).toEqual({ code: "soy", state: "untried" });
    expect(states.slice(1).every((state) => state.state === "untried")).toBe(
      true,
    );
  });
});
