"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { ClockInput } from "@/components/quick/ClockInput";
import { DayLine } from "@/components/quick/DayLine";
import { FieldList } from "@/components/quick/FieldList";
import { MedicineWarnings } from "@/components/quick/MedicineWarnings";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { useDeleteLog, useHoldDelete, useSaveLog } from "@/lib/data/logs";
import type { HeldDelete } from "@/lib/data/outbox";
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
import { isTimerType, type LogType } from "@/lib/rules/logDetails";
import {
  buildLogPatch,
  defaultLogValues,
  hasNoteField,
  lockedDetails,
  LOG_FIELDS,
  MANUAL_TYPES,
  valuesFromDetails,
} from "@/lib/rules/logForm";
import { changeMedicineForm } from "@/lib/rules/medicineForm";
import type { QuickValues } from "@/lib/rules/quickEntry";
import { formatVnTime } from "@/lib/rules/time";
import type { TimerType } from "@/lib/rules/timerMinutes";
import { timeOf } from "@/lib/rules/typedTime";
import {
  deletedMessage,
  deleteHeld,
  editedToast,
  loggedToast,
  type UndoToast,
} from "@/lib/rules/undo";
import type { LogRow } from "@/lib/supabase/rows";
import { categoryOf } from "@/lib/ui/categories";
import { MinutesField } from "./MinutesField";

export function LogEditSheet({
  babyId,
  userId,
  log,
  canModify,
  who,
  recentLogs,
  ageDays = null,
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
  // What the form held when it opened, to tell whether the user has changed anything.
  const [opened] = useState(() => ({
    fields: JSON.stringify({ type, values, note }),
    times,
  }));

  const readOnly = log !== null && !canModify;
  // Spec 2026-12-30 R46, R58: a meal with foods and a reaction have no field
  // here; "Lưu" writes their details back as they are.
  const locked = log ? lockedDetails(type, log.details) : null;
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
    (JSON.stringify({ type, values, note }) !== opened.fields ||
      !sameTimes(times, opened.times));
  const category = categoryOf(type);
  const lengthLine = asked && !log ? lengthAsk(type, times) : null;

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
    const built = buildLogPatch({
      type,
      values,
      keep: locked,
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
            <FieldList
              fields={locked ? [] : LOG_FIELDS[type]}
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
