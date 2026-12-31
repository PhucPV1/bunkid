import { describe, expect, it } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import {
  bowl,
  dayWithoutFat,
  FULL_BOWL,
  logAt,
  logOn,
  LONG_AGO,
  mealOn,
  NOW,
  PACK,
  TODAY,
  TYPED_MEAL,
  UNREADABLE_MEAL,
  weekOf,
  weekOfMeals,
} from "./testMeals";
import {
  lacksAnimal,
  todaysMeals,
  weaningToday,
  weaningWeek,
  weekChips,
} from "./weaningDays";

// Spec 2026-12-30 R72: the meals the page Ăn dặm lists.
describe("todaysMeals", () => {
  it("C1/C7: the meals that started today in Vietnam, typed by hand or with foods, newest first, and no other log", () => {
    const morning = mealOn(TODAY, bowl("chao"), "08:00");
    const typed = mealOn(TODAY, TYPED_MEAL, "09:30");
    // 00:30 in Vietnam, still yesterday in UTC.
    const night = logAt("2026-12-29T17:30:00.000Z", "solids", bowl("trung"));
    const logs = [
      morning,
      typed,
      night,
      // 23:30 of yesterday in Vietnam.
      logAt("2026-12-29T16:30:00.000Z", "solids", bowl("ngo")),
      logOn(TODAY, "bottle", { ml: 90, milk: "formula" }),
      logOn(TODAY, "reaction", { foods: [{ id: "trung" }], signs: ["rash"] }),
    ];
    expect(todaysMeals(logs, NOW)).toEqual([typed, morning, night]);
  });
});

// Spec 2026-12-30 §7.0, R90–R92 (T25, T26): what the card "Ăn dặm hôm nay"
// says. Unless a case says otherwise the baby is 212 days old and no day is a
// learning day.
describe("weaningToday", () => {
  const today = (
    logs: LogRow[],
    changed: { ageDays?: number; learningFrom?: string | null } = {},
  ) =>
    weaningToday({
      logs,
      now: NOW,
      ageDays: 212,
      learningFrom: LONG_AGO,
      ...changed,
    });
  const ALL = ["starch", "protein", "veg", "fat"];
  const yesterday = mealOn("2026-12-29", FULL_BOWL);
  const rice = mealOn(TODAY, bowl("chao"));
  const full = mealOn(TODAY, FULL_BOWL);

  it("C1/C18: a day with no meal yet has the line and nothing else to say", () => {
    const nothing = {
      meals: 0,
      line: "Chưa ghi bữa nào · nên 1–2 bữa",
      groups: [],
      chip: null,
      note: null,
    };
    expect(today([])).toEqual(nothing);
    expect(today([yesterday])).toEqual(nothing);
  });

  it("C1/C19: a day with the four groups is good and needs no advice", () => {
    expect(today([full])).toEqual({
      meals: 1,
      line: "Đã ăn 1 bữa · nên 1–2 bữa",
      groups: ALL,
      chip: { text: "Đủ 4 nhóm", tone: "good" },
      note: null,
    });
  });

  it("C1/C20: meals typed by hand and with foods are all counted, the bowls taken together, and the note names what is missing", () => {
    expect(today(dayWithoutFat(TODAY))).toEqual({
      meals: 3,
      line: "Đã ăn 3 bữa · nên 1–2 bữa",
      groups: ["starch", "protein", "veg"],
      chip: { text: "Còn thiếu", tone: "warn" },
      note: "Bữa sau nên có chất béo.",
    });
  });

  it("C1/C21: on a learning day nothing is missing, and a full day still says so", () => {
    const learning = { learningFrom: "2026-12-20" };
    expect(today([rice], learning)).toMatchObject({
      chip: { text: "Đang tập ăn", tone: "neutral" },
      note: "14 ngày đầu Kim Bun chưa chấm thiếu chất.",
    });
    expect(today([full], learning)).toMatchObject({
      chip: { text: "Đủ 4 nhóm", tone: "good" },
      note: null,
    });
  });

  it("C1/C22: the 14th day is a learning day, the 15th is not", () => {
    expect(today([rice], { learningFrom: "2026-12-17" }).chip?.text).toBe(
      "Đang tập ăn",
    );
    expect(today([rice], { learningFrom: "2026-12-16" }).chip?.text).toBe(
      "Còn thiếu",
    );
  });

  it("C1/C23: while the first day is not known there is no chip and no note, full or not", () => {
    const unknown = { learningFrom: null };
    expect(today([rice], unknown)).toMatchObject({
      groups: ["starch"],
      chip: null,
      note: null,
    });
    expect(today([full], unknown)).toMatchObject({
      groups: ALL,
      chip: null,
      note: null,
    });
  });

  it("C1/C24: a meal whose foods are not known counts as a meal and brings no group", () => {
    for (const details of [
      TYPED_MEAL,
      UNREADABLE_MEAL,
      { items: [{ id: "mon_da_bo" }], amount: "some" },
    ])
      expect(today([mealOn(TODAY, details)]), JSON.stringify(details)).toEqual({
        meals: 1,
        line: "Đã ăn 1 bữa · nên 1–2 bữa",
        groups: [],
        chip: { text: "Còn thiếu", tone: "warn" },
        note: "Bữa sau nên có tinh bột, đạm, rau quả và chất béo.",
      });
  });

  it("C1/C25: how many meals are advised follows the stage, and a stage without a number says none", () => {
    const line = (ageDays: number) => today([full], { ageDays }).line;
    expect(line(300)).toBe("Đã ăn 1 bữa · nên 3–4 bữa");
    expect(line(400)).toBe("Đã ăn 1 bữa · nên 3–5 bữa");
    expect(line(132)).toBe("Đã ăn 1 bữa");
    expect(line(730)).toBe("Đã ăn 1 bữa");
  });

  it("C1/C26: the day turns at midnight in Vietnam", () => {
    const at = (instant: string) =>
      today([logAt(instant, "solids", bowl("chao"))]).meals;
    // 00:30 of today, then 23:30 of yesterday.
    expect(at("2026-12-29T17:30:00.000Z")).toBe(1);
    expect(at("2026-12-29T16:30:00.000Z")).toBe(0);
  });
});

// Spec 2026-12-30 §7.0, D22 (T25): the seven full days before today. Unless a
// case says otherwise no day is a learning day.
describe("weaningWeek", () => {
  const week = (logs: LogRow[], learningFrom: string | null = LONG_AGO) =>
    weaningWeek({ logs, now: NOW, learningFrom });
  const MEALS = weekOfMeals(TODAY);
  const ALL = ["starch", "protein", "veg", "fat"];

  it("C1/C35: a day counts when it has a meal with foods, whose bowls are taken together; today and the day before the week are left out", () => {
    const { days, ...totals } = week(MEALS);
    expect(days).toEqual([
      { day: "2026-12-23", counted: true, groups: ALL, animal: true },
      // Two bowls, the meat in the second.
      { day: "2026-12-24", counted: true, groups: ALL, animal: true },
      // Tofu is protein, and no meat, fish or egg.
      { day: "2026-12-25", counted: true, groups: ALL, animal: false },
      // A typed meal alone, then no meal at all.
      { day: "2026-12-26", counted: false, groups: [], animal: false },
      { day: "2026-12-27", counted: false, groups: [], animal: false },
      // Yogurt is no meat, fish or egg either.
      {
        day: "2026-12-28",
        counted: true,
        groups: ["starch", "protein"],
        animal: false,
      },
      { day: "2026-12-29", counted: true, groups: ["protein"], animal: true },
    ]);
    expect(totals).toEqual({ counted: 5, full: 3, animal: 3 });
  });

  it("C1/C36: a learning day does not count: the 14th day is one, the 15th is not", () => {
    // 25/12 is the 14th day from 12/12, and the 15th from 11/12.
    expect(week(MEALS, "2026-12-12")).toMatchObject({
      counted: 2,
      full: 0,
      animal: 1,
    });
    expect(week(MEALS, "2026-12-11")).toMatchObject({
      counted: 3,
      full: 1,
      animal: 1,
    });
  });

  it("C1/C37: while the first day is not known no day counts", () => {
    const { days, ...totals } = week(MEALS, null);
    expect(totals).toEqual({ counted: 0, full: 0, animal: 0 });
    expect(days).toHaveLength(7);
    for (const day of days)
      expect(day).toMatchObject({ counted: false, groups: [], animal: false });
  });

  it("C1/C38: the family's own food brings its groups and is never meat; a food that is gone counts the day; a meal that cannot be read does not", () => {
    const result = week([
      mealOn("2026-12-27", { items: [PACK], amount: "some" }),
      mealOn("2026-12-28", { items: [{ id: "mon_da_bo" }], amount: "some" }),
      mealOn("2026-12-29", UNREADABLE_MEAL),
    ]);
    expect(result.days.slice(4)).toEqual([
      {
        day: "2026-12-27",
        counted: true,
        groups: ["starch", "protein"],
        animal: false,
      },
      { day: "2026-12-28", counted: true, groups: [], animal: false },
      { day: "2026-12-29", counted: false, groups: [], animal: false },
    ]);
    expect(result.counted).toBe(2);
  });

  it("C1/C39: the days turn at midnight in Vietnam, at both ends of the week", () => {
    const { days, counted } = week([
      // 00:30 of today, then 00:30 of the first day of the week.
      logAt("2026-12-29T17:30:00.000Z", "solids", bowl("trung")),
      logAt("2026-12-22T17:30:00.000Z", "solids", bowl("trung")),
    ]);
    expect(counted).toBe(1);
    expect(days.filter((day) => day.counted).map((day) => day.day)).toEqual([
      "2026-12-23",
    ]);
  });
});

// Spec 2026-12-30 R74, R94 (T21): the chips of the two totals of the week.
describe("weekChips", () => {
  it("C1/C40: none with fewer than three counted days; else even, or how much is missing", () => {
    const chips = (counted: number, full: number, animal: number) =>
      weekChips({ days: [], counted, full, animal });
    const even = { text: "Đều", tone: "good" };
    const lacking = { text: "Còn thiếu", tone: "warn" };
    expect(chips(2, 2, 2)).toBeNull();
    expect(chips(3, 3, 3)).toEqual({ full: even, animal: even });
    expect(chips(5, 3, 3)).toEqual({
      full: { text: "Sót 2 ngày", tone: "neutral" },
      animal: lacking,
    });
    expect(chips(3, 0, 0)).toEqual({
      full: { text: "Sót 3 ngày", tone: "neutral" },
      animal: lacking,
    });
  });
});

// Spec 2026-12-30 R95 (T28).
describe("lacksAnimal", () => {
  it("C2/C14: at least three counted days, and none of the latest three had meat, fish or egg; days that do not count are passed over", () => {
    const answers: [string, boolean][] = [
      ["xxo..ox", false],
      ["xxo..oo", true],
      ["..o.o.o", true],
      // Two counted days are not enough to say so.
      ["o....o.", false],
      ["oooooox", false],
      ["xxxxooo", true],
      [".......", false],
    ];
    for (const [pattern, lacks] of answers)
      expect(lacksAnimal(weekOf(pattern)), pattern).toBe(lacks);
  });
});
