import { Fragment, type ReactNode } from "react";
import { PendingMark } from "@/components/sync/PendingMark";
import { ArtIcon } from "@/components/ui/ArtIcon";
import { Glass } from "@/components/ui/Glass";
import { Icon } from "@/components/ui/Icon";
import {
  clockParts,
  formatMinutes,
  runningLabel,
  type HeroState,
} from "@/lib/rules/hero";
import type { StatusTile } from "@/lib/rules/status";
import { formatVnTime } from "@/lib/rules/time";
import type { LogRow } from "@/lib/supabase/rows";
import { CATEGORY_CHIP, CATEGORY_RING, categoryOf } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// The label gives way to the age chip beside it: it is cut, never the chip.
const LABEL =
  "min-w-0 flex-1 truncate text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";
const BIG = "tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
// Spec 2026-12-24 (lần 2) R12: the digits of the running clock, and the unit
// letter after them. leading-none keeps the smaller letter from making the
// 44 px line taller; the margins are those of the drawing the user chose.
const BIG_40 = "text-[40px] leading-[44px] font-bold";
const UNIT = "mr-0.5 ml-px text-[22px] leading-none font-semibold";
const BIG_32 = "text-[32px] leading-[38px] font-semibold";
const SUB =
  "text-[13px] leading-[18px] whitespace-nowrap text-muted tabular-nums";
// Spec 2026-12-24 R22.
const AGE =
  "shrink-0 rounded-full bg-cat-sleep/12 px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-cat-sleep";
const TONE: Record<StatusTile["tone"], string> = {
  good: "text-good",
  warn: "text-warn",
  muted: "text-muted",
};
const MINUTE_MS = 60_000;

// A 56 px circle, then three lines of text; the age chip ends the first line.
function stateRow(parts: {
  circle: string;
  icon: ReactNode;
  label: string;
  labelTone: string;
  big: ReactNode;
  bigSize: string;
  sub: ReactNode;
  age: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={cx(
          "flex size-14 shrink-0 items-center justify-center rounded-full",
          parts.circle,
        )}
      >
        {parts.icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2">
          <span className={cx(LABEL, parts.labelTone)}>{parts.label}</span>
          <span className={AGE}>{parts.age}</span>
        </span>
        <span className={cx(parts.bigSize, BIG)}>{parts.big}</span>
        {parts.sub}
      </div>
    </div>
  );
}

// Spec 2026-12-24 R21–R23: what the baby is doing now, then the next feed,
// the last feed and the last diaper. No button lives in this card; the main
// buttons sit under it (MainActions).
export function StatusCardView({
  state,
  now,
  who,
  pending,
  age,
  tiles,
  vitaminD,
}: {
  state: HeroState<LogRow>;
  now: Date;
  // Who started the running timer; unused in the other states.
  who: string;
  pending: boolean;
  // formatAgeVi of the baby.
  age: string;
  // null until the logs are known: the three columns are not drawn.
  tiles: StatusTile[] | null;
  // The time of today's Vitamin D, once logged.
  vitaminD: string | null;
}) {
  let row: ReactNode = null;
  if (state.kind === "running") {
    const log = state.log;
    const category = categoryOf(log.type);
    const clock = clockParts(now.getTime() - Date.parse(log.started_at));
    row = stateRow({
      circle: cx(CATEGORY_CHIP[category.token], CATEGORY_RING[category.token]),
      icon: <ArtIcon name={category.art} size={36} />,
      label: runningLabel(log),
      labelTone: "text-muted",
      // "21p 30s": the space between two parts is the unit letter's own, so
      // it is as narrow as the letter (4 px, 6 px with the margin).
      big: clock.map((part, index) => (
        <Fragment key={part.unit}>
          {part.value}
          <span className={UNIT}>
            {index < clock.length - 1 ? `${part.unit} ` : part.unit}
          </span>
        </Fragment>
      )),
      bigSize: BIG_40,
      sub: (
        <span className={cx("flex items-center gap-1", SUB)}>
          <span className="truncate">{who}</span>
          <span className="shrink-0">
            bấm lúc {formatVnTime(new Date(log.started_at))}
          </span>
          <PendingMark pending={pending} />
        </span>
      ),
      age,
    });
  } else if (state.kind === "overdue") {
    row = stateRow({
      circle: "bg-warn-soft text-warn-ink",
      icon: <Icon name="clock" size={24} strokeWidth={2.2} />,
      label: "Trễ cữ bú",
      labelTone: "text-warn",
      big: formatMinutes(state.lateMinutes),
      bigSize: BIG_32,
      sub: <span className={SUB}>Dự kiến lúc {formatVnTime(state.due)}</span>,
      age,
    });
  } else if (state.kind === "awake") {
    const awake = now.getTime() - state.since.getTime();
    row = stateRow({
      circle: CATEGORY_CHIP["cat-sleep"],
      icon: <Icon name="sun" size={24} strokeWidth={2.2} />,
      label: "Đang thức",
      labelTone: "text-muted",
      big: formatMinutes(Math.max(0, Math.floor(awake / MINUTE_MS))),
      bigSize: BIG_32,
      sub: <span className={SUB}>từ {formatVnTime(state.since)}</span>,
      age,
    });
  } else if (state.kind === "empty") {
    row = (
      <span className="text-[17px] leading-[22px] font-semibold text-ink">
        Chưa có cữ bú nào gần đây
      </span>
    );
  }
  // "empty" and "none" have no label line for the chip to end.
  const lone = state.kind === "empty" || state.kind === "none";

  return (
    <Glass
      strong
      as="section"
      radius="hero"
      className={cx(
        "flex flex-col gap-2.5 p-4 shadow-[0_10px_40px_rgb(0_0_0/0.10)] in-data-[theme=dark]:shadow-[0_10px_40px_rgb(0_0_0/0.40)] in-data-[theme=night]:shadow-none",
        state.kind === "overdue" && "border-warn!",
      )}
    >
      {lone && (
        <div className="flex justify-end">
          <span className={AGE}>{age}</span>
        </div>
      )}
      {row}
      {row && tiles && <div className="h-px bg-line" />}
      {tiles && (
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((tile) => (
            <div key={tile.label} className="flex min-w-0 flex-col">
              <span className="text-xs leading-4 whitespace-nowrap text-muted">
                {tile.label}
              </span>
              <span className="text-xl leading-[26px] font-bold whitespace-nowrap text-ink tabular-nums">
                {tile.value}
              </span>
              <span
                className={cx(
                  "text-xs leading-4 font-semibold whitespace-nowrap",
                  TONE[tile.tone],
                )}
              >
                {tile.note}
              </span>
            </div>
          ))}
        </div>
      )}
      {tiles && vitaminD && (
        <p className="text-[13px] leading-[18px] text-muted">
          Vitamin D đã uống {vitaminD}
        </p>
      )}
    </Glass>
  );
}
