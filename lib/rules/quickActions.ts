import type { LogType } from "./logDetails";
import type { InstantType } from "./quickEntry";
import type { BreastSide, RunningLog, TimerButton } from "./timer";

export type QuickActionGroup = "timer" | "quick" | "other";

export type QuickAction =
  | {
      key: string;
      label: string;
      kind: "timer";
      group: QuickActionGroup;
      category: LogType;
      button: TimerButton;
    }
  | {
      key: string;
      label: string;
      kind: "instant";
      group: QuickActionGroup;
      category: LogType;
      instant: InstantType;
    }
  // Spec 2026-12-30 R61: the sheet "Phản ứng sau ăn", which is no quick entry:
  // it needs the foods of the last meals.
  | {
      key: string;
      label: string;
      kind: "reaction";
      group: QuickActionGroup;
      category: LogType;
    };

// Spec 2026-11-19 §5.4: the "+" sheet draws one titled block per group, in this
// order. The most used group comes last, nearest the thumb.
export const QUICK_ACTION_GROUPS: { group: QuickActionGroup; title: string }[] =
  [
    { group: "other", title: "Khác" },
    { group: "quick", title: "Ghi nhanh" },
    { group: "timer", title: "Bấm giờ" },
  ];

// Spec 2026-11-19 §5.4: the groups the "+" sheet draws. A caller may ask for
// only some of them; the order stays that of QUICK_ACTION_GROUPS.
export function sheetGroups(
  only?: QuickActionGroup[],
): { group: QuickActionGroup; title: string }[] {
  return only
    ? QUICK_ACTION_GROUPS.filter(({ group }) => only.includes(group))
    : QUICK_ACTION_GROUPS;
}

export type ActionSheetState = { open: boolean; groups?: QuickActionGroup[] };
export type ActionSheetEvent =
  | { type: "open"; groups?: QuickActionGroup[] }
  | { type: "toggle" }
  | { type: "close" };

export const ACTION_SHEET_CLOSED: ActionSheetState = { open: false };

// "open" shows the groups asked for; "toggle" (the "+" button) opens all of
// them. Closing keeps the groups, so the sheet does not change on its way out.
export function actionSheetReducer(
  state: ActionSheetState,
  event: ActionSheetEvent,
): ActionSheetState {
  if (event.type === "open") return { open: true, groups: event.groups };
  if (!state.open) return event.type === "toggle" ? { open: true } : state;
  return { ...state, open: false };
}

// Group by group, timers first: the home page's timer row (TimerButtons) takes
// the kind "timer" entries in this order. QUICK_ACTION_GROUPS orders the sheet.
export const QUICK_ACTIONS: QuickAction[] = [
  {
    key: "breast-left",
    label: "Bú trái",
    kind: "timer",
    group: "timer",
    category: "breast",
    button: { type: "breast", side: "left" },
  },
  {
    key: "breast-right",
    label: "Bú phải",
    kind: "timer",
    group: "timer",
    category: "breast",
    button: { type: "breast", side: "right" },
  },
  {
    key: "sleep",
    label: "Ngủ",
    kind: "timer",
    group: "timer",
    category: "sleep",
    button: { type: "sleep" },
  },
  {
    key: "pump",
    label: "Hút sữa",
    kind: "timer",
    group: "timer",
    category: "pump",
    button: { type: "pump" },
  },
  {
    key: "tummy",
    label: "Nằm sấp",
    kind: "timer",
    group: "timer",
    category: "tummy",
    button: { type: "tummy" },
  },
  {
    key: "bottle",
    label: "Bú bình",
    kind: "instant",
    group: "quick",
    category: "bottle",
    instant: "bottle",
  },
  {
    key: "diaper",
    label: "Thay tã",
    kind: "instant",
    group: "quick",
    category: "diaper",
    instant: "diaper",
  },
  {
    key: "medicine",
    label: "Thuốc",
    kind: "instant",
    group: "quick",
    category: "medicine",
    instant: "medicine",
  },
  // 2026-12-21: Tắm is logged every day, so it takes Nhiệt độ's place here
  // and on the home page's quick row; Nhiệt độ moves to Khác.
  {
    key: "bath",
    label: "Tắm",
    kind: "instant",
    group: "quick",
    category: "bath",
    instant: "bath",
  },
  // Spec 2026-11-26 §3.3: first of Khác, so the home page's quick row is untouched.
  {
    key: "symptom",
    label: "Triệu chứng",
    kind: "instant",
    group: "other",
    category: "symptom",
    instant: "symptom",
  },
  {
    key: "temperature",
    label: "Nhiệt độ",
    kind: "instant",
    group: "other",
    category: "temperature",
    instant: "temperature",
  },
  {
    key: "solids",
    label: "Ăn dặm",
    kind: "instant",
    group: "other",
    category: "solids",
    instant: "solids",
  },
  {
    key: "water",
    label: "Uống nước",
    kind: "instant",
    group: "other",
    category: "water",
    instant: "water",
  },
  {
    key: "note",
    label: "Ghi chú",
    kind: "instant",
    group: "other",
    category: "note",
    instant: "note",
  },
];

// Spec 2026-12-30 R61.
const REACTION: QuickAction = {
  key: "reaction",
  label: "Phản ứng",
  kind: "reaction",
  group: "other",
  category: "reaction",
};

// Spec 2026-12-30 R31: where the phase of Ăn dặm is open a meal is logged every
// day, so in the "+" sheet Ăn dặm sits in "Ghi nhanh", right after Thay tã.
// R61: there Phản ứng is a tile too, right after Triệu chứng.
// QUICK_ACTIONS itself never changes: the home page's timer row reads it.
function openActions(): QuickAction[] {
  const solids = QUICK_ACTIONS.find((action) => action.key === "solids");
  if (!solids) return QUICK_ACTIONS;
  const moved: QuickAction = { ...solids, group: "quick" };
  return QUICK_ACTIONS.filter((action) => action !== solids).flatMap(
    (action) => {
      if (action.key === "diaper") return [action, moved];
      if (action.key === "symptom") return [action, REACTION];
      return [action];
    },
  );
}
const OPEN_QUICK_ACTIONS = openActions();

// R31, R61: the actions of the "+" sheet. open: Ăn dặm sits in "Ghi nhanh",
// right after Thay tã, and Phản ứng in "Khác". Not open: QUICK_ACTIONS itself.
export function quickActionsFor(open: boolean): QuickAction[] {
  return open ? OPEN_QUICK_ACTIONS : QUICK_ACTIONS;
}

export function isActionRunning(
  action: QuickAction,
  running: RunningLog[],
): boolean {
  if (action.kind !== "timer") return false;
  const button = action.button;
  return running.some(
    (log) =>
      log.type === button.type &&
      (button.type !== "breast" || log.details.side === button.side),
  );
}

// Spec 2026-11-17 §5.3: the label on the breast action of the suggested side.
export const NEXT_SIDE_LABEL = "Nên bú";

export function isSuggestedSide(
  action: QuickAction,
  side: BreastSide | null,
): boolean {
  return (
    side !== null &&
    action.kind === "timer" &&
    action.button.type === "breast" &&
    action.button.side === side
  );
}

export function actionLabel(
  action: QuickAction,
  running: RunningLog[],
): string {
  return isActionRunning(action, running)
    ? `Dừng ${action.label.toLowerCase()}`
    : action.label;
}

// Spec 2026-12-24 (lần 2) R71: what a timer button shows under its tile.
// While its timer runs that is the one word "Dừng": "Dừng nằm sấp" does not
// fit under a 58 px tile. `actionLabel` is what is read out.
export const STOP_LABEL = "Dừng";

export function tileLabel(action: QuickAction, running: RunningLog[]): string {
  return isActionRunning(action, running) ? STOP_LABEL : action.label;
}

// Only whoever may edit the log is asked for ml (RLS: the owner or the log's creator).
export function shouldAskPumpAmounts(
  log: { type: string; created_by: string },
  member: { role: string },
  userId: string,
): boolean {
  return (
    log.type === "pump" &&
    (member.role === "owner" || log.created_by === userId)
  );
}
