import { describe, expect, it } from "vitest";
import { FOODS } from "@/lib/content/foods";
import { foodKey, mealDetails, type MealItem } from "./logDetails";
import {
  buildMeal,
  catalogueChoices,
  choiceRows,
  mealChoices,
  mealGroups,
  mealLine,
  mealTitle,
  mealVerdict,
  missingGroupsText,
  newKeys,
  orderedRows,
  ownChoices,
  recentBowls,
} from "./meal";
import { bowl, PACK, UNREADABLE_MEAL } from "./testMeals";
import type { FoodHistory } from "./weaningHistory";

const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";
const ids = (...list: string[]): MealItem[] => list.map((id) => ({ id }));
// A food of the family's own, with two groups given out of order.
const OWN: MealItem = {
  own: U,
  name: "Bột gói",
  groups: ["protein", "starch"],
  allergens: ["milk"],
};
const FULL = ids("chao", "thit_lon", "bi_do", "dau_an");
const HALF = ids("chao", "thit_lon");

// Spec 2026-12-30 §7.0: how a food is told from another.
describe("foodKey", () => {
  it("B1 C1: a food's key is its id in the catalogue, or the id of the family's own food in lower case", () => {
    expect(foodKey({ id: "chao" })).toBe("id chao");
    expect(foodKey({ own: U.toUpperCase() })).toBe(`own ${U}`);
  });
});

// Spec 2026-12-30 §7.0, R20: the food groups of a meal.
describe("mealGroups", () => {
  it("B1 C2: the groups of the catalogue's foods, in the order of the four groups", () => {
    expect(mealGroups([])).toEqual([]);
    expect(mealGroups(ids("chao"))).toEqual(["starch"]);
    expect(mealGroups(ids("dau_an", "chao", "thit_lon"))).toEqual([
      "starch",
      "protein",
      "fat",
    ]);
    expect(mealGroups(ids("dau_an", "bi_do", "thit_lon", "chao"))).toEqual([
      "starch",
      "protein",
      "veg",
      "fat",
    ]);
  });

  it("B1 C3: a food of the family's own brings every group it was given", () => {
    expect(mealGroups([OWN])).toEqual(["starch", "protein"]);
    expect(mealGroups([OWN, { id: "bi_do" }])).toEqual([
      "starch",
      "protein",
      "veg",
    ]);
  });

  it("B1 C4: an id the catalogue no longer has brings no group and no error", () => {
    expect(mealGroups(ids("mon_da_bo"))).toEqual([]);
    expect(mealGroups(ids("mon_da_bo", "chao"))).toEqual(["starch"]);
  });
});

// Spec 2026-12-30 §7.0: the list of the groups a bowl lacks.
describe("missingGroupsText", () => {
  it("B1 C5: none, one, two, three and four groups missing", () => {
    expect(missingGroupsText(["starch", "protein", "veg", "fat"])).toBe("");
    expect(missingGroupsText(["starch", "protein", "veg"])).toBe("chất béo");
    expect(missingGroupsText(["starch", "protein"])).toBe(
      "rau quả và chất béo",
    );
    expect(missingGroupsText(["starch"])).toBe("đạm, rau quả và chất béo");
    expect(missingGroupsText([])).toBe("tinh bột, đạm, rau quả và chất béo");
  });

  it("B1 C6: the missing groups come in the order of the four groups, whatever order the present ones are given in", () => {
    expect(missingGroupsText(["fat", "starch"])).toBe("đạm và rau quả");
  });
});

// Spec 2026-12-30 R35, R110, R114: the line under the four group tiles.
describe("mealVerdict", () => {
  it("B1 C7: no food chosen", () => {
    for (const learning of [true, false, null])
      expect(mealVerdict({ items: [], learning })).toEqual({
        kind: "empty",
        text: "Chưa chọn món nào.",
        tone: "muted",
      });
  });

  it("B1 C8: a bowl with the four groups is full, learning days or not", () => {
    for (const learning of [true, false, null])
      expect(mealVerdict({ items: FULL, learning })).toEqual({
        kind: "full",
        text: "Đủ 4 nhóm.",
        tone: "good",
      });
  });

  it("B1 C9: on a learning day a bowl that lacks groups is not marked", () => {
    expect(mealVerdict({ items: HALF, learning: true })).toEqual({
      kind: "learning",
      text: "Đang tập ăn, chưa chấm thiếu.",
      tone: "muted",
    });
  });

  it("B1 C10: while the first day is not known there is no line", () => {
    expect(mealVerdict({ items: HALF, learning: null })).toEqual({
      kind: "unknown",
      text: null,
      tone: null,
    });
  });

  it("B1 C11: after the learning days the line names the missing groups", () => {
    expect(mealVerdict({ items: HALF, learning: false })).toEqual({
      kind: "missing",
      text: "Thiếu rau quả và chất béo.",
      tone: "warn",
    });
  });

  it("B1 C12: a bowl none of whose foods can be read lacks all four groups", () => {
    expect(mealVerdict({ items: ids("mon_da_bo"), learning: false })).toEqual({
      kind: "missing",
      text: "Thiếu tinh bột, đạm, rau quả và chất béo.",
      tone: "warn",
    });
  });
});

// Spec 2026-12-30 R22, R33: the chips of the chooser.
describe("catalogueChoices and choiceRows", () => {
  it("B1 C13: the 49 foods of the catalogue, in its order", () => {
    const choices = catalogueChoices();
    expect(choices).toHaveLength(49);
    expect(choices.map((choice) => choice.item)).toEqual(
      FOODS.foods.map((food) => ({ id: food.id })),
    );
    expect(choices.map((choice) => choice.name)).toEqual(
      FOODS.foods.map((food) => food.name),
    );
    expect(choices[0]).toEqual({
      key: "id chao",
      item: { id: "chao" },
      name: "Cháo",
      group: "starch",
    });
    expect(choices[48]).toMatchObject({
      key: "id hat_xay",
      name: "Hạt óc chó, hạnh nhân xay",
    });
  });

  it("B1 C14: four rows, each with the foods of its group in the catalogue's order", () => {
    const rows = choiceRows(catalogueChoices());
    expect(Object.keys(rows)).toEqual(["starch", "protein", "veg", "fat"]);
    expect(rows.starch).toHaveLength(10);
    expect(rows.protein).toHaveLength(12);
    expect(rows.veg).toHaveLength(18);
    expect(rows.fat).toHaveLength(9);
    expect(rows.starch.map((choice) => choice.name)).toEqual([
      "Cháo",
      "Bột gạo",
      "Cơm nát",
      "Khoai lang",
      "Khoai tây",
      "Bún, phở",
      "Mì, nui",
      "Bánh mì",
      "Yến mạch",
      "Ngô",
    ]);
    expect(rows.fat.slice(-3).map((choice) => choice.name)).toEqual([
      "Vừng giã nhỏ",
      "Lạc giã nhỏ",
      "Hạt óc chó, hạnh nhân xay",
    ]);
  });
});

// Spec 2026-12-30 R11, R38: the details "Lưu" writes.
describe("buildMeal", () => {
  const choices = catalogueChoices();

  it("B1 C15: the chosen foods by group, then in the catalogue's order, whatever order they were tapped in", () => {
    const meal = buildMeal({
      selected: [
        "id dau_an",
        "id bi_do",
        "id thit_bo",
        "id thit_lon",
        "id chao",
      ],
      choices,
      amount: "lots",
    });
    expect(meal).toStrictEqual({
      items: [
        { id: "chao" },
        { id: "thit_lon" },
        { id: "thit_bo" },
        { id: "bi_do" },
        { id: "dau_an" },
      ],
      amount: "lots",
    });
    expect(mealDetails(meal)).not.toBeNull();
  });

  it("B1 C16: nothing chosen, or nothing that is a known choice, builds no meal", () => {
    expect(buildMeal({ selected: [], choices, amount: "some" })).toBeNull();
    expect(
      buildMeal({ selected: ["id mon_khong_co"], choices, amount: "some" }),
    ).toBeNull();
  });

  it("B1 C17: a key chosen twice is one food, and an unknown key is left out", () => {
    expect(
      buildMeal({
        selected: ["id chao", "id mon_khong_co", "id chao"],
        choices,
        amount: "some",
      }),
    ).toStrictEqual({ items: [{ id: "chao" }], amount: "some" });
  });
});

// Spec 2026-12-30 R33, R34, R38, R123 (T10, T13): what the sheet does with the
// meals the baby has had. The history is null while the list is not loaded.
describe("the food history in the chooser and in the saved meal", () => {
  const choices = catalogueChoices();
  const had = (meals: Record<string, number>) =>
    new Map<string, FoodHistory>(
      Object.entries(meals).map(([key, count]) => [
        key,
        { meals: count, firstAt: "2026-12-20T02:00:00.000Z" },
      ]),
    );
  const HISTORY = had({
    "id chao": 3,
    "id ngo": 3,
    "id khoai_lang": 1,
    "id thit_bo": 2,
  });
  const names = (row: { name: string }[]) => row.map((choice) => choice.name);

  it("B2a G2: without a history no food is saved as fresh", () => {
    const selected = ["id chao", "id thit_lon"];
    const plain = [{ id: "chao" }, { id: "thit_lon" }];
    expect(
      buildMeal({ selected, choices, amount: "some" })?.items,
    ).toStrictEqual(plain);
    expect(
      buildMeal({ selected, choices, amount: "some", history: null })?.items,
    ).toStrictEqual(plain);
  });

  it("B2a C1: without a history the rows keep the order given and no food is new", () => {
    expect(orderedRows(null, choices)).toEqual(choiceRows(choices));
    expect(newKeys(null, choices)).toEqual(new Set());
  });

  it("B2a C2: foods the baby has had come first, most meals first, and ties keep the catalogue's order", () => {
    const rows = orderedRows(HISTORY, choices);
    expect(names(rows.starch)).toEqual([
      "Cháo",
      "Ngô",
      "Khoai lang",
      "Bột gạo",
      "Cơm nát",
      "Khoai tây",
      "Bún, phở",
      "Mì, nui",
      "Bánh mì",
      "Yến mạch",
    ]);
    expect(names(rows.protein).slice(0, 3)).toEqual([
      "Thịt bò",
      "Thịt lợn",
      "Thịt gà",
    ]);
    expect(rows.protein).toHaveLength(12);
    const catalogue = choiceRows(choices);
    expect(rows.veg).toEqual(catalogue.veg);
    expect(rows.fat).toEqual(catalogue.fat);
    // The rows given are left as they were.
    expect(names(choiceRows(choices).starch)[1]).toBe("Bột gạo");
  });

  it("B2a C3: every food no meal has had is new", () => {
    const fresh = newKeys(HISTORY, choices);
    expect(fresh.size).toBe(45);
    for (const key of ["id chao", "id ngo", "id khoai_lang", "id thit_bo"])
      expect(fresh.has(key), key).toBe(false);
    expect(fresh.has("id bot_gao")).toBe(true);
  });

  it("B2a C4: a chosen food the history does not have is saved as fresh", () => {
    expect(
      buildMeal({
        selected: ["id chao", "id thit_lon"],
        choices,
        amount: "some",
        history: had({ "id chao": 1 }),
      }),
    ).toStrictEqual({
      items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
      amount: "some",
    });
  });

  it("B2a C5: with the list loaded and no meal yet, the first meal's foods are all fresh", () => {
    const meal = buildMeal({
      selected: ["id chao"],
      choices,
      amount: "some",
      history: new Map(),
    });
    expect(meal?.items).toStrictEqual([{ id: "chao", fresh: true }]);
    expect(mealDetails(meal)).not.toBeNull();
  });
});

// Spec 2026-12-30 R36, R120 (T12): "Bát gần đây".
describe("recentBowls", () => {
  const choices = catalogueChoices();
  const log = (type: string, at: string, details: unknown) => ({
    type,
    started_at: at,
    ended_at: at,
    details,
  });
  const meal = (at: string, items: unknown[]) =>
    log("solids", at, { items, amount: "some" });
  const day = (date: number) => `2026-12-${date}T02:00:00.000Z`;
  const bowl = (date: number, ...foods: string[]) =>
    meal(
      day(date),
      foods.map((id) => ({ id })),
    );
  // One food a day from the 21st to the 25th, handed over out of order.
  const FIVE = [
    bowl(23, "com_nat"),
    bowl(21, "chao"),
    bowl(25, "khoai_tay"),
    bowl(22, "bot_gao"),
    bowl(24, "khoai_lang"),
  ];
  const LATEST_FOUR = ["Khoai tây", "Khoai lang", "Cơm nát", "Bột gạo"];
  const labels = (bowls: { label: string }[]) =>
    bowls.map((item) => item.label);

  it("B2b C1: the four latest bowls, newest first, whatever the order of the list", () => {
    expect(labels(recentBowls(FIVE, choices))).toEqual(LATEST_FOUR);
  });

  it("B2b C2: the same foods in another order are one bowl, kept at its latest meal", () => {
    const bowls = recentBowls(
      [
        bowl(21, "chao", "thit_lon"),
        bowl(22, "bi_do"),
        bowl(23, "thit_lon", "chao"),
      ],
      choices,
    );
    expect(bowls).toHaveLength(2);
    expect([...bowls[0].keys].sort()).toEqual(["id chao", "id thit_lon"]);
    expect(bowls[1].keys).toEqual(["id bi_do"]);
  });

  it("B2b C3: a bowl with a food that is not among the choices is not offered", () => {
    expect(
      recentBowls(
        [
          bowl(21, "mon_da_bo"),
          meal(day(22), [
            { own: U, name: "Bột gói", groups: ["starch"], allergens: [] },
          ]),
          // One food gone is enough: every food of a bowl must be offered.
          bowl(23, "chao", "mon_da_bo"),
          bowl(24, "mon_da_bo", "thit_lon", "bi_do"),
        ],
        choices,
      ),
    ).toEqual([]);
  });

  it("B2b C4: such a bowl is passed over, and does not take one of the four places", () => {
    expect(
      labels(recentBowls([...FIVE, bowl(26, "mon_da_bo")], choices)),
    ).toEqual(LATEST_FOUR);
  });

  it("B2b C5: a meal typed by hand, a reaction, another type and a meal it cannot read give no bowl", () => {
    expect(
      recentBowls(
        [
          log("solids", day(21), {
            food: "Cháo bí đỏ",
            amount: "some",
            isNew: false,
          }),
          log("reaction", day(21), {
            foods: [{ id: "trung" }],
            signs: ["rash"],
          }),
          log("bottle", day(22), { ml: 90, milk: "formula" }),
          meal(day(23), [{ id: "chao", grams: 20 }]),
        ],
        choices,
      ),
    ).toEqual([]);
  });

  it("B2b C6: a bowl has the keys of its foods and their names in the meal's order", () => {
    expect(
      recentBowls([bowl(21, "chao", "thit_lon", "bi_do")], choices),
    ).toStrictEqual([
      {
        keys: ["id chao", "id thit_lon", "id bi_do"],
        label: "Cháo · thịt lợn · bí đỏ",
      },
    ]);
  });
});

// Spec 2026-12-30 R11, R16, R33, R36, R38, R115 (T10, T12, T13): the foods of
// the family's own among the choices of the chooser.
describe("the family's own foods among the choices", () => {
  const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
  const U2 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02";
  const U3 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03";
  const U4 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e04";
  // A row of own_foods.
  const row = (
    id: string,
    name: string,
    groups: string[],
    allergens: string[] = [],
  ) => ({
    id,
    name,
    groups,
    allergens,
    baby_id: "b1",
    created_by: "u1",
    created_at: "2026-12-20T02:00:00.000Z",
    updated_at: "2026-12-20T02:00:00.000Z",
  });
  // The cereal has its groups written out of order.
  const GOI = row(U1, "Bột gói gạo sữa", ["protein", "starch"], ["milk"]);
  const BANH = row(U2, "Bánh ăn dặm", ["starch"], ["wheat"]);
  const SUP = row(U3, "Súp bí đỏ hộp", ["veg", "fat"], ["milk"]);
  // What a meal keeps of each.
  const GOI_ITEM: MealItem = {
    own: U1,
    name: "Bột gói gạo sữa",
    groups: ["starch", "protein"],
    allergens: ["milk"],
  };
  const SUP_ITEM: MealItem = {
    own: U3,
    name: "Súp bí đỏ hộp",
    groups: ["veg", "fat"],
    allergens: ["milk"],
  };
  const KEY_GOI = foodKey({ own: U1 });
  const KEY_SUP = foodKey({ own: U3 });
  const names = (list: { name: string }[]) => list.map((item) => item.name);
  const had = (meals: Record<string, number>) =>
    new Map<string, FoodHistory>(
      Object.entries(meals).map(([key, count]) => [
        key,
        { meals: count, firstAt: "2026-12-20T02:00:00.000Z" },
      ]),
    );
  const CATALOGUE_STARCH = [
    "Cháo",
    "Bột gạo",
    "Cơm nát",
    "Khoai lang",
    "Khoai tây",
    "Bún, phở",
    "Mì, nui",
    "Bánh mì",
    "Yến mạch",
    "Ngô",
  ];

  it("B3 C4: each own food is a choice, by name, in the row of its first group, with what a meal keeps of it", () => {
    const choices = ownChoices([GOI, BANH]);
    expect(names(choices)).toEqual(["Bánh ăn dặm", "Bột gói gạo sữa"]);
    // The groups in the order of the four groups, though the row has đạm first.
    expect(choices[1]).toStrictEqual({
      key: KEY_GOI,
      name: "Bột gói gạo sữa",
      group: "starch",
      item: GOI_ITEM,
    });
  });

  it("B3 C5: the names are sorted as Vietnamese words, upper and lower case together", () => {
    const rows = ["Ốc xay", "bánh quy", "Ăn liền", "Bột gói gạo sữa"].map(
      (name, index) => row([U1, U2, U3, U4][index], name, ["veg"]),
    );
    expect(names(ownChoices(rows))).toEqual([
      "Ăn liền",
      "bánh quy",
      "Bột gói gạo sữa",
      "Ốc xay",
    ]);
  });

  it("B3 C6: a row no meal could hold is left out, and codes this build does not know are dropped", () => {
    const choices = ownChoices([
      row("x", "Món", ["starch"]),
      row(U1, "   ", ["starch"]),
      row(U2, "a".repeat(41), ["starch"]),
      row(U3, "Kẹo", ["sweet"]),
      row(U4, "  Súp  ", ["fat", "sweet", "veg"], ["gluten", "milk"]),
    ]);
    expect(choices).toHaveLength(1);
    const [soup] = choices;
    expect(soup.name).toBe("Súp");
    expect(soup.group).toBe("veg");
    expect(soup.item).toStrictEqual({
      own: U4,
      name: "Súp",
      groups: ["veg", "fat"],
      allergens: ["milk"],
    });
    expect(mealDetails({ items: [soup.item], amount: "some" })).not.toBeNull();
  });

  it("B3 C7: the chips are the catalogue, then the family's own foods", () => {
    expect(mealChoices()).toEqual(catalogueChoices());
    expect(mealChoices()).toHaveLength(49);
    const choices = mealChoices([GOI, BANH]);
    expect(choices).toHaveLength(51);
    expect(choices.slice(0, 49)).toEqual(catalogueChoices());
    expect(names(choices.slice(49))).toEqual([
      "Bánh ăn dặm",
      "Bột gói gạo sữa",
    ]);
  });

  it("B3 C8: in a row, an own food the baby has had stands by its meals, after a catalogue food with as many; the others come last, by name", () => {
    const choices = mealChoices([GOI, BANH]);
    const history = had({
      "id chao": 5,
      "id bot_gao": 2,
      [KEY_GOI]: 2,
      "id khoai_lang": 1,
    });
    expect(names(orderedRows(history, choices).starch)).toEqual([
      "Cháo",
      "Bột gạo",
      "Bột gói gạo sữa",
      "Khoai lang",
      "Cơm nát",
      "Khoai tây",
      "Bún, phở",
      "Mì, nui",
      "Bánh mì",
      "Yến mạch",
      "Ngô",
      "Bánh ăn dặm",
    ]);
    expect(names(orderedRows(null, choices).starch)).toEqual([
      ...CATALOGUE_STARCH,
      "Bánh ăn dặm",
      "Bột gói gạo sữa",
    ]);
  });

  it("B3 C9: a saved meal has the own foods after the catalogue's in each group, with their copy, and fresh when new", () => {
    const meal = buildMeal({
      selected: [KEY_SUP, "id bi_do", KEY_GOI, "id chao"],
      choices: mealChoices([GOI, SUP]),
      amount: "some",
      history: had({ [KEY_GOI]: 1 }),
    });
    expect(meal?.items).toStrictEqual([
      { id: "chao", fresh: true },
      GOI_ITEM,
      { id: "bi_do", fresh: true },
      { ...SUP_ITEM, fresh: true },
    ]);
    expect(mealDetails(meal)).not.toBeNull();
  });

  it("B3 C10: a bowl is named by what the own food is called now, not by the name the meal kept", () => {
    const at = "2026-12-26T02:00:00.000Z";
    const MEAL_GOI = {
      type: "solids",
      started_at: at,
      ended_at: at,
      details: { items: [GOI_ITEM, { id: "bi_do" }], amount: "some" },
    };
    expect(
      recentBowls([MEAL_GOI], mealChoices([{ ...GOI, name: "Bột gói mới" }])),
    ).toStrictEqual([
      { keys: [KEY_GOI, "id bi_do"], label: "Bột gói mới · bí đỏ" },
    ]);
  });
});

// Spec 2026-12-30 R42 (T15): what the second line of a meal with foods says in
// Nhật ký: whether the bowl has the four groups, and which foods were new.
describe("mealLine", () => {
  const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
  const PACK: MealItem = {
    own: U1,
    name: "Bột gói gạo sữa",
    groups: ["starch", "protein"],
    allergens: ["milk"],
  };
  const meal = (items: MealItem[]) => ({ items, amount: "some" as const });
  // Two foods new to the baby, one of them the family's own, and an id the
  // catalogue no longer has.
  const WITH_NEW = meal([
    { id: "chao" },
    { id: "ngo", fresh: true },
    { ...PACK, fresh: true },
    { id: "mon_da_bo", fresh: true },
  ]);

  it("B4a C11: a bowl with the four groups says so, learning days or not", () => {
    for (const learning of [true, false, null])
      expect(mealLine(meal(FULL), learning), String(learning)).toEqual({
        verdict: { text: "Đủ 4 nhóm", tone: "good" },
        fresh: null,
      });
  });

  it("B4a C12: after the learning days a bowl that lacks groups names them, without a full stop", () => {
    expect(mealLine(meal(ids("chao", "bi_do")), false)).toEqual({
      verdict: { text: "Thiếu đạm và chất béo", tone: "warn" },
      fresh: null,
    });
  });

  it("B4a C13: on a learning day, and while the first day is not known, such a bowl has no line", () => {
    expect(mealLine(meal(ids("chao", "bi_do")), true)).toBeNull();
    expect(mealLine(meal(ids("chao", "bi_do")), null)).toBeNull();
  });

  it("B4a C14: the new foods are named in lower case in the meal's order; one the catalogue no longer has is left out", () => {
    expect(mealLine(WITH_NEW, true)).toEqual({
      verdict: null,
      fresh: "ngô, bột gói gạo sữa là món mới",
    });
  });

  it("B4a C15: after the learning days the same meal has both parts", () => {
    expect(mealLine(WITH_NEW, false)).toEqual({
      verdict: { text: "Thiếu rau quả và chất béo", tone: "warn" },
      fresh: "ngô, bột gói gạo sữa là món mới",
    });
  });

  it("B4a C16: a meal none of whose foods can be read lacks all four groups", () => {
    expect(mealLine(meal(ids("mon_da_bo")), false)).toEqual({
      verdict: {
        text: "Thiếu tinh bột, đạm, rau quả và chất béo",
        tone: "warn",
      },
      fresh: null,
    });
  });

  it("B4a C17: a new food that cannot be read, on a learning day, leaves nothing to say", () => {
    expect(mealLine(meal([{ id: "mon_da_bo", fresh: true }]), true)).toBeNull();
  });
});

// Spec 2026-12-30 R72, R13, R124: what the first line of a meal says in the
// list of the page Ăn dặm.
describe("mealTitle", () => {
  it("C1/C6: the foods with one capital, or what was typed, then the amount; a meal that cannot be read says so", () => {
    expect(mealTitle(bowl("chao", "thit_lon", "bi_do"))).toBe(
      "Cháo, thịt lợn, bí đỏ · vừa",
    );
    expect(
      mealTitle({
        items: [PACK, { id: "ngo", fresh: true }],
        amount: "little",
      }),
    ).toBe("Bột gói gạo sữa, ngô · ít");
    // No food the catalogue still has: the words of the diary.
    expect(mealTitle({ items: [{ id: "mon_da_bo" }], amount: "lots" })).toBe(
      "Ăn dặm · nhiều",
    );
    // A typed meal is its food and its amount alone: the diary says the rest.
    expect(
      mealTitle({
        food: "Cháo bí đỏ",
        amount: "some",
        isNew: true,
        reaction: "nổi mẩn",
      }),
    ).toBe("Cháo bí đỏ · vừa");
    expect(mealTitle(UNREADABLE_MEAL)).toBe("Bản ghi không hợp lệ");
  });
});
