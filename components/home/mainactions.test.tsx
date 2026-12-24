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
  onForgot: () => {},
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

// Spec 2026-12-24 R24.
describe("MainActions", () => {
  it("asleep: one 56 px primary Bé dậy with a sun, then Quên dừng?", () => {
    const out = html(props(running(sleep)));
    expect(labels(out)).toEqual(["Bé dậy", "Quên dừng? Chọn số phút"]);
    const [wake, forgot] = out.match(/<button[^>]*>/g) ?? [];
    expect(wake).toContain("min-h-14");
    expect(wake).toContain("text-[17px]");
    expect(wake).toContain("w-full");
    expect(wake).toContain("bg-accent text-on-accent");
    expect(forgot).toContain("glass");
    expect(forgot).toContain("min-h-11");
    expect(out).toContain(`d="${ICON_PATHS.sun}"`);
    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
  });

  it("Bé dậy stops the sleep; Quên dừng? opens the sheet for it", () => {
    const onStop = vi.fn();
    const onForgot = vi.fn();
    const [wake, forgot] = buttons(props(running(sleep), { onStop, onForgot }));
    (wake.props.onClick as () => void)();
    (forgot.props.onClick as () => void)();
    expect(onStop).toHaveBeenCalledWith(sleep);
    expect(onForgot).toHaveBeenCalledWith(sleep);
  });

  it("breast: Đổi bên secondary and Dừng primary, half a row each, both 56 px", () => {
    const out = html(props(running(breast)));
    expect(labels(out)).toEqual(["Đổi bên", "Dừng", "Quên dừng? Chọn số phút"]);
    expect(out).toContain('<div class="grid grid-cols-2 gap-2.5">');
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
    ).toEqual(["Dừng hút sữa", "Quên dừng? Chọn số phút"]);
    expect(
      labels(html(props(running(row({ type: "tummy", details: {} }))))),
    ).toEqual(["Dừng nằm sấp", "Quên dừng? Chọn số phút"]);
    // Spec R104: a type from a newer release of the app.
    expect(
      labels(html(props(running(row({ type: "teeth", details: {} }))))),
    ).toEqual(["Dừng bản ghi", "Quên dừng? Chọn số phút"]);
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

  // Spec 2026-11-17 §5.3 and 2026-12-13 R33, as on the old hero card.
  it("labels the suggested side, offers Ghi sau, and says which side was last", () => {
    const nextSide: NextSide = {
      suggest: "right",
      last: "left",
      lastAt: "2026-11-14T02:00:00.000Z",
    };
    const onLate = vi.fn();
    const out = html(props(OVERDUE, { nextSide, onLate }));
    expect(out.match(/Nên bú/g)).toHaveLength(1);
    expect(out).toMatch(/Bú phải<span[^>]*>Nên bú<\/span>/);
    expect(out).toContain("Bé bú xong rồi, ghi sau</button>");
    expect(out).toContain(">Lần trước: trái lúc 09:00</span>");
    expect(out.indexOf("Bú phải")).toBeLessThan(out.indexOf("ghi sau"));
    expect(out.indexOf("ghi sau")).toBeLessThan(out.indexOf("Lần trước"));
    const lateTag =
      /<button[^>]*>(?:<svg.*?<\/svg>)?Bé bú xong rồi, ghi sau/.exec(
        out,
      )?.[0] ?? "";
    expect(lateTag).toContain("glass");
    expect(lateTag).toContain("min-h-11");
    expect(lateTag).toContain("w-full");
    const late = buttons(props(OVERDUE, { nextSide, onLate }))[2];
    // The click event is not passed on.
    (late.props.onClick as (event: unknown) => void)({ type: "click" });
    expect(onLate).toHaveBeenCalledWith();
    // It only opens a sheet, so it stays pressable while a timer call runs.
    expect(html(props(OVERDUE, { nextSide, onLate, busy: true }))).toMatch(
      /<button(?![^>]*disabled="")[^>]*>(?:<svg.*?<\/svg>)?Bé bú xong rồi/,
    );
    // Not on the other rows, nor without onLate.
    expect(html(props(OVERDUE))).not.toContain("ghi sau");
    expect(html(props(AWAKE, { nextSide, onLate }))).not.toContain("ghi sau");
    expect(html(props(AWAKE, { nextSide, onLate }))).not.toContain("Nên bú");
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
