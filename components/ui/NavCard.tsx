import Link from "next/link";
import type { NavItem } from "@/lib/nav";
import { CATEGORY_CHIP } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";
import { ArtIcon } from "./ArtIcon";
import { Icon } from "./Icon";

// Spec 2026-11-25 §3.5: a card of the Tiện ích page. Spec 2026-12-24 R34: an
// item with an art icon draws it, at 44 px, in place of the tinted round icon.
export function NavCard({ item }: { item: NavItem }) {
  return (
    <Link
      href={item.href}
      className="glass flex min-h-32 flex-col gap-1.5 rounded-[26px] p-4 text-ink"
    >
      {item.art ? (
        <ArtIcon name={item.art} size={44} />
      ) : (
        <span
          className={cx(
            "flex size-9 items-center justify-center rounded-full",
            CATEGORY_CHIP[item.color],
          )}
        >
          <Icon name={item.icon} size={18} strokeWidth={2.2} />
        </span>
      )}
      <span className="text-base font-bold">{item.label}</span>
      <span className="line-clamp-2 text-[13px] leading-[18px] text-muted">
        {item.detail}
      </span>
    </Link>
  );
}
