import { describe, expect, it } from "vitest";
import { createOwnWrites, ECHO_WINDOW_MS } from "./ownWrites";

function clock() {
  let now = 1_000_000;
  const writes = createOwnWrites(() => now);
  return { writes, wait: (ms: number) => (now += ms) };
}

// Spec 2026-12-26 (tăng tốc) R16, R17 (T9).
describe("own writes and their echo", () => {
  it("R16: one echo per write that was sent, and no more", () => {
    const { writes } = clock();
    writes.sending("a");
    writes.sent("a", true);
    expect(writes.isEcho("a")).toBe(true);
    // The next event is somebody else's change to the same row.
    expect(writes.isEcho("a")).toBe(false);
    expect(writes.isEcho("b")).toBe(false);
  });

  it("R16: two writes of one row have two echoes", () => {
    const { writes } = clock();
    for (let i = 0; i < 2; i++) {
      writes.sending("a");
      writes.sent("a", true);
    }
    expect([1, 2, 3].map(() => writes.isEcho("a"))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("R16: the echo may come before the answer of the write itself", () => {
    const { writes, wait } = clock();
    writes.sending("a");
    wait(60_000);
    expect(writes.isEcho("a")).toBe(true);
    writes.sent("a", true);
    expect(writes.isEcho("a")).toBe(false);
  });

  it("R16: an echo that never came is forgotten after 5 seconds", () => {
    const { writes, wait } = clock();
    expect(ECHO_WINDOW_MS).toBe(5000);
    writes.sending("a");
    writes.sent("a", true);
    writes.sending("b");
    writes.sent("b", true);
    wait(5000);
    expect(writes.isEcho("a")).toBe(true);
    wait(1);
    expect(writes.isEcho("b")).toBe(false);
  });

  it("R17: a write that failed has no echo", () => {
    const { writes } = clock();
    writes.sending("a");
    writes.sent("a", false);
    expect(writes.isEcho("a")).toBe(false);
    // Its echo came first after all (the answer was lost): nothing is left over.
    writes.sending("a");
    expect(writes.isEcho("a")).toBe(true);
    writes.sent("a", false);
    writes.sending("a");
    writes.sent("a", true);
    expect([1, 2].map(() => writes.isEcho("a"))).toEqual([true, false]);
  });
});
