"use client";

import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { useScrolledPast } from "@/lib/hooks/useScrolledPast";
import { cx } from "@/lib/ui/cx";
import { SyncNoticeSlot, SyncPillSlot } from "@/components/sync/SyncSlot";
import { Icon } from "./Icon";

export const COMPACT_AFTER_PX = 40;

type HeaderProps = {
  title: string;
  // Spec 2026-12-24 R35: a line under the large title. The compact bar never
  // shows it.
  subtitle?: string;
  back?: { href: string; label: string };
  action?: ReactNode;
};

// Spec 2026-12-24 (lần 2) R29 and R30: `pill` draws "n mục chờ đồng bộ" in
// the head of the page, where it takes no row of its own. With a back button
// it is at the right end of that button's row. Without one it is at the right
// end of the title row; beside a button of that row it is `short` (the clock
// and the number), 8 px to the button's left.
export function PageHeaderView({
  title,
  subtitle,
  back,
  action,
  compact,
  pill: Pill,
}: HeaderProps & {
  compact: boolean;
  pill?: ComponentType<{ short?: boolean }>;
}) {
  return (
    <>
      <div
        aria-hidden={!compact}
        className={cx(
          "glass-strong fixed inset-x-0 top-0 z-10 flex h-[calc(env(safe-area-inset-top)+44px)] items-end justify-center rounded-none border-x-0! border-t-0! pb-2.5 transition-opacity duration-[160ms] print:hidden",
          compact ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <span className="text-[17px] font-semibold text-ink">{title}</span>
      </div>
      <header className="flex flex-col gap-1.5 pt-2">
        {back && (
          <div className="flex items-center justify-between gap-3">
            <Link
              href={back.href}
              className="glass inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3.5 pl-2 text-base font-medium text-accent-text"
            >
              <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
              {back.label}
            </Link>
            {Pill && <Pill />}
          </div>
        )}
        <div className="flex items-end justify-between gap-3 px-1">
          <h1 className="text-[34px] leading-[41px] font-bold text-ink">
            {title}
          </h1>
          {Pill && !back ? (
            <div className="flex shrink-0 items-center gap-2">
              <Pill short={Boolean(action)} />
              {action}
            </div>
          ) : (
            action
          )}
        </div>
        {subtitle && (
          <p className="px-1 text-[15px] leading-5 text-muted">{subtitle}</p>
        )}
      </header>
    </>
  );
}

export function PageHeader(props: HeaderProps) {
  const compact = useScrolledPast(COMPACT_AFTER_PX);
  return (
    <>
      <PageHeaderView {...props} compact={compact} pill={SyncPillSlot} />
      <SyncNoticeSlot />
    </>
  );
}
