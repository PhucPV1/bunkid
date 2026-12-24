import Link from "next/link";
import { ArtIcon } from "@/components/ui/ArtIcon";
import { Icon } from "@/components/ui/Icon";
import type { GrowTileItem } from "@/lib/nav";
import type { TileContent } from "@/lib/rules/exploreCards";
import { CATEGORY_TINT } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-24 R44: one tile of the Lớn lên page. The name is drawn in the
// ink colour: a category colour on its own tint is too faint in some themes.
export function GrowTile({
  item,
  content,
}: {
  item: GrowTileItem;
  content: TileContent;
}) {
  return (
    <Link
      href={item.href}
      className={cx(
        "flex min-h-[140px] flex-col rounded-[26px] border border-edge px-4 py-3.5 text-ink",
        CATEGORY_TINT[item.color],
      )}
    >
      <span className="flex items-start justify-between">
        <ArtIcon name={item.art} size={44} />
        <Icon name="chevronRight" size={18} className="text-muted" />
      </span>
      <span className="mt-2 text-[15px] leading-5 font-bold">{item.label}</span>
      <span className="text-[28px] leading-8 font-bold tabular-nums">
        {content.value}
        {content.unit && (
          <span className="ml-1 text-[15px] font-semibold text-muted">
            {content.unit}
          </span>
        )}
      </span>
      <span
        className={cx(
          "line-clamp-2 text-[13px] leading-[18px]",
          content.warn ? "font-semibold text-warn" : "text-muted",
        )}
      >
        {content.note}
      </span>
    </Link>
  );
}
