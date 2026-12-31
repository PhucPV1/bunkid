import { foodById } from "@/lib/content/foods";
import { weaningStage } from "@/lib/content/weaning";
import { vnDayRange } from "./days";
import type { LogLike } from "./describeLog";
import { mealDetails, type MealItem } from "./logDetails";
import { mealGroups, mealLine, type MealLine, missingGroupsText } from "./meal";
import { vnDateString } from "./time";
import { FOOD_GROUPS, type FoodGroup } from "./weaning";
import { isLearningDay } from "./weaningHistory";

// Spec 2026-12-30 §7.0, §7.6, §7.7: what the screens of Ăn dặm say of a day
// and of a week. Every function here takes a list, or a log, of any type and
// in any order: it keeps the logs it is about and skips the rest.
// learningFrom is the Vietnam day ("YYYY-MM-DD") the 14 learning days start
// on, or null when it is not known: then nothing is said to be missing (R114).

// R72: the solids logs that started on today's Vietnam day, newest first.
export function todaysMeals<T extends LogLike>(
  logs: readonly T[],
  now: Date,
): T[] {
  const today = vnDateString(now);
  return logs
    .filter(
      (log) =>
        log.type === "solids" &&
        vnDateString(new Date(log.started_at)) === today,
    )
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at));
}

// R42, R72: the second line of a meal with foods, judged by the meal's own
// day; null for any other log and when the line has nothing to say.
export function mealLineOf(
  log: LogLike,
  learningFrom: string | null,
): MealLine | null {
  if (log.type !== "solids") return null;
  const meal = mealDetails(log.details);
  if (!meal) return null;
  return mealLine(
    meal,
    learningFrom === null
      ? null
      : isLearningDay(vnDateString(new Date(log.started_at)), learningFrom),
  );
}

export type WeaningChip = { text: string; tone: "good" | "warn" | "neutral" };

// R90–R92: what the card "Ăn dặm hôm nay" says.
export type WeaningToday = {
  // Every meal of the day, typed by hand or with foods.
  meals: number;
  // "Chưa ghi bữa nào" or "Đã ăn {n} bữa", then " · nên {min}–{max} bữa" at an
  // age whose stage has meals.
  line: string;
  // The groups today's meals with foods had, taken together.
  groups: FoodGroup[];
  chip: WeaningChip | null;
  note: string | null;
};

// A meal whose foods are not known (typed by hand, or one this build cannot
// read) is counted and brings no group. The chip and the note go together: a
// day without a meal, or while the first day is not known, has neither; a day
// with the four groups is good, learning day or not; else a learning day is
// not judged, and any other day lacks what the note names.
export function weaningToday(input: {
  logs: readonly LogLike[];
  now: Date;
  ageDays: number;
  learningFrom: string | null;
}): WeaningToday {
  const { now, learningFrom } = input;
  const meals = todaysMeals(input.logs, now);
  const groups = mealGroups(
    meals.flatMap((meal) => mealDetails(meal.details)?.items ?? []),
  );
  const eaten =
    meals.length === 0 ? "Chưa ghi bữa nào" : `Đã ăn ${meals.length} bữa`;
  const advised = weaningStage(input.ageDays)?.meals;
  const day = {
    meals: meals.length,
    line: advised ? `${eaten} · nên ${advised.min}–${advised.max} bữa` : eaten,
    groups,
  };
  if (meals.length === 0 || learningFrom === null)
    return { ...day, chip: null, note: null };
  if (groups.length === FOOD_GROUPS.length)
    return { ...day, chip: { text: "Đủ 4 nhóm", tone: "good" }, note: null };
  if (isLearningDay(vnDateString(now), learningFrom))
    return {
      ...day,
      chip: { text: "Đang tập ăn", tone: "neutral" },
      note: "14 ngày đầu Kim Bun chưa chấm thiếu chất.",
    };
  return {
    ...day,
    chip: { text: "Còn thiếu", tone: "warn" },
    note: `Bữa sau nên có ${missingGroupsText(groups)}.`,
  };
}

// §7.0, D22: one of the 7 full Vietnam days before today.
export type WeaningWeekDay = {
  day: string; // "YYYY-MM-DD"
  // At least one meal with foods, and not one of the learning days.
  counted: boolean;
  // What the day's meals with foods had, taken together; [] and false on a
  // day that is not counted.
  groups: FoodGroup[];
  // Meat, fish or egg.
  animal: boolean;
};
export type WeaningWeek = {
  days: WeaningWeekDay[]; // 7, oldest first
  counted: number; // the spec's c
  full: number; // a: counted days with the four groups
  animal: number; // b: counted days with meat, fish or egg
};

const WEEK_DAYS = 7;
// With fewer counted days than this the week has no totals (R74, R94).
const MIN_COUNTED_DAYS = 3;

// §7.0: what the catalogue marks as meat, fish or egg. Milk is not, and
// neither is any food of the family's own (D11).
export function isMeatFishEgg(item: MealItem): boolean {
  if (!("id" in item)) return false;
  const animal = foodById(item.id)?.animal;
  return animal === "flesh" || animal === "egg";
}

// A meal typed by hand, or one this build cannot read, does not make a day
// count: nobody knows what was in the bowl, so the day must not read as one
// that lacks something. learningFrom null: no day counts (R114).
export function weaningWeek(input: {
  logs: readonly LogLike[];
  now: Date;
  learningFrom: string | null;
}): WeaningWeek {
  const { now, learningFrom } = input;
  // Eight days ending today, without today.
  const range = vnDayRange(now, WEEK_DAYS + 1).slice(0, WEEK_DAYS);
  // The foods of each day of the week that had a meal with foods.
  const eaten = new Map<string, MealItem[]>();
  for (const log of input.logs) {
    if (log.type !== "solids") continue;
    const day = vnDateString(new Date(log.started_at));
    if (!range.includes(day)) continue;
    const meal = mealDetails(log.details);
    if (meal) eaten.set(day, [...(eaten.get(day) ?? []), ...meal.items]);
  }
  const days = range.map((day): WeaningWeekDay => {
    const items = eaten.get(day);
    if (!items || learningFrom === null || isLearningDay(day, learningFrom))
      return { day, counted: false, groups: [], animal: false };
    return {
      day,
      counted: true,
      groups: mealGroups(items),
      animal: items.some(isMeatFishEgg),
    };
  });
  return {
    days,
    counted: days.filter((day) => day.counted).length,
    full: days.filter((day) => day.groups.length === FOOD_GROUPS.length).length,
    animal: days.filter((day) => day.animal).length,
  };
}

// R74, R94: the chips of the two totals; null with fewer than 3 counted days.
export function weekChips(
  week: WeaningWeek,
): { full: WeaningChip; animal: WeaningChip } | null {
  const { counted, full, animal } = week;
  if (counted < MIN_COUNTED_DAYS) return null;
  return {
    full:
      full === counted
        ? { text: "Đều", tone: "good" }
        : { text: `Sót ${counted - full} ngày`, tone: "neutral" },
    animal:
      animal === counted
        ? { text: "Đều", tone: "good" }
        : { text: "Còn thiếu", tone: "warn" },
  };
}

// The row of "Cần chú ý" names this number of days (attention.ts).
const LACKING_DAYS = 3;

// R95: at least 3 counted days, and none of the latest 3 of them had meat,
// fish or egg. A day that does not count is passed over, wherever it stands.
export function lacksAnimal(week: WeaningWeek): boolean {
  const latest = week.days.filter((day) => day.counted).slice(-LACKING_DAYS);
  return latest.length === LACKING_DAYS && latest.every((day) => !day.animal);
}
