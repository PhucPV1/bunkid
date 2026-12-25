import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FlushResult } from "./outboxFlush";
import { outboxRunner } from "./outboxRunner";

const NOTHING: FlushResult = { sent: 0, dropped: 0, blocked: false };
const SENT: FlushResult = { sent: 1, dropped: 0, blocked: false };

// A runner over flushes that answer with `results` in turn (then NOTHING).
function runner(results: (FlushResult | null | Error)[] = []) {
  const state = { online: true };
  const flush = vi.fn(async () => {
    const next = results.shift();
    if (next instanceof Error) throw next;
    return next === undefined ? NOTHING : next;
  });
  const onChanged = vi.fn();
  const onError = vi.fn();
  const { run, stop } = outboxRunner({
    online: () => state.online,
    flush,
    onChanged,
    onError,
    now: () => Date.now(),
  });
  return { state, flush, onChanged, onError, run, stop };
}

// A flush the test finishes by hand.
function slowFlush() {
  const done: ((result: FlushResult) => void)[] = [];
  const flush = vi.fn(
    () => new Promise<FlushResult>((resolve) => done.push(resolve)),
  );
  const { run } = outboxRunner({
    online: () => true,
    flush,
    onChanged: () => {},
    onError: () => {},
    now: () => Date.now(),
  });
  return {
    flush,
    run,
    finish: (result: FlushResult) => done.shift()?.(result),
  };
}

const held = (ms: number): FlushResult => ({
  ...NOTHING,
  heldUntil: Date.now() + ms,
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-24T08:00:00.000Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

// Spec §9: what OutboxSync did in its effect, now a part of its own.
describe("outboxRunner", () => {
  it("flushes when asked, and not at all while offline", async () => {
    const r = runner();
    r.state.online = false;
    await r.run();
    expect(r.flush).not.toHaveBeenCalled();
    r.state.online = true;
    await r.run();
    expect(r.flush).toHaveBeenCalledOnce();
  });

  it("says so only when something was sent or dropped", async () => {
    const r = runner([NOTHING, SENT, { ...NOTHING, dropped: 1 }, null]);
    await r.run();
    expect(r.onChanged).not.toHaveBeenCalled();
    await r.run();
    expect(r.onChanged).toHaveBeenCalledOnce();
    await r.run();
    expect(r.onChanged).toHaveBeenCalledTimes(2);
    // Another tab holds the lock: this round is skipped.
    await r.run();
    expect(r.onChanged).toHaveBeenCalledTimes(2);
  });

  it("runs one flush at a time; a request during a flush is run once after it", async () => {
    const s = slowFlush();
    const first = s.run();
    void s.run();
    void s.run();
    expect(s.flush).toHaveBeenCalledOnce();
    s.finish(SENT);
    await first;
    expect(s.flush).toHaveBeenCalledTimes(2);
    s.finish(NOTHING);
    await vi.advanceTimersByTimeAsync(0);
    expect(s.flush).toHaveBeenCalledTimes(2);
  });

  it("does not run again at once after a flush that was blocked", async () => {
    const s = slowFlush();
    const first = s.run();
    void s.run();
    s.finish({ ...NOTHING, blocked: true });
    await first;
    await vi.advanceTimersByTimeAsync(0);
    expect(s.flush).toHaveBeenCalledOnce();
  });

  it("reports a flush that threw and keeps working", async () => {
    const boom = new Error("IndexedDB is not available");
    const r = runner([boom, SENT]);
    await r.run();
    expect(r.onError).toHaveBeenCalledExactlyOnceWith(boom);
    await r.run();
    expect(r.flush).toHaveBeenCalledTimes(2);
    expect(r.onChanged).toHaveBeenCalledOnce();
  });
});

// Spec 2026-12-24 (lần 2) R75 (T19): "Một lần flush được yêu cầu đúng lúc
// holdUntil tới."
describe("outboxRunner and a held entry", () => {
  it("R75: asks for another flush at the moment the hold ends, not before", async () => {
    const r = runner([held(5000), SENT]);
    await r.run();
    expect(r.flush).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(4999);
    expect(r.flush).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(r.flush).toHaveBeenCalledTimes(2);
    expect(r.onChanged).toHaveBeenCalledOnce();
    // Nothing is held any more: no third flush by itself.
    await vi.advanceTimersByTimeAsync(60_000);
    expect(r.flush).toHaveBeenCalledTimes(2);
  });

  it("follows the newest flush: a hold that is gone wakes nobody, a nearer one wakes sooner", async () => {
    const gone = runner([held(5000), NOTHING]);
    await gone.run();
    await vi.advanceTimersByTimeAsync(1000);
    // "Hoàn tác" took the entry out; the next flush finds nothing held.
    await gone.run();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(gone.flush).toHaveBeenCalledTimes(2);

    const nearer = runner([held(5000), held(200), SENT]);
    await nearer.run();
    await nearer.run();
    await vi.advanceTimersByTimeAsync(200);
    expect(nearer.flush).toHaveBeenCalledTimes(3);
  });

  it("keeps the wake when a round is skipped for the lock", async () => {
    const r = runner([held(5000), null, SENT]);
    await r.run();
    await r.run();
    expect(r.flush).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(5000);
    expect(r.flush).toHaveBeenCalledTimes(3);
  });

  it("woken a moment early, or after the hold is over, it asks again without delay", async () => {
    // The flush still finds the entry held, 1 ms from now.
    const early = runner([held(5000), held(5001), SENT]);
    await early.run();
    await vi.advanceTimersByTimeAsync(5000);
    expect(early.flush).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(early.flush).toHaveBeenCalledTimes(3);

    // A hold that ended while the flush was at work.
    const late = runner([held(-10), SENT]);
    await late.run();
    await vi.advanceTimersByTimeAsync(0);
    expect(late.flush).toHaveBeenCalledTimes(2);
  });

  it("a wake that fires while a flush is running is run once, right after that flush", async () => {
    const done: ((result: FlushResult) => void)[] = [];
    const flush = vi.fn(
      () => new Promise<FlushResult>((resolve) => done.push(resolve)),
    );
    const { run } = outboxRunner({
      online: () => true,
      flush,
      onChanged: () => {},
      onError: () => {},
      now: () => Date.now(),
    });
    const first = run();
    done.shift()?.(held(100));
    await first;
    // A second flush is under way when the hold ends.
    const second = run();
    await vi.advanceTimersByTimeAsync(100);
    expect(flush).toHaveBeenCalledTimes(2);
    done.shift()?.(NOTHING);
    await second;
    expect(flush).toHaveBeenCalledTimes(3);
    done.shift()?.(NOTHING);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(flush).toHaveBeenCalledTimes(3);
  });

  // A device clock that was set back leaves a hold far in the future. A
  // browser timer cannot wait longer than 2^31 − 1 ms: asked to, it fires at
  // once, and the runner would flush without a pause.
  it("waits half a minute at most for a hold, however far ahead it is", async () => {
    const FAR = 40 * 86_400_000;
    const r = runner([held(FAR), held(FAR), held(FAR), SENT]);
    await r.run();
    await vi.advanceTimersByTimeAsync(29_999);
    expect(r.flush).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1);
    expect(r.flush).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(r.flush).toHaveBeenCalledTimes(3);
    r.stop();
  });

  it("offline at that moment nothing is sent; the next request sends", async () => {
    const r = runner([held(5000), SENT]);
    await r.run();
    r.state.online = false;
    await vi.advanceTimersByTimeAsync(5000);
    expect(r.flush).toHaveBeenCalledOnce();
    r.state.online = true;
    await r.run();
    expect(r.flush).toHaveBeenCalledTimes(2);
  });

  it("stop() calls the wake off", async () => {
    const r = runner([held(5000), SENT]);
    await r.run();
    r.stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(r.flush).toHaveBeenCalledOnce();
    // A flush still under way when the page goes sets no wake either.
    const s = runner([held(5000)]);
    const pending = s.run();
    s.stop();
    await pending;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.flush).toHaveBeenCalledOnce();
  });
});
