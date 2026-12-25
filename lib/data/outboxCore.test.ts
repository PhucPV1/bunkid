import { describe, expect, it } from "vitest";
import type { LogRow } from "@/lib/supabase/rows";
import {
  applyLogChange,
  applyToCache,
  classifyFailure,
  isHeld,
  logPlaces,
  overlayPending,
  pendingRowIds,
  putLogBack,
  type OutboxEntry,
} from "./outboxCore";

const NOW = "2026-11-15T03:00:00.000Z";

function row(id: string, started_at: string, ended_at: string | null): LogRow {
  return {
    id,
    baby_id: "b1",
    type: "sleep",
    started_at,
    ended_at,
    details: {},
    note: null,
    created_by: "u0",
    created_at: started_at,
    updated_at: started_at,
  };
}

function entry(
  op: OutboxEntry["op"],
  rowId: string,
  data: Record<string, unknown> | null,
  createdAt = 1,
): OutboxEntry {
  return {
    id: `e-${rowId}-${createdAt}`,
    table: "logs",
    op,
    rowId,
    babyId: "b1",
    userId: "u1",
    row: data,
    createdAt,
    attempts: 0,
  };
}

const diaper = {
  type: "diaper",
  started_at: "2026-11-15T02:00:00.000Z",
  ended_at: "2026-11-15T02:00:00.000Z",
  details: { wet: true, dirty: false },
};

describe("classifyFailure (spec §9)", () => {
  it("treats 401 as temporary even with an RLS code", () => {
    expect(
      classifyFailure({ status: 401, code: "42501", message: "" }),
    ).toEqual({ kind: "refresh" });
    expect(
      classifyFailure({
        status: 401,
        code: "PGRST303",
        message: "jwt expired",
      }),
    ).toEqual({ kind: "refresh" });
  });

  it("retries network errors, timeouts, rate limits, server errors and unknowns", () => {
    for (const status of [0, 408, 429, 500, 503, 409])
      expect(classifyFailure({ status, code: null, message: "" })).toEqual({
        kind: "retry",
      });
  });

  it("gives up an unknown 4xx after ten refusals, never a network or server error", () => {
    const refused = { status: 409, code: null, message: "" };
    expect(classifyFailure(refused, 9)).toEqual({ kind: "retry" });
    expect(classifyFailure(refused, 10)).toEqual({
      kind: "drop",
      reason: "Máy chủ từ chối thao tác này",
    });
    for (const status of [0, 408, 429, 500, 503])
      expect(classifyFailure({ status, code: null, message: "" }, 500)).toEqual(
        { kind: "retry" },
      );
  });

  it("drops permanent errors with a reason", () => {
    expect(
      classifyFailure({ status: 409, code: "23505", message: "" }),
    ).toEqual({
      kind: "drop",
      reason: "Đã có người bắt đầu trước",
    });
    expect(
      classifyFailure({ status: 403, code: "42501", message: "" }),
    ).toEqual({
      kind: "drop",
      reason: "Bạn không có quyền thực hiện thao tác này",
    });
    expect(
      classifyFailure({ status: 400, code: "22P02", message: "" }),
    ).toEqual({
      kind: "drop",
      reason: "Dữ liệu không hợp lệ",
    });
    expect(
      classifyFailure({ status: 400, code: "PGRST204", message: "" }),
    ).toEqual({
      kind: "drop",
      reason: "Dữ liệu không hợp lệ",
    });
    expect(classifyFailure({ zeroRows: true })).toEqual({
      kind: "drop",
      reason: "Bạn không có quyền thực hiện thao tác này",
    });
  });
});

describe("applyLogChange", () => {
  const rows = [
    row("a", "2026-11-15T01:00:00.000Z", null),
    row("b", "2026-11-14T20:00:00.000Z", "2026-11-14T21:00:00.000Z"),
  ];

  it("inserts a new row in started_at order, once", () => {
    const next = applyLogChange(rows, entry("insert", "c", diaper), NOW);
    expect(next.map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(next[0]).toMatchObject({
      type: "diaper",
      created_by: "u1",
      note: null,
    });
    expect(applyLogChange(next, entry("insert", "c", diaper), NOW)).toBe(next);
  });

  it("updates, deletes and stops rows", () => {
    expect(
      applyLogChange(rows, entry("update", "b", { note: "x" }), NOW)[1].note,
    ).toBe("x");
    expect(
      applyLogChange(rows, entry("delete", "a", null), NOW).map((r) => r.id),
    ).toEqual(["b"]);
    expect(
      applyLogChange(rows, entry("stop", "a", { ended_at: NOW }), NOW)[0]
        .ended_at,
    ).toBe(NOW);
    expect(
      applyLogChange(
        rows,
        entry("stop", "a", { ended_at: "2026-11-15T00:00:00.000Z" }),
        NOW,
      )[0].ended_at,
    ).toBe("2026-11-15T01:00:00.000Z");
  });

  it("applyToCache handles lists and infinite pages, new rows only on the first page", () => {
    const data = { pages: [[rows[0]], [rows[1]]], pageParams: [0, 1] };
    const inserted = applyToCache(
      data,
      entry("insert", "c", diaper),
      NOW,
    ) as typeof data;
    expect(inserted.pages.map((p) => p.map((r) => r.id))).toEqual([
      ["c", "a"],
      ["b"],
    ]);
    const deleted = applyToCache(
      data,
      entry("delete", "b", null),
      NOW,
    ) as typeof data;
    expect(deleted.pages[1]).toEqual([]);
    expect(
      applyToCache(undefined, entry("delete", "b", null), NOW),
    ).toBeUndefined();
  });

  it("overlayPending replays queued changes in order and filters inserts by range", () => {
    const queued = [
      entry("stop", "a", { ended_at: NOW }, 3),
      entry("insert", "c", diaper, 1),
      entry(
        "insert",
        "old",
        { ...diaper, started_at: "2026-11-01T00:00:00.000Z" },
        2,
      ),
    ];
    const result = overlayPending(
      rows,
      queued,
      (r) => r.started_at >= "2026-11-14T00:00:00.000Z",
      NOW,
    );
    expect(result.map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(result[1].ended_at).toBe(NOW);
  });
});

describe("pendingRowIds", () => {
  it("collects each waiting row once", () => {
    const ids = pendingRowIds([
      entry("insert", "a", diaper, 1),
      entry("stop", "a", { ended_at: NOW }, 2),
      entry("delete", "b", null, 3),
    ]);
    expect([...ids].sort()).toEqual(["a", "b"]);
  });
});

// Spec 2026-12-24 (lần 2) R74, R75, R84 (T19).
describe("a held delete", () => {
  const rows = [
    row("a", "2026-11-15T02:00:00.000Z", "2026-11-15T02:30:00.000Z"),
    row("b", "2026-11-15T01:00:00.000Z", "2026-11-15T01:30:00.000Z"),
  ];
  const held: OutboxEntry = { ...entry("delete", "a", null), holdUntil: 5000 };

  it("R75, R84: is held until its time; an entry without the field never is", () => {
    expect(isHeld(held, 4999)).toBe(true);
    expect(isHeld(held, 5000)).toBe(false);
    expect(isHeld(held, 9000)).toBe(false);
    expect(isHeld(entry("delete", "a", null), 0)).toBe(false);
  });

  it("R74: hides its row at once, and again over every fresh load while it waits", () => {
    expect(applyToCache(rows, held, NOW)).toEqual([rows[1]]);
    expect(
      applyToCache(
        { pages: [[rows[0]], [rows[1]]], pageParams: [0, 1] },
        held,
        NOW,
      ),
    ).toEqual({ pages: [[], [rows[1]]], pageParams: [0, 1] });
    // A reload (a realtime event, another entry just sent) brings the row
    // back from the server; the overlay takes it out again.
    expect(overlayPending(rows, [held], () => true, NOW)).toEqual([rows[1]]);
    // Once the entry has left the outbox, sent or taken back, nothing hides it.
    expect(overlayPending(rows, [], () => true, NOW)).toEqual(rows);
  });
});

// Spec 2026-12-24 (lần 2) R76 (T19): "Hoàn tác" puts the very row back where
// it was, without asking the server.
describe("logPlaces and putLogBack", () => {
  const a = row("a", "2026-11-15T02:00:00.000Z", "2026-11-15T02:30:00.000Z");
  const b = row("b", "2026-11-15T01:00:00.000Z", "2026-11-15T01:30:00.000Z");
  const c = row("c", "2026-11-15T03:00:00.000Z", "2026-11-15T03:30:00.000Z");
  const old = row("o", "2026-11-01T01:00:00.000Z", "2026-11-01T01:30:00.000Z");
  const recent = ["logs", "b1"] as const;
  const history = ["logs", "b1", "history"] as const;
  const paged = (...pages: LogRow[][]) => ({
    pages,
    pageParams: pages.map((_, i) => i),
  });

  it("finds the row in every list and page that holds it, as the very object", () => {
    const places = logPlaces(
      [
        [recent, [a, b]],
        [history, paged([a, b], [old])],
        [["logs", "b1", "stats", "x"], [b]],
        [["logs", "b1", "range", "x", "open"], undefined],
      ],
      "a",
    );
    expect(places).toEqual([
      { key: recent, page: null, row: a },
      { key: history, page: 0, row: a },
    ]);
    expect(places[0].row).toBe(a);
    expect(logPlaces([[history, paged([b], [old])]], "o")).toEqual([
      { key: history, page: 1, row: old },
    ]);
    expect(logPlaces([[recent, [b]]], "a")).toEqual([]);
    expect(logPlaces([], "a")).toEqual([]);
  });

  it("puts it back into a plain list, in started_at order, as the same object", () => {
    const back = putLogBack([c, b], { page: null, row: a }) as LogRow[];
    expect(back.map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(back[1]).toBe(a);
    expect(putLogBack([], { page: null, row: a })).toEqual([a]);
  });

  it("puts it back into the page it was on, and into no other", () => {
    const data = paged([b], [old]);
    expect(putLogBack(data, { page: 0, row: a })).toEqual(paged([a, b], [old]));
    expect(putLogBack(data, { page: 1, row: a })).toEqual(paged([b], [a, old]));
  });

  it("leaves alone what already holds the row, or no longer has that place", () => {
    const list = [a, b];
    expect(putLogBack(list, { page: null, row: a })).toBe(list);
    const data = paged([a], [old]);
    expect(putLogBack(data, { page: 0, row: a })).toEqual(data);
    // One page now, where there were two.
    const short = paged([b]);
    expect(putLogBack(short, { page: 1, row: old })).toBe(short);
    // The place was a page, the data is a list, and the other way round.
    expect(putLogBack(list, { page: 0, row: c })).toBe(list);
    expect(putLogBack(short, { page: null, row: c })).toBe(short);
    expect(putLogBack(undefined, { page: null, row: a })).toBeUndefined();
  });
});
