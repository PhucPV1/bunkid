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
  TODAY,
  TYPED_MEAL,
  UNREADABLE_MEAL,
} from "./testMeals";
import { todaysMeals, weaningToday } from "./weaningDays";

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
