import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { StepRow, type StepSide } from "@/components/quick/StepRow";
import { Button } from "@/components/ui/Button";
import { findElements } from "@/components/ui/testTree";
import {
  initialLateState,
  lateReducer,
  type LateEvent,
  type LateState,
} from "@/lib/rules/lateEntry";
import type { RunningLog } from "@/lib/rules/timer";
import { ICON_PATHS } from "@/lib/ui/icons";
import { Choices, LateEntrySheetView } from "./LateEntrySheet";

type Props = ComponentProps<typeof LateEntrySheetView>;

// 14:32:40 in Vietnam.
const NOW = new Date("2026-12-13T07:32:40Z");
const vn = (hhmmss: string) =>
  new Date(`2026-12-13T${hhmmss}+07:00`).toISOString();
const run = (state: LateState, ...events: LateEvent[]) =>
  events.reduce(lateReducer, state);

const base: Props = {
  state: initialLateState("right"),
  usual: 15,
  babyName: "Bun",
  nextSide: { suggest: "right", last: "left", lastAt: vn("11:20:00") },
  logs: [],
  running: [],
  now: NOW,
  busy: false,
  error: null,
  onEvent: () => true,
  onSubmit: () => {},
  onClose: () => {},
};
const sleepState = run(initialLateState("right"), {
  kind: "type",
  type: "sleep",
});
const leftFeed: RunningLog = {
  id: "l1",
  type: "breast",
  details: { side: "left" },
};

const html = (props: Partial<Props> = {}) =>
  renderToStaticMarkup(<LateEntrySheetView {...base} {...props} />);
// The text of every button that is switched on, in page order.
const pressed = (markup: string) =>
  [...markup.matchAll(/aria-pressed="true"[^>]*>([^<]+)</g)].map((m) => m[1]);
// The opening tag of the button with this text.
const buttonTag = (markup: string, text: string) =>
  markup.match(new RegExp(`<button[^>]*>${text}</button>`))?.[0] ?? "";
const stepTag = (markup: string, label: string) =>
  markup.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ??
  "";
const chips = (props: Partial<Props> = {}) =>
  findElements(
    LateEntrySheetView({ ...base, ...props }),
    (el) =>
      typeof el.props.label === "string" && typeof el.props.on === "boolean",
  );

describe("LateEntrySheetView: a finished breast feed", () => {
  it("opens with the suggested side, the usual length and 'just now'", () => {
    const markup = html();
    expect(markup).toContain(">Ghi sau</h2>");
    expect(markup).toContain(`d="${ICON_PATHS.heart}"`);
    expect(pressed(markup)).toEqual([
      "Bú mẹ",
      "Bú xong rồi",
      "Phải",
      "15p",
      "Vừa xong",
    ]);
    expect(markup).toContain(">Lần trước: trái lúc 11:20</span>");
    expect(markup).toContain(">Bun thường bú 15 phút</span>");
    expect(markup).toContain("bg-cat-feed/15");
    expect(markup).toContain(">Bú phải · 15 phút</span>");
    expect(markup).toContain(">Từ 14:17 đến 14:32 hôm nay</span>");
    expect(markup).not.toContain('role="status"');
    expect(markup).not.toContain('role="alert"');
    expect(buttonTag(markup, "Lưu")).toContain("min-h-14!");
    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
  });

  it("lays the blocks out in the spec's order", () => {
    const markup = html();
    const at = [
      'aria-label="Ghi sau cho"',
      'aria-label="Xong chưa?"',
      ">Bên nào?</span>",
      ">Bú khoảng bao lâu?</span>",
      ">Xong lúc nào?</span>",
      ">Bú phải · 15 phút</span>",
      ">Lưu</button>",
    ].map((text) => markup.indexOf(text));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("draws the chips in even grids with the app's chip colours", () => {
    const markup = html();
    expect(markup).toContain(
      'aria-label="Bú khoảng bao lâu?" class="grid gap-1.5 grid-cols-6"',
    );
    expect(markup).toContain(
      'aria-label="Xong lúc nào?" class="grid grid-cols-3 gap-1.5"',
    );
    expect(chips().map((chip) => chip.props.label)).toEqual([
      "5p",
      "10p",
      "15p",
      "20p",
      "30p",
      "Khác",
      "Vừa xong",
      "5p trước",
      "10p trước",
      "15p trước",
      "30p trước",
      "Khác",
    ]);
    expect(markup).toContain(
      'aria-pressed="true" class="min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap bg-ink font-semibold text-bg">15p<',
    );
    expect(markup).toContain(
      'aria-pressed="false" class="min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap glass font-medium text-ink">20p<',
    );
  });

  // The user, 2026-12-13: the segmented look did not show clearly which of
  // "Bú mẹ", "Bú xong rồi", "Trái" was chosen. They are chips now, filled when on.
  it("draws type, mode and side as chips, filled when chosen", () => {
    const markup = html();
    const ON =
      'aria-pressed="true" class="min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap bg-ink font-semibold text-bg">';
    const OFF =
      'aria-pressed="false" class="min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap glass font-medium text-ink">';
    for (const label of ["Bú mẹ", "Bú xong rồi", "Phải"])
      expect(markup).toContain(`${ON}${label}<`);
    for (const label of ["Ngủ", "Vẫn đang bú", "Trái"])
      expect(markup).toContain(`${OFF}${label}<`);
    for (const group of ["Ghi sau cho", "Xong chưa?", "Bên nào?"])
      expect(markup).toContain(
        `role="group" aria-label="${group}" class="grid grid-cols-2 gap-1.5"`,
      );
    // No side chosen yet: neither chip is filled.
    const noSide = html({ state: initialLateState(null), nextSide: null });
    expect(noSide).toContain(`${OFF}Trái<`);
    expect(noSide).toContain(`${OFF}Phải<`);
  });

  it("sends an event for each control", () => {
    const onEvent = vi.fn<(event: LateEvent) => boolean>(() => true);
    const onSubmit = vi.fn();
    const tree = LateEntrySheetView({ ...base, onEvent, onSubmit });
    const press = (label: string, nth = 0) =>
      (
        findElements(
          tree,
          (el) => el.props.label === label && "on" in el.props,
        )[nth].props.onClick as () => void
      )();
    const segment = (label: string) =>
      findElements(
        tree,
        (el) => el.type === Choices && el.props.label === label,
      )[0].props.onChange as (next: string) => void;

    press("20p");
    press("Khác");
    press("10p trước");
    press("Khác", 1);
    segment("Ghi sau cho")("sleep");
    segment("Xong chưa?")("going");
    segment("Bên nào?")("left");
    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
      { kind: "durationChip", minutes: 20 },
      { kind: "durationOther", current: 15 },
      { kind: "agoChip", minutes: 10 },
      { kind: "agoOther" },
      { kind: "type", type: "sleep" },
      { kind: "mode", mode: "going" },
      { kind: "side", side: "left" },
    ]);

    const [save] = findElements(tree, (el) => el.type === Button);
    (save.props.onClick as () => void)();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("asks for a side when there is none to suggest", () => {
    const markup = html({ state: initialLateState(null), nextSide: null });
    expect(pressed(markup)).toEqual([
      "Bú mẹ",
      "Bú xong rồi",
      "15p",
      "Vừa xong",
    ]);
    expect(markup).not.toContain("Lần trước");
    expect(markup).toContain(">Chọn bên bú</span>");
    expect(markup).toContain(">Bấm Trái hoặc Phải ở trên</span>");
    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
  });

  it("follows the usual length until the user picks a duration", () => {
    const unknown = html({ usual: null });
    expect(pressed(unknown)).toEqual([
      "Bú mẹ",
      "Bú xong rồi",
      "Phải",
      "Vừa xong",
    ]);
    expect(unknown).not.toContain("thường bú");
    expect(unknown).toContain(">Chọn thời lượng bú</span>");
    expect(buttonTag(unknown, "Lưu")).toContain('disabled=""');

    expect(pressed(html({ usual: 10 }))).toContain("10p");

    const picked = html({
      usual: 10,
      state: run(base.state, { kind: "durationChip", minutes: 20 }),
    });
    expect(pressed(picked)).toContain("20p");
    expect(pressed(picked)).not.toContain("10p");
    expect(picked).toContain(">Bun thường bú 10 phút</span>");

    // A usual length that is no chip opens "Khác" on it.
    const odd = html({ usual: 25 });
    expect(pressed(odd)).toEqual([
      "Bú mẹ",
      "Bú xong rồi",
      "Phải",
      "Khác",
      "Vừa xong",
    ]);
    expect(odd).toContain(">25 phút</span>");
    expect(odd).toContain(">Bun thường bú 25 phút</span>");
    expect(odd).toContain(">Bú phải · 25 phút</span>");
  });
});

describe("LateEntrySheetView: Khác", () => {
  it("shows the duration step row, with only Khác lit", () => {
    const state = run(base.state, { kind: "durationOther", current: 12 });
    const markup = html({ state });
    expect(pressed(markup)).toEqual([
      "Bú mẹ",
      "Bú xong rồi",
      "Phải",
      "Khác",
      "Vừa xong",
    ]);
    expect(markup).toContain(
      '<span class="text-base font-bold text-ink">12 phút</span>',
    );
    expect(stepTag(markup, "Bớt 1 phút")).not.toContain('disabled=""');
    expect(stepTag(markup, "Thêm 1 phút")).not.toContain('disabled=""');
    expect(stepTag(markup, "Bớt 1 phút")).toContain("size-11");
    expect(markup).toContain(">−</button>");
    expect(markup).toContain(">+</button>");

    const onEvent = vi.fn<(event: LateEvent) => boolean>(() => true);
    const [row] = findElements(
      LateEntrySheetView({ ...base, state, onEvent }),
      (el) => el.type === StepRow,
    );
    expect((row.props.minus as StepSide).onStep()).toBe(true);
    (row.props.plus as StepSide).onStep();
    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
      { kind: "durationStep", dir: -1, current: 12 },
      { kind: "durationStep", dir: 1, current: 12 },
    ]);
  });

  it("disables the duration steps at the limits", () => {
    const top = html({
      state: run(base.state, { kind: "durationOther", current: 60 }),
    });
    expect(stepTag(top, "Thêm 1 phút")).toContain('disabled=""');
    const low = html({
      state: run(sleepState, { kind: "durationOther", current: 15 }),
    });
    expect(low).toContain(">15 phút</span>");
    expect(stepTag(low, "Bớt 15 phút")).toContain('disabled=""');
    expect(stepTag(low, "Thêm 15 phút")).not.toContain('disabled=""');
  });

  it("shows the how-long-ago step row with the clock time", () => {
    const state = run(
      base.state,
      { kind: "agoChip", minutes: 5 },
      { kind: "agoOther" },
      { kind: "agoStep", dir: 1 },
      { kind: "agoStep", dir: 1 },
    );
    const markup = html({ state });
    expect(pressed(markup)).toEqual([
      "Bú mẹ",
      "Bú xong rồi",
      "Phải",
      "15p",
      "Khác",
    ]);
    expect(markup).toContain(
      '<span class="text-base font-bold text-ink">7 phút trước</span>',
    );
    expect(markup).toContain(">lúc 14:25</span>");
    expect(markup).toContain(">Từ 14:10 đến 14:25 hôm nay</span>");
    expect(stepTag(markup, "Gần bây giờ hơn 1 phút")).not.toContain(
      'disabled=""',
    );
    expect(stepTag(markup, "Xa bây giờ hơn 1 phút")).not.toContain(
      'disabled=""',
    );

    const onEvent = vi.fn<(event: LateEvent) => boolean>(() => false);
    const [row] = findElements(
      LateEntrySheetView({ ...base, state, onEvent }),
      (el) => el.type === StepRow,
    );
    expect((row.props.minus as StepSide).onStep()).toBe(false);
    (row.props.plus as StepSide).onStep();
    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
      { kind: "agoStep", dir: -1 },
      { kind: "agoStep", dir: 1 },
    ]);
  });

  it("disables the how-long-ago steps at 0 and 240", () => {
    const zero = html({ state: run(base.state, { kind: "agoOther" }) });
    expect(zero).toContain(
      '<span class="text-base font-bold text-ink">Vừa xong</span>',
    );
    expect(zero).toContain(">lúc 14:32</span>");
    expect(stepTag(zero, "Gần bây giờ hơn 1 phút")).toContain('disabled=""');

    let far = run(base.state, { kind: "agoOther" });
    for (let i = 0; i < 240; i += 1)
      far = lateReducer(far, { kind: "agoStep", dir: 1 });
    const markup = html({ state: far });
    expect(markup).toContain(">4 giờ 00 phút trước</span>");
    expect(markup).toContain(">lúc 10:32</span>");
    expect(stepTag(markup, "Xa bây giờ hơn 1 phút")).toContain('disabled=""');
  });
});

describe("LateEntrySheetView: sleep", () => {
  it("has no side, its own chips, and waits for a duration", () => {
    const markup = html({ state: sleepState });
    expect(markup).toContain(`d="${ICON_PATHS.moon}"`);
    expect(markup).toContain("bg-cat-sleep/15");
    expect(markup).not.toContain("Bên nào?");
    expect(markup).not.toContain("thường bú");
    expect(pressed(markup)).toEqual(["Ngủ", "Bé dậy rồi", "Vừa dậy"]);
    expect(markup).toContain(
      'aria-label="Ngủ được khoảng bao lâu?" class="grid gap-1.5 grid-cols-4"',
    );
    expect(
      chips({ state: sleepState })
        .slice(0, 8)
        .map((chip) => chip.props.label),
    ).toEqual(["20p", "30p", "45p", "1 giờ", "1g30", "2 giờ", "3 giờ", "Khác"]);
    expect(markup).toContain(">Dậy lúc nào?</span>");
    expect(markup).toContain(">Chọn thời lượng ngủ</span>");
    expect(markup).toContain(">Bấm một chip ở trên, hoặc Khác</span>");
    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
  });

  it("sums up a chosen sleep", () => {
    const markup = html({
      state: run(sleepState, { kind: "durationChip", minutes: 90 }),
    });
    expect(pressed(markup)).toEqual(["Ngủ", "Bé dậy rồi", "1g30", "Vừa dậy"]);
    expect(markup).toContain(">Ngủ · 1 giờ 30 phút</span>");
    expect(markup).toContain(">Từ 13:02 đến 14:32 hôm nay</span>");
    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
  });
});

describe("LateEntrySheetView: still going", () => {
  const going = run(
    base.state,
    { kind: "mode", mode: "going" },
    { kind: "agoChip", minutes: 10 },
  );

  it("asks only when it started, and offers to start the timer there", () => {
    const markup = html({ state: going });
    expect(markup).not.toContain("Bú khoảng bao lâu?");
    expect(markup).not.toContain("Xong lúc nào?");
    expect(markup).toContain(">Bé bắt đầu bú từ lúc nào?</span>");
    expect(pressed(markup)).toEqual([
      "Bú mẹ",
      "Vẫn đang bú",
      "Phải",
      "10p trước",
    ]);
    expect(chips({ state: going }).map((chip) => chip.props.label)).toEqual([
      "Vừa mới",
      "5p trước",
      "10p trước",
      "15p trước",
      "30p trước",
      "Khác",
    ]);
    expect(markup).toContain(">Đang bú phải · từ 14:22</span>");
    expect(markup).toContain(">Đồng hồ chạy tiếp, bú xong thì bấm Dừng</span>");
    expect(buttonTag(markup, "Bấm giờ từ 14:22")).not.toContain('disabled=""');
  });

  it("keeps its own answer, apart from 'Xong lúc nào?'", () => {
    const back = html({ state: run(going, { kind: "mode", mode: "done" }) });
    expect(pressed(back)).toContain("Vừa xong");
    expect(pressed(back)).not.toContain("10p trước");
  });

  it("words the sleep version", () => {
    const markup = html({ state: run(going, { kind: "type", type: "sleep" }) });
    expect(markup).not.toContain("Bên nào?");
    expect(markup).toContain(">Bé ngủ từ lúc nào?</span>");
    expect(markup).toContain(">Đang ngủ · từ 14:22</span>");
    expect(markup).toContain(">Đồng hồ chạy tiếp, bé dậy thì bấm Dừng</span>");
    expect(pressed(markup)).toEqual(["Ngủ", "Vẫn đang ngủ", "10p trước"]);
  });

  it("is blocked while a timer of that type runs", () => {
    const runningRow = {
      type: "breast",
      started_at: vn("14:02:00"),
      ended_at: null,
      details: { side: "left" },
    };
    const markup = html({
      state: going,
      running: [leftFeed],
      logs: [runningRow],
    });
    expect(markup).toContain(">Bé bắt đầu bú từ lúc nào?</span>");
    expect(markup).toContain(">Đang có timer bú chạy</span>");
    expect(markup).toContain(">Bấm Dừng ở Hôm nay khi bé bú xong</span>");
    expect(markup).not.toContain('role="status"');
    expect(buttonTag(markup, "Bấm giờ từ 14:22")).toContain('disabled=""');

    // The same timer does not block a sleep, nor a finished feed: that one
    // only gets the overlap warning.
    const sleep = html({
      state: run(going, { kind: "type", type: "sleep" }),
      running: [leftFeed],
      logs: [runningRow],
    });
    expect(buttonTag(sleep, "Bấm giờ từ 14:22")).not.toContain('disabled=""');
    const doneFeed = html({
      state: base.state,
      running: [leftFeed],
      logs: [runningRow],
    });
    expect(doneFeed).toContain("Trùng với cữ bú đang bấm giờ từ 14:02</p>");
    expect(buttonTag(doneFeed, "Lưu")).not.toContain('disabled=""');
  });
});

describe("LateEntrySheetView: warnings, errors and the clock", () => {
  it("warns about an overlap above the summary, and still lets it save", () => {
    const markup = html({
      state: run(
        sleepState,
        { kind: "durationChip", minutes: 45 },
        { kind: "agoChip", minutes: 30 },
      ),
      logs: [
        {
          type: "sleep",
          started_at: vn("13:05:20"),
          ended_at: vn("13:50:10"),
          details: {},
        },
      ],
    });
    expect(markup).toContain(
      '<p role="status" class="flex items-center gap-2 rounded-[18px] bg-warn-soft px-3.5 py-2.5 text-sm font-semibold text-warn-ink tabular-nums">',
    );
    expect(markup).toContain(`d="${ICON_PATHS.alert}"`);
    expect(markup).toContain("Trùng với giấc ngủ 13:05–13:50</p>");
    expect(markup.indexOf('role="status"')).toBeLessThan(
      markup.indexOf(">Ngủ · 45 phút</span>"),
    );
    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
  });

  it("does not warn about a feed that ended in the minute this one starts", () => {
    const markup = html({
      state: run(base.state, { kind: "durationChip", minutes: 10 }),
      logs: [
        {
          type: "breast",
          started_at: vn("14:10:20"),
          ended_at: vn("14:22:30"),
          details: { side: "left" },
        },
      ],
    });
    expect(markup).toContain(">Từ 14:22 đến 14:32 hôm nay</span>");
    expect(markup).not.toContain('role="status"');
  });

  it("shows a save error above the button, which stays usable", () => {
    const markup = html({ error: "Không lưu được, thử lại" });
    expect(markup).toContain(
      '<p role="alert" class="text-[15px] text-danger">Không lưu được, thử lại</p>',
    );
    expect(markup.indexOf('role="alert"')).toBeLessThan(
      markup.indexOf(">Lưu</button>"),
    );
    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
    expect(buttonTag(html({ busy: true }), "Lưu")).toContain(
      'aria-busy="true"',
    );
  });

  it("moves every clock time with now", () => {
    const state = run(
      base.state,
      { kind: "agoOther" },
      { kind: "agoStep", dir: 1 },
    );
    const later = new Date(NOW.getTime() + 60_000);
    const first = html({ state });
    const second = html({ state, now: later });
    expect(first).toContain(">lúc 14:31</span>");
    expect(second).toContain(">lúc 14:32</span>");
    expect(first).toContain(">Từ 14:16 đến 14:31 hôm nay</span>");
    expect(second).toContain(">Từ 14:17 đến 14:32 hôm nay</span>");
    const going = run(state, { kind: "mode", mode: "going" });
    expect(html({ state: going })).toContain(">Bấm giờ từ 14:32</button>");
    expect(html({ state: going, now: later })).toContain(
      ">Bấm giờ từ 14:33</button>",
    );
  });

  it("is dirty once the user changed something", () => {
    const dirtyOf = (state: LateState) =>
      (LateEntrySheetView({ ...base, state }) as { props: { dirty: boolean } })
        .props.dirty;
    expect(dirtyOf(base.state)).toBe(false);
    expect(dirtyOf(run(base.state, { kind: "side", side: "left" }))).toBe(true);
  });
});
