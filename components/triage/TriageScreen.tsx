"use client";

import { useState } from "react";
import { useHideChrome } from "@/components/actions/ChromeVisibility";
import { type HeaderBack, PageHeader } from "@/components/ui/PageHeader";
import { CONDITIONS } from "@/lib/content/conditions";
import { TRIAGE } from "@/lib/content/triage";
import { useEmergencyContacts } from "@/lib/data/emergency";
import { useRecentLogs } from "@/lib/data/logs";
import { type Back, backFor } from "@/lib/nav";
import { wetDiapersInWindow } from "@/lib/rules/ratings";
import {
  effectiveSymptoms,
  firstAidFor,
  suggestConditions,
} from "@/lib/rules/symptoms";
import { ageDays } from "@/lib/rules/time";
import {
  evaluateTriage,
  parseCelsius,
  recentCelsius,
} from "@/lib/rules/triage";
import {
  feverLocked,
  feverUnmeasured,
  mainLabel,
  skipLabel,
  skipLocked,
  stepCount,
  stepTiles,
  TEMPERATURE_STEP,
  totalCount,
  TRIAGE_START,
  type TriageAction,
  triageMove,
  triageSteps,
  unaskedLine,
  unaskedSteps,
} from "@/lib/rules/triageSteps";
import type { Baby } from "@/lib/supabase/rows";
import { RedCallBar, StepBar } from "./StepBar";
import { StepChips } from "./StepChips";
import { StepQuestions } from "./StepQuestions";
import { StepTiles } from "./StepTiles";
import { TemperatureCard } from "./TemperatureCard";
import { TriageResult } from "./TriageResult";

// Spec 2026-12-24 (lần 2) §5.5: one group of the content per step.
export function TriageScreen({
  baby,
  back = backFor("/trieu-chung"),
}: {
  baby: Baby;
  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
  back?: Back;
}) {
  const now = new Date();
  const age = ageDays(baby.dob, now);
  const logs = useRecentLogs(baby.id);
  const contacts = useEmergencyContacts(baby.family_id);
  const logged = recentCelsius(logs.data ?? [], now);
  const [state, setState] = useState(TRIAGE_START);
  const steps = triageSteps({ ...TRIAGE, ageDays: age });
  // R50: prefilled from a temperature logged in the last 6 hours, editable.
  const temperature =
    state.typed ?? (logged === null ? "" : String(logged).replace(".", ","));
  const celsius = parseCelsius(temperature);
  const shown = state.result;
  const result = shown
    ? evaluateTriage({
        questions: TRIAGE.questions,
        checked: new Set(state.checked),
        celsius: shown.celsius,
        ageDays: age,
      })
    : null;
  // R56, R61: a bar of the page's own takes the tab bar's place on every
  // step and under a red result; leaving the page shows the tab bar again.
  const red = result?.level === "red";
  useHideChrome(result === null || red);

  function press(action: TriageAction) {
    const next = triageMove(state, action, { steps, celsius });
    setState(next);
    // R58: a new step, the result, or the error of R81 starts at the top.
    if (
      next.step !== state.step ||
      next.result !== state.result ||
      (next.badTemperature && !state.badTemperature)
    )
      window.scrollTo({ top: 0 });
  }

  // R62: on the result the back button returns to the answers.
  const edit: HeaderBack = {
    label: "Sửa câu trả lời",
    onClick: () => press({ type: "edit" }),
  };
  const step = steps[state.step];
  const header = (
    <PageHeader title={TRIAGE.title} small back={result ? edit : back} />
  );

  // Bottom room for the page's bar: AuthGate gives 120 px. The red bar is
  // 70 px and pb-4 clears it. The bar of a step is 122 px with its text
  // button, also 44 px above the bottom on a notched phone: pb-14.
  if (result && shown) {
    const unasked = unaskedSteps(steps, state);
    return (
      <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
        {header}
        <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
        <TriageResult
          result={result}
          suggestions={suggestConditions({
            symptoms: TRIAGE.symptoms,
            articles: CONDITIONS.articles,
            selected: effectiveSymptoms(state.symptoms, shown.celsius),
            ageDays: age,
          })}
          firstAid={firstAidFor({
            blocks: TRIAGE.firstAid,
            checked: state.checked,
            celsius: shown.celsius,
            ageDays: age,
            questions: TRIAGE.questions,
          })}
          ageDays={age}
          contacts={contacts.data ?? []}
          unasked={unasked.length > 0 ? unaskedLine(unasked) : null}
          onAnswerRest={() => press({ type: "rest" })}
          feverUnmeasured={feverUnmeasured(state, shown.celsius)}
          onRestart={() => press({ type: "restart" })}
        />
        {red && <RedCallBar />}
      </main>
    );
  }
  if (!step) return null;

  const count = stepCount(step, state, celsius);
  const locked = skipLocked(steps, state);
  const last = state.step === steps.length - 1;
  const wet = wetDiapersInWindow(logs.data ?? [], now);
  const diapersLogged = (logs.data ?? []).some(
    (log) =>
      log.type === "diaper" &&
      now.getTime() - Date.parse(log.started_at) <= 24 * 3_600_000,
  );
  const chips = (
    <StepChips
      name={step.name}
      chips={step.chips}
      selected={state.symptoms}
      feverLocked={feverLocked(celsius)}
      onToggle={(code) => press({ type: "chip", code })}
    />
  );
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-14">
      {header}
      <StepTiles
        tiles={stepTiles(steps, state, celsius)}
        onOpen={(code) => press({ type: "open", code })}
      />
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="text-[17px] leading-[22px] font-semibold text-ink">
          {step.name}
        </h2>
        <span className="text-[13px] leading-[18px] whitespace-nowrap text-muted">
          {`Nhóm ${state.step + 1} trên ${steps.length}`}
        </span>
      </div>
      {step.code === TEMPERATURE_STEP ? (
        <TemperatureCard
          value={temperature}
          onChange={(text) => press({ type: "temperature", text })}
          fromDiary={logged !== null && state.typed === null}
          error={state.badTemperature}
          unmeasured={feverUnmeasured(state, temperature)}
        >
          {chips}
        </TemperatureCard>
      ) : (
        chips
      )}
      <StepQuestions
        questions={step.questions}
        checked={state.checked}
        ageDays={age}
        notes={
          logs.data
            ? {
                few_wet_diapers: diapersLogged
                  ? `Nhật ký ghi ${wet} tã ướt trong 24 giờ qua.`
                  : "Nhật ký chưa ghi tã nào trong 24 giờ qua.",
              }
            : undefined
        }
        onToggle={(code) => press({ type: "question", code })}
      />
      <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
      <StepBar
        main={mainLabel(steps, state.step, count)}
        skip={
          last
            ? null
            : {
                label: skipLabel(totalCount(steps, state, celsius), locked),
                locked,
              }
        }
        onMain={() => press({ type: "next" })}
        onSkip={() => press({ type: "result" })}
      />
    </main>
  );
}
