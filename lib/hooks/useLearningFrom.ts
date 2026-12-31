"use client";

import { useMemo } from "react";
import { useFirstSolidsAt } from "@/lib/data/weaning";
import type { LogLike } from "@/lib/rules/describeLog";
import { learningStart, solidsTimes } from "@/lib/rules/weaningHistory";

// Spec 2026-12-30 §7.0, R28: the Vietnam day ("YYYY-MM-DD") the 14 learning
// days start on, for a screen that holds `logs`: from the one-row query of the
// first meal and the meals of that list, never from the whole-life list (R18).
// null while the query has no answer, and where the phase is not open: the
// query is then off, but still hands back what the device kept, which must
// not be read.
export function useLearningFrom(
  babyId: string,
  open: boolean,
  logs: readonly LogLike[],
): string | null {
  const { data: firstSolidsAt } = useFirstSolidsAt(babyId, open);
  return useMemo(
    () => (open ? learningStart(firstSolidsAt, solidsTimes(logs)) : null),
    [open, firstSolidsAt, logs],
  );
}
