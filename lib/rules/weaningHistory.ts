import { addDays, formatDayShort } from "./days";
import type { LogLike } from "./describeLog";
import { detailsSchemas, foodKey, mealDetails } from "./logDetails";
import { vnDateString } from "./time";

// Spec 2026-12-30 §7.0. Every function here reads the whole-life list of Ăn
// dặm, which may hold logs of any type (lib/data/weaning.ts): each one keeps
// the logs it is about and skips the rest without an error.

export type FoodHistory = { meals: number; firstAt: string };

// By foodKey: how many meals with foods had the food, and when the first of
// them started. A meal typed by hand has no foods to count, and a meal this
// build cannot read is left out.
export function foodHistory(
  logs: readonly LogLike[],
): Map<string, FoodHistory> {
  const history = new Map<string, FoodHistory>();
  for (const log of logs) {
    if (log.type !== "solids") continue;
    const meal = mealDetails(log.details);
    if (!meal) continue;
    for (const item of meal.items) {
      const key = foodKey(item);
      const had = history.get(key);
      if (!had) history.set(key, { meals: 1, firstAt: log.started_at });
      else {
        had.meals += 1;
        if (Date.parse(log.started_at) < Date.parse(had.firstAt))
          had.firstAt = log.started_at;
      }
    }
  }
  return history;
}

export type LatestReaction = { at: string; signs: string[]; note?: string };

// By foodKey: the latest reaction log that names the food.
export function latestReactions(
  logs: readonly LogLike[],
): Map<string, LatestReaction> {
  const latest = new Map<string, LatestReaction>();
  for (const log of logs) {
    if (log.type !== "reaction") continue;
    const parsed = detailsSchemas.reaction.safeParse(log.details);
    if (!parsed.success) continue;
    const { foods, signs, note } = parsed.data;
    const reaction: LatestReaction =
      note === undefined
        ? { at: log.started_at, signs }
        : { at: log.started_at, signs, note };
    for (const food of foods) {
      const key = foodKey(food);
      const had = latest.get(key);
      if (!had || Date.parse(had.at) < Date.parse(log.started_at))
        latest.set(key, reaction);
    }
  }
  return latest;
}

// R37: by foodKey, the Vietnam day of the latest reaction, as "dd/mm".
export function reactedDays(
  latest: ReadonlyMap<string, LatestReaction>,
): Map<string, string> {
  const days = new Map<string, string>();
  for (const [key, reaction] of latest)
    days.set(key, formatDayShort(vnDateString(new Date(reaction.at))));
  return days;
}

// started_at of every solids log: a meal is a solids log, typed by hand or
// with foods.
export function solidsTimes(logs: readonly LogLike[]): string[] {
  return logs
    .filter((log) => log.type === "solids")
    .map((log) => log.started_at);
}

// The Vietnam day ("YYYY-MM-DD") the 14 learning days start on: the day of
// the baby's first meal. null when it is not known.
// firstSolidsAt: what the first-solids query answered; undefined while it has
// no answer, and then the day is not known whatever is in hand (R114).
// inHand: the meals the caller holds itself, which the answer may not count
// yet: one not sent, or the one being written. The earliest of all decides.
export function learningStart(
  firstSolidsAt: string | null | undefined,
  inHand: readonly string[],
): string | null {
  if (firstSolidsAt === undefined) return null;
  let earliest =
    firstSolidsAt === null ? Number.NaN : Date.parse(firstSolidsAt);
  for (const at of inHand) {
    const time = Date.parse(at);
    if (Number.isNaN(earliest) || time < earliest) earliest = time;
  }
  return Number.isNaN(earliest) ? null : vnDateString(new Date(earliest));
}

// D15: whether `day` is one of the 14 days that start on `start`.
export function isLearningDay(day: string, start: string): boolean {
  return day >= start && day <= addDays(start, 13);
}
