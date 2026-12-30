import { describe, expect, it } from "vitest";
import { ALLERGENS, FOOD_GROUPS, weaningPhase } from "./weaning";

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

// Spec 2026-12-30 R1.
describe("weaningPhase", () => {
  it("A1 C25: closed before day 153, a preview on days 153 to 182, open from day 183", () => {
    expect([-5, 0, 152].map(weaningPhase)).toEqual([
      "closed",
      "closed",
      "closed",
    ]);
    expect([153, 182].map(weaningPhase)).toEqual(["preview", "preview"]);
    expect([183, 2000].map(weaningPhase)).toEqual(["open", "open"]);
  });
});
