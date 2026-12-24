"use client";

import { createContext, useContext, type ReactNode } from "react";
import { SyncNotice, SyncPill } from "./SyncBar";

// Spec §7.1 step 3: AuthGate owns the outbox user; each page shows the pill
// in its head and the red notice under it (spec 2026-12-24 lần 2, R28–R30).
const SyncUser = createContext<string | null>(null);

export function SyncBarProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  return <SyncUser.Provider value={userId}>{children}</SyncUser.Provider>;
}

// The pill "n mục chờ đồng bộ"; `short` leaves the clock and the number.
export function SyncPillSlot({ short }: { short?: boolean }) {
  const userId = useContext(SyncUser);
  return userId ? <SyncPill userId={userId} short={short} /> : null;
}

// The red notice of a refused write.
export function SyncNoticeSlot() {
  const userId = useContext(SyncUser);
  return userId ? <SyncNotice /> : null;
}
