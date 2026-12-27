import { GridChip } from "@/components/quick/GridChip";
import { StepRow } from "@/components/quick/StepRow";
import { FIELD_LABEL } from "@/components/quick/styles";
import {
  editLengthText,
  LENGTH_UNSET,
  stepMinutes,
  type EditLength,
} from "@/lib/rules/editTimes";
import { LENGTH_CHIPS, type TimerType } from "@/lib/rules/timerMinutes";
import { cx } from "@/lib/ui/cx";

const QUESTION: Record<TimerType, string> = {
  breast: "Bú bao lâu?",
  sleep: "Ngủ bao lâu?",
  pump: "Hút bao lâu?",
  tummy: "Nằm sấp bao lâu?",
};

// Spec 2026-12-16 R24–R27: how long a timed log lasted, under its two time
// fields (spec 2026-12-27 R11). No hooks here: a test may call it and walk the tree.
export function MinutesField({
  type,
  length,
  unset = false,
  disabled,
  onMinutes,
  onStep,
}: {
  type: TimerType;
  length: EditLength;
  // Spec 2026-12-24 (lần 2) R69: a new log whose length was not chosen yet.
  unset?: boolean;
  // True while the start field holds no valid time (R26).
  disabled: boolean;
  onMinutes: (minutes: number) => void;
  // Returns true when the length changed.
  onStep: (dir: -1 | 1) => boolean;
}) {
  const question = QUESTION[type];
  return (
    <div className="flex flex-col gap-2">
      <span className={FIELD_LABEL}>{question}</span>
      <div
        role="group"
        aria-label={question}
        className={cx(
          "grid gap-1.5",
          type === "sleep" ? "grid-cols-4" : "grid-cols-5",
        )}
      >
        {LENGTH_CHIPS[type].map((chip) => (
          <GridChip
            key={chip.minutes}
            on={length.kind === "minutes" && length.minutes === chip.minutes}
            label={chip.label}
            disabled={disabled}
            onClick={() => onMinutes(chip.minutes)}
          />
        ))}
      </div>
      <StepRow
        minus={{
          label: "Bớt 1 phút",
          disabled: stepMinutes(length, -1) === null,
          onStep: () => onStep(-1),
        }}
        plus={{
          label: "Thêm 1 phút",
          disabled: stepMinutes(length, 1) === null,
          onStep: () => onStep(1),
        }}
      >
        <span className="text-base font-bold text-ink">
          {unset ? LENGTH_UNSET : editLengthText(length)}
        </span>
      </StepRow>
    </div>
  );
}
