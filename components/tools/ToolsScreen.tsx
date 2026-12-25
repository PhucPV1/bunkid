import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { CARE_SICK, CARE_SOOTHE, HEALTH_EMERGENCY } from "@/lib/nav";
import { CareTile } from "./CareTile";

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="mx-1 text-xl leading-[26px] font-bold text-ink">
      {children}
    </h2>
  );
}

// Spec 2026-12-24 (lần 2) R35: the Chăm sóc tab. "Khi bé ốm" came from the
// Lớn lên page, its red card unchanged; "Dỗ bé" is what the Tiện ích page had.
export function ToolsScreen() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
      <PageHeader title="Chăm sóc" />
      <section className="flex flex-col gap-2.5">
        <SectionTitle>Khi bé ốm</SectionTitle>
        <Link
          href={HEALTH_EMERGENCY.href}
          className="flex items-center gap-3.5 rounded-[26px] border border-danger/30 bg-danger-soft/75 p-4 text-danger-ink backdrop-blur-xl"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger">
            <Icon name="phone" size={22} />
          </span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-[17px] font-bold">
              {HEALTH_EMERGENCY.label}
            </span>
            <span className="text-[13px]">{HEALTH_EMERGENCY.detail}</span>
          </span>
          <Icon name="chevronRight" size={18} />
        </Link>
        <div className="grid grid-cols-2 gap-2.5">
          {CARE_SICK.map((item) => (
            <CareTile key={item.href} item={item} />
          ))}
        </div>
      </section>
      <section className="flex flex-col gap-2.5">
        <SectionTitle>Dỗ bé</SectionTitle>
        <div className="grid grid-cols-3 gap-2.5">
          {CARE_SOOTHE.map((item) => (
            <CareTile key={item.href} item={item} />
          ))}
        </div>
      </section>
    </main>
  );
}
