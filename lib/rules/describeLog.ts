import { foodById } from "@/lib/content/foods";
import { TRIAGE } from "@/lib/content/triage";
import { WEANING } from "@/lib/content/weaning";
import {
  detailsSchemas,
  LOG_TYPES,
  type LogDetails,
  type LogType,
} from "./logDetails";
import { symptomShorts } from "./symptomForm";
import { formatDuration } from "./time";

export type LogLike = {
  type: string;
  started_at: string;
  ended_at: string | null;
  details: unknown;
};

const MILK = { breast_milk: "sữa mẹ", formula: "sữa công thức" } as const;
const STOOL = {
  yellow: "vàng",
  green: "xanh",
  brown: "nâu",
  black: "đen",
  pale: "bạc màu",
  red: "có máu",
} as const;
const METHOD = {
  nach: "nách",
  tran: "trán",
  tai: "tai",
  hau_mon: "hậu môn",
} as const;
export const AMOUNT = { little: "ít", some: "vừa", lots: "nhiều" } as const;
const TIMER_LABEL = {
  sleep: "Ngủ",
  pump: "Hút sữa",
  tummy: "Nằm sấp",
} as const;
// The name of each sign of a reaction, by its code.
const SIGN_NAME = new Map(WEANING.signs.map((sign) => [sign.code, sign.name]));

function duration(log: LogLike, now: Date): string {
  const end = log.ended_at ? Date.parse(log.ended_at) : now.getTime();
  const text = formatDuration(end - Date.parse(log.started_at));
  return log.ended_at ? text : `${text} (đang chạy)`;
}

// The names that can still be read, in lower case, joined by ", " unless
// another joiner is given.
export function lowerNames(
  names: (string | undefined)[],
  joiner = ", ",
): string {
  return names
    .filter((name) => name !== undefined)
    .map((name) => name.toLocaleLowerCase("vi"))
    .join(joiner);
}

// D49: the signs of a reaction by their codes, joined by "; ", because the
// names of two of them have commas of their own. A code the content no longer
// has is left out.
export function signNames(codes: readonly string[]): string {
  return lowerNames(
    codes.map((code) => SIGN_NAME.get(code)),
    "; ",
  );
}

function isLogType(type: string): type is LogType {
  return (LOG_TYPES as readonly string[]).includes(type);
}

export function describeLog(log: LogLike, now: Date): string {
  if (!isLogType(log.type)) return "Bản ghi không hợp lệ";
  const parsed = detailsSchemas[log.type].safeParse(log.details);
  if (!parsed.success) return "Bản ghi không hợp lệ";

  switch (log.type) {
    case "breast": {
      const d = parsed.data as LogDetails["breast"];
      return `Bú ${d.side === "left" ? "trái" : "phải"} · ${duration(log, now)}`;
    }
    case "sleep":
    case "tummy":
      return `${TIMER_LABEL[log.type]} · ${duration(log, now)}`;
    case "pump": {
      const d = parsed.data as LogDetails["pump"];
      const ml = (d.mlLeft ?? 0) + (d.mlRight ?? 0);
      return `${TIMER_LABEL.pump} · ${duration(log, now)}${ml > 0 ? ` · ${ml} ml` : ""}`;
    }
    case "bottle": {
      const d = parsed.data as LogDetails["bottle"];
      return `Bình ${d.ml} ml ${MILK[d.milk]}`;
    }
    case "diaper": {
      const d = parsed.data as LogDetails["diaper"];
      const kinds = [d.wet && "ướt", d.dirty && "bẩn"]
        .filter(Boolean)
        .join(" + ");
      return `Tã ${kinds}${d.stoolColor ? ` (phân ${STOOL[d.stoolColor]})` : ""}`;
    }
    case "medicine": {
      const d = parsed.data as LogDetails["medicine"];
      return `Thuốc ${d.name} ${d.amount} ${d.unit}${d.antipyretic ? " · hạ sốt" : ""}`;
    }
    case "temperature": {
      const d = parsed.data as LogDetails["temperature"];
      return `Nhiệt độ ${d.celsius.toFixed(1)}°C (${METHOD[d.method]})`;
    }
    case "solids": {
      const d = parsed.data as LogDetails["solids"];
      // Spec 2026-12-30 R14: a meal with foods reads their names in lower
      // case, in the meal's order. A food the catalogue no longer has is
      // left out, and with it the whole part when no name is left.
      if ("items" in d) {
        const names = lowerNames(
          d.items.map((item) =>
            "id" in item ? foodById(item.id)?.name : item.name,
          ),
        );
        return `Ăn dặm${names ? ` · ${names}` : ""} · ${AMOUNT[d.amount]}`;
      }
      return `Ăn dặm · ${d.food} · ${AMOUNT[d.amount]}${d.isNew ? " · món mới" : ""}${d.reaction ? ` · ${d.reaction}` : ""}`;
    }
    case "water": {
      const d = parsed.data as LogDetails["water"];
      return `Uống nước · ${d.ml} ml`;
    }
    case "bath":
      return "Tắm";
    case "note": {
      const d = parsed.data as LogDetails["note"];
      return `Ghi chú · ${d.text}`;
    }
    // Spec 2026-11-26 §3.3.
    case "symptom": {
      const d = parsed.data as LogDetails["symptom"];
      const names = symptomShorts(d.codes, TRIAGE.symptoms).join(", ");
      return `Triệu chứng${names ? `: ${names}` : ""}${d.note ? ` · ${d.note}` : ""}`;
    }
    // Spec 2026-12-30 R14: the foods, then the signs, both in the order they
    // were saved, then the note as written. A part with nothing left to read
    // goes, and its dot with it.
    case "reaction": {
      const d = parsed.data as LogDetails["reaction"];
      const foods = lowerNames(
        d.foods.map((food) =>
          "id" in food ? foodById(food.id)?.name : food.name,
        ),
      );
      return ["Phản ứng sau ăn", foods, signNames(d.signs), d.note]
        .filter(Boolean)
        .join(" · ");
    }
  }
}
