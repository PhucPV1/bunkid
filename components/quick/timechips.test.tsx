import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "@/components/ui/testTree";
import type { TimeChip } from "@/lib/rules/timeChips";
import { openMoment } from "@/lib/rules/typedTime";
import { ClockInput } from "./ClockInput";
import { DayLine } from "./DayLine";
import { TimeChips } from "./TimeChips";

const noop = () => {};
const OPENED = openMoment(new Date("2026-11-14T00:20:30+07:00"));
type Props = ComponentProps<typeof TimeChips>;
const props = (chip: TimeChip, over: Partial<Props> = {}): Props => ({
  chip,
  custom: OPENED,
  onChip: noop,
  onCustom: noop,
  ...over,
});
const render = (chip: TimeChip) =>
  renderToStaticMarkup(<TimeChips {...props(chip)} />);

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-14T00:21:00+07:00"));
});
afterEach(() => {
  vi.useRealTimers();
});

describe("TimeChips", () => {
  it("shows all four choices as equal segments, nothing to scroll", () => {
    const html = render("now");
    expect(html).toContain(">Lúc nào?</span>");
    expect(html).toContain('role="group" aria-label="Lúc nào?"');
    expect(html).toContain("grid-template-columns:repeat(4, minmax(0, 1fr))");
    expect(html.match(/<button/g)).toHaveLength(4);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Bây giờ<\/button>/);
    expect(html).toContain(">5p trước</button>");
    expect(html).toContain(">15p trước</button>");
    expect(html).toContain(">Giờ khác</button>");
    expect(html).not.toContain("overflow-x-auto");
    expect(html).not.toContain("<input");
  });

  // Spec 2026-12-27 R20.
  it("Giờ khác opens a time of day, with its day on a small line", () => {
    const html = render("custom");
    expect(html).toMatch(/aria-pressed="true"[^>]*>Giờ khác<\/button>/);
    expect(html).not.toContain("datetime-local");
    expect(html).toMatch(/type="time" aria-label="Chọn giờ"[^>]*value="00:20"/);
    expect(html.indexOf('type="time"')).toBeLessThan(
      html.indexOf(">Ngày: Hôm nay, 14/11</span>"),
    );
    expect(html).toMatch(
      /type="date" aria-label="Đổi ngày"[^>]*value="2026-11-14"/,
    );
  });

  it("a time before midnight is yesterday; a day picked by hand keeps the time", () => {
    const onCustom = vi.fn();
    const tree = TimeChips(props("custom", { onCustom }));
    const find = <T,>(type: unknown) =>
      findElements(tree, (el) => el.type === type)[0].props as unknown as T;
    find<ComponentProps<typeof ClockInput>>(ClockInput).onChange("23:50");
    find<ComponentProps<typeof DayLine>>(DayLine).onPick("2026-11-12");
    find<ComponentProps<typeof ClockInput>>(ClockInput).onChange("");
    expect(onCustom.mock.calls.map(([moment]) => moment.text)).toEqual([
      "2026-11-13T23:50",
      "2026-11-12T00:20",
      "",
    ]);
  });
});
