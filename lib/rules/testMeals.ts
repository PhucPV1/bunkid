import { FOODS } from "@/lib/content/foods";
import type { LogRow } from "@/lib/supabase/rows";
import { addDays, vnDayStartMs } from "./days";
import type { WeaningWeek } from "./weaningDays";

// The meals the tests of the page Ăn dặm share (spec 2026-12-30 §7.6, §7.7).
// Made-up data; nothing of the app imports this file.

// 10:00 in Vietnam on Wednesday 30/12/2026.
export const NOW = new Date("2026-12-30T03:00:00.000Z");
export const TODAY = "2026-12-30";
// A first day so far back that no day of these tests is a learning day.
export const LONG_AGO = "2026-12-01";

// The details of a meal with foods of the catalogue, of a full one, of a meal
// typed by hand, and of a meal the schema of this build refuses.
export const bowl = (...ids: string[]) => ({
  items: ids.map((id) => ({ id })),
  amount: "some",
});
export const FULL_BOWL = bowl("chao", "thit_lon", "bi_do", "dau_an");
export const TYPED_MEAL = { food: "Cháo bí đỏ", amount: "some", isNew: false };
export const UNREADABLE_MEAL = {
  items: [{ id: "chao", grams: 20 }],
  amount: "some",
};
// A food of the family's own, as a meal keeps it.
export const PACK = {
  own: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01",
  name: "Bột gói gạo sữa",
  groups: ["starch", "protein"],
  allergens: ["milk"],
};

let made = 0;
// One log that started, and ended, at that instant.
export function logAt(at: string, type: string, details: unknown): LogRow {
  made += 1;
  return {
    id: `log-${made}`,
    baby_id: "b1",
    type,
    started_at: at,
    ended_at: at,
    details,
    note: null,
    created_by: "u1",
    created_at: at,
    updated_at: at,
  } as LogRow;
}

// One log of a Vietnam day, at 09:00 unless another time is given.
export function logOn(
  day: string,
  type: string,
  details: unknown,
  time = "09:00",
): LogRow {
  const [hours, minutes] = time.split(":").map(Number);
  const at = vnDayStartMs(day) + (hours * 60 + minutes) * 60_000;
  return logAt(new Date(at).toISOString(), type, details);
}

export const mealOn = (day: string, details: unknown, time?: string) =>
  logOn(day, "solids", details, time);

// Three meals of `today`, one of them typed by hand; its bowls together lack
// fat. Two logs of the same day that are no meal, and a full bowl of the day
// before.
export function dayWithoutFat(today: string): LogRow[] {
  return [
    mealOn(addDays(today, -1), FULL_BOWL),
    mealOn(today, bowl("chao", "bi_do"), "08:00"),
    mealOn(today, bowl("thit_bo"), "09:00"),
    mealOn(today, TYPED_MEAL, "09:30"),
    logOn(today, "bottle", { ml: 90, milk: "formula" }),
    logOn(today, "reaction", { foods: [{ id: "bi_do" }], signs: ["rash"] }),
  ];
}

// Nine days of meals, oldest first. Of the seven full days before `today`:
// three with the four groups (one of them in two meals), a day with a typed
// meal alone, a day with nothing, and two that lack groups. Three of the
// seven had meat or egg. Eight foods in all.
export function weekOfMeals(today: string): LogRow[] {
  const day = (daysAgo: number) => addDays(today, -daysAgo);
  return [
    mealOn(day(8), FULL_BOWL),
    mealOn(day(7), FULL_BOWL),
    mealOn(day(6), bowl("chao", "bi_do")),
    mealOn(day(6), bowl("thit_bo", "dau_an"), "17:00"),
    mealOn(day(5), bowl("chao", "dau_phu", "bi_do", "dau_an")),
    mealOn(day(4), TYPED_MEAL),
    mealOn(day(2), bowl("chao", "sua_chua")),
    mealOn(day(1), bowl("trung")),
    mealOn(today, FULL_BOWL),
  ];
}

// Meals that had every food of the catalogue but those named, one a day: a
// meal holds at most 20 foods.
export function allFoodsBut(...left: string[]): LogRow[] {
  const ids = FOODS.foods
    .map((food) => food.id)
    .filter((id) => !left.includes(id));
  const meals: LogRow[] = [];
  for (let from = 0; from < ids.length; from += 20)
    meals.push(
      mealOn(
        addDays("2026-12-10", meals.length),
        bowl(...ids.slice(from, from + 20)),
      ),
    );
  return meals;
}

// A week written as seven characters, the oldest day first: "x" a counted day
// with meat, fish or egg, "o" a counted day without, "." a day that does not
// count. How many days had the four groups is given apart.
export function weekOf(pattern: string, full = 0): WeaningWeek {
  const days = [...pattern].map((mark, index) => ({
    day: addDays("2026-12-23", index),
    counted: mark !== ".",
    groups: [],
    animal: mark === "x",
  }));
  return {
    days,
    counted: days.filter((day) => day.counted).length,
    full,
    animal: days.filter((day) => day.animal).length,
  };
}
