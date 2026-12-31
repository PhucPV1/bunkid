import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LogSheets } from "@/components/history/LogSheets";
import type { AddPill } from "@/components/ui/AddPill";
import type { ErrorCard } from "@/components/ui/ErrorCard";
import { keptState } from "@/components/ui/testState";
import { hostElements } from "@/components/ui/testTree";
import {
  bowl,
  dayWithoutFat,
  FULL_BOWL,
  logOn,
  mealOn,
  NOW,
  TODAY,
  TYPED_MEAL,
  UNREADABLE_MEAL,
  weekOfMeals,
} from "@/lib/rules/testMeals";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { MealList } from "./MealList";
import { WeaningScreen } from "./WeaningScreen";

// What the queries answer, and what two of them were asked with.
const state = vi.hoisted(() => ({
  // The whole-life list of Ăn dặm: undefined while it has not loaded.
  book: undefined as unknown[] | undefined,
  logs: {} as Record<string, unknown>,
  logsAsked: [] as unknown[][],
  first: {} as Record<string, unknown>,
  firstAsked: [] as unknown[][],
}));
// What the screen handed its parts in the latest draw; null when it drew none.
const seen = vi.hoisted(() => ({
  list: null as ComponentProps<typeof MealList> | null,
  pill: null as ComponentProps<typeof AddPill> | null,
  error: null as ComponentProps<typeof ErrorCard> | null,
  sheets: null as ComponentProps<typeof LogSheets> | null,
}));
// The whole-life list of Ăn dặm, watched: this page needs it for the row "Bé
// đã thử" alone (R18, R75).
const useWeaningLogs = vi.hoisted(() =>
  vi.fn((..._args: unknown[]) => ({ data: state.book })),
);
const useLogsRealtime = vi.hoisted(() => vi.fn());
const openInstant = vi.hoisted(() => vi.fn());
const showUndo = vi.hoisted(() => vi.fn());
const showDeleted = vi.hoisted(() => vi.fn());

vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/logs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data/logs")>()),
  useStatsLogs: (...args: unknown[]) => {
    state.logsAsked.push(args);
    return state.logs;
  },
}));
vi.mock("@/lib/data/weaning", () => ({
  useFirstSolidsAt: (...args: unknown[]) => {
    state.firstAsked.push(args);
    return state.first;
  },
  useWeaningLogs,
}));
vi.mock("@/lib/data/realtime", () => ({ useLogsRealtime }));
vi.mock("@/lib/data/family", () => ({ useMembers: () => ({ data: [] }) }));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({
    openInstant,
    showUndo,
    showDeleted,
    weaningOpen: true,
  }),
}));
vi.mock("@/components/history/LogSheets", () => ({
  LogSheets: (props: ComponentProps<typeof LogSheets>) => {
    seen.sheets = props;
    return null;
  },
}));
vi.mock("./MealList", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./MealList")>();
  return {
    MealList: (props: ComponentProps<typeof MealList>) => {
      seen.list = props;
      return actual.MealList(props);
    },
  };
});
vi.mock("@/components/ui/AddPill", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/AddPill")>();
  return {
    AddPill: (props: ComponentProps<typeof AddPill>) => {
      seen.pill = props;
      return actual.AddPill(props);
    },
  };
});
vi.mock("@/components/ui/ErrorCard", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/ErrorCard")>();
  return {
    ErrorCard: (props: ComponentProps<typeof ErrorCard>) => {
      seen.error = props;
      return actual.ErrorCard(props);
    },
  };
});

// 212 days old: open by age, in the stage 6–8 tháng.
const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-06-01",
} as Baby;
const member = { role: "owner", user_id: "u1" } as FamilyMember;
const YESTERDAY = "2026-12-29";

const loaded = (rows: LogRow[]) => ({
  data: rows,
  isPending: false,
  isError: false,
  fetchStatus: "idle",
});
// React writes "<!-- -->" between the pieces of a text; it is dropped.
const draw = (dob = baby.dob) => {
  keptState.rewind();
  Object.assign(seen, { list: null, pill: null, error: null, sheets: null });
  return renderToStaticMarkup(
    <WeaningScreen baby={{ ...baby, dob }} member={member} userId="u1" />,
  ).replaceAll("<!-- -->", "");
};
// Every list the page drew, each with its rows. The last one is always the
// ways in at the end of the page (R75).
const lists = (html: string) =>
  [...html.matchAll(/<ul.*?<\/ul>/gs)].map((match) => ({
    html: match[0],
    rows: match[0].split("<li").slice(1),
  }));
// The page drew no list but the ways in.
const expectNoMealList = (html: string) => {
  expect(lists(html)).toHaveLength(1);
  expect(lists(html)[0].html).toContain('href="/an-dam/lo-trinh"');
};
// Each mark is found after the one before it.
const expectOrder = (html: string, marks: string[]) => {
  let from = 0;
  for (const mark of marks) {
    const at = html.indexOf(mark, from);
    expect(at, mark).toBeGreaterThan(-1);
    from = at + mark.length;
  }
};

// Yesterday's egg, then today a typed meal and a full bowl with a new food,
// and a log that is no meal.
const typedAtEight = mealOn(TODAY, TYPED_MEAL, "08:00");
const bowlAtHalfPastNine = mealOn(
  TODAY,
  {
    ...FULL_BOWL,
    items: FULL_BOWL.items.map((item) =>
      item.id === "bi_do" ? { ...item, fresh: true } : item,
    ),
  },
  "09:30",
);
const TWO_MEALS = [
  mealOn(YESTERDAY, bowl("trung")),
  typedAtEight,
  bowlAtHalfPastNine,
  logOn(TODAY, "bottle", { ml: 90, milk: "formula" }),
];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  state.logs = loaded([]);
  state.book = undefined;
  state.logsAsked = [];
  // Long ago: no day of these tests is a learning day.
  state.first = { data: "2026-12-01T02:00:00.000Z" };
  state.firstAsked = [];
  for (const spy of [
    useWeaningLogs,
    useLogsRealtime,
    openInstant,
    showUndo,
    showDeleted,
  ])
    spy.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

// Spec 2026-12-30 R71 (T21): the head of the page.
describe("WeaningScreen", () => {
  it("C1/C8: is titled Ăn dặm, and Ghi bữa opens the meal sheet with nothing passed on", () => {
    const html = draw();
    expect(html).toContain(">Ăn dặm</h1>");
    expect(html).toMatch(
      /<button type="button" aria-label="Ghi bữa ăn dặm"[^>]*><svg.*?<\/svg>Ghi bữa<\/button>/,
    );
    // The click event would be taken for what the sheet starts with.
    (seen.pill?.onClick as (event?: unknown) => void)({ type: "click" });
    expect(openInstant.mock.calls).toEqual([["solids"]]);
  });

  it("C1/C9: reads the 14-day list, the one-row query of the first meal, and the whole-life list once", () => {
    draw();
    expect(state.logsAsked).toEqual([["b1", "2026-12-15T17:00:00.000Z"]]);
    expect(state.firstAsked).toEqual([["b1", true]]);
    expect(useLogsRealtime.mock.calls).toEqual([["b1"]]);
    expect(useWeaningLogs.mock.calls).toEqual([["b1", true]]);
  });

  it("C1/C16: while the list is loading, waits for the network or failed, the head and Ghi bữa stay and no meal is drawn", () => {
    const refetch = vi.fn();
    const missing = {
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: "fetching",
      refetch,
    };
    const headIsThere = (html: string) => {
      expect(html).toContain(">Ăn dặm</h1>");
      expect(html).toContain('aria-label="Ghi bữa ăn dặm"');
    };

    state.logs = missing;
    const loading = draw();
    headIsThere(loading);
    expect(loading).toContain("kb-pulse");
    expect(seen.list).toBeNull();

    state.logs = { ...missing, fetchStatus: "paused" };
    const waiting = draw();
    headIsThere(waiting);
    expect(waiting).toContain(
      "Cần mạng để tải các bữa ăn dặm. Trang sẽ tự tải khi có mạng lại.",
    );
    expect(waiting).not.toContain("kb-pulse");
    expect(seen.list).toBeNull();

    const failed = {
      ...missing,
      isPending: false,
      isError: true,
      error: new Error("x"),
      fetchStatus: "idle",
    };
    state.logs = failed;
    const broken = draw();
    headIsThere(broken);
    expect(broken).toMatch(/role="alert".*>Thử lại<\/button>/s);
    expect(seen.list).toBeNull();
    seen.error?.onRetry();
    expect(refetch).toHaveBeenCalledOnce();

    // What the device kept is still shown when the next read fails.
    state.logs = { ...failed, data: TWO_MEALS };
    const kept = draw();
    headIsThere(kept);
    expect(kept).not.toContain('role="alert"');
    expect(lists(kept)[0].rows).toHaveLength(2);
  });
});

// Spec 2026-12-30 R72 (T21): the meals of today.
describe("WeaningScreen and the meals of today", () => {
  it("C1/C10: lists today's meals, newest first, each a button with its time, its foods and what the bowl had", () => {
    state.logs = loaded(TWO_MEALS);
    const html = draw();
    expect(lists(html)).toHaveLength(2);
    const { rows } = lists(html)[0];
    expect(rows).toHaveLength(2);
    for (const row of rows)
      expect(row.match(/<button type="button"/g)).toHaveLength(1);
    expectOrder(rows[0], [
      "09:30",
      "Cháo, thịt lợn, bí đỏ, dầu ăn · vừa",
      "Đủ 4 nhóm",
      " · bí đỏ là món mới",
    ]);
    expectOrder(rows[1], ["08:00", "Cháo bí đỏ · vừa"]);
    // A typed meal has no second line.
    expect(rows[1]).not.toContain("text-[13px] leading-[18px]");
  });

  it("C1/C11: the 14 learning days count from the earliest meal in hand, and nothing is missing while the first meal is not known", () => {
    const today = mealOn(TODAY, bowl("chao"));
    state.first = { data: null };
    // 30/12 is the 14th day from 17/12.
    state.logs = loaded([today, mealOn("2026-12-17", bowl("chao"))]);
    const last = draw();
    expect(last).not.toContain("Thiếu");
    // The card above the list goes by the same first day.
    expect(last).toContain(">Đang tập ăn<");
    // And the 15th from 16/12.
    state.logs = loaded([today, mealOn("2026-12-16", bowl("chao"))]);
    const after = draw();
    expect(lists(after)[0].rows[0]).toContain("Thiếu đạm, rau quả và chất béo");
    expect(after).toContain(">Còn thiếu<");
    state.first = { data: undefined };
    const unknown = draw();
    expect(lists(unknown)[0].rows).toHaveLength(1);
    expect(unknown).not.toContain("Thiếu");
    expect(unknown).not.toContain(">Còn thiếu<");
    expect(unknown).not.toContain(">Đang tập ăn<");
  });

  it("C1/C12: a day with no meal yet has no list", () => {
    state.logs = loaded([mealOn(YESTERDAY, FULL_BOWL)]);
    const html = draw();
    expect(seen.list).toBeNull();
    expectNoMealList(html);
  });

  it("C1/C13: a meal this build cannot read is a row that says so, can be opened and is not judged", () => {
    state.logs = loaded([mealOn(TODAY, UNREADABLE_MEAL)]);
    const html = draw();
    const { rows } = lists(html)[0];
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatch(
      /<button type="button".*>Bản ghi không hợp lệ<.*<\/button>/s,
    );
    expect(html).not.toContain("Thiếu");
    expect(html).not.toContain("Đủ 4 nhóm");
  });

  it("C1/C14: a tap on a meal opens Bản ghi with it, and closing the sheet puts it away", () => {
    state.logs = loaded(TWO_MEALS);
    const drawnSheet = () => {
      draw();
      expect(seen.sheets?.weaningOpen).toBe(true);
      expect(seen.sheets?.rows).toBe(TWO_MEALS);
      expect(seen.sheets?.onSaved).toBe(showUndo);
      expect(seen.sheets?.onDeleted).toBe(showDeleted);
      return seen.sheets?.sheet;
    };
    expect(drawnSheet()).toBeNull();
    seen.list?.onOpen(bowlAtHalfPastNine);
    expect(drawnSheet()).toEqual({ kind: "log", log: bowlAtHalfPastNine });
    seen.sheets?.onClose();
    expect(drawnSheet()).toBeNull();
  });
});

// Spec 2026-12-30 R71, R90 (T21): the card "Ăn dặm hôm nay" of the page.
describe("WeaningScreen and the card Ăn dặm hôm nay", () => {
  it("C1/C29: the card stands above today's meals and is no link", () => {
    state.logs = loaded(dayWithoutFat(TODAY));
    const eaten = draw();
    expectOrder(eaten, [
      "Ăn dặm hôm nay",
      "Đã ăn 3 bữa · nên 1–2 bữa",
      "<ul",
      "09:30",
    ]);
    expect(lists(eaten)[0].rows).toHaveLength(3);
    expect(eaten).not.toContain('href="/an-dam"');
    state.logs = loaded([]);
    const empty = draw();
    expectOrder(empty, ["Ăn dặm hôm nay", "Chưa ghi bữa nào · nên 1–2 bữa"]);
    expectNoMealList(empty);
    expect(empty).not.toContain('href="/an-dam"');
  });

  it("C1/C33: without the list there is no card, so an unread day is not said to be empty", () => {
    const missing = {
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: "fetching",
    };
    // With an empty list that did load, the card says so.
    expect(draw()).toContain("Chưa ghi bữa nào");
    for (const logs of [
      missing,
      { ...missing, fetchStatus: "paused" },
      { ...missing, isPending: false, isError: true, fetchStatus: "idle" },
    ]) {
      state.logs = logs;
      const html = draw();
      expect(html).toContain(">Ăn dặm</h1>");
      expect(html).not.toContain("Ăn dặm hôm nay");
      expect(html).not.toContain("Chưa ghi bữa nào");
    }
  });
});

// Spec 2026-12-30 R71, R73, R74, R114, R119 (T21): the card "7 ngày qua".
describe("WeaningScreen and the card 7 ngày qua", () => {
  it("C1/C44: the card stands under today's meals once the page holds a meal with foods", () => {
    state.logs = loaded(weekOfMeals(TODAY));
    expectOrder(draw(), [
      "Ăn dặm hôm nay",
      "</ul>",
      ">7 ngày qua</h2>",
      "3 trên 5 ngày có ghi",
    ]);
    // Typed meals say nothing of the food groups.
    state.logs = loaded([
      mealOn(YESTERDAY, TYPED_MEAL),
      mealOn(TODAY, TYPED_MEAL),
    ]);
    expect(draw()).not.toContain("7 ngày qua");
    state.logs = loaded([mealOn(TODAY, bowl("chao"))]);
    expectOrder(draw(), [">7 ngày qua</h2>", "Chưa đủ dữ liệu 7 ngày."]);
  });

  it("C1/C45: while the first meal is not known no day is judged", () => {
    state.logs = loaded(weekOfMeals(TODAY));
    expect(draw()).toContain('aria-label="có"');
    state.first = { data: undefined };
    const html = draw();
    expectOrder(html, [">7 ngày qua</h2>", "Chưa đủ dữ liệu 7 ngày."]);
    expect(html).not.toContain('aria-label="có"');
    expect(html).not.toContain('aria-label="không có"');
  });
});

// Spec 2026-12-30 R75, R118 (T21): the way in at the end of the page.
describe("WeaningScreen and the row Lộ trình", () => {
  it("D/C13: the row is the last thing to tap, whatever became of the list of meals, and names the baby's stage", () => {
    const expectRow = (html: string, detail: string) => {
      const href = 'href="/an-dam/lo-trinh"';
      expect(html.split(href)).toHaveLength(2);
      const tappable = [...html.matchAll(/<(a|button)\b.*?<\/\1>/gs)];
      const last = tappable.at(-1)?.[0] ?? "";
      expect(last).toContain(href);
      expectOrder(last, [
        "bg-cat-tummy",
        ICON_PATHS.flag,
        ">Lộ trình<",
        `>${detail}<`,
      ]);
    };
    const missing = {
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: "fetching",
    };
    for (const logs of [
      loaded([]),
      missing,
      { ...missing, fetchStatus: "paused" },
      { ...missing, isPending: false, isError: true, fetchStatus: "idle" },
    ]) {
      state.logs = logs;
      expectRow(draw(), "Đang ở giai đoạn 6–8 tháng");
    }
    state.logs = loaded(weekOfMeals(TODAY));
    const week = draw();
    expectRow(week, "Đang ở giai đoạn 6–8 tháng");
    expectOrder(week, [">7 ngày qua</h2>", 'href="/an-dam/lo-trinh"']);
    // 820 days old: past the last stage.
    expectRow(draw("2024-10-01"), "Xem các giai đoạn");
  });
});

// Spec 2026-12-30 R50, R75, R123 (T21): the way to the page Bé đã thử.
describe("WeaningScreen and the row Bé đã thử", () => {
  const ways = (html: string) => {
    const last = lists(html).at(-1);
    expect(last?.rows).toHaveLength(2);
    return last?.rows ?? [];
  };

  it("E2/C15: it stands before Lộ trình in the same list, with the count of the whole-life list under it", () => {
    state.book = [
      ...weekOfMeals(TODAY),
      logOn(TODAY, "reaction", {
        foods: [{ id: "sua_chua" }],
        signs: ["rash"],
      }),
    ];
    const [tried, road] = ways(draw());
    expectOrder(tried, [
      'href="/an-dam/da-thu"',
      "bg-cat-solids",
      ICON_PATHS.star,
      ">Bé đã thử<",
      ">8 món · 1 món có phản ứng<",
    ]);
    expect(road).toContain('href="/an-dam/lo-trinh"');
    expect(useWeaningLogs.mock.calls).toEqual([["b1", true]]);
    state.book = [];
    expect(ways(draw())[0]).toContain(">Chưa thử món nào<");
  });

  it("E2/C15: while that list has not loaded the row has no second line, and it stays whatever became of the 14 days", () => {
    const expectBare = (html: string) => {
      const [tried] = ways(html);
      expect(tried).toContain(">Bé đã thử<");
      expect(tried).not.toMatch(/\d+ món|Chưa thử/);
    };
    expectBare(draw());
    state.logs = {
      data: undefined,
      isPending: true,
      isError: false,
      fetchStatus: "fetching",
    };
    expectBare(draw());
  });
});

describe("MealList", () => {
  it("C1/C15: a tap on a row hands its meal over", () => {
    const onOpen = vi.fn();
    const buttons = hostElements(
      MealList({
        meals: [bowlAtHalfPastNine, typedAtEight],
        learningFrom: null,
        onOpen,
      }),
      "button",
    );
    expect(buttons).toHaveLength(2);
    (buttons[1].props.onClick as () => void)();
    expect(onOpen.mock.calls).toEqual([[typedAtEight]]);
  });
});
