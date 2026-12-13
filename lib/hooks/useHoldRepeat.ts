"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createHoldRepeat } from "@/lib/rules/holdRepeat";

// Spec 2026-12-13 R12: the props of a − or + button that repeats while held.
// `step` returns true when the value changed.
export function useHoldRepeat(step: () => boolean) {
  // The loop outlives renders, so it always calls the newest `step`.
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  const [{ start, stop }] = useState(() =>
    createHoldRepeat(() => latest.current()),
  );
  useEffect(() => stop, [stop]);
  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    // A pointer press already stepped on pointerdown; detail 0 is the keyboard.
    onClick: (event: MouseEvent) => {
      if (event.detail === 0) latest.current();
    },
  };
}
