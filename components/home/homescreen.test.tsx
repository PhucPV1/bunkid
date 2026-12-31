import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SyncBarProvider } from "@/components/sync/SyncSlot";
import type {
  Baby,
  EpisodeRow,
  FamilyMember,
  LogRow,
} from "@/lib/supabase/rows";
import { HomeScreen } from "./HomeScreen";

const NOW = vi.hoisted(() => new Date("2026-11-14T05:00:00Z")); // 12:00 giờ VN
const state = vi.hoisted(() => ({
  logs: {} as Record<string, unknown>,
  actionError: null as Error | null,
  // A timer call is on its way (useQuickActions().busy).
  busy: false,
  // The handler HomeScreen gave to the "Khác" button.
  onMore: null as ((event?: unknown) => void) | null,
  // Everything it handed the "Ghi nhanh" row.
  grid: null as Record<string, unknown> | null,
  // Whether the context says the phase of Ăn dặm is open; undefined leaves the
  // field out, as a context from before plan B4a would.
  weaningOpen: undefined as boolean | undefined,
  // What the query of the first meal of Ăn dặm answers.
  first: { data: undefined } as { data: string | null | undefined },
  // The baby's illness episodes (useEpisodes) and the open one's logs.
  episodes: { data: undefined } as { data: EpisodeRow[] | undefined },
  rangeLogs: { data: undefined } as { data: LogRow[] | undefined },
  // Times kept on the device, by key; undefined is one not read yet. And the
  // keys that were asked for.
  stored: {} as Record<string, number | undefined>,
  storedAsked: [] as string[],
  // What HomeScreen handed to the banners and to the episode cards.
  banners: null as Record<string, unknown> | null,
  card: null as Record<string, unknown> | null,
  reminder: null as Record<string, unknown> | null,
  // What it handed to the card that asks after a new food.
  ask: null as Record<string, unknown> | null,
  // The "Quên dừng?" handlers it gave to the yellow banners and the timer rows.
  forgot: [] as [string, () => void][],
  // The text button it put beside the "Bấm giờ" title.
  link: null as {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  } | null,
}));
const openActionSheet = vi.hoisted(() => vi.fn());
const openInstant = vi.hoisted(() => vi.fn());
const openReaction = vi.hoisted(() => vi.fn());
const openLate = vi.hoisted(() => vi.fn());
const openStopAt = vi.hoisted(() => vi.fn());
const showUndo = vi.hoisted(() => vi.fn());
const showDeleted = vi.hoisted(() => vi.fn());
// What HomeScreen handed to the log sheets.
const sheets = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));
const useRangeLogs = vi.hoisted(() => vi.fn());
// The two queries of Ăn dặm, watched: Hôm nay may ask when the first meal was,
// never for the whole-life list.
const weaning = vi.hoisted(() => ({
  useWeaningLogs: vi.fn(() => ({ data: undefined })),
  useFirstSolidsAt: vi.fn((..._args: unknown[]) => state.first),
}));
const startEpisode = vi.hoisted(() => vi.fn());
const updateEpisode = vi.hoisted(() => vi.fn());
const markStored = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());

vi.mock("@/lib/hooks/useNow", () => ({ useNow: () => NOW }));
vi.mock("@/lib/data/logs", () => ({
  useRecentLogs: () => state.logs,
  useFirstLogAt: () => ({ data: null }),
  useRangeLogs,
}));
vi.mock("@/lib/data/weaning", () => weaning);
vi.mock("@/lib/data/illness", () => ({
  useEpisodes: () => state.episodes,
  useEpisodeActions: () => ({
    start: { isPending: false, mutate: startEpisode },
    update: { isPending: false, mutate: updateEpisode },
  }),
}));
// The hook reads the device after the first render; here it has been read.
vi.mock("@/lib/hooks/useStoredTime", () => ({
  useStoredTime: (key: string | null) => {
    if (key !== null) state.storedAsked.push(key);
    return {
      at: key !== null && key in state.stored ? state.stored[key] : null,
      mark: (now: Date) => markStored(key, now),
    };
  },
}));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
vi.mock("@/lib/data/realtime", () => ({ useLogsRealtime: () => {} }));
vi.mock("@/lib/data/family", () => ({ useMembers: () => ({ data: [] }) }));
vi.mock("@/lib/data/emergency", () => ({ useEmergencyContacts: () => {} }));
vi.mock("@/lib/hooks/useOutboxEntries", () => ({ useOutboxEntries: () => [] }));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({
    running: [],
    busy: state.busy,
    error: state.actionError,
    pressTimer: () => {},
    stopTimer: () => {},
    openInstant,
    openReaction,
    openActionSheet,
    openLate,
    openStopAt,
    showUndo,
    showDeleted,
    ...(state.weaningOpen === undefined
      ? {}
      : { weaningOpen: state.weaningOpen }),
  }),
}));
vi.mock("@/components/history/LogSheets", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/history/LogSheets")>();
  type Props = Parameters<typeof actual.LogSheets>[0];
  return {
    LogSheets: (props: Props) => {
      sheets.props = props;
      return actual.LogSheets(props);
    },
  };
});
vi.mock("./QuickLogGrid", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./QuickLogGrid")>();
  type Props = Parameters<typeof actual.QuickLogGrid>[0];
  return {
    QuickLogGrid: (props: Props) => {
      state.onMore = props.onMore;
      state.grid = props;
      return actual.QuickLogGrid(props);
    },
  };
});
vi.mock("./AlertBanners", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./AlertBanners")>();
  type Props = Parameters<typeof actual.AlertBanners>[0];
  return {
    AlertBanners: (props: Props) => {
      state.banners = props;
      return actual.AlertBanners(props);
    },
  };
});
vi.mock("./LongTimerBanner", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./LongTimerBanner")>();
  type Props = Parameters<typeof actual.LongTimerBanner>[0];
  return {
    LongTimerBanner: (props: Props) => {
      state.forgot.push(["banner", props.onForgot]);
      return actual.LongTimerBanner(props);
    },
  };
});
vi.mock("./TimerButtons", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./TimerButtons")>();
  type Props = Parameters<typeof actual.TimerButtons>[0];
  return {
    TimerButtons: (props: Props) => {
      state.link = props.forgot ?? null;
      return actual.TimerButtons(props);
    },
  };
});
vi.mock("./TimerRow", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./TimerRow")>();
  type Props = Parameters<typeof actual.TimerRow>[0];
  return {
    TimerRow: (props: Props) => {
      state.forgot.push(["row", props.onForgot]);
      return actual.TimerRow(props);
    },
  };
});
vi.mock("./EpisodeHomeCards", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./EpisodeHomeCards")>();
  type CardProps = Parameters<typeof actual.EpisodeCard>[0];
  type ReminderProps = Parameters<typeof actual.CloseReminder>[0];
  return {
    EpisodeCard: (props: CardProps) => {
      state.card = props;
      return actual.EpisodeCard(props);
    },
    CloseReminder: (props: ReminderProps) => {
      state.reminder = props;
      return actual.CloseReminder(props);
    },
  };
});
vi.mock("./ReactionAskCard", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./ReactionAskCard")>();
  type Props = Parameters<typeof actual.ReactionAskCard>[0];
  return {
    ReactionAskCard: (props: Props) => {
      state.ask = props;
      return actual.ReactionAskCard(props);
    },
  };
});
vi.mock("@/components/sync/SyncBar", () => ({
  SyncPill: ({ userId }: { userId: string }) => <p>pill:{userId}</p>,
  SyncNotice: () => <p>notice</p>,
}));

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
  feed_interval_min: 180,
} as Baby;

const member = { role: "owner", user_id: "u1" } as FamilyMember;

function render(logs: Record<string, unknown>) {
  state.logs = { refetch: () => {}, error: null, ...logs };
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <SyncBarProvider userId="u1">
        <HomeScreen baby={baby} member={member} userId="u1" />
      </SyncBarProvider>
    </QueryClientProvider>,
  );
}

const at = (time: string) => `2026-11-14T${time}:00.000Z`;
const row = (
  id: string,
  type: string,
  start: string,
  end: string | null,
  details: unknown = {},
): LogRow =>
  ({
    id,
    baby_id: "b1",
    type,
    started_at: at(start),
    ended_at: end === null ? null : at(end),
    details,
    note: null,
    created_by: "u1",
    created_at: at(start),
    updated_at: at(start),
  }) as LogRow;
const bottle = (id: string, time: string) =>
  row(id, "bottle", time, time, { ml: 90, milk: "formula" });
// A fever, a tummy timer past its limit, a running sleep, a feed two hours
// ago, a wet diaper and today's Vitamin D.
const DAY: LogRow[] = [
  row("s1", "sleep", "04:30", null),
  row("t1", "tummy", "04:00", null),
  bottle("f1", "03:00"),
  row("d1", "diaper", "04:00", "04:00", { wet: true, dirty: false }),
  row("m1", "medicine", "01:10", "01:10", {
    name: "Vitamin D",
    amount: 1,
    unit: "giọt",
    antipyretic: false,
  }),
  row("c1", "temperature", "04:50", "04:50", { celsius: 38.5, method: "nach" }),
];
const loaded = (data: LogRow[]) =>
  render({ data, isPending: false, isError: false, fetchStatus: "idle" });

function expectInOrder(html: string, marks: string[]) {
  const found = marks.map((mark) => html.indexOf(mark));
  expect(found[0], marks[0]).toBeGreaterThan(-1);
  for (let i = 1; i < marks.length; i += 1)
    expect(found[i], marks[i]).toBeGreaterThan(found[i - 1]);
}

beforeEach(() => {
  sheets.props = null;
  state.actionError = null;
  state.busy = false;
  state.onMore = null;
  state.grid = null;
  state.weaningOpen = undefined;
  state.first = { data: undefined };
  state.episodes = { data: undefined };
  state.rangeLogs = { data: undefined };
  state.stored = {};
  state.storedAsked = [];
  state.banners = null;
  state.card = null;
  state.reminder = null;
  state.ask = null;
  state.forgot = [];
  state.link = null;
  for (const mock of [
    openActionSheet,
    openInstant,
    openReaction,
    openLate,
    openStopAt,
    startEpisode,
    updateEpisode,
    markStored,
    toast,
    weaning.useWeaningLogs,
    weaning.useFirstSolidsAt,
  ])
    mock.mockClear();
  useRangeLogs.mockReset();
  useRangeLogs.mockImplementation(() => state.rangeLogs);
});

// The loading shapes follow the page of spec 2026-12-24 R26, at the sizes
// of spec 2026-12-24 (lần 2) R27 and R33: the status card 199, the main
// button 56, two rows of five 58 px tiles under a label (8 px under the
// label, 78 px for a tile with its label), then two sections with a 44 px
// title row each: three 96 px stat tiles, and four list rows. The blocks are
// 10 px apart. 23 pulsing blocks in all.
function expectHomeShapes(html: string) {
  expect(html).toContain(
    '<div aria-busy="true" class="flex flex-col gap-2.5">',
  );
  expect(html).not.toContain("h-[300px]");
  expect(html.match(/h-\[199px\] rounded-\[32px\]/g)).toHaveLength(1);
  expect(html).not.toContain("h-[180px]");
  expect(html.match(/h-14 rounded-full/g)).toHaveLength(1);
  expect(html).not.toContain("h-20 rounded-[24px]");
  expect(html.match(/h-\[18px\]/g)).toHaveLength(2);
  expect(html.match(/size-\[58px\] rounded-\[20px\]/g)).toHaveLength(10);
  expect(html.match(/grid grid-cols-5 gap-1/g)).toHaveLength(2);
  expect(
    html.match(
      /<div class="flex flex-col gap-2"><div[^>]*h-\[18px\][^>]*><\/div><div class="grid grid-cols-5 gap-1">/g,
    ),
  ).toHaveLength(2);
  expect(
    html.match(/<div class="flex h-\[78px\] justify-center">/g),
  ).toHaveLength(10);
  expect(html).not.toContain("h-[92px]");
  expect(html.match(/h-24 rounded-\[24px\]/g)).toHaveLength(3);
  expect(html.match(/h-\[60px\]/g)).toHaveLength(4);
  // A 44 px title row opens "24 giờ qua" and "Gần đây".
  const title = '<div class="flex h-11 items-center px-1">';
  expect(html.split(title)).toHaveLength(3);
  expect(html.indexOf(title)).toBeLessThan(html.indexOf("h-24 rounded-[24px]"));
  expect(html.lastIndexOf(title)).toBeGreaterThan(
    html.lastIndexOf("h-24 rounded-[24px]"),
  );
  expect(html.lastIndexOf(title)).toBeLessThan(html.indexOf("h-[60px]"));
  expect(html.match(/kb-pulse/g)).toHaveLength(23);
  expectInOrder(html, [
    "h-[199px]",
    "h-14 rounded-full",
    "size-[58px]",
    "h-24 rounded-[24px]",
    "h-[60px]",
  ]);
}

describe("HomeScreen", () => {
  it("while logs load: the scene's block without a picture, header, sync pill and notice, then the home shapes", () => {
    const html = render({
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: "fetching",
    });
    // Spec 2026-12-24 (lần 2) R28: the pill floats under the three round
    // buttons, 16 + 52 = 68 px from the top of the page and at the right
    // edge of the column, inside the header's layer: it takes no room. It
    // lies on the picture, so it stands on a backing of the page colour and
    // reads there as it does on any page. The red notice still opens the
    // column.
    expect(html).toContain(
      '</header><div class="absolute top-[52px] right-0 flex rounded-full bg-bg"><p>pill:u1</p></div></div>',
    );
    expect(html.match(/pill:u1/g)).toHaveLength(1);
    expect(html).toContain(
      'flex flex-col gap-2.5 print:mt-0"><p>notice</p><div aria-busy="true"',
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain("Thay tã");
    // Spec 2026-12-24 R18: the pose is not known yet.
    expect(html).toContain('data-scene="true"');
    expect(html).not.toContain("/art/scenes/");
    expectHomeShapes(html);
  });

  it("a load error replaces the hero with a retry card; logging buttons stay", () => {
    const html = render({
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error("boom"),
      fetchStatus: "idle",
    });
    expect(html).toContain('role="alert"');
    expect(html).toContain(">Thử lại</button>");
    expect(html).toContain("Thay tã");
    expect(html).not.toContain("Gần đây");
    expect(html).not.toContain('aria-busy="true"');
    expect(html).not.toContain("Cữ bú tiếp");
    // Spec 2026-12-24 R23: no status card, so no main button either.
    expect(html).not.toContain("min-h-14");
    expect(html).not.toContain("Bé ngủ");
  });

  // Spec 2026-12-30 §5.3: it stands where the status card does, over the foot
  // of the scene.
  it("F/C3: the retry card is strong glass", () => {
    const html = render({
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error("boom"),
      fetchStatus: "idle",
    });
    const names =
      /<div role="alert" class="([^"]*)"><p[^>]*>[^<]*<\/p><button[^>]*>Thử lại</
        .exec(html)?.[1]
        .split(" ") ?? [];
    expect(names).toContain("glass-strong");
    expect(names).toContain("border-danger!");
  });

  it("offline at start (paused fetch) keeps the full page so logs can go to the outbox", () => {
    const html = render({
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: "paused",
    });
    expect(html).not.toContain('aria-busy="true"');
    expect(html).toContain("Thay tã");
    expect(html).toContain("Gần đây");
    expect(html).not.toContain("Cữ bú tiếp");
    expect(html).not.toContain(">24 giờ qua<");
    // With no logs known the card says so and the picture is the awake one.
    expect(html).toContain(">Chưa có cữ bú nào gần đây</span>");
    expect(html).toContain('src="/art/scenes/awake-trua-light.svg"');
  });
});

// Spec 2026-11-19 §3.6.
describe("HomeScreen with logs", () => {
  it("stacks the blocks 10 px apart, in the spec's order", () => {
    state.actionError = new Error("boom");
    const html = loaded(DAY);
    // Spec 2026-12-24 R19: the scene, the header over it, then the column,
    // which carries the gap (10 px: spec lần 2 R33) and starts over the
    // bottom of the scene.
    expect(html).toContain(
      '<main class="relative mx-auto flex max-w-md flex-col p-4">',
    );
    // On paper the scene is hidden, so the column and the header drop the
    // offsets that lay them over it (spec R108). Spec lần 2 R22: the column
    // starts at 75% of the scene's height, 0.25 × 244/390 of its width.
    expect(html).toContain(
      '<div class="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-2.5 print:mt-0">',
    );
    expect(html).toContain(
      '<div class="absolute inset-x-4 top-4 z-10 print:static">',
    );
    expect(html).not.toContain("gap-[18px]");
    expectInOrder(html, [
      'data-scene="true"',
      "</header>",
      "cần đi khám ngay",
      "Còn đang nằm sấp không?",
      ">Đang ngủ<",
      ">Cữ bú tiếp<",
      "Bé dậy",
      "Nằm sấp · 1 giờ 00 phút · Ai đó",
      ">Bấm giờ<",
      // Spec 2026-12-24 (lần 2) R25: the text button, with its 15 px clock.
      '<svg width="15" height="15"',
      ">Ghi nhanh<",
      "Có lỗi xảy ra: boom",
      ">24 giờ qua<",
      ">Bình 90 ml</p>",
      // Spec 2026-12-24 (lần 2) R23: the last line of "24 giờ qua".
      ">Vitamin D đã uống 08:10</p></section>",
      ">Gần đây<",
    ]);
  });

  // Spec 2026-12-16 R10, R21, R22 (T10). Spec 2026-12-24 (lần 2) R25, R87:
  // the text button beside "Bấm giờ" is about the timer on the status card;
  // the other running timer keeps the button on its own row.
  it("Quên dừng? on the banner, on the timer row and beside Bấm giờ opens the sheet for that timer", () => {
    const html = loaded(DAY);
    const opened = state.forgot.map(([place, press]) => {
      openStopAt.mockClear();
      press();
      return [place, (openStopAt.mock.calls[0][0] as LogRow).id];
    });
    expect(opened).toEqual([
      ["banner", "t1"],
      ["row", "t1"],
    ]);
    expect(html).toMatch(
      />Bấm giờ<\/h2><button[^>]*><svg width="15"[^>]*>.*?<\/svg>Quên dừng\?<\/button>/,
    );
    expect(state.link?.label).toBe("Quên dừng?");
    expect(state.link?.disabled).toBe(false);
    openStopAt.mockClear();
    state.link?.onClick();
    expect(openStopAt.mock.calls.map(([log]) => (log as LogRow).id)).toEqual([
      "s1",
    ]);
    expect(openLate).not.toHaveBeenCalled();
    // MainActions has no "Quên dừng? Chọn số phút" button any more (R24).
    expect(html).not.toContain("Chọn số phút");
    // Like the button it replaces, it is locked while a timer call runs.
    state.busy = true;
    loaded(DAY);
    expect(state.link?.disabled).toBe(true);
  });

  // Spec 2026-12-24 (lần 2) R25: no timer on the card, so it is about a feed
  // or a sleep that was never timed.
  it("with no timer on the card the text button reads Quên bấm? and opens Ghi sau", () => {
    const html = loaded([bottle("f1", "04:00")]);
    expect(html).toMatch(
      />Bấm giờ<\/h2><button[^>]*><svg width="15"[^>]*>.*?<\/svg>Quên bấm\?<\/button>/,
    );
    expect(html).not.toContain("Quên dừng?");
    expect(state.link?.label).toBe("Quên bấm?");
    // It only opens a sheet, so it is never locked.
    state.busy = true;
    loaded([bottle("f1", "04:00")]);
    expect(state.link?.disabled).toBeFalsy();
    state.link?.onClick();
    expect(openLate).toHaveBeenCalledExactlyOnceWith();
    expect(openStopAt).not.toHaveBeenCalled();
  });

  // Spec 2026-12-24 (lần 2) R72.
  it("sends the toast of its log sheets to the Undo toast every page shares", () => {
    render({ data: [], isPending: false });
    expect(sheets.props?.sheet).toBeNull();
    expect(sheets.props?.onSaved).toBe(showUndo);
    // R74.
    expect(sheets.props?.onDeleted).toBe(showDeleted);
  });

  // Spec 2026-12-16 R34, R35: the rows of "Gần đây" are buttons; no sheet opens by itself.
  it("draws the rows of Gần đây as buttons and no sheet", () => {
    const html = loaded(DAY);
    const recent = html.slice(html.indexOf(">Gần đây<"));
    expect(recent.match(/<li [^>]*><button type="button"/g)).toHaveLength(4);
    expect(html).not.toContain("<dialog");
  });

  it("shows the three status tiles and the Vitamin D time, not the Vitamin D button", () => {
    const html = loaded(DAY);
    expect(html).toContain(">13:00</span>");
    expect(html).toContain(">còn 1g</span>");
    expect(html).toContain(">Bú gần nhất</span>");
    expect(html).toContain(">bình · 90 ml</span>");
    expect(html).toContain(">Tã gần nhất</span>");
    expect(html).toContain(">ướt</span>");
    // Spec 2026-12-24 (lần 2) R23: once, under "24 giờ qua", not in the card.
    expect(html.match(/Vitamin D đã uống/g)).toHaveLength(1);
    expect(html).toContain(
      '<p class="px-1 text-[13px] leading-[18px] text-muted tabular-nums">Vitamin D đã uống 08:10</p></section>',
    );
    expect(html).not.toContain("Ghi Vitamin D hôm nay");
  });

  it("keeps the Vitamin D button in its place, and no Vitamin D line, until the dose is logged", () => {
    state.actionError = new Error("boom");
    const html = loaded(DAY.filter((log) => log.type !== "medicine"));
    expect(html).not.toContain("Vitamin D đã uống");
    expectInOrder(html, [
      ">Ghi nhanh<",
      "Có lỗi xảy ra: boom",
      "Ghi Vitamin D hôm nay",
      ">24 giờ qua<",
    ]);
  });

  // Spec 2026-12-24 R21 and R24, hero state "none".
  it("with nothing to say the card keeps the age and the three columns, and the main button is Bé ngủ", () => {
    const html = loaded([bottle("f1", "04:00")]);
    expect(html.match(/rounded-\[32px\]/g)).toHaveLength(1);
    expect(html).not.toContain("h-px bg-line");
    expect(html).toContain(">14:00</span>");
    expect(html).toContain(">còn 2g</span>");
    expectInOrder(html, [
      "</header>",
      ">2 tháng 4 ngày</span>",
      ">Cữ bú tiếp<",
      "Bé ngủ</button>",
      ">Bấm giờ<",
    ]);
  });

  // Spec 2026-12-24 R17, R20 and R22. NOW is 12:00 in Vietnam.
  it("draws the scene of the pose and the hour, greets by the hour, and shows the age in the card only", () => {
    const asleep = loaded(DAY);
    expect(asleep).toContain('src="/art/scenes/sleep-trua-light.svg"');
    expect(asleep).toContain(">Chào buổi trưa</span>");
    const header = asleep.slice(0, asleep.indexOf("</header>"));
    expect(header).toContain(">Bun</span>");
    expect(header).not.toContain("tháng");
    expect(asleep.match(/>2 tháng 4 ngày<\/span>/g)).toHaveLength(1);
    // A sleep that has ended: the awake scene.
    const awake = loaded([
      row("s0", "sleep", "02:00", "03:00"),
      bottle("f1", "04:00"),
    ]);
    expect(awake).toContain('src="/art/scenes/awake-trua-light.svg"');
    expect(awake).toContain(">Đang thức</span>");
    expect(awake).toContain("Bé ngủ</button>");
  });

  // Spec 2026-12-27 R1, R2. The baby is 65 days old: 90 minutes awake.
  it("says how long the baby has been awake while feeding, and when the feed is late", () => {
    const slept = row("s0", "sleep", "02:00", "03:46");
    const feeding = loaded([
      slept,
      row("b1", "breast", "04:40", null, { side: "left" }),
    ]);
    expectInOrder(feeding, [
      ">Đang bú trái<",
      "Đã thức 1 giờ 14 phút",
      ">nên ngủ 12:16<",
      ">Cữ bú tiếp<",
      "Đổi bên",
    ]);
    const late = loaded([slept, bottle("f1", "01:00")]);
    expectInOrder(late, [
      ">Trễ cữ bú<",
      "Đã thức 1 giờ 14 phút",
      ">Cữ bú tiếp<",
    ]);
    // Said once: the card that is about it has no second row.
    const awake = loaded([slept, bottle("f1", "04:00")]);
    expect(awake).toContain(">Đang thức</span>");
    expect(awake).toContain("nên ngủ khoảng 12:16");
    expect(awake).not.toContain("Đã thức");
  });

  it("says nothing about being awake while a sleep timer runs, also beside a feed", () => {
    const slept = row("s0", "sleep", "02:00", "03:00");
    const asleep = [slept, row("s1", "sleep", "04:30", null)];
    expect(loaded(asleep)).not.toContain("Đã thức");
    const fed = row("b1", "breast", "04:40", null, { side: "left" });
    expect(loaded([...asleep, fed])).toContain(">Đang bú trái<");
    expect(loaded([...asleep, fed])).not.toContain("Đã thức");
  });

  // Spec 2026-12-24 R103: the scene follows the sleep, whatever else runs.
  it("a feed running beside a sleep still shows the sleeping scene", () => {
    const html = loaded([
      row("s1", "sleep", "04:30", null),
      row("b1", "breast", "04:40", null, { side: "left" }),
    ]);
    expect(html).toContain('src="/art/scenes/sleep-trua-light.svg"');
  });

  it("shows only the non-zero totals, and no totals line when both are zero", () => {
    expect(loaded(DAY)).toContain(">Bình 90 ml</p>");
    const html = loaded([DAY[3]]);
    expect(html).toContain(">24 giờ qua<");
    expect(html).not.toMatch(/<p[^>]*>(Bình|Tã bẩn) /);
  });

  // Spec 2026-11-19 §5.4.
  it("Khác opens the + sheet with only the Khác group, whatever the click passes", () => {
    loaded(DAY);
    state.onMore?.({ type: "click" });
    expect(openActionSheet.mock.calls).toEqual([[["other"]]]);
  });
});

// Spec 2026-12-30 R30, R32, R107 (T9): the "Ghi nhanh" row follows the phase
// of Ăn dặm that the context reports.
describe("HomeScreen and the six tiles of Ghi nhanh", () => {
  it("B4a G2: the handler the row gets opens the sheet of the type it is called with, Ăn dặm too", () => {
    loaded(DAY);
    (state.grid?.onInstant as (type: string) => void)("solids");
    expect(openInstant).toHaveBeenCalledExactlyOnceWith("solids");
  });

  it("B4a C4: six 52 px tiles while the context says the phase is open, the five 58 px tiles without that field", () => {
    state.weaningOpen = true;
    const open = loaded(DAY);
    expect(state.grid?.solids).toBe(true);
    expect(open.match(/size-\[52px\]/g)).toHaveLength(6);
    // The timer row keeps its five.
    expect(open.match(/size-\[58px\]/g)).toHaveLength(5);
    expectInOrder(open, [">Bấm giờ<", ">Ghi nhanh<", ">Ăn dặm</span>"]);

    state.weaningOpen = undefined;
    const closed = loaded(DAY);
    expect(state.grid?.solids).not.toBe(true);
    expect(closed).not.toContain("size-[52px]");
    expect(closed.match(/size-\[58px\]/g)).toHaveLength(10);
    expect(closed).not.toContain(">Ăn dặm</span>");
  });
});

// Spec 2026-12-30 R18, R43, R44, §5.1 (T19): "Bản ghi" and "Thêm bản ghi" get
// the phase; the page itself never reads the whole-life list of Ăn dặm.
describe("HomeScreen and the log sheets of Ăn dặm", () => {
  it("B4b G4, C1/G4, E1/G1: with no sheet open, the whole-life list of Ăn dặm is not asked for, whatever the phase", () => {
    // A meal with a new food too: the card that asks about it goes by the list
    // of the page.
    const fresh = row("w1", "solids", "03:00", "03:00", {
      items: [{ id: "trung", fresh: true }],
      amount: "some",
    });
    for (const open of [undefined, false, true]) {
      state.weaningOpen = open;
      loaded([...DAY, fresh]);
      expect(sheets.props?.sheet).toBeNull();
    }
    expect(weaning.useWeaningLogs).not.toHaveBeenCalled();
  });

  it("B4b C26: hands the phase of Ăn dặm to its log sheets", () => {
    state.weaningOpen = true;
    loaded(DAY);
    expect(sheets.props?.weaningOpen).toBe(true);
    state.weaningOpen = false;
    loaded(DAY);
    expect(sheets.props?.weaningOpen).toBe(false);
  });
});

// Spec 2026-12-30 R28, R90–R93, R107, R114 (T26, T29): the card "Ăn dặm hôm
// nay". The baby is 65 days old, in a stage that advises no number of meals.
describe("HomeScreen and the card Ăn dặm hôm nay", () => {
  const meal = (...ids: string[]) =>
    row("w1", "solids", "03:00", "03:00", {
      items: ids.map((id) => ({ id })),
      amount: "some",
    });
  const VITAMIN_D = DAY[4];
  const LONG_AGO = { data: "2026-10-01T02:00:00.000Z" };

  it("C1/G3: where the phase is not open there is no card and no link to the page", () => {
    for (const open of [undefined, false]) {
      state.weaningOpen = open;
      const html = loaded([meal("chao")]);
      expect(html).toContain("Ăn dặm · cháo · vừa");
      expect(html).not.toContain("Ăn dặm hôm nay");
      expect(html).not.toContain("/an-dam");
    }
  });

  it("C1/C30: the card stands between the Vitamin D button and 24 giờ qua, and the whole of it leads to the page", () => {
    state.weaningOpen = true;
    state.first = LONG_AGO;
    const html = loaded([meal("chao", "bi_do")]);
    expectInOrder(html, [
      "Ghi Vitamin D hôm nay",
      'href="/an-dam?tu=hom-nay"',
      "Ăn dặm hôm nay",
      // No "nên … bữa" at this age.
      ">Đã ăn 1 bữa<",
      "Còn thiếu",
      "Bữa sau nên có đạm và chất béo.",
      ">24 giờ qua<",
    ]);
    const card = /<a [^>]*href="\/an-dam\?tu=hom-nay".*?<\/a>/s.exec(html)?.[0];
    expect(card).toContain("Ăn dặm hôm nay");
    expect(card).toContain("Bữa sau nên có đạm và chất béo.");
    expect(html.match(/\/an-dam/g)).toHaveLength(1);
  });

  it("C1/C31: with Vitamin D logged the card is still between Ghi nhanh and 24 giờ qua", () => {
    state.weaningOpen = true;
    state.first = LONG_AGO;
    const html = loaded([meal("chao", "bi_do"), VITAMIN_D]);
    expect(html).not.toContain("Ghi Vitamin D hôm nay");
    expectInOrder(html, [">Ghi nhanh<", "Ăn dặm hôm nay", ">24 giờ qua<"]);
  });

  it("C1/C32: the query of the first meal is on only where the phase is open", () => {
    state.weaningOpen = true;
    loaded(DAY);
    expect(weaning.useFirstSolidsAt.mock.calls).toEqual([["b1", true]]);
    weaning.useFirstSolidsAt.mockClear();
    state.weaningOpen = false;
    loaded(DAY);
    expect(weaning.useFirstSolidsAt.mock.calls).toEqual([["b1", false]]);
  });

  it("C1/C33: without the list of logs there is no card, so an unread day is not said to be empty", () => {
    state.weaningOpen = true;
    // With an empty list that did load, the card says so.
    expect(loaded([])).toContain("Chưa ghi bữa nào");
    for (const logs of [
      { isPending: true, isError: false, fetchStatus: "paused" },
      {
        isPending: false,
        isError: true,
        error: new Error("boom"),
        fetchStatus: "idle",
      },
    ]) {
      const html = render({ data: undefined, ...logs });
      expect(html).toContain(">Ghi nhanh<");
      expect(html).not.toContain("Ăn dặm hôm nay");
      expect(html).not.toContain("Chưa ghi bữa nào");
    }
  });

  it("C1/C34: the meal of today is the first one when the query says there is none; without an answer nothing is judged", () => {
    state.weaningOpen = true;
    state.first = { data: null };
    const learning = loaded([meal("chao", "bi_do")]);
    expect(learning).toContain("Đang tập ăn");
    expect(learning).toContain("14 ngày đầu Kim Bun chưa chấm thiếu chất.");
    state.first = { data: undefined };
    const unknown = loaded([meal("chao", "bi_do")]);
    expect(unknown).toContain(">Đã ăn 1 bữa<");
    for (const text of ["Đang tập ăn", "Còn thiếu", "Đủ 4 nhóm", "Bữa sau"])
      expect(unknown, text).not.toContain(text);
  });
});

// Spec 2026-12-30 R57, R59, R60, R107, R122 (T19): the card that asks, in the
// day after a meal with a new food, whether anything was odd.
describe("HomeScreen and the card that asks after a new food", () => {
  const ASKED = "kb.weaning.reactionAskedAt.w1";
  const TITLE = "Bun vừa thử trứng lần đầu";
  const FRESH = row("w1", "solids", "03:00", "03:00", {
    items: [{ id: "trung", fresh: true }, { id: "chao" }],
    amount: "some",
  });
  const press = (html: string, text: string) => {
    // The card is drawn from the handlers HomeScreen gave it.
    expect(html).toContain(`>${text}</button>`);
    expect(state.ask).not.toBeNull();
    const handler =
      text === "Không có gì" ? state.ask?.onNothing : state.ask?.onReaction;
    (handler as (event: unknown) => void)({ type: "click" });
  };

  beforeEach(() => {
    state.weaningOpen = true;
  });

  it("E1/C22: it stands after the cards of the illness and before the status card, once", () => {
    state.episodes = { data: [episode("ep1", "2026-11-12T02:00:00Z")] };
    state.rangeLogs = { data: [] };
    const html = loaded([FRESH, bottle("f1", "04:00")]);
    expectInOrder(html, [
      ">Đang ốm · ngày 3</span>",
      "Đợt ốm bắt đầu 12/11 xong chưa?",
      ">Chưa</button>",
      `>${TITLE}</h2>`,
      "Lúc 10:00. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?",
      ">Không có gì</button>",
      ">Ghi phản ứng</button>",
      // The status card.
      "rounded-[32px]",
      ">Cữ bú tiếp<",
    ]);
    expect(html.split(TITLE)).toHaveLength(2);
  });

  it("E1/C23: Không có gì is kept on this device for that meal; Ghi phản ứng opens the sheet about that meal", () => {
    const html = loaded([FRESH]);
    press(html, "Không có gì");
    expect(markStored.mock.calls).toEqual([[ASKED, NOW]]);
    expect(openReaction).not.toHaveBeenCalled();
    press(html, "Ghi phản ứng");
    expect(openReaction.mock.calls).toEqual([[{ meal: "w1" }]]);
    expect(markStored).toHaveBeenCalledTimes(1);
  });

  it("E1/C24: no card once this device has the answer, nor before the device was read", () => {
    expect(loaded([FRESH])).toContain(TITLE);
    for (const at of [NOW.getTime() - 3_600_000, undefined]) {
      state.stored = { [ASKED]: at };
      expect(loaded([FRESH])).not.toContain(TITLE);
    }
  });

  it("E1/C25: no card, and no key of Ăn dặm read, where the phase is not open or the list has not loaded", () => {
    const weaningKeys = () =>
      state.storedAsked.filter((key) => key.startsWith("kb.weaning"));
    expect(loaded([FRESH])).toContain(TITLE);
    expect(weaningKeys()).toEqual([ASKED]);
    state.storedAsked = [];
    for (const open of [undefined, false]) {
      state.weaningOpen = open;
      expect(loaded([FRESH])).not.toContain("lần đầu");
    }
    state.weaningOpen = true;
    for (const logs of [
      { isPending: true, isError: false, fetchStatus: "paused" },
      { isPending: true, isError: false, fetchStatus: "fetching" },
    ])
      expect(render({ ...logs, data: undefined })).not.toContain("lần đầu");
    expect(weaningKeys()).toEqual([]);
  });
});

const episode = (
  id: string,
  start: string,
  end: string | null = null,
): EpisodeRow => ({
  id,
  baby_id: "b1",
  started_at: start,
  ended_at: end,
  created_by: "u1",
  created_at: start,
  updated_at: start,
});
const QUESTION =
  "Mở một đợt ốm để gom nhiệt độ, thuốc và triệu chứng vào một chỗ?";
// DAY has a fever of 38,5 at 11:50; the baby is 65 days old, so the banner
// is the red one for babies under 3 months.
const FEVER_BANNER = "Bé dưới 3 tháng sốt ≥ 38°C: cần đi khám ngay.";

// Spec 2026-11-26 §7.2 and §5.5.
describe("HomeScreen: the invite to start an illness episode", () => {
  it("rides on the fever banner when the baby has no open episode", () => {
    state.episodes = {
      data: [episode("old", "2026-11-01T01:00:00Z", "2026-11-03T01:00:00Z")],
    };
    const html = loaded(DAY);
    expect(html.indexOf(FEVER_BANNER)).toBeLessThan(html.indexOf(QUESTION));
    expect(state.banners?.invite).toMatchObject({
      alertKey: "fever-infant",
      busy: false,
    });
    // No open episode: no card, no reminder, and the open episode's logs are
    // not read.
    expect(html).not.toContain("Đang ốm");
    expect(useRangeLogs).toHaveBeenLastCalledWith("b1", "", null, false);
  });

  it("is not offered before the episodes are known, nor after Không on this device", () => {
    expect(loaded(DAY)).not.toContain(QUESTION);
    expect(state.banners?.invite).toBeNull();
    state.episodes = { data: [] };
    state.stored = {
      "kb.illness.inviteDismissedAt.b1": NOW.getTime() - 3_600_000,
    };
    expect(loaded(DAY)).not.toContain(QUESTION);
  });

  it("Bắt đầu đợt ốm starts at the first fever reading and stays on Hôm nay; Không is kept on this device", () => {
    state.episodes = { data: [] };
    loaded(DAY);
    const invite = state.banners?.invite as {
      onStart: () => void;
      onDismiss: () => void;
    };
    invite.onStart();
    expect(startEpisode).toHaveBeenCalledOnce();
    const [variables, options] = startEpisode.mock.calls[0];
    expect(variables).toEqual({ startedAt: at("04:50") });
    expect(options.onSuccess).toBeUndefined();
    options.onError(new Error("boom"));
    expect(toast).toHaveBeenCalledWith("Có lỗi xảy ra: boom");
    invite.onDismiss();
    expect(markStored).toHaveBeenCalledWith(
      "kb.illness.inviteDismissedAt.b1",
      NOW,
    );
  });
});

// Spec §7.1 and §7.3.
describe("HomeScreen with an open illness episode", () => {
  // Opened two days ago, at 09:00 Vietnam time.
  const open = episode("ep1", "2026-11-12T02:00:00Z");

  it("the card sits under the banners and the long timer, above the hero; no invite", () => {
    state.episodes = { data: [open] };
    state.rangeLogs = { data: DAY };
    const html = loaded(DAY);
    expectInOrder(html, [
      "cần đi khám ngay",
      "Còn đang nằm sấp không?",
      ">Đang ốm · ngày 3</span>",
      "Đang sốt · 38,5°C\u00a0lúc\u00a011:50",
      ">Đang ngủ<",
    ]);
    expect(html).toContain('href="/dot-om/chi-tiet?id=ep1&amp;tu=hom-nay"');
    expect(html).not.toContain(QUESTION);
    expect(useRangeLogs).toHaveBeenLastCalledWith(
      "b1",
      "2026-11-12T02:00:00Z",
      null,
      true,
    );
    // Fever 10 minutes ago: nothing to remind.
    expect(html).not.toContain("48 giờ");
  });

  it("the three buttons of the card open the quick-log sheets", () => {
    state.episodes = { data: [open] };
    state.rangeLogs = { data: DAY };
    loaded(DAY);
    (state.card?.onLog as (type: string) => void)("symptom");
    expect(openInstant).toHaveBeenCalledWith("symptom");
  });

  it("the card has no state line while the episode's logs load", () => {
    state.episodes = { data: [open] };
    const html = loaded(DAY);
    expect(html).toContain(">Đang ốm · ngày 3</span>");
    expect(html).not.toContain("Đang sốt ·");
    expect(html).not.toContain("48 giờ");
  });

  it("48 quiet hours: the reminder right under the card; Bé đã khỏi closes, Chưa waits a day", () => {
    state.episodes = { data: [open] };
    state.rangeLogs = { data: [] };
    const html = loaded([]);
    expectInOrder(html, [
      ">Đang ốm · ngày 3</span>",
      "48 giờ qua không có triệu chứng hay liều hạ sốt nào",
      "Đợt ốm bắt đầu 12/11 xong chưa?",
      ">Bé đã khỏi</button>",
      ">Chưa</button>",
      ">Bấm giờ<",
    ]);
    const reminder = state.reminder as {
      onClose: () => void;
      onSnooze: () => void;
    };
    reminder.onClose();
    expect(updateEpisode).toHaveBeenCalledOnce();
    const [variables, options] = updateEpisode.mock.calls[0];
    expect(variables).toEqual({
      id: "ep1",
      patch: { ended_at: NOW.toISOString() },
    });
    options.onSuccess();
    expect(toast).toHaveBeenCalledWith("Đã đóng đợt ốm");
    reminder.onSnooze();
    expect(markStored).toHaveBeenCalledWith(
      "kb.illness.closeSnoozedAt.ep1",
      NOW,
    );
  });

  it("no reminder for a day after Chưa on this device", () => {
    state.episodes = { data: [open] };
    state.rangeLogs = { data: [] };
    state.stored = {
      "kb.illness.closeSnoozedAt.ep1": NOW.getTime() - 3_600_000,
    };
    expect(loaded([])).not.toContain("48 giờ");
  });
});

// Spec 2026-12-13 R36, as changed by spec 2026-12-24 (lần 2) R24 and R25: one
// way to "Ghi sau" on the home page, the text button beside "Bấm giờ".
describe("HomeScreen 'Ghi sau' entries", () => {
  it("offers it beside Bấm giờ only, and only while no timer is on the card", () => {
    // Fed four hours ago with a three-hour interval: the card is overdue.
    const overdue = loaded([bottle("f1", "01:00")]);
    expect(overdue).toContain(">Trễ cữ bú<");
    expect(overdue).toContain("</svg>Quên bấm?</button>");
    expect(overdue).not.toContain("Ghi sau");
    expect(overdue).not.toContain("ghi sau");
    // A sleep timer is running: the text button is about that timer.
    const running = loaded(DAY);
    expect(running).not.toContain("Quên bấm?");
    expect(running).not.toContain("ghi sau");
  });
});
