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
import { statsFetchSince } from "@/lib/rules/dailyStats";
import { vnDayRange } from "@/lib/rules/days";
import { weekOfMeals } from "@/lib/rules/testMeals";
import type { Baby, GrowthRow } from "@/lib/supabase/rows";
import { HeightScreen } from "./HeightScreen";

const state = vi.hoisted(() => ({
  growth: {} as Record<string, unknown>,
  table: {} as Record<string, unknown>,
  logs: {} as Record<string, unknown>,
  // Whether the phase of Ăn dặm on this device is open; what the query of the
  // first meal answers, and what it was asked with.
  weaningOpen: false,
  first: {} as Record<string, unknown>,
  firstAsked: [] as unknown[][],
}));
const useGrowth = vi.hoisted(() => vi.fn());
const useWhoTable = vi.hoisted(() => vi.fn());
const useStatsLogs = vi.hoisted(() => vi.fn());
const useNotificationPrefs = vi.hoisted(() => vi.fn());
// The whole-life list of Ăn dặm, watched: this page must never ask for it.
const useWeaningLogs = vi.hoisted(() => vi.fn(() => ({ data: undefined })));

vi.mock("@/lib/data/growth", () => ({ useGrowth, useWhoTable }));
vi.mock("@/lib/data/logs", () => ({ useStatsLogs }));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({ weaningOpen: state.weaningOpen }),
}));
vi.mock("@/lib/data/weaning", () => ({
  useFirstSolidsAt: (...args: unknown[]) => {
    state.firstAsked.push(args);
    return state.first;
  },
  useWeaningLogs,
}));
vi.mock("@/lib/data/notificationPrefs", () => ({
  DEFAULT_PREFS: { growth_measure: true },
  useNotificationPrefs,
  useSavePrefs: () => ({ mutate: () => {}, isPending: false, isError: false }),
}));
// The chart is loaded lazily; a stand-in shows what it was given.
vi.mock("next/dynamic", () => ({
  default:
    () =>
    ({
      unit,
      points,
      target,
      label,
    }: {
      unit: string;
      points: unknown[];
      target?: unknown[];
      label: string;
    }) => (
      <div
        data-chart={`${unit}:${points.length}:${target?.length ?? "none"}`}
        aria-label={label}
      />
    ),
}));

const LOADING = {
  data: undefined,
  isPending: true,
  isError: false,
  error: null,
  fetchStatus: "fetching",
  refetch: () => {},
};
const OFFLINE = { ...LOADING, fetchStatus: "paused" };
const FAILED = {
  ...LOADING,
  isPending: false,
  isError: true,
  error: new Error("boom"),
  fetchStatus: "idle",
};
const loaded = (data: unknown) => ({
  ...LOADING,
  data,
  isPending: false,
  fetchStatus: "idle",
});
// The median length is 58,5 cm on every day; z = (value / 58,5 − 1) × 8.
const TABLE = loaded({
  rows: Array.from({ length: 1857 }, (_, day) => [day, 1, 58.5, 0.125]),
});

const measure = (measured_on: string, length_cm: number) =>
  ({
    id: `g-${measured_on}`,
    baby_id: "b1",
    measured_on,
    weight_g: null,
    length_cm,
    head_cm: null,
    created_by: "u1",
    created_at: `${measured_on}T03:00:00.000Z`,
    updated_at: `${measured_on}T03:00:00.000Z`,
  }) as GrowthRow;
const ROWS = [measure("2026-11-15", 62), measure("2026-10-14", 58.5)];

const baby = (over: Partial<Baby> = {}) =>
  ({
    id: "b1",
    family_id: "f1",
    name: "Bun",
    dob: "2026-09-14",
    sex: "male",
    father_height_cm: 172,
    mother_height_cm: 164,
    target_height_cm: 180,
    ...over,
  }) as unknown as Baby;

function render(
  query: { growth?: unknown; table?: unknown; logs?: unknown } = {},
  who: Baby = baby(),
  isOwner = true,
) {
  state.growth = (query.growth ?? loaded(ROWS)) as Record<string, unknown>;
  state.table = (query.table ?? TABLE) as Record<string, unknown>;
  state.logs = (query.logs ?? loaded([])) as Record<string, unknown>;
  return renderToStaticMarkup(
    <HeightScreen baby={who} isOwner={isOwner} userId="u1" />,
  );
}

beforeAll(() => {
  useGrowth.mockImplementation(() => state.growth);
  useWhoTable.mockImplementation(() => state.table);
  useStatsLogs.mockImplementation(() => state.logs);
  useNotificationPrefs.mockImplementation(() => ({
    data: { growth_measure: false },
    isSuccess: true,
  }));
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-20T05:00:00Z")); // 12:00 giờ VN
});
afterAll(() => vi.useRealTimers());
// Unless a test says otherwise the phase of Ăn dặm is not open.
beforeEach(() => {
  state.weaningOpen = false;
  state.first = { data: undefined };
  state.firstAsked = [];
  useWeaningLogs.mockClear();
});

// Spec 2026-11-25 §6.3.
describe("HeightScreen", () => {
  it("is titled Chiều cao and goes back to Tăng trưởng", () => {
    const html = render();
    expect(html).toContain(">Chiều cao</h1>");
    expect(html).toMatch(/href="\/tang-truong"[^>]*>.*Tăng trưởng<\/a>/);
  });

  // Spec 2026-12-24 (lần 2) R39: opened from the Lớn lên page.
  it("draws the back button it is given", () => {
    render();
    const html = renderToStaticMarkup(
      <HeightScreen
        baby={baby()}
        isOwner
        userId="u1"
        back={{ href: "/suc-khoe", label: "Lớn lên" }}
      />,
    );
    expect(html).toMatch(/href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
    expect(html).not.toMatch(/href="\/tang-truong"[^>]*>.*Tăng trưởng<\/a>/);
  });

  it("reads the measurements of this baby and the length table of the baby's sex", () => {
    useGrowth.mockClear();
    useWhoTable.mockClear();
    render();
    expect(useGrowth).toHaveBeenCalledWith("b1");
    expect(useWhoTable.mock.calls).toEqual([["lhfa", "boys"]]);
    useWhoTable.mockClear();
    render({}, baby({ sex: "female" }));
    expect(useWhoTable.mock.calls).toEqual([["lhfa", "girls"]]);
  });

  it("the blocks come in order: goal, parents, path, speed, the closing note", () => {
    const html = render();
    const order = [
      ">Mục tiêu lúc trưởng thành</span>",
      ">Di truyền dự kiến</h2>",
      ">Đường tới 180 cm</h2>",
      ">Tốc độ tăng</span>",
      ">Thói quen 7 ngày qua</h2>",
      ">Chiều cao lúc lớn phần lớn do di truyền. Kim Bun giúp theo dõi và nhắc việc, không thay lời khuyên của bác sĩ.</p>",
    ].map((mark) => html.indexOf(mark));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("the goal card says where the newest length stands against the target line", () => {
    // 180 cm is z +0,47 for a man: the line is at 61,96 cm. 62 cm is on it.
    const html = render();
    expect(html).toContain(">180</span>");
    expect(html).toContain(
      ">Bun dài 62 cm lúc 2 tháng 1 ngày. Sát đường mục tiêu.</p>",
    );
    expect(html).toContain(">Đang đúng hướng</span>");
  });

  it("the parents' card carries their heights and the range", () => {
    const html = render();
    expect(html).toContain(">Bố 172 cm · Mẹ 164 cm</span>");
    expect(html).toContain(
      ">Khoảng dự kiến 166–183 cm. Mục tiêu 180 cm nằm trong khoảng, ở nửa trên.</p>",
    );
  });

  it("the chart gets the baby's lengths in cm and the target line", () => {
    const html = render();
    // chartRange at 67 days: the first year, a point a week, 53 points.
    expect(html).toContain('data-chart="cm:2:53"');
    expect(html).toContain(
      'aria-label="Đường tới 180 cm. 2 lần đo chiều dài."',
    );
    expect(html).toContain(
      "một bé trai sẽ cao 180 cm khi lớn, nếu giữ nguyên vị trí trên biểu đồ WHO.",
    );
  });

  it("the speed card compares the two lengths 32 days apart", () => {
    const html = render();
    expect(html).toContain(">3,3 cm mỗi tháng</span>");
    expect(html).toContain(
      ">Từ 14/10 đến 15/11 · bé cùng tuổi thường tăng khoảng 0,0 cm mỗi tháng</span>",
    );
  });

  // Spec 2026-11-25 §7.1 and §7.2.
  it("reads the logs of the last 14 days, the query the Thống kê page already uses", () => {
    useStatsLogs.mockClear();
    render();
    expect(useStatsLogs).toHaveBeenCalledWith(
      "b1",
      statsFetchSince(vnDayRange(new Date("2026-11-20T05:00:00Z"), 14)),
    );
  });

  it("the habits of the last seven days: one row per habit for the baby's age", () => {
    // 67 days old and nothing logged: sleep and tummy time are not judged.
    const html = render();
    expect(html).toContain(">Giấc ngủ</span>");
    expect(html).toContain(">Chưa đủ dữ liệu ngủ 7 ngày</span>");
    expect(html).toContain(">Tuần này chưa ghi nằm sấp</span>");
    expect(html).toContain(">Đã uống 0 trên 7 ngày</span>");
  });

  it("the habits wait for the logs: no block while they load or after they fail", () => {
    for (const html of [render({ logs: LOADING }), render({ logs: FAILED })]) {
      expect(html).not.toContain("Thói quen 7 ngày qua");
      expect(html).toContain(">Tốc độ tăng</span>");
      expect(html).toContain("Chiều cao lúc lớn phần lớn do di truyền.");
    }
  });

  // Spec 2026-11-25 §7.3 and §6.3 item 7. The baby is 67 days old.
  it("the nutrition of the baby's stage: after the habits, before the measure reminder", () => {
    const html = render();
    const order = [
      ">Thói quen 7 ngày qua</h2>",
      ">Dinh dưỡng 0–6 tháng</h2>",
      ">Chưa ăn dặm, chưa cần uống thêm nước.</span>",
      ">Giai đoạn kế: 6–12 tháng</span>",
      ">Nguồn: WHO – Infant and young child feeding,",
      ">Nhắc đo mỗi tháng</span>",
      "Chiều cao lúc lớn phần lớn do di truyền.",
    ].map((text) => html.indexOf(text));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("the nutrition follows the age: a child of two has the last stage and no next row", () => {
    const html = render({}, baby({ dob: "2024-11-20" }));
    expect(html).toContain(">Dinh dưỡng 2–5 tuổi</h2>");
    expect(html).not.toContain("Giai đoạn kế");
  });

  it("the nutrition does not wait for the logs", () => {
    expect(render({ logs: LOADING })).toContain(">Dinh dưỡng 0–6 tháng</h2>");
  });

  // Spec 2026-11-25 §8.3. The newest measurement is of 15/11 and the baby is
  // under one year: the next one is due on 15/12.
  it("the measure reminder: after the habits, before the closing note, with the viewer's switch", () => {
    useNotificationPrefs.mockClear();
    const html = render();
    const order = [
      ">Thói quen 7 ngày qua</h2>",
      ">Nhắc đo mỗi tháng</span>",
      ">Lần tới 15/12 · 08:00</span>",
      "Chiều cao lúc lớn phần lớn do di truyền.",
    ].map((text) => html.indexOf(text));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(useNotificationPrefs).toHaveBeenCalledWith("u1");
    expect(html).toContain('aria-label="Nhắc đo định kỳ"');
    expect(html).toContain('aria-checked="false"');
  });

  it("the measure reminder says when a measurement is due", () => {
    const html = render({ growth: loaded([measure("2026-10-14", 58.5)]) });
    expect(html).toContain(">Đã đến kỳ đo</span>");
    expect(html).not.toContain("Lần tới");
  });

  it("no target: the goal card says so, there is no path, the rest stays", () => {
    const html = render({}, baby({ target_height_cm: null }));
    expect(html).toContain(">Chưa có mục tiêu chiều cao</p>");
    expect(html).not.toContain("Đường tới");
    expect(html).not.toContain("data-chart");
    expect(html).toContain(">Khoảng dự kiến 166–183 cm.</p>");
    expect(html).toContain(">Tốc độ tăng</span>");
  });

  it("no target, another member: told that the owner has not set one", () => {
    const html = render({}, baby({ target_height_cm: null }), false);
    expect(html).toContain(">Chủ gia đình chưa đặt mục tiêu chiều cao.</p>");
  });

  it("the owner gets a pencil that edits the goal and the parents' heights; other members do not", () => {
    expect(render()).toContain('aria-label="Sửa mục tiêu và chiều cao bố mẹ"');
    expect(render({}, baby(), false)).not.toContain(
      "Sửa mục tiêu và chiều cao bố mẹ",
    );
  });

  it("no target, the owner: a button to set one", () => {
    const html = render({}, baby({ target_height_cm: null }));
    expect(html).toContain(">Đặt mục tiêu</button>");
    expect(render({}, baby({ target_height_cm: null }), false)).not.toContain(
      "Đặt mục tiêu",
    );
  });

  it("the sheet is closed until asked for", () => {
    expect(render()).not.toContain("<dialog");
  });

  it("the pencil is there while the page loads too", () => {
    expect(render({ growth: LOADING })).toContain(
      'aria-label="Sửa mục tiêu và chiều cao bố mẹ"',
    );
  });

  it("no parents' heights: the card asks for them", () => {
    const html = render(
      {},
      baby({ father_height_cm: null, mother_height_cm: null }),
    );
    expect(html).toContain(">Nhập chiều cao bố mẹ để xem khoảng dự kiến.</p>");
  });

  it("no measurement: the goal says so and the speed card says what it needs", () => {
    const html = render({ growth: loaded([]) });
    expect(html).toContain(">Chưa có lần đo chiều dài.</p>");
    expect(html).toContain(
      ">Cần hai lần đo chiều dài cách nhau từ 14 ngày.</p>",
    );
    expect(html).toContain('data-chart="cm:0:53"');
  });

  it("older than the WHO table: one line in place of the path and the speed", () => {
    const html = render({}, baby({ dob: "2021-01-01" }));
    expect(html).toContain(">Bảng WHO trong app tới 5 tuổi.</p>");
    expect(html).not.toContain("data-chart");
    expect(html).not.toContain("Tốc độ tăng");
    // Past the first two years only sleep is a habit the page follows.
    expect(html).toContain(">Thói quen 7 ngày qua</h2>");
    expect(html).not.toContain("Nằm sấp");
    expect(html).not.toContain("Vitamin D");
    expect(html).toContain(">Chuẩn giấc ngủ như trang Thống kê.</p>");
    // Past the last stage there is no nutrition block either.
    expect(html).not.toContain("Dinh dưỡng");
    // Past the WHO table nothing is due, so there is no reminder row.
    expect(html).not.toContain("Nhắc đo");
    expect(html).toContain(">Di truyền dự kiến</h2>");
    expect(html).toContain("Chiều cao lúc lớn phần lớn do di truyền.");
  });

  it("while the measurements or the table load: the header and placeholders only", () => {
    for (const html of [
      render({ growth: LOADING }),
      render({ table: LOADING }),
    ]) {
      expect(html).toContain(">Chiều cao</h1>");
      expect(html).toContain("kb-pulse");
      expect(html).not.toContain("Di truyền dự kiến");
      expect(html).not.toContain("Chiều cao lúc lớn");
    }
  });

  // The WHO table is loaded with networkMode "always": it never pauses, so
  // only the measurements can be waiting for the network.
  it("offline before the first load: says what needs the network", () => {
    expect(render({ growth: OFFLINE })).toContain(
      "Cần mạng để tải các lần đo. Trang sẽ tự tải khi có mạng lại.",
    );
  });

  it("a failed load: the error card with a retry", () => {
    for (const html of [
      render({ growth: FAILED }),
      render({ table: FAILED }),
    ]) {
      expect(html).toContain('role="alert"');
      expect(html).toContain(">Thử lại</button>");
      expect(html).not.toContain("Di truyền dự kiến");
    }
  });
});

// Spec 2026-12-30 R18, R28, R94, R107, R109, R114 (T27, T29). The baby is 203
// days old; of the seven days before today five count, three had the four
// groups and three had meat, fish or egg.
describe("HeightScreen and the two habits of Ăn dặm", () => {
  const LONG_AGO = { data: "2026-10-01T02:00:00.000Z" };
  const draw = (weaningOpen: boolean, first: Record<string, unknown>) => {
    state.weaningOpen = weaningOpen;
    state.first = first;
    return render(
      { logs: loaded(weekOfMeals("2026-11-20")) },
      baby({ dob: "2026-05-01" }),
    );
  };
  // The names of the rows of "Thói quen 7 ngày qua".
  const habits = (html: string) => {
    const [, group] = html.split(">Thói quen 7 ngày qua</h2>");
    return [
      ...group
        .slice(0, group.indexOf("</ul>"))
        .matchAll(/text-base font-bold text-ink">([^<]*)</g),
    ].map((match) => match[1]);
  };
  const THREE = ["Giấc ngủ", "Nằm sấp", "Vitamin D"];

  it("C2/G2: where the phase is not open the three habits stay as they were", () => {
    const html = draw(false, { data: undefined });
    expect(habits(html)).toEqual(THREE);
    expect(html).not.toContain("Thịt, cá, trứng");
    expect(html).not.toContain("WHO 2023.");
  });

  it("C2/G3: whatever the phase, the whole-life list of Ăn dặm is never asked for", () => {
    for (const open of [true, false])
      expect(habits(draw(open, LONG_AGO)).slice(0, 3)).toEqual(THREE);
    expect(useWeaningLogs).not.toHaveBeenCalled();
  });

  it("C2/C26: where it is open two rows follow Vitamin D, from the 14-day list and the first meal", () => {
    const html = draw(true, LONG_AGO);
    expect(habits(html)).toEqual([...THREE, "Thịt, cá, trứng", "Đủ 4 nhóm"]);
    expect(html).toContain(">Có trong 3 trên 5 ngày có ghi · nên mỗi ngày<");
    expect(html).toContain(">Đủ trong 3 trên 5 ngày có ghi<");
    expect(state.firstAsked).toEqual([["b1", true]]);
  });

  it("C2/C27: where it is not, the query of the first meal is off, whatever the device kept of it", () => {
    const html = draw(false, LONG_AGO);
    expect(state.firstAsked).toEqual([["b1", false]]);
    expect(habits(html)).toEqual(THREE);
  });

  it("C2/C28: while the first meal is not known neither row is judged", () => {
    const html = draw(true, { data: undefined });
    expect(habits(html)).toHaveLength(5);
    expect(html.split(">Chưa đủ dữ liệu ăn dặm 7 ngày<")).toHaveLength(3);
  });
});
