import { describe, expect, it } from "vitest";
import { ALLERGENS, FOOD_GROUPS } from "./weaning";

// Spec 2026-12-30 R20, R21.
describe("the codes of Ăn dặm", () => {
  it("A1 C11: four food groups and nine allergens, in the spec's order", () => {
    expect(FOOD_GROUPS).toEqual(["starch", "protein", "veg", "fat"]);
    expect(ALLERGENS).toEqual([
      "egg",
      "milk",
      "fish",
      "shellfish",
      "peanut",
      "wheat",
      "soy",
      "sesame",
      "treenut",
    ]);
  });
});
