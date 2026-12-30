import { detailsSchemas, isTimerType, type LogType } from "./logDetails";
import {
  buildDetails,
  defaultQuickValues,
  QUICK_FIELDS,
  type QuickField,
  type QuickValues,
} from "./quickEntry";

// Spec 2026-11-27 §4.1: Ghi bù has no Triệu chứng; an earlier day's symptoms
// are recorded with the day strip of the symptom sheet.
export const MANUAL_TYPES: { value: LogType; label: string }[] = [
  { value: "breast", label: "Bú mẹ" },
  { value: "bottle", label: "Bú bình" },
  { value: "sleep", label: "Ngủ" },
  { value: "diaper", label: "Tã" },
  { value: "medicine", label: "Thuốc" },
  { value: "temperature", label: "Nhiệt độ" },
  { value: "solids", label: "Ăn dặm" },
  { value: "water", label: "Uống nước" },
  { value: "bath", label: "Tắm" },
  { value: "note", label: "Ghi chú" },
];

// Spec 2026-11-17 §3.3: a note log's text is its "Nội dung" (details.text), so the
// sheet's own "Ghi chú" field (the logs.note column) is not offered for it.
// Spec 2026-11-26 §3.4: the same holds for a symptom log, whose note is details.note.
// Spec 2026-12-30 R15: and for a reaction log.
export function hasNoteField(type: LogType): boolean {
  return type !== "note" && type !== "symptom" && type !== "reaction";
}

export const LOG_FIELDS: Record<LogType, QuickField[]> = {
  ...QUICK_FIELDS,
  breast: [
    {
      key: "side",
      label: "Bên",
      kind: "select",
      options: [
        { value: "left", label: "Trái" },
        { value: "right", label: "Phải" },
      ],
    },
  ],
  sleep: [],
  pump: [
    { key: "mlLeft", label: "Số ml bên trái", kind: "number" },
    { key: "mlRight", label: "Số ml bên phải", kind: "number" },
  ],
  tummy: [],
  // Spec 2026-12-30 R58: the foods and signs of a reaction are not edited here.
  reaction: [],
};

export function defaultLogValues(type: LogType): QuickValues {
  if (type === "breast") return { side: "left" };
  if (type === "pump") return { mlLeft: "", mlRight: "" };
  if (type === "sleep" || type === "tummy" || type === "reaction") return {};
  return defaultQuickValues(type);
}

// Spec 2026-12-30 R46, R58: details the "Bản ghi" sheet cannot edit: a meal
// with foods, and a reaction. The sheet draws no field for them and saves them
// back as they are. What comes back is the stored object itself, not the
// schema's reading of it.
// R124: a meal is locked by its key `items` alone, whatever that key holds. One
// that this build's schema does not take (a newer build wrote it, or it is
// broken) must not get the four fields of a typed meal: saving from them would
// write over its foods.
export function lockedDetails(
  type: LogType,
  details: unknown,
): Record<string, unknown> | null {
  const locked =
    type === "solids"
      ? typeof details === "object" &&
        details !== null &&
        !Array.isArray(details) &&
        "items" in details
      : type === "reaction" &&
        detailsSchemas.reaction.safeParse(details).success;
  return locked ? (details as Record<string, unknown>) : null;
}

export function valuesFromDetails(
  type: LogType,
  details: unknown,
): QuickValues {
  const values = defaultLogValues(type);
  // The loop below would turn a list of foods into the text "[object Object]".
  if (lockedDetails(type, details) !== null) return values;
  const parsed = detailsSchemas[type].safeParse(details);
  if (!parsed.success) return values;
  for (const [key, value] of Object.entries(parsed.data))
    values[key] =
      typeof value === "number"
        ? String(value)
        : Array.isArray(value)
          ? value.join(",")
          : value;
  return values;
}

export function buildLogDetails(
  type: LogType,
  values: QuickValues,
):
  | { ok: true; details: Record<string, unknown> }
  | { ok: false; message: string } {
  switch (type) {
    case "breast": {
      const p = detailsSchemas.breast.safeParse({ side: values.side });
      return p.success
        ? { ok: true, details: p.data }
        : { ok: false, message: "Chọn bên bú" };
    }
    case "sleep":
    case "tummy":
      return { ok: true, details: {} };
    case "pump": {
      const raw: Record<string, number> = {};
      for (const key of ["mlLeft", "mlRight"]) {
        const value = values[key];
        if (typeof value === "string" && value.trim() !== "")
          raw[key] = Number(value.trim());
      }
      const p = detailsSchemas.pump.safeParse(raw);
      return p.success
        ? { ok: true, details: p.data }
        : { ok: false, message: "Nhập số ml từ 0 đến 500" };
    }
    // No sheet writes a reaction from fields. Only a reaction log whose
    // details cannot be read gets here: it can be deleted, not saved.
    case "reaction":
      return { ok: false, message: "Bản ghi không hợp lệ" };
    default:
      return buildDetails(type, values);
  }
}

export type LogPatch = {
  started_at: string;
  ended_at: string | null;
  details: Record<string, unknown>;
  note: string | null;
};

const FUTURE_SLACK_MS = 60_000;

export function buildLogPatch(input: {
  type: LogType;
  values: QuickValues;
  // Locked details (lockedDetails): saved as they are, in place of what the
  // values would build. The rules of the times and of the note still hold.
  keep?: Record<string, unknown> | null;
  // The exact times to save (editTimes.ts). A field without a valid time is an
  // Invalid Date; an empty end field is null.
  start: Date;
  end: Date | null;
  note: string;
  allowOpenEnd: boolean;
  now: Date;
}): { ok: true; patch: LogPatch } | { ok: false; message: string } {
  const details = input.keep
    ? { ok: true as const, details: input.keep }
    : buildLogDetails(input.type, input.values);
  if (!details.ok) return details;
  const latest = input.now.getTime() + FUTURE_SLACK_MS;
  const { start } = input;
  if (Number.isNaN(start.getTime()))
    return { ok: false, message: "Nhập giờ bắt đầu" };
  if (start.getTime() > latest)
    return { ok: false, message: "Giờ bắt đầu không được ở tương lai" };
  let end: Date | null = start;
  if (isTimerType(input.type)) {
    if (input.end === null) {
      if (!input.allowOpenEnd)
        return { ok: false, message: "Nhập giờ kết thúc" };
      end = null;
    } else {
      end = input.end;
      if (Number.isNaN(end.getTime()))
        return { ok: false, message: "Nhập giờ kết thúc" };
      if (end.getTime() < start.getTime())
        return { ok: false, message: "Giờ kết thúc phải sau giờ bắt đầu" };
      if (end.getTime() > latest)
        return { ok: false, message: "Giờ kết thúc không được ở tương lai" };
    }
  }
  const note = hasNoteField(input.type) ? input.note.trim() : "";
  if (note.length > 500)
    return { ok: false, message: "Ghi chú tối đa 500 ký tự" };
  return {
    ok: true,
    patch: {
      started_at: start.toISOString(),
      ended_at: end === null ? null : end.toISOString(),
      details: details.details,
      note: note === "" ? null : note,
    },
  };
}
