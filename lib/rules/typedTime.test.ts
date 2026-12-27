import { describe, expect, it } from "vitest";
import {
  dayWithDate,
  momentDay,
  nearBase,
  openMoment,
  pickDay,
  timeOf,
  typeTime,
} from "./typedTime";

const vn = (text: string) => new Date(`${text}+07:00`);
const NOW = vn("2026-12-27T10:24:00");
const near = (base: string, time: string, picked = false, now = NOW) =>
  nearBase(time, { base: vn(base), picked }, now);

describe("timeOf", () => {
  it("is what a time field shows of a day and time", () => {
    expect(timeOf("2026-12-27T10:12")).toBe("10:12");
    expect(timeOf("")).toBe("");
  });
});

// Spec 2026-12-27 R14 (a) and (c).
describe("nearBase", () => {
  it("keeps the day of the time the sheet opened with", () => {
    expect(near("2026-12-27T10:12", "09:50")).toEqual(vn("2026-12-27T09:50"));
    // An older log, both ways across most of a day.
    expect(near("2026-12-25T08:00", "22:00")).toEqual(vn("2026-12-25T22:00"));
    expect(near("2026-12-25T22:00", "08:00")).toEqual(vn("2026-12-25T08:00"));
  });

  it("goes to the neighbouring day across midnight", () => {
    expect(near("2026-12-27T00:10", "23:50")).toEqual(vn("2026-12-26T23:50"));
    expect(near("2026-12-26T23:50", "00:05")).toEqual(vn("2026-12-27T00:05"));
    expect(near("2026-12-25T00:30", "23:30")).toEqual(vn("2026-12-24T23:30"));
  });

  it("more than 18 hours away is the other side of midnight, 18 hours is not", () => {
    expect(near("2026-12-25T04:00", "22:00")).toEqual(vn("2026-12-25T22:00"));
    expect(near("2026-12-25T04:00", "22:01")).toEqual(vn("2026-12-24T22:01"));
    expect(near("2026-12-24T22:00", "04:00")).toEqual(vn("2026-12-24T04:00"));
    expect(near("2026-12-24T22:00", "03:59")).toEqual(vn("2026-12-25T03:59"));
  });

  it("does not go to a day that has not reached that time", () => {
    const late = vn("2026-12-26T23:58:00");
    expect(near("2026-12-26T23:50", "00:05", false, late)).toEqual(
      vn("2026-12-26T00:05"),
    );
  });

  it("a time still more than 3 hours away was the day before; a slip of a few minutes stays, for Lưu to refuse", () => {
    expect(near("2026-12-27T10:12", "21:00")).toEqual(vn("2026-12-26T21:00"));
    expect(near("2026-12-27T10:12", "13:25")).toEqual(vn("2026-12-26T13:25"));
    expect(near("2026-12-27T10:12", "13:24")).toEqual(vn("2026-12-27T13:24"));
    expect(near("2026-12-27T10:12", "10:40")).toEqual(vn("2026-12-27T10:40"));
  });

  it("a day chosen by hand is never changed", () => {
    expect(near("2026-12-26T23:30", "00:10", true)).toEqual(
      vn("2026-12-26T00:10"),
    );
    expect(near("2026-12-27T10:12", "21:00", true)).toEqual(
      vn("2026-12-27T21:00"),
    );
  });
});

// R20: "Giờ khác" of the quick-entry sheet.
describe("a moment set by its time", () => {
  const OPEN = openMoment(vn("2026-12-27T00:20:41"));
  const now = vn("2026-12-27T00:21:00");

  it("opens at this minute", () => {
    expect(OPEN.text).toBe("2026-12-27T00:20");
    expect(momentDay(OPEN)).toBe("2026-12-27");
  });

  it("just before midnight is yesterday, however the wheel got there", () => {
    const typed = typeTime(OPEN, "23:50", now);
    expect(typed.text).toBe("2026-12-26T23:50");
    expect(momentDay(typed)).toBe("2026-12-26");
    const wheel = ["00:50", "12:50", "23:20", "23:50"].reduce(
      (moment, time) => typeTime(moment, time, now),
      OPEN,
    );
    expect(wheel).toEqual(typed);
    // And back again.
    expect(typeTime(typed, "00:05", now).text).toBe("2026-12-27T00:05");
  });

  it("an emptied field keeps the day for the next time", () => {
    const empty = typeTime(typeTime(OPEN, "23:50", now), "", now);
    expect(empty.text).toBe("");
    expect(momentDay(empty)).toBe("2026-12-27");
    expect(typeTime(empty, "00:10", now).text).toBe("2026-12-27T00:10");
  });

  it("Đổi ngày keeps the time, and later times stay on that day", () => {
    const moved = pickDay(OPEN, "2026-12-25");
    expect(moved.text).toBe("2026-12-25T00:20");
    expect(typeTime(moved, "23:50", now).text).toBe("2026-12-25T23:50");
    const empty = pickDay(typeTime(OPEN, "", now), "2026-12-25");
    expect(empty.text).toBe("");
    expect(typeTime(empty, "08:00", now).text).toBe("2026-12-25T08:00");
  });
});

// R12.
describe("dayWithDate", () => {
  it("always carries the date", () => {
    expect(dayWithDate("2026-12-27", NOW)).toBe("Hôm nay, 27/12");
    expect(dayWithDate("2026-12-26", NOW)).toBe("Hôm qua, 26/12");
    expect(dayWithDate("2026-12-25", NOW)).toBe("Thứ Sáu, 25/12");
  });
});
