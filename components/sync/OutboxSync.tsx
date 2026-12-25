"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { REFRESH_AFTER_FLUSH } from "@/lib/data/outbox";
import { outboxDeps } from "@/lib/data/outboxDeps";
import { flushRequests } from "@/lib/data/outboxEvents";
import { flushOutbox } from "@/lib/data/outboxFlush";
import { outboxRunner } from "@/lib/data/outboxRunner";

const FLUSH_EVERY_MS = 30_000;

// One flush at a time across tabs (Web Locks, Safari 15.4+); a tab that finds
// the lock taken skips this round.
async function withOutboxLock<T>(fn: () => Promise<T>): Promise<T | null> {
  if (!("locks" in navigator)) return fn();
  return navigator.locks.request(
    "be-yeu-outbox",
    { ifAvailable: true },
    async (lock) => (lock ? fn() : null),
  );
}

// Sends queued writes at start-up, when the network comes back, every 30 s
// while online, and right after each new write (spec §9); and once more when
// the hold of a delete ends (spec 2026-12-24 lần 2, R75: outboxRunner).
export function OutboxSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const deps = outboxDeps();
    const runner = outboxRunner({
      online: () => navigator.onLine,
      flush: () => withOutboxLock(() => flushOutbox(deps)),
      onChanged: () => {
        for (const queryKey of REFRESH_AFTER_FLUSH)
          void queryClient.invalidateQueries({ queryKey });
      },
      onError: (error) =>
        console.warn("Không gửi được dữ liệu chờ đồng bộ", error),
      now: () => Date.now(),
    });
    const run = () => void runner.run();

    run();
    const timer = window.setInterval(run, FLUSH_EVERY_MS);
    window.addEventListener("online", run);
    const stopListening = flushRequests.listen(run);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", run);
      stopListening();
      runner.stop();
    };
  }, [queryClient]);

  return null;
}
