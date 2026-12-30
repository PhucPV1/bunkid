import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { BackfillButton, HistoryScreen } from "./HistoryScreen";

const state = vi.hoisted(() => ({
  // The handler HistoryScreen gave to the empty state's button.
  onEmptyAction: null as ((event?: unknown) => void) | null,
  // What useHistoryLogs returns as its only page.
  logs: [] as LogRow[],
  // Whether the context says the phase of Ăn dặm is open; undefined leaves the
  // field out.
  weaningOpen: undefined as boolean | undefined,
  // What useFirstSolidsAt returns, and what it was asked with.
  first: { data: undefined } as Record<string, unknown>,
  firstAsked: [] as unknown[][],
  // What HistoryScreen handed to the list.
  list: null as Record<string, unknown> | null,
}));
// The whole-life list of Ăn dặm, watched: Nhật ký must never ask for it.
const useWeaningLogs = vi.hoisted(() => vi.fn(() => ({ data: undefined })));
const openActionSheet = vi.hoisted(() => vi.fn());
const showUndo = vi.hoisted(() => vi.fn());
const showDeleted = vi.hoisted(() => vi.fn());
// What HistoryScreen handed to the log sheets.
const sheets = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/data/logs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data/logs")>()),
  useHistoryLogs: () => ({
    data: { pages: [state.logs] },
    isPending: false,
    isError: false,
    fetchStatus: "idle",
    hasNextPage: false,
  }),
}));
vi.mock("@/lib/data/realtime", () => ({ useLogsRealtime: () => {} }));
vi.mock("@/lib/data/family", () => ({ useMembers: () => ({ data: [] }) }));
vi.mock("@/lib/hooks/useOutboxEntries", () => ({ useOutboxEntries: () => [] }));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({
    openActionSheet,
    showUndo,
    showDeleted,
    ...(state.weaningOpen === undefined
      ? {}
      : { weaningOpen: state.weaningOpen }),
  }),
}));
vi.mock("@/lib/data/weaning", () => ({
  useFirstSolidsAt: (...args: unknown[]) => {
    state.firstAsked.push(args);
    return state.first;
  },
  useWeaningLogs,
}));
vi.mock("./HistoryList", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./HistoryList")>();
  type Props = Parameters<typeof actual.HistoryList>[0];
  return {
    HistoryList: (props: Props) => {
      state.list = props;
      return actual.HistoryList(props);
    },
  };
});
vi.mock("./LogSheets", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./LogSheets")>();
  type Props = Parameters<typeof actual.LogSheets>[0];
  return {
    LogSheets: (props: Props) => {
      sheets.props = props;
      return actual.LogSheets(props);
    },
  };
});
vi.mock("@/components/ui/EmptyState", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/EmptyState")>();
  type Props = Parameters<typeof actual.EmptyState>[0];
  return {
    EmptyState: (props: Props) => {
      state.onEmptyAction = props.action?.onClick ?? null;
      return actual.EmptyState(props);
    },
  };
});

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;
const member = { role: "owner", user_id: "u1" } as FamilyMember;

beforeEach(() => {
  sheets.props = null;
  state.onEmptyAction = null;
  state.logs = [];
  state.weaningOpen = undefined;
  state.first = { data: undefined };
  state.firstAsked = [];
  state.list = null;
  openActionSheet.mockClear();
  useWeaningLogs.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

// Spec 2026-12-24 (lần 2) R72.
describe("HistoryScreen and the toast of its log sheets", () => {
  it("sends it to the Undo toast every page shares", () => {
    renderToStaticMarkup(
      <HistoryScreen baby={baby} member={member} userId="u1" />,
    );
    expect(sheets.props?.sheet).toBeNull();
    expect(sheets.props?.onSaved).toBe(showUndo);
    // R74.
    expect(sheets.props?.onDeleted).toBe(showDeleted);
  });
});

describe("BackfillButton", () => {
  it("is a labelled glass button, not the calendar icon", () => {
    const html = renderToStaticMarkup(<BackfillButton onClick={() => {}} />);
    expect(html).toMatch(
      /<button[^>]*aria-label="Thêm bản ghi cũ"[^>]*>Ghi bù<\/button>/,
    );
    expect(html).toContain("glass");
    expect(html).toContain("min-h-11");
    expect(html).not.toContain(ICON_PATHS.calendar);
  });

  it("calls onClick", () => {
    const onClick = vi.fn();
    const tree = BackfillButton({ onClick });
    (tree.props.onClick as () => void)();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

// Spec 2026-11-19 §5.4: openActionSheet now takes the groups to show, so a
// click event must not reach it.
describe("HistoryScreen with no logs", () => {
  it("Ghi bản đầu tiên opens the + sheet and passes nothing on", () => {
    const html = renderToStaticMarkup(
      <HistoryScreen baby={baby} member={member} userId="u1" />,
    );
    expect(html).toContain(">Chưa có bản ghi nào.</p>");
    expect(html).toContain(">Ghi bản đầu tiên</button>");
    state.onEmptyAction?.({ type: "click" });
    expect(openActionSheet.mock.calls).toEqual([[]]);
  });
});

// Spec 2026-11-27 (Nhật ký theo buổi) §3.5.
describe("HistoryScreen with logs", () => {
  const log = (id: string, type: string, start: string, details: unknown) =>
    ({
      id,
      baby_id: "b1",
      type,
      started_at: start,
      ended_at: start,
      details,
      note: null,
      created_by: "u1",
      created_at: start,
      updated_at: start,
    }) as LogRow;

  it("opens only today's latest period with logs; the rest show their summary", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-14T12:30:00+07:00"));
    state.logs = [
      log("b1", "bottle", "2026-11-14T03:00:00.000Z", {
        ml: 90,
        milk: "formula",
      }),
      log("d1", "diaper", "2026-11-13T20:00:00.000Z", {
        wet: true,
        dirty: false,
      }),
    ];
    const html = renderToStaticMarkup(
      <HistoryScreen baby={baby} member={member} userId="u1" />,
    );
    expect(html).toContain(">Chiều · 12–18 giờ</span>");
    expect(html).toContain(">Không có bản ghi</span>");
    expect(html).not.toContain("Tối · 18–24 giờ");
    expect(html).toContain(
      'aria-expanded="true" aria-controls="p-2026-11-14-morning"',
    );
    expect(html).toContain("Bình 90 ml sữa công thức");
    expect(html).toMatch(
      /aria-expanded="false" class="[^"]*">.*?>Đêm · 0–6 giờ<\/span><span[^>]*>1 tã<\/span>/,
    );
    expect(html).not.toContain("Tã ướt");
  });
});

// Spec 2026-12-30 R18, R28, R42, R114, R128 (T25, T32): Nhật ký works out the
// day the learning days start on from the one-row query of the first meal and
// the meals it holds itself, and hands it to the list with the phase.
describe("HistoryScreen and the phase of Ăn dặm", () => {
  const FIRST = "2026-12-01T02:00:00.000Z";
  const meal = (id: string, day: number) => {
    const at = `2026-12-${day}T02:00:00.000Z`;
    return {
      id,
      baby_id: "b1",
      type: "solids",
      started_at: at,
      ended_at: at,
      details: { items: [{ id: "chao" }], amount: "some" },
      note: null,
      created_by: "u1",
      created_at: at,
      updated_at: at,
    } as LogRow;
  };
  const draw = () =>
    renderToStaticMarkup(
      <HistoryScreen baby={baby} member={member} userId="u1" />,
    );

  beforeEach(() => {
    // 10:00 in Vietnam on 29/12: the morning of that day is the open period,
    // so the meal of 29/12 is drawn and the one of 28/12 is folded away.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-29T03:00:00.000Z"));
    state.logs = [meal("m2", 29), meal("m1", 28)];
  });

  it("B4a G5: whatever the phase, the whole-life list of Ăn dặm is never asked for", () => {
    for (const weaningOpen of [undefined, false, true]) {
      state.weaningOpen = weaningOpen;
      expect(draw()).toContain("Ăn dặm · cháo · vừa");
    }
    expect(useWeaningLogs).not.toHaveBeenCalled();
  });

  it("B4a C23: where the phase is not open the query is off, and what the device kept of it is not used", () => {
    state.weaningOpen = false;
    state.first = { data: FIRST };
    draw();
    expect(state.firstAsked).toEqual([["b1", false]]);
    expect(state.list?.weaningOpen).toBe(false);
    expect(state.list?.learningFrom).toBeNull();
  });

  it("B4a C24: where the phase is open the list gets the day of the first meal", () => {
    state.weaningOpen = true;
    state.first = { data: FIRST };
    const html = draw();
    expect(state.firstAsked).toEqual([["b1", true]]);
    expect(state.list?.weaningOpen).toBe(true);
    expect(state.list?.learningFrom).toBe("2026-12-01");
    // Both meals are past the learning days, so the open one says what it lacks.
    expect(html).toContain("Thiếu đạm, rau quả và chất béo");
  });

  it("B4a C25: when the query says there is no meal, the earliest meal of the page is the first day", () => {
    state.weaningOpen = true;
    state.first = { data: null };
    const html = draw();
    expect(state.list?.learningFrom).toBe("2026-12-28");
    expect(html).not.toContain("Thiếu");
  });

  // Spec 2026-12-30 R43, R44.
  it("B4b C26: hands the phase of Ăn dặm to its log sheets", () => {
    state.weaningOpen = true;
    draw();
    expect(sheets.props?.weaningOpen).toBe(true);
    state.weaningOpen = false;
    draw();
    expect(sheets.props?.weaningOpen).toBe(false);
  });

  it("B4a C26: the day is not known until the query has an answer, and a kept answer is used while it is read again", () => {
    state.weaningOpen = true;
    state.first = { data: undefined };
    draw();
    expect(state.list?.weaningOpen).toBe(true);
    expect(state.list?.learningFrom).toBeNull();
    state.first = { data: FIRST, isFetching: true };
    draw();
    expect(state.list?.learningFrom).toBe("2026-12-01");
  });
});
