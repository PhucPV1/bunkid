import { describe, expect, it } from "vitest";
import {
  ACTION_SHEET_CLOSED,
  actionLabel,
  actionSheetReducer,
  isActionRunning,
  isSuggestedSide,
  NEXT_SIDE_LABEL,
  QUICK_ACTION_GROUPS,
  QUICK_ACTIONS,
  quickActionsFor,
  sheetGroups,
  shouldAskPumpAmounts,
  tileLabel,
  type QuickActionGroup,
} from "./quickActions";
import type { RunningLog } from "./timer";

const byKey = (key: string) => QUICK_ACTIONS.find((a) => a.key === key)!;
const leftFeed: RunningLog = {
  id: "l1",
  type: "breast",
  details: { side: "left" },
};

describe("QUICK_ACTIONS", () => {
  const labelsOf = (group: string) =>
    QUICK_ACTIONS.filter((a) => a.group === group).map((a) => a.label);

  it("lists fourteen actions group by group: timers, quick entries, the rest", () => {
    expect(QUICK_ACTIONS.map((a) => a.group)).toEqual([
      ...Array(5).fill("timer"),
      ...Array(4).fill("quick"),
      ...Array(5).fill("other"),
    ]);
    expect(labelsOf("timer")).toEqual([
      "Bú trái",
      "Bú phải",
      "Ngủ",
      "Hút sữa",
      "Nằm sấp",
    ]);
    expect(labelsOf("quick")).toEqual([
      "Bú bình",
      "Thay tã",
      "Thuốc",
      "Tắm",
    ]);
    expect(labelsOf("other")).toEqual([
      "Triệu chứng",
      "Nhiệt độ",
      "Ăn dặm",
      "Uống nước",
      "Ghi chú",
    ]);
    expect(new Set(QUICK_ACTIONS.map((a) => a.key)).size).toBe(14);
  });

  // Spec 2026-11-26 §3.3: in Khác, so the home page's quick row stays as it is.
  it("Triệu chứng is an instant entry that opens the Khác group", () => {
    expect(byKey("symptom")).toEqual({
      key: "symptom",
      label: "Triệu chứng",
      kind: "instant",
      group: "other",
      category: "symptom",
      instant: "symptom",
    });
    expect(QUICK_ACTIONS.indexOf(byKey("symptom"))).toBe(9);
    expect(QUICK_ACTIONS[10].key).toBe("temperature");
    expect(QUICK_ACTIONS[11].key).toBe("solids");
  });

  // Spec 2026-11-19 §5.4: the "+" sheet lists Khác, Ghi nhanh, then Bấm giờ.
  it("QUICK_ACTION_GROUPS titles the three groups, timers last; the timer group is exactly the timers", () => {
    expect(QUICK_ACTION_GROUPS).toEqual([
      { group: "other", title: "Khác" },
      { group: "quick", title: "Ghi nhanh" },
      { group: "timer", title: "Bấm giờ" },
    ]);
    for (const action of QUICK_ACTIONS)
      expect(action.group === "timer").toBe(action.kind === "timer");
  });

  it("the four new actions are instant entries of their own category", () => {
    for (const type of ["solids", "water", "bath", "note"] as const)
      expect(byKey(type)).toMatchObject({
        kind: "instant",
        group: type === "bath" ? "quick" : "other",
        category: type,
        instant: type,
      });
  });

  // 2026-12-21: Tắm is logged every day, Nhiệt độ only when the baby is ill.
  it("Tắm is in Ghi nhanh and Nhiệt độ in Khác", () => {
    expect(byKey("bath").group).toBe("quick");
    expect(byKey("temperature").group).toBe("other");
  });

  it("marks timers and instant entries", () => {
    expect(
      QUICK_ACTIONS.filter((a) => a.kind === "timer").map((a) => a.key),
    ).toEqual(["breast-left", "breast-right", "sleep", "pump", "tummy"]);
    expect(byKey("breast-right")).toMatchObject({
      kind: "timer",
      category: "breast",
      button: { type: "breast", side: "right" },
    });
    expect(byKey("diaper")).toMatchObject({
      kind: "instant",
      category: "diaper",
      instant: "diaper",
    });
    expect(byKey("temperature")).toMatchObject({
      kind: "instant",
      category: "temperature",
      instant: "temperature",
    });
  });
});

// Spec 2026-12-30 R31 (T9): where the phase of Ăn dặm is open, the "+" sheet
// has Ăn dặm in "Ghi nhanh", right after Thay tã. QUICK_ACTIONS never changes.
describe("quickActionsFor", () => {
  const labelsOf = (actions: typeof QUICK_ACTIONS, group: string) =>
    actions.filter((a) => a.group === group).map((a) => a.label);

  it("B4a C5: where the phase is not open it is QUICK_ACTIONS itself, not a copy", () => {
    expect(quickActionsFor(false)).toBe(QUICK_ACTIONS);
  });

  it("B4a C6: where the phase is open Ăn dặm is the third of Ghi nhanh, and QUICK_ACTIONS is left as it was", () => {
    const before = structuredClone(QUICK_ACTIONS);
    const open = quickActionsFor(true);
    expect(open).not.toBe(QUICK_ACTIONS);
    expect(open).toHaveLength(15);
    expect(new Set(open.map((a) => a.key)).size).toBe(15);
    expect(labelsOf(open, "quick")).toEqual([
      "Bú bình",
      "Thay tã",
      "Ăn dặm",
      "Thuốc",
      "Tắm",
    ]);
    expect(labelsOf(open, "other")).toEqual([
      "Triệu chứng",
      "Phản ứng",
      "Nhiệt độ",
      "Uống nước",
      "Ghi chú",
    ]);
    // The timers are the very entries of QUICK_ACTIONS, in their order.
    expect(open.filter((a) => a.group === "timer")).toEqual(
      QUICK_ACTIONS.slice(0, 5),
    );
    // Every other entry is the original too; Ăn dặm differs in its group alone,
    // and Phản ứng (R61) is there in the open phase only.
    for (const action of open.filter(
      (a) => a.key !== "solids" && a.key !== "reaction",
    ))
      expect(QUICK_ACTIONS, action.key).toContain(action);
    expect(open.find((a) => a.key === "solids")).toEqual({
      ...byKey("solids"),
      group: "quick",
    });
    expect(QUICK_ACTIONS).toEqual(before);
    expect(QUICK_ACTIONS[11]).toMatchObject({
      key: "solids",
      label: "Ăn dặm",
      group: "other",
    });
  });

  // Spec 2026-12-30 R61, R107 (T9).
  it("E1/C5: Phản ứng is the second of Khác where the phase is open, and nowhere else", () => {
    const other = quickActionsFor(true).filter((a) => a.group === "other");
    expect(other.map((a) => a.label)).toEqual([
      "Triệu chứng",
      "Phản ứng",
      "Nhiệt độ",
      "Uống nước",
      "Ghi chú",
    ]);
    expect(other[1]).toStrictEqual({
      key: "reaction",
      label: "Phản ứng",
      kind: "reaction",
      group: "other",
      category: "reaction",
    });
    expect(quickActionsFor(false)).toBe(QUICK_ACTIONS);
    expect(QUICK_ACTIONS.map((a) => a.key)).not.toContain("reaction");
  });
});

// Spec 2026-11-19 §5.4: the "+" sheet can be opened with only some groups.
describe("sheetGroups", () => {
  it("draws all three groups without a filter", () => {
    expect(sheetGroups()).toEqual(QUICK_ACTION_GROUPS);
    expect(sheetGroups(undefined)).toEqual(QUICK_ACTION_GROUPS);
  });

  it("keeps only the groups asked for, in the sheet's own order", () => {
    expect(sheetGroups(["other"])).toEqual([{ group: "other", title: "Khác" }]);
    expect(sheetGroups(["timer", "other"]).map((g) => g.group)).toEqual([
      "other",
      "timer",
    ]);
  });
});

describe("actionSheetReducer", () => {
  const opened = (groups?: QuickActionGroup[]) =>
    actionSheetReducer(ACTION_SHEET_CLOSED, { type: "open", groups });

  it("starts closed", () => {
    expect(ACTION_SHEET_CLOSED).toEqual({ open: false });
  });

  it("opens with the groups asked for, or with all of them", () => {
    expect(opened(["other"])).toEqual({ open: true, groups: ["other"] });
    expect(opened().open).toBe(true);
    expect(sheetGroups(opened().groups)).toHaveLength(3);
  });

  it("+ opens every group, also right after a filtered sheet was closed", () => {
    const closed = actionSheetReducer(opened(["other"]), { type: "close" });
    const again = actionSheetReducer(closed, { type: "toggle" });
    expect(again.open).toBe(true);
    expect(again.groups).toBeUndefined();
  });

  it("closing keeps the groups, so the sheet does not change on its way out", () => {
    const shut = { open: false, groups: ["other"] };
    expect(actionSheetReducer(opened(["other"]), { type: "close" })).toEqual(
      shut,
    );
    expect(actionSheetReducer(opened(["other"]), { type: "toggle" })).toEqual(
      shut,
    );
    expect(actionSheetReducer(ACTION_SHEET_CLOSED, { type: "close" })).toBe(
      ACTION_SHEET_CLOSED,
    );
  });
});

describe("running state", () => {
  it("a breast timer is running only for its own side", () => {
    expect(isActionRunning(byKey("breast-left"), [leftFeed])).toBe(true);
    expect(isActionRunning(byKey("breast-right"), [leftFeed])).toBe(false);
    expect(
      isActionRunning(byKey("sleep"), [
        { id: "s", type: "sleep", details: {} },
      ]),
    ).toBe(true);
    expect(isActionRunning(byKey("diaper"), [leftFeed])).toBe(false);
  });

  it("a running timer reads Dừng …", () => {
    expect(actionLabel(byKey("breast-left"), [leftFeed])).toBe("Dừng bú trái");
    expect(actionLabel(byKey("breast-right"), [leftFeed])).toBe("Bú phải");
    expect(
      actionLabel(byKey("tummy"), [{ id: "t", type: "tummy", details: {} }]),
    ).toBe("Dừng nằm sấp");
  });

  // Spec 2026-12-24 (lần 2) R71: "Dừng nằm sấp" does not fit under a 58 px
  // tile, so the tile says the one word and the name is read out.
  it("under its tile a running timer shows Dừng, the others their name", () => {
    expect(tileLabel(byKey("breast-left"), [leftFeed])).toBe("Dừng");
    expect(tileLabel(byKey("breast-right"), [leftFeed])).toBe("Bú phải");
    expect(tileLabel(byKey("sleep"), [leftFeed])).toBe("Ngủ");
    expect(
      tileLabel(byKey("tummy"), [{ id: "t", type: "tummy", details: {} }]),
    ).toBe("Dừng");
    expect(tileLabel(byKey("diaper"), [leftFeed])).toBe("Thay tã");
    for (const action of QUICK_ACTIONS)
      expect(tileLabel(action, []), action.key).toBe(action.label);
  });
});

describe("shouldAskPumpAmounts", () => {
  const pump = { type: "pump", created_by: "u1" };
  it("asks the owner or the person who started the pump", () => {
    expect(shouldAskPumpAmounts(pump, { role: "owner" }, "u2")).toBe(true);
    expect(shouldAskPumpAmounts(pump, { role: "member" }, "u1")).toBe(true);
  });
  it("does not ask anyone else, nor for other timers", () => {
    expect(shouldAskPumpAmounts(pump, { role: "member" }, "u2")).toBe(false);
    expect(
      shouldAskPumpAmounts(
        { type: "sleep", created_by: "u1" },
        { role: "owner" },
        "u1",
      ),
    ).toBe(false);
  });
});

describe("next-side hint (spec 2026-11-17 §5.3)", () => {
  it("marks only the breast action of the suggested side", () => {
    expect(NEXT_SIDE_LABEL).toBe("Nên bú");
    expect(
      QUICK_ACTIONS.filter((a) => isSuggestedSide(a, "right")).map(
        (a) => a.key,
      ),
    ).toEqual(["breast-right"]);
    expect(
      QUICK_ACTIONS.filter((a) => isSuggestedSide(a, "left")).map((a) => a.key),
    ).toEqual(["breast-left"]);
    expect(QUICK_ACTIONS.some((a) => isSuggestedSide(a, null))).toBe(false);
  });
});
