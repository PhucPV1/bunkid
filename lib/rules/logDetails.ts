import { z } from "zod";
import {
  ALLERGENS,
  FOOD_GROUPS,
  type Allergen,
  type FoodGroup,
} from "./weaning";

export const LOG_TYPES = [
  "breast",
  "bottle",
  "sleep",
  "diaper",
  "medicine",
  "temperature",
  "pump",
  "tummy",
  "solids",
  "water",
  "bath",
  "note",
  "symptom",
  "reaction",
] as const;
export type LogType = (typeof LOG_TYPES)[number];

export const TIMER_TYPES: readonly LogType[] = [
  "breast",
  "sleep",
  "pump",
  "tummy",
];
export function isTimerType(type: LogType): boolean {
  return TIMER_TYPES.includes(type);
}

const STOOL_COLORS = [
  "yellow",
  "green",
  "brown",
  "black",
  "pale",
  "red",
] as const;
export type StoolColor = (typeof STOOL_COLORS)[number];

const breast = z.object({ side: z.enum(["left", "right"]) }).strict();
const bottle = z
  .object({
    ml: z.number().int().min(1).max(400),
    milk: z.enum(["breast_milk", "formula"]),
  })
  .strict();
const empty = z.object({}).strict();
const diaper = z
  .object({
    wet: z.boolean(),
    dirty: z.boolean(),
    stoolColor: z.enum(STOOL_COLORS).optional(),
  })
  .strict()
  .refine((d) => d.wet || d.dirty, { message: "Chọn ít nhất ướt hoặc bẩn" });
export const MEDICINE_UNITS = [
  "ml",
  "mg",
  "giọt",
  "viên",
  "gói",
  "ống",
] as const;
const medicine = z
  .object({
    name: z.string().trim().min(1).max(80),
    amount: z.number().positive().max(1000),
    unit: z.enum(MEDICINE_UNITS),
    antipyretic: z.boolean(),
  })
  .strict();
const temperature = z
  .object({
    celsius: z.number().min(34).max(43),
    method: z.enum(["nach", "tran", "tai", "hau_mon"]),
  })
  .strict();
const pump = z
  .object({
    mlLeft: z.number().int().min(0).max(500).optional(),
    mlRight: z.number().int().min(0).max(500).optional(),
  })
  .strict();
// Spec 2026-11-17 §3.1: four instant types. An empty reaction is left out, not stored as "".
const typedMeal = z
  .object({
    food: z.string().trim().min(1).max(80),
    amount: z.enum(["little", "some", "lots"]),
    isNew: z.boolean(),
    reaction: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

// A food of the family's own carries a copy of its name, food groups and
// allergens, so a later change to the food leaves the meal as it was eaten.
export type MealItem =
  | { id: string; fresh?: true }
  | {
      own: string;
      name: string;
      groups: FoodGroup[];
      allergens: Allergen[];
      fresh?: true;
    };
export type MealDetails = {
  items: MealItem[];
  amount: "little" | "some" | "lots";
};

const noRepeat = (codes: string[]) => new Set(codes).size === codes.length;
// A food is known by its id in the catalogue or by the id of the family's own
// food; the two never meet, so a list has no repeat when its keys have none.
// A uuid is the same in either letter case.
export const foodKey = (food: { id: string } | { own: string }) =>
  "id" in food ? `id ${food.id}` : `own ${food.own.toLowerCase()}`;
// An id of the catalogue, or the code of a sign of a reaction. One the content
// no longer has is still valid here (spec 2026-12-30 R13); it is only skipped
// when the log is shown or counted.
const contentCode = z.string().regex(/^[a-z0-9_]{1,40}$/);
const ownFoodName = z.string().trim().min(1).max(40);
// A food the baby had not eaten before this meal; no other value is stored.
const fresh = z.literal(true).optional();
const mealItem = z.union([
  z.object({ id: contentCode, fresh }).strict(),
  z
    .object({
      own: z.uuid(),
      name: ownFoodName,
      groups: z.array(z.enum(FOOD_GROUPS)).min(1).max(4).refine(noRepeat, {
        message: "Nhóm chất bị lặp",
      }),
      allergens: z.array(z.enum(ALLERGENS)).max(9).refine(noRepeat, {
        message: "Chất dễ dị ứng bị lặp",
      }),
      fresh,
    })
    .strict(),
]);
// Spec 2026-12-30 R11: a meal as the list of its foods.
const meal: z.ZodType<MealDetails> = z
  .object({
    items: z.array(mealItem).min(1).max(20),
    amount: z.enum(["little", "some", "lots"]),
  })
  .strict()
  .refine((d) => noRepeat(d.items.map(foodKey)), { message: "Món bị lặp" });
// A meal typed by hand, as before, or a meal with foods.
const solids = z.union([typedMeal, meal]);

// The meal with foods of a solids log; null for a meal typed by hand and for
// anything that cannot be read.
export function mealDetails(details: unknown): MealDetails | null {
  const parsed = meal.safeParse(details);
  return parsed.success ? parsed.data : null;
}
const water = z.object({ ml: z.number().int().min(1).max(500) }).strict();
const note = z.object({ text: z.string().trim().min(1).max(500) }).strict();
// Spec 2026-11-26 §3.1: codes of content/triage.vi.json. A code the content no
// longer has is still valid here; it is only skipped when the log is shown.
const symptom = z
  .object({
    codes: z
      .array(z.string().regex(/^[a-z0-9_]{1,40}$/))
      .min(1)
      .max(30),
    note: z.string().trim().min(1).max(200).optional(),
  })
  .strict()
  .refine((d) => new Set(d.codes).size === d.codes.length, {
    message: "Triệu chứng bị lặp",
  });

// A food of the family's own is kept with its name, to read the log by.
export type ReactionFood = { id: string } | { own: string; name: string };
export type ReactionDetails = {
  foods: ReactionFood[];
  signs: string[];
  note?: string;
};

// Spec 2026-12-30 R12: what the baby showed after eating: the foods it may
// come from, and the signs as codes of content/weaning.vi.json.
const reaction: z.ZodType<ReactionDetails> = z
  .object({
    foods: z
      .array(
        z.union([
          z.object({ id: contentCode }).strict(),
          z.object({ own: z.uuid(), name: ownFoodName }).strict(),
        ]),
      )
      .min(1)
      .max(10),
    signs: z.array(contentCode).min(1).max(10),
    note: z.string().trim().min(1).max(200).optional(),
  })
  .strict()
  .refine((d) => noRepeat(d.foods.map(foodKey)), { message: "Món bị lặp" })
  .refine((d) => noRepeat(d.signs), { message: "Dấu hiệu bị lặp" });

export const detailsSchemas = {
  breast,
  bottle,
  sleep: empty,
  diaper,
  medicine,
  temperature,
  pump,
  tummy: empty,
  solids,
  water,
  bath: empty,
  note,
  symptom,
  reaction,
} satisfies Record<LogType, z.ZodType>;

export type LogDetails = {
  [K in LogType]: z.infer<(typeof detailsSchemas)[K]>;
};
