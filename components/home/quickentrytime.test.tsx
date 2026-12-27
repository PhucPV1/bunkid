import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClockInput } from "@/components/quick/ClockInput";
import { TimeChips } from "@/components/quick/TimeChips";
import type { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import { QuickEntrySheet } from "./QuickEntrySheet";

const add = vi.hoisted(() => vi.fn());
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

// 20 minutes past midnight.
const NOW = new Date("2026-12-27T00:20:40+07:00");

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  seen.sheet = null;
  add.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const render = () => {
  keptState.rewind();
  return renderToStaticMarkup(
    <QuickEntrySheet type="bath" babyId="b" userId="u1" onClose={() => {}} />,
  );
};
const chips = () =>
  findElements(seen.sheet?.children, (el) => el.type === TimeChips)[0]
    .props as unknown as ComponentProps<typeof TimeChips>;
const typeTime = (time: string) =>
  (
    findElements(TimeChips(chips()), (el) => el.type === ClockInput)[0]
      .props as unknown as ComponentProps<typeof ClockInput>
  ).onChange(time);
const pressSave = () => {
  const [form] = hostElements(seen.sheet?.children, "form");
  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
};
const alertOf = (html: string) =>
  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;

// Spec 2026-12-27 R20.
describe("QuickEntrySheet: Giờ khác", () => {
  it("something from before midnight is saved on the day before", () => {
    render();
    chips().onChip("custom");
    expect(render()).toContain(">Ngày: Hôm nay, 27/12</span>");
    typeTime("23:45");
    expect(render()).toContain(">Ngày: Hôm qua, 26/12</span>");
    pressSave();
    expect(add).toHaveBeenCalledOnce();
    expect(add.mock.calls[0][0]).toEqual({
      type: "bath",
      details: {},
      at: new Date("2026-12-26T23:45:00+07:00"),
    });
  });

  it("a few minutes ahead of now is still refused, and so is an empty time", () => {
    render();
    chips().onChip("custom");
    render();
    typeTime("00:40");
    render();
    pressSave();
    expect(alertOf(render())).toBe("Giờ ghi không được ở tương lai");
    typeTime("");
    render();
    pressSave();
    expect(alertOf(render())).toBe("Chọn giờ hợp lệ");
    expect(add).not.toHaveBeenCalled();
  });
});
