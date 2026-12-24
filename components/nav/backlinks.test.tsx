import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

const HEALTH = [
  "components/illness/EpisodeListScreen.tsx",
  "components/emergency/EmergencyScreen.tsx",
  "components/stats/StatsScreen.tsx",
  "components/growth/GrowthScreen.tsx",
  "components/vaccines/VaccineScreen.tsx",
  "components/milestones/MilestonesScreen.tsx",
  "components/triage/TriageScreen.tsx",
  "components/conditions/ConditionsScreen.tsx",
  "components/report/ReportScreen.tsx",
  // Spec 2026-12-24 R33, R62: the photos belong to Lớn lên.
  "components/photos/PhotosScreen.tsx",
];
const TOOLS = [
  "components/noise/NoiseScreen.tsx",
  "components/music/MusicScreen.tsx",
  "components/holding/HoldingScreen.tsx",
];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

// Spec 2026-11-25 §3.2.
describe("back links after the Khám phá tab was split", () => {
  // Spec 2026-12-24 R32: the tab is called Lớn lên; its address is the same.
  it.each(HEALTH)("%s goes back to Lớn lên", (path) => {
    expect(read(path)).toContain(
      'back={{ href: "/suc-khoe", label: "Lớn lên" }}',
    );
  });

  // Comments may still tell the history; nothing that is drawn may. Only
  // whole-line comments are dropped: a "/*" inside a line of code, as in
  // accept="image/*", is not the start of one.
  it("no page or component draws the old name Sức khỏe any more", () => {
    const code = (path: string) =>
      read(path)
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
        .replace(/^\s*\/\*[\s\S]*?\*\//gm, "")
        .replace(/^\s*\/\/.*$/gm, "");
    const stale = [...sources("app"), ...sources("components")].filter((path) =>
      code(path).includes("Sức khỏe"),
    );
    expect(stale).toEqual([]);
  });

  it.each(TOOLS)("%s goes back to Tiện ích", (path) => {
    expect(read(path)).toContain(
      'back={{ href: "/tien-ich", label: "Tiện ích" }}',
    );
  });

  it("no component links to Khám phá or names it any more", () => {
    const stale = sources("components").filter((path) =>
      /kham-pha|Khám phá/.test(read(path)),
    );
    expect(stale).toEqual([]);
  });
});
