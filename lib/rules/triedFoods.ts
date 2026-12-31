import { FOODS } from "@/lib/content/foods";
import { formatDayFull, formatDayShort } from "./days";
import { type LogLike, signNames } from "./describeLog";
import { foodKey, mealDetails } from "./logDetails";
import { choiceRows, mealChoices, ownChoices, type OwnFoodLike } from "./meal";
import type { ReactionChoice } from "./reaction";
import { vnDateString } from "./time";
import { type Allergen, FOOD_GROUPS, type FoodGroup } from "./weaning";
import {
  allergenStates,
  type AllergenState,
  foodHistory,
  latestReactions,
} from "./weaningHistory";

// Spec 2026-12-30 R50–R54: what the page "Bé đã thử" says. Every function here
// reads the whole-life list of Ăn dặm, whose logs may be of any type and in any
// order.

// R51: one row of "Nhóm dễ dị ứng".
export type AllergenRow = {
  code: Allergen;
  name: string;
  detail: string | null;
  chip: {
    text: "Có phản ứng" | "Ổn" | "Chưa thử";
    tone: "danger" | "good" | "neutral";
  };
};

const ALLERGEN_NAME = new Map(
  FOODS.allergens.map((allergen) => [allergen.code, allergen.name]),
);

function allergenText(
  state: AllergenState,
): Pick<AllergenRow, "detail" | "chip"> {
  if (state.state === "reacted") {
    const { food, day, sign } = state;
    return {
      detail: sign === null ? `${food} ${day}` : `${food} ${day}: ${sign}`,
      chip: { text: "Có phản ứng", tone: "danger" },
    };
  }
  if (state.state === "tried")
    return {
      detail: `Đã ăn ${state.meals} lần`,
      chip: { text: "Ổn", tone: "good" },
    };
  return { detail: null, chip: { text: "Chưa thử", tone: "neutral" } };
}

// The nine rows, in the order of allergenStates: those with a reaction first,
// then those tried, then the rest. ownFoods: as there.
export function allergenRows(
  logs: readonly LogLike[],
  ownFoods: readonly OwnFoodLike[] = [],
): AllergenRow[] {
  return allergenStates(logs, ownFoods).map((state) => ({
    code: state.code,
    name: ALLERGEN_NAME.get(state.code) ?? state.code,
    ...allergenText(state),
  }));
}

// R53: a chip of "Theo nhóm chất". own: a food of the family's own. A food that
// caused a reaction reads so whether or not a meal of the list has it.
export type BookFood = {
  key: string;
  name: string;
  own: boolean;
  state: "reacted" | "tried" | "untried";
};
// tried: how many of the row's foods a meal of the list has.
export type BookRow = { group: FoodGroup; tried: number; foods: BookFood[] };

// The own foods the meals name, each as its latest meal kept it.
function ownFoodsOfMeals(logs: readonly LogLike[]): OwnFoodLike[] {
  const latest = new Map<string, { at: number; food: OwnFoodLike }>();
  for (const log of logs) {
    if (log.type !== "solids") continue;
    const at = Date.parse(log.started_at);
    for (const item of mealDetails(log.details)?.items ?? []) {
      if (!("own" in item)) continue;
      const key = foodKey(item);
      const had = latest.get(key);
      if (had && had.at >= at) continue;
      const { own: id, name, groups, allergens } = item;
      latest.set(key, { at, food: { id, name, groups, allergens } });
    }
  }
  return [...latest.values()].map(({ food }) => food);
}

// The four rows of chips: the foods of the catalogue in its order, then the
// family's own by name, each in the row of its first group. A food still in
// ownFoods goes by its row there; one deleted since goes by what its latest
// meal kept. ownFoods: the family's list; [] while it has not loaded.
export function bookRows(
  logs: readonly LogLike[],
  ownFoods: readonly OwnFoodLike[],
): BookRow[] {
  const history = foodHistory(logs);
  const reactions = latestReactions(logs);
  const listed = new Set(ownChoices(ownFoods).map((choice) => choice.key));
  const deleted = ownFoodsOfMeals(logs).filter(
    (food) => !listed.has(foodKey({ own: food.id })),
  );
  const rows = choiceRows(mealChoices([...ownFoods, ...deleted]));
  return FOOD_GROUPS.map((group) => ({
    group,
    tried: rows[group].filter(({ key }) => history.has(key)).length,
    foods: rows[group].map(({ key, name, item }) => ({
      key,
      name,
      own: "own" in item,
      state: reactions.has(key)
        ? "reacted"
        : history.has(key)
          ? "tried"
          : "untried",
    })),
  }));
}

// R57: a food of the page as the sheet "Phản ứng sau ăn" takes it. The key is
// foodKey's: "id …" for the catalogue, "own …" for the family's own.
export function bookChoice({ key, name, own }: BookFood): ReactionChoice {
  return {
    key,
    food: own
      ? { own: key.slice("own ".length), name }
      : { id: key.slice("id ".length) },
    name,
  };
}

// R54: what the popup of a food says. tried: whether a meal of the list has
// it. lines: one a paragraph. note: the note of its latest reaction, as it was
// written.
export type FoodFacts = {
  tried: boolean;
  lines: string[];
  note: string | null;
};

const dayOf = (at: string) => vnDateString(new Date(at));

export function foodFacts(
  key: string,
  logs: readonly LogLike[],
  babyName: string,
): FoodFacts {
  const eaten = foodHistory(logs).get(key);
  const reaction = latestReactions(logs).get(key);
  const lines = eaten
    ? [
        `Lần đầu ${formatDayFull(dayOf(eaten.firstAt))}`,
        `Đã ăn ${eaten.meals} lần`,
      ]
    : [`${babyName} chưa thử món này.`];
  // Told also when the meal that had the food is gone: a reaction that was
  // written down is not hidden.
  if (reaction) {
    const signs = signNames(reaction.signs);
    lines.push(
      `Phản ứng ${formatDayShort(dayOf(reaction.at))}${signs && `: ${signs}`}`,
    );
  }
  return { tried: eaten !== undefined, lines, note: reaction?.note ?? null };
}
