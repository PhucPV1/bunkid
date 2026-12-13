import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHoldRepeat } from "./holdRepeat";

describe("createHoldRepeat (R12)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("steps once for a tap", () => {
    const step = vi.fn(() => true);
    const hold = createHoldRepeat(step);
    hold.start();
    hold.stop();
    vi.advanceTimersByTime(1000);
    expect(step).toHaveBeenCalledTimes(1);
  });

  it("repeats after 400 ms, then every 80 ms", () => {
    const step = vi.fn(() => true);
    const hold = createHoldRepeat(step);
    hold.start();
    vi.advanceTimersByTime(399);
    expect(step).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(step).toHaveBeenCalledTimes(2);
    // 480, 560 and 640 ms.
    vi.advanceTimersByTime(240);
    expect(step).toHaveBeenCalledTimes(5);
    hold.stop();
    vi.advanceTimersByTime(1000);
    expect(step).toHaveBeenCalledTimes(5);
  });

  it("stops by itself when a step changes nothing", () => {
    let calls = 0;
    const step = vi.fn(() => {
      calls += 1;
      return calls < 3;
    });
    createHoldRepeat(step).start();
    vi.advanceTimersByTime(2000);
    expect(step).toHaveBeenCalledTimes(3);
  });

  it("does not repeat when the first step changes nothing", () => {
    const step = vi.fn(() => false);
    createHoldRepeat(step).start();
    vi.advanceTimersByTime(2000);
    expect(step).toHaveBeenCalledTimes(1);
  });

  // A browser's own setTimeout refuses a plain object as its receiver; Node
  // does not, so these stand-ins refuse it here.
  it("calls the timer functions unbound", () => {
    const timers = {
      setTimeout(this: unknown, run: () => void, ms: number) {
        if (this === timers) throw new TypeError("Illegal invocation");
        return setTimeout(run, ms);
      },
      clearTimeout(this: unknown, id: never) {
        if (this === timers) throw new TypeError("Illegal invocation");
        clearTimeout(id);
      },
    };
    const step = vi.fn(() => true);
    const hold = createHoldRepeat(step, timers);
    hold.start();
    vi.advanceTimersByTime(400);
    expect(step).toHaveBeenCalledTimes(2);
    hold.stop();
    vi.advanceTimersByTime(1000);
    expect(step).toHaveBeenCalledTimes(2);
  });

  it("runs one loop when started twice", () => {
    const step = vi.fn(() => true);
    const hold = createHoldRepeat(step);
    hold.start();
    hold.start();
    expect(step).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(400);
    expect(step).toHaveBeenCalledTimes(3);
    hold.stop();
  });
});
