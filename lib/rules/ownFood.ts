import {
  ALLERGENS,
  FOOD_GROUPS,
  type Allergen,
  type FoodGroup,
} from "./weaning";

// Spec 2026-12-30 R39: a food of the family's own while it is being declared
// on the screen "Món của nhà": the name as typed, the groups and the
// allergens in the order they were tapped.
export type OwnFoodDraft = {
  name: string;
  groups: readonly FoodGroup[];
  allergens: readonly Allergen[];
};

// What is sent to own_foods (R16).
export type OwnFoodInput = {
  name: string;
  groups: FoodGroup[];
  allergens: Allergen[];
};

// Two names are the same food when they differ only by the case of their
// letters and by the spaces around them, as the unique index of own_foods has
// it.
const sameAs = (name: string) => name.trim().toLocaleLowerCase("vi");

// R40: what stops "Lưu món", or null. One thing at a time, in the order the
// spec lists them: no name, no group, a name that is taken.
// `taken`: the names of the own foods this device knows.
export function ownFoodDraftError(
  draft: OwnFoodDraft,
  taken: readonly string[],
): "Nhập tên món" | "Chọn ít nhất một nhóm chất" | "Đã có món tên này" | null {
  const name = sameAs(draft.name);
  if (name === "") return "Nhập tên món";
  if (draft.groups.length === 0) return "Chọn ít nhất một nhóm chất";
  if (taken.some((other) => sameAs(other) === name)) return "Đã có món tên này";
  return null;
}

// What is sent: the name without the spaces around it, the groups in the order
// of FOOD_GROUPS, the allergens in the order of ALLERGENS. Also what the sheet
// opens with for a food that is there already (R41): in a row of own_foods the
// codes are plain text, and one this build does not know is left out.
export function ownFoodInput(draft: {
  name: string;
  groups: readonly string[];
  allergens: readonly string[];
}): OwnFoodInput {
  return {
    name: draft.name.trim(),
    groups: FOOD_GROUPS.filter((group) => draft.groups.includes(group)),
    allergens: ALLERGENS.filter((code) => draft.allergens.includes(code)),
  };
}
