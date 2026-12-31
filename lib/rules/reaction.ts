import { foodById } from "@/lib/content/foods";
import { WEANING } from "@/lib/content/weaning";
import { lowerNames, type LogLike } from "./describeLog";
import {
  detailsSchemas,
  foodKey,
  mealDetails,
  type ReactionDetails,
  type ReactionFood,
} from "./logDetails";
import { formatVnTime, vnDateString } from "./time";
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

// R59: the meal Hôm nay asks about. foods: the names of its new foods in
// lower case, joined by ", ".
export type ReactionAsk = { mealId: string; startedAt: string; foods: string };

const ASK_MS = 24 * HOUR_MS;

// R59: of the meals with a new food that started in the last 24 hours, the
// latest; null when there is none, or when a reaction to one of its new foods
// has started since. Only that one meal is looked at: once it is answered, no
// older one is asked about in its place.
export function reactionAsk(
  logs: readonly (LogLike & { id: string })[],
  now: Date,
): ReactionAsk | null {
  let since = now.getTime() - ASK_MS;
  let meal: { id: string; startedAt: string; tried: ReactionChoice[] } | null =
    null;
  for (const log of logs) {
    const at = Date.parse(log.started_at);
    if (log.type !== "solids" || at < since) continue;
    const { foods, fresh } = foodsOfMeal(log.details);
    const tried = foods.filter((choice) => fresh.includes(choice.key));
    if (tried.length === 0) continue;
    since = at;
    meal = { id: log.id, startedAt: log.started_at, tried };
  }
  if (!meal) return null;
  const { id, startedAt, tried } = meal;
  const answered = logs.some((log) => {
    if (log.type !== "reaction" || Date.parse(log.started_at) < since)
      return false;
    const reaction = detailsSchemas.reaction.safeParse(log.details);
    return (
      reaction.success &&
      reaction.data.foods.some((food) =>
        tried.some((choice) => choice.key === foodKey(food)),
      )
    );
  });
  if (answered) return null;
  return {
    mealId: id,
    startedAt,
    foods: lowerNames(tried.map((choice) => choice.name)),
  };
}

// R60: the two lines of that card. A meal it asks about started today or
// yesterday.
export function reactionAskText(
  ask: ReactionAsk,
  babyName: string,
  now: Date,
): { title: string; sub: string } {
  const at = new Date(ask.startedAt);
  const day = vnDateString(at) === vnDateString(now) ? "" : " hôm qua";
  return {
    title: `${babyName} vừa thử ${ask.foods} lần đầu`,
    sub: `Lúc ${formatVnTime(at)}${day}. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?`,
  };
}
