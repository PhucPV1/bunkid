import type { LogLike } from "./describeLog";
import { formatMinutes } from "./hero";
import { formatVnTime } from "./time";
import type { RunningLog } from "./timer";

// Spec 2026-12-13: "Ghi sau", a breast feed or a sleep logged after the fact
// from "how long" and "how long ago" instead of clock times.
export type LateType = "breast" | "sleep";
export type LateMode = "done" | "going";

const MINUTE_MS = 60_000;
const WEEK_MS = 7 * 24 * 3_600_000;

export const LATE_TYPES: { value: LateType; label: string }[] = [
  { value: "breast", label: "Bú mẹ" },
  { value: "sleep", label: "Ngủ" },
];

export const LATE_MODES: Record<
  LateType,
  { value: LateMode; label: string }[]
> = {
  breast: [
    { value: "done", label: "Bú xong rồi" },
    { value: "going", label: "Vẫn đang bú" },
  ],
  sleep: [
    { value: "done", label: "Bé dậy rồi" },
    { value: "going", label: "Vẫn đang ngủ" },
  ],
};

// §5.2 R2: the duration chips, in minutes. "Khác" comes after them.
export const DURATION_CHIPS: Record<
  LateType,
  { minutes: number; label: string }[]
> = {
  breast: [
    { minutes: 5, label: "5p" },
    { minutes: 10, label: "10p" },
    { minutes: 15, label: "15p" },
    { minutes: 20, label: "20p" },
    { minutes: 30, label: "30p" },
  ],
  sleep: [
    { minutes: 20, label: "20p" },
    { minutes: 30, label: "30p" },
    { minutes: 45, label: "45p" },
    { minutes: 60, label: "1 giờ" },
    { minutes: 90, label: "1g30" },
    { minutes: 120, label: "2 giờ" },
    { minutes: 180, label: "3 giờ" },
  ],
};

// R3: the "how long ago" chips, in minutes. "Khác" comes after them.
export const AGO_CHIPS = [0, 5, 10, 15, 30];
export const OTHER_LABEL = "Khác";

// R4: what "Khác" can reach, and by which step.
export const AGO_MAX = 240;
export const DURATION_LIMIT: Record<
  LateType,
  { min: number; max: number; step: number }
> = {
  breast: { min: 1, max: 60, step: 1 },
  sleep: { min: 15, max: 840, step: 15 },
};
// R53: where "Khác" starts when no duration is chosen yet.
export const DURATION_OTHER_START: Record<LateType, number> = {
  breast: 15,
  sleep: 60,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function floorMinute(ms: number): number {
  return Math.floor(ms / MINUTE_MS) * MINUTE_MS;
}

function agoZeroLabel(type: LateType, mode: LateMode): string {
  if (mode === "going") return "Vừa mới";
  return type === "breast" ? "Vừa xong" : "Vừa dậy";
}

// R3: the text on a "how long ago" chip.
export function agoChipLabel(
  minutes: number,
  type: LateType,
  mode: LateMode,
): string {
  return minutes === 0 ? agoZeroLabel(type, mode) : `${minutes}p trước`;
}

// R22: the first line of the "how long ago" step row.
export function agoStepText(
  minutes: number,
  type: LateType,
  mode: LateMode,
): string {
  return minutes === 0
    ? agoZeroLabel(type, mode)
    : `${formatMinutes(minutes)} trước`;
}

// R5: what the baby usually takes at the breast, a multiple of 5 from 5 to 60,
// or null when the last seven days hold fewer than three usable feeds.
export function usualBreastMinutes(logs: LogLike[], now: Date): number | null {
  const from = now.getTime() - WEEK_MS;
  const minutes: number[] = [];
  for (const log of logs) {
    if (log.type !== "breast" || log.ended_at === null) continue;
    const start = Date.parse(log.started_at);
    if (start < from || start > now.getTime()) continue;
    const length = Math.floor((Date.parse(log.ended_at) - start) / MINUTE_MS);
    if (length >= 1 && length <= 60) minutes.push(length);
  }
  if (minutes.length < 3) return null;
  minutes.sort((a, b) => a - b);
  const median = minutes[Math.floor((minutes.length - 1) / 2)];
  return clamp(Math.round(median / 5) * 5, 5, 60);
}

// R6: the times to save, on whole minutes. `end` is null for a timer that is
// still running.
export function lateTimes(input: {
  mode: LateMode;
  durationMin: number;
  agoMin: number;
  now: Date;
}): { start: Date; end: Date | null } {
  const at = floorMinute(input.now.getTime()) - input.agoMin * MINUTE_MS;
  if (input.mode === "going") return { start: new Date(at), end: null };
  return {
    start: new Date(at - input.durationMin * MINUTE_MS),
    end: new Date(at),
  };
}

// R7: the log of the same type that the new interval runs into, the latest
// one when there are several. Existing times are floored to the minute first:
// the new ones are whole minutes, and a feed logged right after a timer was
// stopped must not count as overlapping it.
export function lateOverlap<T extends LogLike>(input: {
  logs: T[];
  type: LateType;
  start: Date;
  end: Date | null;
  now: Date;
}): T | null {
  const start = input.start.getTime();
  const end = input.end
    ? input.end.getTime()
    : floorMinute(input.now.getTime());
  let found: T | null = null;
  for (const log of input.logs) {
    if (log.type !== input.type) continue;
    const logStart = floorMinute(Date.parse(log.started_at));
    const logEnd =
      log.ended_at === null
        ? input.now.getTime()
        : floorMinute(Date.parse(log.ended_at));
    if (!(logStart < end && logEnd > start)) continue;
    if (!found || Date.parse(log.started_at) > Date.parse(found.started_at))
      found = log;
  }
  return found;
}

// R8: the warning for the log lateOverlap found.
export function overlapText(log: LogLike): string {
  const what = log.type === "breast" ? "cữ bú" : "giấc ngủ";
  const from = formatVnTime(new Date(log.started_at));
  return log.ended_at === null
    ? `Trùng với ${what} đang bấm giờ từ ${from}`
    : `Trùng với ${what} ${from}–${formatVnTime(new Date(log.ended_at))}`;
}

// R9: a second running timer of one type is refused by the database
// (unique index logs_one_running_timer), so "still going" cannot start one.
export function lateBlocked(running: RunningLog[], type: LateType): boolean {
  return running.some((log) => log.type === type);
}
