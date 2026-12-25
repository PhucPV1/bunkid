import { describe, expect, it } from "vitest";
import {
  TRIAGE,
  type TriageQuestion,
  type TriageSymptom,
} from "@/lib/content/triage";
import { temperatureFindings } from "./triage";
import {
  coldReading,
  FEVER_UNMEASURED,
  feverLocked,
  feverUnmeasured,
  mainLabel,
  type Reading,
  skipLabel,
  skipLocked,
  stepAnswered,
  stepCount,
  stepTiles,
  totalCount,
  TRIAGE_START,
  type TriageAction,
  triageMove,
  type TriageState,
  triageSteps,
  unaskedLine,
  unaskedSteps,
} from "./triageSteps";

const chip = (
  code: string,
  group: string,
  extra: Partial<TriageSymptom> = {},
): TriageSymptom => ({
  code,
  group,
  short: code,
  text: code,
  suggests: ["x"],
  ...extra,
});

const question = (
  code: string,
  group: string,
  extra: Partial<TriageQuestion> = {},
): TriageQuestion => ({
  code,
  group,
  level: "red",
  text: code,
  short: code,
  source: "https://example.org",
  reviewedAt: "2026-11-17",
  ...extra,
});

// Three groups: fever (the chip "fever" and one question), breathing (two
// chips, two questions), and behaviour, which has a short name.
const GROUPS = [
  { code: "fever", name: "Sốt" },
  { code: "breathing", name: "Hô hấp" },
  { code: "behaviour", name: "Hành vi, ăn bú", short: "Hành vi" },
];
const SYMPTOMS = [
  chip("fever", "fever"),
  chip("cough", "breathing"),
  chip("wheeze", "breathing"),
  chip("teething", "behaviour", { minAgeDays: 90 }),
];
const QUESTIONS = [
  question("fever_rash", "fever"),
  question("fast", "breathing"),
  question("blue", "breathing"),
  question("weak", "behaviour", { maxAgeDays: 59 }),
];
const stepsAt = (ageDays: number) =>
  triageSteps({
    groups: GROUPS,
    symptoms: SYMPTOMS,
    questions: QUESTIONS,
    ageDays,
  });
const STEPS = stepsAt(100);
const [FEVER, BREATHING, BEHAVIOUR] = STEPS;

const state = (over: Partial<TriageState> = {}): TriageState => ({
  ...TRIAGE_START,
  ...over,
});
const set = (...codes: string[]) => new Set(codes);
// A run of presses, with the temperature field reading `celsius` throughout.
const run = (
  from: TriageState,
  actions: TriageAction[],
  celsius: Reading = null,
  steps = STEPS,
) =>
  actions.reduce(
    (now, action) => triageMove(now, action, { steps, celsius }),
    from,
  );

// Spec 2026-12-24 (lần 2), T14.
describe("triageSteps (R47, R83)", () => {
  it("one step per group, in the order of the content, with what the age shows", () => {
    expect(STEPS.map((step) => step.code)).toEqual([
      "fever",
      "breathing",
      "behaviour",
    ]);
    expect(BREATHING.chips.map((item) => item.code)).toEqual([
      "cough",
      "wheeze",
    ]);
    expect(BREATHING.questions.map((item) => item.code)).toEqual([
      "fast",
      "blue",
    ]);
    // At 100 days the behaviour group has its chip and not its question.
    expect(BEHAVIOUR.chips.map((item) => item.code)).toEqual(["teething"]);
    expect(BEHAVIOUR.questions).toEqual([]);
  });

  it("the short name of a group is its label; without one, its name", () => {
    expect(STEPS.map((step) => [step.name, step.label])).toEqual([
      ["Sốt", "Sốt"],
      ["Hô hấp", "Hô hấp"],
      ["Hành vi, ăn bú", "Hành vi"],
    ]);
  });

  it("a group with no chip and no question at this age is no step", () => {
    // Between day 60 and day 89 the behaviour group shows nothing.
    expect(stepsAt(59).map((step) => step.code)).toEqual([
      "fever",
      "breathing",
      "behaviour",
    ]);
    expect(stepsAt(60).map((step) => step.code)).toEqual([
      "fever",
      "breathing",
    ]);
    expect(stepsAt(89)).toHaveLength(2);
    expect(stepsAt(90)).toHaveLength(3);
  });

  it("the content gives six steps at every age, and Hành vi as a short name", () => {
    for (const ageDays of [0, 1, 6, 59, 60, 90, 91, 180, 181, 364, 365, 800]) {
      const steps = triageSteps({ ...TRIAGE, ageDays });
      expect(
        steps.map((step) => step.label),
        String(ageDays),
      ).toEqual(["Sốt", "Hô hấp", "Tiêu hóa", "Da", "Hành vi", "Khác"]);
      expect(steps[4].name).toBe("Hành vi, ăn bú");
      // Every chip and every question the age shows is in exactly one step.
      const all = steps.flatMap((step) => [...step.chips, ...step.questions]);
      expect(new Set(all.map((item) => item.code)).size).toBe(all.length);
    }
  });
});

describe("what the temperature field reads (R51, R54)", () => {
  it("from 38°C the fever chip is locked on", () => {
    expect([37.9, 38, 41].map(feverLocked)).toEqual([false, true, true]);
    expect(feverLocked(null)).toBe(false);
    expect(feverLocked("bad")).toBe(false);
  });

  it("under 35,5°C it is a sign, exactly when the result has that finding", () => {
    expect([34, 35.4, 35.5, 36.8, 38.5].map(coldReading)).toEqual([
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(coldReading(null)).toBe(false);
    expect(coldReading("bad")).toBe(false);
    for (const celsius of [30, 34, 35.4, 35.49, 35.5, 36, 38, 40, 43])
      for (const ageDays of [10, 100, 400])
        expect(coldReading(celsius), `${celsius} at ${ageDays}`).toBe(
          temperatureFindings(celsius, ageDays).some(
            (finding) => finding.text === "Thân nhiệt dưới 35,5°C",
          ),
        );
  });
});

describe("stepCount and stepAnswered (R54, R55)", () => {
  it("n of a step: its picked chips, the locked fever chip, its ticked questions", () => {
    const picked = state({
      symptoms: set("cough", "wheeze"),
      checked: set("fast", "fever_rash"),
    });
    expect(stepCount(BREATHING, picked, null)).toBe(3);
    expect(stepCount(FEVER, picked, null)).toBe(1);
    expect(stepCount(FEVER, picked, 37.9)).toBe(1);
    expect(stepCount(FEVER, picked, 38)).toBe(2);
    // A field that is no temperature locks nothing.
    expect(stepCount(FEVER, picked, "bad")).toBe(1);
    // The lock is the fever chip's: it adds nothing to another step.
    expect(stepCount(BREATHING, picked, 38)).toBe(3);
    expect(stepCount(BEHAVIOUR, picked, 38)).toBe(0);
    // A chip the user picked and the temperature then locks counts once.
    expect(stepCount(FEVER, state({ symptoms: set("fever") }), 39)).toBe(1);
  });

  it("a reading under 35,5°C is one sign of the fever step, and of no other", () => {
    expect(stepCount(FEVER, state(), 35.4)).toBe(1);
    expect(stepCount(FEVER, state(), 35.5)).toBe(0);
    expect(stepCount(FEVER, state({ checked: set("fever_rash") }), 35)).toBe(2);
    expect(stepCount(BREATHING, state(), 35)).toBe(0);
    expect(stepCount(BEHAVIOUR, state(), 35)).toBe(0);
  });

  it("the n of all steps is the sum of theirs", () => {
    const picked = state({ symptoms: set("cough"), checked: set("blue") });
    expect(totalCount(STEPS, picked, null)).toBe(2);
    expect(totalCount(STEPS, picked, 38.5)).toBe(3);
    expect(totalCount(STEPS, picked, 35)).toBe(3);
    expect(totalCount(STEPS, state(), null)).toBe(0);
    // Without a fever step the reading counts nowhere.
    expect(totalCount(STEPS.slice(1), picked, 35)).toBe(2);
    expect(totalCount(STEPS.slice(1), picked, 38.5)).toBe(2);
  });

  it("answered: a chip or a question of the step, or its main button", () => {
    expect(stepAnswered(BREATHING, state())).toBe(false);
    expect(stepAnswered(BREATHING, state({ symptoms: set("cough") }))).toBe(
      true,
    );
    expect(stepAnswered(BREATHING, state({ checked: set("blue") }))).toBe(true);
    expect(stepAnswered(BREATHING, state({ passed: set("breathing") }))).toBe(
      true,
    );
    // Another step's answers say nothing about this one.
    expect(
      stepAnswered(
        BREATHING,
        state({ symptoms: set("fever"), passed: set("fever") }),
      ),
    ).toBe(false);
  });

  it("a typed temperature answers the fever step; one from the diary does not", () => {
    // `typed` is null while the field shows what the app filled in: whatever
    // that reading turns on (stepCount above), the step is not answered.
    expect(stepAnswered(FEVER, state({ typed: null }))).toBe(false);
    expect(stepAnswered(FEVER, state({ typed: "" }))).toBe(false);
    expect(stepAnswered(FEVER, state({ typed: "  " }))).toBe(false);
    expect(stepAnswered(FEVER, state({ typed: "38,5" }))).toBe(true);
    expect(stepAnswered(FEVER, state({ typed: "36,8" }))).toBe(true);
    expect(stepAnswered(FEVER, state({ typed: "35" }))).toBe(true);
    // The field belongs to the fever step alone.
    expect(stepAnswered(BREATHING, state({ typed: "38,5" }))).toBe(false);
  });
});

describe("stepTiles (R49)", () => {
  it("the open step, then some / none / unasked for the others", () => {
    const now = state({
      step: 1,
      symptoms: set("teething"),
      passed: set("fever"),
    });
    expect(stepTiles(STEPS, now, null)).toEqual([
      { code: "fever", name: "Sốt", label: "Sốt", state: "none", count: 0 },
      {
        code: "breathing",
        name: "Hô hấp",
        label: "Hô hấp",
        state: "current",
        count: 0,
      },
      {
        code: "behaviour",
        name: "Hành vi, ăn bú",
        label: "Hành vi",
        state: "some",
        count: 1,
      },
    ]);
    expect(
      stepTiles(STEPS, state({ step: 2 }), null).map((tile) => tile.state),
    ).toEqual(["unasked", "unasked", "current"]);
  });

  it("the open step is current whatever it holds", () => {
    const [tile] = stepTiles(STEPS, state({ checked: set("fever_rash") }), 38);
    expect(tile).toMatchObject({ state: "current", count: 2 });
  });

  it("what a reading turns on shows as a sign of the fever step, from the diary too", () => {
    // `typed` is null: the readings below are the diary's.
    for (const celsius of [38.5, 35]) {
      const [tile] = stepTiles(STEPS, state({ step: 1 }), celsius);
      expect(tile, String(celsius)).toMatchObject({ state: "some", count: 1 });
    }
    // Passed with a low reading: a sign, not "nothing".
    const [passed] = stepTiles(
      STEPS,
      state({ step: 1, typed: "35", passed: set("fever") }),
      35,
    );
    expect(passed).toMatchObject({ state: "some", count: 1 });
    const [normal] = stepTiles(
      STEPS,
      state({ step: 1, typed: "36,8", passed: set("fever") }),
      36.8,
    );
    expect(normal).toMatchObject({ state: "none", count: 0 });
  });
});

describe("the two buttons of the bar (R56, R57)", () => {
  it("the main button names the next step, or the result on the last one", () => {
    expect(mainLabel(STEPS, 0, 0)).toBe("Không có, sang Hô hấp");
    expect(mainLabel(STEPS, 0, 2)).toBe("Tiếp: Hô hấp");
    // The short name of the next step.
    expect(mainLabel(STEPS, 1, 0)).toBe("Không có, sang Hành vi");
    expect(mainLabel(STEPS, 1, 1)).toBe("Tiếp: Hành vi");
    expect(mainLabel(STEPS, 2, 0)).toBe("Không có, xem kết quả");
    expect(mainLabel(STEPS, 2, 1)).toBe("Xem kết quả");
  });

  it("the text button says how many are picked once there are some, but not while it is locked", () => {
    expect(skipLabel(0, false)).toBe("Xem kết quả luôn");
    expect(skipLabel(1, false)).toBe("Xem kết quả luôn · đã chọn 1");
    expect(skipLabel(12, false)).toBe("Xem kết quả luôn · đã chọn 12");
    // Locked, the only n there can be is what the diary's reading turned on.
    expect(skipLabel(0, true)).toBe("Xem kết quả luôn");
    expect(skipLabel(1, true)).toBe("Xem kết quả luôn");
  });

  it("the text button is locked until a step is answered or a temperature is typed", () => {
    expect(skipLocked(STEPS, state())).toBe(true);
    expect(skipLocked(STEPS, state({ typed: "  " }))).toBe(true);
    expect(skipLocked(STEPS, state({ typed: "36,8" }))).toBe(false);
    expect(skipLocked(STEPS, state({ symptoms: set("cough") }))).toBe(false);
    expect(skipLocked(STEPS, state({ checked: set("blue") }))).toBe(false);
    expect(skipLocked(STEPS, state({ passed: set("fever") }))).toBe(false);
    // Without a fever step a typed temperature still opens it.
    expect(skipLocked(STEPS.slice(1), state({ typed: "36,8" }))).toBe(false);
  });
});

describe("the steps the result did not ask about (R60, R82)", () => {
  it("lists the unanswered steps in order, by their short names", () => {
    const now = state({ passed: set("fever"), symptoms: set("cough") });
    expect(unaskedSteps(STEPS, now).map((step) => step.code)).toEqual([
      "behaviour",
    ]);
    expect(unaskedLine(unaskedSteps(STEPS, state()))).toBe(
      "Chưa hỏi: Sốt, Hô hấp, Hành vi.",
    );
    expect(unaskedLine([BEHAVIOUR])).toBe("Chưa hỏi: Hành vi.");
  });

  it("every step passed with nothing picked: nothing is left to ask", () => {
    const done = run(state(), [
      { type: "next" },
      { type: "next" },
      { type: "next" },
    ]);
    expect(done.result).toEqual({ celsius: null });
    expect(unaskedSteps(STEPS, done)).toEqual([]);
  });
});

describe("feverUnmeasured (R52)", () => {
  it("the fever chip is on by hand and the field is empty", () => {
    const on = state({ symptoms: set("fever") });
    expect(feverUnmeasured(on, "")).toBe(true);
    expect(feverUnmeasured(on, "  ")).toBe(true);
    expect(feverUnmeasured(on, null)).toBe(true);
    expect(feverUnmeasured(on, "37")).toBe(false);
    expect(feverUnmeasured(on, 37)).toBe(false);
    expect(feverUnmeasured(state(), "")).toBe(false);
    expect(feverUnmeasured(state({ symptoms: set("cough") }), "")).toBe(false);
    expect(FEVER_UNMEASURED).toBe(
      "Bé đang sốt mà chưa có số đo. Đo và nhập nhiệt độ để có kết quả đúng.",
    );
  });
});

describe("triageMove", () => {
  it("chips and questions toggle; the typed temperature is kept as typed", () => {
    const now = run(state(), [
      { type: "chip", code: "cough" },
      { type: "chip", code: "wheeze" },
      { type: "chip", code: "cough" },
      { type: "question", code: "blue" },
      { type: "question", code: "fast" },
      { type: "question", code: "blue" },
      { type: "temperature", text: " 37,2" },
    ]);
    expect([...now.symptoms]).toEqual(["wheeze"]);
    expect([...now.checked]).toEqual(["fast"]);
    expect(now.typed).toBe(" 37,2");
    expect(now.step).toBe(0);
    // The start is never written to.
    expect(TRIAGE_START.symptoms.size).toBe(0);
    expect(TRIAGE_START.checked.size).toBe(0);
  });

  it("from 38°C the fever chip cannot be toggled; other chips can (R51)", () => {
    const picked = state({ symptoms: set("fever") });
    expect(run(picked, [{ type: "chip", code: "fever" }], 38).symptoms).toBe(
      picked.symptoms,
    );
    expect([
      ...run(picked, [{ type: "chip", code: "fever" }], 37.9).symptoms,
    ]).toEqual([]);
    expect([
      ...run(state(), [{ type: "chip", code: "cough" }], 39).symptoms,
    ]).toEqual(["cough"]);
    // A field that reads as no temperature locks nothing.
    expect([
      ...run(picked, [{ type: "chip", code: "fever" }], "bad").symptoms,
    ]).toEqual([]);
  });

  it("the main button marks the step answered and opens the next one (R58)", () => {
    const one = run(state(), [{ type: "next" }]);
    expect(one.step).toBe(1);
    expect([...one.passed]).toEqual(["fever"]);
    expect(one.result).toBeNull();
    const two = run(one, [{ type: "chip", code: "cough" }, { type: "next" }]);
    expect(two.step).toBe(2);
    expect([...two.passed]).toEqual(["fever", "breathing"]);
  });

  it("on the last step the main button gives the result, with the temperature read then", () => {
    const done = run(state({ step: 2 }), [{ type: "next" }], 38.5);
    expect(done.result).toEqual({ celsius: 38.5 });
    expect(done.step).toBe(2);
    expect([...done.passed]).toEqual(["behaviour"]);
    expect(unaskedSteps(STEPS, done).map((step) => step.code)).toEqual([
      "fever",
      "breathing",
    ]);
  });

  it("a group tile opens its step and marks nothing (R49)", () => {
    const now = run(state(), [{ type: "open", code: "behaviour" }]);
    expect(now.step).toBe(2);
    expect(now.passed.size).toBe(0);
    expect(run(now, [{ type: "open", code: "fever" }]).step).toBe(0);
    // A code that is no step changes nothing.
    expect(run(now, [{ type: "open", code: "skin" }])).toBe(now);
  });

  it("Xem kết quả luôn gives the result from any step, once it is not locked (R56, R57)", () => {
    const locked = state({ step: 1 });
    expect(run(locked, [{ type: "result" }])).toBe(locked);
    const now = run(locked, [
      { type: "chip", code: "cough" },
      { type: "result" },
    ]);
    expect(now.result).toEqual({ celsius: null });
    expect(now.step).toBe(1);
    // It marks nothing: the open step is answered by its chip alone.
    expect(now.passed.size).toBe(0);
    expect(unaskedLine(unaskedSteps(STEPS, now))).toBe(
      "Chưa hỏi: Sốt, Hành vi.",
    );
  });

  it("a reading from the diary alone does not open Xem kết quả luôn; a typed one does", () => {
    // The field reads 38.5 from the diary: `typed` is still null.
    const diary = state({ step: 1 });
    expect(run(diary, [{ type: "result" }], 38.5)).toBe(diary);
    const typed = run(
      diary,
      [{ type: "temperature", text: "38,5" }, { type: "result" }],
      38.5,
    );
    expect(typed.result).toEqual({ celsius: 38.5 });
  });

  it("no way out of the fever step with a temperature that is not one (R81)", () => {
    const typed = state({ typed: "abc", symptoms: set("cough") });
    for (const action of [
      { type: "next" },
      { type: "open", code: "breathing" },
      { type: "result" },
    ] as TriageAction[]) {
      const stuck = run(typed, [action], "bad");
      expect(stuck, action.type).toEqual({ ...typed, badTemperature: true });
    }
    // Should the field ever read as no temperature on another step, the
    // fever step opens again to show the error.
    expect(
      run(state({ step: 2, typed: "abc" }), [{ type: "next" }], "bad"),
    ).toMatchObject({ step: 0, badTemperature: true, result: null });
    // Once the field reads as a temperature the same press goes through and
    // the error is gone.
    const stuck = run(typed, [{ type: "next" }], "bad");
    const moved = run(stuck, [{ type: "next" }], 37);
    expect(moved).toMatchObject({ step: 1, badTemperature: false });
    expect(run(stuck, [{ type: "open", code: "behaviour" }], 37)).toMatchObject(
      { step: 2, badTemperature: false },
    );
    expect(run(stuck, [{ type: "result" }], 37)).toMatchObject({
      result: { celsius: 37 },
      badTemperature: false,
    });
  });

  it("Trả lời nốt opens the first unanswered step and keeps every answer (R60)", () => {
    const shown = run(state(), [
      { type: "next" },
      { type: "open", code: "behaviour" },
      { type: "chip", code: "teething" },
      { type: "result" },
    ]);
    expect(shown.result).not.toBeNull();
    const back = run(shown, [{ type: "rest" }]);
    expect(back).toEqual({ ...shown, step: 1, result: null });
    // With nothing left to ask it does nothing.
    const all = run(back, [{ type: "next" }, { type: "next" }]);
    expect(all.result).not.toBeNull();
    expect(run(all, [{ type: "rest" }])).toBe(all);
  });

  it("Sửa câu trả lời goes back to the step the result was asked from, with every answer (R62)", () => {
    const shown = run(state({ step: 1 }), [
      { type: "question", code: "blue" },
      { type: "result" },
    ]);
    expect(run(shown, [{ type: "edit" }])).toEqual({ ...shown, result: null });
    expect(run(shown, [{ type: "edit" }]).step).toBe(1);
    const last = run(state({ step: 2 }), [{ type: "next" }]);
    expect(run(last, [{ type: "edit" }])).toMatchObject({
      step: 2,
      result: null,
    });
  });

  it("Làm lại forgets everything (R62)", () => {
    const shown = run(
      state(),
      [
        { type: "temperature", text: "39" },
        { type: "chip", code: "cough" },
        { type: "question", code: "blue" },
        { type: "next" },
        { type: "result" },
      ],
      39,
    );
    expect(shown.result).toEqual({ celsius: 39 });
    expect(run(shown, [{ type: "restart" }])).toBe(TRIAGE_START);
    expect(TRIAGE_START).toEqual({
      step: 0,
      symptoms: new Set(),
      checked: new Set(),
      typed: null,
      passed: new Set(),
      badTemperature: false,
      result: null,
    });
  });
});
