import type { LogLike } from "./describeLog";
import { wakeWindowMin } from "./wakeWindow";

const MINUTE_MS = 60_000;
const STALE_MS = 12 * 3_600_000;

// Spec 2026-12-27 R1: when the baby woke up, the end of the sleep that ended
// last. null while a sleep timer runs, and when no sleep ended in the last 12
// hours.
export function wokeAt(logs: readonly LogLike[], now: Date): Date | null {
  let last: number | null = null;
  for (const log of logs) {
    if (log.type !== "sleep") continue;
    if (log.ended_at === null) return null;
    const ended = Date.parse(log.ended_at);
    if (last === null || ended > last) last = ended;
  }
  return last !== null && now.getTime() - last <= STALE_MS
    ? new Date(last)
    : null;
}

export type AwakeState = {
  since: Date;
  // Whole minutes awake.
  minutes: number;
  // When the usual awake time of this age ends.
  napAt: Date;
  // Whole minutes since then; 0 until the first one has passed.
  lateMinutes: number;
};

// Spec 2026-12-27 R4: how long the baby has been awake, and when to put them
// down. null when wokeAt has no answer.
export function awakeState(input: {
  logs: readonly LogLike[];
  ageDays: number;
  now: Date;
}): AwakeState | null {
  const { logs, ageDays, now } = input;
  const since = wokeAt(logs, now);
  if (!since) return null;
  const napAt = new Date(since.getTime() + wakeWindowMin(ageDays) * MINUTE_MS);
  const wholeMinutes = (from: Date) =>
    Math.max(0, Math.floor((now.getTime() - from.getTime()) / MINUTE_MS));
  return {
    since,
    minutes: wholeMinutes(since),
    napAt,
    lateMinutes: wholeMinutes(napAt),
  };
}
