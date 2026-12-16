import { describe, expect, it } from "vitest";
import {
  agoChips,
  answerInUse,
  lengthChips,
  ranMinutes,
  stepAnswer,
  stopCard,
  stopEnd,
  stopShown,
  type MinuteChip,
  type StopAnswer,
} from "./stopTime";

const vn = (text: string) => new Date(`${text}+07:00`);
const START = vn("2026-12-16T14:02:37");
// 47 minutes and 23 seconds later.
const NOW = vn("2026-12-16T14:50:00");
const length = (minutes: number): StopAnswer => ({ by: "length", minutes });
const ago = (minutes: number): StopAnswer => ({ by: "ago", minutes });
const on = (chips: MinuteChip[]) =>
  chips.filter((chip) => chip.on).map((chip) => chip.label);
const usable = (chips: MinuteChip[]) =>
  chips.filter((chip) => !chip.disabled).map((chip) => chip.label);

// T1.
describe("the end and the two numbers on screen", () => {
  it("R2: a length keeps the seconds of the start, an ago those of now", () => {
    expect(stopEnd(length(15), START, NOW)).toEqual(vn("2026-12-16T14:17:37"));
    expect(stopEnd(ago(5), START, NOW)).toEqual(vn("2026-12-16T14:45:00"));
    expect(stopEnd(ago(0), START, NOW)).toEqual(NOW);
  });

  it("R2: the end never passes now and never comes before the start", () => {
    expect(stopEnd(length(60), START, NOW)).toEqual(NOW);
    expect(stopEnd(ago(60), START, NOW)).toEqual(START);
  });

  it("R3: each answer gives the other number", () => {
    expect(ranMinutes(START, NOW)).toBe(47);
    expect(stopShown(length(15), START, NOW)).toEqual({ length: 15, ago: 32 });
    expect(stopShown(ago(5), START, NOW)).toEqual({ length: 42, ago: 5 });
  });

  it("R3: the length shown is the length saved", () => {
    for (const answer of [length(1), length(47), ago(0), ago(5), ago(46)]) {
      const end = stopEnd(answer, START, NOW);
      expect(ranMinutes(START, end)).toBe(stopShown(answer, START, NOW).length);
    }
  });

  it("R3: while the sheet stays open the answer stands and the other moves", () => {
    const later = new Date(NOW.getTime() + 60_000);
    expect(stopShown(length(15), START, later)).toEqual({
      length: 15,
      ago: 33,
    });
    expect(stopShown(ago(5), START, later)).toEqual({ length: 43, ago: 5 });
  });

  it("R41: a start in the future counts as 0 minutes", () => {
    const early = vn("2026-12-16T14:00:00");
    expect(ranMinutes(START, early)).toBe(0);
    expect(stopShown(ago(0), START, early)).toEqual({ length: 0, ago: 0 });
    expect(stopEnd(ago(0), START, early)).toEqual(START);
  });
});

// T2, T3.
describe("chips", () => {
  it("R5: the ago chips say dậy for sleep and xong for the rest", () => {
    const labels = (type: "breast" | "sleep" | "pump" | "tummy") =>
      agoChips(type, null, 47).map((chip) => chip.label);
    const rest = ["5p trước", "10p trước", "15p trước", "30p trước"];
    expect(labels("sleep")).toEqual(["Vừa dậy", ...rest]);
    for (const type of ["breast", "pump", "tummy"] as const)
      expect(labels(type)).toEqual(["Vừa xong", ...rest]);
  });

  it("R6: a chip is on when its number is the one on screen, in either row", () => {
    const shown = (answer: StopAnswer, now = NOW) =>
      stopShown(answer, START, now);
    expect(on(lengthChips("breast", shown(length(15)), 47))).toEqual(["15p"]);
    expect(on(agoChips("breast", shown(length(15)), 47))).toEqual([]);
    // 20 minutes run: 15 minutes long is also 5 minutes ago.
    const at20 = vn("2026-12-16T14:23:00");
    expect(on(lengthChips("breast", shown(ago(5), at20), 20))).toEqual(["15p"]);
    expect(on(agoChips("breast", shown(ago(5), at20), 20))).toEqual([
      "5p trước",
    ]);
    expect(on(lengthChips("breast", null, 47))).toEqual([]);
    expect(on(agoChips("breast", null, 47))).toEqual([]);
  });

  it("R7, R40: only what fits in the minutes run can be pressed", () => {
    const at = (ran: number) => [
      usable(lengthChips("breast", null, ran)),
      usable(agoChips("breast", null, ran)),
    ];
    expect(at(0)).toEqual([[], ["Vừa xong"]]);
    expect(at(1)).toEqual([[], ["Vừa xong"]]);
    expect(at(5)).toEqual([["5p"], ["Vừa xong"]]);
    expect(at(20)).toEqual([
      ["5p", "10p", "15p", "20p"],
      ["Vừa xong", "5p trước", "10p trước", "15p trước"],
    ]);
    expect(at(47)[0]).toHaveLength(5);
    expect(at(47)[1]).toHaveLength(5);
    expect(usable(lengthChips("sleep", null, 130))).toEqual([
      "20p",
      "30p",
      "45p",
      "1 giờ",
      "1g30",
      "2 giờ",
    ]);
  });
});

// T4.
describe("stepAnswer", () => {
  it("R8: steps from the length on screen and answers with a length", () => {
    expect(stepAnswer({ length: 15, ago: 32 }, 1, 47)).toEqual(length(16));
    expect(stepAnswer({ length: 42, ago: 5 }, -1, 47)).toEqual(length(41));
  });

  it("R8: starts from the minutes run when nothing is chosen", () => {
    expect(stepAnswer(null, -1, 47)).toEqual(length(46));
    expect(stepAnswer(null, 1, 47)).toBeNull();
  });

  it("R8: stops at 1 minute and at the minutes run", () => {
    expect(stepAnswer({ length: 1, ago: 46 }, -1, 47)).toBeNull();
    expect(stepAnswer({ length: 47, ago: 0 }, 1, 47)).toBeNull();
    expect(stepAnswer({ length: 0, ago: 0 }, -1, 0)).toBeNull();
    expect(stepAnswer(null, -1, 1)).toBeNull();
    expect(stepAnswer(null, -1, 0)).toBeNull();
  });
});

// T5.
describe("answerInUse", () => {
  const untouched = { chosen: null, type: "breast" as const, ran: 47 };
  it("R9: a breast feed starts at the usual length when that fits", () => {
    expect(answerInUse({ ...untouched, usual: 15 })).toEqual(length(15));
    expect(answerInUse({ ...untouched, usual: 15, ran: 15 })).toEqual(
      length(15),
    );
    expect(answerInUse({ ...untouched, usual: 15, ran: 8 })).toBeNull();
    expect(answerInUse({ ...untouched, usual: null })).toBeNull();
  });

  it("R9: no other type has one", () => {
    for (const type of ["sleep", "pump", "tummy"] as const)
      expect(answerInUse({ ...untouched, type, usual: 15 })).toBeNull();
  });

  it("R42: a new usual length moves an untouched answer, never a touched one", () => {
    expect(answerInUse({ ...untouched, usual: 20 })).toEqual(length(20));
    for (const usual of [15, 20, null])
      expect(answerInUse({ ...untouched, chosen: ago(5), usual })).toEqual(
        ago(5),
      );
  });
});

// T6.
describe("stopCard", () => {
  const card = (
    type: "breast" | "sleep" | "pump" | "tummy",
    answer: StopAnswer | null,
    startedAt = START,
    now = NOW,
  ) => stopCard({ type, answer, startedAt, now });

  it("R15: the length, the two times and how long ago", () => {
    expect(card("breast", length(15))).toEqual({
      title: "Bú 15 phút",
      lines: ["14:02 đến 14:17", "xong 32 phút trước"],
    });
    expect(card("pump", ago(0))).toEqual({
      title: "Hút sữa 47 phút",
      lines: ["14:02 đến 14:50", "Vừa xong"],
    });
    expect(card("tummy", ago(5)).title).toBe("Nằm sấp 42 phút");
    expect(card("sleep", ago(0)).lines[1]).toBe("Vừa dậy");
  });

  it("R15: names the day when a time is not today's", () => {
    const now = vn("2026-12-16T06:30:00");
    expect(card("sleep", ago(20), vn("2026-12-15T22:40:00"), now)).toEqual({
      title: "Ngủ 7 giờ 30 phút",
      lines: ["22:40 hôm qua đến 06:10", "dậy 20 phút trước"],
    });
    expect(
      card("sleep", length(60), vn("2026-12-14T22:40:00"), now).lines[0],
    ).toBe("22:40 14/12 đến 23:40 14/12");
  });

  it("R16, R40: nothing chosen yet", () => {
    expect(card("breast", null)).toEqual({
      title: "Chọn số phút",
      lines: ["Đã chạy 47 phút"],
    });
    expect(card("breast", null, NOW).lines).toEqual(["Đã chạy dưới 1 phút"]);
  });

  it("R40, R41: under a minute, and a start in the future", () => {
    expect(card("breast", ago(0), NOW).title).toBe("Bú dưới 1 phút");
    const future = vn("2026-12-16T14:51:00");
    expect(card("breast", ago(0), future)).toEqual({
      title: "Bú dưới 1 phút",
      lines: ["14:51 đến 14:51", "Vừa xong"],
    });
  });
});
