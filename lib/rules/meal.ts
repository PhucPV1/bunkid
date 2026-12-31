import { foodById, FOODS } from "@/lib/content/foods";
import { AMOUNT, lowerNames, type LogLike } from "./describeLog";
import {
  detailsSchemas,
  foodKey,
  mealDetails,
  type MealDetails,
  type MealItem,
} from "./logDetails";
import { ALLERGENS, FOOD_GROUPS, type FoodGroup } from "./weaning";
import type { FoodHistory } from "./weaningHistory";

// Spec 2026-12-30 §7.0: the food groups a list of foods covers, in the order
// of FOOD_GROUPS. A food of the catalogue has one group, a food of the
// family's own the groups it was given. An id the catalogue no longer has
// brings nothing (R13).
export function mealGroups(items: readonly MealItem[]): FoodGroup[] {
  const found = new Set<FoodGroup>();
  for (const item of items) {
    if ("id" in item) {
      const food = foodById(item.id);
      if (food) found.add(food.group);
    } else for (const group of item.groups) found.add(group);
  }
  return FOOD_GROUPS.filter((group) => found.has(group));
}

// The name of each group in lower case, from the content file.
const GROUP_NAME = new Map(
  FOODS.groups.map((group) => [group.code, group.name.toLocaleLowerCase("vi")]),
);

// §7.0: the groups a bowl lacks, in lower case and in the order of
// FOOD_GROUPS: two names joined by " và ", three or more by commas with
// " và " before the last. "" when none is missing.
export function missingGroupsText(present: readonly FoodGroup[]): string {
  const names = FOOD_GROUPS.filter((group) => !present.includes(group)).map(
    (group) => GROUP_NAME.get(group) ?? group,
  );
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} và ${names[names.length - 1]}`;
}

// R35: the line under the four group tiles, and its colour.
export type MealVerdict =
  | { kind: "empty"; text: "Chưa chọn món nào."; tone: "muted" }
  | { kind: "full"; text: "Đủ 4 nhóm."; tone: "good" }
  | { kind: "learning"; text: "Đang tập ăn, chưa chấm thiếu."; tone: "muted" }
  | { kind: "unknown"; text: null; tone: null }
  | { kind: "missing"; text: string; tone: "warn" };

// learning: true when the meal's day is one of the 14 learning days, false
// when not, null when the first day is not known (R114: then nothing is
// marked as missing).
export function mealVerdict(input: {
  items: readonly MealItem[];
  learning: boolean | null;
}): MealVerdict {
  if (input.items.length === 0)
    return { kind: "empty", text: "Chưa chọn món nào.", tone: "muted" };
  const present = mealGroups(input.items);
  if (present.length === FOOD_GROUPS.length)
    return { kind: "full", text: "Đủ 4 nhóm.", tone: "good" };
  if (input.learning === null)
    return { kind: "unknown", text: null, tone: null };
  if (input.learning)
    return {
      kind: "learning",
      text: "Đang tập ăn, chưa chấm thiếu.",
      tone: "muted",
    };
  return {
    kind: "missing",
    text: `Thiếu ${missingGroupsText(present)}.`,
    tone: "warn",
  };
}

// R42: what the second line of a meal with foods says in Nhật ký.
export type MealLine = {
  verdict: { text: string; tone: "good" | "warn" } | null;
  // "{names in lower case, joined by ", "} là món mới", or null.
  fresh: string | null;
};

// learning as in mealVerdict: true inside the 14 learning days, false outside,
// null when the first day is not known. A bowl with the four groups always
// says so; one that lacks groups names them only outside the learning days
// (R114), and here without a full stop. The new foods are those the meal
// marked fresh, in the meal's order; one the catalogue no longer has is left
// out (R13). null when the line has nothing to say.
export function mealLine(
  meal: MealDetails,
  learning: boolean | null,
): MealLine | null {
  const present = mealGroups(meal.items);
  const verdict: MealLine["verdict"] =
    present.length === FOOD_GROUPS.length
      ? { text: "Đủ 4 nhóm", tone: "good" }
      : learning === false
        ? { text: `Thiếu ${missingGroupsText(present)}`, tone: "warn" }
        : null;
  const names = meal.items
    .filter((item) => item.fresh === true)
    .map((item) => ("id" in item ? foodById(item.id)?.name : item.name))
    .filter((name) => name !== undefined)
    .map((name) => name.toLocaleLowerCase("vi"));
  const fresh = names.length > 0 ? `${names.join(", ")} là món mới` : null;
  return verdict === null && fresh === null ? null : { verdict, fresh };
}

export const capitalised = (text: string): string =>
  text.charAt(0).toLocaleUpperCase("vi") + text.slice(1);

// R72: the first line of a meal in the list of a day: its foods in lower case
// with one capital, or what was typed by hand, then the amount. "Ăn dặm" in
// place of the foods when the catalogue has none of them any more (R13), and
// the words of the diary for a meal the schema refuses (R124).
export function mealTitle(details: unknown): string {
  const parsed = detailsSchemas.solids.safeParse(details);
  if (!parsed.success) return "Bản ghi không hợp lệ";
  const meal = parsed.data;
  const foods =
    "items" in meal
      ? capitalised(
          lowerNames(
            meal.items.map((item) =>
              "id" in item ? foodById(item.id)?.name : item.name,
            ),
          ),
        )
      : meal.food;
  return `${foods || "Ăn dặm"} · ${AMOUNT[meal.amount]}`;
}

// One chip of the chooser: a food, the key it is told apart by, and the row
// of the group it sits in.
export type FoodChoice = {
  key: string;
  item: MealItem;
  name: string;
  group: FoodGroup;
};

// R22: the 49 foods of the catalogue, in its order.
export function catalogueChoices(): FoodChoice[] {
  return FOODS.foods.map((food) => ({
    key: foodKey({ id: food.id }),
    item: { id: food.id },
    name: food.name,
    group: food.group,
  }));
}

// A row of own_foods, as far as the chooser reads it.
export type OwnFoodLike = {
  id: string;
  name: string;
  groups: readonly string[];
  allergens: readonly string[];
};

// R33, R38: the family's own foods as choices, by name: in the order of the
// Vietnamese alphabet, upper and lower case together. Each sits in the row of
// its first group and carries what a meal keeps of it: its name, and its
// groups and allergens in the order of FOOD_GROUPS and ALLERGENS, without a
// code this build does not know. A row no meal could hold (R11) is left out:
// a meal with it would be one the schema refuses.
export function ownChoices(rows: readonly OwnFoodLike[]): FoodChoice[] {
  const choices: FoodChoice[] = [];
  for (const row of rows) {
    const item = {
      own: row.id,
      name: row.name.trim(),
      groups: FOOD_GROUPS.filter((group) => row.groups.includes(group)),
      allergens: ALLERGENS.filter((code) => row.allergens.includes(code)),
    } satisfies MealItem;
    if (mealDetails({ items: [item], amount: "some" }) === null) continue;
    choices.push({
      key: foodKey(item),
      item,
      name: item.name,
      group: item.groups[0],
    });
  }
  // Two names that sort alike keep one order, whatever order the rows came in.
  return choices.sort(
    (a, b) => a.name.localeCompare(b.name, "vi") || a.key.localeCompare(b.key),
  );
}

// R33, R115: every chip of the chooser: the catalogue in its order, then the
// family's own foods. Without a list of those (not loaded), the catalogue.
export function mealChoices(own?: readonly OwnFoodLike[]): FoodChoice[] {
  return [...catalogueChoices(), ...ownChoices(own ?? [])];
}

// R33: the chips of each group row, keeping the order they come in.
export function choiceRows(
  choices: readonly FoodChoice[],
): Record<FoodGroup, FoodChoice[]> {
  const rows: Record<FoodGroup, FoodChoice[]> = {
    starch: [],
    protein: [],
    veg: [],
    fat: [],
  };
  for (const choice of choices) rows[choice.group].push(choice);
  return rows;
}

// R33: the rows of the chooser: in each row the foods the baby has had come
// first, the one in most meals first; foods with as many meals, and those the
// baby has not had, keep the order they come in. A null history (the list of
// meals is not loaded, R123) keeps the order given.
export function orderedRows(
  history: ReadonlyMap<string, FoodHistory> | null,
  choices: readonly FoodChoice[],
): Record<FoodGroup, FoodChoice[]> {
  const rows = choiceRows(choices);
  if (history === null) return rows;
  const meals = (choice: FoodChoice) => history.get(choice.key)?.meals ?? 0;
  // Array.prototype.sort is stable: ties stay as they were.
  for (const group of FOOD_GROUPS)
    rows[group].sort((a, b) => meals(b) - meals(a));
  return rows;
}

// R34: keys of the foods no meal with foods has had: they carry the tag
// "mới". Empty while the history is not loaded.
export function newKeys(
  history: ReadonlyMap<string, FoodHistory> | null,
  choices: readonly FoodChoice[],
): Set<string> {
  const keys = new Set<string>();
  if (history === null) return keys;
  for (const choice of choices)
    if (!history.has(choice.key)) keys.add(choice.key);
  return keys;
}

export type MealAmount = MealDetails["amount"];

// R38: the details of a meal: the chosen foods by group, then in the order
// the choices come in (the catalogue's). A key chosen twice is one food. null
// when no chosen key is a known choice. A chosen food the history does not
// have is saved with fresh: true; without a history no food is.
export function buildMeal(input: {
  selected: readonly string[];
  choices: readonly FoodChoice[];
  amount: MealAmount;
  history?: ReadonlyMap<string, FoodHistory> | null;
}): MealDetails | null {
  const chosen = new Set(input.selected);
  const rows = choiceRows(input.choices);
  const taken = new Set<string>();
  const items: MealItem[] = [];
  for (const group of FOOD_GROUPS)
    for (const choice of rows[group]) {
      if (!chosen.has(choice.key) || taken.has(choice.key)) continue;
      taken.add(choice.key);
      const fresh = input.history != null && !input.history.has(choice.key);
      items.push(fresh ? { ...choice.item, fresh: true } : { ...choice.item });
    }
  return items.length === 0 ? null : { items, amount: input.amount };
}

// R36: a bowl the baby had lately: the keys of its foods, and their names in
// lower case joined by " · ", the first letter in upper case.
export type Bowl = { keys: string[]; label: string };

const MAX_BOWLS = 4;

// Up to 4 different bowls of the meals with foods, newest first. Two bowls
// are the same when they have the same foods, in whatever order. Only bowls
// whose every food is among `choices` count: one with a food that is gone is
// passed over and takes none of the four places (R120). The list may hold
// logs of any type and comes in no order to rely on.
export function recentBowls(
  logs: readonly LogLike[],
  choices: readonly FoodChoice[],
): Bowl[] {
  const names = new Map(choices.map((choice) => [choice.key, choice.name]));
  const newestFirst = logs
    .filter((log) => log.type === "solids")
    .map((log) => ({ log, at: Date.parse(log.started_at) }))
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  const bowls: Bowl[] = [];
  const seen = new Set<string>();
  // Meals are read one by one and only until four bowls are found.
  for (const { log } of newestFirst) {
    const meal = mealDetails(log.details);
    if (!meal) continue;
    const keys = meal.items.map(foodKey);
    if (!keys.every((key) => names.has(key))) continue;
    const foods = [...keys].sort().join("|");
    if (seen.has(foods)) continue;
    seen.add(foods);
    const text = keys
      .map((key) => (names.get(key) ?? "").toLocaleLowerCase("vi"))
      .join(" · ");
    bowls.push({ keys, label: capitalised(text) });
    if (bowls.length === MAX_BOWLS) break;
  }
  return bowls;
}
