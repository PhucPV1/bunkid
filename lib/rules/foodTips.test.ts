import { describe, expect, it } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import { type FoodTip, foodTips } from "./foodTips";
import {
  allFoodsBut,
  bowl,
  logOn,
  mealOn,
  PACK,
  TODAY,
  TYPED_MEAL,
  UNREADABLE_MEAL,
  weekOfMeals,
} from "./testMeals";

const WEEK = weekOfMeals(TODAY);
const DAY = "2026-12-20";
const LATER = "2026-12-27";
const meal = (...ids: string[]) => mealOn(DAY, bowl(...ids));
const reaction = (id: string) =>
  logOn(LATER, "reaction", { foods: [{ id }], signs: ["rash"] });

const FIRST_THREE: FoodTip[] = [
  {
    id: "thit_lon",
    name: "Thịt lợn",
    why: "animal",
    reason: "Thịt, cá, trứng",
  },
  { id: "mi_nui", name: "Mì, nui", why: "allergen", reason: "Nhóm dễ dị ứng" },
  { id: "chao", name: "Cháo", why: "group", reason: "Tinh bột" },
];
const ids = (logs: LogRow[], profile?: string | null) =>
  foodTips(logs, profile).map((tip) => tip.id);
const reasons = (logs: LogRow[]) => foodTips(logs).map((tip) => tip.reason);

// Spec 2026-12-30 R78, R129 (T23): the foods to try this week.
describe("foodTips", () => {
  it("D/C14: with no food tried yet: a meat, a food of a common allergen, a food of the first group, each with its reason", () => {
    expect(foodTips([])).toEqual(FIRST_THREE);
    // Neither a meal typed by hand, nor one this build cannot read, nor a log
    // of another type says that a food was tried.
    expect(
      foodTips([
        mealOn(DAY, TYPED_MEAL),
        mealOn(DAY, UNREADABLE_MEAL),
        logOn(DAY, "bottle", { ml: 90, milk: "formula" }),
      ]),
    ).toEqual(FIRST_THREE);
  });

  it("D/C15: a food the baby has had is not offered again, and a tie between groups goes to the first", () => {
    // Starch, vegetables and fat have one food tried each.
    expect(ids(WEEK)).toEqual(["thit_ga", "mi_nui", "bot_gao"]);
    expect(reasons(WEEK)[2]).toBe("Tinh bột");
    // The order of the list does not matter.
    expect(foodTips([...WEEK].reverse())).toEqual(foodTips(WEEK));
  });

  it("D/C16: a food of the family's own counts in each of its groups", () => {
    const logs = [mealOn(DAY, { items: [PACK], amount: "some" })];
    expect(ids(logs)).toEqual(["thit_lon", "mi_nui", "bi_do"]);
    expect(reasons(logs)[2]).toBe("Rau quả");
  });

  it("D/C16: and by the copy its latest meal kept, whatever the order of the list", () => {
    // The family corrected the food between two meals.
    const earlier = mealOn(DAY, { items: [PACK], amount: "some" });
    const later = mealOn(LATER, {
      items: [{ ...PACK, groups: ["veg"] }],
      amount: "some",
    });
    for (const logs of [
      [earlier, later],
      [later, earlier],
    ])
      expect(ids(logs)).toEqual(["thit_lon", "mi_nui", "chao"]);
  });

  // The user's own rule of 2026-12-31 (plan D, Spec Deviations).
  it("D/C17: no food of an allergen group the baby reacted to is offered, by any of the three steps", () => {
    const eaten = [
      meal(
        "chao",
        "bot_gao",
        "com_nat",
        "thit_lon",
        "thit_bo",
        "thit_ga",
        "bi_do",
        "ca_rot",
        "rau_ngot",
        "dau_an",
        "vung",
      ),
    ];
    expect(ids(eaten)).toEqual(["gan", "mi_nui", "dau_me"]);
    expect(reasons(eaten)[2]).toBe("Chất béo");
    // Sesame seeds and sesame oil are of one group.
    const reacted = [...eaten, reaction("vung")];
    expect(ids(reacted)).toEqual(["gan", "mi_nui", "dau_o_liu"]);
    expect(reasons(reacted)[2]).toBe("Chất béo");
  });

  // The user's own rule of 2026-12-31 (plan E1, Spec Deviations).
  it("E1/C27: no food the allergy profile names is offered, nor any of an allergen group it names; without text the tips are what they were", () => {
    for (const [profile, tips] of [
      ["Dị ứng đạm sữa bò, lúa mì", ["thit_lon", "ca", "chao"]],
      ["thịt lợn, cháo", ["thit_bo", "mi_nui", "bot_gao"]],
      ["hải sản, trứng, sữa, lạc, mì, đậu nành, mè, hạt", ["thit_lon", "chao"]],
      ["Không có", ["thit_lon", "mi_nui", "chao"]],
      ["  ", ["thit_lon", "mi_nui", "chao"]],
      [null, ["thit_lon", "mi_nui", "chao"]],
    ] as const)
      expect(ids([], profile), String(profile)).toEqual(tips);
    expect(ids(WEEK, "sữa, mì, cá")).toEqual(["thit_ga", "tom", "bot_gao"]);
  });

  // Plan E2, Spec Deviations: the food as the family's list has it now.
  it("E2/C32: once the family says what is in a food the baby reacted to, that group is not offered any more", () => {
    const logs = [
      ...WEEK,
      mealOn("2026-12-24", {
        items: [{ ...PACK, allergens: [] }],
        amount: "some",
      }),
      logOn(
        "2026-12-24",
        "reaction",
        { foods: [{ own: PACK.own, name: PACK.name }], signs: ["vomit"] },
        "11:00",
      ),
    ];
    const offered = (own?: Parameters<typeof foodTips>[2]) =>
      foodTips(logs, null, own).map((tip) => tip.id);
    const { own: id, name, groups } = PACK;
    expect(offered()).toEqual(["thit_ga", "mi_nui", "ca_rot"]);
    expect(offered([])).toEqual(["thit_ga", "mi_nui", "ca_rot"]);
    expect(offered([{ id, name, groups, allergens: ["wheat"] }])).toEqual([
      "thit_ga",
      "ca",
      "ca_rot",
    ]);
  });

  it("D/C18: after a reaction to bread the next allergen group is offered, and a group none of whose foods was tried goes first", () => {
    const logs = [meal("banh_mi"), reaction("banh_mi")];
    expect(foodTips(logs)).toEqual([
      FIRST_THREE[0],
      { id: "ca", name: "Cá", why: "allergen", reason: "Nhóm dễ dị ứng" },
      // Meat of step one is not offered twice.
      { id: "thit_bo", name: "Thịt bò", why: "group", reason: "Đạm" },
    ]);
  });

  it("D/C19: a food that caused a reaction is not offered, even once the meal that had it is gone", () => {
    expect(ids([reaction("thit_lon")])[0]).toBe("thit_bo");
  });

  it("D/C20: a step that finds no food is left out", () => {
    expect(ids([meal("thit_lon", "thit_bo", "thit_ga", "gan")])).toEqual([
      "mi_nui",
      "chao",
    ]);
    // One food of each of the nine allergen groups.
    expect(
      ids([
        meal(
          "mi_nui",
          "ca",
          "tom",
          "trung",
          "dau_phu",
          "sua_chua",
          "dau_me",
          "lac",
          "hat_xay",
        ),
      ]),
    ).toEqual(["thit_lon", "bi_do"]);
    expect(foodTips(allFoodsBut())).toEqual([]);
    // Fat is the group with the fewest foods tried, and has none left.
    expect(foodTips(allFoodsBut("dua_hau"))).toEqual([]);
  });
});
