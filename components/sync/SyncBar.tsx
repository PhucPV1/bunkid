"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { droppedWrites, takeRecentDrop } from "@/lib/data/outboxEvents";
import { useOutboxEntries } from "@/lib/hooks/useOutboxEntries";

const NOTICE_MS = 6000;

// Spec 2026-12-24 (lần 2) R28–R30: what used to be one bar is two pieces. The
// pill "n mục chờ đồng bộ" is laid into the head of the page by whoever draws
// it (HomeFrame, PageHeader) and takes no room, so nothing moves when it
// comes and goes. The red notice of a refused write stays in the flow.
// `short` draws the clock and the number only, for a title row that also
// holds a button; the name is always read out whole (R30, R88).
export function SyncPillView({
  count,
  short = false,
}: {
  count: number;
  short?: boolean;
}) {
  if (count === 0) return null;
  const name = `${count} mục chờ đồng bộ`;
  return (
    <p
      role="status"
      aria-label={name}
      className="glass inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium whitespace-nowrap text-ink tabular-nums print:hidden"
    >
      <Icon name="clock" size={14} className="text-muted" />
      <span>{short ? count : name}</span>
    </p>
  );
}

export function SyncPill({
  userId,
  short,
}: {
  userId: string;
  short?: boolean;
}) {
  const count = useOutboxEntries(userId).length;
  return <SyncPillView count={count} short={short} />;
}

export function SyncNoticeView({ dropped }: { dropped: string | null }) {
  if (!dropped) return null;
  return (
    <p
      role="alert"
      className="rounded-[16px] bg-danger-soft p-3 text-[15px] text-danger-ink print:hidden"
    >
      Không lưu được: {dropped}.
    </p>
  );
}

export function SyncNotice() {
  const [dropped, setDropped] = useState<string | null>(null);

  useEffect(() => {
    setDropped(takeRecentDrop());
    return droppedWrites.listen((reason) => {
      takeRecentDrop();
      setDropped(reason);
    });
  }, []);
  useEffect(() => {
    if (!dropped) return;
    const timer = window.setTimeout(() => setDropped(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [dropped]);

  return <SyncNoticeView dropped={dropped} />;
}
