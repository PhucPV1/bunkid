"use client";

import { AuthGate } from "@/components/AuthGate";
import { BackFromAddress } from "@/components/nav/BackFromAddress";
import { WeaningPage } from "@/components/weaning/WeaningPage";

export default function Page() {
  return (
    <BackFromAddress page="/an-dam">
      {(back) => (
        <AuthGate need="baby">
          {({ session, ctx }) =>
            ctx?.baby && session ? (
              <WeaningPage
                baby={ctx.baby}
                member={ctx.member}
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
