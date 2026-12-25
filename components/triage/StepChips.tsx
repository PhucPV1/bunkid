import type { TriageSymptom } from "@/lib/content/triage";
import { FEVER_SYMPTOM } from "@/lib/rules/symptoms";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-24 (lần 2) R51: the chips of one step, above its questions. A
// picked chip is filled; from 38°C the fever chip is locked on.
export function StepChips({
  name,
  chips,
  selected,
  feverLocked,
  onToggle,
}: {
  // The group's name, for a screen reader.
  name: string;
  chips: TriageSymptom[];
  selected: ReadonlySet<string>;
  feverLocked: boolean;
  onToggle: (code: string) => void;
}) {
  if (chips.length === 0) return null;
  const hasLockedFever =
    feverLocked && chips.some((chip) => chip.code === FEVER_SYMPTOM);
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={name} className="flex flex-wrap gap-2">
        {chips.map((chip) => {
          const locked = feverLocked && chip.code === FEVER_SYMPTOM;
          const on = locked || selected.has(chip.code);
          return (
            <button
              key={chip.code}
              type="button"
              aria-pressed={on}
              aria-disabled={locked || undefined}
              onClick={() => {
                if (!locked) onToggle(chip.code);
              }}
              className={cx(
                "min-h-11 rounded-full px-4 text-left text-[15px]",
                on
                  ? "bg-ink text-bg font-semibold"
                  : "glass font-medium text-ink",
              )}
            >
              {on ? `✓ ${chip.text}` : chip.text}
            </button>
          );
        })}
      </div>
      {hasLockedFever && (
        <p className="px-1 text-[13px] text-muted">
          Bật theo nhiệt độ đã nhập.
        </p>
      )}
    </div>
  );
}
