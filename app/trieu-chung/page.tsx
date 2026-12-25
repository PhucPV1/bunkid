"use client";

import { AuthGate } from "@/components/AuthGate";
import { BackFromAddress } from "@/components/nav/BackFromAddress";
import { TriageScreen } from "@/components/triage/TriageScreen";

export default function Page() {
  return (
    <BackFromAddress page="/trieu-chung">
      {(back) => (
        <AuthGate need="baby">
          {({ ctx }) =>
            ctx?.baby ? <TriageScreen baby={ctx.baby} back={back} /> : null
          }
        </AuthGate>
      )}
    </BackFromAddress>
  );
}
