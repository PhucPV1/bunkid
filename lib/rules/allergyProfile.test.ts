import { describe, expect, it } from "vitest";
import { profileAllergens, profileNamesFood } from "./allergyProfile";

// The user's own rule of 2026-12-31 (plan E1, Spec Deviations): what the free
// text of the baby's allergy profile names.
describe("profileAllergens", () => {
  it("E1/C26: the groups of common allergens the text names, as whole words, however they were typed", () => {
    const text = "Dị ứng đạm sữa bò";
    expect(text.normalize("NFD")).not.toBe(text);
    for (const [profile, groups] of [
      [text, ["milk"]],
      [text.normalize("NFD"), ["milk"]],
      ["đậu phộng, trứng", ["egg", "peanut"]],
      ["HẢI SẢN", ["fish", "shellfish"]],
      ["các loại hạt", ["treenut"]],
      ["Sữa đậu nành", ["milk", "soy"]],
    ] as const)
      expect(profileAllergens(profile), profile).toEqual(groups);
  });

  it("E1/C26: a word that only looks like one, a word without its accents, and no text name nothing", () => {
    for (const profile of [
      "cà chua",
      "nổi mề đay",
      "mẹ dị ứng",
      // Ends like one, starts like one.
      "Nutricá",
      "cáp",
      "di ung sua bo",
      "Không có",
      "",
      null,
    ])
      expect(profileAllergens(profile), String(profile)).toEqual([]);
  });

  it("E1/C26: the words may stand anywhere in the text, next to any sign", () => {
    expect(profileAllergens("(tôm);cua/ghẹ")).toEqual(["shellfish"]);
    expect(profileAllergens("Lúa\nmì")).toEqual(["wheat"]);
    expect(profileAllergens("mè.")).toEqual(["sesame"]);
  });
});

describe("profileNamesFood", () => {
  it("E1/C27: a food counts as named by its whole name, one with a comma by either part of it", () => {
    expect(profileNamesFood("từng nổi mẩn vì THỊT LỢN", "Thịt lợn")).toBe(true);
    expect(profileNamesFood("thịt", "Thịt lợn")).toBe(false);
    expect(profileNamesFood("cà chua", "Cá")).toBe(false);
    for (const profile of ["nui", "mì trứng"])
      expect(profileNamesFood(profile, "Mì, nui"), profile).toBe(true);
    for (const profile of [null, "", "  "])
      expect(profileNamesFood(profile, "Cá"), String(profile)).toBe(false);
  });
});
