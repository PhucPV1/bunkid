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
// The files build2.py wrote; the app's copies are these, byte for byte.
const SOURCE = "docs/blueprint/art-src/app/scenes";

// Spec 2026-12-24 (lần 2) R17 and R18: a scene is 390 by 244. The status
// card of the home page starts at 75% of its height, and the greeting and the
// baby's name are read over its top left corner (the band).
const WIDTH = 390;
const HEIGHT = 244;
const CARD = 183;
const BAND = { right: 240, bottom: 66 };
const inBand = (left: number, top: number) =>
  left < BAND.right && top < BAND.bottom;

const NAMES = readdirSync(DIR).sort();
const read = (name: string) => readFileSync(`${DIR}/${name}`, "utf8");
// The sky (with its sun or moon, stars and clouds) is drawn first; the baby
// and what it lies or sits on come after, from the group marked "figure".
function parts(name: string) {
  const svg = read(name);
  const cut = svg.indexOf('<g id="figure"');
  expect(cut, name).toBeGreaterThan(-1);
  return { sky: svg.slice(0, cut), figure: svg.slice(cut) };
}

// Spec 2026-12-24 R1 and R6: the 24 scene files, and the same 24 in the
// service worker's list so each one opens offline.
describe("scene files", () => {
  it("public/art/scenes holds exactly the 24 scenes", () => {
    expect(NAMES).toEqual(
      SCENE_PATHS.map((path) => path.replace("/art/scenes/", "")).sort(),
    );
  });

  it("every scene is an SVG drawn on 390 by 244, with no bottom fade", () => {
    for (const name of NAMES) {
      const svg = read(name);
      expect(svg.startsWith("<svg"), name).toBe(true);
      expect(svg, name).toContain(
        `viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}"`,
      );
      // The app fades the bottom with a CSS mask (spec R21).
      expect(svg, name).not.toContain('id="bottom"');
    }
  });

  it("the art source holds the same 24 files, byte for byte", () => {
    expect(readdirSync(SOURCE).sort()).toEqual(NAMES);
    for (const name of NAMES)
      expect(readFileSync(`${SOURCE}/${name}`, "utf8"), name).toBe(read(name));
  });

  // R18 (a) and (d): at least two clouds in the sky, and no cloud and no
  // star in the band behind the header.
  it("keeps clouds and stars out of the band behind the header", () => {
    for (const name of NAMES) {
      const { sky } = parts(name);
      // A cloud: a group at (x, y) scaled by s, 42·s tall above its centre.
      const clouds = [
        ...sky.matchAll(
          /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"[^>]*><ellipse cx="0" cy="0" rx="46" ry="20"\/>/g,
        ),
      ].map((m) => ({ left: +m[1] - 46 * +m[3], top: +m[2] - 42 * +m[3] }));
      expect(clouds.length, name).toBeGreaterThanOrEqual(2);
      for (const cloud of clouds)
        expect(
          inBand(cloud.left, cloud.top),
          `${name}: cloud from x ${cloud.left}, top ${cloud.top}`,
        ).toBe(false);
      // A four-point star: its path starts at its top point.
      const stars = [...sky.matchAll(/<path d="M([\d.]+) ([\d.]+)Q/g)].map(
        (m) => ({ x: +m[1], top: +m[2] }),
      );
      for (const star of stars)
        expect(
          inBand(star.x, star.top),
          `${name}: star at x ${star.x}, top ${star.top}`,
        ).toBe(false);
    }
  });

  // R18 (a) and (b): the disc of the sun or of the moon is whole inside the
  // frame and out of the band.
  it("draws the whole sun or moon, clear of the band", () => {
    for (const name of NAMES) {
      const { sky } = parts(name);
      const sun =
        /fill="url\(#glow\)"\/><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#[0-9A-F]{6}"\/>/.exec(
          sky,
        );
      // The moon: an arc of radius r from (x, y) to (x + dx, y + dy), the
      // long way round and anticlockwise, then the inner arc back.
      const moon =
        /fill="url\(#glow\)"\/><path d="M([\d.]+) ([\d.]+)a([\d.]+) \3 0 1 0 ([-\d.]+) ([-\d.]+)a/.exec(
          sky,
        );
      expect(Boolean(sun) !== Boolean(moon), name).toBe(true);
      expect(Boolean(moon), name).toBe(name.includes("-toi-"));
      let disc: { x: number; y: number; r: number };
      if (sun) disc = { x: +sun[1], y: +sun[2], r: +sun[3] };
      else {
        // The centre of that arc's circle (SVG 1.1, appendix F.6.5).
        const [x, y, r, dx, dy] = (moon ?? []).slice(1).map(Number);
        const k = Math.sqrt((4 * r * r) / (dx * dx + dy * dy) - 1) / 2;
        disc = { x: x + dx / 2 - k * dy, y: y + dy / 2 + k * dx, r };
      }
      const where = `${name}: disc at ${disc.x}, ${disc.y}, radius ${disc.r}`;
      expect(disc.x - disc.r, where).toBeGreaterThanOrEqual(0);
      expect(disc.x + disc.r, where).toBeLessThanOrEqual(WIDTH);
      expect(disc.y - disc.r, where).toBeGreaterThanOrEqual(0);
      expect(disc.y + disc.r, where).toBeLessThanOrEqual(HEIGHT);
      expect(inBand(disc.x - disc.r, disc.y - disc.r), where).toBe(false);
    }
  });

  // R18 (c) and (e): the head, with its curl of hair, lies between the band
  // and the card; so do the hands of the awake baby. Only the awake baby is
  // drawn smaller, by a factor from 0.8 to 1.
  it("fits the baby's head between the band and the card", () => {
    for (const name of NAMES) {
      const { figure } = parts(name);
      const group =
        /^<g id="figure" transform="translate\(([-\d.]+) ([-\d.]+)\)(?: scale\(([\d.]+)\))?">/.exec(
          figure,
        );
      expect(group, name).not.toBeNull();
      const up = Number(group?.[2]);
      const scale = Number(group?.[3] ?? 1);
      // The head: two ears, then the face, a circle of radius r around the
      // group's own origin. The curl of hair ends 1.47·r above the centre.
      const head =
        /<g transform="translate\([\d.]+ ([\d.]+)\) rotate\(-?[\d.]+\)"><circle [^>]*\/><circle [^>]*\/><circle cx="0" cy="0" r="([\d.]+)"/.exec(
          figure,
        );
      expect(head, name).not.toBeNull();
      const y = Number(head?.[1]);
      const r = Number(head?.[2]);
      expect(up + scale * (y - 1.47 * r), name).toBeGreaterThanOrEqual(
        BAND.bottom,
      );
      expect(up + scale * (y + r), name).toBeLessThanOrEqual(CARD);
      // An arm: a round-capped stroke that ends at the hand.
      const hands = [
        ...figure.matchAll(
          /<path d="M[\d.]+ [\d.]+Q[\d.]+ [\d.]+ [\d.]+ ([\d.]+)" fill="none" stroke="#[0-9A-F]{6}" stroke-width="([\d.]+)" stroke-linecap="round"\/>/g,
        ),
      ].map((m) => up + scale * (+m[1] + +m[2] / 2));
      if (name.startsWith("awake")) {
        expect(scale, name).toBeGreaterThanOrEqual(0.8);
        expect(scale, name).toBeLessThanOrEqual(1);
        expect(hands, name).toHaveLength(2);
        for (const bottom of hands)
          expect(bottom, name).toBeLessThanOrEqual(CARD);
      } else {
        expect(scale, name).toBe(1);
        expect(r, name).toBe(40);
        expect(hands, name).toHaveLength(0);
      }
    }
  });

  // R18 (a), for what else the figure brings: the three Z over the sleeping
  // baby and the toy bunny stay out of the band too.
  it("keeps the three Z and the bunny out of the band", () => {
    for (const name of NAMES) {
      const { figure } = parts(name);
      const asleep = name.startsWith("sleep");
      // The whole bed of the sleeping scene is moved up as one group; the
      // awake scene's bunny stands outside its group.
      const up = asleep
        ? Number(
            /^<g id="figure" transform="translate\([-\d.]+ ([-\d.]+)\)/.exec(
              figure,
            )?.[1],
          )
        : 0;
      // A Z: across, down to the left, across again.
      const zs = [
        ...figure.matchAll(
          /<path d="M([\d.]+) ([\d.]+)h[\d.]+l-[\d.]+ [\d.]+h[\d.]+"/g,
        ),
      ].map((m) => ({ left: +m[1], top: +m[2] + up }));
      expect(zs, name).toHaveLength(asleep ? 3 : 0);
      for (const z of zs)
        expect(inBand(z.left, z.top), `${name}: Z at ${z.left}, ${z.top}`).toBe(
          false,
        );
      // The bunny: a group at (x, y) scaled by s; its ears reach 54·s above
      // that point and 20·s to its left.
      const bunny =
        /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"><ellipse cx="-9" cy="-34"/.exec(
          figure,
        );
      expect(bunny, name).not.toBeNull();
      const [x, y, scale] = (bunny ?? []).slice(1).map(Number);
      expect(
        inBand(x - 20 * scale, y - 54 * scale + up),
        `${name}: bunny at ${x}, ${y}`,
      ).toBe(false);
    }
  });

  it("SKY_TOP is the first colour of each scene's sky", () => {
    for (const pose of SCENE_POSES)
      for (const period of DAY_PERIODS)
        for (const family of ART_FAMILIES) {
          const name = `${pose}-${period}-${family}.svg`;
          const top =
            /id="sky"[^>]*><stop offset="0" stop-color="(#[0-9A-F]{6})"/.exec(
              read(name),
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
