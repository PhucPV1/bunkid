import { describe, expect, it } from "vitest";
import { detailsSchemas } from "./logDetails";
import { catalogueChoices } from "./meal";
import {
  buildReaction,
  foodsOfMeal,
  reactionAsk,
  reactionAskText,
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

// A meal of the foods named, those with a star new to the baby, under its own
// id; and a reaction to one food.
const mealWith = (id: string, startedAt: string, ...foods: string[]) => ({
  ...logAt(startedAt, "solids", {
    items: foods.map((food) =>
      food.endsWith("*")
        ? { id: food.slice(0, -1), fresh: true }
        : { id: food },
    ),
    amount: "some",
  }),
  id,
});
const reactionTo = (food: string, startedAt: string) =>
  logAt(startedAt, "reaction", { foods: [{ id: food }], signs: ["rash"] });

// Spec 2026-12-30 R59, R60 (T19): the card on Hôm nay that asks after a meal
// with a new food.
describe("reactionAsk", () => {
  const A = mealWith("a", ago(3), "trung*", "chao");
  const MEALS = [
    mealWith("b", ago(5), "bi_do*"),
    A,
    mealWith("c", ago(1), "chao"),
  ];

  it("E1/C15: asks about the latest meal of the day that had a new food, and names the new ones only", () => {
    const ask = { mealId: "a", startedAt: ago(3), foods: "trứng" };
    expect(reactionAsk(MEALS, NOW)).toStrictEqual(ask);
    expect(reactionAsk([...MEALS].reverse(), NOW)).toStrictEqual(ask);
    expect(reactionAsk([], NOW)).toBeNull();
    expect(reactionAsk([MEALS[2]], NOW)).toBeNull();
  });

  it("E1/C16: a meal is asked about for 24 hours, the last minute included", () => {
    expect(reactionAsk([mealWith("a", ago(24), "trung*")], NOW)).toMatchObject({
      mealId: "a",
    });
    expect(reactionAsk([mealWith("a", ago(24, 1), "trung*")], NOW)).toBeNull();
  });

  it("E1/C17: a reaction to a new food of that meal, since the meal, answers it, and no older meal is asked about instead", () => {
    expect(
      reactionAsk([...MEALS, reactionTo("trung", ago(3))], NOW),
    ).toBeNull();
    expect(
      reactionAsk([...MEALS, reactionTo("trung", ago(1))], NOW),
    ).toBeNull();
    // Another food of the meal, a reaction from before it, and a log this
    // build cannot read answer nothing.
    for (const log of [
      reactionTo("chao", ago(1)),
      reactionTo("trung", ago(4)),
      logAt(ago(1), "reaction", { foods: [{ id: "trung" }], signs: [] }),
    ])
      expect(reactionAsk([...MEALS, log], NOW)).toMatchObject({ mealId: "a" });
  });

  it("E1/C18: a food of the family's own is asked about too, one the catalogue no longer has is not", () => {
    const meal = (...items: object[]) => ({
      ...logAt(ago(2), "solids", { items, amount: "some" }),
      id: "a",
    });
    const gone = { id: "mon_da_bo", fresh: true };
    const egg = { id: "trung", fresh: true };
    expect(
      reactionAsk([meal(egg, { ...PACK, fresh: true }, gone)], NOW)?.foods,
    ).toBe("trứng, bột gói gạo sữa");
    expect(reactionAsk([meal(gone)], NOW)).toBeNull();
    // Any new food answers for the meal, the family's own too.
    const answer = logAt(ago(1), "reaction", {
      foods: [{ own: PACK.own, name: PACK.name }],
      signs: ["vomit"],
    });
    expect(
      reactionAsk([meal(egg, { ...PACK, fresh: true }), answer], NOW),
    ).toBeNull();
  });
});

describe("reactionAskText", () => {
  it("E1/C19: the title names the baby and the foods, the line under it when the meal was", () => {
    const ask = { mealId: "a", foods: "trứng" };
    expect(
      reactionAskText(
        { ...ask, startedAt: "2026-12-30T02:10:00.000Z" },
        "Bun",
        NOW,
      ),
    ).toStrictEqual({
      title: "Bun vừa thử trứng lần đầu",
      sub: "Lúc 09:10. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?",
    });
    expect(
      reactionAskText(
        { ...ask, startedAt: "2026-12-29T13:30:00.000Z" },
        "Bun",
        NOW,
      ),
    ).toStrictEqual({
      title: "Bun vừa thử trứng lần đầu",
      sub: "Lúc 20:30 hôm qua. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?",
    });
  });
});
