import { foodById } from "@/lib/content/foods";
import { WEANING } from "@/lib/content/weaning";
import type { LogLike } from "./describeLog";
import {
  detailsSchemas,
  foodKey,
  mealDetails,
  type ReactionDetails,
  type ReactionFood,
} from "./logDetails";
import { HOUR_MS } from "./typedTime";

// Spec 2026-12-30 R57: a food the sheet "Phản ứng sau ăn" offers: its key
// (foodKey), what is saved of it, and its name.
export type ReactionChoice = { key: string; food: ReactionFood; name: string };

// The foods of one meal, in its order, and the keys of its new ones. A food
// the catalogue no longer has is left out (R13); a meal typed by hand, or one
// that cannot be read, has none.
export function foodsOfMeal(details: unknown): {
  foods: ReactionChoice[];
  fresh: string[];
} {
  const foods: ReactionChoice[] = [];
  const fresh: string[] = [];
  for (const item of mealDetails(details)?.items ?? []) {
    const key = foodKey(item);
    if ("id" in item) {
      const known = foodById(item.id);
      if (!known) continue;
      foods.push({ key, food: { id: item.id }, name: known.name });
    } else {
      const { own, name } = item;
      foods.push({ key, food: { own, name }, name });
    }
    if (item.fresh) fresh.push(key);
  }
  return { foods, fresh };
}

const RECENT_MS = 48 * HOUR_MS;

// R57: the foods of the meals that started in the last 48 hours, the newest
// meal first, each food once.
export function recentFoods(
  logs: readonly LogLike[],
  now: Date,
): ReactionChoice[] {
  const since = now.getTime() - RECENT_MS;
  const meals = logs
    .filter(
      (log) => log.type === "solids" && Date.parse(log.started_at) >= since,
    )
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at));
  const foods = new Map<string, ReactionChoice>();
  for (const { details } of meals)
    for (const choice of foodsOfMeal(details).foods)
      if (!foods.has(choice.key)) foods.set(choice.key, choice);
  return [...foods.values()];
}

// R55: what "Lưu" writes, or the one line that stops it. chosen: keys of
// `foods`; signs: codes, in any order. The foods are saved in the order they
// were offered, the signs in the order of the content (R23).
export function buildReaction({
  foods,
  chosen,
  signs,
  note,
}: {
  foods: readonly ReactionChoice[];
  chosen: readonly string[];
  signs: readonly string[];
  note: string;
}): { ok: true; details: ReactionDetails } | { ok: false; message: string } {
  const eaten = foods.filter((choice) => chosen.includes(choice.key));
  if (eaten.length === 0) return { ok: false, message: "Chọn món" };
  const shown = WEANING.signs.filter((sign) => signs.includes(sign.code));
  if (shown.length === 0)
    return { ok: false, message: "Chọn ít nhất một dấu hiệu" };
  const text = note.trim();
  const details: ReactionDetails = {
    foods: eaten.map((choice) => choice.food),
    signs: shown.map((sign) => sign.code),
    ...(text === "" ? {} : { note: text }),
  };
  // The schema takes at most 10 foods (R12): more would be saved as a log no
  // screen can read. Nothing else the sheet can hand over is refused by it.
  return detailsSchemas.reaction.safeParse(details).success
    ? { ok: true, details }
    : { ok: false, message: "Chọn tối đa 10 món" };
}
