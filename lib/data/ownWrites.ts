// Spec 2026-12-26 (tăng tốc) R16, R17: the server tells every phone about every
// change of a log, also the phone that made it. That phone loads its lists
// again when the write is done (OutboxSync), so the echo would load them twice.

// How long after a write its echo may still come.
export const ECHO_WINDOW_MS = 5000;

// One write whose echo has not come. `until` is null while it is being sent.
type Write = { until: number | null };

// Each write covers one event and no more, so a change another phone makes to
// the same row is one event too many and is never passed over.
export function createOwnWrites(now: () => number = Date.now) {
  const waiting = new Map<string, Write[]>();
  const of = (rowId: string) =>
    (waiting.get(rowId) ?? []).filter(
      (write) => write.until === null || write.until >= now(),
    );
  const keep = (rowId: string, writes: Write[]) => {
    if (writes.length > 0) waiting.set(rowId, writes);
    else waiting.delete(rowId);
  };
  return {
    // Before the request leaves: the echo can come before its answer.
    sending(rowId: string) {
      keep(rowId, [...of(rowId), { until: null }]);
    },
    sent(rowId: string, ok: boolean) {
      const writes = of(rowId);
      // Absent when the echo has already come.
      const write = writes.find((item) => item.until === null);
      if (write && ok) write.until = now() + ECHO_WINDOW_MS;
      keep(rowId, ok ? writes : writes.filter((item) => item !== write));
    },
    // True once for each write that was sent.
    isEcho(rowId: string): boolean {
      const [first, ...rest] = of(rowId);
      keep(rowId, rest);
      return first !== undefined;
    },
  };
}

export const ownWrites = createOwnWrites();
