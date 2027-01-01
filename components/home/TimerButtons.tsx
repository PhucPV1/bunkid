import { ArtIcon } from "@/components/ui/ArtIcon";
import { HintBadge } from "@/components/ui/HintBadge";
import {
  actionLabel,
  isActionRunning,
  isSuggestedSide,
  NEXT_SIDE_LABEL,
  QUICK_ACTIONS,
  tileLabel,
  type QuickAction,
} from "@/lib/rules/quickActions";
import type { BreastSide, RunningLog, TimerButton } from "@/lib/rules/timer";
import { CATEGORIES, CATEGORY_CHIP, CATEGORY_RING } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";
import { ForgotLink } from "./LateButton";
import { GROUP_LABEL } from "./sectionTitle";

type TimerAction = Extract<QuickAction, { kind: "timer" }>;

// Bú trái, Bú phải, Ngủ, Hút sữa, Nằm sấp: the order of QUICK_ACTIONS.
const TIMER_ACTIONS = QUICK_ACTIONS.filter(
  (action): action is TimerAction => action.kind === "timer",
);

export function TimerButtons({
  running,
  busy,
  onTimer,
  suggestSide = null,
  forgot,
}: {
  running: RunningLog[];
  busy: boolean;
  onTimer: (button: TimerButton) => void;
  // Spec 2026-11-17 §5.3: the breast side to label "Nên bú"; null shows no label.
  suggestSide?: BreastSide | null;
  // Spec 2026-12-24 (lần 2) R25: the text button beside the title, "Quên
  // dừng?" or "Quên bấm?"; without it the title stands alone.
  forgot?: { label: string; onClick: () => void; disabled?: boolean };
}) {
  return (
    <section className="flex flex-col gap-2">
      {forgot ? (
        <div className="flex items-center justify-between gap-3">
          <h2 className={GROUP_LABEL}>Bấm giờ</h2>
          <ForgotLink
            label={forgot.label}
            onClick={forgot.onClick}
            disabled={forgot.disabled}
          />
        </div>
      ) : (
        <h2 className={GROUP_LABEL}>Bấm giờ</h2>
      )}
      <div className="grid grid-cols-5 gap-1">
        {TIMER_ACTIONS.map((action) => {
          const on = isActionRunning(action, running);
          const token = CATEGORIES[action.category].token;
          const suggested = isSuggestedSide(action, suggestSide);
          const label = actionLabel(action, running);
          return (
            <button
              key={action.key}
              type="button"
              disabled={busy}
              aria-label={
                suggested ? `${label}, ${NEXT_SIDE_LABEL.toLowerCase()}` : label
              }
              onClick={() => onTimer(action.button)}
              className="flex flex-col items-center gap-1 transition-transform duration-[120ms] active:transform-[scale(0.97)] disabled:opacity-50"
            >
              <span
                className={cx(
                  // Spec 2026-12-24 R9 and R11: the art icon on its tint; a
                  // ring marks the running timer.
                  "relative flex size-[58px] items-center justify-center rounded-[20px]",
                  CATEGORY_CHIP[token],
                  on && CATEGORY_RING[token],
                )}
              >
                <ArtIcon name={CATEGORIES[action.category].art} size={38} />
                {suggested && (
                  <HintBadge className="-top-1.5 -right-2">
                    {NEXT_SIDE_LABEL}
                  </HintBadge>
                )}
              </span>
              <span
                className={cx(
                  "text-xs leading-4",
                  on ? "font-bold" : "font-medium",
                  "text-ink",
                )}
              >
                {tileLabel(action, running)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
