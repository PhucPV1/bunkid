"use client";

import { useCallback, useState } from "react";
import { AddPill } from "@/components/ui/AddPill";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorCard } from "@/components/ui/ErrorCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { toVietnameseError } from "@/lib/data/errors";
import {
  usePhotoCovers,
  usePhotoLinks,
  usePhotos,
  usePhotosUsage,
} from "@/lib/data/photos";
import { photoMonths, storageLine, usage } from "@/lib/rules/photos";
import type { Baby } from "@/lib/supabase/rows";
import { AddPhotosSheet } from "./AddPhotosSheet";
import { MonthBlock } from "./MonthBlock";
import { PhotoBook } from "./PhotoBook";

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
  // The photo the book was opened at; null while it is closed.
  const [openId, setOpenId] = useState<string | null>(null);
  const closeBook = useCallback(() => setOpenId(null), []);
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
      {used.level !== "ok" && (
        <p role="status" className="px-1 text-[13px] text-danger">
          {used.text}
        </p>
      )}
      {photos.isPending && photos.fetchStatus === "paused" ? (
        <p className="px-1 text-[15px] text-muted">Cần mạng để tải ảnh.</p>
      ) : photos.isPending ? (
        [0, 1].map((month) => (
          <div key={month} className="flex flex-col gap-1.5">
            <Skeleton className="aspect-square rounded-[26px]" />
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((square) => (
                // "!": the block's own 16 px would win over a smaller corner.
                <Skeleton
                  key={square}
                  className="aspect-square rounded-[14px]!"
                />
              ))}
            </div>
          </div>
        ))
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
      {rows.length > 0 && (
        <p className="px-1 text-center text-[13px] text-muted">
          {storageLine(rows.length, total.data)}
        </p>
      )}
      {adding && (
        <AddPhotosSheet baby={baby} onClose={() => setAdding(false)} />
      )}
      {openId !== null && (
        <PhotoBook
          photos={rows}
          startId={openId}
          links={links}
          covers={covers.data ?? []}
          baby={baby}
          userId={userId}
          isOwner={isOwner}
          onClose={closeBook}
        />
      )}
    </main>
  );
}
