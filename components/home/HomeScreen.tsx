"use client";

import { useState } from "react";
import { useQuickActions } from "@/components/actions/QuickActions";
import { LogSheets } from "@/components/history/LogSheets";
import { SyncNoticeSlot, SyncPillSlot } from "@/components/sync/SyncSlot";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { WeaningTodayCard } from "@/components/weaning/WeaningTodayCard";
import { useEmergencyContacts } from "@/lib/data/emergency";
import { toVietnameseError } from "@/lib/data/errors";
import { useMembers } from "@/lib/data/family";
import { useFirstLogAt, useRecentLogs } from "@/lib/data/logs";
import { useLogsRealtime } from "@/lib/data/realtime";
import { entriesFor, pendingRowIds } from "@/lib/data/outboxCore";
import { reactionAskedKey } from "@/lib/data/storedTime";
import { useLearningFrom } from "@/lib/hooks/useLearningFrom";
import { useNow } from "@/lib/hooks/useNow";
import { useOutboxEntries } from "@/lib/hooks/useOutboxEntries";
import { useStoredTime } from "@/lib/hooks/useStoredTime";
import { HEALTH_WEANING } from "@/lib/nav";
import { homeAlerts, vitaminDToday } from "@/lib/rules/alerts";
import { dayPeriod, greeting, scenePose } from "@/lib/rules/art";
import { awakeState } from "@/lib/rules/awake";
import { heroState } from "@/lib/rules/hero";
import { historySheet, type HistorySheet } from "@/lib/rules/history";
import { medicinePrefill } from "@/lib/rules/quickEntry";
import { rateLast24h, WINDOW_MS, windowTotals } from "@/lib/rules/ratings";
import { reactionAsk, reactionAskText } from "@/lib/rules/reaction";
import { statusTiles } from "@/lib/rules/status";
import { homeStatTiles, totalsLine } from "@/lib/rules/summaryText";
import { ageDays, formatAgeVi } from "@/lib/rules/time";
import { nextBreastSide, overdueTimers } from "@/lib/rules/timer";
import { weaningToday } from "@/lib/rules/weaningDays";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { AlertBanners } from "./AlertBanners";
import { CloseReminder, EpisodeCard } from "./EpisodeHomeCards";
import { HomeFrame } from "./HomeFrame";
import { HomeHeader } from "./HomeHeader";
import { HomeScene } from "./HomeScene";
import { HomeSkeleton } from "./HomeSkeleton";
import { LongTimerBanner } from "./LongTimerBanner";
import { MainActions } from "./MainActions";
import { QuickLogGrid } from "./QuickLogGrid";
import { ReactionAskCard } from "./ReactionAskCard";
import { RecentCard } from "./RecentCard";
import { StatsSection } from "./StatsSection";
import { StatusCardView } from "./StatusCard";
import { TimerButtons } from "./TimerButtons";
import { TimerRow } from "./TimerRow";
import { useHomeIllness } from "./useHomeIllness";
import { VitaminDButton } from "./VitaminDButton";

export function HomeScreen({
  baby,
  member,
  userId,
}: {
  baby: Baby;
  member: FamilyMember;
  userId: string;
}) {
  const now = useNow(1000);
  useLogsRealtime(baby.id);
  const logs = useRecentLogs(baby.id);
  const firstLogAt = useFirstLogAt(baby.id);
  const members = useMembers(baby.family_id);
  // Loaded here too so /khan-cap has the family's numbers even when first opened offline.
  useEmergencyContacts(baby.family_id);
  const actions = useQuickActions();
  // Spec 2026-12-16 R35: what a tapped row of "Gần đây" opened.
  const [sheet, setSheet] = useState<HistorySheet<LogRow> | null>(null);
  const pending = pendingRowIds(entriesFor(useOutboxEntries(userId), "logs"));
  // Offline at start the fetch is "paused", not "fetching": keep the page so logs go to the outbox.
  const loading = logs.isPending && logs.fetchStatus === "fetching";
  const failed = logs.isError && !logs.data;

  const rows = logs.data ?? [];
  const age = ageDays(baby.dob, now);
  const ratings = rateLast24h({
    logs: rows,
    ageDays: age,
    firstLogAt: firstLogAt.data ?? null,
    now,
  });
  const alerts = homeAlerts({
    logs: rows,
    ageDays: age,
    wetDiapers: ratings.wetDiapers,
    triageAvailable: true,
    now,
  });
  const illness = useHomeIllness({ baby, userId, logs: rows, alerts, now });
  // Spec 2026-12-30 R28, R93: for the card "Ăn dặm hôm nay". The whole-life
  // list of Ăn dặm is never read here (R18).
  const learningFrom = useLearningFrom(baby.id, actions.weaningOpen, rows);
  // R59, R107: the meal with a new food to ask about, in the open phase only,
  // and whether this device has the answer. It goes by the list of the page.
  const ask = actions.weaningOpen ? reactionAsk(rows, now) : null;
  const asked = useStoredTime(ask && reactionAskedKey(ask.mealId));
  const hero = heroState({
    logs: rows,
    feedIntervalMin: baby.feed_interval_min,
    now,
  });
  const heroLog = hero.kind === "running" ? hero.log : null;
  const nextSide = nextBreastSide(rows, now);
  const vitaminD = vitaminDToday(rows, now);
  const otherTimers = rows.filter(
    (row) => row.ended_at === null && row.id !== heroLog?.id,
  );
  const recentRows = rows.filter(
    (row) =>
      row.ended_at !== null &&
      Date.parse(row.started_at) >= now.getTime() - WINDOW_MS,
  );
  const nameOf = (userId: string) =>
    members.data?.find((m) => m.user_id === userId)?.display_name ?? "Ai đó";
  const period = dayPeriod(now);

  return (
    <HomeFrame
      scene={
        <HomeScene pose={scenePose(rows)} period={period} show={!loading} />
      }
      header={<HomeHeader name={baby.name} greeting={greeting(period)} />}
      pill={<SyncPillSlot />}
    >
      <SyncNoticeSlot />

      {loading ? (
        <HomeSkeleton />
      ) : (
        <>
          <AlertBanners alerts={alerts} invite={illness.invite} />

          {overdueTimers(rows, now).map((log) => (
            <LongTimerBanner
              key={log.id}
              log={log}
              now={now}
              busy={actions.busy}
              onForgot={() => actions.openStopAt(log)}
            />
          ))}

          {illness.card && (
            <EpisodeCard view={illness.card} onLog={actions.openInstant} />
          )}
          {illness.reminder && (
            <CloseReminder
              view={illness.reminder.view}
              busy={illness.reminder.busy}
              onClose={illness.reminder.onClose}
              onSnooze={illness.reminder.onSnooze}
            />
          )}

          {/* Spec 2026-12-30 R60. null: the device was read and has no answer. */}
          {ask && asked.at === null && (
            <ReactionAskCard
              {...reactionAskText(ask, baby.name, now)}
              onNothing={() => asked.mark(now)}
              onReaction={() => actions.openReaction({ meal: ask.mealId })}
            />
          )}

          {failed ? (
            <ErrorCard
              strong
              message={toVietnameseError(logs.error)}
              onRetry={() => void logs.refetch()}
            />
          ) : (
            <>
              <StatusCardView
                state={hero}
                now={now}
                who={heroLog ? nameOf(heroLog.created_by) : ""}
                pending={heroLog ? pending.has(heroLog.id) : false}
                age={formatAgeVi(baby.dob, now)}
                awake={awakeState({ logs: rows, ageDays: age, now })}
                tiles={
                  logs.data
                    ? statusTiles({
                        logs: rows,
                        feedIntervalMin: baby.feed_interval_min,
                        now,
                      })
                    : null
                }
              />
              <MainActions
                state={hero}
                busy={actions.busy}
                onTimer={actions.pressTimer}
                onStop={actions.stopTimer}
                nextSide={nextSide}
              />
            </>
          )}

          {otherTimers.map((log) => (
            <TimerRow
              key={log.id}
              log={log}
              who={nameOf(log.created_by)}
              now={now}
              busy={actions.busy}
              pending={pending.has(log.id)}
              onStop={() => actions.stopTimer(log)}
              onForgot={() => actions.openStopAt(log)}
            />
          ))}

          <TimerButtons
            running={actions.running}
            busy={actions.busy}
            onTimer={actions.pressTimer}
            suggestSide={nextSide?.suggest ?? null}
            // Spec 2026-12-24 (lần 2) R25: about the timer on the status
            // card while one runs there, else about one never started.
            forgot={
              heroLog
                ? {
                    label: "Quên dừng?",
                    onClick: () => actions.openStopAt(heroLog),
                    disabled: actions.busy,
                  }
                : { label: "Quên bấm?", onClick: actions.openLate }
            }
          />

          <QuickLogGrid
            solids={actions.weaningOpen}
            onInstant={(type) => actions.openInstant(type)}
            onMore={() => actions.openActionSheet(["other"])}
          />

          {actions.error && (
            <p role="alert" className="px-1 text-danger">
              {toVietnameseError(actions.error)}
            </p>
          )}

          {vitaminD === null && (
            <VitaminDButton
              onRecord={() =>
                actions.openInstant(
                  "medicine",
                  medicinePrefill("Vitamin D", rows),
                )
              }
            />
          )}

          {actions.weaningOpen && logs.data && (
            <WeaningTodayCard
              today={weaningToday({
                logs: rows,
                now,
                ageDays: age,
                learningFrom,
              })}
              href={`${HEALTH_WEANING.href}?tu=hom-nay`}
            />
          )}

          {logs.data && (
            <StatsSection
              tiles={homeStatTiles({ ratings, logs: rows, now })}
              totals={totalsLine(windowTotals(rows, now))}
              vitaminD={vitaminD}
            />
          )}

          {!failed && (
            <RecentCard
              logs={recentRows}
              now={now}
              nameOf={nameOf}
              pending={pending}
              onOpen={(log) => setSheet(historySheet(log))}
            />
          )}
        </>
      )}

      <LogSheets
        sheet={sheet}
        baby={baby}
        member={member}
        userId={userId}
        rows={rows}
        now={now}
        nameOf={nameOf}
        weaningOpen={actions.weaningOpen}
        onSaved={actions.showUndo}
        onDeleted={actions.showDeleted}
        onClose={() => setSheet(null)}
      />
    </HomeFrame>
  );
}
