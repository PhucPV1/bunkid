"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { LateEntrySheet } from "@/components/home/LateEntrySheet";
import { PumpSheet } from "@/components/home/PumpSheet";
import { QuickEntrySheet } from "@/components/home/QuickEntrySheet";
import { StopAtSheet } from "@/components/home/StopAtSheet";
import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
import { useToast } from "@/components/ui/Toast";
import { MealSheet } from "@/components/weaning/MealSheet";
import { ReactionSheet } from "@/components/weaning/ReactionSheet";
import { toVietnameseError } from "@/lib/data/errors";
import { cacheHasLog } from "@/lib/data/logCache";
import {
  cancelHeldDelete,
  releaseHold,
  type HeldDelete,
} from "@/lib/data/outbox";
import {
  logsKey,
  toRunning,
  useDeleteLog,
  useRecentLogs,
  useSaveLog,
  useStopTimer,
  useTimerPress,
} from "@/lib/data/logs";
import { useWeaningPhase } from "@/lib/hooks/useWeaningPhase";
import { canModifyLog } from "@/lib/rules/history";
import type { LogType } from "@/lib/rules/logDetails";
import {
  ACTION_SHEET_CLOSED,
  actionSheetReducer,
  shouldAskPumpAmounts,
  type QuickActionGroup,
} from "@/lib/rules/quickActions";
import type { InstantType, QuickValues } from "@/lib/rules/quickEntry";
import {
  foodsOfMeal,
  recentFoods,
  type ReactionChoice,
} from "@/lib/rules/reaction";
import { ageDays } from "@/lib/rules/time";
import {
  nextBreastSide,
  type BreastSide,
  type RunningLog,
  type TimerButton,
} from "@/lib/rules/timer";
import {
  canResume,
  DELETE_SENT,
  instantToast,
  stopToast,
  stoppedOnly,
  UNDO_LABEL,
  undoFailedMessage,
  undoStep,
  type UndoToast,
} from "@/lib/rules/undo";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { tapFeedback } from "@/lib/ui/haptics";

// Spec 2026-11-27 §4.1: Triệu chứng opens the day sheet; every other type
// the quick-entry sheet with its time chips. Spec 2026-12-30 R4, R6: on a
// device where the phase of Ăn dặm is open, Ăn dặm opens the sheet that picks
// foods, with the food the page Lộ trình suggested already chosen when it was
// opened from there (R78); elsewhere it keeps the sheet with the typed food.
export function InstantSheet({
  sheet,
  baby,
  member,
  userId,
  rows,
  onSaved,
  onClose,
}: {
  sheet: { type: InstantType; initial?: QuickValues };
  baby: Baby;
  member: FamilyMember;
  userId: string;
  rows: LogRow[];
  onSaved: Parameters<typeof QuickEntrySheet>[0]["onSaved"];
  onClose: () => void;
}) {
  const phase = useWeaningPhase(baby.dob, member.role);
  if (sheet.type === "symptom")
    return (
      <SymptomDaySheet
        baby={baby}
        userId={userId}
        canModify={(createdBy) => canModifyLog(member, createdBy)}
        onClose={onClose}
      />
    );
  if (sheet.type === "solids" && phase === "open") {
    const chosen = sheet.initial?.chosen;
    return (
      <MealSheet
        babyId={baby.id}
        userId={userId}
        onSaved={onSaved}
        onClose={onClose}
        // Without a food the prop is not handed over at all.
        {...(typeof chosen === "string" ? { chosen } : {})}
      />
    );
  }
  return (
    <QuickEntrySheet
      type={sheet.type}
      initial={sheet.initial}
      recentLogs={rows}
      ageDays={ageDays(baby.dob, new Date())}
      babyId={baby.id}
      userId={userId}
      onSaved={onSaved}
      onClose={onClose}
    />
  );
}

// Spec 2026-12-30 R57: where the sheet "Phản ứng sau ăn" is asked for: about a
// meal, by the id of its log, or about one food.
export type ReactionFrom = { meal: string } | { food: ReactionChoice };

export type QuickActionsValue = {
  running: RunningLog[];
  // The running timers as full rows, for the tab bar's timer tile
  // (spec 2026-11-19 §4).
  runningRows: LogRow[];
  // Spec 2026-11-17 §5.3: the breast side to label "Nên bú", or null.
  suggestSide: BreastSide | null;
  busy: boolean;
  error: Error | null;
  pressTimer: (button: TimerButton) => void;
  stopTimer: (log: LogRow) => void;
  openInstant: (type: InstantType, initial?: QuickValues) => void;
  // Spec 2026-12-30 R57: opens "Phản ứng sau ăn". About a meal: its foods, the
  // new ones chosen; about a food: that food, chosen; left out: the foods of
  // the last 48 hours, none chosen. From onClick call `() => openReaction()`,
  // or the event is taken for where it comes from.
  openReaction: (from?: ReactionFrom) => void;
  // The "+" action sheet (spec §6.3), open from any page inside the provider.
  actionSheetOpen: boolean;
  // Spec 2026-11-19 §5.4: the groups it shows; all three when left out. From
  // onClick call `() => openActionSheet()`, or the event is taken for groups.
  actionSheetGroups?: QuickActionGroup[];
  openActionSheet: (groups?: QuickActionGroup[]) => void;
  toggleActionSheet: () => void;
  closeActionSheet: () => void;
  // Spec 2026-12-13 R35: opens the "Ghi sau" sheet, on Bú mẹ.
  openLate: () => void;
  // Spec 2026-12-16 R10: opens "Quên dừng?" for a running timer, which keeps
  // running until Lưu.
  openStopAt: (log: LogRow) => void;
  // Spec 2026-12-24 (lần 2) R72: shows a toast with its "Hoàn tác", for the
  // sheets a page opens itself ("Thêm bản ghi", "Bản ghi").
  showUndo: (toast: UndoToast) => void;
  // R74–R77: the toast of a deleted log. With `held` it carries "Hoàn tác"
  // and closes when the hold ends; without (a timer that was running) it
  // only says what was deleted.
  showDeleted: (message: string, held: HeldDelete | null) => void;
  // Spec 2026-12-30 R1, R5: whether the phase of Ăn dặm on this device is
  // "open". Worked out here once, for the screens whose rows and grids must
  // stay free of hooks.
  weaningOpen: boolean;
};

const QuickActionsContext = createContext<QuickActionsValue | null>(null);

export function QuickActionsProvider({
  baby,
  member,
  userId,
  children,
}: {
  baby: Baby;
  member: FamilyMember;
  userId: string;
  children: ReactNode;
}) {
  const logs = useRecentLogs(baby.id);
  const press = useTimerPress(baby.id, userId);
  const stop = useStopTimer(baby.id, userId);
  const remove = useDeleteLog(baby.id, userId);
  const resume = useSaveLog(baby.id, userId);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [sheet, setSheet] = useState<{
    type: InstantType;
    initial?: QuickValues;
  } | null>(null);
  const [actionSheet, dispatchActionSheet] = useReducer(
    actionSheetReducer,
    ACTION_SHEET_CLOSED,
  );
  // Id of a pumping log that was just stopped: ask for ml (spec gốc §6.13).
  const [pumpStopped, setPumpStopped] = useState<string | null>(null);
  // Spec §7.4: the Undo toast for that stop waits until the ml sheet closes.
  const [heldToast, setHeldToast] = useState<UndoToast | null>(null);
  const [late, setLate] = useState(false);
  const [stopAt, setStopAt] = useState<LogRow | null>(null);
  // Spec 2026-12-30 R57: what the open sheet "Phản ứng sau ăn" offers.
  const [reaction, setReaction] = useState<{
    foods: ReactionChoice[];
    chosen: string[];
  } | null>(null);
  // Only the phase: the two queries of Ăn dặm belong to the sheets that open
  // (spec 2026-12-30 R18).
  const weaningOpen = useWeaningPhase(baby.dob, member.role) === "open";

  const rows = logs.data ?? [];
  const running = toRunning(rows);
  // Timers running when Undo is pressed, which can be later than when the toast appeared.
  const runningNow = useRef(running);
  useEffect(() => {
    runningNow.current = running;
  });

  function showUndo(item: UndoToast) {
    toast(item.message, {
      label: UNDO_LABEL,
      onAction: () => {
        const onError = (error: unknown) =>
          toast(undoFailedMessage(toVietnameseError(error)));
        const step = undoStep(item.undo, {
          running: runningNow.current,
          // Spec 2026-12-24 (lần 2) R85: any list under the logs key.
          cached: (id) =>
            queryClient
              .getQueriesData({ queryKey: logsKey(baby.id) })
              .some(([, data]) => cacheHasLog(data, id)),
        });
        if (step.kind === "refuse") toast(undoFailedMessage(step.reason));
        else if (step.kind === "delete") remove.mutate(step.id, { onError });
        else
          resume.mutate(
            { id: step.id, type: step.type as LogType, patch: step.patch },
            { onError },
          );
      },
    });
  }

  function showDeleted(message: string, held: HeldDelete | null) {
    if (!held) {
      toast(message);
      return;
    }
    toast(
      message,
      {
        label: UNDO_LABEL,
        onAction: () => {
          cancelHeldDelete(queryClient, held).then(
            (taken) => {
              // R76: its time had come; it may have been sent already.
              if (!taken) toast(undoFailedMessage(DELETE_SENT));
            },
            (error: unknown) =>
              toast(undoFailedMessage(toVietnameseError(error))),
          );
        },
      },
      {
        // R75: the toast closes when the hold ends. Another toast in its
        // place takes "Hoàn tác" away, so the delete goes out then.
        until: held.holdUntil,
        onReplaced: () => {
          releaseHold(held.entryId).catch(() => {});
        },
      },
    );
  }

  function afterStop(log: LogRow, endedAt: Date) {
    const item = stopToast(log, endedAt);
    if (shouldAskPumpAmounts(log, member, userId)) {
      setPumpStopped(log.id);
      setHeldToast(item);
    } else if (canResume(log, member, userId)) showUndo(item);
    else toast(item.message);
  }

  // R57, R117: worked out once, when the sheet opens, from the 72 hours of logs
  // at hand: a log that comes in meanwhile must not move the chips. A meal
  // that was just deleted has no food to offer any more.
  function reactionStart(from?: ReactionFrom) {
    if (from === undefined)
      return { foods: recentFoods(rows, new Date()), chosen: [] };
    if ("food" in from) return { foods: [from.food], chosen: [from.food.key] };
    const meal = rows.find((row) => row.id === from.meal);
    const { foods, fresh } = foodsOfMeal(meal?.details);
    return { foods, chosen: fresh };
  }

  const value: QuickActionsValue = {
    running,
    runningRows: rows.filter((row) => row.ended_at === null),
    suggestSide: nextBreastSide(rows, new Date())?.suggest ?? null,
    busy: press.isPending || stop.isPending,
    error: press.error ?? stop.error,
    pressTimer: (button) => {
      tapFeedback();
      // Undo only when this press just stops a timer (spec §7.4).
      const stoppedId = stoppedOnly(running, button);
      const stopped = rows.find((row) => row.id === stoppedId);
      press.mutate(
        { running, button },
        {
          onSuccess: () => {
            if (stopped) afterStop(stopped, new Date());
          },
        },
      );
    },
    stopTimer: (log) =>
      stop.mutate(
        { id: log.id },
        { onSuccess: () => afterStop(log, new Date()) },
      ),
    openInstant: (type, initial) => setSheet({ type, initial }),
    openReaction: (from) => setReaction(reactionStart(from)),
    actionSheetOpen: actionSheet.open,
    actionSheetGroups: actionSheet.groups,
    openActionSheet: (groups) => dispatchActionSheet({ type: "open", groups }),
    toggleActionSheet: () => dispatchActionSheet({ type: "toggle" }),
    closeActionSheet: () => dispatchActionSheet({ type: "close" }),
    openLate: () => setLate(true),
    openStopAt: setStopAt,
    showUndo,
    showDeleted,
    weaningOpen,
  };

  return (
    <QuickActionsContext.Provider value={value}>
      {children}
      {sheet && (
        <InstantSheet
          sheet={sheet}
          baby={baby}
          member={member}
          userId={userId}
          rows={rows}
          onSaved={(saved) => showUndo(instantToast(saved))}
          onClose={() => setSheet(null)}
        />
      )}
      {reaction && (
        <ReactionSheet
          babyId={baby.id}
          userId={userId}
          foods={reaction.foods}
          chosen={reaction.chosen}
          onSaved={(saved) => showUndo(instantToast(saved))}
          onClose={() => setReaction(null)}
        />
      )}
      {late && (
        <LateEntrySheet
          baby={baby}
          userId={userId}
          rows={rows}
          running={running}
          onSaved={showUndo}
          onClose={() => setLate(false)}
        />
      )}
      {stopAt && (
        <StopAtSheet
          log={stopAt}
          baby={baby}
          userId={userId}
          rows={rows}
          onStopped={afterStop}
          onClose={() => setStopAt(null)}
        />
      )}
      {pumpStopped && (
        <PumpSheet
          logId={pumpStopped}
          babyId={baby.id}
          userId={userId}
          onClose={() => {
            setPumpStopped(null);
            if (heldToast) {
              showUndo(heldToast);
              setHeldToast(null);
            }
          }}
        />
      )}
    </QuickActionsContext.Provider>
  );
}

export function useQuickActions(): QuickActionsValue {
  const value = useContext(QuickActionsContext);
  if (!value)
    throw new Error("useQuickActions must be used inside QuickActionsProvider");
  return value;
}
