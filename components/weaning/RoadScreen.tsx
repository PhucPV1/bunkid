"use client";

import { useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { WEANING, WEANING_SOURCES } from "@/lib/content/weaning";
import { backFor } from "@/lib/nav";
import { ageDays, formatAgeVi } from "@/lib/rules/time";
import { openStage, roadSteps } from "@/lib/rules/weaningRoad";
import type { Baby } from "@/lib/supabase/rows";
import { PointList } from "./PointList";
import { RoadTimeline } from "./RoadTimeline";

// Spec 2026-12-30 R70, R77: the page Lộ trình: the stages of weaning with the
// baby's own marked, one of them open at a time, what not to feed yet, and
// where it all comes from. It reads no query, so it opens without the network.
export function RoadScreen({ baby }: { baby: Baby }) {
  const now = new Date();
  const age = ageDays(baby.dob, now);
  const [openId, setOpenId] = useState(() => openStage(age));
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
      <PageHeader
        title="Lộ trình"
        subtitle={`${baby.name} · ${formatAgeVi(baby.dob, now)}`}
        back={backFor("/an-dam/lo-trinh")}
      />
      <RoadTimeline
        steps={roadSteps(age)}
        openId={openId}
        onToggle={(id) => setOpenId(openId === id ? null : id)}
      />
      <section className="flex flex-col gap-2.5">
        <h2 className="mx-1 text-xl leading-[26px] font-bold text-ink">
          Chưa nên cho ăn
        </h2>
        <PointList items={WEANING.avoid} icon="alert" />
      </section>
      <p className="px-1 text-[13px] leading-[18px] text-muted">
        {WEANING_SOURCES}
      </p>
    </main>
  );
}
