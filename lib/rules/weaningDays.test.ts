import { describe, expect, it } from "vitest";
import {
  bowl,
  logAt,
  logOn,
  mealOn,
  NOW,
  TODAY,
  TYPED_MEAL,
} from "./testMeals";
import { todaysMeals } from "./weaningDays";

// Spec 2026-12-30 R72: the meals the page Ăn dặm lists.
describe("todaysMeals", () => {
  it("C1/C7: the meals that started today in Vietnam, typed by hand or with foods, newest first, and no other log", () => {
    const morning = mealOn(TODAY, bowl("chao"), "08:00");
    const typed = mealOn(TODAY, TYPED_MEAL, "09:30");
    // 00:30 in Vietnam, still yesterday in UTC.
    const night = logAt("2026-12-29T17:30:00.000Z", "solids", bowl("trung"));
    const logs = [
      morning,
      typed,
      night,
      // 23:30 of yesterday in Vietnam.
      logAt("2026-12-29T16:30:00.000Z", "solids", bowl("ngo")),
      logOn(TODAY, "bottle", { ml: 90, milk: "formula" }),
      logOn(TODAY, "reaction", { foods: [{ id: "trung" }], signs: ["rash"] }),
    ];
    expect(todaysMeals(logs, NOW)).toEqual([typed, morning, night]);
  });
});
