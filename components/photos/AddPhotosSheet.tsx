"use client";

import { useEffect, useRef, useState } from "react";
import { OnlineOnly } from "@/components/OnlineOnly";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button, buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { type NewPhoto, usePhotoActions } from "@/lib/data/photos";
import { useOnline } from "@/lib/hooks/useOnline";
import { type Picked, readPick } from "@/lib/photoPick";
import {
  holdOrder,
  moveDay,
  nextPick,
  PICK_MAX,
  type PickGroup,
  pickGroups,
  roomFor,
  sentText,
} from "@/lib/rules/photoPick";
import { memoryLine, parsePhotoText } from "@/lib/rules/photos";
import { vnDateString } from "@/lib/rules/time";
import type { Baby } from "@/lib/supabase/rows";
import { cx } from "@/lib/ui/cx";

// The photo at work, of how many.
type Step = { k: number; n: number };

type AddPhotosViewProps = {
  // In the order of the screen.
  groups: readonly PickGroup<Picked>[];
  // undefined: there is no photo.
  chosen: Picked | undefined;
  dob: string;
  today: string;
  reading: Step | null;
  saving: Step | null;
  online: boolean;
  // What the last pick left out.
  notes: readonly string[];
  // Why the photos could not be saved.
  problem: string | null;
  // What is here is what the last save could not send (R101).
  retry: boolean;
  // Changing it clears the file input.
  inputKey: number;
  onPick: (files: File[]) => void;
  onChoose: (id: string) => void;
  onTitle: (value: string) => void;
  onCaption: (value: string) => void;
  onDay: (from: string, to: string) => void;
  // A calendar opened (true) or closed.
  onHold: (open: boolean) => void;
  onRemove: (photo: Picked) => void;
  onSave: () => void;
  onClose: () => void;
};

// Spec 2026-12-31 §7.8: the sheet without its hooks, so tests can read it as a
// plain tree.
export function AddPhotosView({
  groups,
  chosen,
  dob,
  today,
  reading,
  saving,
  online,
  notes,
  problem,
  retry,
  inputKey,
  onPick,
  onChoose,
  onTitle,
  onCaption,
  onDay,
  onHold,
  onRemove,
  onSave,
  onClose,
}: AddPhotosViewProps) {
  // The places of the photos on the screen, for their names.
  const order = groups.flatMap((group) => group.photos);
  // While they are saved, photos leave the sheet; its title keeps their number.
  const count = saving?.n ?? order.length;
  const started = count > 0 || reading !== null;
  const busy = saving !== null;
  return (
    <Sheet
      open
      onClose={onClose}
      title={count > 0 ? `${retry ? "Còn" : "Thêm"} ${count} ảnh` : "Thêm ảnh"}
      dirty={order.length > 0}
      footer={
        <div className="flex flex-col gap-2">
          {notes.map((note) => (
            <p key={note} role="status" className="px-1 text-[15px] text-ink">
              {note}
            </p>
          ))}
          {reading && (
            <p role="status" className="px-1 text-[15px] text-muted">
              {`Đang đọc ảnh ${reading.k}/${reading.n}…`}
            </p>
          )}
          {!retry && (
            <PickButton
              key={inputKey}
              label={started ? "Chọn thêm ảnh" : "Chọn ảnh"}
              main={!started}
              disabled={!online || busy || reading !== null}
              onPick={onPick}
            />
          )}
          {started && (
            <Button
              block
              busy={busy}
              disabled={!online || reading !== null}
              onClick={onSave}
            >
              {saving
                ? `Đang lưu ${saving.k}/${saving.n}…`
                : retry
                  ? "Thử lại"
                  : `Lưu ${count} ảnh vào sổ`}
            </Button>
          )}
        </div>
      }
    >
      <OnlineOnly>
        <div className="flex flex-col gap-1.5">
          {problem && (
            <p
              ref={showAlert}
              role="alert"
              className="rounded-[16px] bg-danger-soft px-3.5 py-3 text-[15px] leading-[21px] text-danger-ink"
            >
              {problem}
            </p>
          )}
          {groups.map((group) => (
            // By its key, not its day: a group that is built anew closes the
            // calendar that is open in it (R93).
            <section key={group.key} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] leading-5 font-semibold">
                  {memoryLine(dob, group.day)}
                </h3>
                <DayPick
                  day={group.day}
                  min={dob}
                  max={today}
                  disabled={busy}
                  onDay={(day) => onDay(group.day, day)}
                  onHold={onHold}
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {group.photos.map((photo) => (
                  <PickTile
                    key={photo.id}
                    src={photo.preview}
                    place={order.indexOf(photo) + 1}
                    chosen={photo.id === chosen?.id}
                    disabled={busy}
                    onChoose={() => onChoose(photo.id)}
                    onRemove={() => onRemove(photo)}
                  />
                ))}
              </div>
              {chosen && group.photos.includes(chosen) && (
                <div className="flex flex-col gap-2.5 pt-3 pb-1">
                  <Words
                    label="Tên của ảnh đang chọn (không bắt buộc)"
                    maxLength={60}
                    value={chosen.title}
                    disabled={busy}
                    onChange={onTitle}
                  />
                  <Words
                    label="Ghi chú (không bắt buộc)"
                    maxLength={200}
                    value={chosen.caption}
                    disabled={busy}
                    onChange={onCaption}
                  />
                </div>
              )}
            </section>
          ))}
        </div>
      </OnlineOnly>
    </Sheet>
  );
}

// The alert is above the photos, and the list may be scrolled down to its end.
function showAlert(element: HTMLElement | null) {
  element?.scrollIntoView({ block: "nearest" });
}

// Spec 2026-12-31 R94, R95: a square chooses its photo; the X on its corner, a
// button beside it, takes the photo out.
function PickTile({
  src,
  place,
  chosen,
  disabled,
  onChoose,
  onRemove,
}: {
  src: string;
  place: number;
  chosen: boolean;
  disabled: boolean;
  onChoose: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Ảnh ${place}`}
        aria-pressed={chosen}
        disabled={disabled}
        onClick={onChoose}
        className={cx(
          "block w-full overflow-hidden rounded-[16px]",
          chosen && "outline-3 outline-offset-2 outline-accent-text",
        )}
      >
        <img
          src={src}
          alt=""
          className="aspect-square w-full object-cover object-[50%_25%]"
        />
      </button>
      <button
        type="button"
        aria-label={`Bỏ ảnh ${place} ra`}
        disabled={disabled}
        onClick={onRemove}
        className="absolute top-0 right-0 flex size-11 items-start justify-end p-[5px] disabled:opacity-50"
      >
        <span className="photo-dim photo-ink flex size-6 items-center justify-center rounded-full">
          <Icon name="close" size={13} strokeWidth={2.6} />
        </span>
      </button>
    </div>
  );
}

// Spec 2026-12-31 R93: the day of a group, picked like the day of a log (DayLine).
// A phone sends a change for every day that is touched in its calendar.
function DayPick({
  day,
  min,
  max,
  disabled,
  onDay,
  onHold,
}: {
  day: string;
  min: string;
  max: string;
  disabled: boolean;
  onDay: (day: string) => void;
  onHold: (open: boolean) => void;
}) {
  return (
    <label className="relative inline-flex min-h-11 shrink-0 items-center rounded-full px-1 text-[15px] font-semibold whitespace-nowrap text-accent-text has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-accent-text">
      Đổi ngày
      <input
        type="date"
        min={min}
        max={max}
        disabled={disabled}
        // The indicator fills the field, so a click anywhere on it opens the
        // calendar on a computer too. "!": OnlineOnly shows its disabled fields
        // at half strength, and this one must never show.
        className="absolute inset-0 size-full min-w-0 cursor-pointer appearance-none opacity-0! [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full"
        value={day}
        onFocus={() => onHold(true)}
        onBlur={() => onHold(false)}
        onChange={(event) => {
          const next = event.target.value;
          if (next && next >= min && next <= max) onDay(next);
        }}
      />
    </label>
  );
}

function Words({
  label,
  maxLength,
  value,
  disabled,
  onChange,
}: {
  label: string;
  maxLength: number;
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={FIELD_LABEL}>{label}</span>
      <input
        className={FIELD_INPUT}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

// The native file input shows English ("Choose File"), so it hides behind a
// Vietnamese button.
function PickButton({
  label,
  main,
  disabled,
  onPick,
}: {
  label: string;
  main: boolean;
  disabled: boolean;
  onPick: (files: File[]) => void;
}) {
  return (
    <label
      className={cx(
        buttonClass({ variant: main ? "primary" : "secondary", block: true }),
        "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
      )}
    >
      <Icon name="image" size={20} />
      {label}
      <input
        type="file"
        multiple
        accept="image/*"
        disabled={disabled}
        className="sr-only"
        onChange={(event) => onPick([...(event.target.files ?? [])])}
      />
    </label>
  );
}

// Spec 2026-12-31 R90–R104: the sheet behind the "Thêm" button of the memory
// book. It closes once every photo is saved.
export function AddPhotosSheet({
  baby,
  onClose,
}: {
  baby: Baby;
  onClose: () => void;
}) {
  const { uploadMany } = usePhotoActions(baby.id, baby.family_id);
  const online = useOnline();
  const [photos, setPhotos] = useState<readonly Picked[]>([]);
  const [reading, setReading] = useState<Step | null>(null);
  const [saving, setSaving] = useState<Step | null>(null);
  const [inputKey, setInputKey] = useState(0);
  // The photo someone chose. Until then, and once it is gone, it is the first one
  // of the screen; whatever moves the photos around keeps the one that is chosen.
  const [chosenId, setChosenId] = useState<string | null>(null);
  // The groups in the places they had when a calendar opened (R93).
  const [held, setHeld] = useState<readonly string[] | null>(null);
  const [notes, setNotes] = useState<readonly string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [retry, setRetry] = useState(false);
  // What must stop or be let go when the sheet goes away.
  const gone = useRef(false);
  const sending = useRef<AbortController | null>(null);
  const previews = useRef<string[]>([]);
  useEffect(() => {
    gone.current = false;
    const urls = previews.current;
    return () => {
      gone.current = true;
      // R103: the photo on its way is still sent, the next ones are not.
      sending.current?.abort();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const groups = holdOrder(pickGroups(photos), held);
  const order = groups.flatMap((group) => group.photos);
  const chosen = order.find((photo) => photo.id === chosenId) ?? order[0];

  // R91: one file after another, as a phone holds one decoded camera photo at a
  // time. Each photo shows as soon as it is read.
  async function pick(files: File[]) {
    setInputKey((key) => key + 1);
    if (files.length === 0) return;
    const { taken, skipped } = roomFor(photos.length, files);
    setNotes(
      skipped > 0
        ? [`Mỗi lần thêm tối đa ${PICK_MAX} ảnh, đã bỏ qua ${skipped} ảnh.`]
        : [],
    );
    setChosenId(chosen?.id ?? null);
    let unread = 0;
    for (const [index, file] of taken.entries()) {
      setReading({ k: index + 1, n: taken.length });
      const photo = await readPick(file, baby.dob, new Date());
      if (gone.current) {
        if (photo) URL.revokeObjectURL(photo.preview);
        return;
      }
      if (!photo) {
        unread += 1;
        continue;
      }
      previews.current.push(photo.preview);
      setPhotos((list) => [...list, photo]);
    }
    setReading(null);
    if (unread > 0)
      setNotes((list) => [...list, `${unread} ảnh không đọc được, đã bỏ qua.`]);
  }

  function drop(photo: Picked) {
    URL.revokeObjectURL(photo.preview);
    setPhotos((list) => list.filter((one) => one.id !== photo.id));
  }

  function remove(photo: Picked) {
    if (!chosen) return;
    setChosenId(
      photo.id === chosen.id
        ? nextPick(
            order.map((one) => one.id),
            photo.id,
          )
        : chosen.id,
    );
    drop(photo);
    if (order.length > 1) return;
    // R95: without photos it is the sheet as it opened.
    setProblem(null);
    setRetry(false);
  }

  function write(words: Partial<Pick<Picked, "title" | "caption">>) {
    if (!chosen) return;
    setChosenId(chosen.id);
    setPhotos((list) =>
      list.map((one) => (one.id === chosen.id ? { ...one, ...words } : one)),
    );
  }

  function save() {
    if (order.length === 0 || !online || reading || saving) return;
    setProblem(null);
    setNotes([]);
    const sends: NewPhoto[] = [];
    for (const { id, file, thumb, takenOn, title, caption } of order) {
      const text = parsePhotoText({ title, caption });
      if (!text.ok) {
        setProblem(text.message);
        setChosenId(id);
        return;
      }
      sends.push({ id, file, thumb, takenOn, ...text.value });
    }
    const job = new AbortController();
    sending.current = job;
    const step = (index: number) =>
      setSaving({ k: index + 1, n: order.length });
    step(0);
    uploadMany.mutate(
      {
        photos: sends,
        signal: job.signal,
        onStart: step,
        onSaved: (id) => {
          const photo = order.find((one) => one.id === id);
          if (photo) drop(photo);
        },
      },
      {
        onSuccess: (sent) => {
          setSaving(null);
          if (sent.failed === 0) {
            onClose();
            return;
          }
          setRetry(true);
          setProblem(sentText(sent, toVietnameseError(sent.error)));
        },
      },
    );
  }

  return (
    <AddPhotosView
      groups={groups}
      chosen={chosen}
      dob={baby.dob}
      today={vnDateString(new Date())}
      reading={reading}
      saving={saving}
      online={online}
      notes={notes}
      problem={problem}
      retry={retry}
      inputKey={inputKey}
      onPick={(files) => void pick(files)}
      onChoose={setChosenId}
      onTitle={(title) => write({ title })}
      onCaption={(caption) => write({ caption })}
      onDay={(from, to) => {
        setChosenId(chosen?.id ?? null);
        setPhotos((list) => moveDay(list, from, to));
      }}
      onHold={(open) => setHeld(open ? groups.map(({ key }) => key) : null)}
      onRemove={remove}
      onSave={save}
      onClose={onClose}
    />
  );
}
