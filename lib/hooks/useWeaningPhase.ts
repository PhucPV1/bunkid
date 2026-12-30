"use client";

import { useSyncExternalStore } from "react";
import { tryOutStore } from "@/lib/data/weaningTryOut";
import { ageDays } from "@/lib/rules/time";
import { deviceWeaningPhase, type WeaningPhase } from "@/lib/rules/weaning";

// Spec 2026-12-30 R1, R5: the phase of Ăn dặm on this device: the baby's age,
// worked out at every draw, or "open" where the owner turned the try-out on.
// Everything that needs the phase asks here and never reads the key itself.
export function useWeaningPhase(dob: string, role: string): WeaningPhase {
  const tryOut = useSyncExternalStore(
    tryOutStore.subscribe,
    tryOutStore.getSnapshot,
    tryOutStore.getServerSnapshot,
  );
  return deviceWeaningPhase({
    ageDays: ageDays(dob, new Date()),
    owner: role === "owner",
    tryOut,
  });
}
