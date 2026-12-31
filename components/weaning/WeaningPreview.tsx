"use client";

import { ListGroup, ListRow } from "@/components/ui/ListGroup";
import { PageHeader } from "@/components/ui/PageHeader";
import { WEANING, WEANING_SOURCES } from "@/lib/content/weaning";
import { type Back, backFor, WEANING_ROAD } from "@/lib/nav";
import { ageDays, formatAgeVi } from "@/lib/rules/time";
import { daysToOpen } from "@/lib/rules/weaning";
import type { Baby } from "@/lib/supabase/rows";
import { PointList } from "./PointList";

// Spec 2026-12-30 R76: the page Ăn dặm in the thirty days before the phase
// opens by age: something to read. It counts the days, lists the signs that a
// baby is ready, and leads to the milestones and to the page Lộ trình. It asks
// no query, so it opens without the network.
export function WeaningPreview({
  baby,
  back = backFor("/an-dam"),
}: {
  baby: Baby;
  // R70: where the address says the user came from.
  back?: Back;
}) {
  const now = new Date();
  const left = daysToOpen(ageDays(baby.dob, now));
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
      <PageHeader
        title="Ăn dặm"
        subtitle={`${baby.name} · ${formatAgeVi(baby.dob, now)}`}
        back={back}
      />
      <section className="flex flex-col gap-2.5">
        <h2 className="mx-1 text-xl leading-[26px] font-bold text-ink">
          {`${baby.name} sắp ăn dặm`}
        </h2>
        {/* D38: the day the app opens, not "six months old": the gate counts
            days, the age of the baby goes by calendar months. */}
        <p className="mx-1 text-[15px] leading-5 text-muted">
          {`Còn ${left} ngày nữa Kim Bun mở phần ghi bữa ăn dặm. Bé sẵn sàng khi có các dấu hiệu này:`}
        </p>
        <PointList items={WEANING.readiness} icon="check" />
        <p className="px-1 text-[13px] leading-[18px] text-muted">
          {WEANING_SOURCES}
        </p>
      </section>
      <ListGroup>
        <ListRow
          label="Mốc phát triển"
          detail="Các mốc 6 tháng"
          icon="star"
          iconColor="cat-diaper"
          href="/phat-trien"
        />
        <ListRow
          label={WEANING_ROAD.label}
          detail="Xem trước giai đoạn 6–8 tháng"
          icon={WEANING_ROAD.icon}
          iconColor={WEANING_ROAD.color}
          href={WEANING_ROAD.href}
        />
      </ListGroup>
    </main>
  );
}
