import { Icon } from "./Icon";

// Spec 2026-12-24 R63: the "add" button of a page header, with its word.
export function AddPill({
  label,
  "aria-label": ariaLabel,
  onClick,
}: {
  label: string;
  "aria-label": string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-accent px-4 text-[15px] font-semibold text-on-accent"
    >
      <Icon name="plus" size={18} strokeWidth={2.4} />
      {label}
    </button>
  );
}
