import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Tailwind's scale-*, rotate-* and translate-* set the CSS properties of those
// names, not `transform`. When one of them starts to apply to a box that is
// already on screen, Safari up to iOS 16.3 does not wipe the picture the box
// leaves behind (webkit.org/b/247299), and it shows as soon as the box moves:
// on an iPhone 11 a strip of "Dừng nằm sấp" stayed under "Bé ngủ". `transform`
// is wiped as it should be, so a press is active:transform-[scale(0.97)].
const OWN_PROPERTY =
  /(?<=^|[\s"'`])(?:[^\s"'`]+:)?-?(?:scale|rotate|translate)-[^\s"'`]+/gm;
// On the box from its first picture to its last, so nothing is left behind.
const ALLOWED = new Set(["-translate-x-1/2", "-translate-y-1/2", "rotate-45"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)
      ? [path]
      : [];
  });
}

describe("transform guard", () => {
  it("no class scales, turns or moves a box with a property of its own", () => {
    const problems = ["app", "components", "lib"]
      .flatMap(sourceFiles)
      .flatMap((file) =>
        (readFileSync(file, "utf8").match(OWN_PROPERTY) ?? [])
          .filter((name) => !ALLOWED.has(name))
          .map((name) => `${file}: ${name}`),
      );
    expect(problems).toEqual([]);
  });

  it("neither does the style sheet", () => {
    const css = readFileSync("app/globals.css", "utf8");
    expect(css.match(/(?<![\w-])(?:scale|rotate|translate)\s*:/g)).toBeNull();
  });
});
