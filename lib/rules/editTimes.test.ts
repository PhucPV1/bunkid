import { describe, expect, it } from "vitest";
import {
  editLength,
  editLengthText,
  editTimes,
  openTimes,
  sameTimes,
  stepMinutes,
  type EditEvent,
  type EditTimes,
} from "./editTimes";

const vn = (text: string) => new Date(`${text}+07:00`);
const NOW = vn("2026-12-16T15:00:20");
const day = (time: string) => `2026-12-16T${time}`;
const log = (start: string, end: string | null) => ({
  started_at: vn(day(start)).toISOString(),
  ended_at: end === null ? null : vn(day(end)).toISOString(),
});
// 14 minutes 28.4 seconds long; the fields read 14:02 and 14:17.
const OPENED = openTimes(log("14:02:37.100", "14:17:05.500"), NOW);
const RUNNING = openTimes(log("14:02:37", null), NOW);
const run = (times: EditTimes, ...events: EditEvent[]) =>
  events.reduce(editTimes, times);
const start = (time: string): EditEvent => ({
  kind: "start",
  text: time && day(time),
});
const end = (time: string): EditEvent => ({
  kind: "end",
  text: time && day(time),
});
const minutes = (n: number): EditEvent => ({ kind: "minutes", minutes: n });
const text = (times: EditTimes, open = false) =>
  editLengthText(editLength(times, open, NOW));

// T12.
describe("the times to save", () => {
  it("R30: an untouched log keeps its exact times", () => {
    expect(OPENED.startText).toBe("2026-12-16T14:02");
    expect(OPENED.endText).toBe("2026-12-16T14:17");
    expect(OPENED.start).toEqual(vn(day("14:02:37.100")));
    expect(OPENED.end).toEqual(vn(day("14:17:05.500")));
  });

  it("R25: an untouched log shows its real length, not the fields' difference", () => {
    expect(text(OPENED)).toBe("14 phút");
  });

  it("R30: a chosen length counts from the exact start", () => {
    const times = run(OPENED, minutes(15));
    expect(times.end).toEqual(vn(day("14:17:37.100")));
    expect(times.endText).toBe("2026-12-16T14:17");
    expect(text(times)).toBe("15 phút");
    expect(sameTimes(OPENED, times)).toBe(false);
  });

  it("R30: a typed end takes the seconds of the start", () => {
    const times = run(OPENED, end("14:17"));
    expect(times.end).toEqual(vn(day("14:17:37.100")));
    expect(text(times)).toBe("15 phút");
    const same = run(OPENED, end("14:02"));
    expect(same.end).toEqual(same.start);
    expect(text(same)).toBe("dưới 1 phút");
  });

  it("R30: a typed start is at second 0 and leaves a typed end as it is", () => {
    const times = run(OPENED, start("14:00"));
    expect(times.start).toEqual(vn(day("14:00:00")));
    expect(times.end).toEqual(OPENED.end);
    expect(text(times)).toBe("17 phút");
    const both = run(OPENED, end("14:20"), start("14:00"));
    expect(both.end).toEqual(vn(day("14:20:37.100")));
    expect(text(both)).toBe("20 phút");
  });

  it("R30: typing the same text again still counts as an edit", () => {
    const times = run(OPENED, start("14:02"));
    expect(times.start).toEqual(vn(day("14:02:00")));
    expect(sameTimes(OPENED, times)).toBe(false);
  });

  it("R30: a new log starts at this minute, second 0", () => {
    const fresh = openTimes(null, NOW);
    expect(fresh.start).toEqual(vn(day("15:00:00")));
    expect(fresh.end).toEqual(fresh.start);
  });

  it("R33: nothing edited, and a running log cleared again, are no change", () => {
    expect(
      sameTimes(OPENED, openTimes(log("14:02:37.100", "14:17:05.500"), NOW)),
    ).toBe(true);
    expect(sameTimes(RUNNING, run(RUNNING, minutes(10)))).toBe(false);
    expect(sameTimes(RUNNING, run(RUNNING, minutes(10), end("")))).toBe(true);
  });
});

// T11.
describe("editing", () => {
  it("R29: the end stands until a length was chosen, then it moves along", () => {
    expect(run(OPENED, start("14:10")).end).toEqual(OPENED.end);
    const moved = run(OPENED, minutes(10), start("13:30"));
    expect(moved.end).toEqual(vn(day("13:40:00")));
    expect(moved.endText).toBe("2026-12-16T13:40");
    expect(text(moved)).toBe("10 phút");
  });

  it("R28: typing an end drops the chosen length", () => {
    const times = run(OPENED, minutes(10), end("14:30"), start("14:00"));
    expect(times.chosen).toBeNull();
    expect(text(times)).toBe("30 phút");
  });

  it("R29: an empty start keeps the end and the chosen length, and applies it again", () => {
    const empty = run(OPENED, minutes(10), start(""));
    expect(empty.end).toEqual(vn(day("14:12:37.100")));
    expect(empty.endText).toBe("2026-12-16T14:12");
    expect(text(empty)).toBe("Chưa rõ");
    expect(run(empty, start("14:05")).end).toEqual(vn(day("14:15:00")));
    // A chip does nothing without a start (R26).
    expect(run(empty, minutes(20))).toBe(empty);
  });

  it("R30: an end typed while the start is empty is at second 0", () => {
    const times = run(OPENED, start(""), end("14:20"), start("14:02"));
    expect(times.end).toEqual(vn(day("14:20:00")));
    expect(text(times)).toBe("18 phút");
  });

  it("R25: unknown when the end is missing or before the start", () => {
    expect(text(run(OPENED, end("")))).toBe("Chưa rõ");
    expect(text(run(OPENED, end("14:00")))).toBe("Chưa rõ");
  });

  it("R25, R31: an empty end on a running log reads as still running", () => {
    expect(text(RUNNING, true)).toBe("Vẫn đang chạy");
    expect(RUNNING.end).toBeNull();
    expect(text(run(RUNNING, start("")), true)).toBe("Chưa rõ");
    expect(text(run(RUNNING, minutes(15)), true)).toBe("15 phút");
  });
});

describe("stepMinutes", () => {
  const at = (n: number) => ({ kind: "minutes" as const, minutes: n });
  it("R27, R43: one minute at a time, from 1 to 840", () => {
    expect(stepMinutes(at(14), 1)).toBe(15);
    expect(stepMinutes(at(14), -1)).toBe(13);
    expect(stepMinutes(at(0), -1)).toBeNull();
    expect(stepMinutes(at(0), 1)).toBe(1);
    expect(stepMinutes(at(1), -1)).toBeNull();
    expect(stepMinutes(at(839), 1)).toBe(840);
    expect(stepMinutes(at(840), 1)).toBeNull();
    expect(stepMinutes(at(900), -1)).toBe(899);
    expect(stepMinutes(at(900), 1)).toBeNull();
  });

  it("R27: a running log steps down from the minutes run; unknown does not step", () => {
    const running = editLength(RUNNING, true, NOW);
    expect(running).toEqual({ kind: "running", ran: 57 });
    expect(stepMinutes(running, -1)).toBe(56);
    expect(stepMinutes(running, 1)).toBeNull();
    expect(stepMinutes({ kind: "running", ran: 1 }, -1)).toBeNull();
    expect(stepMinutes({ kind: "unknown" }, -1)).toBeNull();
    expect(stepMinutes({ kind: "unknown" }, 1)).toBeNull();
  });
});
