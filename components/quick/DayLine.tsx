import { Icon } from "@/components/ui/Icon";
import { vnDateString } from "@/lib/rules/time";
import { dayWithDate } from "@/lib/rules/typedTime";

// Spec 2026-12-27 R12: the day of a log, small and apart from its times. It
// follows the times by itself, so "Đổi ngày" is rarely needed.
export function DayLine({
  day,
  now,
  onPick,
}: {
  // "YYYY-MM-DD", a Vietnam day.
  day: string;
  now: Date;
  onPick: (day: string) => void;
}) {
  const today = vnDateString(now);
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 px-1">
      <span className="text-[15px] leading-5 whitespace-nowrap text-muted tabular-nums">
        {`Ngày: ${dayWithDate(day, now)}`}
      </span>
      <label className="relative inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-1 text-[13px] leading-[18px] font-semibold whitespace-nowrap text-accent-text has-focus-visible:outline-2 has-focus-visible:outline-accent-text">
        <Icon name="calendar" size={15} strokeWidth={2.2} />
        Đổi ngày
        <input
          type="date"
          aria-label="Đổi ngày"
          max={today}
          // The indicator fills the field, so a click anywhere on it opens
          // the calendar on a computer too.
          className="absolute inset-0 size-full min-w-0 cursor-pointer appearance-none opacity-0 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full"
          value={day}
          onChange={(event) => {
            const next = event.target.value;
            if (next && next <= today) onPick(next);
          }}
        />
      </label>
    </div>
  );
}
