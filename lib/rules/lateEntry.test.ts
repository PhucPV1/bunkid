import { describe, expect, it } from "vitest";
import {
  AGO_CHIPS,
  AGO_MAX,
  agoChipLabel,
  agoStepText,
  breastDuration,
  DURATION_CHIPS,
  DURATION_LIMIT,
  initialLateState,
  LATE_MODES,
  LATE_TYPES,
  lateAgo,
  lateBlocked,
  lateCta,
  lateDuration,
  lateOverlap,
  lateReady,
  lateReducer,
  lateSave,
  lateSummary,
  lateTimes,
  OTHER_LABEL,
  overlapText,
  timedRow,
  usualBreastMinutes,
  type LateDuration,
  type LateEvent,
  type LateState,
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

const run = (state: LateState, ...events: LateEvent[]) =>
  events.reduce(lateReducer, state);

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

describe("initialLateState and lateReducer (R53)", () => {
  it("opens on a finished breast feed with the suggested side", () => {
    for (const side of ["left", "right", null] as const)
      expect(initialLateState(side)).toEqual({
        type: "breast",
        mode: "done",
        side,
        breast: { minutes: null, custom: false },
        sleep: { minutes: null, custom: false },
        ago: { minutes: 0, custom: false },
        startAgo: { minutes: 0, custom: false },
        touched: false,
      });
  });

  it("sets type, mode and side without touching the answers", () => {
    const start = run(
      initialLateState(null),
      { kind: "durationChip", minutes: 20 },
      { kind: "agoChip", minutes: 10 },
    );
    const next = run(
      start,
      { kind: "type", type: "sleep" },
      { kind: "mode", mode: "going" },
      { kind: "side", side: "right" },
    );
    expect(next).toMatchObject({ type: "sleep", mode: "going", side: "right" });
    for (const key of ["breast", "sleep", "ago", "startAgo"] as const)
      expect(next[key]).toBe(start[key]);
  });

  it("keeps one duration per type", () => {
    const state = run(
      initialLateState("left"),
      { kind: "durationChip", minutes: 10 },
      { kind: "type", type: "sleep" },
      { kind: "durationChip", minutes: 90 },
      { kind: "type", type: "breast" },
    );
    expect(state.breast).toEqual({ minutes: 10, custom: false });
    expect(state.sleep).toEqual({ minutes: 90, custom: false });
  });

  it("opens Khác on the current duration, or on 15 and 60", () => {
    const breast = initialLateState("left");
    expect(
      lateReducer(breast, { kind: "durationOther", current: null }).breast,
    ).toEqual({ minutes: 15, custom: true });
    expect(
      lateReducer(breast, { kind: "durationOther", current: 12 }).breast,
    ).toEqual({ minutes: 12, custom: true });
    const sleep = lateReducer(breast, { kind: "type", type: "sleep" });
    expect(
      lateReducer(sleep, { kind: "durationOther", current: null }).sleep,
    ).toEqual({ minutes: 60, custom: true });
    // A chip turns Khác off again.
    expect(
      run(
        breast,
        { kind: "durationOther", current: 12 },
        { kind: "durationChip", minutes: 20 },
      ).breast,
    ).toEqual({ minutes: 20, custom: false });
  });

  it("steps the duration inside its limits", () => {
    const step = (state: LateState, dir: -1 | 1, current: number | null) =>
      lateReducer(state, { kind: "durationStep", dir, current });
    const breast = initialLateState("left");
    // Not in the state yet: starts from what the view shows.
    expect(step(breast, 1, 25).breast).toEqual({ minutes: 26, custom: true });
    // Once in the state, a stale `current` is ignored.
    expect(step(step(breast, 1, 25), 1, 25).breast.minutes).toBe(27);
    const top = run(breast, { kind: "durationOther", current: 60 });
    expect(step(top, 1, 60)).toBe(top);
    const bottom = run(breast, { kind: "durationOther", current: 1 });
    expect(step(bottom, -1, 1)).toBe(bottom);
    expect(step(breast, 1, null)).toBe(breast);

    const sleep = run(breast, { kind: "type", type: "sleep" });
    const twenty = run(sleep, { kind: "durationChip", minutes: 20 });
    expect(step(twenty, -1, 20).sleep).toEqual({ minutes: 15, custom: true });
    expect(step(twenty, 1, 20).sleep.minutes).toBe(35);
    const long = run(sleep, { kind: "durationOther", current: 840 });
    expect(step(long, 1, 840)).toBe(long);
    const short = run(sleep, { kind: "durationOther", current: 15 });
    expect(step(short, -1, 15)).toBe(short);
  });

  it("keeps one how-long-ago answer per mode", () => {
    const done = run(
      initialLateState("left"),
      { kind: "agoChip", minutes: 10 },
      { kind: "agoOther" },
      { kind: "agoStep", dir: -1 },
    );
    expect(done.ago).toEqual({ minutes: 9, custom: true });
    expect(done.startAgo).toEqual({ minutes: 0, custom: false });
    expect(lateAgo(done)).toBe(done.ago);

    const going = run(
      done,
      { kind: "mode", mode: "going" },
      { kind: "agoChip", minutes: 15 },
    );
    expect(going.startAgo).toEqual({ minutes: 15, custom: false });
    expect(going.ago).toBe(done.ago);
    expect(lateAgo(going)).toBe(going.startAgo);
  });

  it("stops the how-long-ago steps at 0 and 240", () => {
    const zero = run(initialLateState("left"), { kind: "agoOther" });
    expect(zero.ago).toEqual({ minutes: 0, custom: true });
    expect(lateReducer(zero, { kind: "agoStep", dir: -1 })).toBe(zero);
    let far = zero;
    for (let i = 0; i < 240; i += 1)
      far = lateReducer(far, { kind: "agoStep", dir: 1 });
    expect(far.ago.minutes).toBe(240);
    expect(lateReducer(far, { kind: "agoStep", dir: 1 })).toBe(far);
  });

  it("is touched only by an event that changed something", () => {
    const start = initialLateState("left");
    expect(start.touched).toBe(false);
    for (const event of [
      { kind: "type", type: "breast" },
      { kind: "mode", mode: "done" },
      { kind: "side", side: "left" },
      { kind: "agoChip", minutes: 0 },
    ] as LateEvent[])
      expect(lateReducer(start, event)).toBe(start);
    for (const event of [
      { kind: "type", type: "sleep" },
      { kind: "mode", mode: "going" },
      { kind: "side", side: "right" },
      { kind: "durationChip", minutes: 5 },
      { kind: "durationOther", current: null },
      { kind: "agoChip", minutes: 5 },
      { kind: "agoOther" },
    ] as LateEvent[])
      expect(lateReducer(start, event).touched).toBe(true);
  });
});

describe("breastDuration and lateDuration (R18)", () => {
  const start = initialLateState("left");

  it("follows the usual length until the user picks one", () => {
    expect(breastDuration(start, null)).toEqual({
      minutes: null,
      custom: false,
    });
    expect(breastDuration(start, 15)).toEqual({ minutes: 15, custom: false });
    expect(breastDuration(start, 25)).toEqual({ minutes: 25, custom: true });
    expect(breastDuration(start, 60)).toEqual({ minutes: 60, custom: true });
  });

  it("keeps the user's pick whatever the usual length", () => {
    const picked = run(start, { kind: "durationChip", minutes: 20 });
    expect(breastDuration(picked, 10)).toBe(picked.breast);
  });

  it("gives sleep its own duration and never the usual length", () => {
    const sleep = run(start, { kind: "type", type: "sleep" });
    expect(lateDuration(sleep, 15)).toBe(sleep.sleep);
    expect(lateDuration(start, 15)).toEqual({ minutes: 15, custom: false });
  });
});

describe("lateBlocked and lateReady (R9, R10)", () => {
  const leftFeed = {
    id: "l1",
    type: "breast" as const,
    details: { side: "left" },
  };

  it("is blocked by a running timer of the same type, either side", () => {
    expect(lateBlocked([leftFeed], "breast")).toBe(true);
    expect(lateBlocked([leftFeed], "sleep")).toBe(false);
    expect(lateBlocked([], "breast")).toBe(false);
  });

  it("needs a side and a duration for a finished feed", () => {
    const none: LateDuration = { minutes: null, custom: false };
    const some = { minutes: 15, custom: false };
    const noSide = initialLateState(null);
    const withSide = initialLateState("right");
    expect(lateReady({ state: noSide, duration: some, blocked: false })).toBe(
      false,
    );
    expect(lateReady({ state: withSide, duration: none, blocked: false })).toBe(
      false,
    );
    expect(lateReady({ state: withSide, duration: some, blocked: false })).toBe(
      true,
    );
    // A running timer does not stop a finished entry.
    expect(lateReady({ state: withSide, duration: some, blocked: true })).toBe(
      true,
    );
  });

  it("needs only a duration for a finished sleep", () => {
    const sleep = run(initialLateState(null), { kind: "type", type: "sleep" });
    expect(
      lateReady({ state: sleep, duration: sleep.sleep, blocked: false }),
    ).toBe(false);
    expect(
      lateReady({
        state: sleep,
        duration: { minutes: 45, custom: false },
        blocked: false,
      }),
    ).toBe(true);
  });

  it("needs a side and no running timer while still going", () => {
    const none: LateDuration = { minutes: null, custom: false };
    const going = run(initialLateState("left"), {
      kind: "mode",
      mode: "going",
    });
    expect(lateReady({ state: going, duration: none, blocked: false })).toBe(
      true,
    );
    expect(lateReady({ state: going, duration: none, blocked: true })).toBe(
      false,
    );
    const noSide = run(initialLateState(null), { kind: "mode", mode: "going" });
    expect(lateReady({ state: noSide, duration: none, blocked: false })).toBe(
      false,
    );
    const sleep = run(noSide, { kind: "type", type: "sleep" });
    expect(lateReady({ state: sleep, duration: none, blocked: false })).toBe(
      true,
    );
  });
});

describe("lateSummary and lateCta (R11, R26)", () => {
  const none: LateDuration = { minutes: null, custom: false };
  const min = (minutes: number) => ({ minutes, custom: false });
  const summary = (
    state: LateState,
    duration = none,
    blocked = false,
    now = NOW,
  ) => lateSummary({ state, duration, blocked, now });
  const right = initialLateState("right");
  const sleep = run(right, { kind: "type", type: "sleep" });

  it("says a running timer blocks 'still going', before anything else", () => {
    const going = run(initialLateState(null), { kind: "mode", mode: "going" });
    expect(summary(going, none, true)).toEqual({
      // Spec 2026-12-24 (lần 2) R45.
      title: "Đang có đồng hồ bú chạy",
      sub: "Bấm Dừng ở Hôm nay khi bé bú xong",
    });
    expect(
      summary(run(going, { kind: "type", type: "sleep" }), none, true),
    ).toEqual({
      title: "Đang có đồng hồ ngủ chạy",
      sub: "Bấm Dừng ở Hôm nay khi bé dậy",
    });
    // Not while a finished entry is being made.
    expect(summary(right, min(15), true).title).toBe("Bú phải · 15 phút");
  });

  it("asks for the side, then for the duration", () => {
    const noSide = initialLateState(null);
    expect(summary(noSide)).toEqual({
      title: "Chọn bên bú",
      sub: "Bấm Trái hoặc Phải ở trên",
    });
    expect(summary(run(noSide, { kind: "mode", mode: "going" })).title).toBe(
      "Chọn bên bú",
    );
    expect(summary(right)).toEqual({
      title: "Chọn thời lượng bú",
      sub: "Bấm một chip ở trên, hoặc Khác",
    });
    expect(summary(sleep)).toEqual({
      title: "Chọn thời lượng ngủ",
      sub: "Bấm một chip ở trên, hoặc Khác",
    });
  });

  it("sums up a finished entry", () => {
    expect(summary(right, min(15))).toEqual({
      title: "Bú phải · 15 phút",
      sub: "Từ 14:17 đến 14:32 hôm nay",
    });
    expect(summary(initialLateState("left"), min(5)).title).toBe(
      "Bú trái · 5 phút",
    );
    const earlier = run(sleep, { kind: "agoChip", minutes: 30 });
    expect(summary(earlier, min(90))).toEqual({
      title: "Ngủ · 1 giờ 30 phút",
      sub: "Từ 12:32 đến 14:02 hôm nay",
    });
  });

  it("names the day when the interval starts or ends yesterday", () => {
    // 00:20 in Vietnam.
    const night = new Date("2026-12-12T17:20:10Z");
    expect(summary(sleep, min(120), false, night).sub).toBe(
      "Từ 22:20 hôm qua đến 00:20 hôm nay",
    );
    const earlier = run(sleep, { kind: "agoChip", minutes: 30 });
    expect(summary(earlier, min(120), false, night).sub).toBe(
      "Từ 21:50 đến 23:50 hôm qua",
    );
  });

  it("sums up a timer about to start", () => {
    const going = run(
      right,
      { kind: "mode", mode: "going" },
      { kind: "agoChip", minutes: 10 },
    );
    expect(summary(going)).toEqual({
      title: "Đang bú phải · từ 14:22",
      sub: "Đồng hồ chạy tiếp, bú xong thì bấm Dừng",
    });
    expect(summary(run(going, { kind: "side", side: "left" })).title).toBe(
      "Đang bú trái · từ 14:22",
    );
    expect(summary(run(going, { kind: "type", type: "sleep" }))).toEqual({
      title: "Đang ngủ · từ 14:22",
      sub: "Đồng hồ chạy tiếp, bé dậy thì bấm Dừng",
    });
    expect(lateCta(going, NOW)).toBe("Bấm giờ từ 14:22");
    expect(lateCta(right, NOW)).toBe("Lưu");
  });
});

describe("lateSave (R38, R40, R49)", () => {
  const plus = (times: number): LateEvent[] =>
    Array.from({ length: times }, () => ({ kind: "agoStep", dir: 1 }));
  const min = (minutes: number): LateDuration => ({ minutes, custom: false });
  const none: LateDuration = { minutes: null, custom: false };
  const right = initialLateState("right");
  const iso = (
    saved: ReturnType<typeof lateSave>,
  ): [string | undefined, string | null | undefined] => [
    saved?.startedAt.toISOString(),
    saved?.endedAt === null ? null : saved?.endedAt.toISOString(),
  ];

  it("gives a finished feed its side and its times", () => {
    const state = run(right, { kind: "agoOther" }, ...plus(7));
    const saved = lateSave({
      state,
      duration: min(15),
      blocked: false,
      now: NOW,
    });
    expect(saved?.type).toBe("breast");
    expect(saved?.details).toEqual({ side: "right" });
    expect(iso(saved)).toEqual([vn("14:10:00"), vn("14:25:00")]);
  });

  it("counts back from the moment it is called", () => {
    const later = new Date(NOW.getTime() + 3 * 60_000);
    const saved = lateSave({
      state: right,
      duration: min(15),
      blocked: false,
      now: later,
    });
    expect(iso(saved)).toEqual([vn("14:20:00"), vn("14:35:00")]);
  });

  it("gives a finished sleep no details", () => {
    const state = run(
      right,
      { kind: "type", type: "sleep" },
      { kind: "agoChip", minutes: 30 },
    );
    const saved = lateSave({
      state,
      duration: min(90),
      blocked: false,
      now: NOW,
    });
    expect(saved?.type).toBe("sleep");
    expect(saved?.details).toEqual({});
    expect(iso(saved)).toEqual([vn("12:32:00"), vn("14:02:00")]);
  });

  it("gives a timer that keeps running a start and no end", () => {
    const going = run(
      right,
      { kind: "agoChip", minutes: 30 },
      { kind: "mode", mode: "going" },
      { kind: "agoChip", minutes: 10 },
    );
    // The answer of "Xong lúc nào?" (30) plays no part.
    const saved = lateSave({
      state: going,
      duration: none,
      blocked: false,
      now: NOW,
    });
    expect(saved?.details).toEqual({ side: "right" });
    expect(iso(saved)).toEqual([vn("14:22:00"), null]);
    const sleep = run(going, { kind: "type", type: "sleep" });
    expect(
      lateSave({ state: sleep, duration: none, blocked: false, now: NOW })
        ?.details,
    ).toEqual({});
  });

  it("saves nothing while the sheet is not ready", () => {
    const going = run(right, { kind: "mode", mode: "going" });
    expect(
      lateSave({ state: right, duration: none, blocked: false, now: NOW }),
    ).toBeNull();
    expect(
      lateSave({
        state: initialLateState(null),
        duration: min(15),
        blocked: false,
        now: NOW,
      }),
    ).toBeNull();
    expect(
      lateSave({ state: going, duration: none, blocked: true, now: NOW }),
    ).toBeNull();
  });
});

describe("timedRow (R37)", () => {
  it("builds the row of a finished log and of a running one", () => {
    const startedAt = new Date(vn("14:10:00"));
    const endedAt = new Date(vn("14:25:00"));
    expect(
      timedRow({
        type: "breast",
        details: { side: "right" },
        startedAt,
        endedAt,
      }),
    ).toEqual({
      type: "breast",
      started_at: "2026-12-13T07:10:00.000Z",
      ended_at: "2026-12-13T07:25:00.000Z",
      details: { side: "right" },
    });
    expect(
      timedRow({ type: "sleep", details: {}, startedAt, endedAt: null }),
    ).toEqual({
      type: "sleep",
      started_at: "2026-12-13T07:10:00.000Z",
      ended_at: null,
      details: {},
    });
  });
});
