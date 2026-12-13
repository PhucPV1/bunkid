"use client";

import { useRef, useState } from "react";
import { StepRow } from "@/components/quick/StepRow";
import { FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { useAddTimed, useStatsLogs } from "@/lib/data/logs";
import { useNow } from "@/lib/hooks/useNow";
import { statsFetchSince } from "@/lib/rules/dailyStats";
import { vnDayRange } from "@/lib/rules/days";
import type { LogLike } from "@/lib/rules/describeLog";
import { formatMinutes } from "@/lib/rules/hero";
import {
  AGO_CHIPS,
  AGO_MAX,
  agoChipLabel,
  agoStepText,
  DURATION_CHIPS,
  DURATION_LIMIT,
  initialLateState,
  LATE_MODES,
  LATE_TYPES,
  lateAgo,
  lateBlocked,
  lateCta,
  lateDuration,
  lateOverlap,
  lateReady,
  lateReducer,
  lateSave,
  lateSummary,
  lateTimes,
  OTHER_LABEL,
  overlapText,
  usualBreastMinutes,
  type LateEvent,
  type LateState,
  type LateType,
} from "@/lib/rules/lateEntry";
import { formatVnTime } from "@/lib/rules/time";
import {
  nextBreastSide,
  type BreastSide,
  type NextSide,
  type RunningLog,
} from "@/lib/rules/timer";
import { timedToast, type UndoToast } from "@/lib/rules/undo";
import type { Baby, LogRow } from "@/lib/supabase/rows";
import { CATEGORIES } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";
import { tapFeedback } from "@/lib/ui/haptics";

const SIDES: { value: BreastSide; label: string }[] = [
  { value: "left", label: "Trái" },
  { value: "right", label: "Phải" },
];
const SMALL = "text-[13px] leading-[18px] tabular-nums";
const TINT: Record<LateType, { card: string; icon: string }> = {
  breast: { card: "bg-cat-feed/15", icon: "text-cat-feed" },
  sleep: { card: "bg-cat-sleep/15", icon: "text-cat-sleep" },
};

// Spec 2026-12-13 §3.3: the app's chip colours (ChipGroup) in an even grid.
function Chip({
  on,
  label,
  onClick,
}: {
  on: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap",
        on ? "bg-ink font-semibold text-bg" : "glass font-medium text-ink",
      )}
    >
      {label}
    </button>
  );
}

// The sheet's two-way choices (type, mode, side). Chips like every other
// answer here, filled when chosen: the segmented control's chosen half hardly
// stood out on the sheet (the user, 2026-12-13). `value` null lights neither.
export function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (next: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-1.5">
      {options.map((option) => (
        <Chip
          key={option.value}
          on={option.value === value}
          label={option.label}
          onClick={() => onChange(option.value)}
        />
      ))}
    </div>
  );
}

// Spec 2026-12-13 §5.3. No hooks here: a test may call it and walk the tree.
export function LateEntrySheetView({
  state,
  usual,
  babyName,
  nextSide,
  logs,
  running,
  now,
  busy,
  error,
  onEvent,
  onSubmit,
  onClose,
}: {
  state: LateState;
  // What the baby usually takes at the breast; null when not known.
  usual: number | null;
  babyName: string;
  nextSide: NextSide | null;
  logs: LogLike[];
  running: RunningLog[];
  now: Date;
  busy: boolean;
  error: string | null;
  // Returns true when the state changed.
  onEvent: (event: LateEvent) => boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const { type, mode } = state;
  const breast = type === "breast";
  const done = mode === "done";
  const category = CATEGORIES[type];
  const duration = lateDuration(state, usual);
  const ago = lateAgo(state);
  const blocked = lateBlocked(running, type);
  const stuck = !done && blocked;
  const limit = DURATION_LIMIT[type];
  const summary = lateSummary({ state, duration, blocked, now });

  const minutes = duration.minutes;
  const overlap =
    stuck || (done && minutes === null)
      ? null
      : lateOverlap({
          logs,
          type,
          ...lateTimes({
            mode,
            durationMin: minutes ?? 0,
            agoMin: ago.minutes,
            now,
          }),
          now,
        });

  const durationQuestion = breast
    ? "Bú khoảng bao lâu?"
    : "Ngủ được khoảng bao lâu?";
  const agoQuestion = done
    ? breast
      ? "Xong lúc nào?"
      : "Dậy lúc nào?"
    : breast
      ? "Bé bắt đầu bú từ lúc nào?"
      : "Bé ngủ từ lúc nào?";
  const stepUnit = breast ? "1 phút" : "15 phút";

  return (
    <Sheet
      open
      onClose={onClose}
      title="Ghi sau"
      icon={category.icon}
      iconColor={category.token}
      dirty={state.touched}
      footer={
        <div className="flex flex-col gap-2">
          {error && (
            <p role="alert" className="text-[15px] text-danger">
              {error}
            </p>
          )}
          <Button
            block
            busy={busy}
            disabled={!lateReady({ state, duration, blocked })}
            className="min-h-14!"
            onClick={onSubmit}
          >
            {lateCta(state, now)}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pt-1">
        <Choices
          label="Ghi sau cho"
          options={LATE_TYPES}
          value={type}
          onChange={(next) => onEvent({ kind: "type", type: next })}
        />
        <Choices
          label="Xong chưa?"
          options={LATE_MODES[type]}
          value={mode}
          onChange={(next) => onEvent({ kind: "mode", mode: next })}
        />

        {breast && (
          <div className="flex flex-col gap-2">
            <span className={FIELD_LABEL}>Bên nào?</span>
            <Choices
              label="Bên nào?"
              options={SIDES}
              value={state.side}
              onChange={(next) => onEvent({ kind: "side", side: next })}
            />
            {nextSide && (
              <span className={cx(SMALL, "text-muted")}>
                Lần trước: {nextSide.last === "left" ? "trái" : "phải"} lúc{" "}
                {formatVnTime(new Date(nextSide.lastAt))}
              </span>
            )}
          </div>
        )}

        {done && (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className={FIELD_LABEL}>{durationQuestion}</span>
              {breast && usual !== null && (
                <span className={cx(SMALL, "text-muted")}>
                  {babyName} thường bú {usual} phút
                </span>
              )}
            </div>
            <div
              role="group"
              aria-label={durationQuestion}
              className={cx(
                "grid gap-1.5",
                breast ? "grid-cols-6" : "grid-cols-4",
              )}
            >
              {DURATION_CHIPS[type].map((chip) => (
                <Chip
                  key={chip.minutes}
                  on={!duration.custom && minutes === chip.minutes}
                  label={chip.label}
                  onClick={() =>
                    onEvent({ kind: "durationChip", minutes: chip.minutes })
                  }
                />
              ))}
              <Chip
                on={duration.custom}
                label={OTHER_LABEL}
                onClick={() =>
                  onEvent({ kind: "durationOther", current: minutes })
                }
              />
            </div>
            {duration.custom && minutes !== null && (
              <StepRow
                minus={{
                  label: `Bớt ${stepUnit}`,
                  disabled: minutes <= limit.min,
                  onStep: () =>
                    onEvent({
                      kind: "durationStep",
                      dir: -1,
                      current: minutes,
                    }),
                }}
                plus={{
                  label: `Thêm ${stepUnit}`,
                  disabled: minutes >= limit.max,
                  onStep: () =>
                    onEvent({ kind: "durationStep", dir: 1, current: minutes }),
                }}
              >
                <span className="text-base font-bold text-ink">
                  {formatMinutes(minutes)}
                </span>
              </StepRow>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <span className={FIELD_LABEL}>{agoQuestion}</span>
          <div
            role="group"
            aria-label={agoQuestion}
            className="grid grid-cols-3 gap-1.5"
          >
            {AGO_CHIPS.map((chip) => (
              <Chip
                key={chip}
                on={!ago.custom && ago.minutes === chip}
                label={agoChipLabel(chip, type, mode)}
                onClick={() => onEvent({ kind: "agoChip", minutes: chip })}
              />
            ))}
            <Chip
              on={ago.custom}
              label={OTHER_LABEL}
              onClick={() => onEvent({ kind: "agoOther" })}
            />
          </div>
          {ago.custom && (
            <StepRow
              minus={{
                label: "Gần bây giờ hơn 1 phút",
                disabled: ago.minutes <= 0,
                onStep: () => onEvent({ kind: "agoStep", dir: -1 }),
              }}
              plus={{
                label: "Xa bây giờ hơn 1 phút",
                disabled: ago.minutes >= AGO_MAX,
                onStep: () => onEvent({ kind: "agoStep", dir: 1 }),
              }}
            >
              <span className="text-base font-bold text-ink">
                {agoStepText(ago.minutes, type, mode)}
              </span>
              <span className={cx(SMALL, "text-muted")}>
                lúc{" "}
                {formatVnTime(
                  lateTimes({
                    mode: "going",
                    durationMin: 0,
                    agoMin: ago.minutes,
                    now,
                  }).start,
                )}
              </span>
            </StepRow>
          )}
        </div>

        {overlap && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-[18px] bg-warn-soft px-3.5 py-2.5 text-sm font-semibold text-warn-ink tabular-nums"
          >
            <Icon name="alert" size={18} className="shrink-0" />
            {overlapText(overlap)}
          </p>
        )}

        <div
          className={cx(
            "flex items-center gap-3 rounded-[22px] px-4 py-3",
            TINT[type].card,
          )}
        >
          <Icon
            name="clock"
            size={22}
            strokeWidth={2.2}
            className={cx("shrink-0", TINT[type].icon)}
          />
          <div className="flex min-w-0 flex-col tabular-nums">
            <span className="text-base font-bold text-ink">
              {summary.title}
            </span>
            <span className={cx(SMALL, "text-ink")}>{summary.sub}</span>
          </div>
        </div>
      </div>
    </Sheet>
  );
}

// Spec 2026-12-13 §5.5: the sheet with its data, state and saving.
export function LateEntrySheet({
  baby,
  userId,
  rows,
  running,
  onSaved,
  onClose,
}: {
  baby: Baby;
  userId: string;
  // The home list (72 hours): the side to suggest, overlaps, and the usual
  // length until the seven-day list has loaded.
  rows: LogRow[];
  running: RunningLog[];
  onSaved: (toast: UndoToast) => void;
  onClose: () => void;
}) {
  const now = useNow(1000);
  const add = useAddTimed(baby.id, userId);
  const week = useStatsLogs(baby.id, statsFetchSince(vnDayRange(now, 7)));
  const nextSide = nextBreastSide(rows, now);
  const [state, setState] = useState(() =>
    initialLateState(nextBreastSide(rows, new Date())?.suggest ?? null),
  );
  // A held − or + button steps faster than renders: it needs the newest state
  // and has to know at once whether a step changed anything (R12, R53).
  const latest = useRef(state);
  const [message, setMessage] = useState<string | null>(null);
  const usual = usualBreastMinutes(week.data ?? rows, now);

  function send(event: LateEvent): boolean {
    const next = lateReducer(latest.current, event);
    if (next === latest.current) return false;
    latest.current = next;
    setState(next);
    return true;
  }

  function submit() {
    // R49: the times are counted back from the moment of the press.
    const input = lateSave({
      state,
      duration: lateDuration(state, usual),
      blocked: lateBlocked(running, state.type),
      now: new Date(),
    });
    if (!input) return;
    const onError = (error: unknown) => setMessage(toVietnameseError(error));
    setMessage(null);
    const end = input.endedAt;
    if (end === null) {
      // A timer that keeps running: like pressing a timer button, no toast.
      tapFeedback();
      add.mutate(input, { onSuccess: onClose, onError });
      return;
    }
    add.mutate(input, {
      onSuccess: (id) => {
        onSaved(
          timedToast({
            id,
            type: input.type,
            details: input.details,
            start: input.startedAt,
            end,
          }),
        );
        onClose();
      },
      onError,
    });
  }

  return (
    <LateEntrySheetView
      state={state}
      usual={usual}
      babyName={baby.name}
      nextSide={nextSide}
      logs={rows}
      running={running}
      now={now}
      busy={add.isPending}
      error={message}
      onEvent={send}
      onSubmit={submit}
      onClose={onClose}
    />
  );
}
