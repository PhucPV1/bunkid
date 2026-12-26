"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { historyPageRange, nextHistoryPage } from "@/lib/rules/history";
import { timedRow, type LateType } from "@/lib/rules/lateEntry";
import type { LogType } from "@/lib/rules/logDetails";
import type { LogPatch } from "@/lib/rules/logForm";
import {
  planTimerPress,
  type RunningLog,
  type TimerButton,
} from "@/lib/rules/timer";
import { supabase } from "@/lib/supabase/client";
import type { LogRow } from "@/lib/supabase/rows";
import { enqueueHeldDelete, enqueueLogChange, withPending } from "./outbox";

export const logsKey = (babyId: string) => ["logs", babyId] as const;

export async function fetchLogsSince(
  babyId: string,
  since: string,
): Promise<LogRow[]> {
  const { data, error } = await supabase()
    .from("logs")
    .select("*")
    .eq("baby_id", babyId)
    .or(`started_at.gte.${since},ended_at.is.null`)
    .order("started_at", { ascending: false });
  if (error) throw error;
  const from = Date.parse(since);
  return withPending(
    babyId,
    data,
    (row) => row.ended_at === null || Date.parse(row.started_at) >= from,
  );
}

const HOUR_MS = 3_600_000;

// Spec 2026-12-26 (tăng tốc) R15: 72 hours back, down to the start of the hour.
// The time is part of the address, and a browser asks the server's leave
// (OPTIONS) once per address: to the millisecond, that was once per load.
export function recentSince(now: Date): string {
  const hour = Math.floor(now.getTime() / HOUR_MS);
  return new Date((hour - 72) * HOUR_MS).toISOString();
}

export async function fetchRecentLogs(babyId: string): Promise<LogRow[]> {
  return fetchLogsSince(babyId, recentSince(new Date()));
}

export function useRecentLogs(babyId: string) {
  return useQuery({
    queryKey: logsKey(babyId),
    queryFn: () => fetchRecentLogs(babyId),
    refetchInterval: 30_000,
  });
}

export async function fetchFirstLogAt(babyId: string): Promise<string | null> {
  const { data, error } = await supabase()
    .from("logs")
    .select("started_at")
    .eq("baby_id", babyId)
    .order("started_at", { ascending: true })
    .limit(1);
  if (error) throw error;
  return data[0]?.started_at ?? null;
}

export function useFirstLogAt(babyId: string) {
  return useQuery({
    queryKey: ["first-log", babyId],
    queryFn: () => fetchFirstLogAt(babyId),
    staleTime: 10 * 60_000,
  });
}

export function toRunning(rows: LogRow[]): RunningLog[] {
  return rows
    .filter((row) => row.ended_at === null)
    .map((row) => ({
      id: row.id,
      type: row.type as LogType,
      details: (row.details ?? {}) as Record<string, unknown>,
    }));
}

// Every write goes through the outbox (spec §9): saved on the device first,
// shown at once, sent to Supabase by the outbox runner when online.
// networkMode "always" lets these run offline.
export function useTimerPress(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async ({
      running,
      button,
    }: {
      running: RunningLog[];
      button: TimerButton;
    }) => {
      const now = new Date().toISOString();
      for (const action of planTimerPress(running, button)) {
        if (action.kind === "stop")
          await enqueueLogChange(queryClient, {
            op: "stop",
            rowId: action.id,
            babyId,
            userId,
            row: { ended_at: now },
          });
        else
          await enqueueLogChange(queryClient, {
            op: "insert",
            rowId: crypto.randomUUID(),
            babyId,
            userId,
            row: {
              type: action.type,
              started_at: now,
              ended_at: null,
              details: action.details,
            },
          });
      }
    },
  });
}

// Spec 2026-12-16 R18: stops a timer at the time the user chose, or now. Op
// "stop" calls the stop_timer function, so anyone in the family may do it.
export async function stopTimerAt(
  queryClient: QueryClient,
  input: { id: string; babyId: string; userId: string; endedAt?: Date },
): Promise<void> {
  await enqueueLogChange(queryClient, {
    op: "stop",
    rowId: input.id,
    babyId: input.babyId,
    userId: input.userId,
    row: { ended_at: (input.endedAt ?? new Date()).toISOString() },
  });
}

export function useStopTimer(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (input: { id: string; endedAt?: Date }) =>
      stopTimerAt(queryClient, { ...input, babyId, userId }),
  });
}

export function useAddInstant(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    // Resolves to the new row's id so the Undo toast can delete exactly that row.
    mutationFn: async ({
      type,
      details,
      at,
    }: {
      type: LogType;
      details: Record<string, unknown>;
      at: Date;
    }): Promise<string> => {
      const iso = at.toISOString();
      const rowId = crypto.randomUUID();
      await enqueueLogChange(queryClient, {
        op: "insert",
        rowId,
        babyId,
        userId,
        row: { type, started_at: iso, ended_at: iso, details },
      });
      return rowId;
    },
  });
}

// Spec 2026-12-13 R37: one breast or sleep row with its own times, finished
// or still running (endedAt null). Resolves to the row's id for the Undo toast.
export function useAddTimed(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: async (input: {
      type: LateType;
      details: Record<string, unknown>;
      startedAt: Date;
      endedAt: Date | null;
    }): Promise<string> => {
      const rowId = crypto.randomUUID();
      await enqueueLogChange(queryClient, {
        op: "insert",
        rowId,
        babyId,
        userId,
        row: timedRow(input),
      });
      return rowId;
    },
  });
}

export async function fetchHistoryPage(
  babyId: string,
  page: number,
  now: Date,
): Promise<LogRow[]> {
  const range = historyPageRange(now, page);
  const { data, error } = await supabase()
    .from("logs")
    .select("*")
    .eq("baby_id", babyId)
    .gte("started_at", range.from)
    .lt("started_at", range.to)
    .order("started_at", { ascending: false });
  if (error) throw error;
  const from = Date.parse(range.from);
  const to = Date.parse(range.to);
  return withPending(babyId, data, (row) => {
    const at = Date.parse(row.started_at);
    return at >= from && at < to;
  });
}

export function useHistoryLogs(babyId: string, dob: string) {
  return useInfiniteQuery({
    queryKey: [...logsKey(babyId), "history"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => fetchHistoryPage(babyId, pageParam, new Date()),
    getNextPageParam: (_last, pages) =>
      nextHistoryPage(dob, new Date(), pages.length),
  });
}

export function useStatsLogs(babyId: string, since: string, enabled = true) {
  return useQuery({
    queryKey: [...logsKey(babyId), "stats", since],
    queryFn: () => fetchLogsSince(babyId, since),
    enabled,
  });
}

// PostgREST returns at most 1000 rows per request (max_rows).
const RANGE_PAGE_ROWS = 1000;

// Spec 2026-11-26 §4.2: every log that starts in [from, to); `to` null means
// no upper bound. Read page after page until one comes back short. Oldest
// first then id, only so the pages cannot shuffle: the overlay below and the
// optimistic cache sort again, so callers must not rely on the order.
export async function fetchLogsBetween(
  babyId: string,
  from: string,
  to: string | null,
): Promise<LogRow[]> {
  const rows: LogRow[] = [];
  for (let offset = 0; ; offset += RANGE_PAGE_ROWS) {
    let query = supabase()
      .from("logs")
      .select("*")
      .eq("baby_id", babyId)
      .gte("started_at", from);
    if (to !== null) query = query.lt("started_at", to);
    const { data, error } = await query
      .order("started_at", { ascending: true })
      .order("id")
      .range(offset, offset + RANGE_PAGE_ROWS - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < RANGE_PAGE_ROWS) break;
  }
  const fromMs = Date.parse(from);
  const toMs = to === null ? null : Date.parse(to);
  return withPending(babyId, rows, (row) => {
    const at = Date.parse(row.started_at);
    return at >= fromMs && (toMs === null || at < toMs);
  });
}

// The logs of an illness episode (and of the days around it). Under logsKey,
// so a new log and a realtime event refresh it like every other log list.
export function useRangeLogs(
  babyId: string,
  from: string,
  to: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...logsKey(babyId), "range", from, to ?? "open"],
    queryFn: () => fetchLogsBetween(babyId, from, to),
    enabled,
  });
}

// A new log (id null) or a change to a saved one. Resolves to the row's id,
// so the Undo toast of a new log can delete exactly that row (spec
// 2026-12-24 lần 2, R72).
export async function saveLog(
  queryClient: QueryClient,
  input: {
    id: string | null;
    type: LogType;
    patch: LogPatch;
    babyId: string;
    userId: string;
  },
): Promise<string> {
  const { id, type, patch, babyId, userId } = input;
  const rowId = id ?? crypto.randomUUID();
  await enqueueLogChange(
    queryClient,
    id
      ? { op: "update", rowId, babyId, userId, row: patch }
      : { op: "insert", rowId, babyId, userId, row: { type, ...patch } },
  );
  return rowId;
}

export function useSaveLog(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (input: {
      id: string | null;
      type: LogType;
      patch: LogPatch;
    }) => saveLog(queryClient, { ...input, babyId, userId }),
  });
}

export function useDeleteLog(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (id: string) =>
      enqueueLogChange(queryClient, {
        op: "delete",
        rowId: id,
        babyId,
        userId,
        row: null,
      }),
  });
}

// Spec 2026-12-24 (lần 2) R74, R75: a delete that waits in the outbox and can
// be taken back meanwhile. Resolves to what cancelHeldDelete needs.
export function useHoldDelete(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: (id: string) =>
      enqueueHeldDelete(queryClient, { rowId: id, babyId, userId }),
  });
}

// Spec §6.13: ml per side, asked after a pumping timer has been stopped.
export function useSetPumpAmounts(babyId: string, userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode: "always",
    mutationFn: ({
      id,
      details,
    }: {
      id: string;
      details: { mlLeft?: number; mlRight?: number };
    }) =>
      enqueueLogChange(queryClient, {
        op: "update",
        rowId: id,
        babyId,
        userId,
        row: { details },
      }),
  });
}
