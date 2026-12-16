"use client";

import { useRef, useState, type ReactNode } from "react";
import { GridChip } from "@/components/quick/GridChip";
import { StepButton } from "@/components/quick/StepRow";
import { FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { useStatsLogs, useStopTimer } from "@/lib/data/logs";
import { useNow } from "@/lib/hooks/useNow";
import { statsFetchSince } from "@/lib/rules/dailyStats";
import { vnDayRange } from "@/lib/rules/days";
import { timerLabel } from "@/lib/rules/hero";
import { usualBreastMinutes } from "@/lib/rules/lateEntry";
import {
  agoChips,
  answerInUse,
  lengthChips,
  ranMinutes,
  stepAnswer,
  stopCard,
  stopEnd,
  stopShown,
  type MinuteChip,
  type StopAnswer,
} from "@/lib/rules/stopTime";
import { formatVnTime } from "@/lib/rules/time";
import type { TimerType } from "@/lib/rules/timerMinutes";
import type { Baby, LogRow } from "@/lib/supabase/rows";
import { categoryOf, type CategoryToken } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

const SMALL = "text-[13px] leading-[18px] tabular-nums";
const QUESTION: Record<TimerType, string> = {
  breast: "Bú được bao lâu?",
  sleep: "Ngủ được bao lâu?",
  pump: "Hút được bao lâu?",
  tummy: "Nằm sấp được bao lâu?",
};
const TINT: Partial<Record<CategoryToken, string>> = {
  "cat-feed": "bg-cat-feed/15",
  "cat-sleep": "bg-cat-sleep/15",
  "cat-pump": "bg-cat-pump/15",
  "cat-tummy": "bg-cat-tummy/15",
};

export const STOPPED_ELSEWHERE =
  "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký.";

// Spec 2026-12-16 §5.2. No hooks here: a test may call it and walk the tree.
export function StopAtSheetView({
  log,
  answer,
  touched,
  usual,
  babyName,
  now,
  running,
  busy,
  error,
  onAnswer,
  onStep,
  onSubmit,
  onClose,
}: {
  log: LogRow;
  // The answer in use: the user's, or the one chosen for them (R9).
  answer: StopAnswer | null;
  // True once the user pressed something: closing then asks first (R11).
  touched: boolean;
  // What the baby usually takes at the breast; null when not known.
  usual: number | null;
  babyName: string;
  now: Date;
  // False when the newest data no longer has this timer running (R37).
  running: boolean;
  // This sheet is saving, or has just saved.
  busy: boolean;
  error: string | null;
  onAnswer: (answer: StopAnswer) => void;
  // Returns true when the number changed.
  onStep: (dir: -1 | 1) => boolean;
  onSubmit: () => void;
  onClose: () => void;
}) {
  const type = log.type as TimerType;
  const startedAt = new Date(log.started_at);
  const category = categoryOf(log.type);
  const ran = ranMinutes(startedAt, now);
  const shown = answer && stopShown(answer, startedAt, now);
  const card = stopCard({ type, answer, startedAt, now });
  const gone = !running && !busy;
  const agoQuestion =
    type === "sleep" ? "Hoặc dậy lúc nào?" : "Hoặc xong lúc nào?";

  const row = (
    question: string,
    chips: MinuteChip[],
    by: StopAnswer["by"],
    columns: string,
    side?: ReactNode,
  ) => (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className={FIELD_LABEL}>{question}</span>
        {side}
      </div>
      <div
        role="group"
        aria-label={question}
        className={cx("grid gap-1.5", columns)}
      >
        {chips.map((chip) => (
          <GridChip
            key={chip.minutes}
            on={chip.on}
            label={chip.label}
            disabled={chip.disabled}
            onClick={() => onAnswer({ by, minutes: chip.minutes })}
          />
        ))}
      </div>
    </div>
  );

  return (
    <Sheet
      open
      onClose={onClose}
      title="Quên dừng?"
      icon={category.icon}
      iconColor={category.token}
      dirty={touched}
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
            disabled={answer === null || gone}
            className="min-h-14!"
            onClick={onSubmit}
          >
            Lưu
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pt-1">
        <p className="text-[15px] leading-5 text-muted tabular-nums">
          {`${timerLabel(log)}, bắt đầu lúc ${formatVnTime(startedAt)}`}
        </p>
        {row(
          QUESTION[type],
          lengthChips(type, shown, ran),
          "length",
          type === "sleep" ? "grid-cols-4" : "grid-cols-5",
          type === "breast" && usual !== null && (
            <span className={cx(SMALL, "text-muted")}>
              {`${babyName} thường bú ${usual} phút`}
            </span>
          ),
        )}
        {row(agoQuestion, agoChips(type, shown, ran), "ago", "grid-cols-3")}
        <div
          className={cx(
            "flex items-center justify-between gap-2 rounded-[26px] p-3",
            TINT[category.token],
          )}
        >
          <StepButton
            glyph="−"
            side={{
              label: "Bớt 1 phút",
              disabled: stepAnswer(shown, -1, ran) === null,
              onStep: () => onStep(-1),
            }}
          />
          <div className="flex min-w-0 flex-col items-center text-center text-ink tabular-nums">
            <span className="text-[17px] leading-[22px] font-bold">
              {card.title}
            </span>
            {card.lines.map((line) => (
              <span key={line} className={SMALL}>
                {line}
              </span>
            ))}
          </div>
          <StepButton
            glyph="+"
            side={{
              label: "Thêm 1 phút",
              disabled: stepAnswer(shown, 1, ran) === null,
              onStep: () => onStep(1),
            }}
          />
        </div>
        {gone && (
          <p
            role="status"
            className="flex items-center gap-2 rounded-[18px] bg-warn-soft px-3.5 py-2.5 text-sm font-semibold text-warn-ink"
          >
            <Icon name="alert" size={18} className="shrink-0" />
            {STOPPED_ELSEWHERE}
          </p>
        )}
      </div>
    </Sheet>
  );
}

// Spec 2026-12-16 §5.2: the sheet with its data, answer and saving.
export function StopAtSheet({
  log,
  baby,
  userId,
  rows,
  onStopped,
  onClose,
}: {
  // The timer as it was when the sheet opened.
  log: LogRow;
  baby: Baby;
  userId: string;
  // The home list (72 hours): whether the timer still runs, and the usual
  // length until the seven-day list has loaded.
  rows: LogRow[];
  onStopped: (log: LogRow, endedAt: Date) => void;
  onClose: () => void;
}) {
  const now = useNow(1000);
  // Its own mutation, so an error shows here and not on the home page (R39).
  const stop = useStopTimer(baby.id, userId);
  const breast = log.type === "breast";
  const week = useStatsLogs(
    baby.id,
    statsFetchSince(vnDayRange(now, 7)),
    breast,
  );
  const usual = breast ? usualBreastMinutes(week.data ?? rows, now) : null;
  const [chosen, setChosen] = useState<StopAnswer | null>(null);
  // A held − or + steps faster than renders, so it reads the newest answer.
  const latest = useRef(chosen);
  // The newest copy: another phone may have moved the start meanwhile.
  const timer = rows.find((row) => row.id === log.id) ?? log;
  const startedAt = new Date(timer.started_at);

  const inUse = (touched: StopAnswer | null, at: Date) =>
    answerInUse({
      chosen: touched,
      type: timer.type as TimerType,
      usual,
      ran: ranMinutes(startedAt, at),
    });

  function choose(answer: StopAnswer) {
    latest.current = answer;
    setChosen(answer);
  }

  function step(dir: -1 | 1): boolean {
    const at = new Date();
    const answer = inUse(latest.current, at);
    const next = stepAnswer(
      answer && stopShown(answer, startedAt, at),
      dir,
      ranMinutes(startedAt, at),
    );
    if (!next) return false;
    choose(next);
    return true;
  }

  function submit() {
    // R18: counted from the moment of the press.
    const at = new Date();
    const answer = inUse(latest.current, at);
    if (!answer) return;
    const endedAt = stopEnd(answer, startedAt, at);
    stop.mutate(
      { id: timer.id, endedAt },
      {
        onSuccess: () => {
          onClose();
          onStopped(timer, endedAt);
        },
      },
    );
  }

  return (
    <StopAtSheetView
      log={timer}
      answer={inUse(chosen, now)}
      touched={chosen !== null}
      usual={usual}
      babyName={baby.name}
      now={now}
      running={rows.includes(timer) && timer.ended_at === null}
      busy={stop.isPending || stop.isSuccess}
      error={stop.error ? toVietnameseError(stop.error) : null}
      onAnswer={choose}
      onStep={step}
      onSubmit={submit}
      onClose={onClose}
    />
  );
}
