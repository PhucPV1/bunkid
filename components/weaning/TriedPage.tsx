"use client";

import { RedirectTo } from "@/components/nav/RedirectTo";
import { useWeaningPhase } from "@/lib/hooks/useWeaningPhase";
import type { Baby, FamilyMember } from "@/lib/supabase/rows";
import { TriedScreen } from "./TriedScreen";

// Spec 2026-12-30 R2, R3: the page Bé đã thử by the phase of this device. No
// food can have been logged before the phase opens: in the reading days it
// goes to the page Ăn dặm, before them to Lớn lên.
export function TriedPage({
  baby,
  member,
}: {
  baby: Baby;
  member: FamilyMember;
}) {
  const phase = useWeaningPhase(baby.dob, member.role);
  if (phase === "closed") return <RedirectTo href="/suc-khoe" />;
  if (phase === "preview") return <RedirectTo href="/an-dam" />;
  return <TriedScreen baby={baby} />;
}
