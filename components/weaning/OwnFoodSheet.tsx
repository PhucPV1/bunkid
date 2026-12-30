"use client";

import { useId, useState, type FormEvent } from "react";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { FOODS } from "@/lib/content/foods";
import { ownFoodErrorText } from "@/lib/data/errors";
import { useAddOwnFood } from "@/lib/data/ownFoods";
import { useOnline } from "@/lib/hooks/useOnline";
import { ownFoodDraftError, ownFoodInput } from "@/lib/rules/ownFood";
import {
  ALLERGENS,
  FOOD_GROUPS,
  type Allergen,
  type FoodGroup,
} from "@/lib/rules/weaning";
import type { OwnFoodRow } from "@/lib/supabase/rows";
import { CATEGORIES } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

// The names of the groups and of the allergens, from the content file.
const GROUP_NAME = new Map(
  FOODS.groups.map((group) => [group.code, group.name]),
);
const ALLERGEN_NAME = new Map(
  FOODS.allergens.map((allergen) => [allergen.code, allergen.name]),
);

// A chosen button is filled and ticked, so it reads without colour.
const ON = "bg-ink font-semibold text-bg";
const OFF = "glass font-medium text-ink";

// The list with the code taken out, or put at its end.
function toggled<T>(list: readonly T[], code: T): T[] {
  return list.includes(code)
    ? list.filter((other) => other !== code)
    : [...list, code];
}

// Spec 2026-12-30 R39, R40: the screen "Món của nhà", where a food of the
// family's own (a bought cereal, a home dish) is declared once: its name, the
// food groups it has and the allergens in it. "Lưu món" writes it straight to
// the server, so the button is off without the network (R17); a name another
// phone has just taken is said like one this device knows (R111). Once saved,
// the new row goes to whoever opened the screen, who takes it from there.
// The cursor is not put in the name field: the keyboard would come up while
// the sheet slides in.
export function OwnFoodSheet({
  babyId,
  taken,
  onSaved,
  onClose,
}: {
  babyId: string;
  // The names of the own foods this device knows.
  taken: readonly string[];
  onSaved: (row: OwnFoodRow) => void;
  onClose: () => void;
}) {
  const add = useAddOwnFood(babyId);
  const online = useOnline();
  const formId = useId();
  const [name, setName] = useState("");
  // In the order they were tapped; what is sent is put in order.
  const [groups, setGroups] = useState<FoodGroup[]>([]);
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  // One line for what stops "Lưu món" and for a write that failed.
  const [message, setMessage] = useState<string | null>(null);

  const dirty = name.trim() !== "" || groups.length > 0 || allergens.length > 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    // The Enter key sends the form without the button: nothing is written
    // without the network, and nothing twice.
    if (!online || add.isPending) return;
    const draft = { name, groups, allergens };
    const problem = ownFoodDraftError(draft, taken);
    if (problem) {
      setMessage(problem);
      return;
    }
    setMessage(null);
    add.mutate(ownFoodInput(draft), {
      onSuccess: (row) => onSaved(row),
      onError: (error) => setMessage(ownFoodErrorText(error)),
    });
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Món của nhà"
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
          {!online && (
            <p
              role="status"
              className="rounded-xl bg-warn-soft p-3 text-warn-ink"
            >
              Cần có mạng để lưu món của nhà.
            </p>
          )}
          <Button
            type="submit"
            form={formId}
            block
            busy={add.isPending}
            disabled={!online}
            className="min-h-14!"
          >
            Lưu món
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4 pt-1">
        <label className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Tên món</span>
          <input
            className={FIELD_INPUT}
            maxLength={40}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Trong món có</span>
          <div
            role="group"
            aria-label="Trong món có"
            className="grid grid-cols-4 gap-1.5"
          >
            {FOOD_GROUPS.map((group) => {
              const on = groups.includes(group);
              const label = GROUP_NAME.get(group) ?? group;
              return (
                <button
                  key={group}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setGroups((list) => toggled(list, group))}
                  className={cx(
                    "min-h-11 rounded-full px-1 text-center text-xs leading-4 whitespace-nowrap",
                    on ? ON : OFF,
                  )}
                >
                  {on ? `✓ ${label}` : label}
                </button>
              );
            })}
          </div>
          <p className="px-1 text-[13px] leading-[18px] text-muted">
            Xem bảng thành phần trên vỏ hộp.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Chất dễ dị ứng, nếu có</span>
          <div
            role="group"
            aria-label="Chất dễ dị ứng, nếu có"
            className="flex flex-wrap gap-2"
          >
            {ALLERGENS.map((code) => {
              const on = allergens.includes(code);
              const label = ALLERGEN_NAME.get(code) ?? code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setAllergens((list) => toggled(list, code))}
                  className={cx(
                    "inline-flex min-h-11 items-center rounded-full px-4 text-[15px]",
                    on ? ON : OFF,
                  )}
                >
                  {on ? `✓ ${label}` : label}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </Sheet>
  );
}
