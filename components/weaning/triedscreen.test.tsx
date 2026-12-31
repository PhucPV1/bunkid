import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorCard } from "@/components/ui/ErrorCard";
import { keptState } from "@/components/ui/testState";
import { WEANING } from "@/lib/content/weaning";
import { logOn, NOW, TODAY, weekOfMeals } from "@/lib/rules/testMeals";
import type { Baby, LogRow } from "@/lib/supabase/rows";
import type { BookRows } from "./TriedFoods";
import { TriedScreen } from "./TriedScreen";

// What the two lists answer, and what each was asked with.
const state = vi.hoisted(() => ({
  logs: {} as Record<string, unknown>,
  own: {} as Record<string, unknown>,
  asked: { logs: [] as unknown[][], own: [] as unknown[][] },
}));
// What the screen handed its parts in the latest draw; null when it drew none.
const seen = vi.hoisted(() => ({
  book: null as ComponentProps<typeof BookRows> | null,
  error: null as ComponentProps<typeof ErrorCard> | null,
}));
const openReaction = vi.hoisted(() => vi.fn());

vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/data/weaning", () => ({
  useWeaningLogs: (...args: unknown[]) => {
    state.asked.logs.push(args);
    return state.logs;
  },
}));
vi.mock("@/lib/data/ownFoods", () => ({
  useOwnFoods: (...args: unknown[]) => {
    state.asked.own.push(args);
    return state.own;
  },
}));
vi.mock("@/components/actions/QuickActions", () => ({
  useQuickActions: () => ({ openReaction }),
}));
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
vi.mock("./TriedFoods", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./TriedFoods")>();
  return {
    ...actual,
    BookRows: (props: ComponentProps<typeof BookRows>) => {
      seen.book = props;
      return actual.BookRows(props);
    },
  };
});

const loaded = (data: unknown[]) => ({
  data,
  isPending: false,
  isError: false,
  fetchStatus: "idle",
});
const missing = {
  data: undefined,
  isPending: true,
  isError: false,
  fetchStatus: "fetching",
};
const failed = {
  data: undefined,
  isPending: false,
  isError: true,
  error: new Error("boom"),
  fetchStatus: "idle",
};
// Eight foods tried, one of which caused a reaction.
const WEEK: LogRow[] = [
  ...weekOfMeals(TODAY),
  logOn(TODAY, "reaction", { foods: [{ id: "sua_chua" }], signs: ["rash"] }),
];
// React writes "<!-- -->" between the pieces of a text; it is dropped.
const draw = (allergies: string | null = null) => {
  keptState.rewind();
  Object.assign(seen, { book: null, error: null });
  state.asked = { logs: [], own: [] };
  return renderToStaticMarkup(
    <TriedScreen
      baby={{ id: "b1", name: "Bun", dob: "2026-06-01", allergies } as Baby}
    />,
  ).replaceAll("<!-- -->", "");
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

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  state.logs = loaded(WEEK);
  state.own = loaded([]);
  openReaction.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const FULL = [
  ">Bé đã thử</h1>",
  ">8 món · 1 món có phản ứng</p>",
  ">Nhóm dễ dị ứng</h2>",
  ">Sữa bò</span>",
  `>${WEANING.allergenNote}</p>`,
  'href="/khan-cap?tu=da-thu"',
  ">Hồ sơ dị ứng</span>",
  ">Theo nhóm chất</h2>",
  ">✓ Cháo<",
  ">! Sữa chua<",
];

// Spec 2026-12-30 R50, R52, R70, R115, R119, R123, R127 (T17).
describe("TriedScreen", () => {
  it("E2/C9: the count, the nine groups with their note, the way to the allergy profile, then every food", () => {
    const html = draw("Đậu phộng");
    expectOrder(html, FULL);
    expect(html).toMatch(
      /<a[^>]*href="\/an-dam"[^>]*>(?:(?!<\/a>).)*Ăn dặm<\/a>/,
    );
    const profile = (page: string) =>
      /<a[^>]*href="\/khan-cap\?tu=da-thu".*?<\/a>/s.exec(page)?.[0] ?? "";
    expect(profile(html)).toContain(">Đậu phộng</span>");
    expect(profile(draw(null))).toContain(">Chưa ghi</span>");
    expect(profile(draw("  "))).toContain(">Chưa ghi</span>");
    expect(state.asked).toEqual({ logs: [["b1", true]], own: [["b1", true]] });
  });

  it("E2/C10: a baby who has had no food yet: the page says so, and every chip is plain", () => {
    state.logs = loaded([]);
    const html = draw();
    expect(html).toContain(">Chưa thử món nào</p>");
    expect(html.match(/>Chưa thử<\/span>/g)).toHaveLength(9);
    expect(seen.book?.rows.map((row) => row.tried)).toEqual([0, 0, 0, 0]);
    for (const mark of [">✓", ">! "]) expect(html).not.toContain(mark);
  });

  it("E2/C11: while the list loads, waits for the network or failed, the title stays and the rest gives way; a copy the device kept is shown whatever became of the read", () => {
    const refetch = vi.fn();
    const expectNoBook = (html: string) => {
      expect(html).toContain(">Bé đã thử</h1>");
      expect(html).not.toMatch(/Chưa thử món nào|\d+ món/);
      expect(html).not.toContain("Theo nhóm chất");
      expect(seen.book).toBeNull();
    };
    state.logs = missing;
    const loading = draw();
    expectNoBook(loading);
    expect(loading).toContain("kb-pulse");

    state.logs = { ...missing, fetchStatus: "paused" };
    const waiting = draw();
    expectNoBook(waiting);
    expect(waiting).toContain(
      "Cần mạng để tải các món bé đã thử. Trang sẽ tự tải khi có mạng lại.",
    );
    expect(waiting).not.toContain("kb-pulse");

    state.logs = { ...failed, refetch };
    const broken = draw();
    expectNoBook(broken);
    expect(broken).toMatch(
      /role="alert".*Có lỗi xảy ra: boom.*>Thử lại<\/button>/s,
    );
    seen.error?.onRetry();
    expect(refetch).toHaveBeenCalledOnce();

    state.logs = { ...failed, data: WEEK };
    expectOrder(draw(), FULL);
    expect(seen.error).toBeNull();

    state.logs = loaded(WEEK);
    for (const own of [failed, missing]) {
      state.own = own;
      expectOrder(draw(), FULL);
      expect(seen.error).toBeNull();
    }
  });
});
