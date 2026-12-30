import { PendingMark } from "@/components/sync/PendingMark";
import { ArtIcon } from "@/components/ui/ArtIcon";
import { Glass } from "@/components/ui/Glass";
import { Icon } from "@/components/ui/Icon";
import {
  type DayPeriodKey,
  type OpenDayPeriod,
  type OpenPeriodDay,
  periodListId,
} from "@/lib/rules/dayPeriods";
import { vnDayLabel } from "@/lib/rules/days";
import { describeLog } from "@/lib/rules/describeLog";
import { logTimeText } from "@/lib/rules/history";
import { mealDetails, type LogType } from "@/lib/rules/logDetails";
import { mealLine, type MealLine } from "@/lib/rules/meal";
import { vnDateString } from "@/lib/rules/time";
import { isLearningDay } from "@/lib/rules/weaningHistory";
import type { LogRow } from "@/lib/supabase/rows";
import { CATEGORIES, CATEGORY_CHIP } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

type RowProps = {
  now: Date;
  nameOf: (userId: string) => string;
  pending: Set<string>;
  onOpen: (log: LogRow) => void;
  weaningOpen: boolean;
  learningFrom: string | null;
};

// Spec 2026-12-30 R42: the second line of a meal with foods, where the phase
// of Ăn dặm is open. Each meal is judged by its own day; while the day the
// learning days start on is not known, no meal is said to lack anything.
function mealLineOf(
  log: LogRow,
  { weaningOpen, learningFrom }: RowProps,
): MealLine | null {
  if (!weaningOpen || log.type !== "solids") return null;
  const meal = mealDetails(log.details);
  if (!meal) return null;
  return mealLine(
    meal,
    learningFrom === null
      ? null
      : isLearningDay(vnDateString(new Date(log.started_at)), learningFrom),
  );
}

const capitalised = (text: string) =>
  text.charAt(0).toLocaleUpperCase("vi") + text.slice(1);

// One log as a tappable row. A plain function, not a component, so tests that
// walk the returned tree see its button.
function logRow(log: LogRow, row: RowProps) {
  const { now, nameOf, pending, onOpen } = row;
  const category = CATEGORIES[log.type as LogType];
  const line = mealLineOf(log, row);
  return (
    <button
      type="button"
      onClick={() => onOpen(log)}
      className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left"
    >
      {category && (
        <span
          className={cx(
            "flex size-[34px] shrink-0 items-center justify-center rounded-full",
            CATEGORY_CHIP[category.token],
          )}
        >
          <ArtIcon name={category.art} size={22} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base font-medium text-ink">
          {describeLog(log, now)} <PendingMark pending={pending.has(log.id)} />
        </span>
        {/* The row is a button: inline elements only. The line may wrap. */}
        {line && (
          <span className="text-[13px] leading-[18px]">
            {line.verdict && (
              <span
                className={cx(
                  "font-medium",
                  line.verdict.tone === "good" ? "text-good" : "text-warn",
                )}
              >
                {line.verdict.tone === "good" && (
                  <Icon
                    name="check"
                    size={14}
                    strokeWidth={3}
                    className="mr-1 inline-block"
                  />
                )}
                {line.verdict.text}
              </span>
            )}
            {line.fresh && (
              <span className="text-muted">
                {line.verdict ? ` · ${line.fresh}` : capitalised(line.fresh)}
              </span>
            )}
          </span>
        )}
        {log.note && (
          <span className="truncate text-[13px] text-muted">{log.note}</span>
        )}
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className="text-[15px] font-semibold text-ink tabular-nums">
          {logTimeText(log)}
        </span>
        <span className="text-xs text-muted">{nameOf(log.created_by)}</span>
      </span>
    </button>
  );
}

const PERIOD_ROW = "flex min-h-[52px] w-full items-center gap-2.5 px-4 py-2";
const PERIOD_LABEL = "shrink-0 whitespace-nowrap text-base font-bold";
const PERIOD_SUMMARY =
  "min-w-0 flex-1 text-right text-[13px] text-muted tabular-nums";

// Spec 2026-11-27 (Nhật ký theo buổi) §4.1–§4.3: one period of a day.
function periodItem(
  day: string,
  period: OpenDayPeriod<LogRow>,
  row: RowProps,
  onToggle: (day: string, key: DayPeriodKey, open: boolean) => void,
) {
  if (period.kind !== "logs")
    return (
      <li
        key={period.key}
        className={cx(PERIOD_ROW, "border-b border-line last:border-b-0")}
      >
        <span
          className={cx(
            PERIOD_LABEL,
            period.kind === "empty" ? "text-muted" : "text-ink",
          )}
        >
          {period.label}
        </span>
        <span className={PERIOD_SUMMARY}>
          {period.kind === "empty" ? "Không có bản ghi" : period.summary}
        </span>
      </li>
    );
  const id = periodListId(day, period.key);
  return (
    <li key={period.key} className="border-b border-line last:border-b-0">
      <button
        type="button"
        aria-expanded={period.open}
        aria-controls={period.open ? id : undefined}
        onClick={() => onToggle(day, period.key, !period.open)}
        // At night bg-line at full strength leaves the muted summary under
        // 4.5:1; 70% of it keeps 4.58:1 on glass over the page background.
        className={cx(
          PERIOD_ROW,
          "bg-line text-left in-data-[theme=night]:bg-line/70",
        )}
      >
        <span className={cx(PERIOD_LABEL, "text-ink")}>{period.label}</span>
        <span className={PERIOD_SUMMARY}>{period.summary}</span>
        {!period.open && (
          <PendingMark
            pending={period.logs.some((log) => row.pending.has(log.id))}
          />
        )}
        <Icon
          name={period.open ? "chevronUp" : "chevronDown"}
          size={18}
          className="shrink-0"
        />
      </button>
      {period.open && (
        <ul id={id}>
          {period.logs.map((log) => (
            <li key={log.id} className="border-t border-line">
              {logRow(log, row)}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

// Spec §9 Nhật ký: one glass list per VN day; spec 2026-11-27 (Nhật ký theo
// buổi): the day's symptom rows, then its periods. No hook here: the phase of
// Ăn dặm comes as props (tests call this as a plain function).
export function HistoryList({
  groups,
  now,
  nameOf,
  pending,
  onOpen,
  onToggle,
  weaningOpen = false,
  learningFrom = null,
}: {
  groups: OpenPeriodDay<LogRow>[];
  now: Date;
  nameOf: (userId: string) => string;
  pending: Set<string>;
  onOpen: (log: LogRow) => void;
  onToggle: (day: string, key: DayPeriodKey, open: boolean) => void;
  // Spec 2026-12-30 R42: the second line of a meal with foods is drawn only
  // when this is true.
  weaningOpen?: boolean;
  // The Vietnam day ("YYYY-MM-DD") the learning days start on; null when it
  // is not known.
  learningFrom?: string | null;
}) {
  const row: RowProps = {
    now,
    nameOf,
    pending,
    onOpen,
    weaningOpen,
    learningFrom,
  };
  return (
    <>
      {groups.map((group) => (
        // Days below the screen skip layout and paint until scrolled near.
        <section
          key={group.day}
          className="flex flex-col gap-2.5 [contain-intrinsic-size:auto_1400px] [content-visibility:auto]"
        >
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2 className="text-xl leading-[26px] font-bold text-ink">
              {vnDayLabel(group.day, now)}
            </h2>
            <span className="text-[13px] text-muted tabular-nums">
              {group.summary}
            </span>
          </div>
          <Glass as="ul" className="overflow-hidden">
            {group.symptoms.map((log) => (
              <li key={log.id} className="border-b border-line last:border-b-0">
                {logRow(log, row)}
              </li>
            ))}
            {group.periods.map((period) =>
              periodItem(group.day, period, row, onToggle),
            )}
          </Glass>
        </section>
      ))}
    </>
  );
}
