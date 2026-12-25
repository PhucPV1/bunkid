import type { LogLike } from "./describeLog";
import { formatMinutes } from "./hero";
import { formatVnTime, vnDateString } from "./time";
import type { BreastSide, RunningLog } from "./timer";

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

export type LateDuration = { minutes: number | null; custom: boolean };
export type LateAgo = { minutes: number; custom: boolean };

// R53: everything the sheet remembers.
export type LateState = {
  type: LateType;
  mode: LateMode;
  side: BreastSide | null;
  // null minutes: not chosen yet (breast then follows the usual length).
  breast: LateDuration;
  sleep: LateDuration;
  // "Xong lúc nào?" and "Bé bắt đầu … từ lúc nào?" keep separate answers.
  ago: LateAgo;
  startAgo: LateAgo;
  touched: boolean;
};

export type LateEvent =
  | { kind: "type"; type: LateType }
  | { kind: "mode"; mode: LateMode }
  | { kind: "side"; side: BreastSide }
  | { kind: "durationChip"; minutes: number }
  | { kind: "durationOther"; current: number | null }
  | { kind: "durationStep"; dir: -1 | 1; current: number | null }
  | { kind: "agoChip"; minutes: number }
  | { kind: "agoOther" }
  | { kind: "agoStep"; dir: -1 | 1 };

export function initialLateState(suggestSide: BreastSide | null): LateState {
  return {
    type: "breast",
    mode: "done",
    side: suggestSide,
    breast: { minutes: null, custom: false },
    sleep: { minutes: null, custom: false },
    ago: { minutes: 0, custom: false },
    startAgo: { minutes: 0, custom: false },
    touched: false,
  };
}

function withDuration(state: LateState, next: LateDuration): LateState {
  const now = state[state.type];
  if (now.minutes === next.minutes && now.custom === next.custom) return state;
  return { ...state, [state.type]: next, touched: true };
}

function withAgo(state: LateState, next: LateAgo): LateState {
  const key = state.mode === "done" ? "ago" : "startAgo";
  const now = state[key];
  if (now.minutes === next.minutes && now.custom === next.custom) return state;
  return { ...state, [key]: next, touched: true };
}

// R53. An event that changes nothing returns the same object, which is how a
// held − or + button learns that it reached the limit.
export function lateReducer(state: LateState, event: LateEvent): LateState {
  switch (event.kind) {
    case "type":
      return event.type === state.type
        ? state
        : { ...state, type: event.type, touched: true };
    case "mode":
      return event.mode === state.mode
        ? state
        : { ...state, mode: event.mode, touched: true };
    case "side":
      return event.side === state.side
        ? state
        : { ...state, side: event.side, touched: true };
    case "durationChip":
      return withDuration(state, { minutes: event.minutes, custom: false });
    case "durationOther":
      return withDuration(state, {
        minutes: event.current ?? DURATION_OTHER_START[state.type],
        custom: true,
      });
    case "durationStep": {
      const base = state[state.type].minutes ?? event.current;
      if (base === null) return state;
      const { min, max, step } = DURATION_LIMIT[state.type];
      return withDuration(state, {
        minutes: clamp(base + event.dir * step, min, max),
        custom: true,
      });
    }
    case "agoChip":
      return withAgo(state, { minutes: event.minutes, custom: false });
    case "agoOther":
      return withAgo(state, { minutes: lateAgo(state).minutes, custom: true });
    case "agoStep":
      return withAgo(state, {
        minutes: clamp(lateAgo(state).minutes + event.dir, 0, AGO_MAX),
        custom: true,
      });
  }
}

// The "how long ago" answer of the current mode.
export function lateAgo(state: LateState): LateAgo {
  return state.mode === "done" ? state.ago : state.startAgo;
}

// R18: the breast duration in use. Until the user picks one it follows the
// usual length; a usual length that is not a chip shows in the "Khác" row.
export function breastDuration(
  state: LateState,
  usual: number | null,
): LateDuration {
  if (state.breast.minutes !== null) return state.breast;
  if (usual === null) return { minutes: null, custom: false };
  const chip = DURATION_CHIPS.breast.some((c) => c.minutes === usual);
  return { minutes: usual, custom: !chip };
}

// R18: the duration in use for the current type.
export function lateDuration(
  state: LateState,
  usual: number | null,
): LateDuration {
  return state.type === "breast" ? breastDuration(state, usual) : state.sleep;
}

// R10.
export function lateReady(input: {
  state: LateState;
  duration: LateDuration;
  blocked: boolean;
}): boolean {
  const { state, duration, blocked } = input;
  if (state.type === "breast" && state.side === null) return false;
  if (state.mode === "going") return !blocked;
  return duration.minutes !== null;
}

const SIDE_TEXT: Record<BreastSide, string> = { left: "trái", right: "phải" };

function dayWords(start: Date, end: Date, now: Date): string {
  const today = vnDateString(now);
  const from = formatVnTime(start);
  const to = formatVnTime(end);
  if (vnDateString(end) !== today) return `Từ ${from} đến ${to} hôm qua`;
  if (vnDateString(start) !== today)
    return `Từ ${from} hôm qua đến ${to} hôm nay`;
  return `Từ ${from} đến ${to} hôm nay`;
}

// R11: the two lines of the summary card. `blocked` only matters while "still
// going" is chosen.
export function lateSummary(input: {
  state: LateState;
  duration: LateDuration;
  blocked: boolean;
  now: Date;
}): { title: string; sub: string } {
  const { state, duration, blocked, now } = input;
  const breast = state.type === "breast";
  if (state.mode === "going" && blocked)
    return breast
      ? {
          title: "Đang có đồng hồ bú chạy",
          sub: "Bấm Dừng ở Hôm nay khi bé bú xong",
        }
      : {
          title: "Đang có đồng hồ ngủ chạy",
          sub: "Bấm Dừng ở Hôm nay khi bé dậy",
        };
  if (breast && state.side === null)
    return { title: "Chọn bên bú", sub: "Bấm Trái hoặc Phải ở trên" };
  const name = breast ? `bú ${SIDE_TEXT[state.side ?? "left"]}` : "ngủ";
  if (state.mode === "going") {
    const { start } = lateTimes({
      mode: "going",
      durationMin: 0,
      agoMin: state.startAgo.minutes,
      now,
    });
    return {
      title: `Đang ${name} · từ ${formatVnTime(start)}`,
      sub: breast
        ? "Đồng hồ chạy tiếp, bú xong thì bấm Dừng"
        : "Đồng hồ chạy tiếp, bé dậy thì bấm Dừng",
    };
  }
  if (duration.minutes === null)
    return {
      title: breast ? "Chọn thời lượng bú" : "Chọn thời lượng ngủ",
      sub: "Bấm một chip ở trên, hoặc Khác",
    };
  const { start, end } = lateTimes({
    mode: "done",
    durationMin: duration.minutes,
    agoMin: state.ago.minutes,
    now,
  });
  const length = formatMinutes(duration.minutes);
  return {
    title: breast
      ? `Bú ${SIDE_TEXT[state.side ?? "left"]} · ${length}`
      : `Ngủ · ${length}`,
    sub: dayWords(start, end ?? start, now),
  };
}

// R26: the text of the main button.
export function lateCta(state: LateState, now: Date): string {
  if (state.mode === "done") return "Lưu";
  const { start } = lateTimes({
    mode: "going",
    durationMin: 0,
    agoMin: state.startAgo.minutes,
    now,
  });
  return `Bấm giờ từ ${formatVnTime(start)}`;
}

// R38, R40: what to save for the current answers, counted back from `now`
// (the moment of the press, R49). Null while the sheet is not ready (R10).
// `endedAt` is null for a timer that keeps running.
export function lateSave(input: {
  state: LateState;
  duration: LateDuration;
  blocked: boolean;
  now: Date;
}): {
  type: LateType;
  details: Record<string, unknown>;
  startedAt: Date;
  endedAt: Date | null;
} | null {
  const { state, duration, now } = input;
  if (!lateReady(input)) return null;
  const { start, end } = lateTimes({
    mode: state.mode,
    durationMin: duration.minutes ?? 0,
    agoMin: lateAgo(state).minutes,
    now,
  });
  return {
    type: state.type,
    details: state.type === "breast" ? { side: state.side } : {},
    startedAt: start,
    endedAt: end,
  };
}

// R37: the row useAddTimed inserts.
export function timedRow(input: {
  type: LateType;
  details: Record<string, unknown>;
  startedAt: Date;
  endedAt: Date | null;
}): {
  type: LateType;
  started_at: string;
  ended_at: string | null;
  details: Record<string, unknown>;
} {
  return {
    type: input.type,
    started_at: input.startedAt.toISOString(),
    ended_at: input.endedAt === null ? null : input.endedAt.toISOString(),
    details: input.details,
  };
}
