import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements } from "@/components/ui/testTree";
import { ICON_PATHS } from "@/lib/ui/icons";
import { DayLine } from "./DayLine";

const NOW = new Date("2026-12-27T10:24:00+07:00");

// Spec 2026-12-27 R12.
describe("DayLine", () => {
  it("is a small muted line; Đổi ngày is a text button over the phone's own calendar", () => {
    const html = renderToStaticMarkup(
      <DayLine day="2026-12-26" now={NOW} onPick={() => {}} />,
    );
    expect(html).toContain(">Ngày: Hôm qua, 26/12</span>");
    expect(html).toMatch(/text-\[15px\][^"]*text-muted[^"]*">Ngày: /);
    expect(html).toContain(`d="${ICON_PATHS.calendar}"`);
    expect(html).toMatch(
      /<label class="relative [^"]*min-h-11[^"]*text-accent-text/,
    );
    expect(html).toContain("Đổi ngày<input");
    expect(html).toMatch(
      /<input type="date" aria-label="Đổi ngày" max="2026-12-27"[^>]*opacity-0[^>]*value="2026-12-26"\/>/,
    );
  });

  it("takes a day up to today, and ignores an emptied calendar", () => {
    const onPick = vi.fn();
    const [input] = hostElements(
      DayLine({ day: "2026-12-26", now: NOW, onPick }),
      "input",
    );
    const change = (value: string) =>
      (input.props.onChange as (event: unknown) => void)({ target: { value } });
    change("2026-12-27");
    change("2026-12-28");
    change("");
    change("2026-12-20");
    expect(onPick.mock.calls).toEqual([["2026-12-27"], ["2026-12-20"]]);
  });
});
