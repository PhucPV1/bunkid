import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

// Spec 2026-12-26 R1: every page is a static shell, so a tab opened once is
// not asked for again while the app stays open.
describe("next.config", () => {
  it("keeps static pages in the client for 7 days", () => {
    expect(nextConfig.experimental?.staleTimes?.static).toBe(7 * 24 * 60 * 60);
  });
});
