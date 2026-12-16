import { describe, expect, it } from "vitest";
import { LENGTH_CHIPS, minutesText } from "./timerMinutes";

// Spec 2026-12-16 R4 (T2).
describe("LENGTH_CHIPS", () => {
  it("has the chips of every timer type, in order", () => {
    const labels = (type: keyof typeof LENGTH_CHIPS) =>
      LENGTH_CHIPS[type].map((chip) => chip.label);
    expect(labels("breast")).toEqual(["5p", "10p", "15p", "20p", "30p"]);
    expect(labels("sleep")).toEqual([
      "20p",
      "30p",
      "45p",
      "1 giờ",
      "1g30",
      "2 giờ",
      "3 giờ",
    ]);
    expect(labels("pump")).toEqual(["10p", "15p", "20p", "30p", "45p"]);
    expect(labels("tummy")).toEqual(["3p", "5p", "10p", "15p", "20p"]);
    expect(LENGTH_CHIPS.sleep.map((chip) => chip.minutes)).toEqual([
      20, 30, 45, 60, 90, 120, 180,
    ]);
    expect(LENGTH_CHIPS.tummy.map((chip) => chip.minutes)).toEqual([
      3, 5, 10, 15, 20,
    ]);
  });
});

describe("minutesText", () => {
  it("writes 0 in words and the rest like the app does", () => {
    expect(minutesText(0)).toBe("dưới 1 phút");
    expect(minutesText(47)).toBe("47 phút");
    expect(minutesText(125)).toBe("2 giờ 05 phút");
  });
});
