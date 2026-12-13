import { describe, expect, it } from "vitest";
import {
  AGO_CHIPS,
  AGO_MAX,
  agoChipLabel,
  agoStepText,
  DURATION_CHIPS,
  DURATION_LIMIT,
  LATE_MODES,
  LATE_TYPES,
  lateOverlap,
  lateTimes,
  OTHER_LABEL,
  overlapText,
  usualBreastMinutes,
} from "./lateEntry";

// 14:32:40 in Vietnam.
const NOW = new Date("2026-12-13T07:32:40.500Z");
const vn = (hhmmss: string, day = "2026-12-13") =>
  new Date(`${day}T${hhmmss}+07:00`).toISOString();

function feed(minutes: number, hoursAgo = 5, side = "left") {
  const start = NOW.getTime() - hoursAgo * 3_600_000;
  return {
    type: "breast",
    started_at: new Date(start).toISOString(),
    ended_at: new Date(start + minutes * 60_000 + 20_000).toISOString(),
    details: { side },
  };
}

describe("chips and labels (R1–R4)", () => {
  it("lists the two types and their two modes", () => {
    expect(LATE_TYPES.map((t) => t.label)).toEqual(["Bú mẹ", "Ngủ"]);
    expect(LATE_MODES.breast.map((m) => m.label)).toEqual([
      "Bú xong rồi",
      "Vẫn đang bú",
    ]);
    expect(LATE_MODES.sleep.map((m) => m.label)).toEqual([
      "Bé dậy rồi",
      "Vẫn đang ngủ",
    ]);
  });

  it("has the duration chips of each type", () => {
    expect(DURATION_CHIPS.breast).toEqual([
      { minutes: 5, label: "5p" },
      { minutes: 10, label: "10p" },
      { minutes: 15, label: "15p" },
      { minutes: 20, label: "20p" },
      { minutes: 30, label: "30p" },
    ]);
    expect(DURATION_CHIPS.sleep.map((c) => [c.minutes, c.label])).toEqual([
      [20, "20p"],
      [30, "30p"],
      [45, "45p"],
      [60, "1 giờ"],
      [90, "1g30"],
      [120, "2 giờ"],
      [180, "3 giờ"],
    ]);
    expect(OTHER_LABEL).toBe("Khác");
  });

  it("labels the how-long-ago chips by type and mode", () => {
    expect(AGO_CHIPS).toEqual([0, 5, 10, 15, 30]);
    expect(agoChipLabel(0, "breast", "done")).toBe("Vừa xong");
    expect(agoChipLabel(0, "sleep", "done")).toBe("Vừa dậy");
    expect(agoChipLabel(0, "breast", "going")).toBe("Vừa mới");
    expect(agoChipLabel(0, "sleep", "going")).toBe("Vừa mới");
    expect(
      AGO_CHIPS.slice(1).map((m) => agoChipLabel(m, "sleep", "done")),
    ).toEqual(["5p trước", "10p trước", "15p trước", "30p trước"]);
  });

  it("words the step row", () => {
    expect(agoStepText(0, "breast", "done")).toBe("Vừa xong");
    expect(agoStepText(0, "sleep", "going")).toBe("Vừa mới");
    expect(agoStepText(7, "breast", "done")).toBe("7 phút trước");
    expect(agoStepText(65, "sleep", "done")).toBe("1 giờ 05 phút trước");
  });

  it("has the limits of Khác", () => {
    expect(AGO_MAX).toBe(240);
    expect(DURATION_LIMIT).toEqual({
      breast: { min: 1, max: 60, step: 1 },
      sleep: { min: 15, max: 840, step: 15 },
    });
  });
});

describe("usualBreastMinutes (R5)", () => {
  const usual = (...minutes: number[]) =>
    usualBreastMinutes(
      minutes.map((m) => feed(m)),
      NOW,
    );

  it("rounds the lower median to a multiple of 5, from 5 to 60", () => {
    expect(usual(8, 12, 14, 22)).toBe(10);
    expect(usual(12, 13, 40)).toBe(15);
    expect(usual(24, 26, 27)).toBe(25);
    expect(usual(1, 2, 2)).toBe(5);
    expect(usual(58, 59, 60)).toBe(60);
  });

  it("needs three usable feeds", () => {
    expect(usual(15, 15)).toBeNull();
    expect(usual()).toBeNull();
    // 0 and 61 minutes do not count.
    expect(usual(0, 61, 15, 15)).toBeNull();
    expect(usual(0, 61, 15, 15, 20)).toBe(15);
  });

  it("skips running feeds, old feeds, future feeds and other types", () => {
    const three = [feed(10), feed(10), feed(10)];
    expect(usualBreastMinutes(three, NOW)).toBe(10);
    const running = { ...feed(30), ended_at: null };
    const old = feed(30, 7 * 24 + 1);
    const future = feed(30, -1);
    const sleep = { ...feed(30), type: "sleep", details: {} };
    expect(
      usualBreastMinutes(
        [feed(10), feed(10), running, old, future, sleep],
        NOW,
      ),
    ).toBeNull();
    // Just inside the seven days.
    expect(
      usualBreastMinutes([feed(10), feed(10), feed(30, 7 * 24 - 1)], NOW),
    ).toBe(10);
  });
});

describe("lateTimes (R6)", () => {
  it("counts back from the whole minute", () => {
    const { start, end } = lateTimes({
      mode: "done",
      durationMin: 15,
      agoMin: 7,
      now: NOW,
    });
    expect(start.toISOString()).toBe(vn("14:10:00"));
    expect(end?.toISOString()).toBe(vn("14:25:00"));
  });

  it("ends on the current minute for 'just now'", () => {
    const { start, end } = lateTimes({
      mode: "done",
      durationMin: 45,
      agoMin: 0,
      now: NOW,
    });
    expect(end?.toISOString()).toBe(vn("14:32:00"));
    expect(start.toISOString()).toBe(vn("13:47:00"));
  });

  it("gives a start and no end while still going", () => {
    for (const [agoMin, at] of [
      [0, "14:32:00"],
      [10, "14:22:00"],
    ] as const) {
      const times = lateTimes({
        mode: "going",
        durationMin: 0,
        agoMin,
        now: NOW,
      });
      expect(times.start.toISOString()).toBe(vn(at));
      expect(times.end).toBeNull();
    }
  });
});

describe("lateOverlap and its text (R7, R8)", () => {
  const log = (
    type: string,
    from: string,
    to: string | null,
    side = "left",
  ) => ({
    type,
    started_at: vn(from),
    ended_at: to === null ? null : vn(to),
    details: type === "breast" ? { side } : {},
  });
  const hit = (
    logs: ReturnType<typeof log>[],
    type: "breast" | "sleep",
    from: string,
    to: string | null,
    now = NOW,
  ) =>
    lateOverlap({
      logs,
      type,
      start: new Date(vn(from)),
      end: to === null ? null : new Date(vn(to)),
      now,
    });

  const old = log("breast", "14:10:20", "14:20:30");

  it("finds a partial overlap and a log inside the interval", () => {
    expect(hit([old], "breast", "14:15:00", "14:30:00")).toBe(old);
    expect(hit([old], "breast", "14:00:00", "14:30:00")).toBe(old);
    expect(hit([old], "breast", "14:12:00", "14:15:00")).toBe(old);
  });

  it("does not count touching edges, after flooring to the minute", () => {
    // The spec's example: a new feed 14:20–14:30 right after 14:10:20–14:20:30.
    expect(hit([old], "breast", "14:20:00", "14:30:00")).toBeNull();
    expect(hit([old], "breast", "14:00:00", "14:10:00")).toBeNull();
    const later = log("breast", "14:10:20", "14:21:05");
    expect(hit([later], "breast", "14:20:00", "14:30:00")).toBe(later);
  });

  it("only looks at the same type, whichever the breast side", () => {
    expect(hit([old], "sleep", "14:15:00", "14:30:00")).toBeNull();
    const right = log("breast", "14:10:00", "14:20:00", "right");
    expect(hit([right], "breast", "14:15:00", "14:30:00")).toBe(right);
  });

  it("counts a running timer up to now", () => {
    const running = log("sleep", "13:50:10", null);
    expect(hit([running], "sleep", "14:00:00", "14:20:00")).toBe(running);
    expect(hit([running], "sleep", "13:00:00", "13:50:00")).toBeNull();
  });

  it("returns the latest of several", () => {
    const a = log("breast", "13:00:00", "13:10:00");
    const b = log("breast", "13:30:00", "13:40:00");
    expect(hit([a, b], "breast", "13:05:00", "13:35:00")).toBe(b);
    expect(hit([b, a], "breast", "13:05:00", "13:35:00")).toBe(b);
  });

  it("uses the current minute as the end of a still-going interval", () => {
    const recent = log("breast", "14:25:00", "14:31:10");
    expect(hit([recent], "breast", "14:22:00", null)).toBe(recent);
    // Stopped a moment ago, "just now": 14:32–14:32 overlaps nothing.
    const stopped = log("breast", "14:20:00", "14:32:10");
    expect(hit([stopped], "breast", "14:32:00", null)).toBeNull();
    // A log inside the current minute: it starts at the end of the interval
    // (14:32:00), so it would only count if the end were `now` (14:32:40).
    const blip = log("breast", "14:32:20", "14:32:30");
    expect(hit([blip], "breast", "14:25:00", null)).toBeNull();
  });

  it("words the warning", () => {
    expect(overlapText(old)).toBe("Trùng với cữ bú 14:10–14:20");
    expect(overlapText(log("sleep", "13:05:00", "13:50:00"))).toBe(
      "Trùng với giấc ngủ 13:05–13:50",
    );
    expect(overlapText(log("breast", "14:02:00", null))).toBe(
      "Trùng với cữ bú đang bấm giờ từ 14:02",
    );
    expect(overlapText(log("sleep", "13:05:00", null))).toBe(
      "Trùng với giấc ngủ đang bấm giờ từ 13:05",
    );
  });
});
