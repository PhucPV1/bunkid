import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { artMark, findElements } from "@/components/ui/testTree";
import type { RunningLog } from "@/lib/rules/timer";
import { ICON_PATHS } from "@/lib/ui/icons";
import { LateButton } from "./LateButton";
import { QuickLogGrid } from "./QuickLogGrid";
import { TimerButtons } from "./TimerButtons";

const leftFeed: RunningLog = {
  id: "l1",
  type: "breast",
  details: { side: "left" },
};

describe("TimerButtons", () => {
  it("shows five 58 px tiles with labels, in spec order", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
    );
    expect(html).toContain(">Bấm giờ</h2>");
    expect(html.match(/<button/g)).toHaveLength(5);
    expect(html.match(/size-\[58px\]/g)).toHaveLength(5);
    const labels = [
      ...html.matchAll(/text-xs leading-4 font-medium text-ink">([^<]+)</g),
    ].map((m) => m[1]);
    expect(labels).toEqual(["Bú trái", "Bú phải", "Ngủ", "Hút sữa", "Nằm sấp"]);
    expect(html).not.toContain("Dừng");
  });

  // Spec 2026-12-24 R9 and R11.
  it("draws each timer's art icon on its tint, in a tile with 20 px corners", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
    );
    expect(html.match(/size-\[58px\][^"]*rounded-\[20px\]/g)).toHaveLength(5);
    expect(html.match(/width="38" height="38"/g)).toHaveLength(5);
    expect(html.split(artMark("feed"))).toHaveLength(3);
    for (const name of ["sleep", "pump", "tummy"] as const)
      expect(html.split(artMark(name)), name).toHaveLength(2);
    expect(html).toContain("rounded-[20px] bg-cat-sleep/15 text-cat-sleep");
    expect(html).toContain("rounded-[20px] bg-cat-pump/15 text-cat-pump");
    expect(html).not.toContain("glass");
    expect(html).not.toContain("ring-");
    expect(html).not.toContain(`d="${ICON_PATHS.moon}"`);
  });

  it("rings a running timer on its tint, and offers to stop it", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[leftFeed]} busy={false} onTimer={() => {}} />,
    );
    expect(html.match(/aria-label="Dừng /g)).toHaveLength(1);
    expect(html).toContain('aria-label="Dừng bú trái"');
    expect(html).toContain(
      "rounded-[20px] bg-cat-feed/15 text-cat-feed ring-[3px] ring-cat-feed/45",
    );
    expect(html.match(/ring-\[3px\]/g)).toHaveLength(1);
    expect(html).not.toContain("text-bg");
    expect(html).toContain('aria-label="Bú phải"');
  });

  it("presses the timer's button, and is disabled while busy", () => {
    const onTimer = vi.fn();
    const buttons = findElements(
      TimerButtons({ running: [], busy: true, onTimer }),
      (el) => el.type === "button",
    );
    expect(buttons).toHaveLength(5);
    expect(buttons.every((b) => b.props.disabled === true)).toBe(true);
    (buttons[2].props.onClick as () => void)();
    expect(onTimer).toHaveBeenCalledWith({ type: "sleep" });
  });
});

// Spec 2026-12-24 (lần 2) R33: both button rows of the home page are tighter,
// so that the "Ghi nhanh" labels clear the tab bar of an installed iPhone.
describe("the spacing of the two button rows", () => {
  it("8 px from the title to the tiles, 4 px from a tile to its label", () => {
    const rows = [
      renderToStaticMarkup(
        <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
      ),
      renderToStaticMarkup(
        <QuickLogGrid onInstant={() => {}} onMore={() => {}} />,
      ),
    ];
    for (const html of rows) {
      expect(html).toMatch(/^<section class="flex flex-col gap-2">/);
      expect(
        html.match(/<button[^>]*class="flex flex-col items-center gap-1 /g),
      ).toHaveLength(5);
      expect(html).not.toContain("gap-1.5");
      expect(html).not.toContain("gap-2.5");
    }
  });
});

describe("TimerButtons next-side hint (spec 2026-11-17 §5.3)", () => {
  it("puts Nên bú on the suggested side only", () => {
    const html = renderToStaticMarkup(
      <TimerButtons
        running={[]}
        busy={false}
        onTimer={() => {}}
        suggestSide="right"
      />,
    );
    expect(html.match(/Nên bú/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Bú phải, nên bú"');
    expect(html).toContain('aria-label="Bú trái"');
    expect(html.match(/<button/g)).toHaveLength(5);
  });

  it("shows no label without a hint", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
    );
    expect(html).not.toContain("Nên bú");
  });
});

// Spec 2026-11-19 §3.4.
describe("QuickLogGrid", () => {
  const html = renderToStaticMarkup(
    <QuickLogGrid onInstant={() => {}} onMore={() => {}} />,
  );

  it("is one row of five 58 px tiles with labels, in spec order", () => {
    expect(html).toContain(">Ghi nhanh</h2>");
    expect(html).toContain('<div class="grid grid-cols-5 gap-1">');
    expect(html.match(/<button/g)).toHaveLength(5);
    expect(html.match(/size-\[58px\][^"]*rounded-\[20px\]/g)).toHaveLength(5);
    const labels = [
      ...html.matchAll(/text-xs leading-4 font-medium text-ink">([^<]+)</g),
    ].map((m) => m[1]);
    expect(labels).toEqual(["Thay tã", "Bú bình", "Thuốc", "Tắm", "Khác"]);
    expect(html).not.toContain("grid-cols-2");
    expect(html).not.toContain("min-h-14");
  });

  // Spec 2026-12-24 R10.
  it("tints the four log tiles with their category colour and draws their art icons", () => {
    for (const token of ["diaper", "bottle", "med"])
      expect(html).toContain(
        `rounded-[20px] bg-cat-${token}/15 text-cat-${token}`,
      );
    // 2026-12-21: Tắm has its own blue, not Thay tã's colour.
    expect(html.match(/bg-cat-diaper\/15 text-cat-diaper/g)).toHaveLength(1);
    expect(html).toContain("rounded-[20px] bg-cat-bath/15 text-cat-bath");
    expect(html).not.toContain("cat-temp");
    for (const name of ["diaper", "bottle", "med", "bath"] as const)
      expect(html.split(artMark(name)), name).toHaveLength(2);
    expect(html.match(/width="38" height="38"/g)).toHaveLength(4);
    for (const icon of ["drop", "bottle", "pill", "bath"] as const)
      expect(html).not.toContain(`d="${ICON_PATHS[icon]}"`);
    expect(html).not.toContain("glass");
    expect(html).not.toContain("rounded-full");
  });

  it("draws Khác as three bold dots on a muted tile", () => {
    expect(html).toContain("rounded-[20px] bg-muted/15 text-ink");
    expect(html).toContain(`d="${ICON_PATHS.more}"`);
    expect(html.match(/stroke-width="3"/g)).toHaveLength(1);
  });

  it("the first four open their sheet, Khác calls onMore with no argument", () => {
    const onInstant = vi.fn();
    const onMore = vi.fn();
    const buttons = findElements(
      QuickLogGrid({ onInstant, onMore }),
      (el) => el.type === "button",
    );
    expect(buttons).toHaveLength(5);
    for (const button of buttons.slice(0, 4))
      (button.props.onClick as () => void)();
    expect(onInstant.mock.calls).toEqual([
      ["diaper"],
      ["bottle"],
      ["medicine"],
      ["bath"],
    ]);
    expect(onMore).not.toHaveBeenCalled();
    (buttons[4].props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onMore.mock.calls).toEqual([[]]);
  });
});

// Spec 2026-12-13 R31, R32.
describe("TimerButtons 'Ghi sau' button", () => {
  it("puts 'Quên bấm? Ghi sau' on the title row when given onLate", () => {
    const html = renderToStaticMarkup(
      <TimerButtons
        running={[]}
        busy={false}
        onTimer={() => {}}
        onLate={() => {}}
      />,
    );
    const row = html.match(
      /<div class="flex items-center justify-between gap-3"><h2[^>]*>Bấm giờ<\/h2><button type="button" class="([^"]*)"><svg width="16" height="16"[^>]*><path d="([^"]*)"><\/path><\/svg>Quên bấm\? Ghi sau<\/button><\/div>/,
    );
    expect(row).not.toBeNull();
    for (const part of [
      "min-h-11",
      "rounded-full",
      "glass",
      "px-3.5",
      "text-sm font-semibold",
      "text-accent-text",
    ])
      expect(row?.[1]).toContain(part);
    // Measured 2026-12-13: accent text on the accent tint is 4.22:1 on the rose
    // page and 4.27:1 on peach; on glass it is at least 5.5:1 in every theme.
    expect(row?.[1]).not.toContain("bg-accent-tint");
    expect(row?.[2]).toBe(ICON_PATHS.clock);
    expect(html.match(/<button/g)).toHaveLength(6);
  });

  it("hands onLate to the button, which calls it with no argument", () => {
    const onLate = vi.fn();
    const [late] = findElements(
      TimerButtons({ running: [], busy: false, onTimer: () => {}, onLate }),
      (el) => el.type === LateButton,
    );
    expect(late.props.onClick).toBe(onLate);
    const [button] = findElements(
      LateButton({ onClick: onLate }),
      (el) => el.type === "button",
    );
    (button.props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onLate).toHaveBeenCalledExactlyOnceWith();
  });

  it("keeps the plain title without onLate", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
    );
    expect(html).toMatch(
      /^<section class="flex flex-col gap-2"><h2 class="[^"]*">Bấm giờ<\/h2><div class="grid grid-cols-5 gap-1">/,
    );
    expect(html).not.toContain("Ghi sau");
  });
});
