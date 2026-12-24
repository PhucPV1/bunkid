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

  it("the greeting (ink at 80%) reads at ≥ 4.5:1 on the top of every sky of its art family", () => {
    for (const sky of Object.values(SKY_TOP[artFamily(name)]))
      expect(
        contrastRatio(withAlpha(t.ink, 0.8), sky),
        sky,
      ).toBeGreaterThanOrEqual(4.5);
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
