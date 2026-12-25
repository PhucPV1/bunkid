"use client";

import { AuthGate } from "@/components/AuthGate";
import { HeightScreen } from "@/components/height/HeightScreen";
import { BackFromAddress } from "@/components/nav/BackFromAddress";

export default function Page() {
  return (
    <BackFromAddress page="/tang-truong/chieu-cao">
      {(back) => (
        <AuthGate need="baby">
          {({ session, ctx }) =>
            ctx?.baby && session ? (
              <HeightScreen
                baby={ctx.baby}
                isOwner={ctx.member.role === "owner"}
                userId={session.user.id}
                back={back}
              />
            ) : null
          }
        </AuthGate>
      )}
    </BackFromAddress>
  );
}
