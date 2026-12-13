import { Icon } from "@/components/ui/Icon";

export const LATE_BUTTON_LABEL = "Quên bấm? Ghi sau";

// Spec 2026-12-13 R31: opens the "Ghi sau" sheet. Sits beside the "Bấm giờ"
// title on the home page and in the "+" sheet. On glass, not on the accent
// tint: accent text on the tint measured 4.22:1 on the rose page (2026-12-13).
export function LateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => onClick()}
      className="glass inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap text-accent-text transition-transform duration-[120ms] active:scale-[0.97]"
    >
      <Icon name="clock" size={16} strokeWidth={2.2} />
      {LATE_BUTTON_LABEL}
    </button>
  );
}
