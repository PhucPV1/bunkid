import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
import type { HeldDelete } from "@/lib/data/outbox";
import { canModifyLog, type HistorySheet } from "@/lib/rules/history";
import { ageDays } from "@/lib/rules/time";
import type { UndoToast } from "@/lib/rules/undo";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { LogEditSheet } from "./LogEditSheet";

// Spec 2026-11-27 §6.2, spec 2026-12-16 R35: what a tap on a log opens, in
// Nhật ký and in "Gần đây": the sheet of the day for a symptom, else "Bản ghi".
export function LogSheets({
  sheet,
  baby,
  member,
  userId,
  rows,
  now,
  nameOf,
  weaningOpen,
  onSaved,
  onDeleted,
  onClose,
}: {
  sheet: HistorySheet<LogRow> | null;
  baby: Baby;
  member: FamilyMember;
  userId: string;
  rows: LogRow[];
  now: Date;
  nameOf: (userId: string) => string;
  // Spec 2026-12-30 R43, R44: whether the phase of Ăn dặm on this device is
  // open, for "Bản ghi" and "Thêm bản ghi". From the page: no hook here.
  weaningOpen?: boolean;
  // Spec 2026-12-24 (lần 2) R72: the toast of a log written or changed in
  // "Thêm bản ghi" or "Bản ghi".
  onSaved?: (toast: UndoToast) => void;
  // R74, R77: the toast of a log deleted in "Bản ghi".
  onDeleted?: (message: string, held: HeldDelete | null) => void;
  onClose: () => void;
}) {
  if (!sheet) return null;
  if (sheet.kind === "symptoms")
    return (
      <SymptomDaySheet
        baby={baby}
        userId={userId}
        canModify={(createdBy) => canModifyLog(member, createdBy)}
        day={sheet.day}
        sub="Cả ngày"
        onClose={onClose}
      />
    );
  const { log } = sheet;
  return (
    <LogEditSheet
      babyId={baby.id}
      userId={userId}
      log={log}
      canModify={log === null || canModifyLog(member, log.created_by)}
      who={log ? nameOf(log.created_by) : ""}
      recentLogs={rows}
      ageDays={ageDays(baby.dob, now)}
      weaningOpen={weaningOpen}
      onSaved={onSaved}
      onDeleted={onDeleted}
      onClose={onClose}
    />
  );
}
