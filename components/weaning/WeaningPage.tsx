"use client";

import type { ComponentProps } from "react";
import { RedirectTo } from "@/components/nav/RedirectTo";
import { useWeaningPhase } from "@/lib/hooks/useWeaningPhase";
import { WeaningPreview } from "./WeaningPreview";
import { WeaningScreen } from "./WeaningScreen";

// Spec 2026-12-30 R2, R3, R76: the page Ăn dặm by the phase of this device:
// the screen where it is open, a page to read in the thirty days before that,
// and earlier still the page goes to Lớn lên. The question is asked here,
// above the screen: a return in the screen itself would stand before its other
// hooks.
export function WeaningPage(props: ComponentProps<typeof WeaningScreen>) {
  const phase = useWeaningPhase(props.baby.dob, props.member.role);
  if (phase === "open") return <WeaningScreen {...props} />;
  if (phase === "preview")
    return <WeaningPreview baby={props.baby} back={props.back} />;
  return <RedirectTo href="/suc-khoe" />;
}
