import Link from "next/link";
import { ArtIcon } from "@/components/ui/ArtIcon";
import { StatusChip } from "@/components/ui/StatusChip";
import type { WeaningToday } from "@/lib/rules/weaningDays";
import { CATEGORY_CHIP } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";
import { GroupTiles } from "./GroupTiles";

const CARD = "glass flex flex-col gap-3 rounded-[26px] p-4";

// Spec 2026-12-30 R90–R93: the card "Ăn dặm hôm nay": how many meals there
// were, which food groups they had, and what the next one should have. With
// href (Hôm nay) the whole card is one link; without (the page Ăn dặm) there
// is nothing to tap.
export function WeaningTodayCard({
  today,
  href,
}: {
  today: WeaningToday;
  href?: string;
}) {
  const content = (
    <>
      <div className="flex items-center gap-3">
        <span
          className={cx(
            "flex size-11 shrink-0 items-center justify-center rounded-full",
            CATEGORY_CHIP["cat-solids"],
          )}
        >
          <ArtIcon name="solids" size={28} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="text-base leading-[22px] font-bold text-ink">
            Ăn dặm hôm nay
          </h2>
          <p className="text-[13px] leading-[18px] text-muted">{today.line}</p>
        </div>
        {today.chip && (
          <StatusChip tone={today.chip.tone}>{today.chip.text}</StatusChip>
        )}
      </div>
      <GroupTiles present={today.groups} />
      {today.note && (
        <p className="text-[13px] leading-[18px] text-ink">{today.note}</p>
      )}
    </>
  );
  return href === undefined ? (
    <section className={CARD}>{content}</section>
  ) : (
    <Link href={href} className={CARD}>
      {content}
    </Link>
  );
}
