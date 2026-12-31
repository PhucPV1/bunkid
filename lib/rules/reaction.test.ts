import { describe, expect, it } from "vitest";
import { detailsSchemas } from "./logDetails";
import { catalogueChoices } from "./meal";
import {
  buildReaction,
  foodsOfMeal,
  recentFoods,
  type ReactionChoice,
} from "./reaction";
import {
  bowl,
  logAt,
  NOW,
  PACK,
  TYPED_MEAL,
  UNREADABLE_MEAL,
} from "./testMeals";

const ago = (hours: number, minutes = 0) =>
  new Date(NOW.getTime() - (hours * 60 + minutes) * 60_000).toISOString();
const OWN: ReactionChoice = {
  key: `own ${PACK.own}`,
  food: { own: PACK.own, name: "Bột gói gạo sữa" },
  name: "Bột gói gạo sữa",
};
const CHAO: ReactionChoice = {
  key: "id chao",
  food: { id: "chao" },
  name: "Cháo",
};
const BI_DO: ReactionChoice = {
  key: "id bi_do",
  food: { id: "bi_do" },
  name: "Bí đỏ",
};
const catalogue: ReactionChoice[] = catalogueChoices().map((choice) => ({
  key: choice.key,
  food: { id: choice.key.slice(3) },
  name: choice.name,
}));

// Spec 2026-12-30 R55, R57 (T18): the foods the sheet "Phản ứng sau ăn"
// offers, and the log it writes.
describe("foodsOfMeal", () => {
  it("E1/C1: the foods of a meal in its order, and the keys of its new ones; a food the catalogue no longer has is left out", () => {
    expect(
      foodsOfMeal({
        items: [
          { id: "chao" },
          { id: "bi_do", fresh: true },
          { id: "mon_da_bo" },
        ],
        amount: "some",
      }),
    ).toStrictEqual({ foods: [CHAO, BI_DO], fresh: ["id bi_do"] });
    // Also when the food that is gone was the new one of the meal.
    expect(
      foodsOfMeal({
        items: [{ id: "chao" }, { id: "mon_da_bo", fresh: true }],
        amount: "some",
      }),
    ).toStrictEqual({ foods: [CHAO], fresh: [] });
    expect(
      foodsOfMeal({ items: [{ ...PACK, fresh: true }], amount: "some" }),
    ).toStrictEqual({ foods: [OWN], fresh: [OWN.key] });
    for (const details of [TYPED_MEAL, UNREADABLE_MEAL])
      expect(foodsOfMeal(details)).toStrictEqual({ foods: [], fresh: [] });
  });
});

describe("recentFoods", () => {
  it("E1/C2: the foods of the meals of the last 48 hours, the newest meal first, each food once", () => {
    const logs = [
      logAt(ago(47), "solids", bowl("trung", "chao")),
      logAt(ago(2), "solids", bowl("chao", "bi_do")),
      logAt(ago(48), "solids", bowl("ca")),
      logAt(ago(48, 1), "solids", bowl("tom")),
      logAt(ago(1), "solids", TYPED_MEAL),
      logAt(ago(1), "bottle", { ml: 90, milk: "formula" }),
      logAt(ago(1), "reaction", { foods: [{ id: "cua" }], signs: ["rash"] }),
    ];
    const before = [...logs];
    const foods = recentFoods(logs, NOW);
    expect(foods.map((food) => food.name)).toEqual([
      "Cháo",
      "Bí đỏ",
      "Trứng",
      "Cá",
    ]);
    expect(foods[0]).toStrictEqual(CHAO);
    // The list of the caller keeps its order.
    expect(logs).toEqual(before);
  });
});

describe("buildReaction", () => {
  const three = [CHAO, OWN, BI_DO];

  it("E1/C3: says what stops Lưu: no food, no sign, more foods than a log may hold", () => {
    const eleven = catalogue.slice(0, 11);
    const message = (input: {
      foods: readonly ReactionChoice[];
      chosen: readonly string[];
      signs: readonly string[];
    }) => {
      const built = buildReaction({ ...input, note: "" });
      return built.ok ? null : built.message;
    };
    expect(message({ foods: three, chosen: [], signs: [] })).toBe("Chọn món");
    expect(message({ foods: three, chosen: ["id chao"], signs: [] })).toBe(
      "Chọn ít nhất một dấu hiệu",
    );
    expect(message({ foods: three, chosen: [], signs: ["rash"] })).toBe(
      "Chọn món",
    );
    const keys = eleven.map((food) => food.key);
    expect(message({ foods: eleven, chosen: keys, signs: ["rash"] })).toBe(
      "Chọn tối đa 10 món",
    );
    // Ten of the eleven are taken.
    expect(
      message({ foods: eleven, chosen: keys.slice(0, 10), signs: ["rash"] }),
    ).toBeNull();
  });

  it("E1/C4: the foods in the order offered, the signs in the order of the content, the note only when there is one", () => {
    const chosen = ["id bi_do", "id chao"];
    const signs = ["swelling", "rash"];
    const noted = buildReaction({
      foods: three,
      chosen,
      signs,
      note: "  quanh miệng ",
    });
    expect(noted).toStrictEqual({
      ok: true,
      details: {
        foods: [{ id: "chao" }, { id: "bi_do" }],
        signs: ["rash", "swelling"],
        note: "quanh miệng",
      },
    });
    const plain = buildReaction({ foods: three, chosen, signs, note: "   " });
    expect(plain).toStrictEqual({
      ok: true,
      details: {
        foods: [{ id: "chao" }, { id: "bi_do" }],
        signs: ["rash", "swelling"],
      },
    });
    for (const built of [noted, plain])
      expect(
        built.ok && detailsSchemas.reaction.safeParse(built.details).success,
      ).toBe(true);
  });
});
