import { Icon } from "@/components/ui/Icon";
import { logTimeText } from "@/lib/rules/history";
import { mealTitle } from "@/lib/rules/meal";
import { mealLineOf } from "@/lib/rules/weaningDays";
import type { LogRow } from "@/lib/supabase/rows";
import { MealLineText } from "./MealLineText";

// Spec 2026-12-30 R72: the meals of a day, in the order given. A row says
// when, what and how much, then what the bowl had or lacked; a tap opens its
// "Bản ghi". No hook: tests call this as a plain function.
export function MealList({
  meals,
  learningFrom,
  onOpen,
}: {
  meals: LogRow[];
  learningFrom: string | null;
  onOpen: (log: LogRow) => void;
}) {
  return (
    <ul className="glass overflow-hidden rounded-[22px]">
      {meals.map((meal) => {
        const line = mealLineOf(meal, learningFrom);
        return (
          <li key={meal.id} className="border-b border-line last:border-b-0">
            <button
              type="button"
              onClick={() => onOpen(meal)}
              className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left"
            >
              <span className="w-11 shrink-0 text-[15px] font-semibold text-ink tabular-nums">
                {logTimeText(meal)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base text-ink">
                  {mealTitle(meal.details)}
                </span>
                {line && <MealLineText line={line} />}
              </span>
              <Icon
                name="chevronRight"
                size={16}
                className="shrink-0 text-muted"
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
