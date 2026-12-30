import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWeaningPhase } from "./useWeaningPhase";

// Under renderToStaticMarkup React always reads the server's snapshot, which
// is "off". The tests need what this device holds, so the hook reads it.
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  const useSyncExternalStore: typeof actual.useSyncExternalStore = (
    _subscribe,
    getSnapshot,
  ) => getSnapshot();
  return { ...actual, useSyncExternalStore };
});

// 10:00 in Vietnam on 30/12/2026.
const NOW = new Date("2026-12-30T03:00:00.000Z");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Probe({ dob, role }: { dob: string; role: string }) {
  return createElement("p", null, useWeaningPhase(dob, role));
}
const phase = (dob: string, role: string) =>
  renderToStaticMarkup(createElement(Probe, { dob, role }));

// Spec 2026-12-30 R1, R5: the phase of Ăn dặm on this device.
describe("useWeaningPhase", () => {
  it("B1 C13: without a try-out the phase follows the baby's age", () => {
    expect(typeof window).toBe("undefined");
    // 212, 111 and 163 days old.
    expect(phase("2026-06-01", "owner")).toBe("<p>open</p>");
    expect(phase("2026-09-10", "owner")).toBe("<p>closed</p>");
    expect(phase("2026-07-20", "member")).toBe("<p>preview</p>");
  });

  it("B1 C19: the key kept on this device opens the phase for the owner, and for nobody else", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === "kb.weaning.tryOut" ? "1" : null),
        setItem: () => {},
        removeItem: () => {},
      },
    });
    expect(phase("2026-09-10", "owner")).toBe("<p>open</p>");
    expect(phase("2026-07-20", "owner")).toBe("<p>open</p>");
    expect(phase("2026-09-10", "member")).toBe("<p>closed</p>");
  });
});
