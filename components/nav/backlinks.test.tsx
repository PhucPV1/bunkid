import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

const HEALTH = [
  "components/growth/GrowthScreen.tsx",
  "components/vaccines/VaccineScreen.tsx",
  "components/milestones/MilestonesScreen.tsx",
  // Spec 2026-12-24 R33, R62: the photos belong to Lớn lên.
  "components/photos/PhotosScreen.tsx",
];
// Spec 2026-12-24 (lần 2) R38, R39: the screens whose back button is a row of
// backFor, and the page each one is.
const BACK_FOR = [
  ["components/emergency/EmergencyScreen.tsx", "/khan-cap"],
  ["components/illness/EpisodeListScreen.tsx", "/dot-om"],
  ["components/illness/EpisodeScreen.tsx", "/dot-om/chi-tiet"],
  ["components/triage/TriageScreen.tsx", "/trieu-chung"],
  ["components/conditions/ConditionsScreen.tsx", "/benh-thuong-gap"],
  ["components/report/ReportScreen.tsx", "/bao-cao"],
  ["components/noise/NoiseScreen.tsx", "/on-trang"],
  ["components/music/MusicScreen.tsx", "/nhac"],
  ["components/holding/HoldingScreen.tsx", "/bong-be"],
  ["components/stats/StatsScreen.tsx", "/thong-ke"],
  ["components/height/HeightScreen.tsx", "/tang-truong/chieu-cao"],
  ["components/install/InstallGuide.tsx", "/cai-app"],
  // Spec 2026-12-30 R70.
  ["components/weaning/WeaningScreen.tsx", "/an-dam"],
  ["components/weaning/RoadScreen.tsx", "/an-dam/lo-trinh"],
  ["components/weaning/TriedScreen.tsx", "/an-dam/da-thu"],
];

// Comments may still tell the history; nothing that is drawn may. Only
// whole-line comments are dropped: a "/*" inside a line of code, as in
// accept="image/*", is not the start of one.
const code = (path: string) =>
  read(path)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/^\s*\/\*[\s\S]*?\*\//gm, "")
    .replace(/^\s*\/\/.*$/gm, "");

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

  it("no page or component draws the old name Sức khỏe any more", () => {
    const stale = [...sources("app"), ...sources("components")].filter((path) =>
      code(path).includes("Sức khỏe"),
    );
    expect(stale).toEqual([]);
  });

  it.each(BACK_FOR)(
    "%s takes its back button from backFor(%s)",
    (path, page) => {
      const source = read(path);
      expect(source).toContain(`backFor("${page}")`);
      // No back button is written out in these screens any more.
      expect(source).not.toMatch(/back=\{\{/);
    },
  );

  it("no page or component draws the old name Tiện ích any more", () => {
    const stale = [...sources("app"), ...sources("components")].filter((path) =>
      code(path).includes("Tiện ích"),
    );
    expect(stale).toEqual([]);
  });

  // Spec 2026-12-24 (lần 2) R42: one name for the screen, everywhere.
  it("nothing that is drawn says Phân loại triệu chứng or phân loại này any more", () => {
    const drawn = [
      ...["app", "components", "lib"].flatMap(sources).map(code),
      ...["triage", "conditions"].map((name) =>
        read(`content/${name}.vi.json`),
      ),
    ];
    expect(drawn.length).toBeGreaterThan(300);
    expect(drawn.filter((text) => /phân loại/i.test(text))).toEqual([]);
  });

  it("no component links to Khám phá or names it any more", () => {
    const stale = sources("components").filter((path) =>
      /kham-pha|Khám phá/.test(read(path)),
    );
    expect(stale).toEqual([]);
  });
});
