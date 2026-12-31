"use client";

import type { ComponentProps } from "react";
import { RedirectTo } from "@/components/nav/RedirectTo";
import { useWeaningPhase } from "@/lib/hooks/useWeaningPhase";
import { WeaningScreen } from "./WeaningScreen";

// Spec 2026-12-30 R2, R8: the page Ăn dặm by the phase of this device: the
// screen where it is open; in any other phase the page goes to Lớn lên. The
// question is asked here, above the screen: a return in the screen itself
// would stand before its other hooks.
export function WeaningPage(props: ComponentProps<typeof WeaningScreen>) {
  const phase = useWeaningPhase(props.baby.dob, props.member.role);
  return phase === "open" ? (
    <WeaningScreen {...props} />
  ) : (
    <RedirectTo href="/suc-khoe" />
  );
}
