import { cx } from "@/lib/ui/cx";

// Spec 2026-12-13 §3.3, 2026-12-16 §3.3: the app's chip colours (ChipGroup) in
// an even grid, for "how long" and "how long ago".
export function GridChip({
  on,
  label,
  disabled,
  onClick,
}: {
  on: boolean;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap",
        on ? "bg-ink font-semibold text-bg" : "glass font-medium text-ink",
        disabled && "opacity-40",
      )}
    >
      {label}
    </button>
  );
}
