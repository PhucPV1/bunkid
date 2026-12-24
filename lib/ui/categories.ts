import type { ArtIconName } from "@/lib/art/iconMarkup";
import type { LogType } from "@/lib/rules/logDetails";
import type { IconName } from "./icons";
import type { TokenName } from "./tokens";

export type CategoryToken = Extract<TokenName, `cat-${string}`>;

// Spec 2026-12-24 R8: the art icon of each log type.
export const ART_FOR_LOG: Record<LogType, ArtIconName> = {
  breast: "feed",
  bottle: "bottle",
  sleep: "sleep",
  diaper: "diaper",
  pump: "pump",
  tummy: "tummy",
  medicine: "med",
  temperature: "temp",
  solids: "solids",
  water: "water",
  bath: "bath",
  note: "note",
  symptom: "symptom",
};

type Category = {
  token: CategoryToken;
  icon: IconName;
  art: ArtIconName;
  label: string;
};

function category(
  type: LogType,
  token: CategoryToken,
  icon: IconName,
  label: string,
): Category {
  return { token, icon, art: ART_FOR_LOG[type], label };
}

export const CATEGORIES: Record<LogType, Category> = {
  breast: category("breast", "cat-feed", "heart", "Bú mẹ"),
  bottle: category("bottle", "cat-bottle", "bottle", "Bú bình"),
  sleep: category("sleep", "cat-sleep", "moon", "Ngủ"),
  diaper: category("diaper", "cat-diaper", "drop", "Thay tã"),
  pump: category("pump", "cat-pump", "cup", "Hút sữa"),
  tummy: category("tummy", "cat-tummy", "smile", "Nằm sấp"),
  medicine: category("medicine", "cat-med", "pill", "Thuốc"),
  temperature: category("temperature", "cat-temp", "thermo", "Nhiệt độ"),
  solids: category("solids", "cat-bottle", "bowl", "Ăn dặm"),
  water: category("water", "cat-pump", "glass", "Uống nước"),
  bath: category("bath", "cat-bath", "bath", "Tắm"),
  note: category("note", "cat-tummy", "doc", "Ghi chú"),
  symptom: category("symptom", "cat-med", "pulse", "Triệu chứng"),
};

// A log type this build does not know (written by a newer release while this
// phone still runs the old bundle) gets a neutral look instead of a crash.
const UNKNOWN_CATEGORY: Category = {
  token: "cat-med",
  icon: "doc",
  art: "note",
  label: "Bản ghi",
};

export function categoryOf(type: string): Category {
  return Object.hasOwn(CATEGORIES, type)
    ? CATEGORIES[type as LogType]
    : UNKNOWN_CATEGORY;
}

// Chip behind a category icon: the category colour at 15% under the icon in full colour.
export const CATEGORY_CHIP: Record<CategoryToken, string> = {
  "cat-feed": "bg-cat-feed/15 text-cat-feed",
  "cat-bottle": "bg-cat-bottle/15 text-cat-bottle",
  "cat-sleep": "bg-cat-sleep/15 text-cat-sleep",
  "cat-diaper": "bg-cat-diaper/15 text-cat-diaper",
  "cat-pump": "bg-cat-pump/15 text-cat-pump",
  "cat-tummy": "bg-cat-tummy/15 text-cat-tummy",
  "cat-med": "bg-cat-med/15 text-cat-med",
  "cat-temp": "bg-cat-temp/15 text-cat-temp",
  "cat-bath": "bg-cat-bath/15 text-cat-bath",
};

// Circle of a running timer: the category colour, solid, inside a 30% halo.
export const CATEGORY_RUNNING: Record<CategoryToken, string> = {
  "cat-feed": "bg-cat-feed ring-4 ring-cat-feed/30",
  "cat-bottle": "bg-cat-bottle ring-4 ring-cat-bottle/30",
  "cat-sleep": "bg-cat-sleep ring-4 ring-cat-sleep/30",
  "cat-diaper": "bg-cat-diaper ring-4 ring-cat-diaper/30",
  "cat-pump": "bg-cat-pump ring-4 ring-cat-pump/30",
  "cat-tummy": "bg-cat-tummy ring-4 ring-cat-tummy/30",
  "cat-med": "bg-cat-med ring-4 ring-cat-med/30",
  "cat-temp": "bg-cat-temp ring-4 ring-cat-temp/30",
  "cat-bath": "bg-cat-bath ring-4 ring-cat-bath/30",
};

// Spec 2026-12-24 R9: a running art-icon tile keeps its tint and gains a ring
// in the category colour.
export const CATEGORY_RING: Record<CategoryToken, string> = {
  "cat-feed": "ring-[3px] ring-cat-feed/45",
  "cat-bottle": "ring-[3px] ring-cat-bottle/45",
  "cat-sleep": "ring-[3px] ring-cat-sleep/45",
  "cat-diaper": "ring-[3px] ring-cat-diaper/45",
  "cat-pump": "ring-[3px] ring-cat-pump/45",
  "cat-tummy": "ring-[3px] ring-cat-tummy/45",
  "cat-med": "ring-[3px] ring-cat-med/45",
  "cat-temp": "ring-[3px] ring-cat-temp/45",
  "cat-bath": "ring-[3px] ring-cat-bath/45",
};

// The same solid circle without the halo, under an icon in the page colour.
export const CATEGORY_SOLID: Record<CategoryToken, string> = {
  "cat-feed": "bg-cat-feed text-bg",
  "cat-bottle": "bg-cat-bottle text-bg",
  "cat-sleep": "bg-cat-sleep text-bg",
  "cat-diaper": "bg-cat-diaper text-bg",
  "cat-pump": "bg-cat-pump text-bg",
  "cat-tummy": "bg-cat-tummy text-bg",
  "cat-med": "bg-cat-med text-bg",
  "cat-temp": "bg-cat-temp text-bg",
  "cat-bath": "bg-cat-bath text-bg",
};

// Only the icon takes the category colour, e.g. on a glass circle.
export const CATEGORY_TEXT: Record<CategoryToken, string> = {
  "cat-feed": "text-cat-feed",
  "cat-bottle": "text-cat-bottle",
  "cat-sleep": "text-cat-sleep",
  "cat-diaper": "text-cat-diaper",
  "cat-pump": "text-cat-pump",
  "cat-tummy": "text-cat-tummy",
  "cat-med": "text-cat-med",
  "cat-temp": "text-cat-temp",
  "cat-bath": "text-cat-bath",
};
