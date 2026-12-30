import { describe, expect, it } from "vitest";
import { ART_ICON_NAMES } from "@/lib/art/iconMarkup";
import { LOG_TYPES } from "@/lib/rules/logDetails";
import { FOOD_GROUPS } from "@/lib/rules/weaning";
import {
  ART_FOR_LOG,
  CATEGORIES,
  CATEGORY_CHIP,
  CATEGORY_RING,
  CATEGORY_TINT,
  categoryOf,
  FOOD_GROUP_DOT,
  FOOD_GROUP_TOKEN,
} from "./categories";
import { ICON_PATHS } from "./icons";
import { TOKEN_NAMES } from "./tokens";

describe("log categories", () => {
  it("covers every log type", () => {
    expect(Object.keys(CATEGORIES).sort()).toEqual([...LOG_TYPES].sort());
  });

  it("uses the spec's token, icon and label for each type", () => {
    const withoutArt = Object.fromEntries(
      Object.entries(CATEGORIES).map(([type, { art: _art, ...rest }]) => [
        type,
        rest,
      ]),
    );
    expect(withoutArt).toEqual({
      breast: { token: "cat-feed", icon: "heart", label: "Bú mẹ" },
      bottle: { token: "cat-bottle", icon: "bottle", label: "Bú bình" },
      sleep: { token: "cat-sleep", icon: "moon", label: "Ngủ" },
      diaper: { token: "cat-diaper", icon: "drop", label: "Thay tã" },
      pump: { token: "cat-pump", icon: "cup", label: "Hút sữa" },
      tummy: { token: "cat-tummy", icon: "smile", label: "Nằm sấp" },
      medicine: { token: "cat-med", icon: "pill", label: "Thuốc" },
      temperature: { token: "cat-temp", icon: "thermo", label: "Nhiệt độ" },
      solids: { token: "cat-solids", icon: "bowl", label: "Ăn dặm" },
      water: { token: "cat-pump", icon: "glass", label: "Uống nước" },
      bath: { token: "cat-bath", icon: "bath", label: "Tắm" },
      note: { token: "cat-tummy", icon: "doc", label: "Ghi chú" },
      symptom: { token: "cat-med", icon: "pulse", label: "Triệu chứng" },
      reaction: { token: "cat-solids", icon: "alert", label: "Phản ứng" },
    });
  });

  // Spec 2026-12-24 R8.
  it("gives every log type its art icon", () => {
    expect(ART_FOR_LOG).toEqual({
      breast: "feed",
      bottle: "bottle",
      sleep: "sleep",
      diaper: "diaper",
      pump: "pump",
      tummy: "tummy",
      medicine: "med",
      temperature: "temp",
      solids: "solids",
      water: "water",
      bath: "bath",
      note: "note",
      symptom: "symptom",
      reaction: "symptom",
    });
    for (const type of LOG_TYPES) {
      expect(CATEGORIES[type].art, type).toBe(ART_FOR_LOG[type]);
      expect(ART_ICON_NAMES).toContain(ART_FOR_LOG[type]);
    }
  });

  // Spec 2026-12-30 R26: Ăn dặm has its own orange; icon, art and label stay.
  it("A1 C5: solids wears cat-solids with the bowl, its art and its label", () => {
    expect(CATEGORIES.solids).toEqual({
      token: "cat-solids",
      icon: "bowl",
      art: "solids",
      label: "Ăn dặm",
    });
  });

  // Spec 2026-12-30 R10: the tile of Triệu chứng in the orange of Ăn dặm.
  it("A2 C12: reaction wears cat-solids with the alert icon and the art of Triệu chứng", () => {
    expect(CATEGORIES.reaction).toEqual({
      token: "cat-solids",
      icon: "alert",
      art: "symptom",
      label: "Phản ứng",
    });
    expect(ART_FOR_LOG.reaction).toBe("symptom");
    expect(categoryOf("reaction")).toBe(CATEGORIES.reaction);
  });

  it("categoryOf falls back to a neutral category for an unknown type", () => {
    expect(categoryOf("sleep")).toBe(CATEGORIES.sleep);
    expect(categoryOf("vaccine")).toEqual({
      token: "cat-med",
      icon: "doc",
      art: "note",
      label: "Bản ghi",
    });
    expect(categoryOf("sleep").art).toBe("sleep");
    expect(categoryOf("toString").label).toBe("Bản ghi");
  });

  it("every token and icon exists", () => {
    for (const { token, icon } of Object.values(CATEGORIES)) {
      expect(TOKEN_NAMES).toContain(token);
      expect(ICON_PATHS[icon]).toBeTruthy();
    }
  });
});

describe("category class maps", () => {
  it("CATEGORY_CHIP tints every category with its own colour", () => {
    expect(CATEGORY_CHIP["cat-feed"]).toBe("bg-cat-feed/15 text-cat-feed");
    expect(Object.keys(CATEGORY_CHIP)).toHaveLength(10);
  });

  // Spec 2026-12-24 R9: the mark of a running timer on an art-icon tile.
  it("CATEGORY_RING rings every category in its colour, without a fill", () => {
    expect(CATEGORY_RING["cat-sleep"]).toBe("ring-[3px] ring-cat-sleep/45");
    expect(Object.keys(CATEGORY_RING)).toHaveLength(10);
    for (const classes of Object.values(CATEGORY_RING))
      expect(classes).not.toContain("bg-");
  });

  // Spec 2026-12-24 D20: the fill of a tile of the Lớn lên page.
  it("CATEGORY_TINT lays every category at 10% over the opaque page colour, with no text colour", () => {
    expect(CATEGORY_TINT["cat-temp"]).toBe(
      "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10",
    );
    expect(Object.keys(CATEGORY_TINT)).toHaveLength(10);
    for (const [token, classes] of Object.entries(CATEGORY_TINT))
      expect(classes).toBe(
        `bg-bg bg-linear-to-b from-${token}/10 to-${token}/10`,
      );
  });

  // Spec 2026-12-30 R25.
  it("A1 C6: each of the three maps has a cat-solids line, ten lines in all", () => {
    expect(CATEGORY_CHIP["cat-solids"]).toBe(
      "bg-cat-solids/15 text-cat-solids",
    );
    expect(CATEGORY_TINT["cat-solids"]).toBe(
      "bg-bg bg-linear-to-b from-cat-solids/10 to-cat-solids/10",
    );
    expect(CATEGORY_RING["cat-solids"]).toBe("ring-[3px] ring-cat-solids/45");
    for (const map of [CATEGORY_CHIP, CATEGORY_TINT, CATEGORY_RING])
      expect(Object.keys(map)).toHaveLength(10);
  });

  // Spec 2026-12-30 R20: the dot of each food group.
  it("A1 C20: FOOD_GROUP_TOKEN gives each food group its colour", () => {
    expect(FOOD_GROUP_TOKEN).toEqual({
      starch: "cat-diaper",
      protein: "cat-med",
      veg: "cat-tummy",
      fat: "cat-bath",
    });
  });

  // A class written out in full, so Tailwind sees it.
  it("B1 C1: FOOD_GROUP_DOT is the class of each food group's dot, made from its token", () => {
    expect(FOOD_GROUP_DOT).toEqual({
      starch: "bg-cat-diaper",
      protein: "bg-cat-med",
      veg: "bg-cat-tummy",
      fat: "bg-cat-bath",
    });
    for (const group of FOOD_GROUPS)
      expect(FOOD_GROUP_DOT[group]).toBe(`bg-${FOOD_GROUP_TOKEN[group]}`);
  });

  // Spec 2026-12-24 R16: the solid fills of the line-icon circles are gone.
  it("has no solid-fill maps left", async () => {
    const all: Record<string, unknown> = await import("./categories");
    for (const name of ["CATEGORY_RUNNING", "CATEGORY_SOLID", "CATEGORY_TEXT"])
      expect(all[name], name).toBeUndefined();
  });
});

describe("icon paths", () => {
  it("has the 48 icons the app uses, each a non-empty path", () => {
    expect(Object.keys(ICON_PATHS)).toHaveLength(48);
    for (const d of Object.values(ICON_PATHS)) expect(d).toMatch(/^[Mm]/);
  });

  // Spec 2026-11-19 §3.4: the "Khác" button on the home page.
  it("has more: three dots in a row", () => {
    expect(ICON_PATHS.more).toBe("M5 12h.01M12 12h.01M19 12h.01");
  });

  it("has bowl, glass and bath, each a closed shape plus detail strokes", () => {
    const paths: Record<string, string> = ICON_PATHS;
    for (const name of ["bowl", "glass", "bath"]) {
      expect(paths[name], name).toMatch(/^M[^z]+z(M[^z]+)+$/);
      expect(paths[name]).not.toMatch(/[^MmLlHhVvAaZz0-9 .-]/);
    }
  });
});
