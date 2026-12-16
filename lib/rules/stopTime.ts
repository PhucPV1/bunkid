import { agoChipLabel, AGO_CHIPS } from "./lateEntry";
import { formatVnTime, vnDateString } from "./time";
import {
  LENGTH_CHIPS,
  MINUTE_MS,
  minutesText,
  type TimerType,
} from "./timerMinutes";

// Spec 2026-12-16 §5.1: stopping a timer that should have been stopped
// earlier. The start is known, so "how long" and "how long ago" each give the
// other; the one the user touched last is kept (R1).
export type StopAnswer = { by: "length" | "ago"; minutes: number };
export type StopShown = { length: number; ago: number };
export type MinuteChip = {
  minutes: number;
  label: string;
  on: boolean;
  disabled: boolean;
};

// E: how many whole minutes the timer has run, never below 0 (R41).
export function ranMinutes(startedAt: Date, now: Date): number {
  return Math.max(
    0,
    Math.floor((now.getTime() - startedAt.getTime()) / MINUTE_MS),
  );
}

// R2: the end to save. Never in the future, never before the start.
export function stopEnd(answer: StopAnswer, startedAt: Date, now: Date): Date {
  const start = startedAt.getTime();
  const end =
    answer.by === "length"
      ? Math.min(start + answer.minutes * MINUTE_MS, now.getTime())
      : now.getTime() - answer.minutes * MINUTE_MS;
  return new Date(Math.max(start, end));
}

// R3: the two numbers on screen. They always add up to the minutes run.
export function stopShown(
  answer: StopAnswer,
  startedAt: Date,
  now: Date,
): StopShown {
  const ran = ranMinutes(startedAt, now);
  const minutes = Math.min(answer.minutes, ran);
  return answer.by === "length"
    ? { length: minutes, ago: ran - minutes }
    : { length: ran - minutes, ago: minutes };
}

// R9, R42: the answer in use. What the user touched stands; until then a
// breast feed has the usual length, when that fits in the minutes run.
export function answerInUse(input: {
  chosen: StopAnswer | null;
  type: TimerType;
  // What the baby usually takes at the breast (usualBreastMinutes).
  usual: number | null;
  ran: number;
}): StopAnswer | null {
  const { chosen, type, usual, ran } = input;
  if (chosen) return chosen;
  return type === "breast" && usual !== null && usual <= ran
    ? { by: "length", minutes: usual }
    : null;
}

// R8: one press of − or +. Null when there is nowhere to go.
export function stepAnswer(
  shown: StopShown | null,
  dir: -1 | 1,
  ran: number,
): StopAnswer | null {
  const base = shown ? shown.length : ran;
  if (dir === -1 ? base <= 1 : base >= ran) return null;
  return { by: "length", minutes: base + dir };
}

// R4, R6, R7.
export function lengthChips(
  type: TimerType,
  shown: StopShown | null,
  ran: number,
): MinuteChip[] {
  return LENGTH_CHIPS[type].map((chip) => ({
    ...chip,
    on: shown?.length === chip.minutes,
    disabled: chip.minutes > ran,
  }));
}

// R5, R6, R7.
export function agoChips(
  type: TimerType,
  shown: StopShown | null,
  ran: number,
): MinuteChip[] {
  return AGO_CHIPS.map((minutes) => ({
    minutes,
    label: agoChipLabel(minutes, type === "sleep" ? "sleep" : "breast", "done"),
    on: shown?.ago === minutes,
    disabled: minutes !== 0 && minutes >= ran,
  }));
}

const DAY_MS = 24 * 3_600_000;

// R15: a time of day, with the day when it is not today.
function dayTime(at: Date, now: Date): string {
  const time = formatVnTime(at);
  const day = vnDateString(at);
  if (day === vnDateString(now)) return time;
  if (day === vnDateString(new Date(now.getTime() - DAY_MS)))
    return `${time} hôm qua`;
  return `${time} ${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

const DID: Record<TimerType, string> = {
  breast: "Bú",
  sleep: "Ngủ",
  pump: "Hút sữa",
  tummy: "Nằm sấp",
};

// R15, R16: the text of the result card.
export function stopCard(input: {
  type: TimerType;
  answer: StopAnswer | null;
  startedAt: Date;
  now: Date;
}): { title: string; lines: string[] } {
  const { type, answer, startedAt, now } = input;
  if (!answer)
    return {
      title: "Chọn số phút",
      lines: [`Đã chạy ${minutesText(ranMinutes(startedAt, now))}`],
    };
  const { length, ago } = stopShown(answer, startedAt, now);
  const end = stopEnd(answer, startedAt, now);
  const woke = type === "sleep";
  return {
    title: `${DID[type]} ${minutesText(length)}`,
    lines: [
      `${dayTime(startedAt, now)} đến ${dayTime(end, now)}`,
      ago === 0
        ? agoChipLabel(0, woke ? "sleep" : "breast", "done")
        : `${woke ? "dậy" : "xong"} ${minutesText(ago)} trước`,
    ],
  };
}
