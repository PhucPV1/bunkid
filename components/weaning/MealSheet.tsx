"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { FIELD_LABEL } from "@/components/quick/styles";
import { TimeChips } from "@/components/quick/TimeChips";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { useAddInstant } from "@/lib/data/logs";
import { useOwnFoods } from "@/lib/data/ownFoods";
import { useFirstSolidsAt, useWeaningLogs } from "@/lib/data/weaning";
import { foodKey, mealDetails } from "@/lib/rules/logDetails";
import {
  buildMeal,
  mealChoices,
  mealGroups,
  mealVerdict,
  newKeys,
  orderedRows,
  recentBowls,
  type MealAmount,
} from "@/lib/rules/meal";
import { SOLIDS_AMOUNT_OPTIONS } from "@/lib/rules/quickEntry";
import { vnDateString } from "@/lib/rules/time";
import {
  timeChipError,
  timeChipToDate,
  type TimeChip,
} from "@/lib/rules/timeChips";
import { openMoment } from "@/lib/rules/typedTime";
import {
  foodHistory,
  isLearningDay,
  latestReactions,
  learningStart,
  reactedDays,
  solidsTimes,
} from "@/lib/rules/weaningHistory";
import { CATEGORIES } from "@/lib/ui/categories";
import { FoodChooser } from "./FoodChooser";
import { OwnFoodSheet } from "./OwnFoodSheet";

// Whether two lists of keys, neither with a repeat, name the same foods.
const sameFoods = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((key) => b.includes(key));

// "Lượng" hands back a string: only one of the three amounts is taken.
function asAmount(value: string): MealAmount | null {
  return value === "little" || value === "some" || value === "lots"
    ? value
    : null;
}

// Spec 2026-12-30 R32, R38: the sheet "Ăn dặm" of the open phase. A meal is
// the foods chosen from the chips, how much the baby ate and when; "Lưu"
// writes one solids log with its foods, through the outbox like every quick
// entry.
// R18, R28: while it is open the sheet reads every meal and reaction of the
// baby, and when the first meal was: foods the baby has had come first, the
// others are tagged "mới" and saved as fresh, and a bowl that lacks groups is
// not marked during the 14 learning days. Until those have loaded the sheet
// works without them (R114, R123).
// R17, R115: the foods of the family's own are chips like the others, each
// saved with a copy of its name, groups and allergens. Until their list has
// loaded the sheet has the catalogue alone.
// R39, R40: "Thêm món của nhà" puts the screen "Món của nhà" in place of this
// sheet, as a sheet of its own. What was chosen here is kept meanwhile, and a
// food declared there comes back chosen.
// R78: opened from a suggestion of the page Lộ trình the sheet starts with
// that food chosen. The user has changed nothing by that, so closing it at
// once asks nothing.
export function MealSheet({
  babyId,
  userId,
  onSaved,
  onClose,
  chosen: suggested,
}: {
  babyId: string;
  userId: string;
  onSaved?: (saved: {
    id: string;
    type: "solids";
    details: Record<string, unknown>;
    at: Date;
  }) => void;
  onClose: () => void;
  // The foodKey of the food the sheet opens with.
  chosen?: string;
}) {
  const add = useAddInstant(babyId, userId);
  const logs = useWeaningLogs(babyId, true);
  const first = useFirstSolidsAt(babyId, true);
  const own = useOwnFoods(babyId, true);
  const formId = useId();
  // Keys of the foods chosen when the sheet opened, then of those chosen now,
  // in the order they were tapped.
  const opened = suggested === undefined ? [] : [suggested];
  const [selected, setSelected] = useState<string[]>(opened);
  const [amount, setAmount] = useState<MealAmount>("some");
  const [chip, setChip] = useState<TimeChip>("now");
  const [custom, setCustom] = useState(() => openMoment(new Date()));
  // One line for the three things that can stop "Lưu": no food, a wrong
  // time, a write that failed.
  const [message, setMessage] = useState<string | null>(null);
  // Whether the screen "Món của nhà" stands in place of this sheet.
  const [addingOwn, setAddingOwn] = useState(false);

  // The chips: the catalogue, then the family's own foods. Worked out once
  // for each list of those: what is below is worked out from it.
  const ownFoods = own.data;
  const choices = useMemo(() => mealChoices(ownFoods), [ownFoods]);
  // What the list of meals says, worked out once for each list: with a few
  // thousand logs, doing it at every tap on a chip would be felt.
  const list = logs.data;
  const book = useMemo(() => {
    const history = list ? foodHistory(list) : null;
    // The earliest meal of the list: the server's answer may not count it yet.
    let earliest: string | null = null;
    for (const at of list ? solidsTimes(list) : [])
      if (earliest === null || Date.parse(at) < Date.parse(earliest))
        earliest = at;
    return {
      history,
      rows: orderedRows(history, choices),
      fresh: newKeys(history, choices),
      bowls: list ? recentBowls(list, choices) : [],
      reacted: list
        ? reactedDays(latestReactions(list))
        : new Map<string, string>(),
      earliest,
    };
  }, [list, choices]);

  const items = buildMeal({ selected, choices, amount })?.items ?? [];
  const dirty =
    !sameFoods(selected, opened) || amount !== "some" || chip !== "now";

  // The food the sheet opened with may stand far along its row: the row starts
  // scrolled to it. Only the row's own scrollLeft is set: scrollIntoView() and
  // focus() would make iOS Safari scroll the whole sheet, which is still
  // sliding up (Sheet).
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (suggested === undefined) return;
    const food = form.current?.querySelector(
      '[role="group"] > [aria-pressed="true"]',
    );
    const row = food?.parentElement;
    if (!food || !row) return;
    const at = food.getBoundingClientRect();
    const frame = row.getBoundingClientRect();
    row.scrollLeft += at.left + at.width / 2 - (frame.left + frame.width / 2);
    // Once, when the sheet opens: after that the row is the user's to scroll.
  }, []);

  // The day the meal is judged by is the day of the time chosen; a time
  // "Lưu" would refuse as empty or broken counts as now.
  const now = new Date();
  const chosen = timeChipToDate(chip, now, custom.text);
  const at = Number.isNaN(chosen.getTime()) ? now : chosen;
  // §7.0: the meal being written is in hand too. first.data is undefined
  // while the query loads and when it failed: the first day is not known.
  const start = learningStart(first.data, [
    ...(book.earliest === null ? [] : [book.earliest]),
    at.toISOString(),
  ]);
  const learning =
    start === null ? null : isLearningDay(vnDateString(at), start);

  function toggle(key: string) {
    setSelected((keys) =>
      keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key],
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const meal = buildMeal({
      selected,
      choices,
      amount,
      history: book.history,
    });
    if (meal === null) {
      setMessage("Chọn ít nhất một món");
      return;
    }
    // The schema takes at most 20 foods (R11): a bigger bowl would be saved
    // as a log no screen can read.
    if (mealDetails(meal) === null) {
      setMessage("Chọn tối đa 20 món");
      return;
    }
    const now = new Date();
    const when = timeChipToDate(chip, now, custom.text);
    const timeError = timeChipError(when, now);
    if (timeError) {
      setMessage(timeError);
      return;
    }
    setMessage(null);
    add.mutate(
      { type: "solids", details: meal, at: when },
      {
        onSuccess: (id) => {
          onSaved?.({ id, type: "solids", details: meal, at: when });
          onClose();
        },
        onError: (error) => setMessage(toVietnameseError(error)),
      },
    );
  }

  // A second sheet, not this one with another title: a Sheet that was closed
  // stays below the screen until its dialog is gone. The hooks above go on
  // running, so the chosen foods, the amount and the time are there again
  // when this sheet comes back.
  if (addingOwn)
    return (
      <OwnFoodSheet
        babyId={babyId}
        // Empty while the list has not loaded: the server then refuses a
        // name that is taken.
        taken={(ownFoods ?? []).map((food) => food.name)}
        onSaved={(row) => {
          // The write has put the row among the family's foods already.
          const key = foodKey({ own: row.id });
          setSelected((keys) => (keys.includes(key) ? keys : [...keys, key]));
          setAddingOwn(false);
        }}
        onClose={() => setAddingOwn(false)}
      />
    );

  return (
    <Sheet
      open
      onClose={onClose}
      title="Ăn dặm"
      art={CATEGORIES.solids.art}
      iconColor={CATEGORIES.solids.token}
      dirty={dirty}
      footer={
        <div className="flex flex-col gap-2">
          {message && (
            <p role="alert" className="text-[15px] text-danger">
              {message}
            </p>
          )}
          <Button
            type="submit"
            form={formId}
            block
            busy={add.isPending}
            className="min-h-14!"
          >
            Lưu
          </Button>
        </div>
      }
    >
      <form
        ref={form}
        id={formId}
        onSubmit={submit}
        className="flex flex-col gap-4 pt-1"
      >
        <FoodChooser
          rows={book.rows}
          selected={selected}
          onToggle={toggle}
          present={mealGroups(items)}
          verdict={mealVerdict({ items, learning })}
          newKeys={book.fresh}
          bowls={book.bowls}
          onBowl={(keys) => setSelected([...keys])}
          reacted={book.reacted}
          onAddOwn={() => setAddingOwn(true)}
        />
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Lượng</span>
          <Segmented
            label="Lượng"
            options={SOLIDS_AMOUNT_OPTIONS}
            value={amount}
            onChange={(next) => {
              const picked = asAmount(next);
              if (picked) setAmount(picked);
            }}
          />
        </div>
        <TimeChips
          chip={chip}
          custom={custom}
          onChip={setChip}
          onCustom={setCustom}
        />
      </form>
    </Sheet>
  );
}
