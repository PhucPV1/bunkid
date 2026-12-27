import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { awakeState, wokeAt } from "./awake";
import type { LogLike } from "./describeLog";

const vn = (time: string) => new Date(`2026-12-27T${time}+07:00`);
const NOW = vn("10:24:00");
const log = (type: string, start: string, end: string | null): LogLike => ({
  type,
  started_at: vn(start).toISOString(),
  ended_at: end === null ? null : vn(end).toISOString(),
  details: {},
});
const SLEPT = log("sleep", "07:55:00", "09:10:00");

// Spec 2026-12-27 R1.
describe("wokeAt", () => {
  it("is the end of the sleep that ended last, not of the one that started last", () => {
    expect(wokeAt([SLEPT], NOW)).toEqual(vn("09:10:00"));
    expect(
      wokeAt(
        [
          log("sleep", "08:00:00", "08:20:00"),
          log("sleep", "06:00:00", "09:00:00"),
        ],
        NOW,
      ),
    ).toEqual(vn("09:00:00"));
  });

  it("does not care about other timers, running or done", () => {
    expect(
      wokeAt(
        [
          log("breast", "10:12:00", null),
          log("tummy", "09:30:00", "09:40:00"),
          SLEPT,
        ],
        NOW,
      ),
    ).toEqual(vn("09:10:00"));
  });

  it("is null while a sleep timer runs, whatever ended before it", () => {
    expect(wokeAt([log("sleep", "10:00:00", null), SLEPT], NOW)).toBeNull();
  });

  it("is null without a finished sleep, and once that sleep ended more than 12 hours ago", () => {
    expect(wokeAt([], NOW)).toBeNull();
    expect(
      wokeAt([log("breast", "09:00:00", "09:15:00")], NOW),
    ).toBeNull();
    const at = new Date(vn("09:10:00").getTime() + 12 * 3_600_000);
    expect(wokeAt([SLEPT], at)).toEqual(vn("09:10:00"));
    expect(wokeAt([SLEPT], new Date(at.getTime() + 1))).toBeNull();
  });
});

// Spec 2026-12-27 R4. A baby of 65 days: 90 minutes, so from 09:10 to 10:40.
describe("awakeState", () => {
  const at = (now: Date, ageDays = 65) =>
    awakeState({ logs: [SLEPT], ageDays, now });

  it("counts whole minutes, and says when the usual awake time ends", () => {
    expect(at(vn("10:24:59"))).toEqual({
      since: vn("09:10:00"),
      minutes: 74,
      napAt: vn("10:40:00"),
      lateMinutes: 0,
    });
  });

  it("is late only once a whole minute has passed", () => {
    expect(at(vn("10:40:00"))?.lateMinutes).toBe(0);
    expect(at(vn("10:40:59"))?.lateMinutes).toBe(0);
    expect(at(vn("10:41:00"))?.lateMinutes).toBe(1);
    expect(at(vn("11:45:30"))?.lateMinutes).toBe(65);
  });

  it("follows the baby's age", () => {
    expect(at(NOW, 20)?.napAt).toEqual(vn("10:10:00"));
    expect(at(NOW, 20)?.lateMinutes).toBe(14);
    expect(at(NOW, 200)?.napAt).toEqual(vn("12:10:00"));
  });

  it("starts at 0 for a sleep that ends a little ahead of this phone's clock", () => {
    expect(at(vn("09:09:30"))).toMatchObject({ minutes: 0, lateMinutes: 0 });
  });

  it("is null when it is not known since when the baby is awake", () => {
    expect(awakeState({ logs: [], ageDays: 65, now: NOW })).toBeNull();
    expect(
      awakeState({
        logs: [log("sleep", "10:00:00", null), SLEPT],
        ageDays: 65,
        now: NOW,
      }),
    ).toBeNull();
  });

  // The push rules bring the vaccine and WHO tables with them.
  it("does not pull the push rules into the home page", () => {
    const source = readFileSync(new URL("./awake.ts", import.meta.url), "utf8");
    expect(source).not.toContain("pushSelection");
  });
});
