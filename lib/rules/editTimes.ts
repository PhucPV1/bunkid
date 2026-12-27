import { formatDayShort, vnDayStartMs } from "./days";
import { floorMinute } from "./lateEntry";
import { isTimerType, type LogType } from "./logDetails";
import { fromVnLocalInput, toVnLocalInput, vnDateString } from "./time";
import { MINUTE_MS, minutesText } from "./timerMinutes";
import {
  DAY_MS,
  farAhead,
  HOUR_MS,
  nearBase,
  onDay,
  type TimeBase,
} from "./typedTime";

// Spec 2026-12-16 §5.4: the two times of the "Bản ghi" sheet. The fields show
// hours and minutes; `start` and `end` are the exact times to save (R30).
// Spec 2026-12-27: `base`, `picked`, `stands` and `endTyped` say from where a
// typed start finds its day.
export type EditTimes = TimeBase & {
  // "YYYY-MM-DDTHH:mm", or "" while the field is empty.
  startText: string;
  endText: string;
  // An Invalid Date while the field holds no valid time.
  start: Date;
  // Null while the field is empty.
  end: Date | null;
  // The length the user chose, until they edit the end (R28, R29).
  chosen: number | null;
  // The end a typed start is measured against. `end` may lie days nearer (R15
  // of spec 2026-12-27); the next typed start begins from here again, so the
  // times a wheel passes on its way leave no trace.
  stands: Date | null;
  // The user typed that end.
  endTyped: boolean;
};
export type EditEvent =
  // `time` is "HH:mm", or "" for an emptied field.
  | { kind: "start"; time: string; type: LogType; now: Date }
  | { kind: "end"; time: string; type: LogType; now: Date }
  // "YYYY-MM-DD", from "Đổi ngày".
  | { kind: "day"; day: string }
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
const NO_TIME = new Date(Number.NaN);

// Spec 2026-12-27 R14 (b) and R16: a length that is believable for one log.
// Beyond it, a time that seems to lie across midnight is taken for a slip.
function believable(type: LogType, from: Date, to: Date): boolean {
  const minutes = type === "sleep" ? EDIT_MINUTES.max : 180;
  return to.getTime() - from.getTime() <= minutes * MINUTE_MS;
}

// R30: a log keeps its exact times; a new one starts at this minute.
export function openTimes(
  log: { started_at: string; ended_at: string | null } | null,
  now: Date,
): EditTimes {
  if (!log) {
    const text = toVnLocalInput(now);
    const at = fromVnLocalInput(text);
    return {
      startText: text,
      endText: text,
      start: at,
      end: at,
      chosen: null,
      base: at,
      picked: false,
      stands: at,
      endTyped: false,
    };
  }
  const start = new Date(log.started_at);
  const end = log.ended_at === null ? null : new Date(log.ended_at);
  return {
    startText: toVnLocalInput(start),
    endText: end ? toVnLocalInput(end) : "",
    start,
    end,
    chosen: null,
    base: start,
    picked: false,
    stands: end,
    endTyped: false,
  };
}

function withEnd(times: EditTimes, end: Date): EditTimes {
  return { ...times, end, endText: toVnLocalInput(end), stands: end };
}

function withLength(times: EditTimes, minutes: number): EditTimes {
  const end = new Date(times.start.getTime() + minutes * MINUTE_MS);
  return withEnd({ ...times, chosen: minutes, endTyped: false }, end);
}

// Spec 2026-12-24 (lần 2) R70: on a new log a length that would end after
// this minute ends at this minute, and the start moves back instead.
function withLengthBy(times: EditTimes, minutes: number, now: Date): EditTimes {
  const end = new Date(floorMinute(now.getTime()));
  if (times.start.getTime() + minutes * MINUTE_MS <= end.getTime())
    return withLength(times, minutes);
  const start = new Date(end.getTime() - minutes * MINUTE_MS);
  return withLength(
    { ...times, start, startText: toVnLocalInput(start) },
    minutes,
  );
}

// Spec 2026-12-27 R14: the moment of a typed start.
function typedStart(
  times: EditTimes,
  { time, type, now }: Extract<EditEvent, { kind: "start" }>,
): Date {
  const { base, picked, chosen, stands, endTyped } = times;
  // The end stands: the last such time before it, when that is believable.
  if (!picked && chosen === null && isTimerType(type) && stands) {
    const same = onDay(vnDateString(stands), time);
    const at =
      same.getTime() <= stands.getTime()
        ? same
        : new Date(same.getTime() - DAY_MS);
    // Half a day back from an end nobody has touched is rather the whole log
    // moving to the evening (8:00 that was 20:00): its end is typed next.
    const back = base.getTime() - at.getTime();
    if (believable(type, at, stands) && (endTyped || back <= 11 * HOUR_MS))
      return at;
  }
  return nearBase(time, times, now);
}

// R16: the moment of a typed end: on the start's day, or the one next to it.
function typedEnd(
  times: EditTimes,
  { time, type, now }: Extract<EditEvent, { kind: "end" }>,
): Date {
  const { start, end, base, picked } = times;
  const near = valid(start) ? start : end && valid(end) ? end : base;
  const same = onDay(vnDateString(near), time);
  const shifted = (days: number) => new Date(same.getTime() + days * DAY_MS);
  // Nothing has ended yet that far ahead: it was the day before, and its
  // start is typed next.
  if (!picked && farAhead(same, now)) return shifted(-1);
  const from = new Date(floorMinute(start.getTime()));
  if (!valid(start) || same.getTime() >= from.getTime()) return same;
  const next = shifted(1);
  return believable(type, from, next) && !farAhead(next, now) ? next : same;
}

// R15: no log lasts a day or longer because of its days alone: an end that
// far after the start comes back to the first such time after it.
function nearer(end: Date, start: Date): Date {
  const days = Math.floor((end.getTime() - start.getTime()) / DAY_MS);
  return days < 1 ? end : new Date(end.getTime() - days * DAY_MS);
}

// R13: both times move by the same number of days, to the second.
function toDay(times: EditTimes, day: string): EditTimes {
  const { start, end } = times;
  const from = valid(start) ? start : times.base;
  const ms = vnDayStartMs(day) - vnDayStartMs(vnDateString(from));
  const moved = (at: Date) => new Date(at.getTime() + ms);
  const next = {
    ...times,
    start: moved(start),
    startText: valid(start) ? toVnLocalInput(moved(start)) : "",
    base: moved(from),
    picked: true,
  };
  return end ? withEnd(next, moved(end)) : next;
}

export function editTimes(times: EditTimes, event: EditEvent): EditTimes {
  switch (event.kind) {
    case "start": {
      if (event.time === "") return { ...times, startText: "", start: NO_TIME };
      const start = typedStart(times, event);
      const next = { ...times, startText: toVnLocalInput(start), start };
      // R29: a chosen length moves the end along; otherwise the end stands.
      if (next.chosen !== null) return withLength(next, next.chosen);
      if (!next.stands) return next;
      const end = nearer(next.stands, start);
      return { ...next, end, endText: toVnLocalInput(end) };
    }
    case "end": {
      if (event.time === "")
        return {
          ...times,
          endText: "",
          end: null,
          stands: null,
          chosen: null,
          endTyped: false,
        };
      const typed = typedEnd(times, event);
      // R30: the end takes the seconds of the start, so the length is exactly
      // the difference between the two fields.
      const seconds = valid(times.start)
        ? times.start.getTime() % MINUTE_MS
        : 0;
      return withEnd(
        { ...times, chosen: null, endTyped: true },
        new Date(typed.getTime() + seconds),
      );
    }
    case "day":
      return toDay(times, event.day);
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

// Spec 2026-12-27 R12: the day the sheet shows, the start's.
export function startDay({ start, base }: EditTimes): string {
  return vnDateString(valid(start) ? start : base);
}

// R17: what to add to "Kết thúc" when it is on another day than the start.
export function endDayNote({ start, end }: EditTimes): string | null {
  if (!end || !valid(end) || !valid(start)) return null;
  const day = vnDateString(end);
  const ms = vnDayStartMs(day) - vnDayStartMs(vnDateString(start));
  if (ms <= 0) return null;
  return ms === DAY_MS ? "hôm sau" : formatDayShort(day);
}

// R33: whether closing the sheet would lose a change of the times.
export function sameTimes(a: EditTimes, b: EditTimes): boolean {
  const key = ({ start, end }: EditTimes) =>
    `${start.getTime()} ${end ? end.getTime() : "open"}`;
  return key(a) === key(b);
}
