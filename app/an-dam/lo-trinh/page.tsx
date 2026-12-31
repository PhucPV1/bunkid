"use client";

import { AuthGate } from "@/components/AuthGate";
import { RoadPage } from "@/components/weaning/RoadPage";

export default function Page() {
  return (
    <AuthGate need="baby">
      {({ ctx }) =>
        ctx?.baby ? <RoadPage baby={ctx.baby} member={ctx.member} /> : null
      }
    </AuthGate>
  );
}
