import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FieldList } from "@/components/quick/FieldList";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import type { FoodChooser } from "@/components/weaning/FoodChooser";
import type { LogRow } from "@/lib/supabase/rows";
import { LogEditSheet } from "./LogEditSheet";

// The writes of the sheet, in place of the outbox: what "Lưu" would queue.
const writes = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  hold: vi.fn(),
}));
// What the sheet hands its Sheet, its fields and its food chooser; all are
// still drawn. The chooser is null when the latest draw had none.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
  fields: null as ComponentProps<typeof FieldList> | null,
  chooser: null as ComponentProps<typeof FoodChooser> | null,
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
// The two queries of Ăn dặm and the family's own foods: nothing has loaded.
vi.mock("@/lib/data/weaning", () => ({
  useWeaningLogs: () => ({ data: undefined }),
  useFirstSolidsAt: () => ({ data: undefined }),
}));
vi.mock("@/lib/data/ownFoods", () => ({
  useOwnFoods: () => ({ data: undefined }),
}));
vi.mock("@/components/weaning/FoodChooser", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/weaning/FoodChooser")>();
  return {
    FoodChooser: (props: ComponentProps<typeof FoodChooser>) => {
      seen.chooser = props;
      return actual.FoodChooser(props);
    },
  };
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

// 10:00 in Vietnam, an hour after every log below.
const NOW = new Date("2026-12-30T03:00:00.000Z");
const AT = "2026-12-30T02:00:00.000Z";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  seen.sheet = null;
  seen.fields = null;
  seen.chooser = null;
  writes.save.mockReset();
  writes.remove.mockReset();
  writes.hold.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const row = (type: string, details: unknown, note: string | null = null) =>
  ({
    id: `${type}-1`,
    baby_id: "b1",
    type,
    started_at: AT,
    ended_at: AT,
    details,
    note,
    created_by: "u1",
    created_at: AT,
    updated_at: AT,
  }) as LogRow;

// A meal typed by hand, a meal with foods, a reaction.
const OLD = { food: "Cháo bí đỏ", amount: "some", isNew: false };
const NEW = {
  items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
  amount: "some",
};
const P = { foods: [{ id: "trung" }], signs: ["rash"], note: "Sau 20 phút" };
const U = "3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c";

const render = (log: LogRow, canModify = true) => {
  keptState.rewind();
  seen.chooser = null;
  return renderToStaticMarkup(
    <LogEditSheet
      babyId="b1"
      userId="u1"
      log={log}
      canModify={canModify}
      who="Mẹ"
      recentLogs={[]}
      onClose={() => {}}
    />,
  );
};

const fieldKeys = () => seen.fields?.fields.map((field) => field.key);

// "Lưu" submits the form.
function pressSave() {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
}

// Spec 2026-12-30 R46, R58, R105 (T15): "Bản ghi" of the logs of Ăn dặm.
describe("LogEditSheet and the logs of Ăn dặm", () => {
  it("A2 G9: a meal typed by hand keeps its four fields", () => {
    render(row("solids", OLD));
    expect(fieldKeys()).toEqual(["food", "amount", "isNew", "reaction"]);
  });

  it("A2 G11: a reaction log has its line, the time, Lưu and Xóa, and no field", () => {
    const html = render(row("reaction", P));
    expect(seen.sheet).toMatchObject({
      title: "Bản ghi",
      art: "symptom",
      iconColor: "cat-solids",
    });
    expect(seen.fields?.fields).toEqual([]);
    expect(html).toContain("Phản ứng sau ăn · trứng · mẩn đỏ · Sau 20 phút");
    expect(html).toContain(">Lưu</button>");
    expect(html).toContain("Xóa bản ghi");
    expect(html).not.toContain("<textarea");
  });

  it("A2 G12: someone who may not change a reaction log only reads it", () => {
    const html = render(row("reaction", P), false);
    expect(html).toContain(
      "Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được.",
    );
    expect(html).not.toContain(">Lưu</button>");
  });

  it("A2 C24: a meal with foods has its line, the time, the note, Lưu and Xóa, and no field of the old sheet", () => {
    const html = render(row("solids", NEW, "bé ăn ngoan"));
    expect(seen.fields?.fields).toEqual([]);
    expect(html).toContain("Ăn dặm · cháo, thịt lợn · vừa");
    expect(html).toContain(">Lúc</span>");
    expect(html).toMatch(
      />Ghi chú<\/span><textarea[^>]*>bé ăn ngoan<\/textarea>/,
    );
    expect(html).toContain(">Lưu</button>");
    expect(html).toContain("Xóa bản ghi");
    expect(html).not.toContain("Món mới");
    expect(html).not.toContain("Phản ứng (nếu có)");
  });

  it("A2 C25, B4b G1: Lưu on a meal with foods, with nothing changed, writes its details back as they were", () => {
    const log = row("solids", NEW, "bé ăn ngoan");
    render(log);
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    const [input] = writes.save.mock.calls[0] as [
      { id: string; type: string; patch: Record<string, unknown> },
    ];
    expect(input.id).toBe(log.id);
    expect(input.type).toBe("solids");
    expect(input.patch.details).toStrictEqual({
      items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
      amount: "some",
    });
    expect(input.patch.started_at).toBe(log.started_at);
    expect(input.patch.note).toBe("bé ăn ngoan");
  });

  it("A2 C26: Lưu on a reaction log writes its details back as they were, and no note of the log", () => {
    render(row("reaction", P));
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    const [input] = writes.save.mock.calls[0] as [
      { patch: Record<string, unknown> },
    ];
    expect(input.patch.details).toStrictEqual({
      foods: [{ id: "trung" }],
      signs: ["rash"],
      note: "Sau 20 phút",
    });
    expect(input.patch.note).toBeNull();
  });

  // What is stored is written back, not what the schema reads from it: a
  // name or a note saved with spaces around it keeps them.
  it("A2 C25, C26, B4b G1: the details go back as they are stored, spaces and all", () => {
    const savedDetails = () =>
      (writes.save.mock.calls[0] as [{ patch: Record<string, unknown> }])[0]
        .patch.details;
    render(
      row("solids", {
        items: [
          { own: U, name: "  Bột gói  ", groups: ["starch"], allergens: [] },
        ],
        amount: "some",
      }),
    );
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(savedDetails()).toStrictEqual({
      items: [
        { own: U, name: "  Bột gói  ", groups: ["starch"], allergens: [] },
      ],
      amount: "some",
    });
    keptState.reset();
    writes.save.mockReset();
    render(row("reaction", { ...P, note: "  Sau 20 phút  " }));
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(savedDetails()).toStrictEqual({
      foods: [{ id: "trung" }],
      signs: ["rash"],
      note: "  Sau 20 phút  ",
    });
  });
});

// Spec 2026-12-30 R124 (T33): a meal with `items` that this build's schema
// does not take, as a newer build may write one.
describe("LogEditSheet and a meal with foods it cannot read", () => {
  const ODD = { items: [{ id: "chao", grams: 20 }], amount: "some" };

  it("B1 C2, B4b G2: it has its line, the time, the note, Lưu and Xóa, and no field of the old sheet, nor the food chooser", () => {
    const html = render(row("solids", ODD, "bé ăn ngoan"));
    expect(html).toContain("Bản ghi không hợp lệ");
    expect(seen.fields?.fields).toEqual([]);
    expect(seen.chooser).toBeNull();
    expect(html).toContain(">Lúc</span>");
    expect(html).toMatch(
      />Ghi chú<\/span><textarea[^>]*>bé ăn ngoan<\/textarea>/,
    );
    expect(html).toContain(">Lưu</button>");
    expect(html).toContain("Xóa bản ghi");
    expect(html).not.toContain("Món mới");
    expect(html).not.toContain("Phản ứng (nếu có)");
  });

  it("B1 C3, B4b G2: Lưu, with nothing changed, writes its details back as they were", () => {
    const log = row("solids", ODD, "bé ăn ngoan");
    render(log);
    expect(seen.chooser).toBeNull();
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    const [input] = writes.save.mock.calls[0] as [
      { id: string; type: string; patch: Record<string, unknown> },
    ];
    expect(input.id).toBe("solids-1");
    expect(input.type).toBe("solids");
    expect(input.patch.details).toStrictEqual({
      items: [{ id: "chao", grams: 20 }],
      amount: "some",
    });
    expect(input.patch.started_at).toBe(AT);
    expect(input.patch.note).toBe("bé ăn ngoan");
  });
});

// Spec 2026-12-30 R126 (T33): a reaction whose details this build's schema
// does not take, as a newer build may write one. The sheet has nothing of it
// to write back, so it can only be deleted.
describe("LogEditSheet and a reaction log it cannot read", () => {
  const log = row("reaction", { ...P, severity: 2 });

  it("F/G2: it has its line and the time, no field and no note; Lưu says what is wrong and writes nothing", () => {
    const alert = /<p role="alert"[^>]*>Bản ghi không hợp lệ<\/p>/;
    const html = render(log);
    expect(html).toContain("09:00 · Bản ghi không hợp lệ · Mẹ");
    expect(html).toContain(">Lúc</span>");
    expect(seen.fields?.fields).toEqual([]);
    expect(html).not.toContain("<textarea");
    expect(html).not.toMatch(alert);
    pressSave();
    expect(writes.save).not.toHaveBeenCalled();
    expect(render(log)).toMatch(alert);
  });

  it("F/G2: Xóa bản ghi asks, then deletes it", () => {
    render(log);
    const [button] = findElements(
      seen.sheet?.footer,
      (el) => el.props.children === "Xóa bản ghi",
    );
    (button.props.onClick as () => void)();
    render(log);
    expect(writes.hold).not.toHaveBeenCalled();
    seen.sheet?.ask?.onConfirm();
    expect(writes.hold.mock.calls.map(([id]) => id)).toEqual(["reaction-1"]);
  });
});
