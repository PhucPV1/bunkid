import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keptState } from "@/components/ui/testState";
import { findElements } from "@/components/ui/testTree";
import type { ReactionSheet } from "@/components/weaning/ReactionSheet";
import { quickActionsFor, type QuickAction } from "@/lib/rules/quickActions";
import type { ReactionChoice } from "@/lib/rules/reaction";
import { bowl, logAt, NOW } from "@/lib/rules/testMeals";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { ActionSheet, QuickActionGrid } from "./ActionSheet";
import {
  QuickActionsProvider,
  useQuickActions,
  type QuickActionsValue,
} from "./QuickActions";

// The toast, and the delete "Hoàn tác" makes, in place of the real ones; the
// 72-hour list of the provider is `rows`.
const toast = vi.hoisted(() => vi.fn());
const remove = vi.hoisted(() => vi.fn());
const state = vi.hoisted(() => ({ rows: [] as unknown[] }));
// The sheets the latest draw had: what the reaction sheet was given, how many
// quick-entry sheets there were, and what the "+" sheet holds.
const seen = vi.hoisted(() => ({
  reactions: [] as ComponentProps<typeof ReactionSheet>[],
  quick: 0,
  plus: null as ReactNode,
}));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
vi.mock("@/lib/data/logs", async (importOriginal) => {
  const idle = { mutate: () => {}, isPending: false, error: null };
  return {
    ...(await importOriginal<typeof import("@/lib/data/logs")>()),
    useRecentLogs: () => ({ data: state.rows }),
    useTimerPress: () => idle,
    useStopTimer: () => idle,
    useDeleteLog: () => ({ ...idle, mutate: remove }),
    useSaveLog: () => idle,
  };
});
vi.mock("@/components/weaning/ReactionSheet", () => ({
  ReactionSheet: (props: ComponentProps<typeof ReactionSheet>) => {
    seen.reactions.push(props);
    return null;
  },
}));
vi.mock("@/components/home/QuickEntrySheet", () => ({
  QuickEntrySheet: () => {
    seen.quick += 1;
    return null;
  },
}));
vi.mock("@/components/ui/Sheet", () => ({
  Sheet: (props: { children: ReactNode }) => {
    seen.plus = props.children;
    return null;
  },
}));

// 212 days old on 30/12/2026: the phase of Ăn dặm is open.
const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-06-01",
} as Baby;
// Neither the owner nor who logged the meals.
const member = {
  role: "member",
  user_id: "u2",
  display_name: "Bà",
} as FamilyMember;
const hoursAgo = (hours: number) =>
  new Date(NOW.getTime() - hours * 3_600_000).toISOString();
const meal = (id: string, hours: number, details: unknown): LogRow => ({
  ...logAt(hoursAgo(hours), "solids", details),
  id,
});
const MEALS = [
  meal("m1", 3, {
    items: [{ id: "trung", fresh: true }, { id: "chao" }],
    amount: "some",
  }),
  meal("m2", 30, bowl("bi_do")),
];
const TRUNG: ReactionChoice = {
  key: "id trung",
  food: { id: "trung" },
  name: "Trứng",
};

// Draws the provider with what a test puts inside, and returns what a page
// gets from useQuickActions.
function draw(children: ReactNode = null): QuickActionsValue {
  keptState.rewind();
  seen.reactions = [];
  seen.quick = 0;
  seen.plus = null;
  let actions: QuickActionsValue | null = null;
  function Probe() {
    actions = useQuickActions();
    return null;
  }
  renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <QuickActionsProvider baby={baby} member={member} userId="u2">
        <Probe />
        {children}
      </QuickActionsProvider>
    </QueryClientProvider>,
  );
  if (!actions) throw new Error("no actions");
  return actions as QuickActionsValue;
}
// The one reaction sheet of the latest draw: the names it offers, and what it
// starts with chosen.
const offered = () => {
  expect(seen.reactions).toHaveLength(1);
  const [{ foods, chosen }] = seen.reactions;
  return { names: foods.map((food) => food.name), chosen };
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  keptState.reset();
  state.rows = MEALS;
  toast.mockReset();
  remove.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

// Spec 2026-12-30 R57, R61, R117 (T18).
describe("QuickActions and the sheet Phản ứng sau ăn", () => {
  it("E1/C7: the tile Phản ứng closes the + sheet and opens the reaction sheet with the foods of the last 48 hours", () => {
    const onClose = vi.fn();
    const plus = <ActionSheet open onClose={onClose} babyName="Bun" />;
    draw(plus);
    expect(seen.reactions).toEqual([]);
    const [grid] = findElements(seen.plus, (el) => el.type === QuickActionGrid);
    const action = quickActionsFor(true).find((one) => one.key === "reaction");
    expect(action).toBeDefined();
    (grid.props.onPick as (action: QuickAction) => void)(action as QuickAction);
    expect(onClose).toHaveBeenCalledTimes(1);
    draw(plus);
    expect(offered()).toEqual({
      names: ["Trứng", "Cháo", "Bí đỏ"],
      chosen: [],
    });
    expect(seen.quick).toBe(0);
  });

  it("E1/C14: each way in offers its own foods; what was saved gets a toast with Hoàn tác; closing takes the sheet away", () => {
    draw().openReaction();
    draw();
    expect(offered()).toEqual({
      names: ["Trứng", "Cháo", "Bí đỏ"],
      chosen: [],
    });
    draw().openReaction({ meal: "m1" });
    draw();
    expect(offered()).toEqual({
      names: ["Trứng", "Cháo"],
      chosen: ["id trung"],
    });
    // The meal was deleted between the question and the answer.
    draw().openReaction({ meal: "da_xoa" });
    draw();
    expect(offered()).toEqual({ names: [], chosen: [] });
    draw().openReaction({ food: TRUNG });
    draw();
    expect(offered()).toEqual({ names: ["Trứng"], chosen: ["id trung"] });
    expect(seen.reactions[0]).toMatchObject({ babyId: "b1", userId: "u2" });

    const [sheet] = seen.reactions;
    sheet.onSaved({
      id: "r1",
      type: "reaction",
      details: {
        foods: [{ id: "bi_do" }],
        signs: ["rash"],
        note: "quanh miệng",
      },
      at: NOW,
    });
    expect(toast).toHaveBeenCalledTimes(1);
    const [message, action] = toast.mock.calls[0] as [
      string,
      { label: string; onAction: () => void },
    ];
    expect(message).toBe(
      "Đã ghi Phản ứng sau ăn · bí đỏ · mẩn đỏ · quanh miệng lúc 10:00",
    );
    expect(action.label).toBe("Hoàn tác");
    action.onAction();
    expect(remove.mock.calls.map(([id]) => id)).toEqual(["r1"]);

    sheet.onClose();
    draw();
    expect(seen.reactions).toEqual([]);
  });

  it("E1/C14: a log that comes in while the sheet is open does not move its chips", () => {
    draw().openReaction();
    state.rows = [meal("m3", 1, bowl("ca")), ...MEALS];
    draw();
    expect(offered().names).toEqual(["Trứng", "Cháo", "Bí đỏ"]);
  });
});
