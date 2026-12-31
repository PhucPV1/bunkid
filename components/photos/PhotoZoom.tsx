"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { markAutofocus } from "@/components/ui/Sheet";
import {
  fitBox,
  ZOOM_START,
  zoomStep,
  type Box,
  type ZoomEvent,
} from "@/lib/rules/zoom";

const NO_BOX: Box = { width: 0, height: 0 };

// Spec 2026-12-31 §7.6: one photo on the whole screen, whole at first. Two
// fingers make it larger, one moves it, a tap closes it. Mount it to open it;
// it asks to be unmounted through onClose.
export function PhotoZoom({
  src,
  alt,
  onClose,
}: {
  src: string | undefined;
  alt: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Fingers move faster than React draws: every event starts from what the last
  // one left here, and the state only draws it.
  const latest = useRef(ZOOM_START);
  const [view, setView] = useState(ZOOM_START.view);
  // The size of the picture itself, once it has loaded.
  const natural = useRef<Box | null>(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  function step(
    kind: ZoomEvent["kind"],
    event: PointerEvent<HTMLDialogElement>,
  ) {
    const { left, top, width, height } =
      event.currentTarget.getBoundingClientRect();
    const screen = { width, height };
    const next = zoomStep(
      latest.current,
      {
        kind,
        id: event.pointerId,
        x: event.clientX - left - width / 2,
        y: event.clientY - top - height / 2,
      },
      natural.current ? fitBox(natural.current, screen) : NO_BOX,
      screen,
    );
    // Without a picture there is nothing to move, but a tap still closes.
    latest.current = natural.current
      ? next
      : { ...next, view: ZOOM_START.view };
    setView(latest.current.view);
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Ảnh toàn màn hình"
      // Esc closes a modal dialog by itself and fires this event.
      onClose={onClose}
      onPointerDown={(event) => step("down", event)}
      onPointerMove={(event) => step("move", event)}
      onPointerUp={(event) => step("up", event)}
      onPointerCancel={(event) => step("up", event)}
      // Not on pointerup: the click that follows would land on what lies under
      // the dialog.
      onClick={() => {
        if (latest.current.tap) onClose();
      }}
      className="photo-stage photo-ink fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none touch-none overflow-hidden p-0 select-none"
    >
      <span
        ref={markAutofocus}
        tabIndex={-1}
        className="fixed top-0 left-0 size-px outline-none"
      />
      {src ? (
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={(event) => {
            const { naturalWidth, naturalHeight } = event.currentTarget;
            natural.current = { width: naturalWidth, height: naturalHeight };
          }}
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          }}
          className="size-full touch-none object-contain"
        />
      ) : (
        <p className="flex h-full items-center justify-center px-6 text-center text-[15px]">
          Cần mạng để xem ảnh.
        </p>
      )}
      <button
        type="button"
        aria-label="Đóng"
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        className="photo-dim photo-ink absolute top-[calc(env(safe-area-inset-top)+8px)] right-4 inline-flex size-11 items-center justify-center rounded-full"
      >
        <Icon name="close" size={20} />
      </button>
    </dialog>
  );
}
