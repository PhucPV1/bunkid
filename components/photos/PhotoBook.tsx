"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
} from "react";
import { Backdrop } from "@/components/ui/Backdrop";
import { Icon } from "@/components/ui/Icon";
import { ConfirmPanel, markAutofocus } from "@/components/ui/Sheet";
import { toVietnameseError } from "@/lib/data/errors";
import { usePhotoActions, useSetCover } from "@/lib/data/photos";
import { useOnline } from "@/lib/hooks/useOnline";
import {
  bookIndex,
  bookText,
  isChosenCover,
  memoryLabel,
  pageAt,
  photoLink,
} from "@/lib/rules/photos";
import { sharePhoto } from "@/lib/sharePhoto";
import type { Baby, PhotoCover, PhotoRow } from "@/lib/supabase/rows";
import { cx } from "@/lib/ui/cx";
import type { IconName } from "@/lib/ui/icons";
import { EditPhotoSheet } from "./EditPhotoSheet";
import { PhotoZoom } from "./PhotoZoom";

// Spec 2026-12-31 R43, R45–R49: one page of the book. Hundreds of them can be on
// the strip, and turning one draws the whole book again, so a page is drawn anew
// only when something of its own changed.
const BookPage = memo(function BookPage({
  photo,
  index,
  current,
  link,
  broken,
  dob,
  onGo,
  onZoom,
  onBroken,
}: {
  photo: PhotoRow;
  index: number;
  current: boolean;
  // undefined: not signed yet, or too far from the current page to load.
  link: string | undefined;
  broken: boolean;
  dob: string;
  onGo: (index: number) => void;
  // Only the current page has it, so a new one draws no other page again.
  onZoom: (() => void) | undefined;
  onBroken: (link: string) => void;
}) {
  const { big, small } = bookText(dob, photo);
  return (
    <article
      data-page
      // R50: the edge of a neighbour is what peeks out beside the current page.
      onClick={current ? undefined : () => onGo(index)}
      className="flex max-h-full w-full shrink-0 snap-center snap-always flex-col gap-3.5 self-center overflow-y-auto rounded-[28px] border border-edge bg-glass-solid p-3 pb-[18px] shadow-[0_14px_34px_rgb(0_0_0/0.16)] [scrollbar-width:none] in-data-[theme=night]:shadow-none [&::-webkit-scrollbar]:hidden"
    >
      {!link ? (
        <div className="aspect-square w-full shrink-0 rounded-[18px] bg-line" />
      ) : broken ? (
        <p className="flex aspect-square w-full shrink-0 items-center justify-center rounded-[18px] bg-line px-4 text-center text-[15px] text-muted">
          Không tải được ảnh.
        </p>
      ) : (
        // The same elements on the current page and beside it: a photo that
        // slides to the middle keeps its <img>, so it does not blink.
        <button
          type="button"
          aria-label={current ? "Xem toàn màn hình" : undefined}
          tabIndex={current ? undefined : -1}
          onClick={onZoom}
          className="block w-full shrink-0 rounded-[18px]"
        >
          <img
            src={link}
            alt={memoryLabel(photo)}
            draggable={false}
            onError={() => onBroken(link)}
            className="mx-auto max-h-[calc(100dvh-400px)] max-w-full rounded-[18px]"
          />
        </button>
      )}
      <div className="flex shrink-0 flex-col gap-[3px] px-1.5 break-words">
        <h2 className="text-[20px] leading-[26px] font-bold">{big}</h2>
        <p className="text-[13px] leading-[18px] text-muted tabular-nums">
          {small}
        </p>
        {photo.caption && (
          <p className="mt-1 text-[15px] leading-[21px]">{photo.caption}</p>
        )}
      </div>
    </article>
  );
});

// The book without its hooks, so tests can read it as a plain tree. onGo: the
// index to turn to.
export function PhotoBookView({
  photos,
  index,
  links,
  dob,
  broken,
  trackRef,
  dialogRef,
  onScroll,
  onGo,
  onZoom,
  onBroken,
  onClose,
  onCancel,
  children,
}: {
  photos: readonly PhotoRow[];
  index: number;
  links: Record<string, string>;
  dob: string;
  // The links whose file could not be drawn.
  broken: ReadonlySet<string>;
  trackRef?: Ref<HTMLDivElement>;
  dialogRef?: Ref<HTMLDialogElement>;
  onScroll?: () => void;
  onGo: (index: number) => void;
  onZoom: () => void;
  onBroken: (link: string) => void;
  onClose: () => void;
  // Esc.
  onCancel?: (event: SyntheticEvent) => void;
  // What stands under the strip.
  children?: ReactNode;
}) {
  function turn(event: KeyboardEvent) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by === undefined || !photos[index + by]) return;
    // The browser would scroll the strip by a little on its own.
    event.preventDefault();
    onGo(index + by);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Sổ kỷ niệm"
      onKeyDown={turn}
      onCancel={onCancel}
      onClose={onClose}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-bg p-0 pt-[env(safe-area-inset-top)] text-ink open:flex"
    >
      <Backdrop />
      <span
        ref={markAutofocus}
        tabIndex={-1}
        className="fixed top-0 left-0 size-px outline-none"
      />
      <header className="mx-auto flex w-full max-w-md shrink-0 items-center justify-between gap-3 px-4 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="glass inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3.5 pl-2 text-base font-medium text-accent-text"
        >
          <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
          Sổ kỷ niệm
        </button>
        <span className="pr-1 text-[15px] font-semibold text-muted tabular-nums">
          {`${index + 1} / ${photos.length}`}
        </span>
      </header>
      {/* A page is as wide as the strip without its padding: 72 px less. */}
      <div
        ref={trackRef}
        onScroll={onScroll}
        style={{ touchAction: "pan-x pan-y" }}
        className="mx-auto mt-3 flex min-h-0 w-full max-w-md flex-1 snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden overscroll-x-contain px-9 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo, at) => {
          const link =
            Math.abs(at - index) <= 1
              ? photoLink(links, photo, "full")
              : undefined;
          return (
            <BookPage
              key={photo.id}
              photo={photo}
              index={at}
              current={at === index}
              link={link}
              broken={link !== undefined && broken.has(link)}
              dob={dob}
              onGo={onGo}
              onZoom={at === index ? onZoom : undefined}
              onBroken={onBroken}
            />
          );
        })}
      </div>
      {children}
    </dialog>
  );
}

// What became of the last thing done to a photo, said under that photo only.
export type BookNote = {
  photoId: string;
  kind: "info" | "error";
  text: string;
};

// Spec 2026-12-31 R54–R58: the line and the buttons under the book, without
// hooks. `chosen`: the family made this photo the cover of its month.
export function BookBar({
  photoId,
  canEdit,
  chosen,
  online,
  busy,
  note,
  onEdit,
  onCover,
  onShare,
  onDelete,
}: {
  photoId: string;
  canEdit: boolean;
  chosen: boolean;
  online: boolean;
  busy: boolean;
  note: BookNote | null;
  onEdit: () => void;
  onCover: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const off = !online || busy;
  // Offline comes first: it is why the buttons are off (R56).
  const line = !online
    ? {
        kind: "info",
        text: "Cần mạng để sửa, đặt bìa, gửi hoặc xóa ảnh.",
      }
    : note?.photoId === photoId
      ? note
      : null;
  const failed = line?.kind === "error";
  return (
    <div className="mx-auto w-full max-w-md shrink-0 px-4 pb-[max(calc(env(safe-area-inset-bottom)+10px),26px)]">
      {/* The room of one line is always there, so the photo does not move. */}
      <div className="flex min-h-[26px] items-center justify-center">
        {line && (
          <p
            role={failed ? "alert" : "status"}
            className={cx(
              "text-center text-[13px] leading-[18px]",
              failed ? "text-danger" : "text-muted",
            )}
          >
            {line.text}
          </p>
        )}
      </div>
      <div className="glass-strong flex h-[62px] items-center rounded-full px-2 shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none">
        {canEdit && (
          <BarButton icon="pencil" label="Sửa" off={off} onClick={onEdit} />
        )}
        {chosen ? (
          <BarButton
            icon="star"
            filled
            label="Đang là bìa"
            className="text-accent-text"
            off={off}
          />
        ) : (
          <BarButton
            icon="star"
            label="Đặt làm bìa"
            off={off}
            onClick={onCover}
          />
        )}
        <BarButton icon="share" label="Gửi" off={off} onClick={onShare} />
        {canEdit && (
          <BarButton
            icon="trash"
            label="Xóa"
            className="text-danger"
            off={off}
            onClick={onDelete}
          />
        )}
      </div>
    </div>
  );
}

// Without `onClick` it only says how things are: off, but not faded.
function BarButton({
  icon,
  filled = false,
  label,
  className = "text-ink",
  off,
  onClick,
}: {
  icon: IconName;
  filled?: boolean;
  label: string;
  className?: string;
  off: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={off || !onClick}
      onClick={onClick}
      className={cx(
        "flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-full text-[12px] leading-[15px] font-semibold whitespace-nowrap",
        className,
        off && "opacity-50",
      )}
    >
      <Icon name={icon} size={21} filled={filled} />
      {label}
    </button>
  );
}

// From one page of the strip to the next; 0 when there is only one.
function pageStep(strip: HTMLElement): number {
  const [first, second] = strip.children as unknown as HTMLElement[];
  return second ? second.offsetLeft - first.offsetLeft : 0;
}

// Spec 2026-12-31 §7.5: the photos of the memory book, one a page, in the order
// of the list. Mount it to open it at `startId`; it asks to be unmounted through
// onClose.
export function PhotoBook({
  photos,
  startId,
  links,
  covers,
  baby,
  userId,
  isOwner,
  onClose,
}: {
  photos: readonly PhotoRow[];
  startId: string;
  links: Record<string, string>;
  covers: readonly PhotoCover[];
  baby: Baby;
  userId: string;
  isOwner: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const online = useOnline();
  const { remove } = usePhotoActions(baby.id, baby.family_id);
  const cover = useSetCover(baby.id);
  const [sharing, setSharing] = useState(false);
  // R61: a file that waits for the next press of "Gửi", and its photo.
  const [waiting, setWaiting] = useState<{
    photoId: string;
    file: File;
  } | null>(null);
  const [id, setId] = useState(startId);
  // What is open over the book, and for which photo: when another photo takes
  // its place, a view, a form or a question about the first one goes away.
  const [over, setOver] = useState<{
    what: "zoom" | "edit" | "delete";
    photoId: string;
  } | null>(null);
  const [note, setNote] = useState<BookNote | null>(null);
  const [broken, setBroken] = useState<ReadonlySet<string>>(new Set());

  const ids = useMemo(() => photos.map((photo) => photo.id), [photos]);
  // Where the photo stands, or stood while it was still in the list (R53).
  const last = useRef(0);
  const index = bookIndex(ids, id, last.current);
  if (index !== null && ids[index] === id) last.current = index;
  const photo = index === null ? undefined : photos[index];
  if (photo && photo.id !== id) setId(photo.id);

  const gone = photo === undefined;
  useEffect(() => {
    if (gone) onClose();
  }, [gone, onClose]);

  useLayoutEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    // R42: a swipe up or down on the book would scroll the list behind it.
    const page = document.documentElement;
    page.style.overflow = "hidden";
    return () => {
      page.style.overflow = "";
    };
  }, []);

  // The strip goes to the photo when the book opens and when the list changes,
  // not when the user turns a page.
  const order = ids.join();
  useLayoutEffect(() => {
    if (!strip.current) return;
    const step = pageStep(strip.current);
    const off = step > 0 ? strip.current.scrollLeft % step : 0;
    // Between two pages it is under a finger, or on its way: it lands by itself.
    if (Math.min(off, step - off) > 1) return;
    strip.current.scrollLeft = last.current * step;
  }, [order]);

  const covered = over !== null;
  useEffect(() => {
    // What lay over the book took the focus away with it, and the arrow keys
    // only reach the book from inside.
    if (!covered && document.activeElement === document.body)
      dialog.current
        ?.querySelector<HTMLElement>("[autofocus]")
        ?.focus({ preventScroll: true });
  }, [covered]);

  const onGo = useCallback((to: number) => {
    if (!strip.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip.current.scrollTo({
      left: to * pageStep(strip.current),
      behavior: still ? "auto" : "smooth",
    });
  }, []);
  const onBroken = useCallback(
    (link: string) => setBroken((links) => new Set(links).add(link)),
    [],
  );

  if (index === null || !photo) return null;

  const open = over?.photoId === photo.id ? over.what : null;
  const show = (what: "zoom" | "edit" | "delete") => {
    // The file that waits goes with its line; its name holds the day, too.
    setNote(null);
    setWaiting(null);
    setOver({ what, photoId: photo.id });
  };
  const close = () => setOver(null);

  function turned() {
    if (!strip.current) return;
    const { scrollLeft } = strip.current;
    const now = ids[pageAt(scrollLeft, pageStep(strip.current), ids.length)];
    if (now === id) return;
    setId(now);
    // R57: they were about the photo the user leaves.
    setNote((said) => (said?.photoId === id ? null : said));
    setWaiting(null);
    setOver(null);
  }

  const say = (photoId: string, kind: BookNote["kind"], text: string) =>
    setNote({ photoId, kind, text });

  function erase(row: PhotoRow) {
    close();
    remove.mutate(row, {
      onError: (e) => say(row.id, "error", toVietnameseError(e)),
    });
  }

  function choose({ id: photoId }: PhotoRow) {
    setNote(null);
    cover.mutate(photoId, {
      onError: (e) => say(photoId, "error", toVietnameseError(e)),
    });
  }

  async function share(row: PhotoRow) {
    const link = photoLink(links, row, "full");
    const file = waiting?.photoId === row.id ? waiting.file : undefined;
    setNote(null);
    setWaiting(null);
    setSharing(true);
    const result = link
      ? await sharePhoto({ link, takenOn: row.taken_on, file })
      : ({ kind: "failed" } as const);
    setSharing(false);
    if (result.kind === "again") {
      setWaiting({ photoId: row.id, file: result.file });
      say(row.id, "info", "Ảnh đã sẵn sàng, bấm Gửi lần nữa.");
    } else if (result.kind === "saved")
      say(row.id, "info", "Đã tải ảnh về máy.");
    else if (result.kind === "failed")
      say(row.id, "error", "Không tải được ảnh, kiểm tra mạng rồi thử lại.");
  }

  return (
    <>
      <PhotoBookView
        dialogRef={dialog}
        trackRef={strip}
        photos={photos}
        index={index}
        links={links}
        dob={baby.dob}
        broken={broken}
        onScroll={turned}
        onGo={onGo}
        onZoom={() => show("zoom")}
        onBroken={onBroken}
        onClose={onClose}
        onCancel={(event) => {
          if (open !== "delete") return;
          event.preventDefault();
          close();
        }}
      >
        <BookBar
          photoId={photo.id}
          canEdit={isOwner || photo.created_by === userId}
          chosen={isChosenCover(photos, baby.dob, covers, photo.id)}
          online={online}
          busy={remove.isPending || cover.isPending || sharing}
          note={note}
          onEdit={() => show("edit")}
          onCover={() => choose(photo)}
          onShare={() => void share(photo)}
          onDelete={() => show("delete")}
        />
        {/* R67: not a <dialog>, so outside the book it would lie under it. */}
        {open === "delete" && (
          // The arrow keys must not turn the page behind the question.
          <div onKeyDown={(event) => event.stopPropagation()}>
            <ConfirmPanel
              title="Xóa ảnh này?"
              body="Không khôi phục được."
              confirm="Xóa ảnh"
              keep="Giữ lại"
              onConfirm={() => erase(photo)}
              onKeep={close}
            />
          </div>
        )}
      </PhotoBookView>
      {/* Beside the book, not inside it: a tap here must not reach the book. */}
      {open === "zoom" && (
        <PhotoZoom
          src={photoLink(links, photo, "full")}
          alt={memoryLabel(photo)}
          onClose={close}
        />
      )}
      {open === "edit" && (
        <EditPhotoSheet photo={photo} baby={baby} onClose={close} />
      )}
    </>
  );
}
