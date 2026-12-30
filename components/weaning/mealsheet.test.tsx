import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockInput } from "@/components/quick/ClockInput";
import { TimeChips } from "@/components/quick/TimeChips";
import { Segmented } from "@/components/ui/Segmented";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import { FOODS } from "@/lib/content/foods";
import { catalogueChoices, choiceRows } from "@/lib/rules/meal";
import type { FoodChooser } from "./FoodChooser";
import { MealSheet } from "./MealSheet";

// The write of the sheet, in place of the outbox: what "Lưu" would queue.
const add = vi.hoisted(() => vi.fn());
// What the sheet hands its Sheet and its chooser; both are still drawn.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
  chooser: null as ComponentProps<typeof FoodChooser> | null,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/logs", () => ({
  useAddInstant: () => ({ mutate: add, isPending: false }),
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

// 10:00 in Vietnam on 30/12/2026.
const NOW = new Date("2026-12-30T03:00:00.000Z");
const onSaved = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  seen.sheet = null;
  seen.chooser = null;
  add.mockReset();
  onSaved.mockReset();
  onClose.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const render = () => {
  keptState.rewind();
  return renderToStaticMarkup(
    <MealSheet babyId="b1" userId="u1" onSaved={onSaved} onClose={onClose} />,
  );
};
// A tap on a chip, then the sheet as it is drawn after it.
const toggle = (...keys: string[]) => {
  let html = "";
  for (const key of keys) {
    seen.chooser?.onToggle(key);
    html = render();
  }
  return html;
};
const chips = () =>
  findElements(seen.sheet?.children, (el) => el.type === TimeChips)[0]
    .props as unknown as ComponentProps<typeof TimeChips>;
const typeTime = (time: string) =>
  (
    findElements(TimeChips(chips()), (el) => el.type === ClockInput)[0]
      .props as unknown as ComponentProps<typeof ClockInput>
  ).onChange(time);
// "Lượng": the segmented control of the sheet.
const chooseAmount = (value: string) => {
  const [amount] = findElements(
    seen.sheet?.children,
    (el) => el.type === Segmented && el.props.label === "Lượng",
  );
  (amount.props.onChange as (next: string) => void)(value);
  return render();
};
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
};
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
const sorted = (keys: readonly string[] | undefined) =>
  [...(keys ?? [])].sort();

type Saved = { type: string; details: unknown; at: Date };
type Handlers = {
  onSuccess: (id: string) => void;
  onError: (error: unknown) => void;
};
const written = () => add.mock.calls[0] as [Saved, Handlers];

const FOUR = {
  items: [
    { id: "chao" },
    { id: "thit_lon" },
    { id: "bi_do" },
    { id: "dau_an" },
  ],
  amount: "lots",
};
// The four foods tapped out of order, "Nhiều", the time left at "Bây giờ".
const fillFour = () => {
  render();
  toggle("id dau_an", "id bi_do", "id thit_lon", "id chao");
  chooseAmount("lots");
};

// Spec 2026-12-30 R32, R34, R35, R38, R113, R116 (T11, T13): the meal sheet.
describe("MealSheet", () => {
  it("B1 C8: opens as Ăn dặm with the verdict, the group rows, Lượng at Vừa, Lúc nào? at Bây giờ and Lưu", () => {
    const html = render();
    expect(seen.sheet).toMatchObject({
      title: "Ăn dặm",
      art: "solids",
      iconColor: "cat-solids",
      dirty: false,
    });
    const order = [
      "Chưa chọn món nào.",
      'aria-label="Tinh bột"',
      ">Lượng</span>",
      ">Lúc nào?</span>",
    ].map((text) => html.indexOf(text));
    expect(order.every((at) => at > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toMatch(/aria-pressed="true"[^>]*>Vừa<\/button>/);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Bây giờ<\/button>/);
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Lưu<\/button>/);
    for (const text of [
      "Món mới",
      "Phản ứng (nếu có)",
      "Bát gần đây",
      "Thêm món của nhà",
    ])
      expect(html).not.toContain(text);
  });

  it("B1 C9: Lưu with no food chosen asks for one and writes nothing", () => {
    render();
    pressSave();
    expect(alertOf(render())).toBe("Chọn ít nhất một món");
    expect(add).not.toHaveBeenCalled();
  });

  it("B1 C10: the chosen foods reach the chooser with their groups; without a first day there is no verdict", () => {
    render();
    toggle("id chao", "id thit_lon", "id bi_do");
    expect(sorted(seen.chooser?.selected)).toEqual(
      sorted(["id chao", "id thit_lon", "id bi_do"]),
    );
    expect(seen.chooser?.present).toEqual(["starch", "protein", "veg"]);
    expect(seen.chooser?.verdict.kind).toBe("unknown");
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("B1 C11: a fourth group fills the bowl", () => {
    render();
    toggle("id chao", "id thit_lon", "id bi_do");
    const html = toggle("id dau_an");
    expect(html).toMatch(/<p class="[^"]*">Đủ 4 nhóm\.<\/p>/);
  });

  it("B1 C12: a second tap on a chip takes the food out again", () => {
    render();
    const html = toggle("id chao", "id chao");
    expect(seen.chooser?.selected).toEqual([]);
    expect(html).toContain("Chưa chọn món nào.");
    expect(seen.sheet?.dirty).toBe(false);
  });

  it("B1 C13: Lưu writes one solids log with the foods by group and the amount, at this minute", () => {
    fillFour();
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0]).toStrictEqual({
      type: "solids",
      details: FOUR,
      at: NOW,
    });
    expect(alertOf(render()) ?? "").toBe("");
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("B1 C14: once written, the sheet reports what was saved, then closes", () => {
    fillFour();
    pressSave();
    written()[1].onSuccess("id-moi");
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledWith({
      id: "id-moi",
      type: "solids",
      details: FOUR,
      at: NOW,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.invocationCallOrder[0]).toBeLessThan(
      onClose.mock.invocationCallOrder[0],
    );
  });

  it("B1 C15: a write that fails says why and leaves the sheet open", () => {
    fillFour();
    pressSave();
    written()[1].onError(new Error("boom"));
    expect(alertOf(render())).toBe("Có lỗi xảy ra: boom");
    expect(onClose).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("B1 C16: a time ahead of now is refused", () => {
    render();
    toggle("id chao");
    chips().onChip("custom");
    render();
    typeTime("10:02");
    render();
    pressSave();
    expect(alertOf(render())).toBe("Giờ ghi không được ở tương lai");
    expect(add).not.toHaveBeenCalled();
  });

  it("B1 C17: 15p trước saves the meal a quarter of an hour ago", () => {
    render();
    toggle("id chao");
    chips().onChip("15m");
    render();
    expect(seen.sheet?.dirty).toBe(true);
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0].at).toEqual(new Date("2026-12-30T02:45:00.000Z"));
  });

  it("B1 C20: another amount alone makes the sheet ask before it closes", () => {
    render();
    chooseAmount("lots");
    expect(seen.sheet?.dirty).toBe(true);
  });

  it("B1 C21: another time alone makes the sheet ask before it closes", () => {
    render();
    chips().onChip("5m");
    render();
    expect(seen.sheet?.dirty).toBe(true);
  });

  // Not a row of the plan. The schema takes at most 20 foods (R11): "Lưu"
  // must not write a meal that no screen could read afterwards.
  it("a bowl of more than 20 foods is refused, and nothing is written", () => {
    render();
    expect(seen.chooser?.rows).toEqual(choiceRows(catalogueChoices()));
    toggle(...FOODS.foods.slice(0, 21).map((food) => `id ${food.id}`));
    pressSave();
    expect(alertOf(render())).toBe("Chọn tối đa 20 món");
    expect(add).not.toHaveBeenCalled();
    toggle("id chao");
    pressSave();
    expect(add).toHaveBeenCalledTimes(1);
    expect((written()[0].details as { items: unknown[] }).items).toHaveLength(
      20,
    );
  });
});
