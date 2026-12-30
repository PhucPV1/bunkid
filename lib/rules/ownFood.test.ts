import { describe, expect, it } from "vitest";
import { ownFoodDraftError, ownFoodInput, type OwnFoodDraft } from "./ownFood";

const draft = (over: Partial<OwnFoodDraft> = {}): OwnFoodDraft => ({
  name: "Bột gói",
  groups: ["starch"],
  allergens: [],
  ...over,
});

// Spec 2026-12-30 R40 (T14): what stops "Lưu món".
describe("ownFoodDraftError", () => {
  it("B3 C17: a name that is empty, or only spaces, is asked for", () => {
    expect(ownFoodDraftError(draft({ name: "" }), [])).toBe("Nhập tên món");
    expect(ownFoodDraftError(draft({ name: "   " }), [])).toBe("Nhập tên món");
  });

  it("B3 C18: a food with no group is asked for one", () => {
    expect(ownFoodDraftError(draft({ groups: [] }), [])).toBe(
      "Chọn ít nhất một nhóm chất",
    );
  });

  it("B3 C19: a name an own food already has is refused, whatever the case and the spaces around it; a longer name is not that name", () => {
    const typed = draft({ name: " bột GÓI gạo sữa " });
    expect(ownFoodDraftError(typed, ["Bột gói gạo sữa"])).toBe(
      "Đã có món tên này",
    );
    expect(ownFoodDraftError(typed, ["Bột gói"])).toBeNull();
  });

  it("B3 C20: the missing group is said before the name that is taken", () => {
    expect(
      ownFoodDraftError(draft({ name: "Bột gói gạo sữa", groups: [] }), [
        "Bột gói gạo sữa",
      ]),
    ).toBe("Chọn ít nhất một nhóm chất");
  });
});

// Spec 2026-12-30 R16, R38: what is sent to own_foods.
describe("ownFoodInput", () => {
  it("B3 C21: the name without the spaces around it, the groups and the allergens in the order every screen lists them", () => {
    expect(
      ownFoodInput({
        name: "  Súp bí đỏ hộp ",
        groups: ["fat", "veg"],
        allergens: ["milk", "egg"],
      }),
    ).toStrictEqual({
      name: "Súp bí đỏ hộp",
      groups: ["veg", "fat"],
      allergens: ["egg", "milk"],
    });
  });
});
