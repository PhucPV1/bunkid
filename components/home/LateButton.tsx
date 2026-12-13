import { Icon } from "@/components/ui/Icon";

export const LATE_BUTTON_LABEL = "Quên bấm? Ghi sau";

// Spec 2026-12-13 R31: opens the "Ghi sau" sheet. Sits beside the "Bấm giờ"
// title on the home page and in the "+" sheet.
export function LateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => onClick()}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent-tint px-3.5 text-sm font-semibold whitespace-nowrap text-accent-text transition-transform duration-[120ms] active:scale-[0.97]"
    >
      <Icon name="clock" size={16} strokeWidth={2.2} />
      {LATE_BUTTON_LABEL}
    </button>
  );
}
