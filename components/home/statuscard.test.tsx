import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PendingMark } from "@/components/sync/PendingMark";
import { artMark } from "@/components/ui/testTree";
import type { AwakeState } from "@/lib/rules/awake";
import type { HeroState } from "@/lib/rules/hero";
import type { StatusTile } from "@/lib/rules/status";
import type { LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { StatusCardView } from "./StatusCard";

const NOW = new Date("2026-11-14T05:00:00Z"); // 12:00 giờ VN
const row = (over: Partial<LogRow>): LogRow =>
  ({
    id: "l1",
    baby_id: "b1",
    type: "breast",
    started_at: "2026-11-14T04:30:00.000Z",
    ended_at: null,
    details: { side: "left" },
    note: null,
    created_by: "u1",
    created_at: "2026-11-14T04:30:00.000Z",
    updated_at: "2026-11-14T04:30:00.000Z",
    ...over,
  }) as LogRow;
const TILES: StatusTile[] = [
  { label: "Cữ bú tiếp", value: "14:00", note: "còn 2g", tone: "good" },
  { label: "Bú gần nhất", value: "11:00", note: "trái · 15p", tone: "muted" },
  { label: "Tã gần nhất", value: "—", note: "chưa ghi", tone: "muted" },
];
const AGE = "2 tháng 4 ngày";
const AGE_CHIP =
  '<span class="shrink-0 rounded-full bg-cat-sleep/12 px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-cat-sleep">2 tháng 4 ngày</span>';

type Props = Parameters<typeof StatusCardView>[0];
const props = (state: HeroState<LogRow>, over: Partial<Props> = {}): Props => ({
  state,
  now: NOW,
  who: "Mẹ",
  pending: false,
  age: AGE,
  awake: null,
  tiles: TILES,
  ...over,
});
const html = (p: Props) => renderToStaticMarkup(<StatusCardView {...p} />);
const running = (over: Partial<LogRow>): HeroState<LogRow> => ({
  kind: "running",
  log: row(over),
});
const OVERDUE: HeroState<LogRow> = {
  kind: "overdue",
  due: new Date("2026-11-14T04:30:00Z"),
  lateMinutes: 30,
};
const AWAKE: HeroState<LogRow> = {
  kind: "awake",
  since: new Date("2026-11-14T03:01:00Z"),
};
// Spec 2026-12-24 (lần 2) R12: the running clock, and a unit letter in it.
const CLOCK =
  "text-[40px] leading-[44px] font-bold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
const unit = (text: string) =>
  `<span class="mr-0.5 ml-px text-[22px] leading-none font-semibold">${text}</span>`;
// The class of the element whose whole content is `text`.
const classOf = (out: string, text: string) =>
  out.match(new RegExp(`class="([^"]*)">${text}</`))?.[1] ?? "";

// Spec 2026-12-24 R21–R23.
describe("StatusCardView", () => {
  it("is a strong glass card with 32 px corners, 16 px padding and parts 10 px apart; no button in it", () => {
    const out = html(props(running({})));
    expect(out).toMatch(
      /^<section class="glass-strong rounded-\[32px\] flex flex-col gap-2\.5 p-4 /,
    );
    expect(out).not.toContain("border-warn!");
    for (const state of [
      running({}),
      OVERDUE,
      AWAKE,
      { kind: "empty" },
      { kind: "none" },
    ] as HeroState<LogRow>[])
      expect(html(props(state))).not.toContain("<button");
  });

  it("running: the art icon on its tint with a ring, the label, the clock and who started it", () => {
    const out = html(props(running({ type: "sleep", details: {} })));
    expect(out).toContain(
      "size-14 shrink-0 items-center justify-center rounded-full bg-cat-sleep/15 text-cat-sleep ring-[3px] ring-cat-sleep/45",
    );
    expect(out).toContain(artMark("sleep"));
    expect(out).toContain('width="36" height="36"');
    expect(out).not.toContain(`d="${ICON_PATHS.moon}"`);
    expect(out).toContain(">Đang ngủ</span>");
    // Spec 2026-12-24 (lần 2) R12: "30p 00s", the digits 40/44 bold and the
    // unit letters 22 px; the space between the two parts is the letter's.
    expect(out).toContain(
      `<span class="${CLOCK}">30${unit("p ")}00${unit("s")}</span>`,
    );
    expect(out).toContain(">Mẹ</span>");
    // R13.
    expect(out).toContain('<span class="shrink-0">bấm lúc 11:30</span>');
    expect(out).not.toContain("· từ");
  });

  // Spec 2026-12-24 (lần 2) R12: one size at every length. The rule that drew
  // a clock of more than five characters at 32/38 is gone.
  it("the clock keeps 40/44 under a minute, past one hour and past a hundred", () => {
    const card = (started_at: string) => html(props(running({ started_at })));
    expect(card("2026-11-14T04:59:15.000Z")).toContain(
      `<span class="${CLOCK}">45${unit("s")}</span>`,
    );
    const hour = card("2026-11-14T03:57:55.000Z");
    expect(hour).toContain(
      `<span class="${CLOCK}">1${unit("g ")}02${unit("p")}</span>`,
    );
    expect(hour).not.toContain("text-[32px]");
    expect(card("2026-11-10T01:00:00.000Z")).toContain(
      `<span class="${CLOCK}">100${unit("g ")}00${unit("p")}</span>`,
    );
  });

  // Guard for R12: only the running clock changes.
  it("overdue and awake keep their 32/38 semibold line", () => {
    const BIG_32 =
      "text-[32px] leading-[38px] font-semibold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
    expect(classOf(html(props(OVERDUE)), "30 phút")).toBe(BIG_32);
    expect(classOf(html(props(AWAKE)), "1 giờ 59 phút")).toBe(BIG_32);
  });

  it("names every timer, and marks one that still waits to sync", () => {
    expect(html(props(running({})))).toContain(">Đang bú trái</span>");
    expect(html(props(running({ type: "pump", details: {} })))).toContain(
      artMark("pump"),
    );
    expect(html(props(running({})))).not.toContain("Chờ đồng bộ");
    expect(html(props(running({}), { pending: true }))).toContain(
      'aria-label="Chờ đồng bộ"',
    );
  });

  // Spec R104: a type from a newer release of the app.
  it("running a type it does not know: the note icon on the neutral colour", () => {
    const out = html(props(running({ type: "teeth", details: {} })));
    expect(out).toContain(
      "bg-cat-med/15 text-cat-med ring-[3px] ring-cat-med/45",
    );
    expect(out).toContain(artMark("note"));
  });

  it("overdue: warn border, a clock on the warn tint, minutes late and the expected time", () => {
    const out = html(props(OVERDUE));
    expect(out).toContain("border-warn!");
    expect(out).toContain("rounded-full bg-warn-soft text-warn-ink");
    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
    expect(classOf(out, "Trễ cữ bú")).toContain("text-warn");
    expect(out).toContain(">30 phút</span>");
    expect(out).toContain(">Dự kiến lúc 11:30</span>");
    expect(out).not.toContain('viewBox="0 0 64 64"');
  });

  it("awake: a line sun on the sleep tint, whole minutes awake and since when", () => {
    const out = html(props(AWAKE));
    expect(out).toContain("rounded-full bg-cat-sleep/15 text-cat-sleep");
    expect(out).not.toContain("ring-");
    expect(out).toContain(`d="${ICON_PATHS.sun}"`);
    expect(out).toContain(">Đang thức</span>");
    expect(out).toContain(">1 giờ 59 phút</span>");
    expect(out).toContain(">từ 10:01</span>");
  });

  // Spec R22.
  it("the age chip ends the label line, and the label is cut before the chip is", () => {
    for (const [state, label] of [
      [running({}), "Đang bú trái"],
      [OVERDUE, "Trễ cữ bú"],
      [AWAKE, "Đang thức"],
    ] as [HeroState<LogRow>, string][]) {
      const out = html(props(state));
      expect(out.split(AGE_CHIP)).toHaveLength(2);
      expect(out).toContain(`${label}</span>${AGE_CHIP}</span>`);
      expect(classOf(out, label)).toContain("min-w-0 flex-1 truncate");
      expect(out).not.toContain("justify-end");
    }
  });

  it("empty and none: the age chip on a line of its own, at the right", () => {
    const empty = html(props({ kind: "empty" }));
    expect(empty).toContain(`<div class="flex justify-end">${AGE_CHIP}</div>`);
    expect(empty).toContain(">Chưa có cữ bú nào gần đây</span>");
    const none = html(props({ kind: "none" }));
    expect(none).toContain(`<div class="flex justify-end">${AGE_CHIP}</div>`);
    expect(none).not.toContain("size-14");
    expect(none).not.toContain("Chưa có cữ bú");
  });

  // Spec R21, part 2 and 3.
  it("draws the three columns under a hairline: label 12/16, value 20/26 bold, note by tone", () => {
    const out = html(props(AWAKE));
    expect(out.match(/<div class="h-px bg-line"><\/div>/g)).toHaveLength(1);
    expect(out).toContain('<div class="grid grid-cols-3 gap-2">');
    expect(classOf(out, "Cữ bú tiếp")).toBe(
      "text-xs leading-4 whitespace-nowrap text-muted",
    );
    expect(classOf(out, "14:00")).toBe(
      "text-xl leading-[26px] font-bold whitespace-nowrap text-ink tabular-nums",
    );
    expect(classOf(out, "còn 2g")).toBe(
      "text-xs leading-4 font-semibold whitespace-nowrap text-good",
    );
    expect(classOf(out, "trái · 15p")).toContain("text-muted");
    expect(out.indexOf("h-px bg-line")).toBeLessThan(out.indexOf("Cữ bú tiếp"));
    expect(out.indexOf("Cữ bú tiếp")).toBeLessThan(out.indexOf("Bú gần nhất"));
    expect(out.indexOf("Bú gần nhất")).toBeLessThan(out.indexOf("Tã gần nhất"));
  });

  it("a late feed gets a warn note and no border of its own", () => {
    const late: StatusTile[] = [
      { label: "Cữ bú tiếp", value: "11:30", note: "trễ 30p", tone: "warn" },
      TILES[1],
      TILES[2],
    ];
    const out = html(props(AWAKE, { tiles: late }));
    expect(classOf(out, "trễ 30p")).toContain("text-warn");
    expect(out).not.toContain("border-warn!");
  });

  it("none: the columns without a hairline; no columns at all until the logs are known", () => {
    const none = html(props({ kind: "none" }));
    expect(none).toContain(">Cữ bú tiếp</span>");
    expect(none).not.toContain("h-px bg-line");
    const unknown = html(props(AWAKE, { tiles: null }));
    expect(unknown).toContain(">Đang thức</span>");
    expect(unknown).not.toContain("grid-cols-3");
    expect(unknown).not.toContain("h-px bg-line");
  });

  // Spec 2026-12-24 (lần 2) R23: the Vitamin D line moved to "24 giờ qua"
  // (StatsSection). The card ends with its three columns, even for a caller
  // that still hands it the time.
  it("has no Vitamin D line: the three columns close the card", () => {
    const out = html({ ...props(AWAKE), vitaminD: "08:10" } as Props);
    expect(out).not.toContain("Vitamin D");
    expect(out).not.toContain("<p ");
    expect(out.endsWith("</span></div></div></section>")).toBe(true);
  });
});

// Spec 2026-12-27 R2–R5: how long the baby has been awake, also while the
// card is about something else.
describe("StatusCardView: the awake row", () => {
  // Awake since 09:46 in Vietnam, a nap usually due at 12:16.
  const SINCE: AwakeState = {
    since: new Date("2026-11-14T03:46:00Z"),
    minutes: 74,
    napAt: new Date("2026-11-14T05:16:00Z"),
    lateMinutes: 0,
  };
  const late = (lateMinutes: number): AwakeState => ({ ...SINCE, lateMinutes });
  const BUSY: [string, HeroState<LogRow>][] = [
    ["feeding", running({})],
    ["pumping", running({ type: "pump", details: {} })],
    ["tummy time", running({ type: "tummy", details: {} })],
    ["overdue", OVERDUE],
    ["empty", { kind: "empty" }],
  ];

  it.each(BUSY)(
    "%s: between the state and the three columns, in place of the hairline",
    (_name, state) => {
      const out = html(props(state, { awake: SINCE }));
      expect(out.match(/Đã thức/g)).toHaveLength(1);
      expect(out).toContain(">Đã thức 1 giờ 14 phút</span>");
      expect(out).not.toContain("h-px bg-line");
      const row = out.indexOf("Đã thức");
      expect(row).toBeGreaterThan(out.indexOf(">2 tháng 4 ngày<"));
      expect(row).toBeLessThan(out.indexOf(">Cữ bú tiếp<"));
      expect(out).not.toContain("<button");
    },
  );

  it("comes after the clock of a running timer, whose own lines stay", () => {
    const out = html(props(running({}), { awake: SINCE }));
    const at = [
      ">Đang bú trái</span>",
      `>30${unit("p ")}00${unit("s")}</span>`,
      "bấm lúc 11:30",
      "Đã thức 1 giờ 14 phút",
      ">Cữ bú tiếp</span>",
    ].map((text) => out.indexOf(text));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("is a sun and 15/20 semibold ink on the sleep tint, with the nap time at the right", () => {
    const out = html(props(running({}), { awake: SINCE }));
    expect(out).toContain(
      '<div class="flex items-center gap-2 rounded-[16px] bg-cat-sleep/10 px-3 py-2"><svg width="18" height="18"',
    );
    expect(out).toContain(`d="${ICON_PATHS.sun}"`);
    expect(classOf(out, "Đã thức 1 giờ 14 phút")).toBe(
      "min-w-0 flex-1 text-[15px] leading-5 font-semibold whitespace-nowrap text-ink tabular-nums",
    );
    expect(classOf(out, "nên ngủ 12:16")).toBe(
      "shrink-0 text-[13px] leading-[18px] font-semibold whitespace-nowrap tabular-nums text-good",
    );
  });

  it("past the nap time it says by how long, in the warn colour", () => {
    const out = html(props(OVERDUE, { awake: late(12) }));
    expect(classOf(out, "quá giờ 12p")).toContain("text-warn");
    expect(out).not.toContain("nên ngủ");
    expect(html(props(OVERDUE, { awake: late(59) }))).toContain(
      ">quá giờ 59p</span>",
    );
    // From one hour without "giờ": both texts of the row fit at 375 px, also
    // after a day without a sleep logged.
    expect(html(props(OVERDUE, { awake: late(60) }))).toContain(
      ">quá 1g</span>",
    );
    expect(html(props(OVERDUE, { awake: late(629) }))).toContain(
      ">quá 10g 29p</span>",
    );
  });

  it("Đang thức keeps its card, and its small line gains the nap time", () => {
    const out = html(props(AWAKE, { awake: SINCE }));
    expect(out).not.toContain("Đã thức");
    expect(out).toContain('<div class="h-px bg-line"></div>');
    expect(out).toContain(
      'từ 10:01 · <span class="font-semibold text-good">nên ngủ khoảng 12:16</span></span>',
    );
    expect(html(props(AWAKE, { awake: late(3) }))).toContain(
      'từ 10:01 · <span class="font-semibold text-warn">quá giờ 3p</span></span>',
    );
  });

  it("is not drawn when it is not known, nor on a card with nothing to say", () => {
    for (const [, state] of BUSY)
      expect(html(props(state))).not.toContain("Đã thức");
    expect(html(props({ kind: "none" }, { awake: SINCE }))).not.toContain(
      "Đã thức",
    );
  });
});

describe("PendingMark", () => {
  it("is a clock icon, not an emoji", () => {
    const out = renderToStaticMarkup(<PendingMark pending />);
    expect(out).toContain('aria-label="Chờ đồng bộ"');
    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
    expect(out).not.toContain("⏳");
    expect(renderToStaticMarkup(<PendingMark pending={false} />)).toBe("");
  });
});
