"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { GateLoading } from "@/components/AuthGate";
import { type Back, type BackPage, backFor } from "@/lib/nav";

function FromAddress({
  page,
  children,
}: {
  page: BackPage;
  children: (back: Back) => ReactNode;
}) {
  return <>{children(backFor(page, useSearchParams()))}</>;
}

// Spec 2026-12-24 (lần 2) R40: hands a page its back button, read from the
// `tu` of the address. Reading the address in a prerendered page needs a
// Suspense boundary
// (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md):
// the static HTML holds the fallback, and the page itself renders in the
// browser.
export function BackFromAddress({
  page,
  fallback = <GateLoading />,
  children,
}: {
  page: BackPage;
  fallback?: ReactNode;
  children: (back: Back) => ReactNode;
}) {
  return (
    <Suspense fallback={fallback}>
      <FromAddress page={page}>{children}</FromAddress>
    </Suspense>
  );
}
