import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import type { LogRow } from "@/lib/supabase/rows";
import { LogEditSheet } from "./LogEditSheet";
import { MinutesField } from "./MinutesField";

// The writes of the sheet, in place of the outbox: what "Lưu" would queue.
const writes = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  hold: vi.fn(),
}));
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/logs", () => ({
  useSaveLog: () => ({ mutate: writes.save, isPending: false }),
  useDeleteLog: () => ({ mutate: writes.remove, isPending: false }),
  useHoldDelete: () => ({ mutate: writes.hold, isPending: false }),
}));
vi.mock("@/components/ui/Sheet", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/Sheet")>();
  return {
    ...actual,
    Sheet: (props: ComponentProps<typeof Sheet>) => {
      seen.sheet = props;
      return actual.Sheet(props);
    },
  };
});

// 15:00:20 in Vietnam: a new log opens with both fields at 15:00.
const NOW = new Date("2026-12-24T15:00:20+07:00");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  seen.sheet = null;
  writes.save.mockReset();
  writes.remove.mockReset();
  writes.hold.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const render = (props: Partial<ComponentProps<typeof LogEditSheet>> = {}) => {
  keptState.rewind();
  return renderToStaticMarkup(
    <LogEditSheet
      babyId="b1"
      userId="u1"
      log={null}
      canModify
      who="Mẹ"
      recentLogs={[]}
      onClose={() => {}}
      {...props}
    />,
  );
};

function pickType(type: string) {
  const [select] = hostElements(seen.sheet?.children, "select");
  (select.props.onChange as (e: unknown) => void)({ target: { value: type } });
}

function pressSave() {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
}

const lengthField = () =>
  findElements(seen.sheet?.children, (el) => el.type === MinutesField)[0]
    .props as unknown as ComponentProps<typeof MinutesField>;

// The two datetime-local fields, as "HH:mm".
const fields = (html: string) =>
  [...html.matchAll(/type="datetime-local"[^>]*value="[^"]*T([^"]*)"/g)].map(
    (m) => m[1],
  );
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;

const feed = (start: string, end: string | null) =>
  ({
    id: "f1",
    baby_id: "b1",
    type: "breast",
    started_at: new Date(`2026-12-24T${start}+07:00`).toISOString(),
    ended_at: end && new Date(`2026-12-24T${end}+07:00`).toISOString(),
    details: { side: "left" },
    note: null,
    created_by: "u1",
    created_at: "2026-12-24T07:00:00.000Z",
    updated_at: "2026-12-24T07:00:00.000Z",
  }) as LogRow;

// Spec 2026-12-24 (lần 2) R69, R70 (T17).
describe("LogEditSheet: Ghi bù, a new timed log", () => {
  it("R69: reads Chưa chọn, and Lưu asks for the length instead of saving", () => {
    const opened = render();
    expect(opened).toContain(">Chưa chọn</span>");
    expect(opened).not.toContain("dưới 1 phút");
    expect(fields(opened)).toEqual(["15:00", "15:00"]);
    expect(alertOf(opened)).toBeNull();
    pressSave();
    expect(writes.save).not.toHaveBeenCalled();
    expect(alertOf(render())).toBe("Chọn bé bú bao lâu trước khi lưu");
    pickType("sleep");
    expect(alertOf(render())).toBe("Chọn bé ngủ bao lâu trước khi lưu");
    pressSave();
    expect(writes.save).not.toHaveBeenCalled();
  });

  it("R69, R70: a chosen length takes the line away, counts back from this minute, and Lưu saves", () => {
    render();
    pressSave();
    render();
    lengthField().onMinutes(15);
    const chosen = render();
    expect(alertOf(chosen)).toBeNull();
    expect(chosen).toContain(">15 phút</span>");
    expect(chosen).not.toContain("Chưa chọn");
    expect(fields(chosen)).toEqual(["14:45", "15:00"]);
    pressSave();
    expect(writes.save).toHaveBeenCalledOnce();
    expect(writes.save.mock.calls[0][0]).toEqual({
      id: null,
      type: "breast",
      patch: {
        started_at: "2026-12-24T07:45:00.000Z",
        ended_at: "2026-12-24T08:00:00.000Z",
        details: { side: "left" },
        note: null,
      },
    });
  });

  it("R70: + steps up from Chưa chọn, counted back as well", () => {
    render();
    expect(lengthField().onStep(-1)).toBe(false);
    expect(lengthField().onStep(1)).toBe(true);
    const one = render();
    expect(one).toContain(">1 phút</span>");
    expect(fields(one)).toEqual(["14:59", "15:00"]);
    expect(lengthField().onStep(1)).toBe(true);
    expect(fields(render())).toEqual(["14:58", "15:00"]);
  });

  it("R69: a log without a timer is not asked", () => {
    render();
    pickType("bath");
    const bath = render();
    expect(bath).not.toContain("Chưa chọn");
    pressSave();
    expect(writes.save).toHaveBeenCalledOnce();
    expect(writes.save.mock.calls[0][0]).toMatchObject({
      id: null,
      type: "bath",
      patch: {
        started_at: "2026-12-24T08:00:00.000Z",
        ended_at: "2026-12-24T08:00:00.000Z",
      },
    });
  });
});

// R69, R70: "Phiếu Bản ghi không đổi".
describe("LogEditSheet: the sheet of a saved log is as before", () => {
  it("a log of 0 minutes reads dưới 1 phút and saves as it is", () => {
    const log = feed("14:50:00", "14:50:00");
    const html = render({ log });
    expect(html).toContain(">dưới 1 phút</span>");
    expect(html).not.toContain("Chưa chọn");
    pressSave();
    expect(writes.save).toHaveBeenCalledOnce();
    expect(writes.save.mock.calls[0][0]).toMatchObject({
      id: "f1",
      patch: { started_at: log.started_at, ended_at: log.ended_at },
    });
    expect(alertOf(render({ log }))).toBeNull();
  });

  it("a chosen length runs from the start, also past this minute", () => {
    const log = feed("14:50:00", "14:50:00");
    render({ log });
    lengthField().onMinutes(15);
    const html = render({ log });
    expect(fields(html)).toEqual(["14:50", "15:05"]);
    pressSave();
    expect(writes.save).not.toHaveBeenCalled();
    expect(alertOf(render({ log }))).toBe(
      "Giờ kết thúc không được ở tương lai",
    );
  });
});

// Spec 2026-12-24 (lần 2) R72 (T19): the toast after "Lưu".
describe("LogEditSheet: the toast after Lưu", () => {
  // The write goes through: what the outbox answers with is the row's id.
  const saves = () =>
    writes.save.mockImplementation(
      (
        input: { id: string | null },
        options: { onSuccess: (id: string) => void },
      ) => options.onSuccess(input.id ?? "new-id"),
    );

  it("a new log: Đã ghi … lúc its end, with an undo that deletes that row; then the sheet closes", () => {
    saves();
    const order: string[] = [];
    const onSaved = vi.fn(() => order.push("toast"));
    const onClose = vi.fn(() => order.push("close"));
    const show = () => render({ onSaved, onClose });
    show();
    lengthField().onMinutes(15);
    show();
    pressSave();
    expect(onSaved.mock.calls).toEqual([
      [
        {
          message: "Đã ghi Bú trái · 15 phút lúc 15:00",
          undo: { kind: "delete", id: "new-id" },
        },
      ],
    ]);
    expect(order).toEqual(["toast", "close"]);
  });

  it("a new log without a timer: Đã ghi … lúc its own time", () => {
    saves();
    const onSaved = vi.fn();
    const show = () => render({ onSaved });
    show();
    pickType("bath");
    show();
    pressSave();
    expect(onSaved.mock.calls).toEqual([
      [
        {
          message: "Đã ghi Tắm lúc 15:00",
          undo: { kind: "delete", id: "new-id" },
        },
      ],
    ]);
  });

  it("a saved log: Đã sửa …, with an undo that holds what the log was", () => {
    saves();
    const onSaved = vi.fn();
    const onClose = vi.fn();
    const log = feed("14:30:10", "14:40:10");
    const show = () => render({ log, onSaved, onClose });
    show();
    lengthField().onMinutes(15);
    show();
    pressSave();
    expect(writes.save.mock.calls[0][0]).toMatchObject({
      id: "f1",
      patch: { ended_at: "2026-12-24T07:45:10.000Z" },
    });
    expect(onSaved.mock.calls).toEqual([
      [
        {
          message: "Đã sửa Bú trái · 15 phút",
          undo: {
            kind: "restore",
            log: {
              id: "f1",
              type: "breast",
              started_at: log.started_at,
              ended_at: log.ended_at,
              details: { side: "left" },
              note: null,
            },
          },
        },
      ],
    ]);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("a refused write: no toast, the sheet stays open with the reason", () => {
    writes.save.mockImplementation(
      (_input: unknown, options: { onError: (error: unknown) => void }) =>
        options.onError(new Error("đầy bộ nhớ")),
    );
    const onSaved = vi.fn();
    const onClose = vi.fn();
    const log = feed("14:30:00", "14:40:00");
    const show = () => render({ log, onSaved, onClose });
    show();
    pressSave();
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(alertOf(show())).not.toBeNull();
  });

  it("works without a listener: the sheet still closes", () => {
    saves();
    const onClose = vi.fn();
    const log = feed("14:30:00", "14:40:00");
    render({ log, onClose });
    pressSave();
    expect(onClose).toHaveBeenCalledOnce();
  });
});

// Spec 2026-12-24 (lần 2) R73 (T19): "Xóa bản ghi" asks in the app.
describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
  const confirm = vi.fn(() => true);
  const log = feed("14:30:00", "14:40:00");
  const pressDelete = () =>
    (
      findElements(
        seen.sheet?.footer,
        (el) => el.props.children === "Xóa bản ghi",
      )[0].props.onClick as () => void
    )();

  beforeEach(() => {
    confirm.mockClear();
    vi.stubGlobal("window", { confirm });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens Xóa bản ghi này? over the sheet and deletes nothing yet", () => {
    const onClose = vi.fn();
    const show = () => render({ log, onClose });
    expect(show()).not.toContain('role="alertdialog"');
    expect(seen.sheet?.ask ?? null).toBeNull();
    pressDelete();
    const html = show();
    expect(confirm).not.toHaveBeenCalled();
    expect(seen.sheet?.ask).toMatchObject({
      title: "Xóa bản ghi này?",
      confirm: "Xóa",
      keep: "Giữ lại",
    });
    expect(html).toMatch(/<h3[^>]*>Xóa bản ghi này\?<\/h3>/);
    expect(writes.remove).not.toHaveBeenCalled();
    expect(writes.hold).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("Giữ lại closes the panel: nothing is deleted and the sheet stays", () => {
    const onClose = vi.fn();
    const show = () => render({ log, onClose });
    show();
    pressDelete();
    show();
    seen.sheet?.ask?.onKeep();
    expect(show()).not.toContain('role="alertdialog"');
    expect(seen.sheet?.ask ?? null).toBeNull();
    expect(writes.remove).not.toHaveBeenCalled();
    expect(writes.hold).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  // What the outbox answers a held delete with.
  const HELD = {
    entryId: "e1",
    babyId: "b1",
    holdUntil: NOW.getTime() + 5000,
    places: [],
  };
  const holds = () =>
    writes.hold.mockImplementation(
      (_id: string, options: { onSuccess: (held: typeof HELD) => void }) =>
        options.onSuccess(HELD),
    );
  const confirmDelete = (props: Parameters<typeof render>[0]) => {
    const show = () => render(props);
    show();
    pressDelete();
    show();
    seen.sheet?.ask?.onConfirm();
    return show;
  };

  // R74 (T19).
  it("Xóa on a finished log: a delete that waits, then the toast with what to take back, then the sheet closes", () => {
    holds();
    const order: string[] = [];
    const onDeleted = vi.fn(() => order.push("toast"));
    const onClose = vi.fn(() => order.push("close"));
    const show = confirmDelete({ log, onDeleted, onClose });
    expect(writes.hold.mock.calls.map(([id]) => id)).toEqual(["f1"]);
    expect(writes.remove).not.toHaveBeenCalled();
    expect(onDeleted.mock.calls).toEqual([["Đã xóa Bú trái · 10 phút", HELD]]);
    expect(order).toEqual(["toast", "close"]);
    expect(confirm).not.toHaveBeenCalled();
    expect(show()).not.toContain('role="alertdialog"');
  });

  it("Xóa on a log without a length waits as well", () => {
    holds();
    const onDeleted = vi.fn();
    const bath = {
      ...log,
      type: "bath",
      details: {},
      ended_at: log.started_at,
    };
    confirmDelete({ log: bath as LogRow, onDeleted });
    expect(writes.hold).toHaveBeenCalledOnce();
    expect(onDeleted.mock.calls).toEqual([["Đã xóa Tắm", HELD]]);
  });

  // R77 (T19).
  it("Xóa on a running timer: deleted at once, a toast with nothing to take back", () => {
    writes.remove.mockImplementation(
      (_id: string, options: { onSuccess: () => void }) => options.onSuccess(),
    );
    const onDeleted = vi.fn();
    const onClose = vi.fn();
    confirmDelete({ log: feed("14:30:00", null), onDeleted, onClose });
    expect(writes.remove.mock.calls.map(([id]) => id)).toEqual(["f1"]);
    expect(writes.hold).not.toHaveBeenCalled();
    expect(onDeleted.mock.calls).toEqual([
      ["Đã xóa Bú trái · 30 phút (đang chạy)", null],
    ]);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("a delete the device refuses: no toast, the sheet stays open with the reason", () => {
    writes.hold.mockImplementation(
      (_id: string, options: { onError: (error: unknown) => void }) =>
        options.onError(new Error("đầy bộ nhớ")),
    );
    const onDeleted = vi.fn();
    const onClose = vi.fn();
    const show = confirmDelete({ log, onDeleted, onClose });
    expect(onDeleted).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    const html = show();
    expect(alertOf(html)).not.toBeNull();
    expect(html).not.toContain('role="alertdialog"');
  });

  it("works without a listener: the sheet still closes", () => {
    holds();
    const onClose = vi.fn();
    confirmDelete({ log, onClose });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("a new log has nothing to delete", () => {
    render();
    expect(
      findElements(
        seen.sheet?.footer,
        (el) => el.props.children === "Xóa bản ghi",
      ),
    ).toHaveLength(0);
    expect(seen.sheet?.ask ?? null).toBeNull();
  });
});
