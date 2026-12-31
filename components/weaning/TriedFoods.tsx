import { StatusChip } from "@/components/ui/StatusChip";
import { foodGroupName } from "@/lib/content/foods";
import type { AllergenRow, BookFood, BookRow } from "@/lib/rules/triedFoods";
import { FOOD_GROUP_DOT } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-30 R51: the nine groups of common allergens, to read and not to
// tap: the name, what is known of it, and its state in words and colour.
export function AllergenList({ rows }: { rows: AllergenRow[] }) {
  return (
    <ul className="glass overflow-hidden rounded-[22px]">
      {rows.map(({ code, name, detail, chip }) => (
        <li
          key={code}
          className="flex min-h-[52px] items-center gap-3 border-b border-line px-4 py-1.5 last:border-b-0"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-base text-ink">{name}</span>
            {detail !== null && (
              <span
                className={
                  chip.tone === "danger"
                    ? "text-[13px] font-semibold text-danger"
                    : "text-[13px] text-muted"
                }
              >
                {detail}
              </span>
            )}
          </span>
          <StatusChip tone={chip.tone}>{chip.text}</StatusChip>
        </li>
      ))}
    </ul>
  );
}

// R53, §5.3: a chip reads its state without colour: "!" for a food that caused
// a reaction, "✓" for one the baby has had, nothing for the rest.
const STATE: Record<BookFood["state"], { mark: string; look: string }> = {
  reacted: { mark: "! ", look: "bg-danger-soft font-medium text-danger-ink" },
  tried: { mark: "✓ ", look: "bg-ink font-semibold text-bg" },
  untried: { mark: "", look: "glass font-medium text-ink" },
};

// Spec 2026-12-30 R53: every food by food group: how many of the row were
// tried, then a chip for each. A tap hands the key of the food over; the chip
// opens the food's popup, it is not on or off, so it has no aria-pressed.
export function BookRows({
  rows,
  onPick,
}: {
  rows: BookRow[];
  onPick: (key: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3.5">
      {rows.map(({ group, tried, foods }) => (
        <div key={group} className="flex flex-col gap-2">
          <h3 className="flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-muted">
            <span
              aria-hidden="true"
              className={cx("size-2 rounded-full", FOOD_GROUP_DOT[group])}
            />
            {/* The space is for whoever hears the line read out. */}
            {`${foodGroupName(group)} `}
            <span className="font-medium">
              {`· đã thử ${tried} trên ${foods.length} món`}
            </span>
          </h3>
          <div
            role="group"
            aria-label={foodGroupName(group)}
            className="flex flex-wrap gap-2"
          >
            {foods.map((food) => {
              const { mark, look } = STATE[food.state];
              const label = `${mark}${food.name}`;
              return (
                <button
                  key={food.key}
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onPick(food.key)}
                  className={cx(
                    "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[15px] whitespace-nowrap",
                    look,
                  )}
                >
                  {food.own ? (
                    <>
                      {/* The space is for whoever hears the name read out. */}
                      {`${label} `}
                      <span className="ml-1.5 rounded-full border border-current px-1.5 text-[11px] leading-[14px] font-semibold">
                        của nhà
                      </span>
                    </>
                  ) : (
                    label
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
