import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCENE_PATHS } from "@/lib/rules/art";

const DIR = "public/art/scenes";

// Spec 2026-12-24 R1 and R6: the 24 scene files, and the same 24 in the
// service worker's list so each one opens offline.
describe("scene files", () => {
  it("public/art/scenes holds exactly the 24 scenes", () => {
    expect(readdirSync(DIR).sort()).toEqual(
      SCENE_PATHS.map((path) => path.replace("/art/scenes/", "")).sort(),
    );
  });

  it("every scene is an SVG drawn on 390 by 340, with no bottom fade", () => {
    for (const name of readdirSync(DIR)) {
      const svg = readFileSync(`${DIR}/${name}`, "utf8");
      expect(svg.startsWith("<svg"), name).toBe(true);
      expect(svg, name).toContain('viewBox="0 0 390 340"');
      // The app fades the bottom with a CSS mask (spec R17).
      expect(svg, name).not.toContain('id="bottom"');
    }
  });

  it("the service worker lists the same 24 paths", () => {
    const template = readFileSync("sw/sw.template.js", "utf8");
    const listed = template.match(/"\/art\/scenes\/[^"]+"/g) ?? [];
    expect(listed.map((quoted) => quoted.slice(1, -1)).sort()).toEqual(
      [...SCENE_PATHS].sort(),
    );
  });
});
