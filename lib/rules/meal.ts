import { foodById, FOODS } from "@/lib/content/foods";
import { foodKey, type MealDetails, type MealItem } from "./logDetails";
import { FOOD_GROUPS, type FoodGroup } from "./weaning";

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

export type MealAmount = MealDetails["amount"];

// R38: the details of a meal: the chosen foods by group, then in the order
// the choices come in (the catalogue's). A key chosen twice is one food. null
// when no chosen key is a known choice.
export function buildMeal(input: {
  selected: readonly string[];
  choices: readonly FoodChoice[];
  amount: MealAmount;
}): MealDetails | null {
  const chosen = new Set(input.selected);
  const rows = choiceRows(input.choices);
  const taken = new Set<string>();
  const items: MealItem[] = [];
  for (const group of FOOD_GROUPS)
    for (const choice of rows[group]) {
      if (!chosen.has(choice.key) || taken.has(choice.key)) continue;
      taken.add(choice.key);
      items.push({ ...choice.item });
    }
  return items.length === 0 ? null : { items, amount: input.amount };
}
