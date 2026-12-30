// Spec 2026-12-30 R20: the four food groups, in the order every screen lists them.
export const FOOD_GROUPS = ["starch", "protein", "veg", "fat"] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];

// Spec 2026-12-30 R21: the nine groups of foods that most often cause an
// allergy, in the spec's order.
export const ALLERGENS = [
  "egg",
  "milk",
  "fish",
  "shellfish",
  "peanut",
  "wheat",
  "soy",
  "sesame",
  "treenut",
] as const;
export type Allergen = (typeof ALLERGENS)[number];
