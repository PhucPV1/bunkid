"use client";

import { useId, useState, type FormEvent } from "react";
import { FIELD_LABEL } from "@/components/quick/styles";
import { TimeChips } from "@/components/quick/TimeChips";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { useAddInstant } from "@/lib/data/logs";
import { mealDetails } from "@/lib/rules/logDetails";
import {
  buildMeal,
  catalogueChoices,
  choiceRows,
  mealGroups,
  mealVerdict,
  type MealAmount,
} from "@/lib/rules/meal";
import { SOLIDS_AMOUNT_OPTIONS } from "@/lib/rules/quickEntry";
import {
  timeChipError,
  timeChipToDate,
  type TimeChip,
} from "@/lib/rules/timeChips";
import { openMoment } from "@/lib/rules/typedTime";
import { CATEGORIES } from "@/lib/ui/categories";
import { FoodChooser } from "./FoodChooser";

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
export function MealSheet({
  babyId,
  userId,
  onSaved,
  onClose,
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
}) {
  const add = useAddInstant(babyId, userId);
  const formId = useId();
  // Keys of the chosen foods, in the order they were tapped.
  const [selected, setSelected] = useState<string[]>([]);
  const [amount, setAmount] = useState<MealAmount>("some");
  const [chip, setChip] = useState<TimeChip>("now");
  const [custom, setCustom] = useState(() => openMoment(new Date()));
  // One line for the three things that can stop "Lưu": no food, a wrong
  // time, a write that failed.
  const [message, setMessage] = useState<string | null>(null);

  const choices = catalogueChoices();
  const items = buildMeal({ selected, choices, amount })?.items ?? [];
  const dirty = selected.length > 0 || amount !== "some" || chip !== "now";

  function toggle(key: string) {
    setSelected((keys) =>
      keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key],
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const meal = buildMeal({ selected, choices, amount });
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
      <form id={formId} onSubmit={submit} className="flex flex-col gap-5 pt-1">
        <FoodChooser
          rows={choiceRows(choices)}
          selected={selected}
          onToggle={toggle}
          present={mealGroups(items)}
          // Until the sheet reads the meals already logged, the first day of
          // the learning days is not known (R114).
          verdict={mealVerdict({ items, learning: null })}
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
