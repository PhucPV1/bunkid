"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { usePhotoUrls } from "@/lib/data/photos";
import { memoryLabel, memoryLine } from "@/lib/rules/photos";
import type { PhotoRow } from "@/lib/supabase/rows";

// Spec 2026-12-24 R65: one memory, a large photo with its name, day and note.
export function MemoryCard({
  photo,
  url,
  dob,
  onOpen,
}: {
  photo: PhotoRow;
  // Not known yet (still being signed, or offline): a grey block of the same
  // shape stands in for the picture.
  url: string | undefined;
  dob: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={memoryLabel(photo)}
      className="glass flex flex-col overflow-hidden rounded-[28px] text-left text-ink"
    >
      {url ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          className="aspect-[5/3] w-full object-cover"
        />
      ) : (
        <Skeleton className="aspect-[5/3] w-full rounded-none" />
      )}
      <span className="flex w-full flex-col gap-1 px-4 pt-3.5 pb-4">
        {photo.title && (
          <span className="text-[17px] leading-[22px] font-bold">
            {photo.title}
          </span>
        )}
        <span className="text-[13px] leading-[18px] text-muted tabular-nums">
          {memoryLine(dob, photo.taken_on)}
        </span>
        {photo.caption && (
          <span className="line-clamp-3 text-[15px] leading-[21px]">
            {photo.caption}
          </span>
        )}
      </span>
    </button>
  );
}

// One run of the list: its photos are signed together (spec R65).
export function MemoryBatch({
  photos,
  dob,
  onOpen,
}: {
  photos: PhotoRow[];
  dob: string;
  onOpen: (photo: PhotoRow, url: string | undefined) => void;
}) {
  const urls = usePhotoUrls(photos.map((photo) => photo.storage_path));
  return photos.map((photo) => {
    const url = urls.data?.[photo.storage_path];
    return (
      <MemoryCard
        key={photo.id}
        photo={photo}
        url={url}
        dob={dob}
        onOpen={() => onOpen(photo, url)}
      />
    );
  });
}
