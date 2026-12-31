import { z } from "zod";
import data from "@/content/foods.vi.json";
import {
  ALLERGENS,
  FOOD_GROUPS,
  type Allergen,
  type FoodGroup,
} from "@/lib/rules/weaning";

// Spec 2026-12-30 R19: a food of the catalogue. `animal` marks meat, fish,
// egg and dairy; `allergen` the group of common allergens it belongs to.
export type Food = {
  id: string;
  name: string;
  group: FoodGroup;
  animal?: "flesh" | "egg" | "dairy";
  allergen?: Allergen;
};

export type FoodsContent = {
  reviewedAt: string;
  sources: { name: string; url: string }[];
  groups: { code: FoodGroup; name: string }[];
  allergens: { code: Allergen; name: string }[];
  foods: Food[];
};

// The catalogue of Ăn dặm, with the sources each line was checked against
// and the day of that check.
export const FoodsContentSchema: z.ZodType<FoodsContent> = z
  .object({
    reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    sources: z
      .array(z.object({ name: z.string().min(1), url: z.url() }).strict())
      .min(1),
    groups: z.array(
      z.object({ code: z.enum(FOOD_GROUPS), name: z.string().min(1) }).strict(),
    ),
    allergens: z.array(
      z.object({ code: z.enum(ALLERGENS), name: z.string().min(1) }).strict(),
    ),
    foods: z.array(
      z
        .object({
          id: z.string().regex(/^[a-z0-9_]{1,40}$/),
          name: z.string().min(1),
          group: z.enum(FOOD_GROUPS),
          animal: z.enum(["flesh", "egg", "dairy"]).optional(),
          allergen: z.enum(ALLERGENS).optional(),
        })
        .strict(),
    ),
  })
  .strict();

// Parsed once at import: a malformed content file fails loudly in tests and builds.
export const FOODS: FoodsContent = FoodsContentSchema.parse(data);

const BY_ID = new Map(FOODS.foods.map((food) => [food.id, food]));

// Spec 2026-12-30 R13: an id the catalogue no longer has finds nothing.
export function foodById(id: string): Food | undefined {
  return BY_ID.get(id);
}

const GROUP_NAME = new Map(
  FOODS.groups.map((group) => [group.code, group.name]),
);

// Spec 2026-12-30 R20: "Tinh bột", "Đạm", "Rau quả", "Chất béo".
export function foodGroupName(code: FoodGroup): string {
  return GROUP_NAME.get(code) ?? code;
}
