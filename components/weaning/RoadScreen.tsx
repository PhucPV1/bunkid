"use client";

import { useMemo, useState } from "react";
import { useQuickActions } from "@/components/actions/QuickActions";
import { PageHeader } from "@/components/ui/PageHeader";
import { WEANING, WEANING_SOURCES } from "@/lib/content/weaning";
import { useOwnFoods } from "@/lib/data/ownFoods";
import { useWeaningLogs } from "@/lib/data/weaning";
import { backFor } from "@/lib/nav";
import { foodTips } from "@/lib/rules/foodTips";
import { foodKey } from "@/lib/rules/logDetails";
import { ageDays, formatAgeVi } from "@/lib/rules/time";
import { openStage, roadSteps } from "@/lib/rules/weaningRoad";
import type { Baby } from "@/lib/supabase/rows";
import { FoodTips } from "./FoodTips";
import { PointList } from "./PointList";
import { RoadTimeline } from "./RoadTimeline";

// Spec 2026-12-30 R70, R77, R78: the page Lộ trình: the stages of weaning with
// the baby's own marked, one of them open at a time, what not to feed yet, the
// foods to try this week, and where it all comes from. Only the suggestions
// need the network: without the list of meals they are left out (R123).
// open: whether the phase is open; only there may foods be suggested.
export function RoadScreen({ baby, open }: { baby: Baby; open: boolean }) {
  const now = new Date();
  const age = ageDays(baby.dob, now);
  const [openId, setOpenId] = useState(() => openStage(age));
  const { openInstant } = useQuickActions();
  const { data: meals } = useWeaningLogs(baby.id, open);
  // Not waited for: without it the suggestions go by what the meals kept.
  const { data: ownFoods } = useOwnFoods(baby.id, open);
  // `open` is asked again: a query that is switched off still answers with the
  // copy the device kept. Worked out once for each list: it may hold a few
  // thousand logs.
  const tips = useMemo(
    () =>
      open && meals ? foodTips(meals, baby.allergies, ownFoods ?? []) : [],
    [open, meals, baby.allergies, ownFoods],
  );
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
      {tips.length > 0 && (
        <FoodTips
          tips={tips}
          babyName={baby.name}
          profile={baby.allergies}
          onPick={(id) => openInstant("solids", { chosen: foodKey({ id }) })}
        />
      )}
      <p className="px-1 text-[13px] leading-[18px] text-muted">
        {WEANING_SOURCES}
      </p>
    </main>
  );
}
