import { describe, expect, it } from "vitest";
import {
  ALLERGENS,
  daysToOpen,
  deviceWeaningPhase,
  FOOD_GROUPS,
  showsTryOutRow,
  weaningPhase,
} from "./weaning";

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

// Spec 2026-12-30 R76, R85: the count of the reading page and of its card.
describe("daysToOpen", () => {
  it("D/C31: thirty days on the first day of the reading pages, one on the last", () => {
    expect([153, 163, 182].map(daysToOpen)).toEqual([30, 20, 1]);
  });
});

// Spec 2026-12-30 R5: the owner can open Ăn dặm early on one device.
describe("deviceWeaningPhase", () => {
  it("B1 C1: the owner's try-out opens the phase before it opens by age", () => {
    expect(
      [111, 163].map((ageDays) =>
        deviceWeaningPhase({ ageDays, owner: true, tryOut: true }),
      ),
    ).toEqual(["open", "open"]);
  });

  it("B1 C2: without the try-out, or on a device that is not the owner's, the phase follows the age", () => {
    expect(
      deviceWeaningPhase({ ageDays: 111, owner: true, tryOut: false }),
    ).toBe("closed");
    expect(
      deviceWeaningPhase({ ageDays: 163, owner: true, tryOut: false }),
    ).toBe("preview");
    expect(
      deviceWeaningPhase({ ageDays: 111, owner: false, tryOut: true }),
    ).toBe("closed");
    expect(
      deviceWeaningPhase({ ageDays: 163, owner: false, tryOut: true }),
    ).toBe("preview");
  });

  it("B1 C3: from day 183 the phase is open for everyone, whatever the try-out says", () => {
    expect(
      deviceWeaningPhase({ ageDays: 183, owner: true, tryOut: true }),
    ).toBe("open");
    expect(
      deviceWeaningPhase({ ageDays: 183, owner: false, tryOut: false }),
    ).toBe("open");
    expect(
      deviceWeaningPhase({ ageDays: 212, owner: false, tryOut: false }),
    ).toBe("open");
  });
});

describe("showsTryOutRow", () => {
  it("B1 C4: only the owner has the row, and only before day 183", () => {
    expect(showsTryOutRow({ ageDays: 0, owner: true })).toBe(true);
    expect(showsTryOutRow({ ageDays: 182, owner: true })).toBe(true);
    expect(showsTryOutRow({ ageDays: 183, owner: true })).toBe(false);
    expect(showsTryOutRow({ ageDays: 111, owner: false })).toBe(false);
  });
});
