import { describe, expect, it } from "vitest";
import type { RunningLog } from "./timer";
import {
  canResume,
  DELETE_SENT,
  deletedMessage,
  deleteHeld,
  editedToast,
  instantToast,
  loggedToast,
  RESTORE_GONE,
  restoreBlocked,
  restorePatch,
  RESUME_BLOCKED,
  resumeBlocked,
  resumePatch,
  savedMessage,
  stopToast,
  stoppedOnly,
  timedToast,
  toastText,
  UNDO_LABEL,
  undoFailedMessage,
  undoStep,
  type EditedLog,
} from "./undo";

const AT = new Date("2026-11-14T05:00:00Z"); // 12:00 giờ VN
const left: RunningLog = {
  id: "l1",
  type: "breast",
  details: { side: "left" },
};
const sleep: RunningLog = { id: "s1", type: "sleep", details: {} };
const breastLog = {
  id: "l1",
  type: "breast",
  started_at: "2026-11-14T04:48:00.000Z",
  details: { side: "left" },
  note: "bé bú ngoan",
};

describe("stoppedOnly", () => {
  it("is the timer a press only stops", () => {
    expect(stoppedOnly([left], { type: "breast", side: "left" })).toBe("l1");
    expect(stoppedOnly([sleep, left], { type: "sleep" })).toBe("s1");
  });

  it("is null when the press starts a timer or switches sides", () => {
    expect(stoppedOnly([], { type: "sleep" })).toBeNull();
    expect(stoppedOnly([left], { type: "breast", side: "right" })).toBeNull();
    expect(stoppedOnly([left], { type: "pump" })).toBeNull();
  });
});

describe("undo toasts", () => {
  it("an instant log: describes it at its own time, undo deletes it", () => {
    expect(
      instantToast({
        id: "n1",
        type: "bottle",
        details: { ml: 90, milk: "formula" },
        at: AT,
      }),
    ).toEqual({
      message: "Đã ghi Bình 90 ml sữa công thức lúc 12:00",
      undo: { kind: "delete", id: "n1" },
    });
  });

  // Spec 2026-12-30 R38: the meal sheet shows the toast of every quick entry.
  it("B1 G3: a meal with foods is described by its foods, and undo deletes it", () => {
    expect(
      instantToast({
        id: "m1",
        type: "solids",
        details: {
          items: [{ id: "chao" }, { id: "thit_lon", fresh: true }],
          amount: "some",
        },
        at: new Date("2026-12-30T02:00:00.000Z"),
      }),
    ).toEqual({
      message: "Đã ghi Ăn dặm · cháo, thịt lợn · vừa lúc 09:00",
      undo: { kind: "delete", id: "m1" },
    });
  });

  it("a log made after the fact: its length and end time, undo deletes it", () => {
    expect(
      timedToast({
        id: "n9",
        type: "breast",
        details: { side: "right" },
        start: new Date("2026-12-13T07:10:00.000Z"),
        end: new Date("2026-12-13T07:25:00.000Z"),
      }),
    ).toEqual({
      message: "Đã ghi Bú phải · 15 phút lúc 14:25",
      undo: { kind: "delete", id: "n9" },
    });
    expect(
      timedToast({
        id: "n10",
        type: "sleep",
        details: {},
        start: new Date("2026-12-13T05:02:00.000Z"),
        end: new Date("2026-12-13T06:32:00.000Z"),
      }).message,
    ).toBe("Đã ghi Ngủ · 1 giờ 30 phút lúc 13:32");
  });

  it("toastText keeps up to 60 characters and marks a cut with …", () => {
    expect(toastText("Tắm")).toBe("Tắm");
    expect(toastText("ă".repeat(60))).toBe("ă".repeat(60));
    expect(toastText("ă".repeat(61))).toBe(`${"ă".repeat(60)}…`);
  });

  it("a long note or a long reaction is cut in the toast only", () => {
    const note = instantToast({
      id: "n2",
      type: "note",
      details: { text: "a".repeat(500) },
      at: AT,
    });
    expect(note.message).toBe(`Đã ghi Ghi chú · ${"a".repeat(50)}… lúc 12:00`);
    expect(note.undo).toEqual({ kind: "delete", id: "n2" });
    const solids = instantToast({
      id: "n3",
      type: "solids",
      details: {
        food: "Cháo bí đỏ",
        amount: "some",
        isNew: true,
        reaction: "r".repeat(200),
      },
      at: AT,
    });
    expect(solids.message).toBe(
      `Đã ghi Ăn dặm · Cháo bí đỏ · vừa · món mới · ${"r".repeat(22)}… lúc 12:00`,
    );
    expect(
      instantToast({ id: "n4", type: "bath", details: {}, at: AT }).message,
    ).toBe("Đã ghi Tắm lúc 12:00");
  });

  it("a stopped timer: describes the duration at the stop time, undo resumes it", () => {
    expect(stopToast(breastLog, AT)).toEqual({
      message: "Đã ghi Bú trái · 12 phút lúc 12:00",
      undo: { kind: "resume", log: breastLog },
    });
  });

  it("spec 2026-12-16 R19: a timer stopped at an earlier time says that length and time", () => {
    expect(stopToast(breastLog, new Date("2026-11-14T04:53:00.000Z"))).toEqual({
      message: "Đã ghi Bú trái · 5 phút lúc 11:53",
      undo: { kind: "resume", log: breastLog },
    });
  });

  it("resuming clears ended_at and keeps everything else", () => {
    expect(resumePatch(breastLog)).toEqual({
      started_at: "2026-11-14T04:48:00.000Z",
      ended_at: null,
      details: { side: "left" },
      note: "bé bú ngoan",
    });
  });

  it("only the owner or the log's creator can resume a stopped timer", () => {
    expect(canResume({ created_by: "u2" }, { role: "owner" }, "u1")).toBe(true);
    expect(canResume({ created_by: "u1" }, { role: "member" }, "u1")).toBe(
      true,
    );
    expect(canResume({ created_by: "u2" }, { role: "member" }, "u1")).toBe(
      false,
    );
  });

  it("cannot resume while a timer of the same type runs", () => {
    expect(resumeBlocked([left], breastLog)).toBe(true);
    expect(resumeBlocked([sleep], breastLog)).toBe(false);
    expect(resumeBlocked([], breastLog)).toBe(false);
    // Spec 2026-12-24 (lần 2) R45.
    expect(RESUME_BLOCKED).toBe("đang có đồng hồ cùng loại chạy");
  });

  it("texts", () => {
    expect(UNDO_LABEL).toBe("Hoàn tác");
    expect(
      savedMessage(
        {
          type: "diaper",
          started_at: AT.toISOString(),
          ended_at: AT.toISOString(),
          details: { wet: true, dirty: false },
        },
        AT,
      ),
    ).toBe("Đã ghi Tã ướt lúc 12:00");
    expect(undoFailedMessage("Mất kết nối")).toBe(
      "Không hoàn tác được: Mất kết nối",
    );
  });
});

// Spec 2026-12-24 (lần 2) R72, R78, R85 (T19): the toasts of the sheets
// "Thêm bản ghi" and "Bản ghi".
describe("the toast of a log written or changed in its sheet", () => {
  const NOW = new Date("2026-11-14T06:30:00Z"); // 13:30 giờ VN
  const fedPatch = {
    started_at: "2026-11-14T04:45:00.000Z",
    ended_at: "2026-11-14T05:00:00.000Z",
    details: { side: "left" },
    note: null,
  };
  const before: EditedLog = {
    id: "l1",
    type: "breast",
    started_at: "2026-11-14T04:48:00.000Z",
    ended_at: "2026-11-14T04:58:00.000Z",
    details: { side: "left" },
    note: "bé bú ngoan",
  };

  it("R72: a new log with a length says when it ended; undo deletes it", () => {
    expect(loggedToast({ id: "n1", type: "breast", patch: fedPatch })).toEqual({
      message: "Đã ghi Bú trái · 15 phút lúc 12:00",
      undo: { kind: "delete", id: "n1" },
    });
    // The same words as the toast of "Ghi sau".
    expect(loggedToast({ id: "n1", type: "breast", patch: fedPatch })).toEqual(
      timedToast({
        id: "n1",
        type: "breast",
        details: { side: "left" },
        start: new Date(fedPatch.started_at),
        end: new Date(fedPatch.ended_at),
      }),
    );
  });

  it("R72: a new log without a length says its own time; undo deletes it", () => {
    const at = "2026-11-14T03:10:00.000Z";
    const patch = {
      started_at: at,
      ended_at: at,
      details: { ml: 90, milk: "formula" },
      note: "bé bú hết",
    };
    expect(loggedToast({ id: "n2", type: "bottle", patch })).toEqual({
      message: "Đã ghi Bình 90 ml sữa công thức lúc 10:10",
      undo: { kind: "delete", id: "n2" },
    });
    // The same words as the toast of quick entry.
    expect(loggedToast({ id: "n2", type: "bottle", patch })).toEqual(
      instantToast({
        id: "n2",
        type: "bottle",
        details: patch.details,
        at: new Date(at),
      }),
    );
  });

  it("R72: a changed log is described as saved; undo holds what it was before", () => {
    expect(editedToast(before, fedPatch, NOW)).toEqual({
      message: "Đã sửa Bú trái · 15 phút",
      undo: { kind: "restore", log: before },
    });
    // Only the columns a patch can write back are kept.
    const row = { ...before, baby_id: "b1", created_by: "u2", updated_at: "x" };
    expect(editedToast(row, fedPatch, NOW).undo).toEqual({
      kind: "restore",
      log: before,
    });
  });

  it("R72: a timer left running is described at the press", () => {
    const patch = { ...fedPatch, ended_at: null };
    expect(editedToast(before, patch, NOW).message).toBe(
      "Đã sửa Bú trái · 1 giờ 45 phút (đang chạy)",
    );
  });

  it("R72: a long note is cut in the toast, like every toast", () => {
    const patch = {
      started_at: fedPatch.started_at,
      ended_at: fedPatch.started_at,
      details: { text: "a".repeat(80) },
      note: null,
    };
    const { message } = editedToast({ ...before, type: "note" }, patch, NOW);
    expect(message).toBe(`Đã sửa Ghi chú · ${"a".repeat(50)}…`);
  });

  it("R72: restoring writes back the four columns of the log, also a running one", () => {
    expect(restorePatch(before)).toEqual({
      started_at: "2026-11-14T04:48:00.000Z",
      ended_at: "2026-11-14T04:58:00.000Z",
      details: { side: "left" },
      note: "bé bú ngoan",
    });
    expect(restorePatch({ ...before, ended_at: null, details: null })).toEqual({
      started_at: "2026-11-14T04:48:00.000Z",
      ended_at: null,
      details: {},
      note: "bé bú ngoan",
    });
  });

  it("R78: a log that was running cannot come back beside another timer of its type", () => {
    const wasRunning = { ...before, ended_at: null };
    const other: RunningLog = { ...left, id: "l2" };
    expect(restoreBlocked([other], wasRunning)).toBe(true);
    expect(restoreBlocked([sleep, other], wasRunning)).toBe(true);
    // Itself, still running after the edit, is not in its own way.
    expect(restoreBlocked([left], wasRunning)).toBe(false);
    expect(restoreBlocked([left, other], wasRunning)).toBe(true);
    expect(restoreBlocked([sleep], wasRunning)).toBe(false);
    expect(restoreBlocked([], wasRunning)).toBe(false);
    // A log that had ended goes back to ended: nothing can block that.
    expect(restoreBlocked([other], before)).toBe(false);
  });
});

// What a press on "Hoàn tác" does, decided at the press.
describe("undoStep", () => {
  const before: EditedLog = {
    id: "l1",
    type: "breast",
    started_at: "2026-11-14T04:48:00.000Z",
    ended_at: null,
    details: { side: "left" },
    note: null,
  };
  const other: RunningLog = { ...left, id: "l2" };
  const here = (running: RunningLog[], cached = true) => ({
    running,
    cached: () => cached,
  });

  it("deletes a log that was just written", () => {
    expect(undoStep({ kind: "delete", id: "n1" }, here([left]))).toEqual({
      kind: "delete",
      id: "n1",
    });
  });

  it("resumes a stopped timer, unless one of its type runs", () => {
    expect(undoStep({ kind: "resume", log: breastLog }, here([sleep]))).toEqual(
      {
        kind: "save",
        id: "l1",
        type: "breast",
        patch: resumePatch(breastLog),
      },
    );
    expect(undoStep({ kind: "resume", log: breastLog }, here([other]))).toEqual(
      { kind: "refuse", reason: "đang có đồng hồ cùng loại chạy" },
    );
  });

  it("R72: writes back what a changed log held before", () => {
    const ended = { ...before, ended_at: "2026-11-14T04:58:00.000Z" };
    expect(undoStep({ kind: "restore", log: ended }, here([other]))).toEqual({
      kind: "save",
      id: "l1",
      type: "breast",
      patch: restorePatch(ended),
    });
  });

  it("R78: refuses while another timer of the type runs, but not because of the log itself", () => {
    const undo = { kind: "restore" as const, log: before };
    expect(undoStep(undo, here([other]))).toEqual({
      kind: "refuse",
      reason: "đang có đồng hồ cùng loại chạy",
    });
    expect(undoStep(undo, here([left]))).toEqual({
      kind: "save",
      id: "l1",
      type: "breast",
      patch: restorePatch(before),
    });
  });

  it("R85: refuses when the log is in no list any more, and asks only about that log", () => {
    const undo = { kind: "restore" as const, log: before };
    expect(RESTORE_GONE).toBe("bản ghi không còn nữa");
    expect(undoStep(undo, here([], false))).toEqual({
      kind: "refuse",
      reason: "bản ghi không còn nữa",
    });
    // Gone comes first: there is nothing to block.
    expect(undoStep(undo, here([other], false))).toEqual({
      kind: "refuse",
      reason: "bản ghi không còn nữa",
    });
    const asked: string[] = [];
    undoStep(undo, {
      running: [],
      cached: (id) => {
        asked.push(id);
        return true;
      },
    });
    expect(asked).toEqual(["l1"]);
    expect(undoFailedMessage(RESTORE_GONE)).toBe(
      "Không hoàn tác được: bản ghi không còn nữa",
    );
  });
});

// Spec 2026-12-24 (lần 2) R74, R76, R77 (T19).
describe("the toast of a deleted log", () => {
  const NOW = new Date("2026-11-14T06:30:00Z");
  const fed = {
    type: "breast",
    started_at: "2026-11-14T04:45:00.000Z",
    ended_at: "2026-11-14T05:00:00.000Z" as string | null,
    details: { side: "left" },
  };
  const at = "2026-11-14T03:10:00.000Z";
  const diaper = {
    type: "diaper",
    started_at: at,
    ended_at: at,
    details: { wet: true, dirty: false },
  };

  it("R74: says what was deleted, in the words of every other toast", () => {
    expect(deletedMessage(fed, NOW)).toBe("Đã xóa Bú trái · 15 phút");
    expect(deletedMessage(diaper, NOW)).toBe("Đã xóa Tã ướt");
    expect(
      deletedMessage(
        { ...diaper, type: "note", details: { text: "a".repeat(80) } },
        NOW,
      ),
    ).toBe(`Đã xóa Ghi chú · ${"a".repeat(50)}…`);
  });

  it("R77: a running timer is described as of the press", () => {
    expect(deletedMessage({ ...fed, ended_at: null }, NOW)).toBe(
      "Đã xóa Bú trái · 1 giờ 45 phút (đang chạy)",
    );
  });

  it("R74, R77: the delete waits for every log but a running timer", () => {
    expect(deleteHeld(fed)).toBe(true);
    // A log without a length ended when it started.
    expect(deleteHeld(diaper)).toBe(true);
    expect(deleteHeld({ ...fed, ended_at: null })).toBe(false);
  });

  it("R76: what the toast says when the delete can no longer be taken back", () => {
    expect(DELETE_SENT).toBe("bản ghi đã xóa");
    expect(undoFailedMessage(DELETE_SENT)).toBe(
      "Không hoàn tác được: bản ghi đã xóa",
    );
  });
});
