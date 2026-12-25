import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { logsKey } from "@/lib/data/logs";
import { restorePatch, type EditedLog, type UndoToast } from "@/lib/rules/undo";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import {
  QuickActionsProvider,
  useQuickActions,
  type QuickActionsValue,
} from "./QuickActions";

// The toast, and the two writes "Hoàn tác" can make, in place of the real ones.
const toast = vi.hoisted(() => vi.fn());
const writes = vi.hoisted(() => ({ remove: vi.fn(), save: vi.fn() }));
const state = vi.hoisted(() => ({ rows: [] as unknown[] }));
const outbox = vi.hoisted(() => ({
  cancelHeldDelete: vi.fn(),
  releaseHold: vi.fn(),
}));
vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
vi.mock("@/lib/data/outbox", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data/outbox")>()),
  ...outbox,
}));
vi.mock("@/lib/data/logs", async (importOriginal) => {
  const idle = { mutate: () => {}, isPending: false, error: null };
  return {
    ...(await importOriginal<typeof import("@/lib/data/logs")>()),
    useRecentLogs: () => ({ data: state.rows }),
    useTimerPress: () => idle,
    useStopTimer: () => idle,
    useDeleteLog: () => ({ ...idle, mutate: writes.remove }),
    useSaveLog: () => ({ ...idle, mutate: writes.save }),
  };
});

const baby = { id: "b1", family_id: "f1", name: "Bun", dob: "2026-09-10" };
const member = { role: "owner", user_id: "u1", display_name: "Ba" };
const row = (id: string, type: string, ended: string | null) =>
  ({
    id,
    baby_id: "b1",
    type,
    started_at: "2026-12-24T07:00:00.000Z",
    ended_at: ended,
    details: type === "breast" ? { side: "left" } : {},
    note: null,
    created_by: "u1",
  }) as LogRow;
const before: EditedLog = {
  id: "l1",
  type: "sleep",
  started_at: "2026-12-24T06:00:00.000Z",
  ended_at: null,
  details: {},
  note: "ngủ ngoan",
};
const restore: UndoToast = {
  message: "Đã sửa Ngủ · 45 phút",
  undo: { kind: "restore", log: before },
};

// Draws the provider over `rows`, with `cached` under the logs key and
// `history` as the one page of Nhật ký, and returns what a page gets from
// useQuickActions.
function actionsOver(
  rows: LogRow[],
  cached: LogRow[] | null = rows,
  history: LogRow[] | null = null,
) {
  state.rows = rows;
  const queryClient = new QueryClient();
  if (cached) queryClient.setQueryData(logsKey("b1"), cached);
  if (history)
    queryClient.setQueryData([...logsKey("b1"), "history"], {
      pages: [history],
      pageParams: [0],
    });
  let actions: QuickActionsValue | null = null;
  function Probe() {
    actions = useQuickActions();
    return null;
  }
  renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <QuickActionsProvider
        baby={baby as Baby}
        member={member as FamilyMember}
        userId="u1"
      >
        <Probe />
      </QuickActionsProvider>
    </QueryClientProvider>,
  );
  if (!actions) throw new Error("no actions");
  return actions as QuickActionsValue;
}

// Shows the toast and presses its "Hoàn tác".
function undo(actions: QuickActionsValue, item: UndoToast) {
  actions.showUndo(item);
  const [message, action] = toast.mock.calls.at(-1) as [
    string,
    { label: string; onAction: () => void },
  ];
  expect(message).toBe(item.message);
  expect(action.label).toBe("Hoàn tác");
  toast.mockClear();
  action.onAction();
}

beforeEach(() => {
  toast.mockReset();
  writes.remove.mockReset();
  writes.save.mockReset();
  outbox.cancelHeldDelete.mockReset();
  outbox.releaseHold.mockReset().mockResolvedValue(undefined);
});

// Spec 2026-12-24 (lần 2) R72, R78, R85 (T19).
describe("QuickActions: Hoàn tác on the toast of a log sheet", () => {
  it("R72: a new log is deleted", () => {
    const actions = actionsOver([]);
    undo(actions, {
      message: "Đã ghi Tắm lúc 15:00",
      undo: { kind: "delete", id: "n1" },
    });
    expect(writes.remove.mock.calls.map(([id]) => id)).toEqual(["n1"]);
    expect(writes.save).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
  });

  it("R72: a changed log gets back what it held, in one write", () => {
    // It had ended: what is written back is not what a resume would write.
    const ended = { ...before, ended_at: "2026-12-24T06:40:00.000Z" };
    const actions = actionsOver([
      row("l1", "sleep", "2026-12-24T07:45:00.000Z"),
    ]);
    undo(actions, {
      message: "Đã sửa Ngủ · 1 giờ 45 phút",
      undo: { kind: "restore", log: ended },
    });
    expect(writes.save.mock.calls.map(([input]) => input)).toEqual([
      {
        id: "l1",
        type: "sleep",
        patch: {
          started_at: "2026-12-24T06:00:00.000Z",
          ended_at: "2026-12-24T06:40:00.000Z",
          details: {},
          note: "ngủ ngoan",
        },
      },
    ]);
    expect(writes.remove).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
  });

  it("R78: refused while another timer of the type runs; the log itself does not count", () => {
    const blocked = actionsOver([
      row("l1", "sleep", "2026-12-24T07:45:00.000Z"),
      row("s2", "sleep", null),
    ]);
    undo(blocked, restore);
    expect(writes.save).not.toHaveBeenCalled();
    expect(toast.mock.calls).toEqual([
      ["Không hoàn tác được: đang có đồng hồ cùng loại chạy"],
    ]);

    toast.mockReset();
    const own = actionsOver([
      row("l1", "sleep", null),
      row("f2", "breast", null),
    ]);
    undo(own, restore);
    expect(writes.save).toHaveBeenCalledOnce();
    expect(toast).not.toHaveBeenCalled();
  });

  it("R85: refused when the log is in no list of the cache; nothing is queued", () => {
    const row1 = row("l1", "sleep", "2026-12-24T07:45:00.000Z");
    for (const cached of [null, [], [row("x9", "sleep", null)]]) {
      toast.mockReset();
      const actions = actionsOver([row1], cached);
      undo(actions, restore);
      expect(writes.save).not.toHaveBeenCalled();
      expect(toast.mock.calls).toEqual([
        ["Không hoàn tác được: bản ghi không còn nữa"],
      ]);
    }
  });

  it("R85: any list will do: a log that is only on a page of Nhật ký is still there", () => {
    const row1 = row("l1", "sleep", "2026-12-24T07:45:00.000Z");
    const actions = actionsOver([], [], [row("x9", "sleep", null), row1]);
    undo(actions, {
      message: restore.message,
      undo: {
        kind: "restore",
        log: { ...before, ended_at: "2026-12-24T06:40:00.000Z" },
      },
    });
    expect(writes.save).toHaveBeenCalledOnce();
    expect(toast).not.toHaveBeenCalled();
  });

  it("a write the device refuses is told in a toast", () => {
    writes.save.mockImplementation(
      (_input: unknown, options: { onError: (error: unknown) => void }) =>
        options.onError(new Error("x")),
    );
    const actions = actionsOver([
      row("l1", "sleep", "2026-12-24T07:45:00.000Z"),
    ]);
    undo(actions, restore);
    expect(toast).toHaveBeenCalledOnce();
    expect(toast.mock.calls[0][0]).toMatch(/^Không hoàn tác được: /);
  });
});

// Spec 2026-12-24 (lần 2) R74–R77 (T19).
describe("QuickActions: the toast of a deleted log", () => {
  const HELD = {
    entryId: "e1",
    babyId: "b1",
    holdUntil: 1_800_000_005_000,
    places: [],
  };
  type Shown = [
    string,
    { label: string; onAction: () => void }?,
    { until?: number; onReplaced?: () => void }?,
  ];
  const shown = () => toast.mock.calls.at(-1) as Shown;
  // Lets the promise of cancelHeldDelete settle.
  const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

  it("R74, R75: Đã xóa … with Hoàn tác, closing when the hold ends", () => {
    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
    expect(toast).toHaveBeenCalledOnce();
    const [message, action, options] = shown();
    expect(message).toBe("Đã xóa Tã ướt");
    expect(action?.label).toBe("Hoàn tác");
    expect(options?.until).toBe(HELD.holdUntil);
    expect(typeof options?.onReplaced).toBe("function");
    expect(outbox.cancelHeldDelete).not.toHaveBeenCalled();
    expect(outbox.releaseHold).not.toHaveBeenCalled();
  });

  it("R76: Hoàn tác takes the delete back and says nothing more", async () => {
    outbox.cancelHeldDelete.mockResolvedValue(true);
    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
    const [, action] = shown();
    toast.mockClear();
    action?.onAction();
    await settled();
    expect(outbox.cancelHeldDelete).toHaveBeenCalledOnce();
    expect(outbox.cancelHeldDelete.mock.calls[0][1]).toBe(HELD);
    expect(toast).not.toHaveBeenCalled();
    // The plain delete and the save are not what takes it back.
    expect(writes.remove).not.toHaveBeenCalled();
    expect(writes.save).not.toHaveBeenCalled();
  });

  it("R76: when the delete has gone out, Hoàn tác says: bản ghi đã xóa", async () => {
    outbox.cancelHeldDelete.mockResolvedValue(false);
    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
    const [, action] = shown();
    toast.mockClear();
    action?.onAction();
    await settled();
    expect(toast.mock.calls).toEqual([["Không hoàn tác được: bản ghi đã xóa"]]);
  });

  it("a device that cannot take it back is told in a toast", async () => {
    outbox.cancelHeldDelete.mockRejectedValue(new Error("x"));
    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
    const [, action] = shown();
    toast.mockClear();
    action?.onAction();
    await settled();
    expect(toast).toHaveBeenCalledOnce();
    expect(toast.mock.calls[0][0]).toMatch(/^Không hoàn tác được: /);
  });

  it("R75: replaced by another toast before its time, it lets the delete go", () => {
    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
    const [, , options] = shown();
    options?.onReplaced?.();
    expect(outbox.releaseHold.mock.calls).toEqual([["e1"]]);
    expect(outbox.cancelHeldDelete).not.toHaveBeenCalled();
  });

  it("R77: a running timer's toast has no Hoàn tác and closes like any toast", () => {
    actionsOver([]).showDeleted("Đã xóa Ngủ · 45 phút (đang chạy)", null);
    expect(toast.mock.calls).toEqual([["Đã xóa Ngủ · 45 phút (đang chạy)"]]);
  });
});
