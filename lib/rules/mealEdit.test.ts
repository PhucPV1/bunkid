import { describe, expect, it } from "vitest";
import { FOODS } from "@/lib/content/foods";
import { foodKey, type MealDetails, type MealItem } from "./logDetails";
import { buildMeal, mealChoices, type OwnFoodLike } from "./meal";
import { chosenKeys, editChoices, editedItems } from "./mealEdit";
import type { FoodHistory } from "./weaningHistory";

const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
const U2 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02";
const U9 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e09";
const K1 = foodKey({ own: U1 });
const K2 = foodKey({ own: U2 });
const K9 = foodKey({ own: U9 });

// Two rows of own_foods as they are today.
const PACK: OwnFoodLike = {
  id: U1,
  name: "Bột gói gạo sữa",
  groups: ["protein", "starch"],
  allergens: ["milk"],
};
const BISCUIT: OwnFoodLike = {
  id: U2,
  name: "Bánh ăn dặm",
  groups: ["starch"],
  allergens: ["wheat"],
};
// What a meal saved today keeps of the biscuit.
const BISCUIT_ITEM: MealItem = {
  own: U2,
  name: "Bánh ăn dặm",
  groups: ["starch"],
  allergens: ["wheat"],
};
// What the meal being edited kept of the pack, long ago: another name, one
// group, and the mark of a food that was new then.
const OLD_PACK: MealItem = {
  own: U1,
  name: "Bột gói (tên cũ)",
  groups: ["starch"],
  allergens: [],
  fresh: true,
};
// A food of the family's own that own_foods no longer has.
const DELETED: MealItem = {
  own: U9,
  name: "Món đã xóa",
  groups: ["protein", "fat"],
  allergens: ["egg"],
};
// The meal being edited; the catalogue has no "mon_da_bo".
const EDITED: MealDetails = {
  items: [
    { id: "chao" },
    OLD_PACK,
    { id: "mon_da_bo" },
    { id: "bi_do" },
    DELETED,
  ],
  amount: "little",
};
const OWN = [PACK, BISCUIT];
const had = (...keys: string[]) =>
  new Map<string, FoodHistory>(
    keys.map((key) => [key, { meals: 1, firstAt: "2026-12-20T02:00:00.000Z" }]),
  );
const CATALOGUE = FOODS.foods.length;

// Spec 2026-12-30 R45 (T15): the chips "Bản ghi" draws for a meal with foods.
describe("editChoices", () => {
  it("B4b C1: the catalogue, then the family's own foods by name, one the meal alone still has among them", () => {
    const choices = editChoices(EDITED, OWN);
    expect(CATALOGUE).toBe(49);
    expect(choices).toHaveLength(52);
    expect(choices.slice(0, 49).map((choice) => choice.item)).toEqual(
      FOODS.foods.map((food) => ({ id: food.id })),
    );
    const own = choices.slice(49);
    expect(own.map((choice) => choice.name)).toEqual([
      "Bánh ăn dặm",
      "Bột gói gạo sữa",
      "Món đã xóa",
    ]);
    // The pack is read from own_foods as it is today, not from the meal.
    expect(own[1]).toEqual({
      key: K1,
      name: "Bột gói gạo sữa",
      group: "starch",
      item: {
        own: U1,
        name: "Bột gói gạo sữa",
        groups: ["starch", "protein"],
        allergens: ["milk"],
      },
    });
    // The deleted food is the meal's own copy of it, in the row of its first group.
    expect(own[2]).toEqual({
      key: K9,
      name: "Món đã xóa",
      group: "protein",
      item: DELETED,
    });
  });

  it("B4b C2: while own_foods has not loaded, every own food of the meal is a chip made from the meal's copy", () => {
    const choices = editChoices(EDITED, undefined);
    expect(choices).toHaveLength(51);
    expect(choices.slice(0, 49)).toEqual(mealChoices());
    expect(choices.slice(49)).toEqual([
      { key: K1, name: "Bột gói (tên cũ)", group: "starch", item: OLD_PACK },
      { key: K9, name: "Món đã xóa", group: "protein", item: DELETED },
    ]);
  });

  it("B4b C3: with no meal (Thêm bản ghi) the chips are those of the meal sheet", () => {
    expect(editChoices(null, [PACK])).toEqual(mealChoices([PACK]));
    expect(editChoices(null)).toEqual(mealChoices());
  });
});

describe("chosenKeys", () => {
  it("B4b C4: the keys of the meal's foods that have a chip, in the meal's order", () => {
    expect(chosenKeys(EDITED, editChoices(EDITED, OWN))).toEqual([
      "id chao",
      K1,
      "id bi_do",
      K9,
    ]);
  });
});

// R38, R45: the foods as "Lưu" would write them.
describe("editedItems", () => {
  const choices = editChoices(EDITED, OWN);
  const opened = chosenKeys(EDITED, choices);

  it("B4b C5: nothing changed: the foods with a chip by group, each as it was stored, and the food without a chip apart", () => {
    const { shown, hidden } = editedItems({
      meal: EDITED,
      selected: opened,
      choices,
      history: had("id chao"),
    });
    expect(shown).toEqual([{ id: "chao" }, OLD_PACK, DELETED, { id: "bi_do" }]);
    // The pack keeps its old name, its one group and its mark.
    expect(shown[1]).toEqual({
      own: U1,
      name: "Bột gói (tên cũ)",
      groups: ["starch"],
      allergens: [],
      fresh: true,
    });
    expect(hidden).toEqual([{ id: "mon_da_bo" }]);
  });

  it("B4b C6: a food added now is the choice's item, fresh when the history does not have it; the old foods stay as stored", () => {
    const { shown, hidden } = editedItems({
      meal: EDITED,
      selected: [...opened, "id ngo", K2],
      choices,
      history: had("id chao"),
    });
    expect(shown).toEqual([
      { id: "chao" },
      { id: "ngo", fresh: true },
      { ...BISCUIT_ITEM, fresh: true },
      OLD_PACK,
      DELETED,
      { id: "bi_do" },
    ]);
    expect(hidden).toEqual([{ id: "mon_da_bo" }]);
  });

  it("B4b C7: without a history no added food is fresh, and the old mark stays", () => {
    const selected = [...opened, "id ngo", K2];
    const expected = [
      { id: "chao" },
      { id: "ngo" },
      BISCUIT_ITEM,
      OLD_PACK,
      DELETED,
      { id: "bi_do" },
    ];
    expect(
      editedItems({ meal: EDITED, selected, choices, history: null }).shown,
    ).toEqual(expected);
    expect(editedItems({ meal: EDITED, selected, choices }).shown).toEqual(
      expected,
    );
    expect(OLD_PACK.fresh).toBe(true);
  });

  it("B4b C8: a food that is no longer chosen leaves the meal; the one without a chip stays", () => {
    expect(
      editedItems({
        meal: EDITED,
        selected: [K1, "id bi_do"],
        choices,
        history: had("id chao"),
      }),
    ).toEqual({
      shown: [OLD_PACK, { id: "bi_do" }],
      hidden: [{ id: "mon_da_bo" }],
    });
  });

  it("B4b C9: with nothing chosen nothing is shown, and the food without a chip is still there", () => {
    expect(
      editedItems({
        meal: EDITED,
        selected: [],
        choices,
        history: had("id chao"),
      }),
    ).toEqual({ shown: [], hidden: [{ id: "mon_da_bo" }] });
  });

  it("B4b C10: with no meal the foods are those the meal sheet would save", () => {
    const fresh = mealChoices([PACK]);
    const selected = [K1, "id bi_do", "id chao"];
    const history = had(K1);
    const built = buildMeal({
      selected,
      choices: fresh,
      amount: "lots",
      history,
    });
    expect(built?.items).toEqual([
      { id: "chao", fresh: true },
      {
        own: U1,
        name: "Bột gói gạo sữa",
        groups: ["starch", "protein"],
        allergens: ["milk"],
      },
      { id: "bi_do", fresh: true },
    ]);
    expect(
      editedItems({ meal: null, selected, choices: fresh, history }),
    ).toEqual({ shown: built?.items, hidden: [] });
  });

  it("B4b C11: a key chosen twice is one food, and a key that is no chip is left out", () => {
    expect(
      editedItems({
        meal: EDITED,
        selected: ["id chao", "id chao", "id khong_co"],
        choices,
        history: had("id chao"),
      }).shown,
    ).toEqual([{ id: "chao" }]);
  });

  it("B4b C12: the foods without a chip keep the order they were stored in", () => {
    const meal: MealDetails = {
      items: [{ id: "mon_la_2" }, { id: "chao" }, { id: "mon_la_1" }],
      amount: "some",
    };
    expect(
      editedItems({ meal, selected: ["id chao"], choices: mealChoices() }),
    ).toEqual({
      shown: [{ id: "chao" }],
      hidden: [{ id: "mon_la_2" }, { id: "mon_la_1" }],
    });
  });
});
