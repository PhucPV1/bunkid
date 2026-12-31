"use client";

import { useState } from "react";
import { useQuickActions } from "@/components/actions/QuickActions";
import { LogSheets } from "@/components/history/LogSheets";
import { AddPill } from "@/components/ui/AddPill";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { NeedsNetwork, waitingForNetwork } from "@/components/ui/NeedsNetwork";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { toVietnameseError } from "@/lib/data/errors";
import { useMembers } from "@/lib/data/family";
import { useStatsLogs } from "@/lib/data/logs";
import { useLogsRealtime } from "@/lib/data/realtime";
import { useLearningFrom } from "@/lib/hooks/useLearningFrom";
import { useNow } from "@/lib/hooks/useNow";
import { type Back, backFor } from "@/lib/nav";
import { statsFetchSince } from "@/lib/rules/dailyStats";
import { vnDayRange } from "@/lib/rules/days";
import { historySheet, type HistorySheet } from "@/lib/rules/history";
import { ageDays } from "@/lib/rules/time";
import { todaysMeals, weaningToday } from "@/lib/rules/weaningDays";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { MealList } from "./MealList";
import { WeaningTodayCard } from "./WeaningTodayCard";

const NO_LOGS: LogRow[] = [];

// Spec 2026-12-30 R71, R72: the page Ăn dặm where the phase is open, which
// WeaningPage has asked. It reads the 14-day list of Thống kê and Lớn lên,
// through their cache, never the whole-life list (R18). "Ghi bữa" needs no
// list, so the head stays while the list is loading, waits for the network or
// failed.
export function WeaningScreen({
  baby,
  member,
  userId,
  back = backFor("/an-dam"),
}: {
  baby: Baby;
  member: FamilyMember;
  userId: string;
  // R70: where the address says the user came from.
  back?: Back;
}) {
  const now = useNow(30_000);
  useLogsRealtime(baby.id);
  const logs = useStatsLogs(baby.id, statsFetchSince(vnDayRange(now, 14)));
  const members = useMembers(baby.family_id);
  const { openInstant, showUndo, showDeleted } = useQuickActions();
  const [sheet, setSheet] = useState<HistorySheet<LogRow> | null>(null);
  const rows = logs.data ?? NO_LOGS;
  const learningFrom = useLearningFrom(baby.id, true, rows);
  const meals = todaysMeals(rows, now);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
      <PageHeader
        title="Ăn dặm"
        back={back}
        action={
          <AddPill
            label="Ghi bữa"
            aria-label="Ghi bữa ăn dặm"
            // Not passed as is: the click event would be taken for what the
            // sheet starts with.
            onClick={() => openInstant("solids")}
          />
        }
      />

      {waitingForNetwork(logs) ? (
        <NeedsNetwork what="các bữa ăn dặm" />
      ) : logs.isPending ? (
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-[150px]" />
          <Skeleton className="h-[52px]" />
        </div>
      ) : logs.isError && !logs.data ? (
        <ErrorCard
          message={toVietnameseError(logs.error)}
          onRetry={() => void logs.refetch()}
        />
      ) : (
        <section className="flex flex-col gap-2.5">
          <WeaningTodayCard
            today={weaningToday({
              logs: rows,
              now,
              ageDays: ageDays(baby.dob, now),
              learningFrom,
            })}
          />
          {meals.length > 0 && (
            <MealList
              meals={meals}
              learningFrom={learningFrom}
              onOpen={(log) => setSheet(historySheet(log))}
            />
          )}
        </section>
      )}

      <LogSheets
        sheet={sheet}
        baby={baby}
        member={member}
        userId={userId}
        rows={rows}
        now={now}
        nameOf={(id) =>
          members.data?.find((m) => m.user_id === id)?.display_name ?? "Ai đó"
        }
        weaningOpen
        onSaved={showUndo}
        onDeleted={showDeleted}
        onClose={() => setSheet(null)}
      />
    </main>
  );
}
