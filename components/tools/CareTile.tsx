import Link from "next/link";
import { ArtIcon } from "@/components/ui/ArtIcon";
import { Icon } from "@/components/ui/Icon";
import type { CareItem } from "@/lib/nav";

// Spec 2026-12-24 (lần 2) R35: one tile of the Chăm sóc page. A line icon
// sits in a round chip as large as an art icon, so the names of a row start
// at the same height. A name or a line that wraps is balanced, so no word
// stands alone (browsers without text-wrap: balance just wrap).
export function CareTile({ item }: { item: CareItem }) {
  return (
    <Link
      href={item.href}
      className="glass flex min-h-28 flex-col items-start gap-1.5 rounded-3xl p-3.5 text-ink"
    >
      {"art" in item.icon ? (
        <ArtIcon name={item.icon.art} size={40} />
      ) : (
        <span className="flex size-10 items-center justify-center rounded-full bg-accent-tint text-accent-text">
          <Icon name={item.icon.line} size={20} strokeWidth={2.2} />
        </span>
      )}
      <span className="text-base leading-[21px] font-bold text-balance">
        {item.label}
      </span>
      <span className="text-[13px] leading-[18px] text-balance text-muted">
        {item.detail}
      </span>
    </Link>
  );
}
