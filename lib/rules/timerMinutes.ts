import { DURATION_CHIPS } from "./lateEntry";
import { formatMinutes } from "./hero";
import type { LogType } from "./logDetails";

// Spec 2026-12-16: choosing how long a timed log lasted, shared by the
// "Quên dừng?" sheet and the "Bản ghi" sheet.
export type TimerType = Extract<LogType, "breast" | "sleep" | "pump" | "tummy">;

export const MINUTE_MS = 60_000;

const chip = (minutes: number) => ({ minutes, label: `${minutes}p` });

// R4: the length chips, in minutes. Breast and sleep are the ones of "Ghi sau".
export const LENGTH_CHIPS: Record<
  TimerType,
  { minutes: number; label: string }[]
> = {
  ...DURATION_CHIPS,
  pump: [10, 15, 20, 30, 45].map(chip),
  tummy: [3, 5, 10, 15, 20].map(chip),
};

// §3.2: every length on screen; 0 has its own words.
export function minutesText(minutes: number): string {
  return minutes === 0 ? "dưới 1 phút" : formatMinutes(minutes);
}
