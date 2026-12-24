import { Button } from "@/components/ui/Button";
import { HintBadge } from "@/components/ui/HintBadge";
import { Icon } from "@/components/ui/Icon";
import type { HeroState } from "@/lib/rules/hero";
import { NEXT_SIDE_LABEL } from "@/lib/rules/quickActions";
import type { BreastSide, NextSide, TimerButton } from "@/lib/rules/timer";
import { formatVnTime } from "@/lib/rules/time";
import type { LogRow } from "@/lib/supabase/rows";
import { categoryOf } from "@/lib/ui/categories";

const LEFT: TimerButton = { type: "breast", side: "left" };
const RIGHT: TimerButton = { type: "breast", side: "right" };
const SLEEP: TimerButton = { type: "sleep" };

// Spec 2026-12-24 R24: the main buttons, right under the status card. One
// row of 56 px buttons that fits what the baby is doing now.
export function MainActions({
  state,
  busy,
  onTimer,
  onStop,
  onForgot,
  nextSide = null,
  onLate,
}: {
  state: HeroState<LogRow>;
  busy: boolean;
  onTimer: (button: TimerButton) => void;
  onStop: (log: LogRow) => void;
  // Spec 2026-12-16 R20: opens "Quên dừng?" for the running timer.
  onForgot: (log: LogRow) => void;
  // Spec 2026-11-17 §5.3: which side to offer first; null shows no hint.
  nextSide?: NextSide | null;
  // Spec 2026-12-13 R33: opens "Ghi sau"; shown under the two feed buttons.
  onLate?: () => void;
}) {
  if (state.kind === "running") {
    const log = state.log;
    const side = (log.details as { side?: unknown } | null)?.side;
    return (
      <div className="flex flex-col gap-2.5">
        {log.type === "sleep" ? (
          <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
            <Icon name="sun" size={22} strokeWidth={2.2} />
            Bé dậy
          </Button>
        ) : log.type === "breast" ? (
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="secondary"
              size="xl"
              disabled={busy}
              onClick={() => onTimer(side === "left" ? RIGHT : LEFT)}
            >
              Đổi bên
            </Button>
            <Button size="xl" disabled={busy} onClick={() => onStop(log)}>
              Dừng
            </Button>
          </div>
        ) : (
          <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
            Dừng {categoryOf(log.type).label.toLowerCase()}
          </Button>
        )}
        <Button
          variant="secondary"
          size="md"
          block
          disabled={busy}
          onClick={() => onForgot(log)}
        >
          <Icon name="clock" size={18} strokeWidth={2.2} />
          Quên dừng? Chọn số phút
        </Button>
      </div>
    );
  }

  if (state.kind === "awake" || state.kind === "none")
    return (
      <Button size="xl" block disabled={busy} onClick={() => onTimer(SLEEP)}>
        <Icon name="moon" size={22} strokeWidth={2.2} />
        Bé ngủ
      </Button>
    );

  // "overdue" and "empty": a feed is what comes next.
  const feedButton = (button: TimerButton, side: BreastSide, text: string) => (
    <Button
      size="xl"
      disabled={busy}
      className="relative"
      onClick={() => onTimer(button)}
    >
      {nextSide?.suggest === side ? (
        <>
          {text}
          <HintBadge className="-top-2 right-2">{NEXT_SIDE_LABEL}</HintBadge>
        </>
      ) : (
        text
      )}
    </Button>
  );
  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        {feedButton(LEFT, "left", "Bú trái")}
        {feedButton(RIGHT, "right", "Bú phải")}
      </div>
      {onLate && (
        <Button variant="secondary" size="md" block onClick={() => onLate()}>
          <Icon name="clock" size={18} strokeWidth={2.2} />
          Bé bú xong rồi, ghi sau
        </Button>
      )}
      {nextSide && (
        <span className="text-center text-[13px] leading-[18px] text-muted tabular-nums">
          Lần trước: {nextSide.last === "left" ? "trái" : "phải"} lúc{" "}
          {formatVnTime(new Date(nextSide.lastAt))}
        </span>
      )}
    </div>
  );
}
