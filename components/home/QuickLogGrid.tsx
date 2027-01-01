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
// Spec 2026-12-30 R30: where the phase of Ăn dặm is open, Ăn dặm is the third.
const WITH_SOLIDS: typeof INSTANTS = [
  ...INSTANTS.slice(0, 2),
  { type: "solids", label: "Ăn dặm" },
  ...INSTANTS.slice(2),
];

const BUTTON =
  "flex flex-col items-center gap-1 transition-transform duration-[120ms] active:transform-[scale(0.97)]";
// Spec 2026-12-24 R10: 58 px tiles with 20 px corners.
const TILE = "flex size-[58px] items-center justify-center rounded-[20px]";
// Spec 2026-12-30 R30: six to a row are 52 px tiles with 18 px corners. Each
// class is written out in full so Tailwind sees it.
const TILE_OF_SIX =
  "flex size-[52px] items-center justify-center rounded-[18px]";
const LABEL = "text-xs leading-4 font-medium text-ink";

// Spec 2026-11-19 §3.4: one row of five buttons, sized like the timer row.
// Spec 2026-12-24 R10: each log type shows its art icon on its tint.
// Spec 2026-12-30 R30: six smaller ones where the phase of Ăn dặm is open. The
// phase comes as a prop: this component has no hook (tests call it as a plain
// function).
export function QuickLogGrid({
  onInstant,
  onMore,
  solids = false,
}: {
  onInstant: (type: InstantType) => void;
  // "Khác": opens the "+" sheet for what has no button here.
  onMore: () => void;
  // true: six tiles, Ăn dặm third (R30). Otherwise the five tiles as before.
  solids?: boolean;
}) {
  const tile = solids ? TILE_OF_SIX : TILE;
  return (
    <section className="flex flex-col gap-2">
      <h2 className={GROUP_LABEL}>Ghi nhanh</h2>
      <div
        className={solids ? "grid grid-cols-6 gap-1" : "grid grid-cols-5 gap-1"}
      >
        {(solids ? WITH_SOLIDS : INSTANTS).map(({ type, label }) => (
          <button
            key={type}
            type="button"
            onClick={() => onInstant(type)}
            className={BUTTON}
          >
            <span className={cx(tile, CATEGORY_CHIP[CATEGORIES[type].token])}>
              <ArtIcon name={CATEGORIES[type].art} size={solids ? 34 : 38} />
            </span>
            <span className={LABEL}>{label}</span>
          </button>
        ))}
        <button type="button" onClick={() => onMore()} className={BUTTON}>
          <span className={cx(tile, "bg-muted/15 text-ink")}>
            <Icon name="more" size={24} strokeWidth={3} />
          </span>
          <span className={LABEL}>Khác</span>
        </button>
      </div>
    </section>
  );
}
