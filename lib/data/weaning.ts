"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { LogRow } from "@/lib/supabase/rows";
import { logsKey } from "./logs";
import { withPending } from "./outbox";

// Spec 2026-12-30 R18, D31: every solids and reaction log of the baby. Under
// the baby's logs key, so a meal written while offline is in the list at once
// and a flush loads it again. For the same reason the outbox puts every log
// just written into this list, whatever its type: who reads the list filters
// by type. Only the meal sheet, "Bản ghi" of a meal with foods, the pages of Ăn
// dặm and its card on Lớn lên may use it, and only where the phase is open;
// Hôm nay, Nhật ký and Chiều cao must not: a sheet opened on one of them reads
// it while it is open.
export const weaningLogsKey = (babyId: string) =>
  [...logsKey(babyId), "weaning"] as const;

// R28: when the baby's first meal started. Loaded again wherever
// ["first-log", baby] is (REFRESH_AFTER_FLUSH, listenToLogs).
export const firstSolidsKey = (babyId: string) =>
  ["first-solids", babyId] as const;

// PostgREST returns at most 1000 rows per request (max_rows).
const PAGE_ROWS = 1000;
const WEANING_TYPES = ["solids", "reaction"];

// Read page after page until one comes back short, with the unsent logs of
// this device laid over. Oldest first then id, only so the pages cannot
// shuffle: callers must not rely on the order.
export async function fetchWeaningLogs(babyId: string): Promise<LogRow[]> {
  const rows: LogRow[] = [];
  for (let offset = 0; ; offset += PAGE_ROWS) {
    const { data, error } = await supabase()
      .from("logs")
      .select("*")
      .eq("baby_id", babyId)
      .in("type", WEANING_TYPES)
      .order("started_at", { ascending: true })
      .order("id")
      .range(offset, offset + PAGE_ROWS - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE_ROWS) break;
  }
  return withPending(babyId, rows, (row) => WEANING_TYPES.includes(row.type));
}

// started_at of the baby's earliest solids log, or null when there is none.
// Not laid over the outbox: a meal not sent yet is counted where the day is
// used (spec §7.0).
export async function fetchFirstSolidsAt(
  babyId: string,
): Promise<string | null> {
  const { data, error } = await supabase()
    .from("logs")
    .select("started_at")
    .eq("baby_id", babyId)
    .eq("type", "solids")
    .order("started_at", { ascending: true })
    .limit(1);
  if (error) throw error;
  return data[0]?.started_at ?? null;
}

// No staleTime: what the device kept shows at once, and the list is read
// again in the background each time it is used, so a meal logged on another
// phone is seen.
export function useWeaningLogs(
  babyId: string,
  enabled: boolean,
): UseQueryResult<LogRow[]> {
  return useQuery({
    queryKey: weaningLogsKey(babyId),
    queryFn: () => fetchWeaningLogs(babyId),
    enabled,
  });
}

export function useFirstSolidsAt(
  babyId: string,
  enabled: boolean,
): UseQueryResult<string | null> {
  return useQuery({
    queryKey: firstSolidsKey(babyId),
    queryFn: () => fetchFirstSolidsAt(babyId),
    staleTime: 10 * 60_000,
    enabled,
  });
}
