import { weaningStage } from "@/lib/content/weaning";
import type { LogLike } from "./describeLog";
import { mealDetails } from "./logDetails";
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
