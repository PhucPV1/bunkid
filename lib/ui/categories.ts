import type { ArtIconName } from "@/lib/art/iconMarkup";
import type { LogType } from "@/lib/rules/logDetails";
import type { FoodGroup } from "@/lib/rules/weaning";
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
  // Spec 2026-12-30 R10: no art of its own; the tile of Triệu chứng in the
  // orange of Ăn dặm.
  reaction: "symptom",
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
  solids: category("solids", "cat-solids", "bowl", "Ăn dặm"),
  water: category("water", "cat-pump", "glass", "Uống nước"),
  bath: category("bath", "cat-bath", "bath", "Tắm"),
  note: category("note", "cat-tummy", "doc", "Ghi chú"),
  symptom: category("symptom", "cat-med", "pulse", "Triệu chứng"),
  reaction: category("reaction", "cat-solids", "alert", "Phản ứng"),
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
  "cat-solids": "bg-cat-solids/15 text-cat-solids",
};

// Spec 2026-12-24 D20: the fill of a tile of the Lớn lên page, the category
// colour at 10% over the page colour. The page colour makes the tile opaque:
// the blobs of the backdrop must not show through, or the muted text on the
// tile would fall under 4.5:1 where a blob lies behind it.
export const CATEGORY_TINT: Record<CategoryToken, string> = {
  "cat-feed": "bg-bg bg-linear-to-b from-cat-feed/10 to-cat-feed/10",
  "cat-bottle": "bg-bg bg-linear-to-b from-cat-bottle/10 to-cat-bottle/10",
  "cat-sleep": "bg-bg bg-linear-to-b from-cat-sleep/10 to-cat-sleep/10",
  "cat-diaper": "bg-bg bg-linear-to-b from-cat-diaper/10 to-cat-diaper/10",
  "cat-pump": "bg-bg bg-linear-to-b from-cat-pump/10 to-cat-pump/10",
  "cat-tummy": "bg-bg bg-linear-to-b from-cat-tummy/10 to-cat-tummy/10",
  "cat-med": "bg-bg bg-linear-to-b from-cat-med/10 to-cat-med/10",
  "cat-temp": "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10",
  "cat-bath": "bg-bg bg-linear-to-b from-cat-bath/10 to-cat-bath/10",
  "cat-solids": "bg-bg bg-linear-to-b from-cat-solids/10 to-cat-solids/10",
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
  "cat-solids": "ring-[3px] ring-cat-solids/45",
};

// Spec 2026-12-30 R20: the colour of the dot of each food group of Ăn dặm.
export const FOOD_GROUP_TOKEN: Record<FoodGroup, CategoryToken> = {
  starch: "cat-diaper",
  protein: "cat-med",
  veg: "cat-tummy",
  fat: "cat-bath",
};

// The dot itself: the token as a background, each class written out in full so
// Tailwind sees it.
export const FOOD_GROUP_DOT: Record<FoodGroup, string> = {
  starch: "bg-cat-diaper",
  protein: "bg-cat-med",
  veg: "bg-cat-tummy",
  fat: "bg-cat-bath",
};
