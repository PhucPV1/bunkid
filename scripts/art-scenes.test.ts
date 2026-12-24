import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ART_FAMILIES,
  DAY_PERIODS,
  SCENE_PATHS,
  SCENE_POSES,
  SKY_TOP,
} from "@/lib/rules/art";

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

  // The greeting and the baby's name lie over the top of the scene (spec
  // 2026-12-24 R20), so no cloud and no star may sit there: the top 66 of the
  // 340, left of the three round buttons (x < 240).
  it("keeps clouds and stars out of the band behind the header", () => {
    for (const name of readdirSync(DIR)) {
      const svg = readFileSync(`${DIR}/${name}`, "utf8");
      // A cloud: a group at (x, y) scaled by s, 42·s tall above its centre.
      const clouds = [
        ...svg.matchAll(
          /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"[^>]*><ellipse cx="0" cy="0" rx="46" ry="20"\/>/g,
        ),
      ].map((m) => ({ x: +m[1], top: +m[2] - 42 * +m[3], half: 46 * +m[3] }));
      expect(clouds.length, name).toBeGreaterThanOrEqual(2);
      for (const cloud of clouds)
        expect(
          cloud.top >= 66 || cloud.x - cloud.half >= 240,
          `${name}: cloud at x ${cloud.x}, top ${cloud.top}`,
        ).toBe(true);
      // A four-point star: its path starts at its top point.
      const stars = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)Q/g)].map(
        (m) => ({ x: +m[1], top: +m[2] }),
      );
      for (const star of stars)
        expect(
          star.top >= 66 || star.x >= 240,
          `${name}: star at x ${star.x}, top ${star.top}`,
        ).toBe(true);
    }
  });

  it("SKY_TOP is the first colour of each scene's sky", () => {
    for (const pose of SCENE_POSES)
      for (const period of DAY_PERIODS)
        for (const family of ART_FAMILIES) {
          const name = `${pose}-${period}-${family}.svg`;
          const svg = readFileSync(`${DIR}/${name}`, "utf8");
          const top =
            /id="sky"[^>]*><stop offset="0" stop-color="(#[0-9A-F]{6})"/.exec(
              svg,
            )?.[1];
          expect(top, name).toBe(SKY_TOP[family][period]);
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
