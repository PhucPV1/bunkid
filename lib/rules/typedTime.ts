import { formatDayShort, vnDayLabel } from "./days";
import { fromVnLocalInput, toVnLocalInput, vnDateString } from "./time";

// Spec 2026-12-27: a moment the user sets by its time alone ("HH:mm"). Its day
// follows from where the moment stood, so nobody has to set it; "Đổi ngày" is
// there for the rest.

export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;

// Where a typed time is measured from.
export type TimeBase = {
  // The moment when the sheet opened, or after the last "Đổi ngày".
  base: Date;
  // The day was chosen by hand: it is not changed any more.
  picked: boolean;
};

// "2026-12-27T10:12" → "10:12", what an <input type="time"> takes.
export function timeOf(text: string): string {
  return text.slice(11);
}

export function onDay(day: string, time: string): Date {
  return fromVnLocalInput(`${day}T${time}`);
}

// More than 3 hours ahead of now: not a slip of a few minutes, which stays for
// "Lưu" to refuse, but a time meant for another day.
export function farAhead(at: Date, now: Date): boolean {
  return at.getTime() - now.getTime() > 3 * HOUR_MS;
}

// R14 (a) and (c). Always measured from `base`, never from the last time
// typed: a wheel that runs past midnight and back ends where it would have
// ended in one step.
export function nearBase(
  time: string,
  { base, picked }: TimeBase,
  now: Date,
): Date {
  const same = onDay(vnDateString(base), time);
  if (picked) return same;
  const shifted = (days: number) => new Date(same.getTime() + days * DAY_MS);
  if (farAhead(same, now)) return shifted(-1);
  const off = same.getTime() - base.getTime();
  if (off > 18 * HOUR_MS) return shifted(-1);
  const next = shifted(1);
  return off < -18 * HOUR_MS && next.getTime() <= now.getTime() ? next : same;
}

// R20: "Giờ khác", one such moment.
export type TypedMoment = TimeBase & {
  // "YYYY-MM-DDTHH:mm", or "" while the field is empty.
  text: string;
};

export function openMoment(at: Date): TypedMoment {
  return { text: toVnLocalInput(at), base: at, picked: false };
}

export function typeTime(
  moment: TypedMoment,
  time: string,
  now: Date,
): TypedMoment {
  return {
    ...moment,
    text: time === "" ? "" : toVnLocalInput(nearBase(time, moment, now)),
  };
}

export function pickDay(moment: TypedMoment, day: string): TypedMoment {
  const time = timeOf(moment.text || toVnLocalInput(moment.base));
  const base = onDay(day, time);
  return {
    text: moment.text && toVnLocalInput(base),
    base,
    picked: true,
  };
}

export function momentDay({ text, base }: TypedMoment): string {
  return text ? text.slice(0, 10) : vnDateString(base);
}

// R12: "Hôm nay, 27/12", "Hôm qua, 26/12", "Thứ Sáu, 25/12".
export function dayWithDate(day: string, now: Date): string {
  const label = vnDayLabel(day, now);
  const date = formatDayShort(day);
  return label.endsWith(date) ? label : `${label}, ${date}`;
}
