import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorCard } from "@/components/ui/ErrorCard";
import { keptState } from "@/components/ui/testState";
import { WEANING } from "@/lib/content/weaning";
import {
  logOn,
  mealOn,
  NOW,
  PACK,
  TODAY,
  weekOfMeals,
} from "@/lib/rules/testMeals";
import type { Baby, LogRow, OwnFoodRow } from "@/lib/supabase/rows";
import type { FoodPopup } from "./FoodPopup";
import type { OwnFoodEditSheet } from "./OwnFoodEditSheet";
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
  popup: null as ComponentProps<typeof FoodPopup> | null,
  edit: null as ComponentProps<typeof OwnFoodEditSheet> | null,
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

vi.mock("./FoodPopup", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./FoodPopup")>();
  return {
    FoodPopup: (props: ComponentProps<typeof FoodPopup>) => {
      seen.popup = props;
      return actual.FoodPopup(props);
    },
  };
});

// Its two writes are not in the seam above, so it is not drawn.
vi.mock("./OwnFoodEditSheet", () => ({
  OwnFoodEditSheet: (props: ComponentProps<typeof OwnFoodEditSheet>) => {
    seen.edit = props;
    return null;
  },
}));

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
  Object.assign(seen, { book: null, error: null, popup: null, edit: null });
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

// Rows of own_foods: a bought cereal, a biscuit and a soup.
const ownRow = (id: string, name: string, groups: string[]) =>
  ({
    id,
    baby_id: "b1",
    name,
    groups,
    allergens: ["milk"],
    created_by: "u1",
    created_at: "2026-12-20T02:00:00.000Z",
    updated_at: "2026-12-20T02:00:00.000Z",
  }) as OwnFoodRow;
const CEREAL = ownRow(PACK.own, "Bột gói gạo sữa", ["protein", "starch"]);
const BISCUIT = ownRow("0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e02", "Bánh ăn dặm", [
  "starch",
]);
const SOUP = ownRow("0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e03", "Súp bí đỏ hộp", [
  "veg",
  "fat",
]);
// A food of the family's own that was deleted since: only its meal names it.
const GONE = {
  own: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e04",
  name: "Cháo tươi SG",
  groups: ["protein"],
  allergens: [],
};
const keyOf = (id: string) => `own ${id}`;

// Spec 2026-12-30 R54, R57 (T17): a tap on a chip.
describe("TriedScreen and the popup of a food", () => {
  // Taps the chip of that food, and draws the page again.
  const pick = (key: string) => {
    seen.book?.onPick(key);
    return draw();
  };

  beforeEach(() => {
    state.logs = loaded([
      mealOn("2026-12-26", { items: [{ id: "chao" }, PACK], amount: "some" }),
      mealOn("2026-12-28", { items: [GONE], amount: "some" }),
    ]);
    state.own = loaded([SOUP, CEREAL, BISCUIT]);
    draw();
  });

  it("E2/C19: the popup of a food of the catalogue: its facts and Ghi phản ứng, no Sửa món; closing takes it away", () => {
    expect(seen.popup).toBeNull();
    const html = pick("id chao");
    expect(html).toMatch(/<h2 [^>]*>Cháo<\/h2>/);
    expect(html).toContain(">Lần đầu 26/12/2026</p>");
    expect(html).toContain(">Đã ăn 1 lần</p>");
    expect(seen.popup?.name).toBe("Cháo");
    expect(seen.popup?.onReaction).not.toBeNull();
    expect(seen.popup?.onEdit).toBeNull();
    seen.popup?.onClose();
    draw();
    expect(seen.popup).toBeNull();
    expect(openReaction).not.toHaveBeenCalled();
  });

  it("E2/C19: Ghi phản ứng closes the popup and opens the reaction sheet about that food", () => {
    pick("id chao");
    seen.popup?.onReaction?.();
    draw();
    expect(seen.popup).toBeNull();
    pick(keyOf(PACK.own));
    expect(seen.popup?.onEdit).not.toBeNull();
    seen.popup?.onReaction?.();
    draw();
    expect(seen.popup).toBeNull();
    expect(openReaction.mock.calls).toStrictEqual([
      [{ food: { key: "id chao", food: { id: "chao" }, name: "Cháo" } }],
      [
        {
          food: {
            key: keyOf(PACK.own),
            food: { own: PACK.own, name: "Bột gói gạo sữa" },
            name: "Bột gói gạo sữa",
          },
        },
      ],
    ]);
  });

  it("E2/C19: a deleted food can only have its reaction written down, one not tried yet can only be changed", () => {
    pick(keyOf(GONE.own));
    expect(seen.popup?.name).toBe("Cháo tươi SG");
    expect(seen.popup?.onReaction).not.toBeNull();
    expect(seen.popup?.onEdit).toBeNull();
    const html = pick(keyOf(SOUP.id));
    expect(html).toContain(">Bun chưa thử món này.</p>");
    expect(seen.popup?.onReaction).toBeNull();
    expect(seen.popup?.onEdit).not.toBeNull();
    // While the family's list has not loaded there is no row to change.
    state.own = missing;
    pick(keyOf(PACK.own));
    expect(seen.popup?.name).toBe("Bột gói gạo sữa");
    expect(seen.popup?.onEdit).toBeNull();
  });

  // Spec 2026-12-30 R41, R54 (T14).
  it("E2/C29: Sửa món closes the popup and opens the edit sheet of that food, with the names of the others; done, the sheet goes", () => {
    pick(keyOf(PACK.own));
    expect(seen.edit).toBeNull();
    seen.popup?.onEdit?.();
    draw();
    expect(seen.popup).toBeNull();
    const edit = seen.edit as ComponentProps<typeof OwnFoodEditSheet> | null;
    expect(edit).toMatchObject({ babyId: "b1", food: CEREAL });
    expect([...(edit?.taken ?? [])].sort()).toEqual(
      ["Bánh ăn dặm", "Súp bí đỏ hộp"].sort(),
    );
    // Another phone deletes the food meanwhile: the sheet stays, and what is
    // typed in it with it.
    state.own = loaded([SOUP, BISCUIT]);
    draw();
    expect(seen.edit).toMatchObject({ food: CEREAL });
    (seen.edit as ComponentProps<typeof OwnFoodEditSheet> | null)?.onDone();
    draw();
    expect(seen.edit).toBeNull();
    expect(openReaction).not.toHaveBeenCalled();
  });
});

// Plan E2, Spec Deviations: what the family changes in a food shows at once.
describe("TriedScreen after a food of the family's own was changed", () => {
  it("E2/C33: the nine groups go by the food as the family's list has it now", () => {
    const old = { ...PACK, allergens: [] };
    state.logs = loaded([
      mealOn("2026-12-24", { items: [old], amount: "some" }),
      logOn(
        "2026-12-24",
        "reaction",
        { foods: [{ own: PACK.own, name: PACK.name }], signs: ["vomit"] },
        "11:00",
      ),
    ]);
    const first = (html: string) => html.split("<li")[1];
    expect(first(draw())).toContain(">Trứng</span>");
    state.own = loaded([CEREAL]);
    const html = first(draw());
    expectOrder(html, [
      ">Sữa bò</span>",
      ">Bột gói gạo sữa 24/12: nôn</span>",
      ">Có phản ứng</span>",
    ]);
  });
});
