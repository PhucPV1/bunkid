import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MedicineFields } from "@/components/quick/MedicineFields";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { artMark, hostElements } from "@/components/ui/testTree";
import type { LogRow } from "@/lib/supabase/rows";
import { QuickEntrySheet } from "./QuickEntrySheet";

// What the sheet hands its Sheet and its medicine fields; both are still drawn.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
  medicine: null as ComponentProps<typeof MedicineFields> | null,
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
vi.mock("@/components/quick/MedicineFields", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/quick/MedicineFields")>();
  return {
    MedicineFields: (props: ComponentProps<typeof MedicineFields>) => {
      seen.medicine = props;
      return actual.MedicineFields(props);
    },
  };
});

beforeEach(() => {
  keptState.reset();
  seen.sheet = null;
  seen.medicine = null;
});

const bottle = {
  id: "b1",
  baby_id: "b",
  type: "bottle",
  started_at: "2026-11-14T04:00:00.000Z",
  ended_at: "2026-11-14T04:00:00.000Z",
  details: { ml: 120, milk: "formula" },
  note: null,
  created_by: "u1",
  created_at: "2026-11-14T04:00:00.000Z",
  updated_at: "2026-11-14T04:00:00.000Z",
} as LogRow;

const render = (
  props: Partial<ComponentProps<typeof QuickEntrySheet>> & {
    type: ComponentProps<typeof QuickEntrySheet>["type"];
  },
) => {
  keptState.rewind();
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <QuickEntrySheet babyId="b" userId="u1" onClose={() => {}} {...props} />
    </QueryClientProvider>,
  );
};

describe("QuickEntrySheet", () => {
  it("is a glass sheet with the category chip, time chips and a 56 px Lưu that submits the form", () => {
    const html = render({ type: "bottle", recentLogs: [bottle] });
    expect(html).toContain("<dialog");
    expect(html).toContain(">Bú bình</h2>");
    expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
    expect(html).toContain(artMark("bottle"));
    expect(html).toContain(">120 ml</button>");
    expect(html).toContain(">Lúc nào?</span>");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Bây giờ<\/button>/);
    expect(html).not.toContain('type="datetime-local"');
    const formId = /<form id="([^"]+)"/.exec(html)?.[1];
    expect(formId).toBeTruthy();
    expect(html).toContain(`form="${formId}"`);
    expect(html).toMatch(/type="submit"[^>]*min-h-14![^>]*>Lưu<\/button>/);
    expect(html).not.toContain("Hủy");
    expect(html).not.toContain("rounded-xl border");
  });

  it("bottle starts from the latest amount, or empty when there is none", () => {
    expect(render({ type: "bottle", recentLogs: [bottle] })).toContain(
      'value="120"',
    );
    const empty = render({ type: "bottle" });
    expect(empty).toContain('placeholder="0"');
    expect(empty).not.toContain('value="120"');
    expect(
      render({ type: "bottle", recentLogs: [bottle], initial: { ml: "60" } }),
    ).toContain('value="60"');
  });

  it("opens each type with its own fields", () => {
    expect(render({ type: "diaper" })).toMatch(
      /aria-pressed="true"[^>]*>Ướt<\/button>/,
    );
    expect(render({ type: "temperature" })).toContain('placeholder="––,–"');
    const medicine = render({ type: "medicine" });
    expect(medicine).toContain(">Cho uống thuốc</h2>");
    expect(medicine).toContain(">Thuốc hạ sốt</span>");
  });

  it("solids: bowl chip, its fields with a recent-food chip, then the time chips", () => {
    const chao = {
      ...bottle,
      id: "s1",
      type: "solids",
      details: { food: "Cháo bí đỏ", amount: "some", isNew: false },
    } as LogRow;
    const html = render({ type: "solids", recentLogs: [chao] });
    expect(html).toContain(">Ăn dặm</h2>");
    expect(html).toContain("bg-cat-solids/15 text-cat-solids");
    expect(html).toContain(artMark("solids"));
    expect(html).toContain(">Cháo bí đỏ</button>");
    expect(html.indexOf(">Phản ứng (nếu có)</span>")).toBeLessThan(
      html.indexOf(">Lúc nào?</span>"),
    );
  });

  // Spec 2026-12-30 R26.
  it("A1 C8: the Ăn dặm sheet wears its own orange, no longer the bottle's colour", () => {
    const html = render({ type: "solids" });
    expect(html).toContain("bg-cat-solids/15 text-cat-solids");
    expect(html).not.toContain("bg-cat-bottle/15 text-cat-bottle");
  });

  it("spec 2026-11-27 §4.1: no symptom fields here; Lưu is never off up front", () => {
    const html = render({ type: "symptom", ageDays: 76 });
    expect(html).not.toContain(">Hay gặp</span>");
    expect(render({ type: "note" })).not.toMatch(
      /<button[^>]*type="submit"[^>]*disabled=""/,
    );
  });

  it("water, bath and note: own title and icon; bath has no field at all", () => {
    const water = render({ type: "water" });
    expect(water).toContain(">Uống nước</h2>");
    expect(water).toContain("bg-cat-pump/15 text-cat-pump");
    expect(water).toContain(artMark("water"));
    expect(water).toContain('aria-label="Thêm 10 ml"');
    const bath = render({ type: "bath" });
    expect(bath).toContain(">Tắm</h2>");
    expect(bath).toContain("bg-cat-bath/15 text-cat-bath");
    expect(bath).toContain(artMark("bath"));
    expect(bath).not.toContain("<input");
    expect(bath).not.toContain("<textarea");
    expect(bath).toContain(">Lúc nào?</span>");
    const note = render({ type: "note" });
    expect(note).toContain(">Ghi chú</h2>");
    expect(note).toContain("bg-cat-tummy/15 text-cat-tummy");
    expect(note).toContain(artMark("note"));
    expect(note).toMatch(/<textarea[^>]*maxLength="500"/);
  });

  it("keeps the Vitamin D prefill", () => {
    const html = render({
      type: "medicine",
      initial: {
        name: "Vitamin D",
        amount: "1",
        unit: "giọt",
        antipyretic: false,
      },
    });
    expect(html).toContain('value="Vitamin D"');
    expect(html).toMatch(/aria-pressed="true"[^>]*>giọt<\/button>/);
    expect(html).toContain('aria-checked="false"');
  });

  it("shows the quick chips and leaves the presets out of Gần đây", () => {
    const dha = {
      ...bottle,
      id: "m1",
      type: "medicine",
      details: { name: "DHA", amount: 5, unit: "giọt", antipyretic: false },
    } as LogRow;
    const para = {
      ...bottle,
      id: "m2",
      type: "medicine",
      started_at: "2026-11-14T03:00:00.000Z",
      details: {
        name: "Paracetamol",
        amount: 2.5,
        unit: "ml",
        antipyretic: true,
      },
    } as LogRow;
    const html = render({ type: "medicine", recentLogs: [dha, para] });
    expect(html).toContain('aria-label="Chọn nhanh"');
    const recent = html.slice(html.indexOf('aria-label="Thuốc gần đây"'));
    expect(recent).toContain(">Paracetamol</button>");
    expect(recent).not.toContain(">DHA</button>");
  });
});

// Spec 2026-12-24 (lần 2) R2, R3, R4, R80 (T2).
describe("QuickEntrySheet: the fever switch follows the name", () => {
  const LINE = "Tự bật theo tên thuốc.";
  const logs = [
    {
      ...bottle,
      id: "m1",
      type: "medicine",
      details: {
        name: "Paracetamol",
        amount: 2.5,
        unit: "ml",
        antipyretic: false,
      },
    } as LogRow,
  ];
  const show = () => render({ type: "medicine", recentLogs: logs });
  const fields = () => {
    if (!seen.medicine) throw new Error("no medicine fields");
    return seen.medicine;
  };
  const type = (change: Record<string, string | boolean>) => {
    fields().onChange({ ...fields().values, ...change });
    return show();
  };

  it("typing a fever medicine turns it on; a hand on the switch wins", () => {
    expect(show()).toContain('aria-checked="false"');
    expect(type({ name: "Hapa" })).toContain('aria-checked="false"');
    const on = type({ name: "Hapacol" });
    expect(on).toContain('value="Hapacol"');
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain(LINE);
    const off = type({ antipyretic: false });
    expect(off).toContain('aria-checked="false"');
    expect(off).not.toContain(LINE);
    expect(type({ name: "Hapacol 150" })).toContain('aria-checked="false"');
  });

  it("a name no longer known: the switch the name turned on goes off, and the line with it", () => {
    show();
    expect(type({ name: "Hapacol" })).toContain('aria-checked="true"');
    const html = type({ name: "Hapaco" });
    expect(html).toContain('aria-checked="false"');
    expect(html).not.toContain(LINE);
  });

  it("a chip fills the dose in and turns the switch on by the name", () => {
    show();
    fields().onPick("Paracetamol");
    const html = show();
    expect(html).toContain('value="Paracetamol"');
    expect(html).toContain('value="2,5"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain(LINE);
    fields().onPick("Vitamin D");
    const drops = show();
    expect(drops).toContain('value="Vitamin D"');
    expect(drops).toContain('aria-checked="false"');
    expect(drops).not.toContain(LINE);
  });
});

// Spec 2026-12-24 (lần 2) R5 (T3).
describe("QuickEntrySheet: the dose warnings sit above Lưu", () => {
  const hoursAgo = (hours: number) =>
    ({
      ...bottle,
      id: `m${hours}`,
      type: "medicine",
      started_at: new Date(Date.now() - hours * 3_600_000).toISOString(),
      details: {
        name: "Paracetamol",
        amount: 2.5,
        unit: "ml",
        antipyretic: true,
      },
    }) as LogRow;
  const fever = { name: "Paracetamol", amount: "2,5", antipyretic: true };
  const EARLY = "Chưa đủ 4 giờ từ liều hạ sốt trước";
  const FULL = "Đã đủ 4 liều hạ sốt trong 24 giờ.";
  // The fields, and what stays in view under them.
  const parts = (html: string) => {
    const end = html.indexOf("</form>");
    return { body: html.slice(0, end), footer: html.slice(end) };
  };

  it("in the footer, before the error and Lưu, and not among the fields", () => {
    const show = () =>
      render({
        type: "medicine",
        initial: { ...fever, amount: "" },
        recentLogs: [1, 6, 11, 16].map(hoursAgo),
      });
    show();
    const [form] = hostElements(seen.sheet?.children, "form");
    (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
    const { body, footer } = parts(show());
    expect(body).not.toContain('role="status"');
    expect(body).not.toContain("hạ sốt trước");
    const at = [
      EARLY,
      FULL,
      "Nhập tên thuốc và lượng dùng",
      ">Lưu</button>",
    ].map((text) => footer.indexOf(text));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(footer.match(/role="status"/g)).toHaveLength(2);
    // A warning never blocks Lưu.
    expect(footer).not.toContain('disabled=""');
  });

  it("none while the switch is off, and none without a dose nearby", () => {
    const off = render({
      type: "medicine",
      initial: { ...fever, antipyretic: false },
      recentLogs: [hoursAgo(1)],
    });
    expect(off).not.toContain('role="status"');
    const long = render({
      type: "medicine",
      initial: fever,
      recentLogs: [hoursAgo(5)],
    });
    expect(long).not.toContain('role="status"');
  });
});
