import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
import { canModifyLog, type HistorySheet } from "@/lib/rules/history";
import { ageDays } from "@/lib/rules/time";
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
  onClose,
}: {
  sheet: HistorySheet<LogRow> | null;
  baby: Baby;
  member: FamilyMember;
  userId: string;
  rows: LogRow[];
  now: Date;
  nameOf: (userId: string) => string;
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
      onClose={onClose}
    />
  );
}
