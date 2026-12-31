"use client";

import { RedirectTo } from "@/components/nav/RedirectTo";
import { useWeaningPhase } from "@/lib/hooks/useWeaningPhase";
import type { Baby, FamilyMember } from "@/lib/supabase/rows";
import { RoadScreen } from "./RoadScreen";

// Spec 2026-12-30 R2, R3, R78: the page Lộ trình by the phase of this device.
// It is there to read from day 153 on; before that it goes to Lớn lên. Foods
// are suggested only where the phase is open.
export function RoadPage({
  baby,
  member,
}: {
  baby: Baby;
  member: FamilyMember;
}) {
  const phase = useWeaningPhase(baby.dob, member.role);
  return phase === "closed" ? (
    <RedirectTo href="/suc-khoe" />
  ) : (
    <RoadScreen baby={baby} open={phase === "open"} />
  );
}
