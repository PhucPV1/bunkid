"use client";

import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase/client";
import { cacheHasLog } from "./logCache";
import { logsKey } from "./logs";
import { ownWrites } from "./ownWrites";

// Subscribes to every change of the baby's logs and loads the lists again for
// each, except the echo of a write this phone made itself: OutboxSync loads
// them once that write is done (spec 2026-12-26 (tăng tốc) R16–R18).
export function listenToLogs(queryClient: QueryClient, babyId: string) {
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: logsKey(babyId) });
    void queryClient.invalidateQueries({ queryKey: ["first-log", babyId] });
    // Spec 2026-12-30 R28: the day of the first meal, wherever first-log is.
    void queryClient.invalidateQueries({ queryKey: ["first-solids", babyId] });
  };
  const changed = (payload: { new: unknown }) => {
    const id = (payload.new as { id?: string } | null)?.id;
    if (id && ownWrites.isEcho(id)) return;
    invalidate();
  };
  const filter = `baby_id=eq.${babyId}`;
  return (
    supabase()
      // Unique topic per mount: re-adding callbacks to an already-subscribed topic throws.
      .channel(`logs:${babyId}:${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "logs", filter },
        changed,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "logs", filter },
        changed,
      )
      // DELETE events cannot be filtered by column; only react to rows we have on screen.
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "logs" },
        (payload) => {
          const id = (payload.old as { id?: string }).id;
          const cached = queryClient.getQueriesData({
            queryKey: logsKey(babyId),
          });
          if (id && cached.some(([, data]) => cacheHasLog(data, id)))
            invalidate();
        },
      )
      .subscribe()
  );
}

export function useLogsRealtime(babyId: string): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = listenToLogs(queryClient, babyId);
    return () => {
      void supabase().removeChannel(channel);
    };
  }, [babyId, queryClient]);
}
