import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockInput } from "@/components/quick/ClockInput";
import { DayLine } from "@/components/quick/DayLine";
import type { FieldList } from "@/components/quick/FieldList";
import { Segmented } from "@/components/ui/Segmented";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import type { FoodChooser } from "@/components/weaning/FoodChooser";
import type { OwnFoodSheet } from "@/components/weaning/OwnFoodSheet";
import { FOODS } from "@/lib/content/foods";
import { foodKey } from "@/lib/rules/logDetails";
import type { FoodGroup } from "@/lib/rules/weaning";
import type { LogRow, OwnFoodRow } from "@/lib/supabase/rows";
import { LogEditSheet } from "./LogEditSheet";

// The writes of the sheet, in place of the outbox: what "Lưu" would queue.
const writes = vi.hoisted(() => ({
  save: vi.fn(),
  remove: vi.fn(),
  hold: vi.fn(),
}));
// What the sheet hands its Sheet, its fields, its chooser and the screen "Món
// của nhà"; all are still drawn. `sheets` is every Sheet of the latest draw;
// the chooser and the screen are null when the latest draw had none.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
  sheets: [] as ComponentProps<typeof Sheet>[],
  fields: null as ComponentProps<typeof FieldList> | null,
  chooser: null as ComponentProps<typeof FoodChooser> | null,
  ownSheet: null as ComponentProps<typeof OwnFoodSheet> | null,
}));
// The two queries of Ăn dặm and the list of the family's own foods: what each
// was asked with at the latest draw, and what it answers. A query that is off
// still answers with what the device kept.
type Answer<T> = { data: T | undefined };
const state = vi.hoisted(() => ({
  logs: { data: undefined } as Answer<unknown[]>,
  first: { data: undefined } as Answer<string | null>,
  own: { data: undefined } as Answer<unknown[]>,
  asked: {
    logs: [] as unknown[][],
    first: [] as unknown[][],
    own: [] as unknown[][],
  },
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
vi.mock("@/lib/data/weaning", () => ({
  useWeaningLogs: (...args: unknown[]) => {
    state.asked.logs.push(args);
    return state.logs;
  },
  useFirstSolidsAt: (...args: unknown[]) => {
    state.asked.first.push(args);
    return state.first;
  },
}));
vi.mock("@/lib/data/ownFoods", () => ({
  useOwnFoods: (...args: unknown[]) => {
    state.asked.own.push(args);
    return state.own;
  },
  useAddOwnFood: () => ({ mutate: () => {}, isPending: false }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => true }));
vi.mock("@/components/ui/Sheet", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/Sheet")>();
  return {
    ...actual,
    Sheet: (props: ComponentProps<typeof Sheet>) => {
      seen.sheet = props;
      seen.sheets.push(props);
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
vi.mock("@/components/weaning/OwnFoodSheet", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/weaning/OwnFoodSheet")>();
  const { useState } = await import("react");
  return {
    OwnFoodSheet: (props: ComponentProps<typeof OwnFoodSheet>) => {
      seen.ownSheet = props;
      // testState tells states apart by the order of the useState calls, and
      // the two sheets are drawn in turn at the same place: three states that
      // nobody sets stand where the three states of the other Sheet are.
      useState();
      useState();
      useState();
      return actual.OwnFoodSheet(props);
    },
  };
});

// 10:00 in Vietnam on 30/12/2026.
const NOW = new Date("2026-12-30T03:00:00.000Z");
const U1 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01";
const U2 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02";
const U3 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03";
const U9 = "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e09";
const K1 = foodKey({ own: U1 });
const K3 = foodKey({ own: U3 });
const K9 = foodKey({ own: U9 });

const ownRow = (
  id: string,
  name: string,
  groups: string[],
  allergens: string[],
) =>
  ({
    id,
    baby_id: "b1",
    name,
    groups,
    allergens,
    created_by: "u1",
    created_at: "2026-12-20T02:00:00.000Z",
    updated_at: "2026-12-20T02:00:00.000Z",
  }) as OwnFoodRow;
// Three rows of own_foods as they are today.
const PACK = ownRow(U1, "Bột gói gạo sữa", ["protein", "starch"], ["milk"]);
const BISCUIT = ownRow(U2, "Bánh ăn dặm", ["starch"], ["wheat"]);
const SOUP = ownRow(U3, "Súp bí đỏ hộp", ["veg", "fat"], ["milk"]);
// What a meal saved today keeps of the soup.
const SOUP_ITEM = {
  own: U3,
  name: "Súp bí đỏ hộp",
  groups: ["veg", "fat"],
  allergens: ["milk"],
};
// What the meal being edited kept of the pack, long ago.
const OLD_PACK = {
  own: U1,
  name: "Bột gói (tên cũ)",
  groups: ["starch"],
  allergens: [],
  fresh: true,
};
// A food of the family's own that own_foods no longer has.
const DELETED = {
  own: U9,
  name: "Món đã xóa",
  groups: ["protein", "fat"],
  allergens: ["egg"],
};

const row = (id: string, type: string, at: string, details: unknown) =>
  ({
    id,
    baby_id: "b1",
    type,
    started_at: at,
    ended_at: at,
    details,
    note: null,
    created_by: "u1",
    created_at: at,
    updated_at: at,
  }) as LogRow;
const meal = (id: string, at: string, ...ids: string[]) =>
  row(id, "solids", at, {
    items: ids.map((food) => ({ id: food })),
    amount: "some",
  });
// The meal being edited; the catalogue has no "mon_da_bo".
const EDITED = row("m7", "solids", "2026-12-29T02:00:00.000Z", {
  items: [
    { id: "chao" },
    OLD_PACK,
    { id: "mon_da_bo" },
    { id: "bi_do" },
    DELETED,
  ],
  amount: "little",
});
const OTHER = meal("m2", "2026-12-20T02:00:00.000Z", "chao", "bi_do");
// A meal this build cannot read.
const ODD = row("m5", "solids", "2026-12-28T02:00:00.000Z", {
  items: [{ id: "chao", grams: 20 }],
  amount: "some",
});
const BOTTLE = row("f1", "bottle", "2026-12-29T03:00:00.000Z", {
  ml: 90,
  milk: "formula",
});
const REACTION = row("r1", "reaction", "2026-12-26T02:00:00.000Z", {
  foods: [{ id: "trung" }],
  signs: ["rash"],
});
// The edited meal, another meal, a meal with corn, and a reaction to egg.
const FULL_LIST = [
  EDITED,
  OTHER,
  meal("m3", "2026-12-25T02:00:00.000Z", "ngo"),
  REACTION,
];
const FIRST = "2026-12-01T02:00:00.000Z";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  seen.sheet = null;
  seen.sheets = [];
  seen.fields = null;
  seen.chooser = null;
  seen.ownSheet = null;
  // "Bản ghi" of the edited meal, where the phase is open and all is loaded.
  state.logs = { data: [EDITED, OTHER] };
  state.first = { data: FIRST };
  state.own = { data: [PACK, BISCUIT] };
  state.asked = { logs: [], first: [], own: [] };
  writes.save.mockReset();
  writes.remove.mockReset();
  writes.hold.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

type Props = Partial<ComponentProps<typeof LogEditSheet>>;
// One draw of the sheet: of the edited meal, by someone who may change it,
// where the phase is open, unless `props` say otherwise.
const render = (props: Props = {}) => {
  keptState.rewind();
  // What this draw does not have must not be read from the draw before.
  seen.sheets = [];
  seen.fields = null;
  seen.chooser = null;
  seen.ownSheet = null;
  state.asked = { logs: [], first: [], own: [] };
  return renderToStaticMarkup(
    <LogEditSheet
      babyId="b1"
      userId="u1"
      log={EDITED}
      canModify
      who="Mẹ"
      recentLogs={[]}
      weaningOpen
      onClose={() => {}}
      {...props}
    />,
  );
};
// A tap on each chip in turn, then the sheet as it is drawn after the last.
const toggle = (props: Props, ...keys: string[]) => {
  let html = "";
  for (const key of keys) {
    seen.chooser?.onToggle(key);
    html = render(props);
  }
  return html;
};
// "Lượng": the segmented control of the sheet.
const chooseAmount = (props: Props, value: string) => {
  const [amount] = findElements(
    seen.sheet?.children,
    (el) => el.type === Segmented && el.props.label === "Lượng",
  );
  (amount.props.onChange as (next: string) => void)(value);
  return render(props);
};
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
};
// Picks a type in "Loại" of "Thêm bản ghi", then draws the sheet again.
const pickType = (props: Props, type: string) => {
  const [select] = hostElements(seen.sheet?.children, "select");
  (select.props.onChange as (e: unknown) => void)({ target: { value: type } });
  return render(props);
};
type Saved = {
  id: string | null;
  type: string;
  patch: {
    started_at: string;
    ended_at: string | null;
    details: { items: unknown[]; amount: string };
    note: string | null;
  };
};
const saved = () => writes.save.mock.calls[0][0] as Saved;
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
const pickDay = (day: string) =>
  (
    findElements(seen.sheet?.children, (el) => el.type === DayLine)[0]
      .props as unknown as ComponentProps<typeof DayLine>
  ).onPick(day);
const typeTime = (time: string) =>
  (
    findElements(seen.sheet?.children, (el) => el.type === ClockInput)[0]
      .props as unknown as ComponentProps<typeof ClockInput>
  ).onChange(time);
// The names of the chips of a group row, in the order they are drawn.
const names = (group: FoodGroup) =>
  seen.chooser?.rows[group].map((choice) => choice.name) ?? [];
const titles = () => seen.sheets.map((sheet) => sheet.title);
// What a chip holds, by the name of its food.
const chipOf = (html: string, name: string) =>
  [...html.matchAll(/<button[^>]*aria-pressed="[^"]*"[^>]*>(.*?)<\/button>/g)]
    .map((match) => match[1])
    .find((inner) => inner.replace(/^✓ /, "").startsWith(name));
const asked = (on: boolean, own: boolean) => ({
  logs: [["b1", on]],
  first: [["b1", on]],
  own: [["b1", own]],
});

// Spec 2026-12-30 R58, R121 (T15): the sheets that stay as they were.
describe("LogEditSheet: who only reads a meal, and a reaction log", () => {
  it("B4b G3: no chooser for someone who may not change the meal, nor for a reaction log", () => {
    const html = render({ canModify: false });
    expect(seen.chooser).toBeNull();
    expect(html).toContain(
      "Ăn dặm · cháo, bột gói (tên cũ), bí đỏ, món đã xóa · ít",
    );
    expect(html).toContain(
      "Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được.",
    );
    expect(seen.sheet?.footer).toBeUndefined();
    expect(html).not.toContain(">Lưu</button>");

    const reaction = render({ log: REACTION });
    expect(seen.chooser).toBeNull();
    expect(reaction).toContain("Phản ứng sau ăn · trứng · mẩn đỏ");
  });
});

// Spec 2026-12-30 R43, R45 (T15): "Bản ghi" of a meal with foods has the
// chooser of the meal sheet in place of the old fields.
describe("LogEditSheet: Bản ghi of a meal with foods", () => {
  it("B4b C13: opens with the chooser, the meal's foods chosen and its amount, and reads the three lists", () => {
    const html = render();
    expect(state.asked).toEqual(asked(true, true));
    expect(titles()).toEqual(["Bản ghi"]);
    expect(seen.chooser?.selected).toEqual(["id chao", K1, "id bi_do", K9]);
    // Foods the baby has had come first; the pack is the row of today.
    expect(names("starch")[0]).toBe("Cháo");
    expect(names("starch")).toContain("Bột gói gạo sữa");
    expect(names("starch")).not.toContain("Bột gói (tên cũ)");
    expect(names("protein")).toContain("Món đã xóa");
    expect(seen.chooser?.newKeys?.has("id ngo")).toBe(true);
    expect(seen.chooser?.newKeys?.has("id chao")).toBe(false);
    expect(seen.chooser?.present).toEqual(["starch", "protein", "veg", "fat"]);
    expect(seen.chooser?.verdict.text).toBe("Đủ 4 nhóm.");
    expect(typeof seen.chooser?.onAddOwn).toBe("function");
    // No "Bát gần đây" here.
    expect(seen.chooser && "bowls" in seen.chooser).toBe(false);
    expect(html).not.toContain("Bát gần đây");
    expect(html).toContain(">Thêm món của nhà</button>");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Ít<\/button>/);
    expect(html.match(/aria-pressed="true"[^>]*>(Vừa|Nhiều)</g)).toBeNull();
    // The chips of the meal's foods are ticked; the two own foods say so.
    expect(chipOf(html, "Cháo")).toBe("✓ Cháo");
    expect(chipOf(html, "Bột gói gạo sữa")).toMatch(
      /^✓ Bột gói gạo sữa ?<span[^>]*>của nhà<\/span>$/,
    );
    expect(chipOf(html, "Món đã xóa")).toMatch(
      /^✓ Món đã xóa ?<span[^>]*>của nhà<\/span>$/,
    );
    // The old fields are gone; the line, the time, the note and the buttons stay.
    expect(seen.fields?.fields).toEqual([]);
    expect(html).not.toContain("Món mới");
    expect(html).not.toContain("Phản ứng (nếu có)");
    expect(html).toContain(
      "Ăn dặm · cháo, bột gói (tên cũ), bí đỏ, món đã xóa · ít",
    );
    expect(html).toContain(">Lúc</span>");
    expect(html).toContain(">Ghi chú</span>");
    expect(html).toContain(">Lưu</button>");
    expect(html).toContain("Xóa bản ghi");
  });

  it("B4b C14: the groups of an own food the meal had are those the meal kept, not those of today", () => {
    render();
    toggle({}, K9);
    expect(seen.chooser?.present).toEqual(["starch", "veg"]);
    expect(seen.chooser?.verdict).toMatchObject({
      text: "Thiếu đạm và chất béo.",
      tone: "warn",
    });
    // A time field that is empty: the meal is judged by the time it has.
    typeTime("");
    expect(() => render()).not.toThrow();
    expect(seen.chooser?.verdict.text).toBe("Thiếu đạm và chất béo.");
  });

  it("B4b C15: Lưu after a change writes the chosen foods by group, the old ones as stored, the hidden one last", () => {
    render();
    toggle({}, "id ngo", "id chao");
    chooseAmount({}, "lots");
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(saved().id).toBe("m7");
    expect(saved().type).toBe("solids");
    expect(saved().patch.details).toStrictEqual({
      items: [
        { id: "ngo", fresh: true },
        OLD_PACK,
        DELETED,
        { id: "bi_do" },
        { id: "mon_da_bo" },
      ],
      amount: "lots",
    });
    expect(saved().patch.started_at).toBe(EDITED.started_at);
    expect(saved().patch.ended_at).toBe(EDITED.started_at);
    expect(saved().patch.note).toBeNull();

    // "Lượng" alone is a change too: the same foods, in the order a save
    // gives them, with the new amount.
    keptState.reset();
    writes.save.mockReset();
    render();
    chooseAmount({}, "some");
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(saved().patch.details).toStrictEqual({
      items: [
        { id: "chao" },
        OLD_PACK,
        DELETED,
        { id: "bi_do" },
        { id: "mon_da_bo" },
      ],
      amount: "some",
    });
  });

  it("B4b C16: the rows, the reactions and `fresh` follow the whole-life list", () => {
    state.logs = { data: FULL_LIST };
    render();
    expect(names("starch").slice(0, 2)).toEqual(["Cháo", "Ngô"]);
    expect(seen.chooser?.reacted?.get("id trung")).toBe("26/12");
    expect(seen.chooser?.newKeys?.has("id ngo")).toBe(false);
    toggle({}, "id ngo");
    pressSave();
    expect(saved().patch.details).toStrictEqual({
      items: [
        { id: "chao" },
        { id: "ngo" },
        OLD_PACK,
        DELETED,
        { id: "bi_do" },
        { id: "mon_da_bo" },
      ],
      amount: "little",
    });
  });

  it("B4b C17: the foods of the meal being edited are not new, even when no other meal has them", () => {
    state.logs = { data: [EDITED] };
    render();
    expect(seen.chooser?.newKeys?.has("id ngo")).toBe(true);
    expect(seen.chooser?.newKeys?.has("id chao")).toBe(false);
    expect(seen.chooser?.newKeys?.has("id bi_do")).toBe(false);
  });

  it("B4b C18: where the phase is not open the two queries are off and what the device kept of them is not read", () => {
    state.logs = { data: FULL_LIST };
    const off = { weaningOpen: false };
    const html = render(off);
    expect(state.asked).toEqual(asked(false, true));
    // The chooser is there all the same (R43), in the catalogue's order.
    expect(names("starch").slice(0, 2)).toEqual(["Cháo", "Bột gạo"]);
    expect(seen.chooser?.newKeys?.size ?? 0).toBe(0);
    expect(seen.chooser?.reacted?.size ?? 0).toBe(0);
    expect(html).not.toContain(">mới</span>");
    // A bowl that lacks groups has no line: the first day is not known.
    const lacking = toggle(off, K9);
    expect(seen.chooser?.present).toEqual(["starch", "veg"]);
    expect(seen.chooser?.verdict.text).toBeNull();
    expect(lacking).not.toContain("Thiếu");
    toggle(off, "id ngo");
    pressSave();
    expect(saved().patch.details.items).toStrictEqual([
      { id: "chao" },
      { id: "ngo" },
      OLD_PACK,
      { id: "bi_do" },
      { id: "mon_da_bo" },
    ]);
  });

  it("B4b C19: a log of another type and a meal this build cannot read turn the three queries off and have no chooser", () => {
    for (const log of [BOTTLE, ODD]) {
      render({ log });
      expect(state.asked, log.id).toEqual(asked(false, false));
      expect(seen.chooser, log.id).toBeNull();
    }
    // Nor does someone who only reads the meal load anything for it.
    render({ canModify: false });
    expect(state.asked).toEqual(asked(false, false));
    expect(seen.chooser).toBeNull();
  });

  it("B4b C20: Lưu with every chip unchosen asks for a food and writes nothing", () => {
    render();
    toggle({}, "id chao", K1, "id bi_do", K9);
    expect(seen.chooser?.selected).toEqual([]);
    pressSave();
    expect(alertOf(render())).toBe("Chọn ít nhất một món");
    expect(writes.save).not.toHaveBeenCalled();
  });

  it("B4b C21: more than 20 foods, the hidden one counted, is refused; 20 is saved", () => {
    const more = FOODS.foods
      .map((food) => foodKey({ id: food.id }))
      .filter((key) => key !== "id chao" && key !== "id bi_do")
      .slice(0, 16);
    render();
    toggle({}, ...more);
    expect(seen.chooser?.selected).toHaveLength(20);
    pressSave();
    expect(alertOf(render())).toBe("Chọn tối đa 20 món");
    expect(writes.save).not.toHaveBeenCalled();
    // One chip less: 19 with a chip and the hidden one.
    toggle({}, more[0]);
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(saved().patch.details.items).toHaveLength(20);
    expect(saved().patch.details.items.at(-1)).toEqual({ id: "mon_da_bo" });
  });

  it("B4b C22: Thêm món của nhà puts the screen Món của nhà in place of Bản ghi, as a sheet of its own", () => {
    render();
    seen.chooser?.onAddOwn?.();
    render();
    expect(seen.ownSheet).toMatchObject({
      babyId: "b1",
      taken: ["Bột gói gạo sữa", "Bánh ăn dặm"],
    });
    expect(titles()).toEqual(["Món của nhà"]);
    expect(seen.chooser).toBeNull();
    // Closing it brings "Bản ghi" back as it was left.
    seen.ownSheet?.onClose();
    render();
    expect(titles()).toEqual(["Bản ghi"]);
    expect(seen.ownSheet).toBeNull();
    expect(seen.chooser?.selected).toEqual(["id chao", K1, "id bi_do", K9]);
  });

  it("B4b C23: a food declared there comes back chosen, and Lưu writes it fresh, before the hidden food", () => {
    render();
    seen.chooser?.onAddOwn?.();
    render();
    // The write has put the new row among the family's foods.
    state.own = { data: [PACK, BISCUIT, SOUP] };
    seen.ownSheet?.onSaved(SOUP);
    const html = render();
    expect(titles()).toEqual(["Bản ghi"]);
    expect(seen.ownSheet).toBeNull();
    expect(seen.chooser?.selected).toEqual(["id chao", K1, "id bi_do", K9, K3]);
    expect(chipOf(html, "Súp bí đỏ hộp")).toMatch(
      /^✓ Súp bí đỏ hộp ?<span[^>]*>của nhà<\/span>$/,
    );
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(saved().patch.details).toStrictEqual({
      items: [
        { id: "chao" },
        OLD_PACK,
        DELETED,
        { id: "bi_do" },
        { ...SOUP_ITEM, fresh: true },
        { id: "mon_da_bo" },
      ],
      amount: "little",
    });
  });

  it("B4b C24: when the meal being edited is the baby's first, the learning days start on its new day", () => {
    const first = meal("m1", "2026-12-10T02:00:00.000Z", "chao");
    state.logs = { data: [first] };
    state.first = { data: first.started_at };
    const props = { log: first };
    render(props);
    expect(seen.chooser?.verdict.text).toBe("Đang tập ăn, chưa chấm thiếu.");
    pickDay("2026-12-29");
    render(props);
    // Judged from 10/12 the bowl of 29/12 would be said to lack three groups.
    expect(seen.chooser?.verdict.text).toBe("Đang tập ăn, chưa chấm thiếu.");
    // With another meal in the list, the earliest meal left starts them.
    keptState.reset();
    state.logs = {
      data: [first, meal("m0", "2026-12-12T02:00:00.000Z", "chao")],
    };
    render(props);
    pickDay("2026-12-29");
    render(props);
    expect(seen.chooser?.verdict.text).toBe("Thiếu đạm, rau quả và chất béo.");
  });
});

// Spec 2026-12-30 R6, R18, R44 (T15): "Thêm bản ghi" with the type Ăn dặm
// uses the chooser where the phase is open, and the four old fields elsewhere.
describe("LogEditSheet: Thêm bản ghi and the phase of Ăn dặm", () => {
  const ADD: Props = { log: null };
  const ADD_CLOSED: Props = { log: null, weaningOpen: false };

  it("B4b G5: where the phase is not open the type Ăn dặm has the four fields of a typed meal", () => {
    render(ADD_CLOSED);
    const html = pickType(ADD_CLOSED, "solids");
    expect(seen.fields?.fields.map((field) => field.label)).toEqual([
      "Món",
      "Lượng",
      "Món mới",
      "Phản ứng (nếu có)",
    ]);
    expect(seen.chooser).toBeNull();
    expect(html).toContain(">Thêm bản ghi</h2>");
    expect(html).not.toContain("Chưa chọn món nào.");
  });

  it("B4b G6: while another type is chosen the three queries are off and there is no chooser", () => {
    const html = render(ADD);
    expect(html).toContain(">Thêm bản ghi</h2>");
    expect(html).toContain('<option value="breast" selected="">Bú mẹ</option>');
    expect(state.asked).toEqual(asked(false, false));
    expect(seen.chooser).toBeNull();
  });

  it("B4b C27: where the phase is open the type Ăn dặm has the chooser with nothing chosen, Lượng at Vừa, and reads the three lists", () => {
    state.own = { data: [PACK] };
    render(ADD);
    const html = pickType(ADD, "solids");
    expect(state.asked).toEqual(asked(true, true));
    expect(titles()).toEqual(["Thêm bản ghi"]);
    expect(seen.chooser?.selected).toEqual([]);
    expect(typeof seen.chooser?.onAddOwn).toBe("function");
    expect(seen.chooser && "bowls" in seen.chooser).toBe(false);
    expect(html).not.toContain("Bát gần đây");
    expect(seen.chooser?.verdict.text).toBe("Chưa chọn món nào.");
    expect(html).toContain(">Chưa chọn món nào.</p>");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Vừa<\/button>/);
    expect(html.match(/aria-pressed="true"[^>]*>(Ít|Nhiều)</g)).toBeNull();
    expect(seen.fields?.fields).toEqual([]);
    expect(html).not.toContain("Món mới");
    // The chips are those of the meal sheet: the catalogue and the own food.
    expect(names("starch")).toContain("Bột gói gạo sữa");
    expect(chipOf(html, "Bột gói gạo sữa")).toMatch(
      /^Bột gói gạo sữa ?<span[^>]*>của nhà<\/span>$/,
    );
  });

  it("B4b C28: Lưu writes a new meal with foods, by group, fresh where no meal of the baby has the food", () => {
    state.own = { data: [PACK] };
    state.logs = { data: [OTHER] };
    render(ADD);
    pickType(ADD, "solids");
    toggle(ADD, "id ngo", "id chao");
    pressSave();
    expect(writes.save).toHaveBeenCalledTimes(1);
    expect(saved().id).toBeNull();
    expect(saved().type).toBe("solids");
    expect(saved().patch.details).toStrictEqual({
      items: [{ id: "chao" }, { id: "ngo", fresh: true }],
      amount: "some",
    });
    // The time is the sheet's: this minute, once, for start and end.
    expect(saved().patch.started_at).toBe(NOW.toISOString());
    expect(saved().patch.ended_at).toBe(NOW.toISOString());
    expect(saved().patch.note).toBeNull();
  });

  it("B4b C29: Lưu with no food chosen asks for one and writes nothing", () => {
    state.own = { data: [PACK] };
    render(ADD);
    pickType(ADD, "solids");
    pressSave();
    expect(alertOf(render(ADD))).toBe("Chọn ít nhất một món");
    expect(writes.save).not.toHaveBeenCalled();
  });

  it("B4b C30: another type and back: the foods and Lượng are as when the sheet opened", () => {
    state.own = { data: [PACK] };
    render(ADD);
    pickType(ADD, "solids");
    toggle(ADD, "id chao");
    chooseAmount(ADD, "lots");
    expect(seen.chooser?.selected).toEqual(["id chao"]);
    pickType(ADD, "bottle");
    expect(seen.chooser).toBeNull();
    const html = pickType(ADD, "solids");
    expect(seen.chooser?.selected).toEqual([]);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Vừa<\/button>/);
    expect(html.match(/aria-pressed="true"[^>]*>(Ít|Nhiều)</g)).toBeNull();
  });
});
