import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { artMark, findElements } from "@/components/ui/testTree";
import type { RunningLog } from "@/lib/rules/timer";
import { ICON_PATHS } from "@/lib/ui/icons";
import { ForgotLink } from "./LateButton";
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

  // Spec 2026-12-24 (lần 2) R71 (T18).
  it("writes Dừng in bold under the running timer; the name is still read out", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[leftFeed]} busy={false} onTimer={() => {}} />,
    );
    const labels = [
      ...html.matchAll(
        /<span class="text-xs leading-4 (font-[a-z]+) text-ink">([^<]+)</g,
      ),
    ].map((m) => [m[2], m[1]]);
    expect(labels).toEqual([
      ["Dừng", "font-bold"],
      ["Bú phải", "font-medium"],
      ["Ngủ", "font-medium"],
      ["Hút sữa", "font-medium"],
      ["Nằm sấp", "font-medium"],
    ]);
    expect(html).not.toContain(">Bú trái<");
    expect(html).toContain('aria-label="Dừng bú trái"');
    expect(html.match(/<button/g)).toHaveLength(5);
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

// Spec 2026-12-30 R30 (T9): where the phase of Ăn dặm is open the row has six
// smaller tiles with Ăn dặm third; anywhere else it is the row pinned above.
describe("QuickLogGrid and the phase of Ăn dặm", () => {
  const labelsOf = (html: string) =>
    [...html.matchAll(/text-xs leading-4 font-medium text-ink">([^<]+)</g)].map(
      (m) => m[1],
    );

  it("B4a G1: without `solids`, and with it false, the row is the five 58 px tiles", () => {
    const plain = renderToStaticMarkup(
      <QuickLogGrid onInstant={() => {}} onMore={() => {}} />,
    );
    const off = renderToStaticMarkup(
      <QuickLogGrid solids={false} onInstant={() => {}} onMore={() => {}} />,
    );
    expect(off).toBe(plain);
    expect(plain).toContain('<div class="grid grid-cols-5 gap-1">');
    expect(plain.match(/<button/g)).toHaveLength(5);
    expect(plain.match(/size-\[58px\][^"]*rounded-\[20px\]/g)).toHaveLength(5);
    expect(labelsOf(plain)).toEqual([
      "Thay tã",
      "Bú bình",
      "Thuốc",
      "Tắm",
      "Khác",
    ]);
    expect(plain).not.toContain("Ăn dặm");
    expect(plain).not.toContain("size-[52px]");
  });

  it("B4a C1: with `solids` the row is six 52 px tiles with 18 px corners and 34 px art, Ăn dặm third in its orange", () => {
    const html = renderToStaticMarkup(
      <QuickLogGrid solids onInstant={() => {}} onMore={() => {}} />,
    );
    expect(html).toContain(">Ghi nhanh</h2>");
    expect(html).toContain('<div class="grid grid-cols-6 gap-1">');
    expect(html).not.toContain("grid-cols-5");
    expect(html.match(/<button/g)).toHaveLength(6);
    expect(labelsOf(html)).toEqual([
      "Thay tã",
      "Bú bình",
      "Ăn dặm",
      "Thuốc",
      "Tắm",
      "Khác",
    ]);
    expect(html.match(/size-\[52px\][^"]*rounded-\[18px\]/g)).toHaveLength(6);
    expect(html).not.toContain("size-[58px]");
    expect(html).not.toContain("rounded-[20px]");
    expect(html.match(/width="34" height="34"/g)).toHaveLength(5);
    expect(html).not.toContain('width="38"');
    const tiles = html.split("<button").slice(1);
    expect(tiles[2]).toContain(
      "rounded-[18px] bg-cat-solids/15 text-cat-solids",
    );
    expect(tiles[2]).toContain(artMark("solids"));
    expect(html.match(/bg-cat-solids\/15/g)).toHaveLength(1);
    for (const name of ["diaper", "bottle", "med", "bath"] as const)
      expect(html.split(artMark(name)), name).toHaveLength(2);
    // Khác keeps its three bold dots at 24 px, on the smaller tile.
    expect(tiles[5]).toContain("rounded-[18px] bg-muted/15 text-ink");
    expect(tiles[5]).toContain(`d="${ICON_PATHS.more}"`);
    expect(tiles[5]).toContain('width="24" height="24"');
    // The spacing of the row is the one of the five tiles (R33 of lần 2).
    expect(html).toMatch(/^<section class="flex flex-col gap-2">/);
    expect(
      html.match(/<button[^>]*class="flex flex-col items-center gap-1 /g),
    ).toHaveLength(6);
  });

  it("B4a C2: with `solids` the first five open their sheet, Ăn dặm third, and Khác calls onMore with no argument", () => {
    const onInstant = vi.fn();
    const onMore = vi.fn();
    const buttons = findElements(
      QuickLogGrid({ onInstant, onMore, solids: true }),
      (el) => el.type === "button",
    );
    expect(buttons).toHaveLength(6);
    for (const button of buttons)
      (button.props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onInstant.mock.calls).toEqual([
      ["diaper"],
      ["bottle"],
      ["solids"],
      ["medicine"],
      ["bath"],
    ]);
    expect(onMore.mock.calls).toEqual([[]]);
  });
});

// Spec 2026-12-24 (lần 2) R25: one text button beside the "Bấm giờ" title.
// Its words and what it opens are the caller's.
describe("TimerButtons 'Quên…' text button", () => {
  const forgot = { label: "Quên dừng?", onClick: () => {} };

  it("puts a 13 px accent text button with a 15 px clock on the title row", () => {
    const html = renderToStaticMarkup(
      <TimerButtons
        running={[]}
        busy={false}
        onTimer={() => {}}
        forgot={forgot}
      />,
    );
    const row = html.match(
      /<div class="flex items-center justify-between gap-3"><h2[^>]*>Bấm giờ<\/h2><button type="button" class="([^"]*)"><svg width="15" height="15"[^>]*><path d="([^"]*)"><\/path><\/svg>Quên dừng\?<\/button><\/div>/,
    );
    expect(row).not.toBeNull();
    for (const part of [
      "text-[13px] leading-[18px] font-semibold",
      "whitespace-nowrap",
      "text-accent-text",
      // 18 px in the row, 44 px to press: the hit area reaches 10 px up, as
      // far as the gap above goes, and 16 px down, where it lies over the
      // top 8 px of two tiles and wins there (z-10).
      "relative z-10",
      "after:absolute after:inset-x-0 after:-top-2.5 after:-bottom-4",
    ])
      expect(row?.[1]).toContain(part);
    // No height or margin of its own: the row stays as tall as its title.
    for (const part of ["min-h-", "-my-", "py-"])
      expect(row?.[1]).not.toContain(part);
    // A text button, not the glass pill of the "+" sheet.
    for (const part of ["glass", "rounded-full", "bg-"])
      expect(row?.[1]).not.toContain(part);
    expect(row?.[2]).toBe(ICON_PATHS.clock);
    expect(html.match(/<button/g)).toHaveLength(6);
    expect(html).not.toContain("Ghi sau");
  });

  it("shows the caller's words: Quên bấm? when no timer is on the card", () => {
    const html = renderToStaticMarkup(
      <TimerButtons
        running={[]}
        busy={false}
        onTimer={() => {}}
        forgot={{ label: "Quên bấm?", onClick: () => {} }}
      />,
    );
    expect(html).toContain("</svg>Quên bấm?</button></div>");
    expect(html).not.toContain("Quên dừng?");
  });

  it("hands the button its handler, which is called with no argument", () => {
    const onClick = vi.fn();
    const [link] = findElements(
      TimerButtons({
        running: [],
        busy: false,
        onTimer: () => {},
        forgot: { label: "Quên dừng?", onClick, disabled: true },
      }),
      (el) => el.type === ForgotLink,
    );
    expect(link.props.label).toBe("Quên dừng?");
    expect(link.props.onClick).toBe(onClick);
    expect(link.props.disabled).toBe(true);
    const [button] = findElements(
      ForgotLink({ label: "Quên dừng?", onClick }),
      (el) => el.type === "button",
    );
    (button.props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onClick).toHaveBeenCalledExactlyOnceWith();
  });

  it("can be disabled, and is then drawn at half strength", () => {
    const tag = (disabled: boolean) =>
      /<button[^>]*>(?=<svg width="15")/.exec(
        renderToStaticMarkup(
          <ForgotLink
            label="Quên dừng?"
            onClick={() => {}}
            disabled={disabled}
          />,
        ),
      )?.[0] ?? "";
    expect(tag(true)).toContain('disabled=""');
    expect(tag(true)).toContain("disabled:opacity-50");
    expect(tag(false)).not.toContain('disabled=""');
  });

  it("keeps the plain title without it", () => {
    const html = renderToStaticMarkup(
      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
    );
    expect(html).toMatch(
      /^<section class="flex flex-col gap-2"><h2 class="[^"]*">Bấm giờ<\/h2><div class="grid grid-cols-5 gap-1">/,
    );
    expect(html).not.toContain("Quên");
  });
});
