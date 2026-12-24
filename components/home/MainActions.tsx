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
// row of 56 px buttons that fits what the baby is doing now. Spec 2026-12-24
// (lần 2) R24: nothing under that row but the "Lần trước" line; "Quên dừng?"
// and "Quên bấm?" are the text button beside the "Bấm giờ" title.
export function MainActions({
  state,
  busy,
  onTimer,
  onStop,
  nextSide = null,
}: {
  state: HeroState<LogRow>;
  busy: boolean;
  onTimer: (button: TimerButton) => void;
  onStop: (log: LogRow) => void;
  // Spec 2026-11-17 §5.3: which side to offer first; null shows no hint.
  nextSide?: NextSide | null;
}) {
  if (state.kind === "running") {
    const log = state.log;
    const side = (log.details as { side?: unknown } | null)?.side;
    if (log.type === "sleep")
      return (
        <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
          <Icon name="sun" size={22} strokeWidth={2.2} />
          Bé dậy
        </Button>
      );
    if (log.type === "breast")
      return (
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
      );
    return (
      <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
        Dừng {categoryOf(log.type).label.toLowerCase()}
      </Button>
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
      {nextSide && (
        <span className="text-center text-[13px] leading-[18px] text-muted tabular-nums">
          Lần trước: {nextSide.last === "left" ? "trái" : "phải"} lúc{" "}
          {formatVnTime(new Date(nextSide.lastAt))}
        </span>
      )}
    </div>
  );
}
