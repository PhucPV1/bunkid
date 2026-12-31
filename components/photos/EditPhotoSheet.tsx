"use client";

import { useState, type FormEvent } from "react";
import { OnlineOnly } from "@/components/OnlineOnly";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { usePhotoActions } from "@/lib/data/photos";
import { parsePhotoForm } from "@/lib/rules/photos";
import { vnDateString } from "@/lib/rules/time";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";

// Spec 2026-12-31 R64, R65: the name, the day and the note of a saved photo. It
// closes once they are saved; the list is fresh by then. "Hủy" stays outside the
// needs-network block: offline, it is the way back to the book.
export function EditPhotoSheet({
  photo,
  baby,
  onClose,
}: {
  photo: PhotoRow;
  baby: Baby;
  onClose: () => void;
}) {
  const { edit } = usePhotoActions(baby.id, baby.family_id);
  const [title, setTitle] = useState(photo.title ?? "");
  const [takenOn, setTakenOn] = useState(photo.taken_on);
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [message, setMessage] = useState<string | null>(null);
  const today = vnDateString(new Date());
  const dirty =
    title !== (photo.title ?? "") ||
    takenOn !== photo.taken_on ||
    caption !== (photo.caption ?? "");

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = parsePhotoForm(
      { takenOn, title, caption },
      { dob: baby.dob, today },
    );
    if (!parsed.ok) {
      setMessage(parsed.message);
      return;
    }
    setMessage(null);
    edit.mutate(
      { id: photo.id, ...parsed.value },
      {
        onSuccess: onClose,
        onError: (e) => setMessage(toVietnameseError(e)),
      },
    );
  }

  return (
    <Sheet open onClose={onClose} title="Sửa ảnh" dirty={dirty}>
      <div className="flex flex-col gap-3 pt-1">
        <OnlineOnly>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL}>Tên (không bắt buộc)</span>
              <input
                className={FIELD_INPUT}
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL}>Ngày chụp</span>
              <input
                type="date"
                className={FIELD_INPUT}
                min={baby.dob}
                max={today}
                value={takenOn}
                onChange={(e) => setTakenOn(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={FIELD_LABEL}>Ghi chú (không bắt buộc)</span>
              <input
                className={FIELD_INPUT}
                maxLength={200}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </label>
            {message && (
              <p role="alert" className="text-[15px] text-danger">
                {message}
              </p>
            )}
            <Button type="submit" block busy={edit.isPending}>
              Lưu
            </Button>
          </form>
        </OnlineOnly>
        <Button variant="secondary" block onClick={onClose}>
          Hủy
        </Button>
      </div>
    </Sheet>
  );
}
