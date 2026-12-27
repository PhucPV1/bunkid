import { describe, expect, it } from "vitest";
import type { LogType } from "./logDetails";
import {
  editLength,
  editLengthText,
  editTimes,
  endDayNote,
  LENGTH_UNSET,
  lengthAsk,
  lengthUnset,
  openTimes,
  sameTimes,
  startDay,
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
  time,
  type: "breast",
  now: NOW,
});
const end = (time: string): EditEvent => ({
  kind: "end",
  time,
  type: "breast",
  now: NOW,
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

// Spec 2026-12-24 (lần 2) R69, R70 (T17): Ghi bù, a log written after the fact.
describe("a new log", () => {
  // Opened at 15:00:20: both fields read 15:00.
  const NEW = openTimes(null, NOW);
  const pick = (n: number, at: Date = NOW): EditEvent => ({
    kind: "minutes",
    minutes: n,
    endBy: at,
  });
  const fields = (times: EditTimes) => [
    times.startText.slice(11),
    times.endText.slice(11),
  ];

  it("R69: has no length while its two times are the same", () => {
    expect(lengthUnset(NEW)).toBe(true);
    expect(LENGTH_UNSET).toBe("Chưa chọn");
    // The length itself is still 0 minutes, so + can step up from it.
    expect(editLength(NEW, false, NOW)).toEqual({
      kind: "minutes",
      minutes: 0,
    });
    expect(lengthUnset(run(NEW, pick(15)))).toBe(false);
    expect(lengthUnset(run(NEW, start("14:40")))).toBe(false);
    // Typed back onto the start: unset again.
    expect(lengthUnset(run(NEW, pick(15), end("14:45")))).toBe(true);
    // Not a length either, but not "the same time".
    expect(lengthUnset(run(NEW, end("")))).toBe(false);
    expect(lengthUnset(run(NEW, end("14:00")))).toBe(false);
    expect(lengthUnset(run(NEW, start("")))).toBe(false);
  });

  it("R69: Lưu asks for the length, in the words of the type", () => {
    expect(lengthAsk("breast", NEW)).toBe("Chọn bé bú bao lâu trước khi lưu");
    expect(lengthAsk("sleep", NEW)).toBe("Chọn bé ngủ bao lâu trước khi lưu");
    expect(lengthAsk("breast", run(NEW, pick(15)))).toBeNull();
    expect(lengthAsk("sleep", run(NEW, start("14:40")))).toBeNull();
    // Ghi bù offers no other timed type, and an instant log has no length.
    for (const type of ["pump", "tummy", "diaper", "bottle"])
      expect(lengthAsk(type, NEW), type).toBeNull();
  });

  it("R70: a length that would end after this minute ends at it, and the start moves back", () => {
    const times = run(NEW, pick(15));
    expect(fields(times)).toEqual(["14:45", "15:00"]);
    expect(times.start).toEqual(vn(day("14:45:00")));
    expect(times.end).toEqual(vn(day("15:00:00")));
    expect(times.chosen).toBe(15);
    expect(text(times)).toBe("15 phút");
  });

  it("R70: every later length is counted back from the minute of that press", () => {
    const later = vn(day("15:03:59"));
    expect(fields(run(NEW, pick(15), pick(20, later)))).toEqual([
      "14:43",
      "15:03",
    ]);
    // + from 15 minutes, still at 15:00.
    expect(fields(run(NEW, pick(15), pick(16)))).toEqual(["14:44", "15:00"]);
  });

  it("R70: a length that ends by this minute counts from the start, as before", () => {
    // Exactly this minute is not after it.
    expect(fields(run(NEW, start("14:45"), pick(15)))).toEqual([
      "14:45",
      "15:00",
    ]);
    expect(fields(run(NEW, start("14:00"), pick(15)))).toEqual([
      "14:00",
      "14:15",
    ]);
    // − from 15 minutes: the start stands, the end comes back.
    expect(fields(run(NEW, pick(15), pick(14)))).toEqual(["14:45", "14:59"]);
    // One minute too long: counted back.
    expect(fields(run(NEW, start("14:46"), pick(15)))).toEqual([
      "14:45",
      "15:00",
    ]);
  });

  it("R70: the start field must hold a time, as before", () => {
    const empty = run(NEW, start(""));
    expect(run(empty, pick(15))).toBe(empty);
  });

  it("R70: a saved log is not counted back: its length runs from its start", () => {
    const saved = openTimes(log("14:50", "14:50"), NOW);
    expect(fields(run(saved, minutes(15)))).toEqual(["14:50", "15:05"]);
    // A saved log of 0 minutes is not asked about either: the sheet asks
    // only a new one.
    expect(text(saved)).toBe("dưới 1 phút");
  });
});

// Spec 2026-12-27 R13–R17 (T3). Now is 27/12, 10:24.
describe("the day of a typed time", () => {
  const AT = vn("2026-12-27T10:24:00");
  // "27 10:12" is 27/12, 10:12.
  const at = (text: string) => {
    const [date, time] = text.split(" ");
    return vn(`2026-12-${date}T${time}`);
  };
  const open = (from: string, to: string | null) =>
    openTimes(
      {
        started_at: at(from).toISOString(),
        ended_at: to && at(to).toISOString(),
      },
      AT,
    );
  const typed = (
    type: LogType,
    times: EditTimes,
    kind: "start" | "end",
    ...typedTimes: string[]
  ) =>
    typedTimes.reduce(
      (result, time) => editTimes(result, { kind, time, type, now: AT }),
      times,
    );
  const shown = ({ startText, endText }: EditTimes) =>
    [startText, endText].map((value) =>
      value ? `${value.slice(8, 10)} ${value.slice(11)}` : "",
    );

  // R14 (b): the end stands, so the start is the last such time before it.
  it.each<[string, LogType, string, string, string, string]>([
    [
      "a sleep that began before midnight",
      "sleep",
      "27 00:15",
      "27 06:00",
      "23:40",
      "26 23:40",
    ],
    [
      "one that began after it",
      "sleep",
      "26 23:50",
      "27 00:30",
      "00:05",
      "27 00:05",
    ],
    [
      "a feed across midnight",
      "breast",
      "27 00:05",
      "27 00:20",
      "23:55",
      "26 23:55",
    ],
    ["a little earlier", "breast", "27 10:05", "27 10:20", "09:50", "27 09:50"],
    [
      "last night's sleep, logged this morning",
      "sleep",
      "27 08:00",
      "27 09:10",
      "20:00",
      "26 20:00",
    ],
    ["an older sleep", "sleep", "25 05:00", "25 08:00", "22:30", "24 22:30"],
  ])("start: %s", (_name, type, from, to, time, expected) => {
    expect(shown(typed(type, open(from, to), "start", time))).toEqual([
      expected,
      to,
    ]);
  });

  it("start after the end: the day stands, and the length is not known until the end is typed", () => {
    const moved = typed(
      "breast",
      open("27 09:02", "27 09:17"),
      "start",
      "10:00",
    );
    expect(shown(moved)).toEqual(["27 10:00", "27 09:17"]);
    expect(editLength(moved, false, AT)).toEqual({ kind: "unknown" });
    const both = typed("breast", moved, "end", "10:15");
    expect(shown(both)).toEqual(["27 10:00", "27 10:15"]);
    expect(text(both)).toBe("15 phút");
  });

  it("start: 14 hours of sleep and 3 hours of anything else are the most it takes for one log", () => {
    const sleep = open("25 06:30", "25 10:00");
    expect(shown(typed("sleep", sleep, "start", "20:00"))[0]).toBe("24 20:00");
    expect(shown(typed("sleep", sleep, "start", "19:59"))[0]).toBe("25 19:59");
    const feed = open("25 01:30", "25 02:00");
    expect(shown(typed("breast", feed, "start", "23:00"))[0]).toBe("24 23:00");
    // Too long for a feed: the time it opened with decides, and 17:50 hours
    // after that is still the same day.
    expect(shown(typed("breast", feed, "start", "19:20"))[0]).toBe("25 19:20");
  });

  it("start: an older log moved from morning to evening keeps its day; the end is then typed too", () => {
    // 8 in the morning was 8 in the evening.
    const wrong = open("25 08:00", "25 09:10");
    const moved = typed("sleep", wrong, "start", "20:00");
    expect(shown(moved)).toEqual(["25 20:00", "25 09:10"]);
    expect(editLength(moved, false, AT)).toEqual({ kind: "unknown" });
    expect(shown(typed("sleep", moved, "end", "21:10"))).toEqual([
      "25 20:00",
      "25 21:10",
    ]);
    // Up to 11 hours back it is the evening before.
    expect(shown(typed("sleep", wrong, "start", "20:59"))[0]).toBe("25 20:59");
    expect(shown(typed("sleep", wrong, "start", "21:00"))[0]).toBe("24 21:00");
  });

  it("start: once the end was typed, the start is before it, however far back", () => {
    const wrong = open("25 23:00", "25 23:40");
    const end = typed("sleep", wrong, "end", "06:40");
    expect(shown(end)).toEqual(["25 23:00", "26 06:40"]);
    const morning = open("25 08:00", "25 09:10");
    expect(
      shown(
        typed(
          "sleep",
          typed("sleep", morning, "end", "08:30"),
          "start",
          "20:00",
        ),
      ),
    ).toEqual(["24 20:00", "25 08:30"]);
  });

  it("start: a log without an end, or with a running timer, goes by the time it opened with", () => {
    expect(
      shown(typed("diaper", open("27 00:10", "27 00:10"), "start", "23:50"))[0],
    ).toBe("26 23:50");
    expect(
      shown(typed("diaper", open("27 10:12", "27 10:12"), "start", "21:00"))[0],
    ).toBe("26 21:00");
    expect(
      shown(typed("diaper", open("27 10:12", "27 10:12"), "start", "10:40"))[0],
    ).toBe("27 10:40");
    expect(
      shown(typed("sleep", open("27 00:10", null), "start", "23:40")),
    ).toEqual(["26 23:40", ""]);
  });

  it("start: the way there does not matter", () => {
    const sleep = open("27 00:15", "27 06:00");
    const once = typed("sleep", sleep, "start", "23:40");
    expect(
      typed("sleep", sleep, "start", "05:15", "12:15", "20:40", "23:40"),
    ).toEqual(once);
    expect(shown(typed("sleep", once, "start", "00:20"))).toEqual([
      "27 00:20",
      "27 06:00",
    ]);
  });

  it("start: a chosen length moves the end along, over midnight too", () => {
    const chosen = run(open("27 00:05", "27 00:20"), minutes(20));
    const moved = typed("breast", chosen, "start", "23:50");
    expect(shown(moved)).toEqual(["26 23:50", "27 00:10"]);
    expect(moved.chosen).toBe(20);
  });

  // R16.
  it.each<[string, LogType, string, string | null, string, string]>([
    ["the same day", "breast", "27 10:05", "27 10:20", "10:22", "27 10:22"],
    ["the next day", "sleep", "26 22:40", "27 06:15", "05:45", "27 05:45"],
    [
      "the next day, for a feed",
      "breast",
      "26 23:50",
      "26 23:58",
      "00:10",
      "27 00:10",
    ],
    [
      "a running sleep that ended",
      "sleep",
      "26 22:40",
      null,
      "06:15",
      "27 06:15",
    ],
    ["14 hours of sleep", "sleep", "25 20:00", "25 21:00", "10:00", "26 10:00"],
    [
      "more than that: a slip, the day stands",
      "sleep",
      "25 20:00",
      "25 21:00",
      "10:01",
      "25 10:01",
    ],
    [
      "3 hours of a feed",
      "breast",
      "25 23:00",
      "25 23:20",
      "02:00",
      "26 02:00",
    ],
    [
      "more than that: a slip, the day stands",
      "breast",
      "25 23:00",
      "25 23:20",
      "02:01",
      "25 02:01",
    ],
    [
      "just before the start: a slip",
      "breast",
      "27 10:05",
      "27 10:20",
      "10:01",
      "27 10:01",
    ],
  ])("end: %s", (_name, type, from, to, time, expected) => {
    expect(shown(typed(type, open(from, to), "end", time))).toEqual([
      from,
      expected,
    ]);
  });

  it("end typed while the start is empty: the day it had, and the start finds its own again", () => {
    const empty = typed("sleep", open("26 22:40", "27 06:15"), "start", "");
    expect(shown(empty)).toEqual(["", "27 06:15"]);
    const later = typed("sleep", empty, "end", "07:00");
    expect(shown(later)).toEqual(["", "27 07:00"]);
    expect(shown(typed("sleep", later, "start", "22:30"))).toEqual([
      "26 22:30",
      "27 07:00",
    ]);
  });

  // R13.
  it("Đổi ngày moves both times to the second, and keeps the length", () => {
    const sleep = openTimes(
      {
        started_at: vn("2026-12-26T22:40:37.100").toISOString(),
        ended_at: vn("2026-12-27T06:15:05.500").toISOString(),
      },
      AT,
    );
    const moved = editTimes(sleep, { kind: "day", day: "2026-12-24" });
    expect(moved.start).toEqual(vn("2026-12-24T22:40:37.100"));
    expect(moved.end).toEqual(vn("2026-12-25T06:15:05.500"));
    expect(shown(moved)).toEqual(["24 22:40", "25 06:15"]);
    expect(startDay(moved)).toBe("2026-12-24");
    expect(sameTimes(sleep, moved)).toBe(false);
    // And back: nothing has changed.
    expect(
      sameTimes(sleep, editTimes(moved, { kind: "day", day: "2026-12-26" })),
    ).toBe(true);
  });

  it("Đổi ngày on a chosen length, a running timer and an empty start", () => {
    const chosen = run(open("27 10:00", "27 10:10"), minutes(20), {
      kind: "day",
      day: "2026-12-26",
    });
    expect(shown(chosen)).toEqual(["26 10:00", "26 10:20"]);
    expect(chosen.chosen).toBe(20);
    expect(
      shown(run(open("27 10:00", null), { kind: "day", day: "2026-12-26" })),
    ).toEqual(["26 10:00", ""]);
    const empty = run(
      typed("breast", open("27 10:00", "27 10:10"), "start", ""),
      { kind: "day", day: "2026-12-25" },
    );
    expect(shown(empty)).toEqual(["", "25 10:10"]);
    expect(startDay(empty)).toBe("2026-12-25");
    expect(shown(typed("breast", empty, "start", "09:55"))).toEqual([
      "25 09:55",
      "25 10:10",
    ]);
  });

  it("R14 (a): after Đổi ngày the typed start stays on that day", () => {
    const moved = run(open("27 10:12", "27 11:00"), {
      kind: "day",
      day: "2026-12-26",
    });
    const start = typed("sleep", moved, "start", "21:00");
    expect(shown(start)).toEqual(["26 21:00", "26 11:00"]);
    expect(shown(typed("sleep", start, "end", "22:00"))).toEqual([
      "26 21:00",
      "26 22:00",
    ]);
  });

  it("R16: nor does a typed end leave it, even one still far off", () => {
    const moved = run(open("26 10:12", "26 11:00"), {
      kind: "day",
      day: "2026-12-27",
    });
    expect(shown(typed("sleep", moved, "end", "21:00"))).toEqual([
      "27 10:12",
      "27 21:00",
    ]);
  });

  it("R15: an end more than a day after a typed start comes back to it", () => {
    const moved = run(open("26 22:40", "27 06:15"), {
      kind: "day",
      day: "2026-12-25",
    });
    expect(shown(moved)).toEqual(["25 22:40", "26 06:15"]);
    expect(shown(typed("sleep", moved, "start", "00:30"))).toEqual([
      "25 00:30",
      "25 06:15",
    ]);
  });

  it("R14, R15: after Đổi ngày too, the way there does not matter", () => {
    const moved = run(open("26 22:40", "27 06:15"), {
      kind: "day",
      day: "2026-12-25",
    });
    const once = typed("sleep", moved, "start", "23:00");
    expect(shown(once)).toEqual(["25 23:00", "26 06:15"]);
    // The wheel runs through the small hours and comes back.
    expect(typed("sleep", moved, "start", "00:40", "05:00", "23:00")).toEqual(
      once,
    );
  });

  // R17.
  it("says which day the end is on, unless it is the start's own", () => {
    expect(endDayNote(open("27 10:05", "27 10:20"))).toBeNull();
    expect(endDayNote(open("26 22:40", "27 06:15"))).toBe("hôm sau");
    expect(endDayNote(open("24 22:40", "26 06:15"))).toBe("26/12");
    expect(endDayNote(open("27 10:05", null))).toBeNull();
    expect(
      endDayNote(typed("sleep", open("26 22:40", "27 06:15"), "start", "")),
    ).toBeNull();
    // An end before the start is an error, not another day.
    expect(
      endDayNote(typed("breast", open("27 00:10", "27 00:20"), "end", "00:05")),
    ).toBeNull();
  });
});

// R14, R20: Ghi bù opens at this minute, for something that is over.
describe("the day of a time typed into a new log", () => {
  const AT = vn("2026-12-27T08:30:20");
  const typed = (type: LogType, ...events: ["start" | "end", string][]) =>
    events.reduce(
      (times, [kind, time]) => editTimes(times, { kind, time, type, now: AT }),
      openTimes(null, AT),
    );
  const shown = ({ startText, endText }: EditTimes) => [
    startText.slice(8),
    endText.slice(8),
  ];

  it("last night's sleep needs no day at all", () => {
    expect(shown(typed("sleep", ["start", "21:15"], ["end", "06:40"]))).toEqual(
      ["26T21:15", "27T06:40"],
    );
    expect(shown(typed("sleep", ["start", "18:00"], ["end", "19:10"]))).toEqual(
      ["26T18:00", "26T19:10"],
    );
  });

  it("the end may be typed first, also late in the day", () => {
    const evening = vn("2026-12-27T19:00:10");
    const opened = openTimes(null, evening);
    const end = editTimes(opened, {
      kind: "end",
      time: "06:40",
      type: "sleep",
      now: evening,
    });
    const both = editTimes(end, {
      kind: "start",
      time: "21:15",
      type: "sleep",
      now: evening,
    });
    expect(shown(both)).toEqual(["26T21:15", "27T06:40"]);
  });

  it("an end that is still far off was last night's, and the start follows it", () => {
    const end = typed("sleep", ["end", "21:10"]);
    expect(shown(end)).toEqual(["27T08:30", "26T21:10"]);
    expect(editLength(end, false, AT)).toEqual({ kind: "unknown" });
    expect(shown(typed("sleep", ["end", "21:10"], ["start", "20:00"]))).toEqual(
      ["26T20:00", "26T21:10"],
    );
    // A slip of a few minutes stays, for Lưu to refuse.
    expect(shown(typed("sleep", ["end", "08:40"]))).toEqual([
      "27T08:30",
      "27T08:40",
    ]);
  });

  it("a feed late last night, and one this morning", () => {
    expect(
      shown(typed("breast", ["start", "23:30"], ["end", "23:50"])),
    ).toEqual(["26T23:30", "26T23:50"]);
    expect(
      shown(typed("breast", ["start", "07:10"], ["end", "07:25"])),
    ).toEqual(["27T07:10", "27T07:25"]);
  });
});
