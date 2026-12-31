import Link from "next/link";
import type { ReactNode } from "react";
import { ArtIcon } from "@/components/ui/ArtIcon";
import { Icon } from "@/components/ui/Icon";
import { StatusChip } from "@/components/ui/StatusChip";
import { weaningStage } from "@/lib/content/weaning";
import { HEALTH_WEANING } from "@/lib/nav";
import {
  type WeaningChip,
  type WeaningToday,
  type WeaningWeek,
  weekChips,
} from "@/lib/rules/weaningDays";
import { CATEGORY_TINT } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-30 R84, R85: what the two cards "Ăn dặm" of the Lớn lên page
// share: one link to /an-dam, drawn like the growth card above it. On the tint
// only ink and muted text reads; the chip has a ground of its own.
export function WeaningCardFrame({
  line,
  chip = null,
  foot,
  children,
}: {
  // The line under the name; null while there is nothing to say.
  line: string | null;
  // In place of the arrow, as on the growth card.
  chip?: WeaningChip | null;
  // The last line, after a flag; null: no such line.
  foot: string | null;
  // What stands between the head and the last line.
  children?: ReactNode;
}) {
  return (
    <Link
      href={HEALTH_WEANING.href}
      className={cx(
        "flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink",
        CATEGORY_TINT[HEALTH_WEANING.color],
      )}
    >
      <span className="flex items-center gap-3">
        <ArtIcon name="solids" size={44} className="shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-base font-bold">{HEALTH_WEANING.label}</span>
          {line !== null && (
            <span className="text-[13px] leading-[18px] text-muted">
              {line}
            </span>
          )}
        </span>
        {chip ? (
          <StatusChip tone={chip.tone}>{chip.text}</StatusChip>
        ) : (
          <Icon name="chevronRight" size={18} className="text-muted" />
        )}
      </span>
      {children}
      {foot !== null && (
        <span className="flex items-start gap-2 border-t border-line pt-3 text-[13px] leading-[18px] text-ink">
          <Icon
            name="flag"
            size={16}
            strokeWidth={2.2}
            // 16 px in an 18 px line: level with the first line when the
            // text wraps onto two.
            className="mt-px shrink-0 text-accent-text"
          />
          <span>{foot}</span>
        </span>
      )}
    </Link>
  );
}

// Spec 2026-12-30 R84: the card where the phase is open.
// today, week: null while the 14-day list has not loaded.
// tried: how many foods the baby has had; null while the whole-life list has
// not loaded (R123).
export function WeaningCard({
  today,
  week,
  tried,
  ageDays,
}: {
  today: WeaningToday | null;
  week: WeaningWeek | null;
  tried: number | null;
  ageDays: number;
}) {
  const stage = weaningStage(ageDays);
  // A week with too few counted days has no numbers (R74).
  const counted = week && weekChips(week) ? week : null;
  const cells: [title: string, value: string][] = [
    ["Đủ 4 nhóm", counted ? `${counted.full}/${counted.counted} ngày` : "—"],
    [
      "Thịt, cá, trứng",
      counted ? `${counted.animal}/${counted.counted} ngày` : "—",
    ],
    ["Đã thử", tried === null ? "—" : `${tried} món`],
  ];
  return (
    <WeaningCardFrame
      line={
        today &&
        (today.meals === 0
          ? "Hôm nay chưa ghi bữa nào"
          : `Hôm nay ${today.meals} bữa`)
      }
      chip={today?.chip}
      foot={stage && `Giai đoạn ${stage.title}: ${stage.summary}.`}
    >
      <span className="grid grid-cols-3 gap-2">
        {cells.map(([title, value]) => (
          <span key={title} className="flex flex-col">
            <span className="text-xs whitespace-nowrap text-muted">
              {title}
            </span>
            <span className="text-xl leading-[26px] font-bold whitespace-nowrap tabular-nums">
              {value}
            </span>
          </span>
        ))}
      </span>
    </WeaningCardFrame>
  );
}
