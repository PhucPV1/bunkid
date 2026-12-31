"use client";

import { useState, type FormEvent } from "react";
import { OnlineOnly } from "@/components/OnlineOnly";
import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
import { AddPill } from "@/components/ui/AddPill";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { toVietnameseError } from "@/lib/data/errors";
import {
  usePhotoActions,
  usePhotoCovers,
  usePhotoLinks,
  usePhotos,
  usePhotosUsage,
} from "@/lib/data/photos";
import { formatDayFull } from "@/lib/rules/days";
import {
  memoryLine,
  parsePhotoText,
  photoLink,
  photoMonths,
  usage,
} from "@/lib/rules/photos";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";
import { AddMemorySheet } from "./AddMemorySheet";
import { MonthBlock } from "./MonthBlock";

const BAR = {
  // accent is dark brown at night (1.69:1 on the track); accent-text stays visible in every theme.
  ok: "bg-accent-text",
  warn: "bg-warn",
  full: "bg-danger",
} as const;

// Spec 2026-12-31 §7.4: the Sổ kỷ niệm page, the photos by month of age.
export function PhotosScreen({
  baby,
  userId,
  isOwner,
}: {
  baby: Baby;
  userId: string;
  isOwner: boolean;
}) {
  const photos = usePhotos(baby.id);
  const rows = photos.data ?? [];
  const total = usePhotosUsage(baby.family_id);
  // An error leaves `data` empty: nobody chose a cover (R8).
  const covers = usePhotoCovers(baby.id);
  const links = usePhotoLinks(rows);
  const [adding, setAdding] = useState(false);
  // The viewer reads its row from the list by id, so a saved name or note
  // shows at once (spec 2026-12-24 R66).
  const [openId, setOpenId] = useState<string | null>(null);
  const viewed = viewedPhoto(rows, openId);
  // The months whose "+N" was pressed, by age; forgotten with the page (R36).
  const [unfolded, setUnfolded] = useState<readonly number[]>([]);
  const used = usage(total.data ?? 0);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
      <PageHeader
        title="Sổ kỷ niệm"
        back={{ href: "/suc-khoe", label: "Lớn lên" }}
        action={
          used.level === "full" ? undefined : (
            <AddPill
              label="Thêm"
              aria-label="Thêm kỷ niệm"
              onClick={() => setAdding(true)}
            />
          )
        }
      />
      <section className="flex flex-col gap-1.5 px-1">
        <div className="h-2 overflow-hidden rounded-full bg-line">
          <div
            className={`h-full rounded-full ${BAR[used.level]}`}
            style={{ width: `${used.percent}%` }}
          />
        </div>
        <p
          role={used.level === "ok" ? undefined : "status"}
          className={`text-[13px] ${used.level === "ok" ? "text-muted" : "text-danger"}`}
        >
          {used.text}
        </p>
      </section>
      {photos.isPending && photos.fetchStatus === "paused" ? (
        <p className="px-1 text-[15px] text-muted">Cần mạng để tải ảnh.</p>
      ) : photos.isPending ? (
        <div className="flex flex-col gap-4">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="aspect-[5/4] rounded-[28px]" />
          ))}
        </div>
      ) : photos.isError && !photos.data ? (
        <ErrorCard
          message={toVietnameseError(photos.error)}
          onRetry={() => void photos.refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="image" text="Chưa có kỷ niệm nào." />
      ) : (
        photoMonths(rows, baby.dob, covers.data ?? []).map((month) => (
          <MonthBlock
            key={month.months}
            month={month}
            links={links}
            open={unfolded.includes(month.months)}
            onUnfold={() => setUnfolded((months) => [...months, month.months])}
            onOpen={(photo) => setOpenId(photo.id)}
          />
        ))
      )}
      {adding && (
        <AddMemorySheet baby={baby} onClose={() => setAdding(false)} />
      )}
      {viewed && (
        <PhotoViewer
          photo={viewed}
          url={photoLink(links, viewed, "full")}
          baby={baby}
          canDelete={isOwner || viewed.created_by === userId}
          onClose={() => setOpenId(null)}
        />
      )}
    </main>
  );
}

// Spec 2026-12-24 R66: the viewer shows the row the list has now, so a saved
// name shows at once; a photo that left the list has no viewer.
export function viewedPhoto(
  rows: PhotoRow[],
  id: string | null,
): PhotoRow | undefined {
  return id === null ? undefined : rows.find((row) => row.id === id);
}

// Spec 2026-12-24 R67: the name and the note of a saved photo. The day of a
// saved photo cannot be changed. "Hủy" stays outside the needs-network block:
// offline, it is the way back to the view.
export function PhotoEditForm({
  photo,
  baby,
  onDone,
  onCancel,
}: {
  photo: PhotoRow;
  baby: Baby;
  // Saved: the list is fresh by now.
  onDone: () => void;
  onCancel: () => void;
}) {
  const actions = usePhotoActions(baby.id, baby.family_id);
  const [title, setTitle] = useState(photo.title ?? "");
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [message, setMessage] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = parsePhotoText({ title, caption });
    if (!parsed.ok) {
      setMessage(parsed.message);
      return;
    }
    actions.edit.mutate(
      { id: photo.id, ...parsed.value },
      {
        onSuccess: onDone,
        onError: (e) => setMessage(toVietnameseError(e)),
      },
    );
  }

  return (
    <div className="flex flex-col gap-3">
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
          <Button type="submit" block busy={actions.edit.isPending}>
            Lưu
          </Button>
        </form>
      </OnlineOnly>
      <Button variant="secondary" block onClick={onCancel}>
        Hủy
      </Button>
    </div>
  );
}

// Spec 2026-12-24 R66. `canDelete` is the right to change the photo: the one
// who added it, or the owner of the family. The photos of a doctor's visit
// are shown with it too, never with that right (spec 2026-11-26 §8.4), and
// as before: no line with the day and the age under them.
export function PhotoViewer({
  photo,
  url,
  baby,
  canDelete,
  onClose,
}: {
  photo: PhotoRow;
  url: string | undefined;
  baby: Baby;
  canDelete: boolean;
  onClose: () => void;
}) {
  const actions = usePhotoActions(baby.id, baby.family_id);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  return (
    <Sheet
      open
      onClose={onClose}
      title={photo.title ?? formatDayFull(photo.taken_on)}
      dirty={editing}
      footer={
        canDelete && !editing ? (
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              block
              onClick={() => {
                setMessage(null);
                setEditing(true);
              }}
            >
              Sửa tên và ghi chú
            </Button>
            <OnlineOnly>
              <Button
                variant="ghost"
                block
                busy={actions.remove.isPending}
                className="text-danger!"
                onClick={() => {
                  if (window.confirm("Xóa ảnh này? Không khôi phục được."))
                    actions.remove.mutate(photo, {
                      onSuccess: onClose,
                      onError: (e) => setMessage(toVietnameseError(e)),
                    });
                }}
              >
                Xóa ảnh
              </Button>
            </OnlineOnly>
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3 pt-1">
        {url ? (
          <img
            src={url}
            alt={photo.caption ?? ""}
            className="w-full rounded-[16px]"
          />
        ) : (
          <p className="text-[15px] text-muted">Cần mạng để xem ảnh.</p>
        )}
        {editing ? (
          <PhotoEditForm
            photo={photo}
            baby={baby}
            onDone={() => setEditing(false)}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            {/* A row read before visits existed may lack the field. */}
            {!photo.visit_id && (
              <p className="text-[13px] leading-[18px] text-muted tabular-nums">
                {memoryLine(baby.dob, photo.taken_on)}
              </p>
            )}
            {photo.caption && (
              <p className="text-base text-ink">{photo.caption}</p>
            )}
            {message && (
              <p role="alert" className="text-[15px] text-danger">
                {message}
              </p>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
