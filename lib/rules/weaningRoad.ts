import {
  WEANING,
  weaningStage,
  type WeaningStage,
} from "@/lib/content/weaning";
import type { StepKind } from "./milestones";

// Spec 2026-12-30 R77: a stage of the road and how its node is drawn; the
// kinds are those of the milestone timeline.
export type RoadStep = {
  stage: WeaningStage;
  kind: Exclude<StepKind, "past-missing">;
};

// Every stage of the content, in its order. R118: past the last stage no
// stage holds the baby's age, and all of them are done.
export function roadSteps(ageDays: number): RoadStep[] {
  const { stages } = WEANING;
  const own = weaningStage(ageDays);
  const current = own ? stages.indexOf(own) : stages.length;
  return stages.map((stage, index) => {
    if (index < current) return { stage, kind: "past-done" };
    if (index === current) return { stage, kind: "current" };
    return { stage, kind: index === current + 1 ? "next" : "later" };
  });
}

// R77, R118: the id of the stage that is open when the page opens: the baby's
// own, or the next one when that has no items; null past the last stage.
export function openStage(ageDays: number): string | null {
  const ahead = roadSteps(ageDays).filter((step) => step.kind !== "past-done");
  return ahead.find((step) => step.stage.items.length > 0)?.stage.id ?? null;
}

// R75: the line under "Lộ trình" on the page Ăn dặm.
export function roadDetail(ageDays: number): string {
  const own = weaningStage(ageDays);
  return own ? `Đang ở giai đoạn ${own.title}` : "Xem các giai đoạn";
}
