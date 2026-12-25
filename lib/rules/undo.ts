import { describeLog, type LogLike } from "./describeLog";
import type { LogPatch } from "./logForm";
import { formatVnTime } from "./time";
import { planTimerPress, type RunningLog, type TimerButton } from "./timer";

export const UNDO_LABEL = "Hoàn tác";

export type StoppedLog = {
  id: string;
  type: string;
  started_at: string;
  details: unknown;
  note: string | null;
};

// Spec 2026-12-24 (lần 2) R72: what a log held before "Bản ghi" changed it.
export type EditedLog = StoppedLog & { ended_at: string | null };

export type Undo =
  | { kind: "delete"; id: string }
  | { kind: "resume"; log: StoppedLog }
  | { kind: "restore"; log: EditedLog };

export type UndoToast = { message: string; undo: Undo };

// A toast is one or two lines. A long note, or a long reaction on a solids log,
// is cut here; Nhật ký and the home list keep the full text.
export const TOAST_TEXT_MAX = 60;

export function toastText(text: string): string {
  const chars = Array.from(text);
  return chars.length > TOAST_TEXT_MAX
    ? `${chars.slice(0, TOAST_TEXT_MAX).join("")}…`
    : text;
}

export function savedMessage(log: LogLike, at: Date): string {
  return `Đã ghi ${toastText(describeLog(log, at))} lúc ${formatVnTime(at)}`;
}

export function undoFailedMessage(reason: string): string {
  return `Không hoàn tác được: ${reason}`;
}

// Spec §7.4: Undo follows a press that only stops a timer, never one that
// starts a timer or switches breast sides.
export function stoppedOnly(
  running: RunningLog[],
  button: TimerButton,
): string | null {
  const plan = planTimerPress(running, button);
  return plan.length === 1 && plan[0].kind === "stop" ? plan[0].id : null;
}

export function instantToast(saved: {
  id: string;
  type: string;
  details: Record<string, unknown>;
  at: Date;
}): UndoToast {
  const iso = saved.at.toISOString();
  return {
    message: savedMessage(
      {
        type: saved.type,
        started_at: iso,
        ended_at: iso,
        details: saved.details,
      },
      saved.at,
    ),
    undo: { kind: "delete", id: saved.id },
  };
}

// Spec 2026-12-13 R39: a finished breast feed or sleep logged after the fact.
// The time in the message is when it ended; Undo deletes the new row.
export function timedToast(saved: {
  id: string;
  type: string;
  details: Record<string, unknown>;
  start: Date;
  end: Date;
}): UndoToast {
  return {
    message: savedMessage(
      {
        type: saved.type,
        started_at: saved.start.toISOString(),
        ended_at: saved.end.toISOString(),
        details: saved.details,
      },
      saved.end,
    ),
    undo: { kind: "delete", id: saved.id },
  };
}

// Spec 2026-12-24 (lần 2) R72: a log written in "Thêm bản ghi". The time in
// the message is when it ended, which for a log without a length is its own
// time: the words of timedToast and of instantToast.
export function loggedToast(saved: {
  id: string;
  type: string;
  patch: LogPatch;
}): UndoToast {
  const { patch } = saved;
  return {
    message: savedMessage(
      { type: saved.type, ...patch },
      new Date(patch.ended_at ?? patch.started_at),
    ),
    undo: { kind: "delete", id: saved.id },
  };
}

// R72: a log changed in "Bản ghi", described as it was saved (a timer left
// running, as of `now`). Undo writes back what it held before.
export function editedToast(
  before: EditedLog,
  patch: LogPatch,
  now: Date,
): UndoToast {
  const { id, type, started_at, ended_at, details, note } = before;
  return {
    message: `Đã sửa ${toastText(describeLog({ type, ...patch }, now))}`,
    undo: {
      kind: "restore",
      log: { id, type, started_at, ended_at, details, note },
    },
  };
}

// Spec 2026-12-24 (lần 2) R74, R77: the toast of a deleted log. A timer that
// was still running is described as of `now`.
export function deletedMessage(log: LogLike, now: Date): string {
  return `Đã xóa ${toastText(describeLog(log, now))}`;
}

// R74, R77: the delete of a running timer goes out at once and cannot be
// taken back; that of any other log waits.
export function deleteHeld(log: { ended_at: string | null }): boolean {
  return log.ended_at !== null;
}

// R76: "Hoàn tác" came after the delete had gone out.
export const DELETE_SENT = "bản ghi đã xóa";

export function stopToast(log: StoppedLog, at: Date): UndoToast {
  return {
    message: savedMessage({ ...log, ended_at: at.toISOString() }, at),
    undo: { kind: "resume", log },
  };
}

// RLS logs_update: only the owner or the log's creator may set ended_at back to null.
export function canResume(
  log: { created_by: string },
  member: { role: string },
  userId: string,
): boolean {
  return member.role === "owner" || log.created_by === userId;
}

export const RESUME_BLOCKED = "đang có đồng hồ cùng loại chạy";

// logs_one_running_timer: one running timer per type, so a resume would be refused.
export function resumeBlocked(
  running: RunningLog[],
  log: { type: string },
): boolean {
  return running.some((other) => other.type === log.type);
}

export function resumePatch(log: StoppedLog): LogPatch {
  return {
    started_at: log.started_at,
    ended_at: null,
    details: (log.details ?? {}) as Record<string, unknown>,
    note: log.note,
  };
}

export function restorePatch(log: EditedLog): LogPatch {
  return {
    started_at: log.started_at,
    ended_at: log.ended_at,
    details: (log.details ?? {}) as Record<string, unknown>,
    note: log.note,
  };
}

// Spec 2026-12-24 (lần 2) R78: the rule of resumeBlocked for a log that was
// running before the edit. The log itself, if it still runs, is not counted.
export function restoreBlocked(running: RunningLog[], log: EditedLog): boolean {
  return (
    log.ended_at === null &&
    running.some((other) => other.type === log.type && other.id !== log.id)
  );
}

// R85: the log is in no list of the cache any more.
export const RESTORE_GONE = "bản ghi không còn nữa";

export type UndoStep =
  | { kind: "delete"; id: string }
  | { kind: "save"; id: string; type: string; patch: LogPatch }
  | { kind: "refuse"; reason: string };

// What a press on "Hoàn tác" does. Decided at the press: the timers and the
// cache can have changed since the toast appeared.
export function undoStep(
  undo: Undo,
  now: { running: RunningLog[]; cached: (id: string) => boolean },
): UndoStep {
  switch (undo.kind) {
    case "delete":
      return { kind: "delete", id: undo.id };
    case "resume":
      return resumeBlocked(now.running, undo.log)
        ? { kind: "refuse", reason: RESUME_BLOCKED }
        : {
            kind: "save",
            id: undo.log.id,
            type: undo.log.type,
            patch: resumePatch(undo.log),
          };
    case "restore":
      if (!now.cached(undo.log.id))
        return { kind: "refuse", reason: RESTORE_GONE };
      if (restoreBlocked(now.running, undo.log))
        return { kind: "refuse", reason: RESUME_BLOCKED };
      return {
        kind: "save",
        id: undo.log.id,
        type: undo.log.type,
        patch: restorePatch(undo.log),
      };
  }
}
