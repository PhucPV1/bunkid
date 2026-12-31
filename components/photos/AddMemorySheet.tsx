"use client";

import { useState, type FormEvent } from "react";
import { OnlineOnly } from "@/components/OnlineOnly";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button, buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { usePhotoActions } from "@/lib/data/photos";
import { PhotoReadError, readHead } from "@/lib/photoCompress";
import { exifDate } from "@/lib/rules/exifDate";
import { defaultTakenOn, parsePhotoForm } from "@/lib/rules/photos";
import { vnDateString } from "@/lib/rules/time";
import type { Baby } from "@/lib/supabase/rows";
import { cx } from "@/lib/ui/cx";

// Spec 2026-12-24 R64: what the form shows. The three fields after the
// picker appear once a photo is chosen.
export function MemoryFormView({
  fileName,
  title,
  takenOn,
  caption,
  dob,
  today,
  message,
  busy,
  inputKey = 0,
  onPick,
  onTitle,
  onTakenOn,
  onCaption,
  onSubmit,
}: {
  // The chosen photo's file name; null before one is chosen.
  fileName: string | null;
  title: string;
  takenOn: string;
  caption: string;
  dob: string;
  today: string;
  message: string | null;
  busy: boolean;
  // Changing it clears the file input.
  inputKey?: number;
  onPick: (file: File | null) => void;
  onTitle: (value: string) => void;
  onTakenOn: (value: string) => void;
  onCaption: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 pt-1">
      {/* The native file input shows English ("Choose File"), so it hides behind a Vietnamese button. */}
      <label
        className={cx(
          buttonClass({ variant: "secondary", block: true }),
          "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text",
        )}
      >
        <Icon name="image" size={20} />
        {fileName ? "Chọn ảnh khác" : "Chọn ảnh"}
        <input
          key={inputKey}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />
      </label>
      {fileName && (
        <>
          <p className="truncate px-1 text-[13px] text-muted">{fileName}</p>
          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>Tên (không bắt buộc)</span>
            <input
              className={FIELD_INPUT}
              maxLength={60}
              value={title}
              onChange={(e) => onTitle(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>Ngày chụp</span>
            <input
              type="date"
              className={FIELD_INPUT}
              min={dob}
              max={today}
              value={takenOn}
              onChange={(e) => onTakenOn(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>Ghi chú (không bắt buộc)</span>
            <input
              className={FIELD_INPUT}
              maxLength={200}
              value={caption}
              onChange={(e) => onCaption(e.target.value)}
            />
          </label>
        </>
      )}
      {message && (
        <p role="status" className="text-[15px] text-ink">
          {message}
        </p>
      )}
      <Button type="submit" block disabled={!fileName} busy={busy}>
        {busy ? "Đang tải lên…" : "Tải ảnh lên"}
      </Button>
    </form>
  );
}

// Spec 2026-12-24 R61, R64: what is sent for a checked form. `id` is the photo's
// for every time it is sent (spec 2026-12-31 R19).
export function memoryUpload(
  id: string,
  file: File,
  value: { taken_on: string; title: string | null; caption: string | null },
) {
  return {
    id,
    file,
    takenOn: value.taken_on,
    title: value.title,
    caption: value.caption,
  };
}

// Spec 2026-12-24 R64: the sheet behind the "Thêm" button. It closes once the
// photo is saved.
export function AddMemorySheet({
  baby,
  onClose,
}: {
  baby: Baby;
  onClose: () => void;
}) {
  const actions = usePhotoActions(baby.id, baby.family_id);
  const [picked, setPicked] = useState<{ id: string; file: File } | null>(null);
  const [title, setTitle] = useState("");
  const [takenOn, setTakenOn] = useState("");
  const [caption, setCaption] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const today = vnDateString(new Date());

  async function pick(next: File | null) {
    setPicked(next && { id: crypto.randomUUID(), file: next });
    setMessage(null);
    if (!next) return;
    const day = exifDate(await readHead(next).catch(() => new Uint8Array()));
    setTakenOn(defaultTakenOn(day, next.lastModified, baby.dob, new Date()));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!picked) {
      setMessage("Chọn một ảnh trước.");
      return;
    }
    const parsed = parsePhotoForm(
      { takenOn, title, caption },
      { dob: baby.dob, today },
    );
    if (!parsed.ok) {
      setMessage(parsed.message);
      return;
    }
    actions.upload.mutate(memoryUpload(picked.id, picked.file, parsed.value), {
      onSuccess: onClose,
      onError: (e) =>
        setMessage(
          e instanceof PhotoReadError ? e.message : toVietnameseError(e),
        ),
    });
  }

  return (
    <Sheet open onClose={onClose} title="Thêm kỷ niệm" dirty={picked !== null}>
      <OnlineOnly>
        <MemoryFormView
          fileName={picked?.file.name ?? null}
          title={title}
          takenOn={takenOn}
          caption={caption}
          dob={baby.dob}
          today={today}
          message={message}
          busy={actions.upload.isPending}
          onPick={(next) => void pick(next)}
          onTitle={setTitle}
          onTakenOn={setTakenOn}
          onCaption={setCaption}
          onSubmit={submit}
        />
      </OnlineOnly>
    </Sheet>
  );
}
