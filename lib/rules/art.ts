import { VN_TZ } from "./time";

// Spec 2026-12-24 §3.3: one set of pictures for the five light themes, one
// for Tối, one for Ban đêm.
export const ART_FAMILIES = ["light", "dark", "night"] as const;
export type ArtFamily = (typeof ART_FAMILIES)[number];

// Spec §3.2. The names are the ones in the scene file names.
export const DAY_PERIODS = ["sang", "trua", "chieu", "toi"] as const;
export type DayPeriod = (typeof DAY_PERIODS)[number];

export const SCENE_POSES = ["awake", "sleep"] as const;
export type ScenePose = (typeof SCENE_POSES)[number];

// The value of <html data-theme>. Anything unknown draws the light pictures.
export function artFamily(theme: string | undefined): ArtFamily {
  return theme === "dark" || theme === "night" ? theme : "light";
}

const hourFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: VN_TZ,
  hour: "2-digit",
  hourCycle: "h23",
});

// Spec §3.2: sáng 05:00–10:59, trưa 11:00–13:59, chiều 14:00–17:59, tối the rest.
export function dayPeriod(now: Date): DayPeriod {
  const hour = Number(hourFormat.format(now));
  if (hour >= 5 && hour < 11) return "sang";
  if (hour >= 11 && hour < 14) return "trua";
  if (hour >= 14 && hour < 18) return "chieu";
  return "toi";
}

// Spec R7: the sleeping picture while any sleep log is running, whatever
// else runs beside it.
export function scenePose(
  logs: readonly { type: string; ended_at: string | null }[],
): ScenePose {
  return logs.some((log) => log.type === "sleep" && log.ended_at === null)
    ? "sleep"
    : "awake";
}

export function sceneSrc(
  pose: ScenePose,
  period: DayPeriod,
  family: ArtFamily,
): string {
  return `/art/scenes/${pose}-${period}-${family}.svg`;
}

// Every scene file, for the service worker's list and the file check.
export const SCENE_PATHS: string[] = SCENE_POSES.flatMap((pose) =>
  DAY_PERIODS.flatMap((period) =>
    ART_FAMILIES.map((family) => sceneSrc(pose, period, family)),
  ),
);

// The colour at the top of each scene's sky (the first stop of its "sky"
// gradient in public/art/scenes/). The status bar takes it on the home page,
// and the greeting is read on it.
export const SKY_TOP: Record<ArtFamily, Record<DayPeriod, string>> = {
  light: { sang: "#BFE0F7", trua: "#A9D6F8", chieu: "#FFD3A6", toi: "#BFB2EE" },
  dark: { sang: "#2A3552", trua: "#243A5C", chieu: "#4A3350", toi: "#1B1638" },
  night: { sang: "#0A0705", trua: "#0A0705", chieu: "#0A0705", toi: "#0A0705" },
};

// The colour the scene asks the status bar to take: the top of its sky while
// the picture shows and at least half of it is on screen. null leaves the bar
// to the theme (no picture, or the page is scrolled past it).
export function sceneBarColor(
  family: ArtFamily,
  period: DayPeriod,
  shown: boolean,
  inView: boolean,
): string | null {
  return shown && inView ? SKY_TOP[family][period] : null;
}

const GREETING: Record<DayPeriod, string> = {
  sang: "Chào buổi sáng",
  trua: "Chào buổi trưa",
  chieu: "Chào buổi chiều",
  toi: "Chào buổi tối",
};

export function greeting(period: DayPeriod): string {
  return GREETING[period];
}

// Spec R100: a scene whose file failed to load is not drawn again until the
// source changes.
export function sceneVisible(src: string, failedSrc: string | null): boolean {
  return src !== failedSrc;
}
