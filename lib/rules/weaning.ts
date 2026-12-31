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

export type WeaningPhase = "closed" | "preview" | "open";

// Six months, counted in days as the nutrition stages are.
const OPEN_FROM_DAY = 183;
// The reading pages come thirty days earlier.
const PREVIEW_FROM_DAY = 153;

// Spec 2026-12-30 R1: what of Ăn dặm a baby of that age sees. It follows the
// age alone, worked out on the phone at every draw; the database has no flag.
export function weaningPhase(ageDays: number): WeaningPhase {
  if (ageDays >= OPEN_FROM_DAY) return "open";
  if (ageDays >= PREVIEW_FROM_DAY) return "preview";
  return "closed";
}

// Spec 2026-12-30 R76, R85: how many days until the phase opens by age, for a
// baby not there yet.
export function daysToOpen(ageDays: number): number {
  return OPEN_FROM_DAY - ageDays;
}

// Spec 2026-12-30 R5: whether Cài đặt has the try-out row: the owner's, and
// only until the phase opens by age.
export function showsTryOutRow(input: {
  ageDays: number;
  owner: boolean;
}): boolean {
  return input.owner && weaningPhase(input.ageDays) !== "open";
}

// R5: the phase this device shows. The try-out the owner turned on opens it
// early; it counts only while its row is there, so it means nothing on another
// member's device and nothing from day 183 on.
export function deviceWeaningPhase(input: {
  ageDays: number;
  owner: boolean;
  tryOut: boolean;
}): WeaningPhase {
  return input.tryOut && showsTryOutRow(input)
    ? "open"
    : weaningPhase(input.ageDays);
}
