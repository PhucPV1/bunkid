import { foodKey, type MealDetails, type MealItem } from "./logDetails";
import {
  choiceRows,
  mealChoices,
  type FoodChoice,
  type OwnFoodLike,
} from "./meal";
import { FOOD_GROUPS } from "./weaning";
import type { FoodHistory } from "./weaningHistory";

// Spec 2026-12-30 R45: the chips of "Bản ghi" for a meal (or of "Thêm bản
// ghi": meal null): the catalogue, then the family's own foods by name. An own
// food the meal holds that `own` does not have (it was deleted, or `own` has
// not loaded) is a chip made from the meal's own copy of it: that copy is its
// item, and it sits in the row of the copy's first group.
export function editChoices(
  meal: MealDetails | null,
  own?: readonly OwnFoodLike[],
): FoodChoice[] {
  const choices = mealChoices(own);
  if (!meal) return choices;
  const known = new Set(choices.map((choice) => choice.key));
  const kept: FoodChoice[] = [];
  for (const item of meal.items) {
    if ("id" in item) continue;
    const key = foodKey(item);
    if (known.has(key)) continue;
    known.add(key);
    kept.push({
      key,
      item,
      name: item.name,
      group:
        FOOD_GROUPS.find((group) => item.groups.includes(group)) ??
        item.groups[0],
    });
  }
  if (kept.length === 0) return choices;
  const catalogue = choices.filter((choice) => "id" in choice.item);
  const ownFoods = choices.filter((choice) => !("id" in choice.item));
  // Both kinds of own food in one order, the one ownChoices gives its own.
  return [
    ...catalogue,
    ...[...ownFoods, ...kept].sort(
      (a, b) =>
        a.name.localeCompare(b.name, "vi") || a.key.localeCompare(b.key),
    ),
  ];
}

// The keys of the meal's foods that have a chip, in the meal's order: what is
// chosen when "Bản ghi" opens.
export function chosenKeys(
  meal: MealDetails,
  choices: readonly FoodChoice[],
): string[] {
  const chips = new Set(choices.map((choice) => choice.key));
  return meal.items.map(foodKey).filter((key) => chips.has(key));
}

// R38, R45: the foods as they would be saved.
// shown: the chosen foods, by group and then in the order of `choices`, as
// buildMeal orders them. A food the meal already had is its stored item, copy
// and `fresh` untouched; a food added now is the choice's item, with
// fresh: true when `history` does not have it (no history: never).
// hidden: the meal's foods that have no chip, in their old order.
// Neither the limit of 20 foods nor "nothing changed" is judged here.
export function editedItems(input: {
  meal: MealDetails | null;
  selected: readonly string[];
  choices: readonly FoodChoice[];
  history?: ReadonlyMap<string, FoodHistory> | null;
}): { shown: MealItem[]; hidden: MealItem[] } {
  const stored = input.meal?.items ?? [];
  const storedBy = new Map(stored.map((item) => [foodKey(item), item]));
  const chosen = new Set(input.selected);
  const rows = choiceRows(input.choices);
  const taken = new Set<string>();
  const shown: MealItem[] = [];
  for (const group of FOOD_GROUPS)
    for (const choice of rows[group]) {
      if (!chosen.has(choice.key) || taken.has(choice.key)) continue;
      taken.add(choice.key);
      const had = storedBy.get(choice.key);
      if (had) shown.push(had);
      else {
        const fresh = input.history != null && !input.history.has(choice.key);
        shown.push(
          fresh ? { ...choice.item, fresh: true } : { ...choice.item },
        );
      }
    }
  const chips = new Set(input.choices.map((choice) => choice.key));
  return {
    shown,
    hidden: stored.filter((item) => !chips.has(foodKey(item))),
  };
}
