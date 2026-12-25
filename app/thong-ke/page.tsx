"use client";

import { AuthGate } from "@/components/AuthGate";
import { BackFromAddress } from "@/components/nav/BackFromAddress";
import { StatsScreen } from "@/components/stats/StatsScreen";

export default function Page() {
  return (
    <BackFromAddress page="/thong-ke">
      {(back) => (
        <AuthGate need="baby">
          {({ ctx }) =>
            ctx?.baby ? <StatsScreen baby={ctx.baby} back={back} /> : null
          }
        </AuthGate>
      )}
    </BackFromAddress>
  );
}
