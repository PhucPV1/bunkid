import { renderToStaticMarkup } from "react-dom/server";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { artMark } from "@/components/ui/testTree";
import { MILESTONES as MILESTONE_CONTENT } from "@/lib/content/milestones";
import { HEALTH_GROWTH, HEALTH_TILES } from "@/lib/nav";
import { statsFetchSince } from "@/lib/rules/dailyStats";
import { addDays, vnDayRange } from "@/lib/rules/days";
import type { LogLike } from "@/lib/rules/describeLog";
import {
  bowl,
  logOn,
  mealOn,
  TYPED_MEAL,
  weekOfMeals,
} from "@/lib/rules/testMeals";
import type { Baby, GrowthRow, VaccineDoseRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { HealthScreen } from "./HealthScreen";

const state = vi.hoisted(() => ({
  growth: {} as Record<string, unknown>,
  doses: {} as Record<string, unknown>,
  tables: {} as Record<string, unknown>,
  logs: {} as Record<string, unknown>,
  marks: {} as Record<string, unknown>,
  photos: {} as Record<string, unknown>,
  // Whether the phase of Ăn dặm on this device is open; what its two queries
  // answer, and what each was asked with.
  weaningOpen: false,
  first: {} as Record<string, unknown>,
  firstAsked: [] as unknown[][],
  weaning: {} as Record<string, unknown>,
  weaningAsked: [] as unknown[][],
}));
const useGrowth = vi.hoisted(() => vi.fn());
const useWhoTable = vi.hoisted(() => vi.fn());
const useVaccineDoses = vi.hoisted(() => vi.fn());
const useStatsLogs = vi.hoisted(() => vi.fn());
const useMilestones = vi.hoisted(() => vi.fn());
const usePhotos = vi.hoisted(() => vi.fn());
// Four doses: one at birth, two at two months (one of them in a group), one late.
const content = vi.hoisted(() => {
  const base = {
    protects: ["X"],
    source: "https://example.org",
    reviewedAt: "2026-11-14",
  };
  return {
    title: "Lịch tiêm",
    disclaimer: "Lịch tham khảo.",
    reviewedAt: "2026-11-14",
    groups: [
      {
        code: "dtp_combo",
        name: "Bạch hầu, ho gà, uốn ván",
        series: [
          { code: "6in1", name: "6 trong 1", program: "dich_vu" },
          { code: "tcmr_5in1", name: "5 trong 1", program: "tcmr" },
        ],
      },
    ],
    doses: [
      {
        ...base,
        code: "bcg",
        doseNo: 1,
        name: "Lao (BCG)",
        program: "tcmr",
        recommendedAgeDays: 0,
        minAgeDays: 0,
      },
      {
        ...base,
        code: "hexa",
        doseNo: 1,
        name: "6 trong 1 mũi 1",
        program: "dich_vu",
        group: "dtp_combo",
        series: "6in1",
        recommendedAgeDays: 60,
        minAgeDays: 42,
      },
      {
        ...base,
        code: "pcv",
        doseNo: 1,
        name: "Phế cầu mũi 1",
        program: "dich_vu",
        recommendedAgeDays: 60,
        minAgeDays: 42,
      },
      {
        ...base,
        code: "mmr",
        doseNo: 1,
        name: "Sởi mũi 1",
        program: "tcmr",
        recommendedAgeDays: 270,
        minAgeDays: 270,
      },
    ],
  };
});

vi.mock("@/lib/content/vaccines", () => ({ VACCINES: content }));
vi.mock("@/lib/data/growth", () => ({ useGrowth, useWhoTable }));
vi.mock("@/lib/data/vaccines", () => ({ useVaccineDoses }));
vi.mock("@/lib/data/logs", () => ({ useStatsLogs }));
vi.mock("@/lib/data/milestones", () => ({ useMilestones }));
vi.mock("@/lib/data/photos", () => ({ usePhotos }));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({ weaningOpen: state.weaningOpen }),
}));
vi.mock("@/lib/data/weaning", () => ({
  useFirstSolidsAt: (...args: unknown[]) => {
    state.firstAsked.push(args);
    return state.first;
  },
  useWeaningLogs: (...args: unknown[]) => {
    state.weaningAsked.push(args);
    return state.weaning;
  },
}));

const LOADING = {
  data: undefined,
  isPending: true,
  isError: false,
  error: null,
  fetchStatus: "fetching",
};
const OFFLINE = { ...LOADING, fetchStatus: "paused" };
const FAILED = {
  ...LOADING,
  isPending: false,
  isError: true,
  error: new Error("boom"),
  fetchStatus: "idle",
};
const loaded = (data: unknown[]) => ({
  data,
  isPending: false,
  isError: false,
  error: null,
  fetchStatus: "idle",
});

// WHO tables whose median never changes, so z = (value / median − 1) × 8:
// 5,5 kg and 58,5 cm sit exactly on the median.
const flat = (median: number) => ({
  data: {
    rows: Array.from({ length: 1857 }, (_, day) => [day, 1, median, 0.125]),
  },
  isPending: false,
  isError: false,
  error: null,
  fetchStatus: "idle",
});
const TABLES = { wfa: flat(5.5), lhfa: flat(58.5), hcfa: flat(38) };

const CHOSEN = { dtp_combo: "6in1" };
const [VACCINE, MILESTONES, MEMORIES, STATS] = HEALTH_TILES;
const LINE = "line-clamp-2 text-[13px] leading-[18px]";
// Where the growth card starts: everything before it is the header and
// "Cần chú ý", whose rows link to the same pages as the card and the tiles.
const TRACK = "from-cat-tummy/10";

const measure = (
  measured_on: string,
  weight_g: number | null,
  length_cm: number | null = 58.5,
) =>
  ({
    id: `g-${measured_on}`,
    baby_id: "b1",
    measured_on,
    weight_g,
    length_cm,
    head_cm: null,
  }) as GrowthRow;

const done = (code: string) =>
  ({
    id: `row-${code}`,
    baby_id: "b1",
    vaccine_code: code,
    dose_no: 1,
    status: "done",
    given_on: "2026-11-15",
    due_on_override: null,
  }) as VaccineDoseRow;

function render(
  query: {
    growth?: unknown;
    doses?: unknown;
    tables?: boolean;
    logs?: unknown;
    marks?: unknown;
    photos?: unknown;
    choices?: Record<string, string>;
  } = {},
  dob = "2026-09-14",
  target: number | null = null,
) {
  state.growth = (query.growth ?? LOADING) as Record<string, unknown>;
  state.doses = (query.doses ?? LOADING) as Record<string, unknown>;
  state.tables = query.tables ? TABLES : {};
  state.logs = (query.logs ?? LOADING) as Record<string, unknown>;
  state.marks = (query.marks ?? LOADING) as Record<string, unknown>;
  state.photos = (query.photos ?? LOADING) as Record<string, unknown>;
  const baby = {
    id: "b1",
    family_id: "f1",
    name: "Bun",
    dob,
    vaccine_choices: query.choices ?? CHOSEN,
    father_height_cm: null,
    mother_height_cm: null,
    target_height_cm: target,
  } as unknown as Baby;
  return renderToStaticMarkup(<HealthScreen baby={baby} />);
}

// One link of the page: from its href to the end of the link.
function link(html: string, href: string) {
  const from = html.indexOf(`href="${href}"`);
  expect(from, href).toBeGreaterThan(-1);
  return html.slice(from, html.indexOf("</a>", from));
}

beforeAll(() => {
  useGrowth.mockImplementation(() => state.growth);
  useWhoTable.mockImplementation(
    (indicator: string) => state.tables[indicator] ?? LOADING,
  );
  useVaccineDoses.mockImplementation(() => state.doses);
  useStatsLogs.mockImplementation(() => state.logs);
  useMilestones.mockImplementation(() => state.marks);
  usePhotos.mockImplementation(() => state.photos);
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-20T05:00:00Z")); // 12:00 giờ VN
});
afterAll(() => vi.useRealTimers());
// Unless a test says otherwise the phase of Ăn dặm is not open.
beforeEach(() => {
  state.weaningOpen = false;
  state.first = { data: undefined };
  state.firstAsked = [];
  state.weaning = { data: undefined };
  state.weaningAsked = [];
});

// Spec 2026-11-25 §3.4 and 2026-12-24 §5.4.
describe("HealthScreen", () => {
  it("is titled Lớn lên with the baby's name and age under it, and no back link", () => {
    const page = render();
    expect(page).toContain(">Lớn lên</h1>");
    expect(page).toContain(
      '<p class="px-1 text-[15px] leading-5 text-muted">Bun · 2 tháng 6 ngày</p>',
    );
    expect(page).not.toContain("Sức khỏe");
    expect(page).not.toContain(ICON_PATHS.chevronLeft);
  });

  it("has no Theo dõi title: the growth card, then the four tiles", () => {
    const page = render();
    expect(page).not.toContain("Theo dõi");
    const order = [
      "Tăng trưởng",
      "Tiêm chủng",
      "Mốc phát triển",
      "Sổ kỷ niệm",
      "Thống kê",
    ].map((t) => page.indexOf(`>${t}<`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The card and the grid of tiles are 10 px apart, as are the tiles.
    expect(page).toContain(
      '<div class="flex flex-col gap-2.5"><a class="flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink bg-bg bg-linear-to-b from-cat-tummy/10 to-cat-tummy/10" href="/tang-truong">',
    );
    expect(page).toContain('</a><div class="grid grid-cols-2 gap-2.5"><a ');
    expect(page.match(/grid grid-cols-2 gap-2\.5/g)).toHaveLength(1);
    expect(page.match(/min-h-\[140px\]/g)).toHaveLength(4);
  });

  it("links the card and the tiles, each with its art icon", () => {
    const page = render();
    for (const item of [HEALTH_GROWTH, ...HEALTH_TILES]) {
      expect(page).toContain(`href="${item.href}"`);
      expect(page).toContain(artMark(item.art!));
    }
    expect(
      page.match(/viewBox="0 0 64 64" width="44" height="44"/g),
    ).toHaveLength(5);
  });

  // Spec 2026-12-24 (lần 2) R36: "Khi bé ốm" moved to the Chăm sóc tab, the
  // red emergency card with it. The page ends with the grid of tiles.
  it("has no Khi bé ốm section and links none of the Chăm sóc pages", () => {
    const page = render();
    expect(page).not.toContain("Khi bé ốm");
    expect(page).not.toContain("<h2");
    for (const href of [
      "/tien-ich",
      "/khan-cap",
      "/trieu-chung",
      "/dot-om",
      "/benh-thuong-gap",
      "/bao-cao",
      "/on-trang",
      "/nhac",
      "/bong-be",
    ])
      expect(page, href).not.toContain(`href="${href}"`);
    expect(page).not.toContain("bg-danger-solid");
    for (const name of ["phone", "calendar", "thermo", "book", "doc"] as const)
      expect(page, name).not.toContain(`d="${ICON_PATHS[name]}"`);
    expect(page.endsWith("</a></div></div></main>")).toBe(true);
  });

  it("has neither the two old cards nor the Thống kê row", () => {
    const page = render();
    expect(page).not.toContain("min-h-28");
    expect(page).not.toContain("min-h-32");
    expect(page).not.toContain(">Phát triển<");
    expect(page).not.toContain("Biểu đồ ngủ, bú, tã 7 và 14 ngày");
    for (const name of ["ruler", "syringe", "star", "chart"] as const)
      expect(page, name).not.toContain(`d="${ICON_PATHS[name]}"`);
    expect(page.match(/href="\/thong-ke"/g)).toHaveLength(1);
  });

  it("reads the growth, the vaccine doses, the milestone marks and the photos of this baby", () => {
    for (const hook of [useGrowth, useVaccineDoses, useMilestones, usePhotos])
      hook.mockClear();
    render();
    for (const hook of [useGrowth, useVaccineDoses, useMilestones, usePhotos])
      expect(hook).toHaveBeenCalledExactlyOnceWith("b1");
  });
});

// Spec 2026-11-25 §4, rows 2 and 3.
describe("HealthScreen: Cần chú ý", () => {
  it.each([
    ["loading", LOADING],
    ["offline", OFFLINE],
    ["after an error", FAILED],
  ])("%s: the section is not drawn, and nothing pulses", (_, q) => {
    const page = render({ growth: q, doses: q });
    expect(page).not.toContain("Cần chú ý");
    expect(page).not.toContain("kb-pulse");
    expect(page).not.toContain('role="alert"');
    expect(page).not.toContain("text-warn");
  });

  it("an overdue dose is the first block of the page, in warn", () => {
    const page = render({ doses: loaded([]) });
    expect(page.indexOf(">Cần chú ý<")).toBeGreaterThan(-1);
    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(TRACK));
    const row = link(page, "/tiem-chung");
    expect(row).toContain(">Quá hạn: Lao (BCG)</span>");
    expect(row).toContain(
      '<span class="text-[13px] font-semibold text-warn">Hẹn 14/09</span>',
    );
    expect(row).toContain(`d="${ICON_PATHS.syringe}"`);
  });

  it("a dose due within 14 days is listed with the days left, not in warn", () => {
    const page = render({ doses: loaded([done("bcg")]) }, "2026-09-28");
    const row = link(page, "/tiem-chung");
    expect(row).toContain(">6 trong 1 mũi 1</span>");
    expect(row).toContain(
      '<span class="text-[13px] text-muted">Hẹn 28/11 · còn 8 ngày</span>',
    );
    expect(page).not.toContain("text-warn");
  });

  it("a dose further away gives no section", () => {
    const page = render({
      doses: loaded([done("bcg"), done("hexa"), done("pcv")]),
    });
    expect(page).not.toContain("Cần chú ý");
  });
});

// Spec 2026-11-25 §4, rows 5 and 6. "Now" is noon on 20/11 in Việt Nam, so
// the habits read 13/11 to 19/11; the baby is 67 days old (sleep 14–17 hours).
describe("HealthScreen: habits in Cần chú ý", () => {
  // One log a day over the seven days, from 02:00 Việt Nam time.
  const everyDay = (type: "sleep" | "tummy", minutes: number): LogLike[] =>
    Array.from({ length: 7 }, (_, i) => {
      const start = Date.parse(
        `${addDays("2026-11-20", i - 7)}T02:00:00+07:00`,
      );
      return {
        type,
        started_at: new Date(start).toISOString(),
        ended_at: new Date(start + minutes * 60_000).toISOString(),
        details: {},
      };
    });
  const SHORT = [...everyDay("sleep", 13 * 60 + 30), ...everyDay("tummy", 15)];

  it("reads the logs of the last 14 days, the query the Thống kê page already uses", () => {
    useStatsLogs.mockClear();
    render();
    expect(useStatsLogs).toHaveBeenCalledExactlyOnceWith(
      "b1",
      statsFetchSince(vnDayRange(new Date("2026-11-20T05:00:00Z"), 14)),
    );
  });

  it.each([
    ["loading", LOADING],
    ["offline", OFFLINE],
    ["after an error", FAILED],
    ["nothing logged", loaded([])],
  ])("logs %s: no habit row", (_, q) => {
    expect(render({ logs: q })).not.toContain("Cần chú ý");
  });

  it("sleep under the norm: a warn row that opens Thống kê", () => {
    const page = render({ logs: loaded(everyDay("sleep", 13 * 60 + 30)) });
    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(TRACK));
    const row = link(page, "/thong-ke");
    expect(row).toContain(">Ngủ ít hơn chuẩn</span>");
    expect(row).toContain(
      '<span class="text-[13px] font-semibold text-warn">13,5 giờ mỗi ngày · nên 14–17 giờ</span>',
    );
    expect(row).toContain(`d="${ICON_PATHS.moon}"`);
    expect(page).not.toContain("Nằm sấp còn ít");
  });

  it("tummy time short: a warn row that opens the Chiều cao page", () => {
    const page = render({ logs: loaded(everyDay("tummy", 15)) });
    const row = link(page, "/tang-truong/chieu-cao?tu=lon-len");
    expect(row).toContain(">Nằm sấp còn ít</span>");
    expect(row).toContain(
      '<span class="text-[13px] font-semibold text-warn">15 phút mỗi ngày · nên từ 30 phút</span>',
    );
    expect(row).toContain(`d="${ICON_PATHS.smile}"`);
    expect(page).not.toContain("Ngủ ít hơn chuẩn");
  });

  it("enough sleep and tummy time: no row", () => {
    const logs = [...everyDay("sleep", 15 * 60), ...everyDay("tummy", 40)];
    expect(render({ logs: loaded(logs) })).not.toContain("Cần chú ý");
  });

  it("the habit rows come after the vaccine row, sleep before tummy time", () => {
    const page = render({ doses: loaded([]), logs: loaded(SHORT) });
    const order = [
      ">Quá hạn: Lao (BCG)<",
      ">Ngủ ít hơn chuẩn<",
      ">Nằm sấp còn ít<",
      TRACK,
    ].map((text) => page.indexOf(text));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("a child of one year or more has no tummy row", () => {
    const page = render({ logs: loaded(SHORT) }, "2025-11-20");
    expect(page).not.toContain("Nằm sấp còn ít");
  });
});

// Spec 2026-11-25 §4, row 4. The baby was born on 14/09 and today is 20/11:
// under one year, so a measurement is due 30 days after the last one.
describe("HealthScreen: Đến kỳ đo in Cần chú ý", () => {
  it("the last measurement is 30 days old or more: a plain row that opens Tăng trưởng", () => {
    const page = render({ growth: loaded([measure("2026-10-21", 5500)]) });
    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(TRACK));
    const row = link(page, "/tang-truong");
    expect(row).toContain(">Đến kỳ đo</span>");
    expect(row).toContain(
      '<span class="text-[13px] text-muted">Lần đo gần nhất 21/10</span>',
    );
    expect(row).toContain(`d="${ICON_PATHS.ruler}"`);
  });

  it("measured less than 30 days ago: no row", () => {
    const page = render({ growth: loaded([measure("2026-10-22", 5500)]) });
    expect(page).not.toContain("Đến kỳ đo");
  });

  it("never measured, 30 days after birth: says so", () => {
    const page = render({ growth: loaded([]) });
    expect(link(page, "/tang-truong")).toContain(
      '<span class="text-[13px] text-muted">Chưa có lần đo nào</span>',
    );
    expect(render({ growth: loaded([]) }, "2026-10-22")).not.toContain(
      "Đến kỳ đo",
    );
  });

  it.each([
    ["loading", LOADING],
    ["offline", OFFLINE],
    ["after an error", FAILED],
  ])("measurements %s: no row", (_, q) => {
    expect(render({ growth: q })).not.toContain("Đến kỳ đo");
  });

  it("comes after the vaccine row", () => {
    const page = render({
      doses: loaded([]),
      growth: loaded([measure("2026-10-21", 5500)]),
    });
    const order = [">Quá hạn: Lao (BCG)<", ">Đến kỳ đo<", TRACK].map((text) =>
      page.indexOf(text),
    );
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});

describe("HealthScreen: the Tăng trưởng card", () => {
  it.each([
    ["loading", LOADING],
    ["no measurement", loaded([])],
  ])("%s: the static description and no values", (_, q) => {
    // Born 25 days ago: no measurement is due yet, so the card is the first
    // link to Tăng trưởng on the page.
    const card = link(render({ growth: q }, "2026-10-26"), HEALTH_GROWTH.href);
    expect(card).toContain(`>${HEALTH_GROWTH.detail}</span>`);
    expect(card).not.toContain("Cân nặng</span>");
    expect(card).not.toContain("Đo gần nhất");
  });

  // Spec 2026-12-24 R43: the same card on its tint, with the art icon. The
  // name stays in ink.
  it("is a tinted card with an edge and the growth art icon, not glass with a line icon", () => {
    const page = render({ growth: loaded([measure("2026-11-18", 5500)]) });
    const from = page.indexOf(TRACK);
    const card = link(page.slice(from), HEALTH_GROWTH.href);
    expect(page.slice(page.lastIndexOf("<a ", from), from + TRACK.length)).toBe(
      '<a class="flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink bg-bg bg-linear-to-b from-cat-tummy/10',
    );
    expect(card).toContain(
      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" class="shrink-0">',
    );
    expect(card).toContain(artMark("growth"));
    expect(card).not.toContain(`d="${ICON_PATHS.ruler}"`);
    expect(card).not.toContain("size-9");
    expect(card).toContain(
      '<span class="text-base font-bold">Tăng trưởng</span>',
    );
    expect(card).not.toContain("text-cat-tummy");
  });

  it("shows the day of the newest measurement and the newest value of each indicator", () => {
    const card = link(
      render({
        growth: loaded([
          measure("2026-11-18", null, 59),
          measure("2026-11-15", 5500),
        ]),
      }),
      HEALTH_GROWTH.href,
    );
    expect(card).toContain(">Đo gần nhất 18/11</span>");
    expect(card).not.toContain(HEALTH_GROWTH.detail);
    for (const [title, value] of [
      ["Cân nặng", "5,5 kg"],
      ["Chiều dài", "59 cm"],
      ["Vòng đầu", "—"],
    ])
      expect(card).toContain(
        `<span class="text-xs text-muted">${title}</span><span class="text-xl leading-[26px] font-bold tabular-nums">${value}</span>`,
      );
  });

  // Spec 2026-11-25 §3.4 and §6.4: the line at the foot of the card.
  const goalCard = (growth: unknown, target: number | null, tables = true) => {
    const page = render({ growth, tables }, "2026-09-14", target);
    // The card itself, not a row of "Cần chú ý" that also opens Tăng trưởng.
    return link(page.slice(page.indexOf(TRACK)), HEALTH_GROWTH.href);
  };

  it("no target: no goal line", () => {
    expect(goalCard(loaded([measure("2026-11-15", 5500)]), null)).not.toContain(
      "Mục tiêu",
    );
  });

  it("a target: a flag, the target and where the baby stands against its line", () => {
    // 180 cm is z +0,47 for a man: the line is at 61,96 cm. 58,5 cm is 3,5 under.
    const card = goalCard(loaded([measure("2026-11-15", 5500)]), 180);
    expect(card).toContain(`d="${ICON_PATHS.flag}"`);
    expect(card).toContain(
      ">Mục tiêu 180 cm: dưới đường mục tiêu 3,5 cm</span>",
    );
    // A long line wraps onto two: the flag stays level with the first.
    expect(card).toContain(
      '<span class="flex items-start gap-2 border-t border-line pt-3 text-[13px] leading-[18px] text-ink">',
    );
    // accent-text, not accent: on night, accent is the dark fill of a button.
    expect(card).toContain('class="mt-px shrink-0 text-accent-text"');
    // It is the last thing in the card, under the three values.
    expect(card.indexOf("Mục tiêu 180 cm")).toBeGreaterThan(
      card.indexOf(">Vòng đầu</span>"),
    );
  });

  it("a target, on the line: says on track", () => {
    expect(goalCard(loaded([measure("2026-11-15", 5500, 62)]), 180)).toContain(
      ">Mục tiêu 180 cm: đang đúng hướng</span>",
    );
  });

  it("a target, no length measured yet: says so", () => {
    expect(
      goalCard(loaded([measure("2026-11-15", 5500, null)]), 180),
    ).toContain(">Mục tiêu 180 cm: chưa có lần đo chiều dài</span>");
  });

  it("no goal line until the measurements and the tables have loaded, or with no measurement", () => {
    for (const card of [
      goalCard(loaded([measure("2026-11-15", 5500)]), 180, false),
      goalCard(LOADING, 180),
      goalCard(loaded([]), 180),
    ])
      expect(card).not.toContain("Mục tiêu 180");
  });
});

// Spec 2026-11-25 §3.4 and §4 row 1.
describe("HealthScreen: growth alerts", () => {
  const CHIP = "font-semibold whitespace-nowrap";
  // The card sits below "Cần chú ý"; an alert row above it links to the same page.
  const growthCard = (page: string) =>
    link(page.slice(page.indexOf(TRACK)), HEALTH_GROWTH.href);
  const growthRow = (page: string) => {
    const attention = page.slice(
      page.indexOf(">Cần chú ý<"),
      page.indexOf(TRACK),
    );
    return attention.includes('href="/tang-truong"')
      ? link(attention, "/tang-truong")
      : null;
  };

  it("reads the three WHO tables of the baby's sex", () => {
    useWhoTable.mockClear();
    render({ growth: loaded([measure("2026-11-15", 5500)]) });
    expect(useWhoTable.mock.calls).toEqual([
      ["wfa", "boys"],
      ["lhfa", "boys"],
      ["hcfa", "boys"],
    ]);
  });

  it("no chip until the measurements and all three tables have loaded", () => {
    for (const page of [
      render({ growth: loaded([measure("2026-11-15", 5500)]) }),
      render({ tables: true }),
      render({ growth: loaded([]), tables: true }),
    ])
      expect(growthCard(page)).not.toContain(CHIP);
  });

  it("on the norm: the chip Lớn đều and no growth row", () => {
    const page = render({
      growth: loaded([measure("2026-11-15", 5500)]),
      doses: loaded([]),
      tables: true,
    });
    expect(growthCard(page)).toContain(
      `${CHIP} bg-good-soft text-good-ink">Lớn đều</span>`,
    );
    expect(growthRow(page)).toBeNull();
  });

  it("a yellow alert: the chip Cần chú ý and a warn row above the vaccine row", () => {
    // 4 kg against a 5,5 kg median is z −2,18.
    const page = render({
      growth: loaded([measure("2026-11-15", 4000)]),
      doses: loaded([]),
      tables: true,
    });
    expect(growthCard(page)).toContain(
      `${CHIP} bg-warn-soft text-warn-ink">Cần chú ý</span>`,
    );
    const row = growthRow(page);
    expect(row).toContain(">Cân nặng thấp hơn chuẩn</span>");
    expect(row).toContain(
      '<span class="text-[13px] font-semibold text-warn">Nên hỏi bác sĩ ở lần khám tới.</span>',
    );
    expect(row).toContain(`d="${ICON_PATHS.ruler}"`);
    expect(page.indexOf(">Cân nặng thấp hơn chuẩn<")).toBeLessThan(
      page.indexOf(">Quá hạn: Lao (BCG)<"),
    );
  });

  it("a red alert: the chip Nên đi khám and a danger row", () => {
    // 3 kg against a 5,5 kg median is z −3,6.
    const page = render({
      growth: loaded([measure("2026-11-15", 3000)]),
      tables: true,
    });
    expect(growthCard(page)).toContain(
      `${CHIP} bg-danger-soft text-danger-ink">Nên đi khám</span>`,
    );
    const row = growthRow(page);
    expect(row).toContain(">Cân nặng thấp hơn chuẩn nhiều</span>");
    expect(row).toContain(
      '<span class="text-[13px] font-semibold text-danger">Nên cho bé đi khám.</span>',
    );
  });

  // Spec 2026-11-25 §5.6: near the edge of the norm is said on the chip, and
  // never in "Cần chú ý".
  it("near the low edge: the chip Gần mức thấp and no growth row", () => {
    // 4,6 kg against a 5,5 kg median is z −1,31.
    const page = render({
      growth: loaded([measure("2026-11-15", 4600)]),
      doses: loaded([]),
      tables: true,
    });
    expect(growthCard(page)).toContain(
      `${CHIP} bg-warn-soft text-warn-ink">Gần mức thấp</span>`,
    );
    expect(growthRow(page)).toBeNull();
  });

  it("near the high edge: the chip Gần mức cao", () => {
    // 6,5 kg is z +1,45.
    const page = render({
      growth: loaded([measure("2026-11-15", 6500)]),
      tables: true,
    });
    expect(growthCard(page)).toContain(
      `${CHIP} bg-warn-soft text-warn-ink">Gần mức cao</span>`,
    );
  });

  it("one indicator near each edge: the chip Gần ranh chuẩn", () => {
    // 50 cm against a 58,5 cm median is z −1,16.
    const page = render({
      growth: loaded([measure("2026-11-15", 6500, 50)]),
      tables: true,
    });
    expect(growthCard(page)).toContain(
      `${CHIP} bg-warn-soft text-warn-ink">Gần ranh chuẩn</span>`,
    );
  });

  it("an alert on another indicator wins over near the edge", () => {
    const page = render({
      growth: loaded([measure("2026-11-15", 4000, 50)]),
      tables: true,
    });
    expect(growthCard(page)).toContain(">Cần chú ý</span>");
    expect(growthCard(page)).not.toContain("Gần");
  });

  it("only the newest measurement of an indicator can be near the edge", () => {
    const page = render({
      growth: loaded([
        measure("2026-11-15", 5500),
        measure("2026-10-14", 4600),
      ]),
      tables: true,
    });
    expect(growthCard(page)).toContain(">Lớn đều</span>");
  });

  // At 375 px "Gần ranh chuẩn" and the arrow together leave the name of the
  // card less room than it needs.
  it("the chip takes the place of the arrow; a card with no chip keeps the arrow", () => {
    const withChip = growthCard(
      render({ growth: loaded([measure("2026-11-15", 5500)]), tables: true }),
    );
    expect(withChip).toContain(">Lớn đều</span>");
    expect(withChip).not.toContain(ICON_PATHS.chevronRight);
    for (const page of [
      render({ growth: loaded([measure("2026-11-15", 5500)]) }),
      render({ growth: loaded([]), tables: true }),
    ])
      expect(growthCard(page)).toContain(`d="${ICON_PATHS.chevronRight}"`);
  });
});

// Spec 2026-12-24 R44–R47, R109.
describe("HealthScreen: the four tiles", () => {
  const VALUE = '<span class="text-[28px] leading-8 font-bold tabular-nums">';
  const UNIT = '<span class="ml-1 text-[15px] font-semibold text-muted">';
  // The tile itself, not a row of "Cần chú ý" that opens the same page.
  const tile = (page: string, href: string) =>
    link(page.slice(page.indexOf(TRACK)), href);
  const note = (text: string, warn = false) =>
    `<span class="${LINE} ${warn ? "font-semibold text-warn" : "text-muted"}">${text}</span>`;
  const group2 = MILESTONE_CONTENT.groups.find((g) => g.months === 2)!;

  it.each([
    ["loading", LOADING],
    ["offline", OFFLINE],
    ["after an error", FAILED],
  ])("%s: three tiles show a dash, no unit and their description", (_, q) => {
    const page = render({ doses: q, marks: q, photos: q });
    for (const [item, text] of [
      [VACCINE, "Mũi tiếp theo và lịch đã tiêm"],
      [MILESTONES, "Các mốc theo tháng tuổi"],
      [MEMORIES, "Ảnh và kỷ niệm của bé"],
    ] as const) {
      const html = tile(page, item.href);
      expect(html, item.label).toContain(`${VALUE}—</span>`);
      expect(html, item.label).toContain(note(text));
    }
  });

  it("Tiêm chủng overdue: given over counted doses, Quá hạn and the dose name in warn", () => {
    const html = tile(render({ doses: loaded([]) }), VACCINE.href);
    expect(html).toContain(`${VALUE}0/4${UNIT}mũi</span></span>`);
    expect(html).toContain(note("Quá hạn: Lao (BCG)", true));
  });

  it("Tiêm chủng not overdue: the due day first, then the dose name", () => {
    const html = tile(
      render({ doses: loaded([done("bcg"), done("hexa"), done("pcv")]) }),
      VACCINE.href,
    );
    expect(html).toContain(`${VALUE}3/4${UNIT}mũi</span></span>`);
    expect(html).toContain(note("14/06 · Sởi mũi 1"));
  });

  it("Tiêm chủng with every dose given: the description again", () => {
    const html = tile(
      render({
        doses: loaded([done("bcg"), done("hexa"), done("pcv"), done("mmr")]),
      }),
      VACCINE.href,
    );
    expect(html).toContain(`${VALUE}4/4${UNIT}mũi</span></span>`);
    expect(html).toContain(note("Mũi tiếp theo và lịch đã tiêm"));
  });

  it("Tiêm chủng with no series chosen: the group's dose is not counted", () => {
    const html = tile(
      render({ doses: loaded([done("bcg")]), choices: {} }),
      VACCINE.href,
    );
    expect(html).toContain(`${VALUE}1/3${UNIT}mũi</span></span>`);
  });

  it("Mốc phát triển: the marks of the baby's month group", () => {
    const total = group2.items.length;
    const none = tile(render({ marks: loaded([]) }), MILESTONES.href);
    expect(none).toContain(`${VALUE}0/${total}</span>`);
    expect(none).toContain(note("Mốc 2 tháng"));
    const one = tile(
      render({
        marks: loaded([{ milestone_code: group2.items[0].code }]),
      }),
      MILESTONES.href,
    );
    expect(one).toContain(`${VALUE}1/${total}</span>`);
  });

  it("Mốc phát triển for a baby younger than the first group: a dash", () => {
    const html = tile(
      render({ marks: loaded([]) }, "2026-10-26"),
      MILESTONES.href,
    );
    expect(html).toContain(`${VALUE}—</span>`);
    expect(html).toContain(note("Các mốc theo tháng tuổi"));
  });

  it("Sổ kỷ niệm: the number of photos and the newest day, or an invitation", () => {
    const empty = tile(render({ photos: loaded([]) }), MEMORIES.href);
    expect(empty).toContain(`${VALUE}0</span>`);
    expect(empty).toContain(note("Chạm để thêm"));
    const two = tile(
      render({
        photos: loaded([
          { taken_on: "2026-11-18" },
          { taken_on: "2026-11-02" },
        ]),
      }),
      MEMORIES.href,
    );
    expect(two).toContain(`${VALUE}2</span>`);
    expect(two).toContain(note("Mới nhất 18/11"));
  });

  it("Thống kê: fixed words, whatever has loaded", () => {
    for (const page of [render(), render({ logs: loaded([]) })]) {
      const html = tile(page, STATS.href);
      expect(html).toContain(`${VALUE}14${UNIT}ngày</span></span>`);
      expect(html).toContain(note("Ngủ, bú, tã"));
    }
  });
});

// Spec 2026-12-30 R18, R28, R84, R107, R114, R118, R119, R123, R129 (T24). The
// meals are those of weekOfMeals: of the seven days before today five count,
// three had the four groups and three had meat, fish or egg; eight foods.
describe("HealthScreen and Ăn dặm", () => {
  const TODAY = "2026-11-20";
  const WEEK = weekOfMeals(TODAY);
  const BEFORE_TODAY = WEEK.slice(0, -1);
  // Long ago: no day of the week is a learning day.
  const LONG_AGO = { data: "2026-10-01T02:00:00.000Z" };
  const TINT = "from-cat-solids/10";
  const STAGE =
    "Giai đoạn 6–8 tháng: Bột hoặc cháo nghiền mịn, 1–2 bữa mỗi ngày.";

  // The page where the phase is open, for a baby of 203 days unless another
  // day of birth is given.
  const openPage = (
    changed: {
      logs?: unknown;
      weaning?: Record<string, unknown>;
      first?: Record<string, unknown>;
      dob?: string;
    } = {},
  ) => {
    state.weaningOpen = true;
    state.first = changed.first ?? LONG_AGO;
    state.weaning = changed.weaning ?? loaded(WEEK);
    return render(
      { logs: changed.logs ?? loaded(WEEK) },
      changed.dob ?? "2026-05-01",
    );
  };
  // The card itself, not a row of "Cần chú ý" that opens the same page.
  const cardOf = (page: string) =>
    link(page.slice(page.indexOf(TINT)), "/an-dam");
  const openCard = (changed?: Parameters<typeof openPage>[0]) =>
    cardOf(openPage(changed));
  const cells = (card: string) =>
    [
      ...card.matchAll(
        /<span class="text-xs [^"]*">([^<]*)<\/span><span class="text-xl [^"]*">([^<]*)<\/span>/g,
      ),
    ].map((match) => [match[1], match[2]]);
  const ARROW = ICON_PATHS.chevronRight;

  it("C2/G1: where the phase is not open there is no card: the tiles come right after the growth card", () => {
    const page = render({ logs: loaded(WEEK) }, "2026-05-01");
    expect(page).not.toContain(">Ăn dặm<");
    expect(page).not.toContain("/an-dam");
    expect(page).toContain('</a><div class="grid grid-cols-2 gap-2.5">');
  });

  it("C2/C1: there both queries of Ăn dặm are off, and what the device kept of them is not shown", () => {
    state.first = LONG_AGO;
    state.weaning = loaded(WEEK);
    const page = render({ logs: loaded(WEEK) }, "2026-05-01");
    expect(state.firstAsked).toEqual([["b1", false]]);
    expect(state.weaningAsked).toEqual([["b1", false]]);
    expect(page).not.toContain(">Ăn dặm<");
    expect(page).not.toContain("/an-dam");
  });

  it("C2/C2: where it is open the card says how today went, the three numbers and the stage", () => {
    const card = openCard();
    expect(card).toContain(">Ăn dặm<");
    expect(card).toContain(">Hôm nay 1 bữa<");
    expect(card).toMatch(/class="[^"]*\bbg-good-soft\b[^"]*">Đủ 4 nhóm</);
    // The chip takes the place of the arrow.
    expect(card).not.toContain(ARROW);
    expect(cells(card)).toEqual([
      ["Đủ 4 nhóm", "3/5 ngày"],
      ["Thịt, cá, trứng", "3/5 ngày"],
      ["Đã thử", "8 món"],
    ]);
    expect(card.split(`d="${ICON_PATHS.flag}"`)).toHaveLength(2);
    expect(card).toContain(`>${STAGE}<`);
  });

  // The week above has three days of each: here the two numbers differ.
  it("C2/C2: each of the two numbers of the week is its own", () => {
    expect(cells(openCard({ logs: LACKING })).slice(0, 2)).toEqual([
      ["Đủ 4 nhóm", "3/5 ngày"],
      ["Thịt, cá, trứng", "2/5 ngày"],
    ]);
  });

  it("C2/C3: it stands between the growth card and the tiles, on the tint of Ăn dặm, with nothing written in that colour", () => {
    const page = openPage();
    const [, block] = page.split('<div class="flex flex-col gap-2.5">');
    const order = [
      TRACK,
      'to-cat-solids/10" href="/an-dam">',
      "grid grid-cols-2",
    ].map((mark) => block.indexOf(mark));
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const from = page.indexOf(TINT);
    expect(page.slice(page.lastIndexOf("<a ", from), from)).toBe(
      '<a class="flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink bg-bg bg-linear-to-b ',
    );
    const card = cardOf(page);
    expect(card).toContain(
      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" class="shrink-0">',
    );
    expect(card).toContain(artMark("solids"));
    expect(card).not.toContain("text-cat-solids");
    expect(
      page.match(/viewBox="0 0 64 64" width="44" height="44"/g),
    ).toHaveLength(6);
  });

  it("C2/C4: the chip is that of today: missing groups, or a learning day", () => {
    const logs = loaded([...BEFORE_TODAY, mealOn(TODAY, bowl("chao"))]);
    expect(openCard({ logs })).toMatch(
      /class="[^"]*\bbg-warn-soft\b[^"]*">Còn thiếu</,
    );
    // 20/11 is the 11th day from 10/11.
    const first = { data: "2026-11-10T02:00:00.000Z" };
    expect(openCard({ logs, first })).toMatch(
      /class="[^"]*\bbg-line\b[^"]*">Đang tập ăn</,
    );
  });

  it("C2/C5: a day with no meal yet says so and keeps the arrow", () => {
    const card = openCard({ logs: loaded(BEFORE_TODAY) });
    expect(card).toContain(">Hôm nay chưa ghi bữa nào<");
    expect(card).toContain(ARROW);
    for (const text of [">Còn thiếu<", ">Đang tập ăn<"])
      expect(card, text).not.toContain(text);
    expect(card).not.toContain("bg-good-soft");
  });

  it("C2/C6: with fewer than three counted days the two numbers of the week are dashes", () => {
    // The 14 days from 02/11 end on 15/11: only 18/11 and 19/11 count.
    const first = { data: "2026-11-02T02:00:00.000Z" };
    expect(cells(openCard({ first })).map(([, value]) => value)).toEqual([
      "—",
      "—",
      "8 món",
    ]);
  });

  it("C2/C7: a baby who has had no meal: two dashes, 0 món, and still the stage", () => {
    const none = loaded([]);
    const card = openCard({
      logs: none,
      weaning: none,
      first: { data: null },
    });
    expect(card).toContain(">Hôm nay chưa ghi bữa nào<");
    expect(card).toContain(ARROW);
    expect(cells(card).map(([, value]) => value)).toEqual(["—", "—", "0 món"]);
    expect(card).toContain(`>${STAGE}<`);
  });

  it("C2/C8: while the whole-life list has not loaded the number of foods is a dash, the week is not", () => {
    const card = openCard({ weaning: { data: undefined } });
    expect(cells(card).map(([, value]) => value)).toEqual([
      "3/5 ngày",
      "3/5 ngày",
      "—",
    ]);
  });

  it("C2/C9: while the first meal is not known nothing is judged, and the meals of today are still counted", () => {
    const card = openCard({ first: { data: undefined } });
    expect(card).toContain(">Hôm nay 1 bữa<");
    expect(card).toContain(ARROW);
    expect(card).not.toContain("bg-good-soft");
    expect(cells(card).map(([, value]) => value)).toEqual(["—", "—", "8 món"]);
  });

  it("C2/C10: while the 14-day list has not loaded the card says nothing of today", () => {
    const card = openCard({ logs: LOADING });
    expect(card).toContain(">Ăn dặm<");
    expect(card).toContain(ARROW);
    expect(card).not.toContain("Hôm nay");
    expect(cells(card).map(([, value]) => value)).toEqual(["—", "—", "8 món"]);
    expect(card).toContain(`>${STAGE}<`);
  });

  it("C2/C11: the stage follows the age: none from two years on, and the first one before six months", () => {
    const old = openCard({ dob: "2024-11-20" });
    expect(old).toContain(">Ăn dặm<");
    expect(old).not.toContain(ICON_PATHS.flag);
    expect(old).not.toContain("Giai đoạn");
    // The owner's try-out.
    expect(openCard({ dob: "2026-08-01" })).toContain(
      ">Giai đoạn Trước 6 tháng: Bú mẹ hoặc sữa công thức, chưa ăn dặm.<",
    );
  });

  it("C2/C12: a log of another type, a typed meal and a food that only a reaction names are no foods tried", () => {
    const weaning = loaded([
      ...WEEK,
      logOn(TODAY, "bottle", { ml: 90, milk: "formula" }),
      mealOn(TODAY, TYPED_MEAL, "10:00"),
      logOn(TODAY, "reaction", { foods: [{ id: "tom" }], signs: ["rash"] }),
    ]);
    expect(cells(openCard({ weaning }))[2]).toEqual(["Đã thử", "8 món"]);
  });

  it("C2/C13: there both queries are on, and the 14-day list is still read once", () => {
    useStatsLogs.mockClear();
    openPage();
    expect(state.firstAsked).toEqual([["b1", true]]);
    expect(state.weaningAsked).toEqual([["b1", true]]);
    expect(useStatsLogs).toHaveBeenCalledOnce();
  });

  // R95 (T28). With tofu in place of yesterday's egg, the last three days that
  // count had no meat, fish or egg.
  const LACKING = loaded(
    WEEK.map((log) =>
      log.started_at.startsWith("2026-11-19")
        ? mealOn("2026-11-19", bowl("chao", "dau_phu"))
        : log,
    ),
  );
  const LACKS = "Thiếu thịt, cá, trứng";

  it("C2/C19: three counted days without meat, fish or egg are a warn row of Cần chú ý that opens the page", () => {
    const page = openPage({ logs: LACKING });
    expect(page.indexOf(">Cần chú ý<")).toBeGreaterThan(-1);
    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(LACKS));
    expect(page.indexOf(LACKS)).toBeLessThan(page.indexOf(TRACK));
    const row = link(page, "/an-dam");
    expect(row).toContain(`>${LACKS}</span>`);
    expect(row).toContain(
      '<span class="text-[13px] font-semibold text-warn">3 ngày ăn gần nhất chưa có · nên mỗi ngày</span>',
    );
    expect(row).toMatch(/class="[^"]*\bbg-cat-solids"><svg/);
    expect(row).toContain(`d="${ICON_PATHS.bowl}"`);
  });

  it("C2/C20: no such row while the first meal is not known, where the phase is not open, or after a day that had some", () => {
    // The same meals do give the row where the phase is open.
    expect(openPage({ logs: LACKING })).toContain(LACKS);
    expect(
      openPage({ logs: LACKING, first: { data: undefined } }),
    ).not.toContain(LACKS);
    state.first = LONG_AGO;
    state.weaningOpen = false;
    expect(render({ logs: LACKING }, "2026-05-01")).not.toContain(LACKS);
    expect(openPage()).not.toContain(LACKS);
  });

  // Spec 2026-12-30 R85, R107 (T24): the thirty days before the phase opens by
  // age.
  it("D/G2: at 152 days there is no card yet: the tiles come right after the growth card", () => {
    const page = render({}, "2026-06-21");
    expect(page).not.toContain("/an-dam");
    expect(page).toContain('</a><div class="grid grid-cols-2 gap-2.5">');
  });

  it("D/G3: with the owner's try-out on, a baby of 163 days has the card of the open phase, not the count of days", () => {
    const page = openPage({ dob: "2026-06-10" });
    const card = cardOf(page);
    expect(card).toContain(">Đã thử<");
    expect(card).toContain(">Đủ 4 nhóm<");
    expect(page).not.toContain("Mở phần ghi bữa sau");
  });

  it("D/C35: from day 153 to day 182 a card counts the days and leads to the reading page, and no query of Ăn dặm is on", () => {
    // What stands between the growth card and the tiles.
    const between = (dob: string) => {
      const page = render({}, dob);
      const block = page.slice(page.indexOf(TRACK));
      return block.slice(
        block.indexOf("</a>") + "</a>".length,
        block.indexOf('<div class="grid grid-cols-2 gap-2.5">'),
      );
    };
    // The device kept both answers from the days of the try-out.
    state.first = LONG_AGO;
    state.weaning = loaded(WEEK);
    for (const [dob, left] of [
      ["2026-06-10", 20],
      ["2026-06-20", 30],
      ["2026-05-22", 1],
    ] as const) {
      const card = between(dob);
      expect(card).toMatch(/^<a [^>]*href="\/an-dam">(?:(?!<\/a>).)*<\/a>$/s);
      expect(card).toContain(">Ăn dặm<");
      expect(card).toContain(`>Mở phần ghi bữa sau ${left} ngày nữa<`);
    }
    expect(state.firstAsked).toHaveLength(3);
    expect(state.weaningAsked).toHaveLength(3);
    for (const asked of [...state.firstAsked, ...state.weaningAsked])
      expect(asked).toEqual(["b1", false]);

    const card = between("2026-06-10");
    expect(card).toContain("from-cat-solids/10 to-cat-solids/10");
    expect(card).toContain(
      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" class="shrink-0">',
    );
    expect(card).toContain(artMark("solids"));
    expect(card.split(`d="${ARROW}"`)).toHaveLength(2);
    expect(card.split(`d="${ICON_PATHS.flag}"`)).toHaveLength(2);
    expect(card.indexOf(ICON_PATHS.flag)).toBeLessThan(
      card.indexOf(">Xem dấu hiệu sẵn sàng và lộ trình.<"),
    );
    for (const text of ["Đã thử", "Hôm nay", "text-cat-solids"])
      expect(card, text).not.toContain(text);
  });
});
