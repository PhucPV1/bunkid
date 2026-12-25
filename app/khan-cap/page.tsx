"use client";

import { AuthGate } from "@/components/AuthGate";
import { EmergencyScreen } from "@/components/emergency/EmergencyScreen";
import { BackFromAddress } from "@/components/nav/BackFromAddress";

export default function Page() {
  return (
    <BackFromAddress page="/khan-cap">
      {(back) => (
        <AuthGate need="baby">
          {({ ctx }) =>
            ctx?.baby ? (
              <EmergencyScreen
                baby={ctx.baby}
                isOwner={ctx.member.role === "owner"}
                back={back}
              />
            ) : null
          }
        </AuthGate>
      )}
    </BackFromAddress>
  );
}
