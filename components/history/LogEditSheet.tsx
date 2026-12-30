"use client";

import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import { ClockInput } from "@/components/quick/ClockInput";
import { DayLine } from "@/components/quick/DayLine";
import { FieldList } from "@/components/quick/FieldList";
import { MedicineWarnings } from "@/components/quick/MedicineWarnings";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { FoodChooser } from "@/components/weaning/FoodChooser";
import { OwnFoodSheet } from "@/components/weaning/OwnFoodSheet";
import { toVietnameseError } from "@/lib/data/errors";
import { useDeleteLog, useHoldDelete, useSaveLog } from "@/lib/data/logs";
import type { HeldDelete } from "@/lib/data/outbox";
import { useOwnFoods } from "@/lib/data/ownFoods";
import { useFirstSolidsAt, useWeaningLogs } from "@/lib/data/weaning";
import { medicineWarnings } from "@/lib/rules/alerts";
import { describeLog } from "@/lib/rules/describeLog";
import {
  editLength,
  editTimes,
  endDayNote,
  lengthAsk,
  lengthUnset,
  openTimes,
  sameTimes,
  startDay,
  stepMinutes,
  type EditEvent,
} from "@/lib/rules/editTimes";
import {
  foodKey,
  isTimerType,
  mealDetails,
  type LogType,
  type MealDetails,
} from "@/lib/rules/logDetails";
import {
  buildLogPatch,
  defaultLogValues,
  hasNoteField,
  lockedDetails,
  LOG_FIELDS,
  MANUAL_TYPES,
  valuesFromDetails,
} from "@/lib/rules/logForm";
import {
  mealGroups,
  mealVerdict,
  newKeys,
  orderedRows,
  type MealAmount,
} from "@/lib/rules/meal";
import { chosenKeys, editChoices, editedItems } from "@/lib/rules/mealEdit";
import { changeMedicineForm } from "@/lib/rules/medicineForm";
import {
  SOLIDS_AMOUNT_OPTIONS,
  type QuickValues,
} from "@/lib/rules/quickEntry";
import { formatVnTime, vnDateString } from "@/lib/rules/time";
import type { TimerType } from "@/lib/rules/timerMinutes";
import { timeOf } from "@/lib/rules/typedTime";
import {
  deletedMessage,
  deleteHeld,
  editedToast,
  loggedToast,
  type UndoToast,
} from "@/lib/rules/undo";
import {
  foodHistory,
  isLearningDay,
  latestReactions,
  learningStart,
  reactedDays,
} from "@/lib/rules/weaningHistory";
import type { LogRow } from "@/lib/supabase/rows";
import { categoryOf } from "@/lib/ui/categories";
import { MinutesField } from "./MinutesField";

// "Lượng" hands back a string: only one of the three amounts is taken.
function asAmount(value: string): MealAmount | null {
  return value === "little" || value === "some" || value === "lots"
    ? value
    : null;
}

// One component for "Bản ghi" (a saved log) and "Thêm bản ghi" (log null).
// Spec 2026-12-30 R43, R45: a meal with foods is edited with the chooser of
// the meal sheet in place of the old fields, in every phase: the foods, how
// much, and as before the time and the note. Foods the sheet cannot show, the
// copy a meal kept of an own food and an old `fresh` mark are saved as they
// were (lib/rules/mealEdit.ts).
// R44: "Thêm bản ghi" with the type Ăn dặm has the same chooser where the
// phase is open, and writes a meal with foods as the meal sheet would; in any
// other phase it keeps the four fields of a typed meal (R6).
// R18: the whole-life list and the first meal are read only by such a sheet,
// only while it is open and only where the phase is open. The three query
// hooks are called at every render, as hooks must be, and switched on for a
// meal with foods alone; a query that is off still hands back what the device
// kept, which is then not read.
export function LogEditSheet({
  babyId,
  userId,
  log,
  canModify,
  who,
  recentLogs,
  ageDays = null,
  weaningOpen = false,
  onSaved,
  onDeleted,
  onClose,
}: {
  babyId: string;
  userId: string;
  log: LogRow | null;
  canModify: boolean;
  who: string;
  recentLogs: LogRow[];
  // Spec 2026-11-26 §3.5: filters the symptom chips; null shows them all.
  ageDays?: number | null;
  // Whether the phase of Ăn dặm on this device is open.
  weaningOpen?: boolean;
  // Spec 2026-12-24 (lần 2) R72: the toast of what "Lưu" just wrote, with
  // its undo. Called right before onClose.
  onSaved?: (toast: UndoToast) => void;
  // R74, R77: the words of the toast of a delete, and what takes the delete
  // back; null for a timer that was running, which cannot come back.
  onDeleted?: (message: string, held: HeldDelete | null) => void;
  onClose: () => void;
}) {
  const save = useSaveLog(babyId, userId);
  const remove = useDeleteLog(babyId, userId);
  const hold = useHoldDelete(babyId, userId);
  const formId = useId();
  const [type, setType] = useState<LogType>(
    () => (log?.type as LogType | undefined) ?? "breast",
  );
  const [values, setValues] = useState<QuickValues>(() =>
    log ? valuesFromDetails(type, log.details) : defaultLogValues(type),
  );
  // Spec 2026-12-24 (lần 2) R3: the medicine's name turned the fever switch on.
  const [auto, setAuto] = useState(false);
  const [times, setTimes] = useState(() => openTimes(log, new Date()));
  // A held − or + steps faster than renders, so it reads the newest times.
  const latest = useRef(times);
  const [note, setNote] = useState(log?.note ?? "");
  const [message, setMessage] = useState<string | null>(null);
  // Spec 2026-12-24 (lần 2) R69: "Lưu" was pressed on a new log that had no
  // length; the line that asks for one stays until one is chosen.
  const [asked, setAsked] = useState(false);
  // R73: the panel "Xóa bản ghi này?" is up.
  const [deleting, setDeleting] = useState(false);

  const readOnly = log !== null && !canModify;
  // Spec 2026-12-30 R46, R58: a meal with foods and a reaction have no field
  // here; "Lưu" writes their details back as they are, unless the foods or
  // the amount of the meal were changed (R45).
  const locked = log ? lockedDetails(type, log.details) : null;
  // The meal with foods of the log, as this build reads it; null for a meal
  // typed by hand, for one it cannot read (R124) and for every other type.
  const storedMeal = useMemo(
    () => (log && log.type === "solids" ? mealDetails(log.details) : null),
    [log],
  );
  // Whether the sheet has the chooser. R43: "Bản ghi" of a meal with foods;
  // whoever may not change the meal reads it as before (R121). R44: "Thêm bản
  // ghi" while the type is Ăn dặm, where the phase is open.
  const mealMode = log
    ? !readOnly && storedMeal !== null
    : type === "solids" && weaningOpen;
  const wholeLife = mealMode && weaningOpen;
  const weaningLogs = useWeaningLogs(babyId, wholeLife);
  const firstSolids = useFirstSolidsAt(babyId, wholeLife);
  const ownFoods = useOwnFoods(babyId, mealMode);
  // Keys of the chosen foods, in the order they were tapped; on opening, the
  // meal's foods that have a chip. An own food always has one, from own_foods
  // or from the meal's copy, so this does not wait for the list to load.
  const [selected, setSelected] = useState<string[]>(() =>
    storedMeal ? chosenKeys(storedMeal, editChoices(storedMeal)) : [],
  );
  const [amount, setAmount] = useState<MealAmount>(
    () => storedMeal?.amount ?? "some",
  );
  // Whether the screen "Món của nhà" stands in place of this sheet.
  const [addingOwn, setAddingOwn] = useState(false);
  // What the form held when it opened, to tell whether the user has changed anything.
  const [opened] = useState(() => ({
    fields: JSON.stringify({
      type,
      values,
      note,
      foods: [...selected].sort(),
      amount,
    }),
    times,
  }));

  // What the three queries know, read only when they are on.
  const list = wholeLife ? weaningLogs.data : undefined;
  const own = mealMode ? ownFoods.data : undefined;
  // The chips: the catalogue, then the family's own foods with those the meal
  // alone still has. Worked out once for each list.
  const choices = useMemo(
    () => (mealMode ? editChoices(storedMeal, own) : []),
    [mealMode, storedMeal, own],
  );
  // What the list of meals says, worked out once for each list: with a few
  // thousand logs, doing it at every tap on a chip would be felt. The meal
  // being edited is in the list, so its own foods are not new.
  const editedId = log?.id ?? null;
  const book = useMemo(() => {
    const history = list ? foodHistory(list) : null;
    // The earliest meal of the list other than the one being edited.
    let earliest: string | null = null;
    for (const other of list ?? []) {
      if (other.type !== "solids" || other.id === editedId) continue;
      if (
        earliest === null ||
        Date.parse(other.started_at) < Date.parse(earliest)
      )
        earliest = other.started_at;
    }
    return {
      history,
      rows: orderedRows(history, choices),
      fresh: newKeys(history, choices),
      reacted: list
        ? reactedDays(latestReactions(list))
        : new Map<string, string>(),
      earliest,
    };
  }, [list, choices, editedId]);
  // The foods as "Lưu" would write them now; `fresh` is settled at "Lưu".
  const edited = editedItems({ meal: storedMeal, selected, choices });
  const timer = isTimerType(type);
  const allowOpenEnd = log !== null && log.ended_at === null;
  const startAt = times.start;
  const startValid = !Number.isNaN(startAt.getTime());
  const warnings =
    !log && type === "medicine" && values.antipyretic === true && startValid
      ? medicineWarnings({ logs: recentLogs, at: startAt })
      : [];
  const deletePending = remove.isPending || hold.isPending;
  const busy = save.isPending || deletePending;
  const dirty =
    !readOnly &&
    (JSON.stringify({
      type,
      values,
      note,
      foods: [...selected].sort(),
      amount,
    }) !== opened.fields ||
      !sameTimes(times, opened.times));
  const category = categoryOf(type);
  const lengthLine = asked && !log ? lengthAsk(type, times) : null;

  // R35: the day the meal is judged by is the day of the time being edited; a
  // field without a valid time counts as the time the meal has, and on a new
  // log as now.
  const judgedAt = startValid
    ? startAt
    : log
      ? new Date(log.started_at)
      : new Date();
  // §7.0: the day the learning days start on. The meal being edited is in
  // hand with its new time: when it is the baby's first meal, what the query
  // says of it is set aside and the meals in hand decide. Not known while the
  // query is off or has no answer (R114).
  const firstAt = !wholeLife
    ? undefined
    : log &&
        typeof firstSolids.data === "string" &&
        Date.parse(firstSolids.data) === Date.parse(log.started_at)
      ? null
      : firstSolids.data;
  const learningFrom = mealMode
    ? learningStart(firstAt, [
        ...(book.earliest === null ? [] : [book.earliest]),
        judgedAt.toISOString(),
      ])
    : null;
  const learning =
    learningFrom === null
      ? null
      : isLearningDay(vnDateString(judgedAt), learningFrom);

  function toggleFood(key: string) {
    setSelected((keys) =>
      keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key],
    );
  }

  // R45: what "Lưu" writes for the meal. With the foods chosen as they were
  // when the sheet opened and the amount as it was, the stored details go
  // back untouched: changing the time or the note leaves the foods alone.
  function mealToSave():
    | { ok: true; details: Record<string, unknown> }
    | { ok: false; message: string } {
    if (storedMeal && locked) {
      const before = chosenKeys(storedMeal, choices);
      const now = new Set(selected);
      if (
        amount === storedMeal.amount &&
        before.length === now.size &&
        before.every((key) => now.has(key))
      )
        return { ok: true, details: locked };
    }
    const { shown, hidden } = editedItems({
      meal: storedMeal,
      selected,
      choices,
      history: book.history,
    });
    if (shown.length === 0)
      return { ok: false, message: "Chọn ít nhất một món" };
    const details: MealDetails = { items: [...shown, ...hidden], amount };
    // The schema takes at most 20 foods (R11), those without a chip counted.
    if (mealDetails(details) === null)
      return { ok: false, message: "Chọn tối đa 20 món" };
    return { ok: true, details };
  }

  function changeValues(next: QuickValues) {
    if (type !== "medicine") {
      setValues(next);
      return;
    }
    const form = changeMedicineForm({ values, auto }, next);
    setValues(form.values);
    setAuto(form.auto);
  }

  function edit(event: EditEvent) {
    latest.current = editTimes(latest.current, event);
    setTimes(latest.current);
  }

  // R70: on a new log the length is counted back from this minute when it
  // would end after it; a saved log keeps its start.
  function chooseMinutes(minutes: number) {
    edit(
      log
        ? { kind: "minutes", minutes }
        : { kind: "minutes", minutes, endBy: new Date() },
    );
  }

  function step(dir: -1 | 1): boolean {
    const minutes = stepMinutes(
      editLength(latest.current, allowOpenEnd, new Date()),
      dir,
    );
    if (minutes === null) return false;
    chooseMinutes(minutes);
    return true;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!log && lengthAsk(type, times) !== null) {
      setAsked(true);
      setMessage(null);
      return;
    }
    let keep = locked;
    if (mealMode) {
      const meal = mealToSave();
      if (!meal.ok) {
        setMessage(meal.message);
        return;
      }
      keep = meal.details;
    }
    const built = buildLogPatch({
      type,
      values,
      keep,
      start: times.start,
      end: times.end,
      note,
      allowOpenEnd,
      now: new Date(),
    });
    if (!built.ok) {
      setMessage(built.message);
      return;
    }
    const { patch } = built;
    save.mutate(
      { id: log?.id ?? null, type, patch },
      {
        onSuccess: (id) => {
          onSaved?.(
            log
              ? editedToast(log, patch, new Date())
              : loggedToast({ id, type, patch }),
          );
          onClose();
        },
        onError: (error) => setMessage(toVietnameseError(error)),
      },
    );
  }

  function deleteLog() {
    setDeleting(false);
    if (!log) return;
    const message = deletedMessage(log, new Date());
    const onError = (error: unknown) => setMessage(toVietnameseError(error));
    // R74: the delete waits in the outbox and can be taken back meanwhile.
    // R77: a running timer goes at once.
    if (deleteHeld(log))
      hold.mutate(log.id, {
        onSuccess: (held) => {
          onDeleted?.(message, held);
          onClose();
        },
        onError,
      });
    else
      remove.mutate(log.id, {
        onSuccess: () => {
          onDeleted?.(message, null);
          onClose();
        },
        onError,
      });
  }

  // Spec 2026-12-27 R17: `note` says that the time is on another day.
  const clockField = (
    label: string,
    text: string,
    onChange: (time: string) => void,
    note: string | null = null,
  ) => (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className={FIELD_LABEL}>
        {label}
        {note && <span className="text-cat-sleep">{` · ${note}`}</span>}
      </span>
      <ClockInput value={timeOf(text)} onChange={onChange} />
    </label>
  );
  const startField = clockField(
    timer ? "Bắt đầu" : "Lúc",
    times.startText,
    (time) => edit({ kind: "start", time, type, now: new Date() }),
  );

  // R39, R43: a second sheet, not this one with other contents: a Sheet that
  // was closed stays below the screen until its dialog is gone. Every hook of
  // this component is above, so what was chosen and typed here is there again
  // when this sheet comes back.
  if (mealMode && addingOwn)
    return (
      <OwnFoodSheet
        babyId={babyId}
        // Empty while the list has not loaded: the server then refuses a
        // name that is taken.
        taken={(own ?? []).map((food) => food.name)}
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
      title={log ? "Bản ghi" : "Thêm bản ghi"}
      art={category.art}
      iconColor={category.token}
      dirty={dirty}
      ask={
        deleting
          ? {
              title: "Xóa bản ghi này?",
              confirm: "Xóa",
              keep: "Giữ lại",
              onConfirm: deleteLog,
              onKeep: () => setDeleting(false),
            }
          : null
      }
      footer={
        readOnly ? undefined : (
          <div className="flex flex-col gap-2">
            <MedicineWarnings warnings={warnings} />
            {(lengthLine ?? message) && (
              <p role="alert" className="text-[15px] text-danger">
                {lengthLine ?? message}
              </p>
            )}
            <Button
              type="submit"
              form={formId}
              block
              busy={save.isPending}
              disabled={deletePending}
              className="min-h-14!"
            >
              Lưu
            </Button>
            {log && (
              <Button
                variant="ghost"
                block
                disabled={busy}
                onClick={() => setDeleting(true)}
                className="text-danger!"
              >
                Xóa bản ghi
              </Button>
            )}
          </div>
        )
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-4 pt-1">
        {log && (
          <p className="text-[15px] text-muted tabular-nums">
            {formatVnTime(new Date(log.started_at))} ·{" "}
            {describeLog(log, new Date())} · {who}
          </p>
        )}
        {readOnly ? (
          <>
            {log?.note && (
              <p className="text-[15px] text-muted">Ghi chú: {log.note}</p>
            )}
            <p className="rounded-[16px] bg-muted/15 p-3 text-[15px] text-ink">
              Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được.
            </p>
          </>
        ) : (
          <>
            {!log && (
              <label className="flex flex-col gap-1.5">
                <span className={FIELD_LABEL}>Loại</span>
                <select
                  className={`${FIELD_INPUT} accent-accent`}
                  value={type}
                  onChange={(event) => {
                    const next = event.target.value as LogType;
                    setType(next);
                    setValues(defaultLogValues(next));
                    setAuto(false);
                    // The foods and "Lượng" start over like the other fields.
                    setSelected([]);
                    setAmount("some");
                  }}
                >
                  {MANUAL_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {/* Spec 2026-12-27 R11: the times first, the day after them. */}
            {timer ? (
              <div className="flex flex-col gap-1.5">
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
                  {startField}
                  <span className="flex h-[60px] items-center text-muted">
                    <Icon name="chevronRight" size={18} strokeWidth={2.4} />
                  </span>
                  {clockField(
                    "Kết thúc",
                    times.endText,
                    (time) =>
                      edit({ kind: "end", time, type, now: new Date() }),
                    endDayNote(times),
                  )}
                </div>
                {allowOpenEnd && (
                  <span className="text-right text-[13px] text-muted">
                    Để trống nếu vẫn đang chạy.
                  </span>
                )}
              </div>
            ) : (
              startField
            )}
            {timer && (
              <MinutesField
                type={type as TimerType}
                length={editLength(times, allowOpenEnd, new Date())}
                unset={!log && lengthUnset(times)}
                disabled={!startValid}
                onMinutes={chooseMinutes}
                onStep={step}
              />
            )}
            <DayLine
              day={startDay(times)}
              now={new Date()}
              onPick={(day) => edit({ kind: "day", day })}
            />
            {mealMode && (
              <>
                <FoodChooser
                  rows={book.rows}
                  selected={selected}
                  onToggle={toggleFood}
                  present={mealGroups(edited.shown)}
                  verdict={mealVerdict({ items: edited.shown, learning })}
                  newKeys={book.fresh}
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
              </>
            )}
            <FieldList
              fields={locked || mealMode ? [] : LOG_FIELDS[type]}
              values={values}
              onChange={changeValues}
              ageDays={ageDays}
              hints={
                auto ? { antipyretic: "Tự bật theo tên thuốc." } : undefined
              }
            />
            {hasNoteField(type) && (
              <label className="flex flex-col gap-1.5">
                <span className={FIELD_LABEL}>Ghi chú</span>
                <textarea
                  className={`${FIELD_INPUT} min-h-20 py-2.5`}
                  value={note}
                  maxLength={500}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
            )}
          </>
        )}
      </form>
    </Sheet>
  );
}
