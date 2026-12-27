import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FieldList } from "@/components/quick/FieldList";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { artMark, hostElements } from "@/components/ui/testTree";
import type { LogRow } from "@/lib/supabase/rows";
import { LogEditSheet } from "./LogEditSheet";

// What the edit sheet hands its Sheet and its fields; both are still drawn.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
  fields: null as ComponentProps<typeof FieldList> | null,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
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
vi.mock("@/components/quick/FieldList", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/quick/FieldList")>();
  return {
    FieldList: (props: ComponentProps<typeof FieldList>) => {
      seen.fields = props;
      return actual.FieldList(props);
    },
  };
});

beforeEach(() => {
  keptState.reset();
  seen.sheet = null;
  seen.fields = null;
});

const diaper = {
  id: "d1",
  baby_id: "b1",
  type: "diaper",
  started_at: "2026-11-14T04:00:00.000Z",
  ended_at: "2026-11-14T04:00:00.000Z",
  details: { wet: true, dirty: false },
  note: "bé quấy",
  created_by: "u2",
  created_at: "2026-11-14T04:00:00.000Z",
  updated_at: "2026-11-14T04:00:00.000Z",
} as LogRow;

const render = (props: Partial<ComponentProps<typeof LogEditSheet>>) => {
  keptState.rewind();
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <LogEditSheet
        babyId="b1"
        userId="u1"
        log={null}
        canModify
        who="Mẹ"
        recentLogs={[]}
        onClose={() => {}}
        {...props}
      />
    </QueryClientProvider>,
  );
};

// Picks a type in "Loại", as a person would.
function pickType(type: string) {
  const [select] = hostElements(seen.sheet?.children, "select");
  (select as ReactElement<{ onChange: (e: unknown) => void }>).props.onChange({
    target: { value: type },
  });
}

function changeField(change: Record<string, string | boolean>) {
  if (!seen.fields) throw new Error("no fields");
  seen.fields.onChange({ ...seen.fields.values, ...change });
}

const paracetamol = {
  ...diaper,
  id: "m1",
  type: "medicine",
  details: { name: "Paracetamol", amount: 2.5, unit: "ml", antipyretic: false },
  note: null,
} as LogRow;

describe("LogEditSheet", () => {
  it("new log: type picker, fields, start and end, Lưu, no delete", () => {
    const html = render({});
    expect(html).toContain("<dialog");
    expect(html).toContain(">Thêm bản ghi</h2>");
    expect(html).toContain("bg-cat-feed/15 text-cat-feed");
    expect(html).toContain(">Loại</span>");
    expect(html).toContain('<option value="temperature">Nhiệt độ</option>');
    expect(html).toMatch(/aria-pressed="true"[^>]*>Trái<\/button>/);
    expect(html).toContain(">Bắt đầu</span>");
    expect(html).toContain(">Kết thúc</span>");
    // Spec 2026-12-27 R10, R12: two times of day, and one day for both.
    expect(html.match(/type="time"/g)).toHaveLength(2);
    expect(html.match(/type="date"/g)).toHaveLength(1);
    expect(html).not.toContain("datetime-local");
    expect(html).toContain(">Ghi chú</span>");
    const formId = /<form id="([^"]+)"/.exec(html)?.[1];
    expect(html).toContain(`form="${formId}"`);
    expect(html).toMatch(/type="submit"[^>]*min-h-14![^>]*>Lưu<\/button>/);
    expect(html).not.toContain("Xóa bản ghi");
    expect(html).not.toContain("Hủy");
  });

  // Spec 2026-12-16 R24, R25, R31, R33 (T13), in the order of spec 2026-12-27
  // R11: the two times, the length, the day, then the fields of the type.
  it("a timed log: the times first, then the length as Gần đây counts it, then the day", () => {
    const timed = (type: string, ended: string | null) =>
      render({
        log: {
          ...diaper,
          type,
          details: type === "breast" ? { side: "left" } : {},
          started_at: "2026-11-14T04:02:37.100Z",
          ended_at: ended,
        } as LogRow,
      });
    const questions = {
      breast: "Bú bao lâu?",
      sleep: "Ngủ bao lâu?",
      pump: "Hút bao lâu?",
      tummy: "Nằm sấp bao lâu?",
    };
    for (const [type, question] of Object.entries(questions)) {
      const html = timed(type, "2026-11-14T04:17:05.500Z");
      const at = [
        ">Bắt đầu</span>",
        'value="11:02"',
        ">Kết thúc</span>",
        'value="11:17"',
        `>${question}</span>`,
        ">14 phút</span>",
        ">Ngày: Thứ Bảy, 14/11</span>",
        'value="2026-11-14"',
        ...(type === "breast" ? [">Bên</span>"] : []),
        ">Ghi chú</span>",
      ].map((text) => html.indexOf(text));
      expect(at.every((index) => index >= 0)).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      expect(html).not.toContain("Để trống nếu vẫn đang chạy.");
    }
    const running = timed("sleep", null);
    expect(running).toContain(">Vẫn đang chạy</span>");
    expect(running).toContain("Để trống nếu vẫn đang chạy.");
  });

  // Spec 2026-12-27 R10, R17.
  it("a time is a 26 px field of its own; an end past midnight says so", () => {
    const night = {
      ...diaper,
      type: "sleep",
      details: {},
      started_at: "2026-11-14T15:40:00.000Z",
      ended_at: "2026-11-14T23:15:00.000Z",
    } as LogRow;
    const html = render({ log: night });
    expect(html).toMatch(
      /<input type="time" class="glass [^"]*min-h-\[60px\][^"]*text-\[26px\][^"]*font-bold[^"]*" value="22:40"\/>/,
    );
    expect(html).toContain(
      '>Kết thúc<span class="text-cat-sleep"> · hôm sau</span></span>',
    );
    expect(html).toContain('value="06:15"');
    // The day of the start.
    expect(html).toContain(">Ngày: Thứ Bảy, 14/11</span>");
    const same = render({ log: { ...night, ended_at: night.started_at } });
    expect(same).not.toContain("hôm sau");
  });

  it("no length for a log without a timer, or when only looking", () => {
    expect(render({ log: diaper })).not.toContain("bao lâu?");
    const breast = {
      ...diaper,
      type: "breast",
      details: { side: "left" },
    } as LogRow;
    expect(render({ log: breast })).toContain("Bú bao lâu?");
    expect(render({ log: breast, canModify: false })).not.toContain("bao lâu?");
    // Ghi bù opens at this minute, with no length yet (spec 2026-12-24 lần
    // 2, R69).
    expect(render({})).toContain(">Chưa chọn</span>");
  });

  it("own log: description, switches for the diaper, Lưu and Xóa bản ghi", () => {
    const html = render({ log: diaper });
    expect(html).toContain(">Bản ghi</h2>");
    expect(html).toContain("bg-cat-diaper/15 text-cat-diaper");
    expect(html).toContain(artMark("diaper"));
    expect(html).toContain("11:00 · Tã ướt · Mẹ");
    expect(html.match(/role="switch"/g)).toHaveLength(2);
    expect(html.match(/type="time"/g)).toHaveLength(1);
    const order = [
      ">Lúc</span>",
      'value="11:00"',
      ">Ngày: Thứ Bảy, 14/11</span>",
      'role="switch"',
      ">Ghi chú</span>",
    ].map((text) => html.indexOf(text));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).not.toContain(">Loại</span>");
    expect(html).toContain(">Xóa bản ghi</button>");
    expect(html).toContain("text-danger!");
  });

  it("someone else's log without rights: read only, no footer", () => {
    const html = render({ log: diaper, canModify: false });
    expect(html).toContain("<dialog");
    expect(html).toContain(
      "Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được.",
    );
    expect(html).toContain("Ghi chú: bé quấy");
    expect(html).not.toContain('type="submit"');
    expect(html).not.toContain("<input");
    expect(html).not.toContain("Xóa bản ghi");
  });

  it("spec 2026-11-26 §3.5: a symptom log edits its chips and its own note, no second Ghi chú", () => {
    const symptom = {
      ...diaper,
      id: "s1",
      type: "symptom",
      details: { codes: ["runny_nose", "cough"], note: "Ho về đêm" },
      note: null,
    } as LogRow;
    const html = render({ log: symptom, ageDays: 76 });
    expect(html).toContain("bg-cat-med/15 text-cat-med");
    expect(html).toContain(artMark("symptom"));
    expect(html).toContain("11:00 · Triệu chứng: Sổ mũi, Ho · Ho về đêm · Mẹ");
    expect(html).toMatch(/aria-pressed="true"[^>]*>✓ Sổ mũi<\/button>/);
    expect(html).toMatch(/aria-pressed="true"[^>]*>✓ Ho<\/button>/);
    expect(html).toContain(">Xem tất cả 22 triệu chứng</button>");
    expect(html).toContain(">Ghi chú (không bắt buộc)</span>");
    expect(html).toContain(">Ho về đêm</textarea>");
    expect(html).not.toContain(">Ghi chú</span>");
    expect(html.match(/<textarea/g)).toHaveLength(1);
    expect(html).not.toContain("Bấm những gì bé đang có.");
    expect(html).toContain(">Lúc</span>");
  });

  it("new log: the type picker also offers the four new types", () => {
    const html = render({});
    expect(html).toContain('<option value="solids">Ăn dặm</option>');
    expect(html).toContain('<option value="water">Uống nước</option>');
    expect(html).toContain('<option value="bath">Tắm</option>');
    expect(html).toContain('<option value="note">Ghi chú</option>');
    expect(html.match(/<option /g)).toHaveLength(10);
    // Spec 2026-11-27 §4.1: Ghi bù no longer offers Triệu chứng.
    expect(html).not.toContain('<option value="symptom">');
  });

  it("a note log: Nội dung only, the sheet's own Ghi chú field is hidden", () => {
    const html = render({
      log: {
        ...diaper,
        id: "n1",
        type: "note",
        details: { text: "Bé cười nhiều" },
        note: null,
      } as LogRow,
    });
    expect(html).toContain("11:00 · Ghi chú · Bé cười nhiều · Mẹ");
    expect(html).toContain(artMark("note"));
    expect(html).toContain(">Nội dung</span>");
    expect(html).toContain(">Bé cười nhiều</textarea>");
    expect(html.match(/<textarea/g)).toHaveLength(1);
    expect(html).not.toContain(">Ghi chú</span>");
    expect(html).toContain(">Lúc</span>");
  });

  it("a solids log: quick-entry fields plus the usual Ghi chú", () => {
    const html = render({
      log: {
        ...diaper,
        id: "s1",
        type: "solids",
        details: { food: "Cháo bí đỏ", amount: "lots", isNew: true },
      } as LogRow,
    });
    expect(html).toContain(
      "11:00 · Ăn dặm · Cháo bí đỏ · nhiều · món mới · Mẹ",
    );
    expect(html).toMatch(/<input[^>]*maxLength="80"[^>]*value="Cháo bí đỏ"/);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Nhiều<\/button>/);
    expect(html).toContain(">Ghi chú</span>");
  });
});

// Spec 2026-12-24 (lần 2) R2, R3, R4, R80 (T2).
describe("LogEditSheet: the fever switch follows the name", () => {
  const LINE = "Tự bật theo tên thuốc.";

  it("a new log: typing a fever medicine turns it on; a hand on it wins", () => {
    render({});
    pickType("medicine");
    expect(render({})).toContain('aria-checked="false"');
    changeField({ name: "Hapacol" });
    const on = render({});
    expect(on).toContain('value="Hapacol"');
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain(LINE);
    changeField({ antipyretic: false });
    const off = render({});
    expect(off).toContain('aria-checked="false"');
    expect(off).not.toContain(LINE);
    changeField({ name: "Hapacol 150" });
    expect(render({})).toContain('aria-checked="false"');
  });

  it("another type starts without the line, also when Thuốc comes back", () => {
    render({});
    pickType("medicine");
    render({});
    changeField({ name: "Hapacol" });
    expect(render({})).toContain(LINE);
    pickType("bottle");
    expect(render({})).not.toContain(LINE);
    changeField({ ml: "60" });
    expect(render({})).toContain('value="60"');
    pickType("medicine");
    const html = render({});
    expect(html).toContain('aria-checked="false"');
    expect(html).not.toContain(LINE);
  });

  it("a saved log keeps its switch until its name is known anew", () => {
    const show = () => render({ log: paracetamol });
    const opened = show();
    expect(opened).toContain('aria-checked="false"');
    expect(opened).not.toContain(LINE);
    changeField({ amount: "3" });
    expect(show()).toContain('aria-checked="false"');
    changeField({ name: "Para" });
    expect(show()).toContain('aria-checked="false"');
    changeField({ name: "Paracetamol" });
    const again = show();
    expect(again).toContain('aria-checked="true"');
    expect(again).toContain(LINE);
  });
});

// Spec 2026-12-24 (lần 2) R5, R6 (T3).
describe("LogEditSheet: the dose warnings sit above Lưu", () => {
  const EARLY = "Chưa đủ 4 giờ từ liều hạ sốt trước";
  const recent = {
    ...paracetamol,
    id: "m0",
    started_at: new Date(Date.now() - 3_600_000).toISOString(),
    details: { name: "Hapacol", amount: 1, unit: "gói", antipyretic: true },
  } as LogRow;

  it("a new log: in the footer, before the error and Lưu", () => {
    const show = () => render({ recentLogs: [recent] });
    show();
    pickType("medicine");
    expect(show()).not.toContain('role="status"');
    changeField({ name: "Paracetamol" });
    show();
    // No amount yet: the error line shows too.
    const [form] = hostElements(seen.sheet?.children, "form");
    (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
    const html = show();
    const end = html.indexOf("</form>");
    expect(html.slice(0, end)).not.toContain('role="status"');
    const footer = html.slice(end);
    const at = [EARLY, 'role="alert"', ">Lưu</button>"].map((text) =>
      footer.indexOf(text),
    );
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(footer).not.toContain('disabled=""');
    changeField({ antipyretic: false });
    expect(show()).not.toContain('role="status"');
  });

  it("no warning when a saved log is edited", () => {
    const now = new Date().toISOString();
    const saved = {
      ...paracetamol,
      details: { ...(paracetamol.details as object), antipyretic: true },
      started_at: now,
      ended_at: now,
    } as LogRow;
    const html = render({ log: saved, recentLogs: [saved, recent] });
    expect(html).toContain('aria-checked="true"');
    expect(html).not.toContain('role="status"');
  });
});
