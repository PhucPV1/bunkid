"use client";

import Link from "next/link";
import { AppIcon } from "@/components/brand/AppIcon";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { useNightMode } from "@/lib/hooks/useTheme";

// Spec 2026-12-24 R20: the greeting of the time of day over the baby's name.
// The age moved into the status card.
export function HomeHeaderView({
  name,
  greeting,
  night,
  onToggleNight,
}: {
  name: string;
  greeting: string;
  night: boolean;
  onToggleNight: () => void;
}) {
  return (
    <header className="flex items-center justify-between gap-3">
      <Link
        href="/cai-dat"
        className="flex min-h-11 min-w-0 items-center gap-2.5 text-ink"
      >
        <AppIcon size={44} />
        <span className="flex min-w-0 flex-col">
          <span className="text-[13px] leading-[18px] font-semibold whitespace-nowrap text-ink/80">
            {greeting}
          </span>
          <span className="truncate text-xl leading-6 font-bold">{name}</span>
        </span>
      </Link>
      <div className="flex shrink-0 gap-2">
        <IconButton
          label={night ? "Tắt chế độ ban đêm" : "Bật chế độ ban đêm"}
          icon="moon"
          filled={night}
          aria-pressed={night}
          onClick={onToggleNight}
        />
        {/* Spec 2026-11-19 §3.1: the third button, between the other two. */}
        <Link
          href="/cai-dat"
          aria-label="Cài đặt"
          className="glass inline-flex size-11 items-center justify-center rounded-full text-ink"
        >
          <Icon name="sliders" size={20} />
        </Link>
        {/* Spec 2026-12-24 (lần 2) R39: tu makes the page come back here. */}
        <Link
          href="/khan-cap?tu=hom-nay"
          aria-label="Khẩn cấp"
          className="glass inline-flex size-11 items-center justify-center rounded-full text-danger"
        >
          <Icon name="phone" size={20} />
        </Link>
      </div>
    </header>
  );
}

export function HomeHeader({
  name,
  greeting,
}: {
  name: string;
  greeting: string;
}) {
  const { night, toggle } = useNightMode();
  return (
    <HomeHeaderView
      name={name}
      greeting={greeting}
      night={night}
      onToggleNight={toggle}
    />
  );
}
