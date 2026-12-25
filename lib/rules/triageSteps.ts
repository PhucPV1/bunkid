import type {
  TriageGroup,
  TriageQuestion,
  TriageSymptom,
} from "@/lib/content/triage";
import {
  FEVER_SYMPTOM,
  pickedSymptomCount,
  toggled,
  visibleSymptoms,
} from "./symptoms";
import { hasFever, visibleQuestions } from "./triage";

// Spec 2026-12-24 (lần 2) R47: one step of the symptom check is one group of
// the content, with the chips and the questions shown at the baby's age.
export type TriageStep = {
  code: string;
  name: string;
  // R49: the short name, on the group's tile and on the button that leads to it.
  label: string;
  chips: TriageSymptom[];
  questions: TriageQuestion[];
};

// R50: the step that holds the temperature field.
export const TEMPERATURE_STEP = "fever";

// R52: said in the temperature card and again under the result.
export const FEVER_UNMEASURED =
  "Bé đang sốt mà chưa có số đo. Đo và nhập nhiệt độ để có kết quả đúng.";

// R47, R83: the groups in the order of the content; a group with no chip and
// no question at this age is no step.
export function triageSteps(input: {
  groups: TriageGroup[];
  symptoms: TriageSymptom[];
  questions: TriageQuestion[];
  ageDays: number;
}): TriageStep[] {
  const chips = visibleSymptoms(input.symptoms, input.ageDays);
  const questions = visibleQuestions(input.questions, input.ageDays);
  return input.groups
    .map((group) => ({
      code: group.code,
      name: group.name,
      label: group.short ?? group.name,
      chips: chips.filter((chip) => chip.group === group.code),
      questions: questions.filter((item) => item.group === group.code),
    }))
    .filter((step) => step.chips.length + step.questions.length > 0);
}

// Everything the screen keeps while the page is open.
export type TriageState = {
  // The step that is open: an index into the steps.
  step: number;
  // The chips picked and the questions ticked, by code.
  symptoms: ReadonlySet<string>;
  checked: ReadonlySet<string>;
  // What the user typed into the temperature field; null while they have not
  // touched it (the field may then show a reading from the diary).
  typed: string | null;
  // R55: the steps whose main button was pressed.
  passed: ReadonlySet<string>;
  // R81: the user tried to leave the fever step with a temperature that is
  // not one.
  badTemperature: boolean;
  // The result page is showing, worked out with this temperature.
  result: { celsius: number | null } | null;
};

export const TRIAGE_START: TriageState = {
  step: 0,
  symptoms: new Set(),
  checked: new Set(),
  typed: null,
  passed: new Set(),
  badTemperature: false,
  result: null,
};

// What the user typed, if anything: only spaces is nothing.
function typedSomething(state: Pick<TriageState, "typed">): boolean {
  return (state.typed ?? "").trim() !== "";
}

// What the temperature field reads now (typed, or filled in from the diary),
// parsed: null when it is empty, "bad" when it is no temperature.
export type Reading = number | null | "bad";

// R51: from 38°C the fever chip is locked on.
export function feverLocked(celsius: Reading): boolean {
  return celsius !== "bad" && hasFever(celsius);
}

// R54: a reading under 35,5°C is a red finding of the result
// (temperatureFindings), so it is a sign of the step that holds the field.
export function coldReading(celsius: Reading): boolean {
  return typeof celsius === "number" && celsius < 35.5;
}

// R54: n of one step, its picked chips (the fever chip a temperature locked
// on included) plus its ticked questions; for the step that holds the
// temperature field, one more when the field reads under 35,5°C.
export function stepCount(
  step: TriageStep,
  state: Pick<TriageState, "symptoms" | "checked">,
  celsius: Reading,
): number {
  return (
    pickedSymptomCount(step.chips, state.symptoms, feverLocked(celsius)) +
    step.questions.filter((item) => state.checked.has(item.code)).length +
    (step.code === TEMPERATURE_STEP && coldReading(celsius) ? 1 : 0)
  );
}

// R54: n of all steps.
export function totalCount(
  steps: TriageStep[],
  state: Pick<TriageState, "symptoms" | "checked">,
  celsius: Reading,
): number {
  return steps.reduce((sum, step) => sum + stepCount(step, state, celsius), 0);
}

// R55: the user picked something of the step, or pressed its main button.
// What a reading turns on by itself (the locked fever chip, the sign of a low
// temperature) is not an answer when the app took the reading from the
// diary; a temperature the user typed is one, for the step that holds the
// field.
export function stepAnswered(
  step: TriageStep,
  state: Pick<TriageState, "symptoms" | "checked" | "typed" | "passed">,
): boolean {
  return (
    state.passed.has(step.code) ||
    stepCount(step, state, null) > 0 ||
    (step.code === TEMPERATURE_STEP && typedSomething(state))
  );
}

// R49: a group tile. `current` is the open step; `some` has n > 0; `none` was
// answered with nothing; `unasked` is the rest.
export type StepTile = {
  code: string;
  name: string;
  label: string;
  state: "current" | "some" | "none" | "unasked";
  count: number;
};

export function stepTiles(
  steps: TriageStep[],
  state: TriageState,
  celsius: Reading,
): StepTile[] {
  return steps.map((step, index) => {
    const count = stepCount(step, state, celsius);
    return {
      code: step.code,
      name: step.name,
      label: step.label,
      state:
        index === state.step
          ? "current"
          : count > 0
            ? "some"
            : stepAnswered(step, state)
              ? "none"
              : "unasked",
      count,
    };
  });
}

// R56: the main button of step `index`, whose n is `count`.
export function mainLabel(
  steps: TriageStep[],
  index: number,
  count: number,
): string {
  const next = steps[index + 1];
  if (!next) return count > 0 ? "Xem kết quả" : "Không có, xem kết quả";
  return count > 0 ? `Tiếp: ${next.label}` : `Không có, sang ${next.label}`;
}

// R56: the text button under it; `total` is n of all steps. Locked (R57), it
// shows no number: what counts then is only what a reading from the diary
// turned on, nothing the user chose.
export function skipLabel(total: number, locked: boolean): string {
  return total > 0 && !locked
    ? `Xem kết quả luôn · đã chọn ${total}`
    : "Xem kết quả luôn";
}

// R57: nothing answered and no temperature typed, so there is no result to
// jump to.
export function skipLocked(steps: TriageStep[], state: TriageState): boolean {
  return (
    !steps.some((step) => stepAnswered(step, state)) && !typedSomething(state)
  );
}

// R60: the steps the result did not ask about, in order.
export function unaskedSteps(
  steps: TriageStep[],
  state: TriageState,
): TriageStep[] {
  return steps.filter((step) => !stepAnswered(step, state));
}

export function unaskedLine(steps: TriageStep[]): string {
  return `Chưa hỏi: ${steps.map((step) => step.label).join(", ")}.`;
}

// R52: the fever chip is on by hand and there is no reading. `temperature` is
// what the field shows, or the reading the result was worked out with.
export function feverUnmeasured(
  state: Pick<TriageState, "symptoms">,
  temperature: string | number | null,
): boolean {
  return (
    state.symptoms.has(FEVER_SYMPTOM) &&
    (temperature === null || String(temperature).trim() === "")
  );
}

export type TriageAction =
  | { type: "chip"; code: string }
  | { type: "question"; code: string }
  | { type: "temperature"; text: string }
  // R58: the main button.
  | { type: "next" }
  // R49: a group tile.
  | { type: "open"; code: string }
  // R56: "Xem kết quả luôn".
  | { type: "result" }
  // R60: "Trả lời nốt".
  | { type: "rest" }
  // R62: "Sửa câu trả lời" and "Làm lại".
  | { type: "edit" }
  | { type: "restart" };

// Every press on the screen. `celsius` is the temperature field as it reads
// now.
export function triageMove(
  state: TriageState,
  action: TriageAction,
  context: { steps: TriageStep[]; celsius: Reading },
): TriageState {
  const { steps, celsius } = context;
  switch (action.type) {
    case "chip": {
      if (feverLocked(celsius) && action.code === FEVER_SYMPTOM) return state;
      return { ...state, symptoms: toggled(state.symptoms, action.code) };
    }
    case "question":
      return { ...state, checked: toggled(state.checked, action.code) };
    case "temperature":
      return { ...state, typed: action.text };
    case "rest": {
      const first = steps.findIndex((step) => !stepAnswered(step, state));
      return first < 0 ? state : { ...state, step: first, result: null };
    }
    case "edit":
      return { ...state, result: null };
    case "restart":
      return TRIAGE_START;
  }
  // The other three leave the open step. R81: not with a temperature that is
  // not one; the step that holds the field stays open and shows the error.
  if (celsius === "bad") {
    const field = steps.findIndex((step) => step.code === TEMPERATURE_STEP);
    return {
      ...state,
      step: field < 0 ? state.step : field,
      badTemperature: true,
    };
  }
  const moved = { ...state, badTemperature: false };
  switch (action.type) {
    case "open": {
      const index = steps.findIndex((step) => step.code === action.code);
      return index < 0 ? state : { ...moved, step: index };
    }
    case "result":
      return skipLocked(steps, state)
        ? state
        : { ...moved, result: { celsius } };
    case "next": {
      const open = steps[state.step];
      if (!open) return state;
      const passed = new Set(state.passed).add(open.code);
      return state.step + 1 < steps.length
        ? { ...moved, passed, step: state.step + 1 }
        : { ...moved, passed, result: { celsius } };
    }
  }
}
