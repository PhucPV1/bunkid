import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contrastRatio, mixOver } from "@/lib/rules/contrast";
import { PHOTO_SHADE, SHADE_MIDDLE_PX } from "./photoShade";

// On one line, so it does not matter how the file is wrapped.
const css = readFileSync("app/globals.css", "utf8")
  .replace(/\s+/g, " ")
  .replace(/\( /g, "(")
  .replace(/ \)/g, ")");
const WHITE_PHOTO = "#FFFFFF";
// From the bottom edge of the cover: 16 px of padding, the small line (19 px),
// a gap of 2 px, then the name of the month (32 px).
const SMALL_LINE_TOP = 35;
const MONTH_TOP = 69;

// Spec 2026-12-31 T15, R33, R34, R37: read over the worst photo, a white one.
describe.each(["day", "night"] as const)("words over a photo, %s", (name) => {
  const { ink, colour, foot, middle, dim } = PHOTO_SHADE[name];
  const over = (alpha: number) =>
    mixOver(`rgb(${colour} / ${alpha})`, WHITE_PHOTO);
  // How dark the layer is `y` px above the bottom edge.
  const shadeAt = (y: number) => foot + ((middle - foot) * y) / SHADE_MIDDLE_PX;
  // The layer only gets lighter on the way up, but every pixel is asked.
  const worst = (top: number) =>
    Math.min(
      ...Array.from({ length: top + 1 }, (_, y) =>
        contrastRatio(ink, over(shadeAt(y))),
      ),
    );

  it("B/C16: the small line and +N read at ≥ 4.5:1, the name of the month at ≥ 3:1", () => {
    expect(worst(SMALL_LINE_TOP)).toBeGreaterThanOrEqual(4.5);
    expect(worst(MONTH_TOP)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(ink, over(dim))).toBeGreaterThanOrEqual(4.5);
  });

  it("B/C17: app/globals.css has these numbers", () => {
    const opener = {
      day: ":root { --photo-ink:",
      night: ':root[data-theme="night"] { --photo-ink:',
    }[name];
    const start = css.indexOf(opener);
    expect(start, opener).toBeGreaterThan(-1);
    const block = css.slice(start, css.indexOf("}", start));
    const at = (alpha: number) => `rgb(${colour} / ${alpha})`;
    expect(block).toContain(
      `--photo-shade: linear-gradient(to top, ${at(foot)}, ${at(middle)} ${SHADE_MIDDLE_PX}px, ${at(0)});`,
    );
    expect(block).toContain(`--photo-dim: ${at(dim)};`);
    expect(block).toContain(
      name === "night"
        ? "--photo-ink: var(--color-ink);"
        : `--photo-ink: ${ink.toLowerCase()};`,
    );
  });
});
