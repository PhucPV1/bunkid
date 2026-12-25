import { floorMinute } from "./lateEntry";
import { fromVnLocalInput, toVnLocalInput } from "./time";
import { MINUTE_MS, minutesText } from "./timerMinutes";

// Spec 2026-12-16 §5.4: the two times of the "Bản ghi" sheet. The fields show
// minutes; `start` and `end` are the exact times to save (R30).
export type EditTimes = {
  startText: string;
  endText: string;
  // An Invalid Date while the field holds no valid time.
  start: Date;
  // Null while the field is empty.
  end: Date | null;
  // The length the user chose, until they edit the end (R28, R29).
  chosen: number | null;
};
export type EditEvent =
  | { kind: "start"; text: string }
  | { kind: "end"; text: string }
  // `endBy` is the present moment, and is given for a new log only (spec
  // 2026-12-24 lần 2, R70).
  | { kind: "minutes"; minutes: number; endBy?: Date };
export type EditLength =
  | { kind: "minutes"; minutes: number }
  | { kind: "running"; ran: number }
  | { kind: "unknown" };

// R27: how far − and + go.
export const EDIT_MINUTES = { min: 1, max: 840 };

const valid = (at: Date) => !Number.isNaN(at.getTime());

// R30: a log keeps its exact times; a new one starts at this minute.
export function openTimes(
  log: { started_at: string; ended_at: string | null } | null,
  now: Date,
): EditTimes {
  if (!log) {
    const text = toVnLocalInput(now);
    const at = fromVnLocalInput(text);
    return { startText: text, endText: text, start: at, end: at, chosen: null };
  }
  const start = new Date(log.started_at);
  const end = log.ended_at === null ? null : new Date(log.ended_at);
  return {
    startText: toVnLocalInput(start),
    endText: end ? toVnLocalInput(end) : "",
    start,
    end,
    chosen: null,
  };
}

function withLength(times: EditTimes, minutes: number): EditTimes {
  const end = new Date(times.start.getTime() + minutes * MINUTE_MS);
  return { ...times, end, endText: toVnLocalInput(end), chosen: minutes };
}

// Spec 2026-12-24 (lần 2) R70: on a new log a length that would end after
// this minute ends at this minute, and the start moves back instead.
function withLengthBy(times: EditTimes, minutes: number, now: Date): EditTimes {
  const end = new Date(floorMinute(now.getTime()));
  if (times.start.getTime() + minutes * MINUTE_MS <= end.getTime())
    return withLength(times, minutes);
  const start = new Date(end.getTime() - minutes * MINUTE_MS);
  return {
    startText: toVnLocalInput(start),
    endText: toVnLocalInput(end),
    start,
    end,
    chosen: minutes,
  };
}

export function editTimes(times: EditTimes, event: EditEvent): EditTimes {
  switch (event.kind) {
    case "start": {
      const next = {
        ...times,
        startText: event.text,
        start: fromVnLocalInput(event.text),
      };
      // R29: a chosen length moves the end along; otherwise the end stands.
      return next.chosen !== null && valid(next.start)
        ? withLength(next, next.chosen)
        : next;
    }
    case "end": {
      const typed = event.text === "" ? null : fromVnLocalInput(event.text);
      // R30: the end takes the seconds of the start, so the length is exactly
      // the difference between the two fields.
      const seconds = valid(times.start)
        ? times.start.getTime() % MINUTE_MS
        : 0;
      return {
        ...times,
        endText: event.text,
        end: typed && new Date(typed.getTime() + seconds),
        chosen: null,
      };
    }
    case "minutes":
      if (!valid(times.start)) return times;
      return event.endBy
        ? withLengthBy(times, event.minutes, event.endBy)
        : withLength(times, event.minutes);
  }
}

// R25: the length of the times to save, not of the text in the fields.
export function editLength(
  times: EditTimes,
  allowOpenEnd: boolean,
  now: Date,
): EditLength {
  const { start, end } = times;
  if (!valid(start)) return { kind: "unknown" };
  if (end === null)
    return allowOpenEnd
      ? { kind: "running", ran: minutesBetween(start, now) }
      : { kind: "unknown" };
  return valid(end) && end.getTime() >= start.getTime()
    ? { kind: "minutes", minutes: minutesBetween(start, end) }
    : { kind: "unknown" };
}

function minutesBetween(from: Date, to: Date): number {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / MINUTE_MS));
}

export function editLengthText(length: EditLength): string {
  if (length.kind === "minutes") return minutesText(length.minutes);
  return length.kind === "running" ? "Vẫn đang chạy" : "Chưa rõ";
}

// Spec 2026-12-24 (lần 2) R69: a new timed log whose two times are the same
// has no length yet. The sheet shows this in place of "dưới 1 phút".
export const LENGTH_UNSET = "Chưa chọn";

export function lengthUnset(times: EditTimes): boolean {
  const { start, end } = times;
  return valid(start) && end !== null && end.getTime() === start.getTime();
}

// R69: what "Lưu" answers while a new log has no length, or null when there
// is nothing to ask. Ghi bù offers Bú mẹ and Ngủ only (MANUAL_TYPES).
export function lengthAsk(type: string, times: EditTimes): string | null {
  if (!lengthUnset(times)) return null;
  if (type === "breast") return "Chọn bé bú bao lâu trước khi lưu";
  return type === "sleep" ? "Chọn bé ngủ bao lâu trước khi lưu" : null;
}

// R27: the length after one press of − or +, or null when there is none.
export function stepMinutes(length: EditLength, dir: -1 | 1): number | null {
  const { min, max } = EDIT_MINUTES;
  if (length.kind === "unknown") return null;
  if (length.kind === "running")
    return dir === -1 && length.ran > min ? length.ran - 1 : null;
  if (dir === -1 ? length.minutes <= min : length.minutes >= max) return null;
  return length.minutes + dir;
}

// R33: whether closing the sheet would lose a change of the times.
export function sameTimes(a: EditTimes, b: EditTimes): boolean {
  const key = ({ start, end }: EditTimes) =>
    `${start.getTime()} ${end ? end.getTime() : "open"}`;
  return key(a) === key(b);
}
