import { ArtIcon } from "@/components/ui/ArtIcon";
import { Icon } from "@/components/ui/Icon";
import { formatDueDate } from "@/lib/rules/vaccineForm";
import { nextDoseLabel, type ScheduleItem } from "@/lib/rules/vaccines";
import { CATEGORY_TINT } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

const LABEL =
  "text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";

// Spec 2026-12-24 R90, R91: the dose to deal with first, and how far the
// family is through the schedule. `next` is null during setup and when no
// dose is left; `today` is a Vietnam day. `complete` says the schedule is
// done: every counted dose is given and nothing is left to set up or choose.
// The label is in ink unless the dose is overdue: a category colour on its
// own tint is too faint in some themes.
export function VaccineSummaryCard({
  next,
  today,
  progress,
  complete,
  onOpen,
}: {
  next: ScheduleItem | null;
  today: string;
  progress: { done: number; total: number };
  complete: boolean;
  onOpen: (item: ScheduleItem) => void;
}) {
  const { done, total } = progress;
  if (total === 0) return null;
  const label = next ? nextDoseLabel(next, today) : null;
  return (
    <div
      className={cx(
        "flex flex-col gap-3.5 rounded-[28px] border p-4 text-ink",
        label?.overdue ? "border-warn" : "border-edge",
        CATEGORY_TINT["cat-temp"],
      )}
    >
      {next && label ? (
        <button
          type="button"
          onClick={() => onOpen(next)}
          className="flex w-full items-center gap-3 text-left"
        >
          <ArtIcon name="vaccine" size={48} className="shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cx(LABEL, label.overdue && "text-warn")}>
              {label.text}
            </span>
            <span className="text-xl leading-[26px] font-bold">
              {next.dose.name}
            </span>
            <span className="text-[13px] leading-[18px] text-muted">
              Hẹn {formatDueDate(next.due)} ·{" "}
              {next.dose.program === "tcmr" ? "Tiêm chủng mở rộng" : "Dịch vụ"}
            </span>
          </span>
          <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
        </button>
      ) : (
        complete && (
          <p className="text-base font-semibold">
            Đã tiêm đủ các mũi trong lịch
          </p>
        )
      )}
      <div className="flex flex-col gap-2">
        <p className="text-[13px] text-muted">
          <span className="text-[28px] leading-8 font-bold text-ink tabular-nums">
            {done}
          </span>{" "}
          / {total} mũi đã tiêm
        </p>
        <div
          role="img"
          aria-label={`Đã tiêm ${done} trên ${total} mũi`}
          className="h-2.5 overflow-hidden rounded-full bg-glass-solid/60"
        >
          <div
            className="h-full rounded-full bg-cat-temp"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
