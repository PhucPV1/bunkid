import { Skeleton } from "@/components/ui/Skeleton";
import {
  foldRest,
  memoryLabel,
  photoLink,
  type PhotoMonth,
} from "@/lib/rules/photos";
import type { PhotoRow } from "@/lib/supabase/rows";

// Spec 2026-12-31 R33–R38: one month of the memory book, its cover and a grid
// of the other photos. A month with many photos ends in "+N" until it is opened.
export function MonthBlock({
  month,
  links,
  open,
  onUnfold,
  onOpen,
}: {
  month: PhotoMonth<PhotoRow>;
  links: Record<string, string>;
  open: boolean;
  onUnfold: () => void;
  onOpen: (photo: PhotoRow) => void;
}) {
  const { label, cover } = month;
  const { shown, more } = foldRest(month.rest, open);
  const count = `${month.photos.length} ảnh`;
  return (
    <section className="flex flex-col gap-1.5">
      <button
        type="button"
        aria-label={`${label}, ${count}, ảnh bìa: ${memoryLabel(cover)}`}
        onClick={() => onOpen(cover)}
        className="relative overflow-hidden rounded-[26px] text-left"
      >
        <SquarePhoto src={photoLink(links, cover, "full")} />
        <span className="photo-shade photo-ink absolute inset-x-0 bottom-0 flex flex-col gap-0.5 px-[18px] pt-[70px] pb-4">
          <span className="text-[26px] leading-8 font-bold">{label}</span>
          <span className="truncate text-[14px] leading-[19px]">
            {cover.title ? `${count} · ${cover.title}` : count}
          </span>
        </span>
      </button>
      {shown.length > 0 && (
        <div className="grid grid-cols-4 gap-1.5">
          {shown.map((photo, index) => {
            const folds = more > 0 && index === shown.length - 1;
            return (
              <button
                key={photo.id}
                type="button"
                aria-label={
                  folds
                    ? `Hiện thêm ${more} ảnh của ${label}`
                    : memoryLabel(photo)
                }
                onClick={folds ? onUnfold : () => onOpen(photo)}
                className="relative overflow-hidden rounded-[14px]"
              >
                <SquarePhoto src={photoLink(links, photo, "thumb")} />
                {folds && (
                  <span className="photo-dim photo-ink absolute inset-0 flex items-center justify-center text-[20px] font-bold">
                    {`+${more}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

// No link yet (still being signed, or offline): a grey block of the same shape.
function SquarePhoto({ src }: { src: string | undefined }) {
  return src ? (
    <img
      src={src}
      alt=""
      loading="lazy"
      className="aspect-square w-full object-cover object-[50%_25%]"
    />
  ) : (
    <Skeleton className="aspect-square w-full rounded-none" />
  );
}
