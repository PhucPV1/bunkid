import { Icon } from "@/components/ui/Icon";

export const LATE_BUTTON_LABEL = "Quên bấm? Ghi sau";

// Spec 2026-12-13 R31: opens the "Ghi sau" sheet. Sits beside the "Bấm giờ"
// title in the "+" sheet (spec 2026-12-24 lần 2, R26); the home page has the
// text button below instead. On glass, not on the accent tint: accent text on
// the tint measured 4.22:1 on the rose page (2026-12-13).
export function LateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => onClick()}
      className="glass inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap text-accent-text transition-transform duration-[120ms] active:transform-[scale(0.97)]"
    >
      <Icon name="clock" size={16} strokeWidth={2.2} />
      {LATE_BUTTON_LABEL}
    </button>
  );
}

// Spec 2026-12-24 (lần 2) R25: the one "Quên…" button of the home page, a text
// button beside the "Bấm giờ" title. The caller picks its words and what it
// opens: "Quên dừng?" for the timer on the status card, else "Quên bấm?".
// It is as tall as the title beside it (18 px); its hit area is 44 px tall,
// reaching 10 px up (the gap under the main button) and 16 px down. The last
// 8 px lie over the top of two timer tiles; there the text button wins
// (z-10), so a slip opens a sheet and never starts a timer.
export function ForgotLink({
  label,
  onClick,
  disabled = false,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onClick()}
      className="relative z-10 inline-flex shrink-0 items-center gap-1 px-1 text-[13px] leading-[18px] font-semibold whitespace-nowrap text-accent-text after:absolute after:inset-x-0 after:-top-2.5 after:-bottom-4 after:content-[''] disabled:opacity-50"
    >
      <Icon name="clock" size={15} strokeWidth={2.2} />
      {label}
    </button>
  );
}
