"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthGate, GateLoading } from "@/components/AuthGate";
import { backFor } from "@/lib/nav";
import { ReportScreen } from "./ReportScreen";

function Report() {
  const params = useSearchParams();
  const dot = params.get("dot");
  // Spec 2026-12-24 (lần 2) R39: opened from an episode or from Tăng trưởng.
  const back = backFor("/bao-cao", params);
  return (
    <AuthGate need="baby">
      {({ ctx }) =>
        ctx?.baby ? (
          <ReportScreen baby={ctx.baby} dot={dot} back={back} />
        ) : null
      }
    </AuthGate>
  );
}

// Spec 2026-11-26 §9: /bao-cao?dot={id} opens the report on that episode.
// The id is a query parameter so the page stays one static shell that also
// opens offline. Reading the address in a prerendered page needs a Suspense
// boundary
// (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md):
// the static HTML holds the fallback, and the page itself renders in the
// browser.
export function ReportPage() {
  return (
    <Suspense fallback={<GateLoading />}>
      <Report />
    </Suspense>
  );
}
