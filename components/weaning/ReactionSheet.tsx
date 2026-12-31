"use client";

import { useId, useState, type FormEvent } from "react";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { TimeChips } from "@/components/quick/TimeChips";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { WEANING } from "@/lib/content/weaning";
import { toVietnameseError } from "@/lib/data/errors";
import { useAddInstant } from "@/lib/data/logs";
import type { ReactionDetails } from "@/lib/rules/logDetails";
import { buildReaction, type ReactionChoice } from "@/lib/rules/reaction";
import {
  timeChipError,
  timeChipToDate,
  type TimeChip,
} from "@/lib/rules/timeChips";
import { openMoment } from "@/lib/rules/typedTime";
import { CATEGORIES } from "@/lib/ui/categories";
import { cx } from "@/lib/ui/cx";

const SIGNS = WEANING.signs.map(({ code, name }) => ({ key: code, name }));
const SEVERE = new Set(
  WEANING.signs.filter((sign) => sign.severe).map((sign) => sign.code),
);

// The list with the key taken out, or put at its end.
const toggled = (list: readonly string[], key: string) =>
  list.includes(key) ? list.filter((other) => other !== key) : [...list, key];

// One question of the sheet: its chips, several of which may be on. A chip
// that is on is filled and ticked, so it reads without colour.
function chipGroup({
  label,
  options,
  on,
  onToggle,
}: {
  label: string;
  options: readonly { key: string; name: string }[];
  on: readonly string[];
  onToggle: (key: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(({ key, name }) => {
        const chosen = on.includes(key);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={chosen}
            onClick={() => onToggle(key)}
            className={cx(
              "inline-flex min-h-11 items-center rounded-full px-4 text-[15px]",
              chosen
                ? "bg-ink font-semibold text-bg"
                : "glass font-medium text-ink",
            )}
          >
            {chosen ? `✓ ${name}` : name}
          </button>
        );
      })}
    </div>
  );
}

// Spec 2026-12-30 R56: what to do about a severe sign. It does not lock
// "Lưu": the reaction can be written down after the call.
function SevereCard() {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-[22px] bg-danger-soft p-4 text-danger-ink"
    >
      <div className="flex flex-col gap-1">
        <p className="text-base leading-[22px] font-bold">
          {WEANING.severeTitle}
        </p>
        <p className="text-[15px] leading-5">{WEANING.severeBody}</p>
      </div>
      <a
        href="tel:115"
        className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-danger-solid px-5 text-[15px] font-semibold text-on-danger"
      >
        <Icon name="phone" size={18} />
        Gọi 115
      </a>
    </div>
  );
}

// Spec 2026-12-30 R55–R57: the sheet "Phản ứng sau ăn": which foods it may
// come from, what the baby showed, a note and when. "Lưu" writes one reaction
// log through the outbox like every quick entry, so it needs no network.
// Whoever opens the sheet hands it the foods to choose from and those already
// chosen. With none to choose from there is nothing to save, but what to do
// about a severe sign is still said (R117).
export function ReactionSheet({
  babyId,
  userId,
  foods,
  chosen,
  onSaved,
  onClose,
}: {
  babyId: string;
  userId: string;
  foods: readonly ReactionChoice[];
  // The keys chosen when the sheet opens.
  chosen: readonly string[];
  onSaved: (saved: {
    id: string;
    type: "reaction";
    details: ReactionDetails;
    at: Date;
  }) => void;
  onClose: () => void;
}) {
  const add = useAddInstant(babyId, userId);
  const formId = useId();
  const [selected, setSelected] = useState<readonly string[]>(chosen);
  const [signs, setSigns] = useState<readonly string[]>([]);
  const [note, setNote] = useState("");
  const [chip, setChip] = useState<TimeChip>("now");
  const [custom, setCustom] = useState(() => openMoment(new Date()));
  // One line for what stops "Lưu" and for a write that failed.
  const [message, setMessage] = useState<string | null>(null);

  const empty = foods.length === 0;
  const sameFoods =
    selected.length === chosen.length &&
    selected.every((key) => chosen.includes(key));
  const dirty =
    !sameFoods || signs.length > 0 || note.trim() !== "" || chip !== "now";

  function submit(event: FormEvent) {
    event.preventDefault();
    // The Enter key sends the form without the button.
    if (empty || add.isPending) return;
    const built = buildReaction({ foods, chosen: selected, signs, note });
    if (!built.ok) {
      setMessage(built.message);
      return;
    }
    const now = new Date();
    const at = timeChipToDate(chip, now, custom.text);
    const timeError = timeChipError(at, now);
    if (timeError) {
      setMessage(timeError);
      return;
    }
    setMessage(null);
    const { details } = built;
    add.mutate(
      { type: "reaction", details, at },
      {
        onSuccess: (id) => {
          onSaved({ id, type: "reaction", details, at });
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
      title="Phản ứng sau ăn"
      art={CATEGORIES.reaction.art}
      iconColor={CATEGORIES.reaction.token}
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
            disabled={empty}
            className="min-h-14!"
          >
            Lưu
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4 pt-1">
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Món nào?</span>
          {empty ? (
            <p className="px-1 text-[15px] leading-5 text-muted">
              Chưa có bữa ăn dặm nào trong 2 ngày qua.
            </p>
          ) : (
            chipGroup({
              label: "Món nào?",
              options: foods,
              on: selected,
              onToggle: (key) => setSelected((list) => toggled(list, key)),
            })
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Bé bị gì?</span>
          {chipGroup({
            label: "Bé bị gì?",
            options: SIGNS,
            on: signs,
            onToggle: (key) => setSigns((list) => toggled(list, key)),
          })}
        </div>
        {signs.some((code) => SEVERE.has(code)) && <SevereCard />}
        <label className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>Ghi chú</span>
          <textarea
            rows={2}
            maxLength={200}
            className={`${FIELD_INPUT} py-2.5`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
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
