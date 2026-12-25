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
const writes = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn() }));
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
