import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ART_ICON_MARKUP, ART_ICON_NAMES } from "@/lib/art/iconMarkup";
import { ART_ICON_ORDER, buildIconModule, iconMarkup } from "./build-art";

const DIR = "content/art/icons";

describe("iconMarkup", () => {
  it("keeps the inside of the file and gives every id a slot", () => {
    expect(
      iconMarkup(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a"><stop offset="0" stop-color="#FF8FA3"/></linearGradient></defs><path d="M1 2" fill="url(#a)"/></svg>\n',
      ),
    ).toBe(
      '<defs><linearGradient id="__ID__-a"><stop offset="0" stop-color="#FF8FA3"/></linearGradient></defs><path d="M1 2" fill="url(#__ID__-a)"/>',
    );
  });

  it("refuses a file that is not one SVG element", () => {
    expect(() => iconMarkup("<p>hello</p>")).toThrow("not an SVG file");
  });
});

// Spec 2026-12-24 R2 and R3.
describe("art icons", () => {
  it("content/art/icons holds a light and a night file for each of the 21 icons", () => {
    expect(readdirSync(DIR).sort()).toEqual(
      ART_ICON_ORDER.flatMap((name) => [
        `${name}.night.svg`,
        `${name}.svg`,
      ]).sort(),
    );
    expect(ART_ICON_ORDER).toHaveLength(21);
  });

  it("lib/art/iconMarkup.ts is what the script writes from those files", () => {
    expect(readFileSync("lib/art/iconMarkup.ts", "utf8")).toBe(
      buildIconModule(DIR),
    );
  });

  it("the module lists the icons in the spec's order", () => {
    expect(ART_ICON_NAMES).toEqual([
      "feed",
      "bottle",
      "sleep",
      "diaper",
      "pump",
      "tummy",
      "med",
      "temp",
      "solids",
      "water",
      "bath",
      "note",
      "symptom",
      "growth",
      "vaccine",
      "milestone",
      "memory",
      "stats",
      "noise",
      "music",
      "holding",
    ]);
  });

  it("every icon has light and night markup, with no bare id left", () => {
    for (const name of ART_ICON_NAMES) {
      const { light, night } = ART_ICON_MARKUP[name];
      for (const markup of [light, night]) {
        expect(markup, name).not.toContain("<svg");
        expect(markup, name).not.toMatch(/id="(?!__ID__-)/);
        expect(markup, name).not.toMatch(/url\(#(?!__ID__-)/);
        expect(markup.length, name).toBeGreaterThan(100);
      }
      expect(night, name).not.toBe(light);
    }
  });
});
