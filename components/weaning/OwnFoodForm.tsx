"use client";

import { useId, useState, type FormEvent } from "react";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { FOODS } from "@/lib/content/foods";
import { ownFoodErrorText } from "@/lib/data/errors";
import { useOnline } from "@/lib/hooks/useOnline";
import {
  ownFoodDraftError,
  ownFoodInput,
  type OwnFoodInput,
} from "@/lib/rules/ownFood";
import { ALLERGENS, FOOD_GROUPS } from "@/lib/rules/weaning";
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

const NEW_FOOD: OwnFoodInput = { name: "", groups: [], allergens: [] };

// The list with the code taken out, or put at its end.
function toggled<T>(list: readonly T[], code: T): T[] {
  return list.includes(code)
    ? list.filter((other) => other !== code)
    : [...list, code];
}
// Whether two lists of codes, neither with a repeat, hold the same ones.
const sameCodes = <T,>(a: readonly T[], b: readonly T[]) =>
  a.length === b.length && a.every((code) => b.includes(code));

// What a write calls when it did not go through.
type OnError = (error: unknown) => void;

// Spec 2026-12-30 R39–R41: the sheet "Món của nhà", for a new food and for one
// that is there already: its name, the food groups it has and the allergens in
// it. Whoever draws it does the writing, straight to the server, so without
// the network the buttons are off (R17). What stops "Lưu món", and why a write
// failed, are said on one line above it.
// The cursor is not put in the name field: the keyboard would come up while
// the sheet slides in.
export function OwnFoodForm({
  initial = NEW_FOOD,
  taken,
  saving,
  deleting = false,
  onSave,
  onDelete,
  onClose,
}: {
  // What the sheet opens with; closing it asks only about what was changed.
  initial?: OwnFoodInput;
  // The names of the other own foods this device knows.
  taken: readonly string[];
  // Whether each of the two writes is on its way.
  saving: boolean;
  deleting?: boolean;
  onSave: (food: OwnFoodInput, onError: OnError) => void;
  // Left out for a new food: there is nothing to delete yet.
  onDelete?: (onError: OnError) => void;
  onClose: () => void;
}) {
  const online = useOnline();
  const formId = useId();
  const [name, setName] = useState(initial.name);
  // In the order they were tapped; what is sent is put in order.
  const [groups, setGroups] = useState(initial.groups);
  const [allergens, setAllergens] = useState(initial.allergens);
  // One line for what stops "Lưu món" and for a write that failed.
  const [message, setMessage] = useState<string | null>(null);
  // Whether "Xóa món này?" is asked.
  const [asking, setAsking] = useState(false);

  const locked = !online || saving || deleting;
  const dirty =
    name.trim() !== initial.name ||
    !sameCodes(groups, initial.groups) ||
    !sameCodes(allergens, initial.allergens);
  const onError: OnError = (error) => setMessage(ownFoodErrorText(error));

  function submit(event: FormEvent) {
    event.preventDefault();
    // The Enter key sends the form without the button: nothing is written
    // without the network, and nothing twice.
    if (locked) return;
    const draft = { name, groups, allergens };
    const problem = ownFoodDraftError(draft, taken);
    setMessage(problem);
    if (!problem) onSave(ownFoodInput(draft), onError);
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Món của nhà"
      art={CATEGORIES.solids.art}
      iconColor={CATEGORIES.solids.token}
      dirty={dirty}
      ask={
        asking && onDelete
          ? {
              title: "Xóa món này?",
              body: "Các bữa đã ghi vẫn giữ nguyên.",
              confirm: "Xóa món",
              keep: "Giữ lại",
              onConfirm: () => {
                setAsking(false);
                setMessage(null);
                onDelete(onError);
              },
              onKeep: () => setAsking(false),
            }
          : null
      }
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
            busy={saving}
            disabled={locked}
            className="min-h-14!"
          >
            Lưu món
          </Button>
          {onDelete && (
            <Button
              variant="ghost"
              block
              disabled={locked}
              onClick={() => setAsking(true)}
              className="text-danger!"
            >
              Xóa món
            </Button>
          )}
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
