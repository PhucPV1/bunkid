import { z } from "zod";
import data from "@/content/weaning.vi.json";

// Spec 2026-12-30 R23: a stage of the road from milk to the family's meals.
export type WeaningStage = {
  id: string;
  // Days of age, both ends included.
  fromDay: number;
  toDay: number;
  // What the dot of the timeline reads: the month the stage begins at.
  mark: string;
  title: string;
  summary: string;
  // Meals a day at this stage; a stage before solids has none.
  meals?: { min: number; max: number };
  items: string[];
};

// A sign of a reaction to a food; a severe one calls for an ambulance.
export type ReactionSign = { code: string; name: string; severe: boolean };

export type WeaningContent = {
  reviewedAt: string;
  sources: { name: string; url: string }[];
  stages: WeaningStage[];
  avoid: string[];
  readiness: string[];
  signs: ReactionSign[];
  severeTitle: string;
  severeBody: string;
  allergenNote: string;
  newFoodNote: string;
};

const day = z.number().int().min(0);
const lines = z.array(z.string().min(1));

// The stages, what not to feed yet, the signs of readiness and of a reaction,
// with the sources each line was checked against and the day of that check.
export const WeaningContentSchema: z.ZodType<WeaningContent> = z
  .object({
    reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sources: z
      .array(z.object({ name: z.string().min(1), url: z.url() }).strict())
      .min(1),
    stages: z.array(
      z
        .object({
          id: z.string().regex(/^[a-z0-9-]{1,20}$/),
          fromDay: day,
          toDay: day,
          mark: z.string().min(1),
          title: z.string().min(1),
          summary: z.string().min(1),
          meals: z.object({ min: day, max: day }).strict().optional(),
          items: lines,
        })
        .strict(),
    ),
    avoid: lines,
    readiness: lines,
    signs: z.array(
      z
        .object({
          code: z.string().regex(/^[a-z0-9_]{1,40}$/),
          name: z.string().min(1),
          severe: z.boolean(),
        })
        .strict(),
    ),
    severeTitle: z.string().min(1),
    severeBody: z.string().min(1),
    allergenNote: z.string().min(1),
    newFoodNote: z.string().min(1),
  })
  .strict();

// Parsed once at import: a malformed content file fails loudly in tests and builds.
export const WEANING: WeaningContent = WeaningContentSchema.parse(data);

// Spec 2026-12-30 R76, R77: the line that names where all of it comes from.
export const WEANING_SOURCES = `Nguồn: ${WEANING.sources
  .map((source) => source.name)
  .join(", ")}.`;

// Spec 2026-12-30 R84, R90, R118: the stage whose days hold that age, both
// ends included; null when none does (from day 730 on).
export function weaningStage(ageDays: number): WeaningStage | null {
  return (
    WEANING.stages.find(
      (stage) => ageDays >= stage.fromDay && ageDays <= stage.toDay,
    ) ?? null
  );
}
