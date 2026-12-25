import type { FlushResult } from "./outboxFlush";

export type RunnerDeps = {
  online(): boolean;
  // One flush; null when another tab holds the lock and this round is skipped.
  flush(): Promise<FlushResult | null>;
  // Something was sent or dropped: the caches need fresh rows.
  onChanged(): void;
  onError(error: unknown): void;
  // Epoch ms.
  now(): number;
};

// The longest the runner waits for a hold. A hold never lasts this long by
// itself; one that seems to means the device clock was set back, and a browser
// timer asked to wait more than 2^31 − 1 ms fires at once. Half a minute is
// also how often OutboxSync flushes anyway.
export const WAKE_MAX_MS = 30_000;

// Runs one flush at a time (spec §9). A request that arrives during a flush is
// run right after it: a write queued during a flush is not in its snapshot.
// Spec 2026-12-24 (lần 2) R75: when a flush passed over a held entry, another
// flush is asked for at the moment the earliest hold ends.
export function outboxRunner(deps: RunnerDeps): {
  run(): Promise<void>;
  stop(): void;
} {
  let running = false;
  let again = false;
  let stopped = false;
  let wake: ReturnType<typeof setTimeout> | null = null;

  // Follows the newest flush: no hold left, no wake.
  function wakeAt(time: number | undefined) {
    if (wake !== null) clearTimeout(wake);
    wake = null;
    if (time === undefined || stopped) return;
    wake = setTimeout(
      () => {
        wake = null;
        void run();
      },
      Math.min(WAKE_MAX_MS, Math.max(0, time - deps.now())),
    );
  }

  async function run(): Promise<void> {
    if (!deps.online()) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    let blocked = false;
    try {
      const result = await deps.flush();
      blocked = result?.blocked ?? false;
      if (result && result.sent + result.dropped > 0) deps.onChanged();
      if (result) wakeAt(result.heldUntil);
    } catch (error) {
      deps.onError(error);
    } finally {
      running = false;
      const rerun = again && !blocked;
      again = false;
      if (rerun) void run();
    }
  }

  return {
    run,
    stop() {
      stopped = true;
      if (wake !== null) clearTimeout(wake);
      wake = null;
    },
  };
}
