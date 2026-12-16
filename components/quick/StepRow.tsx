"use client";

import type { ReactNode } from "react";
import { useHoldRepeat } from "@/lib/hooks/useHoldRepeat";

export type StepSide = {
  label: string;
  disabled: boolean;
  // Returns true when the value changed; false ends a held repeat.
  onStep: () => boolean;
};

// A − or + on glass; holding it repeats the step.
export function StepButton({ glyph, side }: { glyph: string; side: StepSide }) {
  const hold = useHoldRepeat(side.onStep);
  return (
    <button
      type="button"
      aria-label={side.label}
      disabled={side.disabled}
      className="glass flex size-11 shrink-0 touch-none items-center justify-center rounded-full text-[22px] leading-none text-ink select-none disabled:opacity-40"
      {...hold}
    >
      {glyph}
    </button>
  );
}

// Spec 2026-12-13 R20, R22: the − / + row under a "Khác" chip. Holding a
// button repeats the step.
export function StepRow({
  minus,
  plus,
  children,
}: {
  minus: StepSide;
  plus: StepSide;
  children: ReactNode;
}) {
  return (
    <div className="glass flex items-center justify-between gap-2 rounded-full p-1">
      <StepButton glyph="−" side={minus} />
      <div className="flex min-w-0 flex-col items-center text-center tabular-nums">
        {children}
      </div>
      <StepButton glyph="+" side={plus} />
    </div>
  );
}
