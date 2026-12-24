import { ArtIcon } from "@/components/ui/ArtIcon";
import { Icon } from "@/components/ui/Icon";
import type { InstantType } from "@/lib/rules/quickEntry";
import { CATEGORIES, CATEGORY_CHIP } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";
import { GROUP_LABEL } from "./sectionTitle";

const INSTANTS: { type: InstantType; label: string }[] = [
  { type: "diaper", label: "Thay tã" },
  { type: "bottle", label: "Bú bình" },
  { type: "medicine", label: "Thuốc" },
  { type: "bath", label: "Tắm" },
];

const BUTTON =
  "flex flex-col items-center gap-1.5 transition-transform duration-[120ms] active:scale-[0.97]";
// Spec 2026-12-24 R10: 58 px tiles with 20 px corners.
const TILE = "flex size-[58px] items-center justify-center rounded-[20px]";
const LABEL = "text-xs leading-4 font-medium text-ink";

// Spec 2026-11-19 §3.4: one row of five buttons, sized like the timer row.
// Spec 2026-12-24 R10: each log type shows its art icon on its tint.
export function QuickLogGrid({
  onInstant,
  onMore,
}: {
  onInstant: (type: InstantType) => void;
  // "Khác": opens the "+" sheet for what has no button here.
  onMore: () => void;
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className={GROUP_LABEL}>Ghi nhanh</h2>
      <div className="grid grid-cols-5 gap-1">
        {INSTANTS.map(({ type, label }) => (
          <button
            key={type}
            type="button"
            onClick={() => onInstant(type)}
            className={BUTTON}
          >
            <span className={cx(TILE, CATEGORY_CHIP[CATEGORIES[type].token])}>
              <ArtIcon name={CATEGORIES[type].art} size={38} />
            </span>
            <span className={LABEL}>{label}</span>
          </button>
        ))}
        <button type="button" onClick={() => onMore()} className={BUTTON}>
          <span className={cx(TILE, "bg-muted/15 text-ink")}>
            <Icon name="more" size={24} strokeWidth={3} />
          </span>
          <span className={LABEL}>Khác</span>
        </button>
      </div>
    </section>
  );
}
