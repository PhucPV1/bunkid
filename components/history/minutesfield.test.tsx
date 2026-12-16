import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GridChip } from "@/components/quick/GridChip";
import { StepRow, type StepSide } from "@/components/quick/StepRow";
import { findElements } from "@/components/ui/testTree";
import type { EditLength } from "@/lib/rules/editTimes";
import { MinutesField } from "./MinutesField";

const field = (
  length: EditLength,
  over: Partial<Parameters<typeof MinutesField>[0]> = {},
) =>
  MinutesField({
    type: "breast",
    length,
    disabled: false,
    onMinutes: () => {},
    onStep: () => true,
    ...over,
  });
const minutes = (n: number): EditLength => ({ kind: "minutes", minutes: n });
const chips = (tree: ReturnType<typeof field>) =>
  findElements(tree, (el) => el.type === GridChip).map((el) => el.props);
const steps = (tree: ReturnType<typeof field>) =>
  findElements(tree, (el) => el.type === StepRow)[0].props as unknown as {
    minus: StepSide;
    plus: StepSide;
  };

// Spec 2026-12-16 R24–R27, R43.
describe("MinutesField", () => {
  it("asks in the words of each type and shows its chips", () => {
    const html = (type: "breast" | "sleep" | "pump" | "tummy") =>
      renderToStaticMarkup(field(minutes(14), { type }));
    expect(html("breast")).toContain(">Bú bao lâu?</span>");
    expect(html("breast")).toContain(
      'aria-label="Bú bao lâu?" class="grid gap-1.5 grid-cols-5"',
    );
    expect(html("sleep")).toContain(">Ngủ bao lâu?</span>");
    expect(html("sleep")).toContain("grid-cols-4");
    expect(html("pump")).toContain(">Hút bao lâu?</span>");
    expect(html("tummy")).toContain(">Nằm sấp bao lâu?</span>");
    expect(html("tummy")).toContain(">3p</button>");
  });

  it("lights the chip of the length and writes the length between − and +", () => {
    const on = (length: EditLength) =>
      chips(field(length))
        .filter((chip) => chip.on)
        .map((chip) => chip.label);
    expect(on(minutes(15))).toEqual(["15p"]);
    expect(on(minutes(14))).toEqual([]);
    expect(on({ kind: "running", ran: 15 })).toEqual([]);
    const html = (length: EditLength) => renderToStaticMarkup(field(length));
    expect(html(minutes(14))).toContain(">14 phút</span>");
    expect(html(minutes(0))).toContain(">dưới 1 phút</span>");
    expect(html({ kind: "running", ran: 57 })).toContain(
      ">Vẫn đang chạy</span>",
    );
    expect(html({ kind: "unknown" })).toContain(">Chưa rõ</span>");
  });

  it("passes chips and steps on, and turns off what cannot be pressed", () => {
    const onMinutes = vi.fn();
    const onStep = vi.fn(() => false);
    const tree = field(minutes(1), { onMinutes, onStep });
    (chips(tree)[2].onClick as () => void)();
    expect(onMinutes).toHaveBeenCalledWith(15);
    const { minus, plus } = steps(tree);
    expect([minus.label, minus.disabled]).toEqual(["Bớt 1 phút", true]);
    expect([plus.label, plus.disabled]).toEqual(["Thêm 1 phút", false]);
    expect(minus.onStep()).toBe(false);
    plus.onStep();
    expect(onStep.mock.calls).toEqual([[-1], [1]]);
    const off = field({ kind: "unknown" }, { disabled: true });
    expect(chips(off).every((chip) => chip.disabled)).toBe(true);
    expect(steps(off).minus.disabled && steps(off).plus.disabled).toBe(true);
  });
});
