import { foodById } from "@/lib/content/foods";
import { WEANING } from "@/lib/content/weaning";
import { addDays, formatDayShort } from "./days";
import type { LogLike } from "./describeLog";
import { detailsSchemas, foodKey, mealDetails } from "./logDetails";
import { ownChoices, type OwnFoodLike } from "./meal";
import { vnDateString } from "./time";
import { ALLERGENS, type Allergen } from "./weaning";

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

// A key made by foodKey names a food the book of foods can show when it is a
// food of the family's own ("own …"), or a food the catalogue still has
// ("id …", R13).
function canShow(key: string): boolean {
  return !key.startsWith("id ") || foodById(key.slice(3)) !== undefined;
}

// R50: how many foods the baby has tried, how many caused a reaction, and the
// line that says so: "Chưa thử món nào", "{k} món" or
// "{k} món · {r} món có phản ứng".
export type TriedCount = { tried: number; reacted: number; text: string };

// A food counts as tried once a meal with foods had it, and as reacted once a
// reaction named it, whether or not a meal with it is still in the list.
export function triedCount(logs: readonly LogLike[]): TriedCount {
  const count = (keys: Iterable<string>) => [...keys].filter(canShow).length;
  const tried = count(foodHistory(logs).keys());
  const reacted = count(latestReactions(logs).keys());
  const text =
    tried === 0
      ? "Chưa thử món nào"
      : reacted === 0
        ? `${tried} món`
        : `${tried} món · ${reacted} món có phản ứng`;
  return { tried, reacted, text };
}

// R51: one of the nine groups of common allergens.
export type AllergenState =
  | {
      code: Allergen;
      state: "reacted";
      // The food of the latest reaction that carries the group, the Vietnam
      // day of that reaction as "dd/mm", and its first sign in lower case
      // (null when the content has none of its signs any more).
      food: string;
      day: string;
      sign: string | null;
    }
  // meals: how many meals with foods had a food that carries the group.
  | { code: Allergen; state: "tried"; meals: number }
  | { code: Allergen; state: "untried" };

// The name of each sign of a reaction in lower case, by its code.
const SIGN_NAME = new Map(
  WEANING.signs.map((sign) => [sign.code, sign.name.toLocaleLowerCase("vi")]),
);
const STATE_ORDER = { reacted: 0, tried: 1, untried: 2 } as const;

// The nine groups: those with a reaction first, then those tried, then the
// rest; inside each part in the order of ALLERGENS.
// A food of the catalogue carries the group the catalogue gives it. A food of
// the family's own that is still in ownFoods carries what its row there says
// now, and has the name it has there, also in the meals and the reactions
// logged before the family changed it: a parent who adds "Sữa bò" to a food
// after a reaction must see it here at once. One that was deleted carries, in
// a meal, the allergens that meal kept of it; in a reaction, those its latest
// meal in the list kept (none when no meal of the list has it). A group has a
// reaction when the latest reaction with a food that carries it says so; that
// food is the first such food of the log.
// ownFoods: the family's list; left out or [] while it has not loaded.
export function allergenStates(
  logs: readonly LogLike[],
  ownFoods: readonly OwnFoodLike[] = [],
): AllergenState[] {
  // By foodKey: what the family's list says of a food.
  const listed = new Map<string, { name: string; allergens: Allergen[] }>();
  for (const { key, name, item } of ownChoices(ownFoods))
    if ("own" in item) listed.set(key, { name, allergens: item.allergens });
  const meals = new Map<Allergen, number>();
  // By foodKey: the allergens the latest meal kept of each own food.
  const kept = new Map<string, { at: number; allergens: Allergen[] }>();
  for (const log of logs) {
    if (log.type !== "solids") continue;
    const meal = mealDetails(log.details);
    if (!meal) continue;
    const at = Date.parse(log.started_at);
    const carried = new Set<Allergen>();
    for (const item of meal.items) {
      if ("id" in item) {
        const allergen = foodById(item.id)?.allergen;
        if (allergen) carried.add(allergen);
        continue;
      }
      const key = foodKey(item);
      for (const allergen of listed.get(key)?.allergens ?? item.allergens)
        carried.add(allergen);
      const had = kept.get(key);
      if (!had || had.at < at) kept.set(key, { at, allergens: item.allergens });
    }
    for (const allergen of carried)
      meals.set(allergen, (meals.get(allergen) ?? 0) + 1);
  }

  type Shown = { at: number; food: string; day: string; sign: string | null };
  const reacted = new Map<Allergen, Shown>();
  for (const log of logs) {
    if (log.type !== "reaction") continue;
    const parsed = detailsSchemas.reaction.safeParse(log.details);
    if (!parsed.success) continue;
    const at = Date.parse(log.started_at);
    const day = formatDayShort(vnDateString(new Date(log.started_at)));
    const code = parsed.data.signs.find((sign) => SIGN_NAME.has(sign));
    const sign = code === undefined ? null : (SIGN_NAME.get(code) ?? null);
    // The first food of the log that carries a group speaks for it.
    const named = new Set<Allergen>();
    for (const food of parsed.data.foods) {
      let name: string;
      let carried: readonly Allergen[];
      if ("id" in food) {
        const known = foodById(food.id);
        if (!known) continue;
        name = known.name;
        carried = known.allergen ? [known.allergen] : [];
      } else {
        const key = foodKey(food);
        const row = listed.get(key);
        name = row?.name ?? food.name;
        carried = row?.allergens ?? kept.get(key)?.allergens ?? [];
      }
      for (const allergen of carried) {
        if (named.has(allergen)) continue;
        named.add(allergen);
        const had = reacted.get(allergen);
        if (!had || had.at < at)
          reacted.set(allergen, { at, food: name, day, sign });
      }
    }
  }

  const states = ALLERGENS.map((code): AllergenState => {
    const shown = reacted.get(code);
    if (shown)
      return {
        code,
        state: "reacted",
        food: shown.food,
        day: shown.day,
        sign: shown.sign,
      };
    const count = meals.get(code);
    return count === undefined
      ? { code, state: "untried" }
      : { code, state: "tried", meals: count };
  });
  // Array.prototype.sort is stable: inside a part the order stays ALLERGENS'.
  return states.sort((a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state]);
}
