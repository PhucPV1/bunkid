import { describe, expect, it } from "vitest";
import { recentSince } from "./logs";

const HOUR = 3_600_000;

// Spec 2026-12-26 (tăng tốc) R15 (T8).
describe("recentSince", () => {
  it("is the start of the hour 72 hours ago, so the address holds for an hour", () => {
    const at = (iso: string) => recentSince(new Date(iso));
    expect(at("2026-12-26T03:00:00.000Z")).toBe("2026-12-23T03:00:00.000Z");
    expect(at("2026-12-26T03:00:00.001Z")).toBe("2026-12-23T03:00:00.000Z");
    expect(at("2026-12-26T03:59:59.999Z")).toBe("2026-12-23T03:00:00.000Z");
    expect(at("2026-12-26T04:00:00.000Z")).toBe("2026-12-23T04:00:00.000Z");
  });

  it("always covers the full 72 hours and less than one more", () => {
    for (let minute = 0; minute < 180; minute += 7) {
      const now = new Date(
        Date.parse("2026-12-26T03:00:00Z") + minute * 60_000,
      );
      const covered = now.getTime() - Date.parse(recentSince(now));
      expect(covered).toBeGreaterThanOrEqual(72 * HOUR);
      expect(covered).toBeLessThan(73 * HOUR);
    }
  });
});
