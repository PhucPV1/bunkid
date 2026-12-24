"use client";

import { useSyncExternalStore } from "react";
import { artFamily, type ArtFamily } from "@/lib/rules/art";

// Spec 2026-12-24 R4. applyTheme() (schedule tick, system change, settings)
// rewrites <html data-theme>; the pictures follow it.
export const artFamilyStore = {
  subscribe(onChange: () => void): () => void {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  },
  getSnapshot: (): ArtFamily =>
    artFamily(document.documentElement.dataset.theme),
  getServerSnapshot: (): ArtFamily => "light",
};

// The family is right on the first client render, so Ban đêm never flashes a
// light picture: no state set from an effect.
export function useArtFamily(): ArtFamily {
  return useSyncExternalStore(
    artFamilyStore.subscribe,
    artFamilyStore.getSnapshot,
    artFamilyStore.getServerSnapshot,
  );
}
