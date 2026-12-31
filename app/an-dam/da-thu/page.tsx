"use client";

import { AuthGate } from "@/components/AuthGate";
import { TriedPage } from "@/components/weaning/TriedPage";

export default function Page() {
  return (
    <AuthGate need="baby">
      {({ ctx }) =>
        ctx?.baby ? <TriedPage baby={ctx.baby} member={ctx.member} /> : null
      }
    </AuthGate>
  );
}
