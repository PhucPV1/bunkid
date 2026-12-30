import { describe, expect, it } from "vitest";
import { artFamily, SKY_TOP } from "@/lib/rules/art";
import { contrastRatio, hue, mixOver, parseColor } from "@/lib/rules/contrast";
import { THEME_NAMES, THEMES, TOKEN_NAMES, type TokenName } from "./tokens";

const TEXT: TokenName[] = [
  "ink",
  "muted",
  "accent-text",
  "good",
  "warn",
  "danger",
  "cat-feed",
  "cat-bottle",
  "cat-sleep",
  "cat-diaper",
  "cat-pump",
  "cat-tummy",
  "cat-med",
  "cat-temp",
  "cat-bath",
  // Spec 2026-12-30 R27 (plan A1, C3).
  "cat-solids",
];
const PAIRS: [TokenName, TokenName][] = [
  ["on-accent", "accent"],
  ["on-danger", "danger-solid"],
  ["danger-ink", "danger-soft"],
  ["warn-ink", "warn-soft"],
  ["good-ink", "good-soft"],
];

// Spec 2026-12-24 T27, for what the home page draws.
const withAlpha = (color: string, alpha: number) => {
  const { r, g, b } = parseColor(color);
  return `rgb(${r} ${g} ${b} / ${alpha})`;
};

describe.each(THEME_NAMES)("theme %s", (name) => {
  const t = THEMES[name];
  const glassOverBg = mixOver(t.glass, t.bg);

  it.each(TEXT)("%s reads at ≥ 4.5:1 on the page and on glass", (token) => {
    expect(contrastRatio(t[token], t.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t[token], glassOverBg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(PAIRS)("%s on %s reads at ≥ 4.5:1", (fg, bg) => {
    expect(contrastRatio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });

  // The chip sits in the status card, so its tint is measured over the strong
  // glass on the page colour. The faded foot of the scene behind the glass is
  // not part of this figure.
  it("the age chip (cat-sleep on its own 12% tint, in the strong glass card) reads at ≥ 4.5:1", () => {
    const card = mixOver(t["glass-strong"], t.bg);
    const chip = mixOver(withAlpha(t["cat-sleep"], 0.12), card);
    expect(contrastRatio(t["cat-sleep"], chip)).toBeGreaterThanOrEqual(4.5);
  });

  // Spec 2026-12-27 R3, R4: the row lies in the same card, on a lighter tint:
  // at 12% "good" would read at 4.45:1 in Trắng.
  it.each(["ink", "good", "warn"] as const)(
    "%s reads at ≥ 4.5:1 on the awake row of the status card",
    (token) => {
      const card = mixOver(t["glass-strong"], t.bg);
      const row = mixOver(withAlpha(t["cat-sleep"], 0.1), card);
      expect(contrastRatio(t[token], row)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("the greeting (ink at 80%) reads at ≥ 4.5:1 on the top of every sky of its art family", () => {
    for (const sky of Object.values(SKY_TOP[artFamily(name)]))
      expect(
        contrastRatio(withAlpha(t.ink, 0.8), sky),
        sky,
      ).toBeGreaterThanOrEqual(4.5);
  });

  // Spec 2026-12-24 §3.3, R43, R44: what is written on the tinted tiles of
  // the Lớn lên page. The names are in ink, not in the category colour. A
  // tile is the tint over the opaque page colour (CATEGORY_TINT), so nothing
  // of the backdrop shows through and this is the colour that is drawn.
  it.each([
    "cat-tummy",
    "cat-temp",
    "cat-diaper",
    "cat-feed",
    "cat-sleep",
    // Spec 2026-12-30 R27 (plan A1, C4): the Ăn dặm card of the Lớn lên page.
    "cat-solids",
  ] as const)(
    "ink and muted read at ≥ 4.5:1 on the 10% tint of %s",
    (token) => {
      const tile = mixOver(withAlpha(t[token], 0.1), t.bg);
      expect(contrastRatio(t.ink, tile)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.muted, tile)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("the overdue line (warn) reads at ≥ 4.5:1 on the Tiêm chủng tile", () => {
    const tile = mixOver(withAlpha(t["cat-temp"], 0.1), t.bg);
    expect(contrastRatio(t.warn, tile)).toBeGreaterThanOrEqual(4.5);
  });

  // Spec 2026-12-24 (lần 2) R49, R53: the symptom check. On the page colour
  // itself the tile's pair would read at 4.2:1 in Hồng dịu, so the tint lies
  // over the opaque surface colour.
  it("a group tile with signs (accent-text on the accent tint over the solid surface) reads at ≥ 4.5:1", () => {
    const tile = mixOver(t["accent-tint"], t["glass-solid"]);
    expect(contrastRatio(t["accent-text"], tile)).toBeGreaterThanOrEqual(4.5);
  });

  it("a picked sign and its note (ink on the accent tint over glass) read at ≥ 4.5:1", () => {
    const row = mixOver(t["accent-tint"], glassOverBg);
    expect(contrastRatio(t.ink, row)).toBeGreaterThanOrEqual(4.5);
  });

  // Segmented in a sheet: the chosen segment was glass-solid here, 1.0:1.
  it("the chosen segment (ink) stands out from its track in a sheet at ≥ 3:1", () => {
    const sheet = mixOver(t["glass-strong"], t.bg);
    const track = mixOver(t.glass, sheet);
    expect(contrastRatio(t.ink, track)).toBeGreaterThanOrEqual(3);
  });

  it("the switch's on colour stands out from the page at ≥ 3:1", () => {
    expect(contrastRatio(t["switch-on"], t.bg)).toBeGreaterThanOrEqual(3);
  });
});

describe("Ban đêm", () => {
  it("has no pure white and no blue or cyan anywhere", () => {
    for (const token of TOKEN_NAMES) {
      const value = THEMES.night[token];
      expect(value.toUpperCase()).not.toBe("#FFFFFF");
      const h = hue(value);
      if (h !== null)
        expect(h < 180 || h > 260, `${token} ${value} hue ${h}`).toBe(true);
    }
  });
});

describe("the four soft light themes", () => {
  it.each(["rose", "peach", "lavender", "sea"] as const)(
    "%s has no pure white surface, only white text on solid buttons",
    (name) => {
      for (const token of TOKEN_NAMES) {
        if (token === "on-accent" || token === "on-danger") continue;
        expect(THEMES[name][token].toUpperCase(), token).not.toBe("#FFFFFF");
      }
    },
  );
});
