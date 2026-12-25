import { Icon } from "@/components/ui/Icon";
import type { TriageQuestion } from "@/lib/content/triage";
import { questionText } from "@/lib/rules/triage";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-24 (lần 2) R53: the signs of one step. A sign is a button as
// wide as the list; the round mark on its left holds a check when it is
// picked.
export function StepQuestions({
  questions,
  checked,
  ageDays,
  notes = {},
  onToggle,
}: {
  questions: TriageQuestion[];
  checked: ReadonlySet<string>;
  ageDays: number;
  // A second line under a sign, by the sign's code.
  notes?: Record<string, string>;
  onToggle: (code: string) => void;
}) {
  if (questions.length === 0) return null;
  return (
    <ul className="glass overflow-hidden rounded-[28px]">
      {questions.map((question) => {
        const on = checked.has(question.code);
        const note = notes[question.code];
        return (
          <li
            key={question.code}
            className="border-b border-line last:border-b-0"
          >
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(question.code)}
              className={cx(
                "flex min-h-14 w-full items-start gap-3 px-3.5 py-[17px] text-left",
                on && "bg-accent-tint",
              )}
            >
              <span
                className={cx(
                  "-mt-0.5 flex size-[26px] shrink-0 items-center justify-center rounded-full border-2",
                  on
                    ? "border-accent bg-accent text-on-accent"
                    : "border-muted",
                )}
              >
                {on && <Icon name="check" size={16} strokeWidth={3} />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-base leading-[22px] text-ink">
                  {questionText(question, ageDays)}
                </span>
                {note && (
                  // On the tint of a picked row the muted colour is too
                  // faint in Ban đêm.
                  <span
                    className={cx(
                      "text-[13px]",
                      on ? "text-ink" : "text-muted",
                    )}
                  >
                    {note}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
