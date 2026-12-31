import type { LogLike } from "./describeLog";
import { mealDetails } from "./logDetails";
import { mealLine, type MealLine } from "./meal";
import { vnDateString } from "./time";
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
