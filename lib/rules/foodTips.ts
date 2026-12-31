import { type Food, foodGroupName, FOODS } from "@/lib/content/foods";
import { profileAllergens, profileNamesFood } from "./allergyProfile";
import type { LogLike } from "./describeLog";
import { foodKey, mealDetails } from "./logDetails";
import { mealGroups, type OwnFoodLike } from "./meal";
import { FOOD_GROUPS, type FoodGroup } from "./weaning";
import { isMeatFishEgg } from "./weaningDays";
import { allergenStates, foodHistory, latestReactions } from "./weaningHistory";

// Spec 2026-12-30 R78: a food of the catalogue to try this week, and why.
// reason: "Thịt, cá, trứng", "Nhóm dễ dị ứng", or the name of the food group.
export type FoodTip = {
  id: string;
  name: string;
  why: "animal" | "allergen" | "group";
  reason: string;
};

// R78, step 3: the group with the fewest foods tried, the first of
// FOOD_GROUPS when several have as few. A food of the catalogue counts in its
// group, one of the family's own in every group its latest meal kept of it.
function leastTriedGroup(logs: readonly LogLike[]): FoodGroup {
  // By foodKey: the groups of each food tried.
  const tried = new Map<string, { at: number; groups: FoodGroup[] }>();
  for (const log of logs) {
    if (log.type !== "solids") continue;
    const at = Date.parse(log.started_at);
    for (const item of mealDetails(log.details)?.items ?? []) {
      const key = foodKey(item);
      const had = tried.get(key);
      if (!had || had.at < at)
        tried.set(key, { at, groups: mealGroups([item]) });
    }
  }
  const count = (group: FoodGroup) =>
    [...tried.values()].filter((food) => food.groups.includes(group)).length;
  return FOOD_GROUPS.reduce((least, group) =>
    count(group) < count(least) ? group : least,
  );
}

// logs: the whole-life list of R18, of any type and in any order. At most
// three foods the baby has not had, one for each `why`; a step that finds none
// is left out.
// The user's rule of 2026-12-31, stricter than R78: a food that caused a
// reaction is never offered, nor is any food of an allergen group that has a
// reaction. A baby who reacted to sesame seeds must not be offered sesame oil.
// The user's second rule of that day: nor is any food of an allergen group the
// baby's allergy profile names, or a food the profile names itself. profile:
// its text (babies.allergies); left out, null or blank it changes nothing.
// ownFoods: the family's list: what it says now of a food the baby reacted to
// decides which groups those are (allergenStates).
export function foodTips(
  logs: readonly LogLike[],
  profile: string | null = null,
  ownFoods: readonly OwnFoodLike[] = [],
): FoodTip[] {
  const tried = foodHistory(logs);
  const reacted = latestReactions(logs);
  const groups = new Map(
    allergenStates(logs, ownFoods).map(({ code, state }) => [code, state]),
  );
  const stateOf = ({ allergen }: Food) =>
    allergen === undefined ? null : groups.get(allergen);
  const named = profileAllergens(profile);
  const inProfile = ({ allergen, name }: Food) =>
    (allergen !== undefined && named.includes(allergen)) ||
    profileNamesFood(profile, name);
  const left = FOODS.foods.filter((food) => {
    const key = foodKey({ id: food.id });
    return (
      !tried.has(key) &&
      !reacted.has(key) &&
      stateOf(food) !== "reacted" &&
      !inProfile(food)
    );
  });

  const tips: FoodTip[] = [];
  const offer = (
    why: FoodTip["why"],
    reason: string,
    fits: (food: Food) => boolean,
  ) => {
    const food = left.find(fits);
    if (food) tips.push({ id: food.id, name: food.name, why, reason });
  };
  offer(
    "animal",
    "Thịt, cá, trứng",
    (food) => isMeatFishEgg({ id: food.id }) && food.allergen === undefined,
  );
  offer("allergen", "Nhóm dễ dị ứng", (food) => stateOf(food) === "untried");
  const group = leastTriedGroup(logs);
  offer(
    "group",
    foodGroupName(group),
    (food) => food.group === group && tips.every((tip) => tip.id !== food.id),
  );
  return tips;
}
