"use client";

import { useMemo, useState } from "react";
import { useQuickActions } from "@/components/actions/QuickActions";
import { LogSheets } from "@/components/history/LogSheets";
import { AddPill } from "@/components/ui/AddPill";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { ListGroup, ListRow } from "@/components/ui/ListGroup";
import { NeedsNetwork, waitingForNetwork } from "@/components/ui/NeedsNetwork";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { toVietnameseError } from "@/lib/data/errors";
import { useMembers } from "@/lib/data/family";
import { useStatsLogs } from "@/lib/data/logs";
import { useLogsRealtime } from "@/lib/data/realtime";
import { useWeaningLogs } from "@/lib/data/weaning";
import { useLearningFrom } from "@/lib/hooks/useLearningFrom";
import { useNow } from "@/lib/hooks/useNow";
import { type Back, backFor, WEANING_ROAD, WEANING_TRIED } from "@/lib/nav";
import { statsFetchSince } from "@/lib/rules/dailyStats";
import { vnDayRange } from "@/lib/rules/days";
import { historySheet, type HistorySheet } from "@/lib/rules/history";
import { mealDetails } from "@/lib/rules/logDetails";
import { ageDays } from "@/lib/rules/time";
import {
  todaysMeals,
  weaningToday,
  weaningWeek,
} from "@/lib/rules/weaningDays";
import { triedCount } from "@/lib/rules/weaningHistory";
import { roadDetail } from "@/lib/rules/weaningRoad";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { MealList } from "./MealList";
import { WeaningTodayCard } from "./WeaningTodayCard";
import { WeaningWeekCard } from "./WeaningWeekCard";

const NO_LOGS: LogRow[] = [];

// Spec 2026-12-30 R71–R75: the page Ăn dặm where the phase is open, which
// WeaningPage has asked. It reads the 14-day list of Thống kê and Lớn lên,
// through their cache. "Ghi bữa" and the ways to the two other pages need no
// list, so they stay while the list is loading, waits for the network or
// failed. The whole-life list is only for the count under "Bé đã thử" (R18):
// until it has loaded that row has no second line (R123).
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
  const { data: everyMeal } = useWeaningLogs(baby.id, true);
  // Once for each list: it may hold a few thousand logs.
  const tried = useMemo(
    () => everyMeal && triedCount(everyMeal).text,
    [everyMeal],
  );
  const meals = todaysMeals(rows, now);
  const age = ageDays(baby.dob, now);
  // R74, R119: a baby who has had no meal with foods has no card "7 ngày qua".
  // The page holds 14 days, so one whose last such meal is older has none
  // either: the whole-life list is not for this (R18).
  const hasBowl = rows.some(
    (log) => log.type === "solids" && mealDetails(log.details) !== null,
  );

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
        <>
          <section className="flex flex-col gap-2.5">
            <WeaningTodayCard
              today={weaningToday({
                logs: rows,
                now,
                ageDays: age,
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
          {hasBowl && (
            <WeaningWeekCard
              week={weaningWeek({ logs: rows, now, learningFrom })}
            />
          )}
        </>
      )}

      <ListGroup>
        <ListRow
          label={WEANING_TRIED.label}
          detail={tried}
          icon={WEANING_TRIED.icon}
          iconColor={WEANING_TRIED.color}
          href={WEANING_TRIED.href}
        />
        <ListRow
          label={WEANING_ROAD.label}
          detail={roadDetail(age)}
          icon={WEANING_ROAD.icon}
          iconColor={WEANING_ROAD.color}
          href={WEANING_ROAD.href}
        />
      </ListGroup>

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
