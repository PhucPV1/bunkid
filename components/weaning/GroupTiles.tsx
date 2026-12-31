import { foodGroupName } from "@/lib/content/foods";
import { FOOD_GROUPS, type FoodGroup } from "@/lib/rules/weaning";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-30 R35, R90: four tiles in a row say which food groups there
// are: a group that is there is ticked, a missing one has a dashed border, so
// neither reads by colour alone.
export function GroupTiles({ present }: { present: readonly FoodGroup[] }) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {FOOD_GROUPS.map((group) => {
        const has = present.includes(group);
        return (
          <span
            key={group}
            className={cx(
              "flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap",
              has
                ? "bg-good-soft font-semibold text-good-ink"
                : "border border-dashed border-muted font-medium text-muted",
            )}
          >
            {has ? `✓ ${foodGroupName(group)}` : foodGroupName(group)}
          </span>
        );
      })}
    </div>
  );
}
