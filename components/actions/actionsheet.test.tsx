import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LateButton } from "@/components/home/LateButton";
import { artMark, findElements, hostElements } from "@/components/ui/testTree";
import { QUICK_ACTIONS } from "@/lib/rules/quickActions";
import type { RunningLog } from "@/lib/rules/timer";
import { ICON_PATHS } from "@/lib/ui/icons";
import { ActionSheetView, QuickActionGrid } from "./ActionSheet";

const leftFeed: RunningLog = {
  id: "l1",
  type: "breast",
  details: { side: "left" },
};
const sectionsOf = (html: string) => html.split("<section").slice(1);
const titlesOf = (html: string) =>
  [...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((m) => m[1]);

describe("QuickActionGrid", () => {
  const html = renderToStaticMarkup(
    <QuickActionGrid running={[]} onPick={() => {}} />,
  );

  it("draws three titled groups: Khác (5 tiles) and Ghi nhanh (4) as 4-column grids of 84 px tiles", () => {
    const titles = [...html.matchAll(/<h3 class="([^"]*)">([^<]+)<\/h3>/g)];
    // Spec 2026-11-19 §5.4: the most used group sits lowest, near the thumb.
    expect(titles.map((m) => m[2])).toEqual(["Khác", "Ghi nhanh", "Bấm giờ"]);
    expect(titles[0][1]).toBe(
      "text-[13px] leading-[18px] font-semibold text-muted",
    );
    const [other, quick, timers] = sectionsOf(html);
    // Spec 2026-11-26 §3.3: Triệu chứng is the fifth tile of Khác, on a second row.
    for (const [part, count] of [
      [other, 5],
      [quick, 4],
    ] as const) {
      expect(part).toContain('<div class="grid grid-cols-4 gap-2">');
      expect(part.match(/<button/g)).toHaveLength(count);
      expect(part.match(/h-\[84px\][^"]*rounded-\[20px\]/g)).toHaveLength(
        count,
      );
      expect(part.match(/size-\[38px\]/g)).toHaveLength(count);
      // Spec 2026-12-24 R12: the art icon, 24 px in the 38 px chip.
      expect(part.match(/width="24" height="24"/g)).toHaveLength(count);
      expect(part).not.toContain('stroke="currentColor"');
      expect(part).not.toContain("size-[58px]");
    }
    expect(other).toContain("bg-cat-med/15 text-cat-med");
    expect(other).toContain(artMark("symptom"));
    expect(other.indexOf(">Triệu chứng</span>")).toBeLessThan(
      other.indexOf(">Ăn dặm</span>"),
    );
    expect(timers).not.toContain("h-[84px]");
    expect(html).toContain("bg-cat-diaper/15 text-cat-diaper");
    for (const name of ["diaper", "solids", "water", "bath", "note"] as const)
      expect(html, name).toContain(artMark(name));
    for (const icon of ["drop", "bowl", "glass", "bath", "doc"] as const)
      expect(html).not.toContain(`d="${ICON_PATHS[icon]}"`);
  });

  // Spec 2026-12-30 R26.
  it("A1 C9: the Ăn dặm tile wears the orange of Ăn dặm", () => {
    const tiles = html
      .split("<button")
      .filter((part) => part.includes(">Ăn dặm</span>"));
    expect(tiles).toHaveLength(1);
    expect(tiles[0]).toContain("bg-cat-solids/15 text-cat-solids");
    expect(tiles[0]).not.toContain("bg-cat-bottle/15");
  });

  // Spec 2026-11-19 §5.4.
  it("draws Bấm giờ as one row of five 58 px round buttons, like the home page", () => {
    const timers = sectionsOf(html)[2];
    expect(timers).toContain('<div class="grid grid-cols-5 gap-1">');
    expect(timers.match(/<button/g)).toHaveLength(5);
    expect(timers.match(/size-\[58px\]/g)).toHaveLength(5);
    // Spec 2026-12-24 R12: round here, the art icon on its tint.
    expect(timers.match(/width="38" height="38"/g)).toHaveLength(5);
    expect(timers).not.toContain('stroke="currentColor"');
    const labels = [
      ...timers.matchAll(
        /text-xs leading-4 font-medium whitespace-nowrap text-ink">([^<]+)</g,
      ),
    ].map((m) => m[1]);
    expect(labels).toEqual(["Bú trái", "Bú phải", "Ngủ", "Hút sữa", "Nằm sấp"]);
    expect(timers).toContain("rounded-full bg-cat-feed/15 text-cat-feed");
    expect(timers).toContain("rounded-full bg-cat-sleep/15 text-cat-sleep");
    expect(timers).not.toContain("glass");
    expect(timers).not.toContain("ring-");
    for (const name of ["feed", "sleep", "pump", "tummy"] as const)
      expect(timers, name).toContain(artMark(name));
    expect(html).not.toContain("Dừng");
  });

  // Spec 2026-11-19 §5.4: "Uống nước" used to wrap at 375 px.
  it("keeps every label on one line", () => {
    expect(
      html.match(
        /<span class="[^"]*\bwhitespace-nowrap\b[^"]*">[^<]+<\/span><\/button>/g,
      ),
    ).toHaveLength(14);
    // Spec 2026-11-26 §3.3: tile labels are 11 px, so "Triệu chứng" keeps clear
    // of the tile's edge at 375 px; the timer row keeps 12 px.
    expect(html).toContain(
      '<span class="text-center text-[11px] leading-4 font-semibold whitespace-nowrap">Uống nước</span>',
    );
    expect(html).toContain(
      '<span class="text-center text-[11px] leading-4 font-semibold whitespace-nowrap">Triệu chứng</span>',
    );
    expect(
      html.match(
        /text-center text-\[11px\] leading-4 font-semibold whitespace-nowrap/g,
      ),
    ).toHaveLength(9);
    expect(
      html.match(/text-xs leading-4 font-medium whitespace-nowrap/g),
    ).toHaveLength(5);
    for (const action of QUICK_ACTIONS)
      expect(html).toContain(`>${action.label}</span>`);
  });

  it("timer buttons carry no clock badge: the group title says it", () => {
    expect(html).not.toContain(`d="${ICON_PATHS.clock}"`);
    expect(html).not.toContain("bấm giờ");
  });

  // Spec 2026-12-24 (lần 2) R71 (T18): the label is "Dừng"; the name of
  // the timer is read out.
  it("a running timer rings its circle and reads Dừng in bold; Dừng … is read out", () => {
    const running = renderToStaticMarkup(
      <QuickActionGrid running={[leftFeed]} onPick={() => {}} />,
    );
    expect(running.match(/aria-label="Dừng /g)).toHaveLength(1);
    expect(running).toContain('aria-label="Dừng bú trái"');
    expect(running).toContain('aria-label="Bú phải"');
    expect(running).toContain(
      "rounded-full bg-cat-feed/15 text-cat-feed ring-[3px] ring-cat-feed/45",
    );
    expect(running.match(/ring-\[3px\]/g)).toHaveLength(1);
    expect(running).toContain(
      '<span class="text-xs leading-4 font-bold whitespace-nowrap text-ink">Dừng</span>',
    );
    expect(running).not.toContain(">Bú trái<");
    expect(running.match(/>Dừng</g)).toHaveLength(1);
    expect(running.match(/font-bold whitespace-nowrap text-ink/g)).toHaveLength(
      1,
    );
    expect(running).toContain(
      'font-medium whitespace-nowrap text-ink">Bú phải</span>',
    );
    // The old outlined 84 px tile is gone.
    expect(running).not.toContain("border-2 border-accent-text");
  });

  it("reports the picked action", () => {
    const onPick = vi.fn();
    const buttons = hostElements(
      QuickActionGrid({ running: [], onPick }),
      "button",
    );
    expect(buttons).toHaveLength(14);
    // Buttons follow the sheet's group order; QUICK_ACTIONS keeps its own.
    (buttons[6].props.onClick as () => void)();
    expect(onPick).toHaveBeenCalledWith(QUICK_ACTIONS[6]);
    expect(QUICK_ACTIONS[6].label).toBe("Thay tã");
    (buttons[4].props.onClick as () => void)();
    expect(onPick).toHaveBeenLastCalledWith(QUICK_ACTIONS[13]);
    expect(QUICK_ACTIONS[13]).toMatchObject({ instant: "note" });
    (buttons[9].props.onClick as () => void)();
    expect(onPick).toHaveBeenLastCalledWith(QUICK_ACTIONS[0]);
    expect(QUICK_ACTIONS[0].label).toBe("Bú trái");
    (buttons[0].props.onClick as () => void)();
    expect(onPick).toHaveBeenLastCalledWith(QUICK_ACTIONS[9]);
    expect(QUICK_ACTIONS[9]).toMatchObject({ instant: "symptom" });
  });
});

// Spec 2026-11-19 §5.4.
describe("QuickActionGrid groups", () => {
  it("draws only the groups asked for", () => {
    const html = renderToStaticMarkup(
      <QuickActionGrid running={[]} onPick={() => {}} groups={["other"]} />,
    );
    expect(titlesOf(html)).toEqual(["Khác"]);
    expect(html.match(/<button/g)).toHaveLength(5);
    for (const label of [
      "Triệu chứng",
      "Nhiệt độ",
      "Ăn dặm",
      "Uống nước",
      "Ghi chú",
    ])
      expect(html).toContain(`>${label}</span>`);
    expect(html).not.toContain("Thay tã");
    expect(html).not.toContain("Bú trái");
  });

  it("keeps the sheet's own order whatever order is asked for", () => {
    const html = renderToStaticMarkup(
      <QuickActionGrid
        running={[]}
        onPick={() => {}}
        groups={["timer", "other"]}
      />,
    );
    expect(titlesOf(html)).toEqual(["Khác", "Bấm giờ"]);
    expect(html.match(/<button/g)).toHaveLength(10);
  });

  it("reports a pick from a filtered sheet", () => {
    const onPick = vi.fn();
    const buttons = hostElements(
      QuickActionGrid({ running: [], onPick, groups: ["other"] }),
      "button",
    );
    expect(buttons).toHaveLength(5);
    (buttons[2].props.onClick as () => void)();
    expect(onPick).toHaveBeenCalledWith(QUICK_ACTIONS[11]);
    expect(QUICK_ACTIONS[11].label).toBe("Ăn dặm");
  });
});

// Spec 2026-12-30 R6, R31, R32 (T9): where the phase of Ăn dặm is open, Ăn dặm
// is a tile of "Ghi nhanh", which then has five tiles on two rows.
describe("QuickActionGrid and the phase of Ăn dặm", () => {
  const tileLabels = (html: string) =>
    [...html.matchAll(/font-semibold whitespace-nowrap">([^<]+)<\/span>/g)].map(
      (m) => m[1],
    );

  it("B4a G3: without `weaningOpen`, and with it false, Ăn dặm is the third tile of Khác", () => {
    const plain = renderToStaticMarkup(
      <QuickActionGrid running={[]} onPick={() => {}} />,
    );
    const off = renderToStaticMarkup(
      <QuickActionGrid running={[]} onPick={() => {}} weaningOpen={false} />,
    );
    expect(off).toBe(plain);
    const [other, quick] = sectionsOf(plain);
    expect(tileLabels(other)).toEqual([
      "Triệu chứng",
      "Nhiệt độ",
      "Ăn dặm",
      "Uống nước",
      "Ghi chú",
    ]);
    expect(tileLabels(quick)).toEqual(["Bú bình", "Thay tã", "Thuốc", "Tắm"]);
  });

  it("B4a C7: with `weaningOpen`, Ghi nhanh has five tiles with Ăn dặm third and Khác has five others", () => {
    const html = renderToStaticMarkup(
      <QuickActionGrid running={[]} onPick={() => {}} weaningOpen />,
    );
    expect(titlesOf(html)).toEqual(["Khác", "Ghi nhanh", "Bấm giờ"]);
    const [other, quick, timers] = sectionsOf(html);
    // Five tiles in the same four columns: the fifth starts a second row.
    expect(quick).toContain('<div class="grid grid-cols-4 gap-2">');
    expect(quick.match(/<button/g)).toHaveLength(5);
    expect(tileLabels(quick)).toEqual([
      "Bú bình",
      "Thay tã",
      "Ăn dặm",
      "Thuốc",
      "Tắm",
    ]);
    expect(other).toContain('<div class="grid grid-cols-4 gap-2">');
    expect(other.match(/<button/g)).toHaveLength(5);
    expect(tileLabels(other)).toEqual([
      "Triệu chứng",
      "Phản ứng",
      "Nhiệt độ",
      "Uống nước",
      "Ghi chú",
    ]);
    expect(other).not.toContain("Ăn dặm");
    const solids = quick.split("<button")[3];
    expect(solids).toContain(">Ăn dặm</span>");
    expect(solids).toMatch(/h-\[84px\][^"]*rounded-\[20px\]/);
    expect(solids).toContain("rounded-full bg-cat-solids/15 text-cat-solids");
    expect(solids).toContain(artMark("solids"));
    // The timers and the count of tiles are as before.
    expect(timers.match(/<button/g)).toHaveLength(5);
    expect(html.match(/<button/g)).toHaveLength(15);
    expect(html.match(/>Ăn dặm<\/span>/g)).toHaveLength(1);
  });

  it("B4a C8: with `weaningOpen`, the third tile of Ghi nhanh reports the Ăn dặm action", () => {
    const onPick = vi.fn();
    const sections = hostElements(
      QuickActionGrid({ running: [], onPick, weaningOpen: true }),
      "section",
    );
    expect(sections).toHaveLength(3);
    const tiles = hostElements(sections[1], "button");
    expect(tiles).toHaveLength(5);
    (tiles[2].props.onClick as () => void)();
    expect(onPick).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        key: "solids",
        kind: "instant",
        instant: "solids",
      }),
    );
  });

  it("B4a C9: with `weaningOpen`, a sheet of Khác alone has five tiles and no Ăn dặm", () => {
    const html = renderToStaticMarkup(
      <QuickActionGrid
        running={[]}
        onPick={() => {}}
        weaningOpen
        groups={["other"]}
      />,
    );
    expect(titlesOf(html)).toEqual(["Khác"]);
    expect(html.match(/<button/g)).toHaveLength(5);
    expect(tileLabels(html)).toEqual([
      "Triệu chứng",
      "Phản ứng",
      "Nhiệt độ",
      "Uống nước",
      "Ghi chú",
    ]);
    expect(html).not.toContain("Ăn dặm");
  });

  // Spec 2026-12-30 R61, R107 (T9).
  it("E1/C6: with `weaningOpen`, the second tile of Khác is Phản ứng in the orange of Ăn dặm and reports its own kind of action; without, it is not there", () => {
    const onPick = vi.fn();
    const grid = (weaningOpen?: true) =>
      QuickActionGrid({ running: [], onPick, weaningOpen });
    const [other] = sectionsOf(renderToStaticMarkup(grid(true)));
    expect(tileLabels(other)).toHaveLength(5);
    const tile = other.split("<button")[2];
    expect(tile).toContain(">Phản ứng</span>");
    expect(tile).toContain("rounded-full bg-cat-solids/15 text-cat-solids");
    expect(tile).toContain(artMark("symptom"));
    const [section] = hostElements(grid(true), "section");
    (hostElements(section, "button")[1].props.onClick as () => void)();
    expect(onPick).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ key: "reaction", kind: "reaction" }),
    );
    expect(renderToStaticMarkup(grid())).not.toContain("Phản ứng");
  });
});

describe("ActionSheetView", () => {
  it("is a floating sheet titled for the baby, without the old clock legend", () => {
    const html = renderToStaticMarkup(
      <ActionSheetView
        open
        babyName="Bun"
        running={[]}
        onClose={() => {}}
        onPick={() => {}}
      />,
    );
    expect(html).toContain(">Ghi lại cho Bun</h2>");
    expect(html).toContain("rounded-[34px]");
    expect(html).not.toContain("data-sheet-handle");
    expect(html).not.toContain("= bấm giờ");
    expect(titlesOf(html)).toEqual(["Khác", "Ghi nhanh", "Bấm giờ"]);
  });

  // Spec 2026-11-19 §5.4: what the home page's "Khác" button opens.
  it("draws only the groups it is given, under the same title", () => {
    const html = renderToStaticMarkup(
      <ActionSheetView
        open
        babyName="Bun"
        running={[]}
        groups={["other"]}
        onClose={() => {}}
        onPick={() => {}}
      />,
    );
    expect(html).toContain(">Ghi lại cho Bun</h2>");
    expect(titlesOf(html)).toEqual(["Khác"]);
  });
});

describe("QuickActionGrid next-side hint (spec 2026-11-17 §5.3)", () => {
  it("puts Nên bú on the suggested breast button and reads it out", () => {
    const html = renderToStaticMarkup(
      <QuickActionGrid running={[]} onPick={() => {}} suggestSide="left" />,
    );
    expect(html.match(/Nên bú/g)).toHaveLength(1);
    const [other, quick, timers] = sectionsOf(html);
    expect(timers).toMatch(/Nên bú<\/span>.*Bú trái/s);
    expect(other + quick).not.toContain("Nên bú");
    expect(html).toContain('aria-label="Bú trái, nên bú"');
    expect(html).toContain('aria-label="Bú phải"');
    expect(html.match(/<button/g)).toHaveLength(14);
  });

  it("shows no label without a hint", () => {
    const html = renderToStaticMarkup(
      <QuickActionGrid running={[]} onPick={() => {}} />,
    );
    expect(html).not.toContain("Nên bú");
  });
});

// Spec 2026-12-13 R34.
describe("the 'Ghi sau' button of the + sheet", () => {
  const view = (over: { onLate?: () => void; groups?: ["other"] }) =>
    renderToStaticMarkup(
      <ActionSheetView
        open
        babyName="Bun"
        running={[]}
        onClose={() => {}}
        onPick={() => {}}
        {...over}
      />,
    );

  it("sits beside the Bấm giờ title when given onLate", () => {
    const html = view({ onLate: () => {} });
    expect(titlesOf(html)).toEqual(["Khác", "Ghi nhanh", "Bấm giờ"]);
    const [other, quick, timers] = sectionsOf(html);
    expect(timers).toMatch(
      /<div class="flex items-center justify-between gap-3"><h3 class="text-\[13px\] leading-\[18px\] font-semibold text-muted">Bấm giờ<\/h3><button type="button" class="[^"]*min-h-11[^"]*">.*Quên bấm\? Ghi sau<\/button><\/div>/,
    );
    expect(other).not.toContain("Ghi sau");
    expect(quick).not.toContain("Ghi sau");
    // The five timer buttons and the new one.
    expect(timers.match(/<button/g)).toHaveLength(6);
  });

  it("is absent without onLate, and when only Khác is drawn", () => {
    expect(view({})).not.toContain("Ghi sau");
    const onlyOther = view({ onLate: () => {}, groups: ["other"] });
    expect(titlesOf(onlyOther)).toEqual(["Khác"]);
    expect(onlyOther).not.toContain("Ghi sau");
  });

  it("hands onLate to the button", () => {
    const onLate = vi.fn();
    const [late] = findElements(
      QuickActionGrid({ running: [], onPick: () => {}, onLate }),
      (el) => el.type === LateButton,
    );
    expect(late.props.onClick).toBe(onLate);
  });
});
