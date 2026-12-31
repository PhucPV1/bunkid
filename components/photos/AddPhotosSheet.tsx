"use client";

import { useEffect, useRef, useState } from "react";
import { OnlineOnly } from "@/components/OnlineOnly";
import { Button, buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { type NewPhoto, usePhotoActions } from "@/lib/data/photos";
import { useOnline } from "@/lib/hooks/useOnline";
import { type Picked, readPick } from "@/lib/photoPick";
import { pickGroups } from "@/lib/rules/photoPick";
import { memoryLine, parsePhotoText } from "@/lib/rules/photos";
import type { Baby } from "@/lib/supabase/rows";
import { cx } from "@/lib/ui/cx";

// The photo at work, of how many.
type Step = { k: number; n: number };

type AddPhotosViewProps = {
  // In the order they were picked.
  photos: readonly Picked[];
  dob: string;
  reading: Step | null;
  saving: Step | null;
  online: boolean;
  // Changing it clears the file input.
  inputKey: number;
  onPick: (files: File[]) => void;
  onSave: () => void;
  onClose: () => void;
};

// Spec 2026-12-31 §7.8: the sheet without its hooks, so tests can read it as a
// plain tree.
export function AddPhotosView({
  photos,
  dob,
  reading,
  saving,
  online,
  inputKey,
  onPick,
  onSave,
  onClose,
}: AddPhotosViewProps) {
  // While they are saved, photos leave the sheet; its title keeps their number.
  const count = saving?.n ?? photos.length;
  const started = count > 0 || reading !== null;
  const busy = saving !== null;
  let place = 0;
  return (
    <Sheet
      open
      onClose={onClose}
      title={count > 0 ? `Thêm ${count} ảnh` : "Thêm ảnh"}
      dirty={photos.length > 0}
      footer={
        <div className="flex flex-col gap-2">
          {reading && (
            <p role="status" className="px-1 text-[15px] text-muted">
              {`Đang đọc ảnh ${reading.k}/${reading.n}…`}
            </p>
          )}
          <PickButton
            key={inputKey}
            label={started ? "Chọn thêm ảnh" : "Chọn ảnh"}
            main={!started}
            disabled={!online || busy || reading !== null}
            onPick={onPick}
          />
          {started && (
            <Button
              block
              busy={busy}
              disabled={!online || reading !== null}
              onClick={onSave}
            >
              {saving
                ? `Đang lưu ${saving.k}/${saving.n}…`
                : `Lưu ${count} ảnh vào sổ`}
            </Button>
          )}
        </div>
      }
    >
      <OnlineOnly>
        <div className="flex flex-col gap-1.5">
          {pickGroups(photos).map((group) => (
            <section key={group.key} className="flex flex-col gap-1.5">
              <h3 className="flex min-h-11 items-center text-[15px] leading-5 font-semibold">
                {memoryLine(dob, group.day)}
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {group.photos.map((photo) => {
                  place += 1;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      aria-label={`Ảnh ${place}`}
                      disabled={busy}
                      className="overflow-hidden rounded-[16px]"
                    >
                      <img
                        src={photo.preview}
                        alt=""
                        className="aspect-square w-full object-cover object-[50%_25%]"
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </OnlineOnly>
    </Sheet>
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

  // R91: one file after another, as a phone holds one decoded camera photo at a
  // time. Each photo shows as soon as it is read.
  async function pick(files: File[]) {
    setInputKey((key) => key + 1);
    for (const [index, file] of files.entries()) {
      setReading({ k: index + 1, n: files.length });
      const photo = await readPick(file, baby.dob, new Date());
      if (gone.current) {
        if (photo) URL.revokeObjectURL(photo.preview);
        return;
      }
      if (!photo) continue;
      previews.current.push(photo.preview);
      setPhotos((list) => [...list, photo]);
    }
    setReading(null);
  }

  function drop(photo: Picked) {
    URL.revokeObjectURL(photo.preview);
    setPhotos((list) => list.filter((one) => one.id !== photo.id));
  }

  function save() {
    const batch = pickGroups(photos).flatMap((group) => group.photos);
    if (batch.length === 0 || !online || reading || saving) return;
    const sends: NewPhoto[] = [];
    for (const { id, file, thumb, takenOn, title, caption } of batch) {
      const text = parsePhotoText({ title, caption });
      if (!text.ok) return;
      sends.push({ id, file, thumb, takenOn, ...text.value });
    }
    const job = new AbortController();
    sending.current = job;
    const step = (index: number) =>
      setSaving({ k: index + 1, n: batch.length });
    step(0);
    uploadMany.mutate(
      {
        photos: sends,
        signal: job.signal,
        onStart: step,
        onSaved: (id) => {
          const photo = batch.find((one) => one.id === id);
          if (photo) drop(photo);
        },
      },
      {
        onSuccess: (sent) => {
          setSaving(null);
          if (sent.failed === 0) onClose();
        },
      },
    );
  }

  return (
    <AddPhotosView
      photos={photos}
      dob={baby.dob}
      reading={reading}
      saving={saving}
      online={online}
      inputKey={inputKey}
      onPick={(files) => void pick(files)}
      onSave={save}
      onClose={onClose}
    />
  );
}
