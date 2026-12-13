// Spec 2026-12-13 R12: a held − or + button steps once at once, again after
// 400 ms, then every 80 ms. It stops when released or when a step changed
// nothing (the value reached its limit).
export const HOLD_DELAY_MS = 400;
export const HOLD_EVERY_MS = 80;

export type HoldTimers = {
  setTimeout: (run: () => void, ms: number) => unknown;
  clearTimeout: (id: never) => void;
};

export function createHoldRepeat(
  // Returns true when the value changed.
  step: () => boolean,
  timers: HoldTimers = { setTimeout, clearTimeout },
): { start: () => void; stop: () => void } {
  // Called unbound: a browser's setTimeout throws "Illegal invocation" when
  // its receiver is a plain object.
  const { setTimeout: later, clearTimeout: cancel } = timers;
  let timer: unknown = null;
  function stop() {
    if (timer !== null) cancel(timer as never);
    timer = null;
  }
  function tick(wait: number) {
    if (!step()) {
      timer = null;
      return;
    }
    timer = later(() => tick(HOLD_EVERY_MS), wait);
  }
  return {
    start() {
      stop();
      tick(HOLD_DELAY_MS);
    },
    stop,
  };
}
