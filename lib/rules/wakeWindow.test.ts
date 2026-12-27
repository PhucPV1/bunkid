import { describe, expect, it } from "vitest";
import { wakeWindowMin } from "./wakeWindow";

describe("wakeWindowMin", () => {
  it("W(ageDays) follows the table at every boundary", () => {
    const cases: [number, number][] = [
      [0, 60],
      [27, 60],
      [28, 90],
      [90, 90],
      [91, 120],
      [150, 120],
      [151, 180],
      [240, 180],
      [241, 210],
      [365, 210],
      [366, 240],
    ];
    for (const [days, minutes] of cases)
      expect(wakeWindowMin(days)).toBe(minutes);
  });
});
