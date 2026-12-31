import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockInput } from "@/components/quick/ClockInput";
import { TimeChips } from "@/components/quick/TimeChips";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import { WEANING } from "@/lib/content/weaning";
import type { ReactionChoice } from "@/lib/rules/reaction";
import { NOW } from "@/lib/rules/testMeals";
import { ReactionSheet } from "./ReactionSheet";

// The write of the sheet, in place of the outbox: what "Lưu" would queue.
const add = vi.hoisted(() => vi.fn());
// What the sheet hands its Sheet, which is still drawn.
const seen = vi.hoisted(() => ({
  sheet: null as ComponentProps<typeof Sheet> | null,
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

const CHAO: ReactionChoice = {
  key: "id chao",
  food: { id: "chao" },
  name: "Cháo",
};
const BI_DO: ReactionChoice = {
  key: "id bi_do",
  food: { id: "bi_do" },
  name: "Bí đỏ",
};
const onSaved = vi.fn();
const onClose = vi.fn();
let foods: ReactionChoice[] = [];
let chosen: string[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  seen.sheet = null;
  foods = [CHAO, BI_DO];
  chosen = ["id bi_do"];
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
    <ReactionSheet
      babyId="b1"
      userId="u1"
      foods={foods}
      chosen={chosen}
      onSaved={onSaved}
      onClose={onClose}
    />,
  );
};
// The chips of one of the two questions: what each reads, and whether it is on.
const chipsOf = (html: string, label: string) => {
  const group = html.split(`role="group" aria-label="${label}"`)[1];
  return [
    ...(group ?? "")
      .split("</div>")[0]
      .matchAll(
        /<button type="button" aria-pressed="(true|false)"[^>]*>([^<]*)<\/button>/g,
      ),
  ].map((match) => [match[2], match[1] === "true"]);
};
// A tap on the chip that reads exactly this, then the sheet as drawn after it.
const tap = (text: string) => {
  const [button] = hostElements(seen.sheet?.children, "button").filter(
    (el) => el.props.children === text,
  );
  expect(button, text).toBeDefined();
  (button.props.onClick as () => void)();
  return render();
};
const typeNote = (value: string) => {
  const [field] = hostElements(seen.sheet?.children, "textarea");
  (field.props.onChange as (event: unknown) => void)({ target: { value } });
  return render();
};
const chips = () =>
  findElements(seen.sheet?.children, (el) => el.type === TimeChips)[0]
    .props as unknown as ComponentProps<typeof TimeChips>;
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (event: unknown) => void)({ preventDefault() {} });
  return render();
};
// Whether "Lưu" can be pressed. The attribute, not the word: the classes of the
// button name its disabled look too.
const saveIsOn = (html: string) => {
  const button = /<button[^>]*type="submit"[^>]*>Lưu<\/button>/.exec(html)?.[0];
  expect(button).toBeDefined();
  return !/ disabled=""/.test(button ?? "");
};
// The line over "Lưu".
const lineOf = (html: string) =>
  /<p role="alert" class="text-\[15px\] text-danger">([^<]*)<\/p>/.exec(
    html,
  )?.[1] ?? null;
// The red card of a severe sign.
const cardOf = (html: string) =>
  /<div role="alert"[^>]*>.*?<\/a><\/div>/.exec(html)?.[0] ?? null;

type Saved = { type: string; details: unknown; at: Date };
type Handlers = {
  onSuccess: (id: string) => void;
  onError: (error: unknown) => void;
};
const written = () => add.mock.calls[0] as [Saved, Handlers];

// Spec 2026-12-30 R55, R56, R57, R116, R117 (T18).
describe("ReactionSheet", () => {
  it("E1/C8: opens with the foods it was given, the chosen ones ticked, the seven signs, a note and the time", () => {
    const html = render();
    expect(seen.sheet).toMatchObject({
      title: "Phản ứng sau ăn",
      art: "symptom",
      iconColor: "cat-solids",
      dirty: false,
    });
    expect(chipsOf(html, "Món nào?")).toEqual([
      ["Cháo", false],
      ["✓ Bí đỏ", true],
    ]);
    const signs = chipsOf(html, "Bé bị gì?");
    expect(signs).toHaveLength(7);
    expect(signs).toEqual(WEANING.signs.map((sign) => [sign.name, false]));
    const order = [
      ">Món nào?</span>",
      ">Bé bị gì?</span>",
      ">Ghi chú</span>",
      ">Lúc nào?</span>",
    ].map((text) => html.indexOf(text));
    expect(order.every((at) => at > -1)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).toMatch(/<textarea[^>]*maxLength="200"/i);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Bây giờ<\/button>/);
    expect(saveIsOn(html)).toBe(true);
    expect(html).not.toContain("Gọi 115");
  });

  it("E1/C8: any one thing that was changed makes the sheet ask before it closes", () => {
    const changed: Record<string, () => unknown> = {
      "a food taken off": () => tap("✓ Bí đỏ"),
      "a food swapped for another": () => {
        tap("✓ Bí đỏ");
        return tap("Cháo");
      },
      "a sign": () => tap("Mẩn đỏ"),
      "a note": () => typeNote("quanh miệng"),
      "the time": () => {
        chips().onChip("5m");
        return render();
      },
    };
    for (const [what, change] of Object.entries(changed)) {
      keptState.reset();
      render();
      expect(seen.sheet?.dirty, what).toBe(false);
      change();
      expect(seen.sheet?.dirty, what).toBe(true);
    }
    // Spaces alone are no note, and a food put back is no change.
    keptState.reset();
    render();
    typeNote("  ");
    tap("✓ Bí đỏ");
    tap("Bí đỏ");
    expect(seen.sheet?.dirty).toBe(false);
  });

  it("E1/C9: a severe sign brings the red card with Gọi 115 and leaves Lưu alone; taking it off takes the card away", () => {
    render();
    const mild = tap("Mẩn đỏ");
    expect(cardOf(mild)).toBeNull();
    expect(mild).not.toContain("Gọi 115");
    expect(seen.sheet?.dirty).toBe(true);
    const severe = tap("Khó thở");
    const card = cardOf(severe) ?? "";
    expect(card).toMatch(/^<div role="alert" class="[^"]*\bbg-danger-soft\b/);
    expect(card).toContain(WEANING.severeTitle);
    expect(card).toContain(WEANING.severeBody);
    const link = /<a href="tel:115" class="([^"]*)">.*?<\/a>/.exec(card);
    expect(link?.[0]).toContain("Gọi 115");
    for (const name of ["bg-danger-solid", "text-on-danger", "min-h-11"])
      expect(link?.[1].split(" ")).toContain(name);
    expect(saveIsOn(severe)).toBe(true);
    expect(severe.match(/href="tel:115"/g)).toHaveLength(1);
    const off = tap("✓ Khó thở");
    expect(cardOf(off)).toBeNull();
    expect(off).not.toContain("Gọi 115");
  });

  it("E1/C10: Lưu asks for a food, then for a sign, and writes nothing meanwhile", () => {
    render();
    tap("✓ Bí đỏ");
    expect(lineOf(pressSave())).toBe("Chọn món");
    tap("Bí đỏ");
    expect(lineOf(pressSave())).toBe("Chọn ít nhất một dấu hiệu");
    expect(add).not.toHaveBeenCalled();
  });

  it("E1/C11: Lưu writes one reaction, reports what was saved and closes; a write that fails says why and stays open", () => {
    const fill = () => {
      render();
      tap("Mẩn đỏ");
      typeNote("quanh miệng");
    };
    const details = {
      foods: [{ id: "bi_do" }],
      signs: ["rash"],
      note: "quanh miệng",
    };
    fill();
    expect(lineOf(pressSave())).toBeNull();
    expect(add).toHaveBeenCalledTimes(1);
    expect(written()[0]).toStrictEqual({ type: "reaction", details, at: NOW });
    expect(onSaved).not.toHaveBeenCalled();
    written()[1].onSuccess("r1");
    expect(onSaved.mock.calls).toStrictEqual([
      [{ id: "r1", type: "reaction", details, at: NOW }],
    ]);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.invocationCallOrder[0]).toBeLessThan(
      onClose.mock.invocationCallOrder[0],
    );

    keptState.reset();
    for (const mock of [add, onSaved, onClose]) mock.mockReset();
    fill();
    pressSave();
    written()[1].onError(new Error("boom"));
    expect(lineOf(render())).toBe("Có lỗi xảy ra: boom");
    expect(onSaved).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("E1/C12: a time ahead of now is refused", () => {
    render();
    tap("Mẩn đỏ");
    chips().onChip("custom");
    render();
    const [clock] = findElements(
      TimeChips(chips()),
      (el) => el.type === ClockInput,
    );
    (clock.props.onChange as (time: string) => void)("11:00");
    render();
    expect(lineOf(pressSave())).toBe("Giờ ghi không được ở tương lai");
    expect(add).not.toHaveBeenCalled();
  });

  it("E1/C13: without a food to choose it says so and Lưu is off, and a severe sign still brings Gọi 115", () => {
    foods = [];
    chosen = [];
    const html = render();
    expect(html).toContain("Chưa có bữa ăn dặm nào trong 2 ngày qua.");
    expect(chipsOf(html, "Món nào?")).toEqual([]);
    expect(chipsOf(html, "Bé bị gì?")).toHaveLength(7);
    expect(saveIsOn(html)).toBe(false);
    const severe = tap("Khó thở");
    expect(cardOf(severe)).toContain("Gọi 115");
    expect(saveIsOn(severe)).toBe(false);
    // The Enter key sends the form without the button: nothing is written, and
    // no food is asked for where there is none to choose.
    expect(lineOf(pressSave())).toBeNull();
    expect(add).not.toHaveBeenCalled();
  });
});
