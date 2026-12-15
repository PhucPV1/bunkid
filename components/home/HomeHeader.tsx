"use client";

import Link from "next/link";
import { AppIcon } from "@/components/brand/AppIcon";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { useNightMode } from "@/lib/hooks/useTheme";

export function HomeHeaderView({
  name,
  age,
  night,
  onToggleNight,
}: {
  name: string;
  age: string;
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
          <span className="truncate text-xl leading-6 font-bold">{name}</span>
          <span className="text-[13px] text-muted">{age}</span>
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
        <Link
          href="/khan-cap"
          aria-label="Khẩn cấp"
          className="glass inline-flex size-11 items-center justify-center rounded-full text-danger"
        >
          <Icon name="phone" size={20} />
        </Link>
      </div>
    </header>
  );
}

export function HomeHeader({ name, age }: { name: string; age: string }) {
  const { night, toggle } = useNightMode();
  return (
    <HomeHeaderView
      name={name}
      age={age}
      night={night}
      onToggleNight={toggle}
    />
  );
}
