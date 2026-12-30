import { FIELD_LABEL, VALUE_CHIP } from "@/components/quick/styles";
import { FOODS } from "@/lib/content/foods";
import type { Bowl, FoodChoice, MealVerdict } from "@/lib/rules/meal";
import { FOOD_GROUPS, type FoodGroup } from "@/lib/rules/weaning";
import { FOOD_GROUP_DOT } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// The name of each group, from the content file.
const GROUP_NAME = new Map(
  FOODS.groups.map((group) => [group.code, group.name]),
);
const nameOf = (group: FoodGroup) => GROUP_NAME.get(group) ?? group;

const TONE = {
  muted: "text-muted",
  good: "text-good",
  warn: "text-warn",
} as const;

// A row of chips that never wraps: it scrolls sideways and runs to the edges
// of the sheet, whose body has px-5.
const CHIP_ROW =
  "-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

// Spec 2026-12-30 R33–R37: what a meal is chosen with. On top, four tiles say
// which food groups the bowl has, with one line under them; then the bowls
// the baby had lately, when there are any; then one row of chips for each
// group. A chosen food and a group the bowl has are ticked, a missing group
// has a dashed border, and a food that caused a reaction has "!" and, once
// chosen, a line of its own: nothing reads by colour alone.
// R39: the label line of the first group ends with the text button "Thêm món
// của nhà", when the sheet has somewhere to go with it.
// No state and no hook of its own: the sheet holds the chosen keys.
export function FoodChooser({
  rows,
  selected,
  onToggle,
  present,
  verdict,
  newKeys,
  bowls,
  onBowl,
  reacted,
  onAddOwn,
}: {
  // The chips of each row, in the order to draw them.
  rows: Record<FoodGroup, FoodChoice[]>;
  // Keys of the chosen foods.
  selected: readonly string[];
  onToggle: (key: string) => void;
  // The groups the bowl covers.
  present: readonly FoodGroup[];
  verdict: MealVerdict;
  // Foods the baby has not had yet: those of the catalogue carry the tag
  // "mới". A food of the family's own carries "của nhà" instead.
  newKeys?: ReadonlySet<string>;
  // "Bát gần đây": a tap on one puts its foods in place of the chosen ones.
  bowls?: readonly Bowl[];
  onBowl?: (keys: readonly string[]) => void;
  // Foods that caused a reaction: foodKey → "dd/mm" of the latest one.
  reacted?: ReadonlyMap<string, string>;
  // "Thêm món của nhà": opens the screen where a food of the family's own is
  // declared. Without it there is no such button.
  onAddOwn?: () => void;
}) {
  // R37: the chosen foods that caused a reaction, in the order of the rows
  // and of their chips.
  const warned = FOOD_GROUPS.flatMap((group) =>
    rows[group].filter(
      (choice) => selected.includes(choice.key) && reacted?.has(choice.key),
    ),
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <div className="grid grid-cols-4 gap-1.5">
          {FOOD_GROUPS.map((group) => {
            const has = present.includes(group);
            return (
              <span
                key={group}
                className={cx(
                  "flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap",
                  has
                    ? "bg-good-soft font-semibold text-good-ink"
                    : "border border-dashed border-muted font-medium text-muted",
                )}
              >
                {has ? `✓ ${nameOf(group)}` : nameOf(group)}
              </span>
            );
          })}
        </div>
        {verdict.text !== null && (
          <p
            className={cx(
              "px-1 text-[13px] leading-[18px] font-semibold",
              TONE[verdict.tone],
            )}
          >
            {verdict.text}
          </p>
        )}
        {warned.map((choice) => (
          <p
            key={choice.key}
            className="px-1 text-[13px] leading-[18px] font-semibold text-danger"
          >
            {`${choice.name} từng gây phản ứng ngày ${reacted?.get(choice.key)}.`}
          </p>
        ))}
      </div>
      {bowls && bowls.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Bát gần đây</span>
          <div role="group" aria-label="Bát gần đây" className={CHIP_ROW}>
            {bowls.map((bowl) => (
              // Something to do, not something that is on or off: no
              // aria-pressed.
              <button
                key={bowl.keys.join("|")}
                type="button"
                onClick={() => onBowl?.(bowl.keys)}
                className={cx(VALUE_CHIP, "shrink-0 whitespace-nowrap")}
              >
                {bowl.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {FOOD_GROUPS.map((group, index) => {
        const label = (
          <span className={cx(FIELD_LABEL, "flex items-center gap-1.5")}>
            <span
              aria-hidden="true"
              className={cx("size-2 rounded-full", FOOD_GROUP_DOT[group])}
            />
            {nameOf(group)}
          </span>
        );
        return (
          <div key={group} className="flex flex-col gap-1.5">
            {index === 0 && onAddOwn ? (
              <div className="flex items-center justify-between gap-3">
                {label}
                {/* 44 px to tap on a line of 18: the button reaches 13 px up
                  into the gap above the line and stops where the chips
                  start. Reaching into the chips would hand them the taps on
                  that strip: they come later in the tree. The row centres
                  what is left of the button after its margins, whose middle
                  is 3.5 px above the label's: the padding puts the words
                  back on the label's line. */}
                <button
                  type="button"
                  onClick={onAddOwn}
                  className="-mt-[13px] -mb-1.5 inline-flex min-h-11 items-center pt-[7px] text-[13px] leading-[18px] font-semibold whitespace-nowrap text-accent-text"
                >
                  Thêm món của nhà
                </button>
              </div>
            ) : (
              label
            )}
            <div role="group" aria-label={nameOf(group)} className={CHIP_ROW}>
              {rows[group].map((choice) => {
                const on = selected.includes(choice.key);
                // R34: "!" only while the food is not chosen; chosen, it looks
                // like every chosen chip and has its line above.
                const alarm = !on && reacted?.has(choice.key) === true;
                const label = on
                  ? `✓ ${choice.name}`
                  : alarm
                    ? `! ${choice.name}`
                    : choice.name;
                // R34: a food of the family's own says so, new or not; of the
                // catalogue's foods, those the baby has not had are "mới".
                const tag =
                  "own" in choice.item
                    ? "của nhà"
                    : newKeys?.has(choice.key)
                      ? "mới"
                      : null;
                return (
                  <button
                    key={choice.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onToggle(choice.key)}
                    className={cx(
                      "inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[15px] whitespace-nowrap",
                      on
                        ? "bg-ink font-semibold text-bg"
                        : alarm
                          ? "bg-danger-soft font-medium text-danger-ink"
                          : "glass font-medium text-ink",
                    )}
                  >
                    {tag ? (
                      <>
                        {/* The space is for whoever hears the name read out. */}
                        {`${label} `}
                        {/* In the chip's own text colour, on or off: it reads
                          on both, without a faded shade. */}
                        <span className="ml-1.5 rounded-full border border-current px-1.5 text-[11px] leading-[14px] font-semibold">
                          {tag}
                        </span>
                      </>
                    ) : (
                      label
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
