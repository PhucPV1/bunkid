import { describe, expect, it } from "vitest";
import { WEANING } from "@/lib/content/weaning";
import { openStage, roadDetail, roadSteps } from "./weaningRoad";

// Spec 2026-12-30 R77, R118 (T23): where a baby of that age stands on the road.
describe("roadSteps", () => {
  it("D/C1: the stages behind the baby are done, then come its own, the next one and the later ones; past the last stage all four are done", () => {
    const kinds = (ageDays: number) =>
      roadSteps(ageDays).map((step) => step.kind);
    expect(kinds(150)).toEqual(["current", "next", "later", "later"]);
    expect(kinds(183)).toEqual(["past-done", "current", "next", "later"]);
    expect(kinds(300)).toEqual(["past-done", "past-done", "current", "next"]);
    expect(kinds(400)).toEqual([
      "past-done",
      "past-done",
      "past-done",
      "current",
    ]);
    expect(kinds(800)).toEqual([
      "past-done",
      "past-done",
      "past-done",
      "past-done",
    ]);
    // Each step holds its stage, in the order of the content.
    expect(roadSteps(183).map((step) => step.stage)).toEqual(WEANING.stages);
  });
});

describe("openStage", () => {
  it("D/C2: the baby's own stage is open, or the next one when that has nothing to show; none past the last stage", () => {
    expect([150, 182, 183, 300, 400, 729, 730].map(openStage)).toEqual([
      "6-8m",
      "6-8m",
      "6-8m",
      "9-11m",
      "12-23m",
      "12-23m",
      null,
    ]);
  });
});

// Spec 2026-12-30 R75 (T21): the line under "Lộ trình" on the page Ăn dặm.
describe("roadDetail", () => {
  it("D/C3: names the stage of the baby's age, or offers the stages when none holds it", () => {
    expect(roadDetail(212)).toBe("Đang ở giai đoạn 6–8 tháng");
    expect(roadDetail(132)).toBe("Đang ở giai đoạn Trước 6 tháng");
    expect(roadDetail(820)).toBe("Xem các giai đoạn");
  });
});
