// Spec 2026-12-27 R10: a time of day by itself. A tap opens the phone's hour
// and minute wheel; the calendar of a "datetime-local" field, where a slip
// changed the day, is gone. The day has its own small line (DayLine).
export function ClockInput({
  value,
  onChange,
  "aria-label": ariaLabel,
}: {
  // "HH:mm", or "" while empty.
  value: string;
  onChange: (time: string) => void;
  // For a field without a visible label.
  "aria-label"?: string;
}) {
  return (
    <input
      type="time"
      aria-label={ariaLabel}
      // appearance-none and min-w-0: on iOS the field is else as wide as it
      // likes, and two do not fit side by side. block: the browser's own flex
      // box would leave the time at the left. 26 px: "12:48 PM" fits half of a
      // 375 px phone. The line and its padding make up the 60 px.
      className="glass block min-h-[60px] w-full min-w-0 appearance-none rounded-[18px] px-2 py-[13px] text-center text-[26px] leading-8 font-bold text-ink tabular-nums [&::-webkit-date-and-time-value]:m-0"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
