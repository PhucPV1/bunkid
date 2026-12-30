"use client";

import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import { useQuickActions } from "@/components/actions/QuickActions";
import { Button } from "@/components/ui/Button";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { NeedsNetwork, waitingForNetwork } from "@/components/ui/NeedsNetwork";
import { Skeleton } from "@/components/ui/Skeleton";
import { toVietnameseError } from "@/lib/data/errors";
import { useMembers } from "@/lib/data/family";
import { useHistoryLogs } from "@/lib/data/logs";
import { useLogsRealtime } from "@/lib/data/realtime";
import { useFirstSolidsAt } from "@/lib/data/weaning";
import { entriesFor, pendingRowIds } from "@/lib/data/outboxCore";
import { useNow } from "@/lib/hooks/useNow";
import { useOutboxEntries } from "@/lib/hooks/useOutboxEntries";
import {
  dayPeriods,
  type DayPeriodKey,
  firstScreenDays,
  openPeriods,
  periodOpenKey,
} from "@/lib/rules/dayPeriods";
import {
  daySummary,
  groupByVnDay,
  HISTORY_FILTERS,
  historySheet,
  type HistorySheet,
  type HistoryFilter,
} from "@/lib/rules/history";
import { learningStart, solidsTimes } from "@/lib/rules/weaningHistory";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { HistoryList } from "./HistoryList";
import { LogSheets } from "./LogSheets";

type SheetState = HistorySheet<LogRow> | null;

// Skips re-rendering a week of rows when only the query state, the outbox or
// the quick-actions context changed.
const MemoHistoryList = memo(HistoryList);

// Spec 2026-11-19 §10: adding an old log is a labelled button, not a calendar icon.
export function BackfillButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      size="md"
      variant="secondary"
      aria-label="Thêm bản ghi cũ"
      onClick={onClick}
    >
      Ghi bù
    </Button>
  );
}

export function HistoryScreen({
  baby,
  member,
  userId,
}: {
  baby: Baby;
  member: FamilyMember;
  userId: string;
}) {
  const now = useNow(30_000);
  useLogsRealtime(baby.id);
  const history = useHistoryLogs(baby.id, baby.dob);
  const members = useMembers(baby.family_id);
  const actions = useQuickActions();
  const outbox = useOutboxEntries(userId);
  // Kept as a string so a new outbox array with the same rows keeps the same Set.
  const pendingKey = [...pendingRowIds(entriesFor(outbox, "logs"))]
    .sort()
    .join(",");
  const pending = useMemo(
    () => new Set(pendingKey ? pendingKey.split(",") : []),
    [pendingKey],
  );
  const [filter, setFilter] = useState<HistoryFilter>("all");
  // Spec 2026-11-27 (Nhật ký theo buổi) §3.5: the periods the user tapped,
  // by periodOpenKey. Not kept anywhere; a new filter starts from the default.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [sheet, setSheet] = useState<SheetState>(null);
  const changeFilter = useCallback((next: HistoryFilter) => {
    setFilter(next);
    setOverrides({});
  }, []);
  const togglePeriod = useCallback(
    (day: string, key: DayPeriodKey, open: boolean) =>
      setOverrides((prev) => ({ ...prev, [periodOpenKey(day, key)]: open })),
    [],
  );

  const rows = useMemo(() => history.data?.pages.flat() ?? [], [history.data]);
  // Spec 2026-12-30 R28, R42: the day the learning days start on, from the
  // one-row query of the first meal and the meals this page holds; never from
  // the whole-life list (R18). A query that is off still hands back what the
  // device kept, so that is read only where the phase is open.
  const { weaningOpen } = actions;
  const firstSolids = useFirstSolidsAt(baby.id, weaningOpen);
  const learningFrom = useMemo(
    () =>
      weaningOpen ? learningStart(firstSolids.data, solidsTimes(rows)) : null,
    [weaningOpen, firstSolids.data, rows],
  );
  // The day summary counts every log of the day; the filter only hides rows
  // (spec §9). A day with no row left under the filter is hidden.
  const days = useMemo(
    () =>
      groupByVnDay(rows)
        .map((group) => ({
          day: group.day,
          summary: daySummary({
            day: group.day,
            logs: group.logs,
            all: rows,
            now,
          }),
          ...dayPeriods({
            day: group.day,
            logs: group.logs,
            all: rows,
            filter,
            now,
          }),
        }))
        .filter(
          (day) =>
            day.symptoms.length > 0 ||
            day.periods.some((period) => period.logs.length > 0),
        ),
    [rows, filter, now],
  );
  const groups = useMemo(
    () => openPeriods(days, { filter, now, overrides }),
    [days, filter, now, overrides],
  );
  // A tab switch commits the first screen of rows only; React renders the
  // days below right after, so the tap is not held for the whole week.
  const deferredGroups = useDeferredValue(groups, firstScreenDays(groups));
  // Rows that arrive after the skeleton keep the first screen while the rest renders.
  const shownGroups =
    deferredGroups.length === 0 ? firstScreenDays(groups) : deferredGroups;
  const nameOf = useCallback(
    (userId: string) =>
      members.data?.find((m) => m.user_id === userId)?.display_name ?? "Ai đó",
    [members.data],
  );
  const openLog = useCallback((log: LogRow) => setSheet(historySheet(log)), []);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
      <PageHeader
        title="Nhật ký"
        action={
          <BackfillButton
            onClick={() => setSheet({ kind: "log", log: null })}
          />
        }
      />

      <ChipGroup
        label="Lọc nhật ký"
        options={HISTORY_FILTERS}
        value={filter}
        onChange={changeFilter}
      />

      {waitingForNetwork(history) ? (
        <NeedsNetwork what="nhật ký" />
      ) : history.isPending ? (
        <div className="flex flex-col gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[60px]" />
          ))}
        </div>
      ) : history.isError && !history.data ? (
        <ErrorCard
          message={toVietnameseError(history.error)}
          onRetry={() => void history.refetch()}
        />
      ) : groups.length === 0 ? (
        filter === "all" && !history.hasNextPage ? (
          <EmptyState
            icon="list"
            text="Chưa có bản ghi nào."
            action={{
              label: "Ghi bản đầu tiên",
              // Not passed as is: the click event would be taken for groups.
              onClick: () => actions.openActionSheet(),
            }}
          />
        ) : (
          <EmptyState
            icon="list"
            text={
              filter === "all"
                ? "Chưa có bản ghi nào trong 7 ngày qua."
                : "Không có bản ghi nào cho mục này."
            }
          />
        )
      ) : (
        <MemoHistoryList
          groups={shownGroups}
          now={now}
          nameOf={nameOf}
          pending={pending}
          onOpen={openLog}
          onToggle={togglePeriod}
          weaningOpen={weaningOpen}
          learningFrom={learningFrom}
        />
      )}

      {history.hasNextPage && (
        <Button
          variant="secondary"
          block
          disabled={history.isFetchingNextPage}
          onClick={() => void history.fetchNextPage()}
        >
          {history.isFetchingNextPage ? "Đang tải…" : "Xem thêm 7 ngày trước"}
        </Button>
      )}

      <LogSheets
        sheet={sheet}
        baby={baby}
        member={member}
        userId={userId}
        rows={rows}
        now={now}
        nameOf={nameOf}
        weaningOpen={weaningOpen}
        onSaved={actions.showUndo}
        onDeleted={actions.showDeleted}
        onClose={() => setSheet(null)}
      />
    </main>
  );
}
