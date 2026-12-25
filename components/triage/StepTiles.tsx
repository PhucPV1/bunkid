import { Icon } from "@/components/ui/Icon";
import type { StepTile } from "@/lib/rules/triageSteps";
import { cx } from "@/lib/ui/cx";

// The tint lies over an opaque surface: on the page colour itself the text
// would read at 4.2:1 in two of the light themes.
const LOOK: Record<StepTile["state"], string> = {
  current: "bg-accent text-on-accent",
  some: "bg-glass-solid bg-linear-to-b from-accent-tint to-accent-tint text-accent-text",
  none: "bg-good-soft text-good-ink",
  unasked: "glass text-ink",
};

function spoken(tile: StepTile): string | undefined {
  if (tile.state === "none") return `${tile.name}: không có dấu hiệu`;
  if (tile.state === "some") return `${tile.name}: ${tile.count} dấu hiệu`;
  return undefined;
}

// Spec 2026-12-24 (lần 2) R48, R49: the groups as a grid of three columns.
// It shows where the user is and what each group holds so far, and a tile
// opens its group.
export function StepTiles({
  tiles,
  onOpen,
}: {
  tiles: StepTile[];
  onOpen: (code: string) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map((tile) => (
        <button
          key={tile.code}
          type="button"
          aria-current={tile.state === "current" ? "step" : undefined}
          aria-label={spoken(tile)}
          onClick={() => onOpen(tile.code)}
          className={cx(
            "flex h-11 min-w-0 items-center justify-center gap-[5px] rounded-full px-2 text-sm font-semibold whitespace-nowrap",
            LOOK[tile.state],
          )}
        >
          {tile.state === "none" && (
            <Icon name="check" size={15} strokeWidth={3} />
          )}
          {tile.state === "some" ? `${tile.label} · ${tile.count}` : tile.label}
        </button>
      ))}
    </div>
  );
}
