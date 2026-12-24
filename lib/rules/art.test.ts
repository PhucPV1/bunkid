import { describe, expect, it } from "vitest";
import {
  ART_FAMILIES,
  artFamily,
  DAY_PERIODS,
  dayPeriod,
  greeting,
  SCENE_PATHS,
  SCENE_POSES,
  sceneBarColor,
  scenePose,
  sceneSrc,
  sceneVisible,
} from "./art";

// Vietnam is UTC+7 all year.
const vn = (time: string) => new Date(`2026-12-24T${time}:00+07:00`);

describe("artFamily", () => {
  it("maps the five light themes to light", () => {
    for (const theme of ["light", "rose", "peach", "lavender", "sea"])
      expect(artFamily(theme), theme).toBe("light");
  });

  it("keeps dark and night", () => {
    expect(artFamily("dark")).toBe("dark");
    expect(artFamily("night")).toBe("night");
  });

  it("falls back to light without a theme or with an unknown one", () => {
    expect(artFamily(undefined)).toBe("light");
    expect(artFamily("")).toBe("light");
    expect(artFamily("neon")).toBe("light");
  });
});

describe("dayPeriod", () => {
  it("changes at 05:00, 11:00, 14:00 and 18:00 Vietnam time", () => {
    const cases: [string, string][] = [
      ["04:59", "toi"],
      ["05:00", "sang"],
      ["10:59", "sang"],
      ["11:00", "trua"],
      ["13:59", "trua"],
      ["14:00", "chieu"],
      ["17:59", "chieu"],
      ["18:00", "toi"],
      ["23:59", "toi"],
      ["00:00", "toi"],
    ];
    for (const [time, period] of cases)
      expect(dayPeriod(vn(time)), time).toBe(period);
  });

  it("reads the hour in Vietnam, not in UTC", () => {
    // 22:30 UTC on the 23rd is 05:30 on the 24th in Vietnam.
    expect(dayPeriod(new Date("2026-12-23T22:30:00Z"))).toBe("sang");
  });
});

describe("scenePose", () => {
  const log = (type: string, ended_at: string | null) => ({ type, ended_at });

  it("is awake with no logs", () => {
    expect(scenePose([])).toBe("awake");
  });

  it("is awake once the sleep has ended", () => {
    expect(scenePose([log("sleep", "2026-12-24T03:00:00Z")])).toBe("awake");
  });

  it("is sleep while a sleep runs", () => {
    expect(scenePose([log("sleep", null)])).toBe("sleep");
  });

  it("is sleep while a sleep runs beside another timer", () => {
    expect(scenePose([log("breast", null), log("sleep", null)])).toBe("sleep");
  });

  it("is awake while only another timer runs", () => {
    expect(scenePose([log("pump", null)])).toBe("awake");
  });
});

describe("sceneSrc", () => {
  it("builds the path of one scene file", () => {
    expect(sceneSrc("sleep", "toi", "night")).toBe(
      "/art/scenes/sleep-toi-night.svg",
    );
    expect(sceneSrc("awake", "sang", "light")).toBe(
      "/art/scenes/awake-sang-light.svg",
    );
  });

  it("SCENE_PATHS lists every pose, period and family once", () => {
    expect(SCENE_PATHS).toHaveLength(
      SCENE_POSES.length * DAY_PERIODS.length * ART_FAMILIES.length,
    );
    expect(SCENE_PATHS).toHaveLength(24);
    expect(new Set(SCENE_PATHS).size).toBe(24);
    expect(SCENE_PATHS).toContain("/art/scenes/awake-chieu-dark.svg");
  });
});

describe("greeting", () => {
  it("greets by period", () => {
    expect(greeting("sang")).toBe("Chào buổi sáng");
    expect(greeting("trua")).toBe("Chào buổi trưa");
    expect(greeting("chieu")).toBe("Chào buổi chiều");
    expect(greeting("toi")).toBe("Chào buổi tối");
  });
});

describe("sceneVisible", () => {
  const src = "/art/scenes/awake-trua-light.svg";

  it("shows a scene that has not failed", () => {
    expect(sceneVisible(src, null)).toBe(true);
    expect(sceneVisible(src, "/art/scenes/sleep-toi-light.svg")).toBe(true);
  });

  it("hides the scene whose file failed to load", () => {
    expect(sceneVisible(src, src)).toBe(false);
  });
});

// Spec 2026-12-24 R17, as decided on 2026-12-24.
describe("sceneBarColor", () => {
  it("is the top of the scene's sky while the picture shows on screen", () => {
    expect(sceneBarColor("light", "trua", true, true)).toBe("#A9D6F8");
    expect(sceneBarColor("dark", "toi", true, true)).toBe("#1B1638");
    expect(sceneBarColor("night", "sang", true, true)).toBe("#0A0705");
  });

  it("is null without a picture, and when the page is scrolled past it", () => {
    expect(sceneBarColor("light", "trua", false, true)).toBeNull();
    expect(sceneBarColor("light", "trua", true, false)).toBeNull();
    expect(sceneBarColor("light", "trua", false, false)).toBeNull();
  });
});
