import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { findElements } from "@/components/ui/testTree";
import type { HeroState } from "@/lib/rules/hero";
import type { NextSide } from "@/lib/rules/timer";
import type { LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { MainActions } from "./MainActions";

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
const breast = row({});
const sleep = row({ type: "sleep", details: {} });
const running = (log: LogRow): HeroState<LogRow> => ({ kind: "running", log });
const OVERDUE: HeroState<LogRow> = {
  kind: "overdue",
  due: new Date("2026-11-14T04:30:00Z"),
  lateMinutes: 30,
};
const AWAKE: HeroState<LogRow> = {
  kind: "awake",
  since: new Date("2026-11-14T03:00:00Z"),
};

type Props = Parameters<typeof MainActions>[0];
const props = (state: HeroState<LogRow>, over: Partial<Props> = {}): Props => ({
  state,
  busy: false,
  onTimer: () => {},
  onStop: () => {},
  ...over,
});
const html = (p: Props) => renderToStaticMarkup(<MainActions {...p} />);
const buttons = (p: Props) =>
  findElements(MainActions(p), (el) => el.type === Button);
// The text of every button, in order.
const labels = (out: string) =>
  [...out.matchAll(/<button[^>]*>(?:<svg.*?<\/svg>)?([^<]+)/g)].map(
    (m) => m[1],
  );

// Spec 2026-12-24 R24. Spec 2026-12-24 (lần 2) R24: the row is the main
// buttons alone; "Quên dừng?" and "Quên bấm?" are one text button beside the
// "Bấm giờ" title (TimerButtons).
describe("MainActions", () => {
  it("asleep: one 56 px primary Bé dậy with a sun, and nothing under it", () => {
    const out = html(props(running(sleep)));
    expect(labels(out)).toEqual(["Bé dậy"]);
    expect(out.startsWith("<button")).toBe(true);
    const [wake] = out.match(/<button[^>]*>/g) ?? [];
    expect(wake).toContain("min-h-14");
    expect(wake).toContain("text-[17px]");
    expect(wake).toContain("w-full");
    expect(wake).toContain("bg-accent text-on-accent");
    expect(out).toContain(`d="${ICON_PATHS.sun}"`);
    expect(out).not.toContain(`d="${ICON_PATHS.clock}"`);
    expect(out).not.toContain("Quên dừng");
  });

  it("Bé dậy stops the sleep", () => {
    const onStop = vi.fn();
    const [wake] = buttons(props(running(sleep), { onStop }));
    (wake.props.onClick as () => void)();
    expect(onStop).toHaveBeenCalledWith(sleep);
  });

  it("breast: Đổi bên secondary and Dừng primary, half a row each, both 56 px", () => {
    const out = html(props(running(breast)));
    expect(labels(out)).toEqual(["Đổi bên", "Dừng"]);
    expect(out.startsWith('<div class="grid grid-cols-2 gap-2.5">')).toBe(true);
    const [swap, stop] = out.match(/<button[^>]*>/g) ?? [];
    expect(swap).toContain("glass");
    expect(stop).toContain("bg-accent text-on-accent");
    for (const tag of [swap, stop]) expect(tag).toContain("min-h-14");
  });

  it("Đổi bên presses the other side, Dừng stops this log", () => {
    const onTimer = vi.fn();
    const onStop = vi.fn();
    const [swap, stop] = buttons(props(running(breast), { onTimer, onStop }));
    (swap.props.onClick as () => void)();
    (stop.props.onClick as () => void)();
    expect(onTimer).toHaveBeenCalledWith({ type: "breast", side: "right" });
    expect(onStop).toHaveBeenCalledWith(breast);
  });

  it("another timer: one primary button that names it", () => {
    expect(
      labels(html(props(running(row({ type: "pump", details: {} }))))),
    ).toEqual(["Dừng hút sữa"]);
    expect(
      labels(html(props(running(row({ type: "tummy", details: {} }))))),
    ).toEqual(["Dừng nằm sấp"]);
    // Spec R104: a type from a newer release of the app.
    expect(
      labels(html(props(running(row({ type: "teeth", details: {} }))))),
    ).toEqual(["Dừng bản ghi"]);
  });

  it("awake, or nothing to say: one 56 px primary Bé ngủ with a moon, which starts the sleep timer", () => {
    for (const state of [AWAKE, { kind: "none" } as HeroState<LogRow>]) {
      const out = html(props(state));
      expect(labels(out)).toEqual(["Bé ngủ"]);
      expect(out).toContain("min-h-14");
      expect(out).toContain("w-full");
      expect(out).toContain(`d="${ICON_PATHS.moon}"`);
      const onTimer = vi.fn();
      const [nap] = buttons(props(state, { onTimer }));
      (nap.props.onClick as () => void)();
      expect(onTimer).toHaveBeenCalledWith({ type: "sleep" });
    }
  });

  it("overdue or empty: Bú trái and Bú phải, both primary and 56 px", () => {
    for (const state of [OVERDUE, { kind: "empty" } as HeroState<LogRow>]) {
      const out = html(props(state));
      expect(labels(out)).toEqual(["Bú trái", "Bú phải"]);
      const tags = out.match(/<button[^>]*>/g) ?? [];
      for (const tag of tags) {
        expect(tag).toContain("min-h-14");
        expect(tag).toContain("bg-accent text-on-accent");
      }
      const onTimer = vi.fn();
      const [left, right] = buttons(props(state, { onTimer }));
      (left.props.onClick as () => void)();
      (right.props.onClick as () => void)();
      expect(onTimer.mock.calls).toEqual([
        [{ type: "breast", side: "left" }],
        [{ type: "breast", side: "right" }],
      ]);
    }
  });

  // Spec 2026-11-17 §5.3, as on the old hero card. Spec 2026-12-24 (lần 2)
  // R24: the "Bé bú xong rồi, ghi sau" button is gone; the line stays.
  it("labels the suggested side and says which side was last, with no Ghi sau button", () => {
    const nextSide: NextSide = {
      suggest: "right",
      last: "left",
      lastAt: "2026-11-14T02:00:00.000Z",
    };
    const out = html(props(OVERDUE, { nextSide }));
    expect(labels(out)).toEqual(["Bú trái", "Bú phải"]);
    expect(out.match(/Nên bú/g)).toHaveLength(1);
    expect(out).toMatch(/Bú phải<span[^>]*>Nên bú<\/span>/);
    expect(out).not.toContain("ghi sau");
    expect(out).toContain(
      '</div><span class="text-center text-[13px] leading-[18px] text-muted tabular-nums">Lần trước: trái lúc 09:00</span></div>',
    );
    expect(html(props(AWAKE, { nextSide }))).not.toContain("Nên bú");
    expect(html(props(AWAKE, { nextSide }))).not.toContain("Lần trước");
  });

  it("busy disables every timer button", () => {
    for (const state of [running(breast), running(sleep), AWAKE, OVERDUE]) {
      const out = html(props(state, { busy: true }));
      const tags = out.match(/<button[^>]*>/g) ?? [];
      expect(tags.length).toBeGreaterThan(0);
      for (const tag of tags) expect(tag).toContain('disabled=""');
    }
  });
});
