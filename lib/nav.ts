import type { ArtIconName } from "@/lib/art/iconMarkup";
import type { CategoryToken } from "@/lib/ui/categories";
import type { IconName } from "@/lib/ui/icons";

export type TabKey = "home" | "history" | "health" | "tools";
export type Tab = { key: TabKey; href: string; label: string; icon: IconName };

export const TABS: Tab[] = [
  { key: "home", href: "/", label: "Hôm nay", icon: "home" },
  { key: "history", href: "/nhat-ky", label: "Nhật ký", icon: "list" },
  // Spec 2026-12-24 R31: the tab keeps its key and its address.
  { key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" },
  // Spec 2026-12-24 (lần 2) R34: again only the name and the icon change.
  { key: "tools", href: "/tien-ich", label: "Chăm sóc", icon: "hands" },
];

export type NavItem = {
  label: string;
  href: string;
  icon: IconName;
  color: CategoryToken;
  detail?: string;
  // Spec 2026-12-24 R34: a card with an art icon draws it in place of the
  // tinted round line icon.
  art?: ArtIconName;
};

// Spec 2026-12-24 (lần 2) R35: the red card that opens "Khi bé ốm" on the
// Chăm sóc page. It keeps the name and the words it had on the Lớn lên page.
export const HEALTH_EMERGENCY = {
  label: "Khẩn cấp",
  href: "/khan-cap",
  detail: "Gọi 115, bác sĩ, hồ sơ nhóm máu và dị ứng",
};

// Spec 2026-11-25 §3.4 and 2026-12-24 §5.4: the Lớn lên page.
export const HEALTH_GROWTH: NavItem = {
  label: "Tăng trưởng",
  href: "/tang-truong",
  icon: "ruler",
  color: "cat-tummy",
  detail: "Cân nặng, chiều dài theo chuẩn WHO",
  art: "growth",
};

// Spec 2026-12-30 R70: the Ăn dặm page, a page of the Lớn lên tab with every
// page under its address.
export const HEALTH_WEANING: NavItem = {
  label: "Ăn dặm",
  href: "/an-dam",
  icon: "bowl",
  color: "cat-solids",
  art: "solids",
};

// Spec 2026-12-30 R75: the way from the page Ăn dặm to its page Lộ trình.
export const WEANING_ROAD: NavItem = {
  label: "Lộ trình",
  href: "/an-dam/lo-trinh",
  icon: "flag",
  color: "cat-tummy",
};

// Spec 2026-12-30 R75: the way from the page Ăn dặm to its page Bé đã thử.
export const WEANING_TRIED: NavItem = {
  label: "Bé đã thử",
  href: "/an-dam/da-thu",
  icon: "star",
  color: "cat-solids",
};

// Spec 2026-12-24 R44–R47: the four tiles under the growth card, in order.
export type GrowTileKey = "vaccine" | "milestones" | "memories" | "stats";
export type GrowTileItem = {
  key: GrowTileKey;
  label: string;
  href: string;
  color: CategoryToken;
  art: ArtIconName;
};

export const HEALTH_TILES: GrowTileItem[] = [
  {
    key: "vaccine",
    label: "Tiêm chủng",
    href: "/tiem-chung",
    color: "cat-temp",
    art: "vaccine",
  },
  {
    key: "milestones",
    label: "Mốc phát triển",
    href: "/phat-trien",
    color: "cat-diaper",
    art: "milestone",
  },
  {
    key: "memories",
    label: "Sổ kỷ niệm",
    href: "/anh",
    color: "cat-feed",
    art: "memory",
  },
  {
    key: "stats",
    label: "Thống kê",
    href: "/thong-ke",
    color: "cat-sleep",
    art: "stats",
  },
];

// Spec 2026-12-24 (lần 2) R35: a tile of the Chăm sóc page, with an art icon
// or a line icon.
export type CareItem = {
  label: string;
  href: string;
  detail: string;
  icon: { art: ArtIconName } | { line: IconName };
};

// The number of articles in content/conditions.vi.json. Written here so this
// module, which the tab bar loads on every page, does not load the articles;
// nav.test.ts fails when the two differ.
export const CONDITION_ARTICLES = 19;

export const CARE_SICK: CareItem[] = [
  {
    label: "Kiểm tra triệu chứng",
    href: "/trieu-chung",
    detail: "Biết khi nào cần đi khám",
    icon: { art: "symptom" },
  },
  {
    label: "Đợt ốm",
    href: "/dot-om",
    detail: "Sốt, thuốc, triệu chứng theo ngày",
    icon: { art: "temp" },
  },
  {
    label: "Bệnh thường gặp",
    href: "/benh-thuong-gap",
    detail: `${CONDITION_ARTICLES} bài`,
    icon: { line: "book" },
  },
  {
    label: "Báo cáo cho bác sĩ",
    href: "/bao-cao",
    detail: "In A4, 7 hoặc 14 ngày",
    icon: { line: "doc" },
  },
];

export const CARE_SOOTHE: CareItem[] = [
  {
    label: "Ồn trắng",
    href: "/on-trang",
    detail: "Dễ ngủ",
    icon: { art: "noise" },
  },
  { label: "Nhạc", href: "/nhac", detail: "Ru ngủ", icon: { art: "music" } },
  {
    label: "Bồng bế",
    href: "/bong-be",
    detail: "Tư thế",
    icon: { art: "holding" },
  },
];

// Spec 2026-11-25 §3.1: the pages that light up the Lớn lên tab. /kham-pha
// and /cam-nang redirect to it. Spec 2026-12-24 R33: /anh is one of them now,
// as the address of the Sổ kỷ niệm tile.
const HEALTH_PREFIXES = [
  "/suc-khoe",
  "/kham-pha",
  "/cam-nang",
  HEALTH_GROWTH.href,
  HEALTH_WEANING.href,
  ...HEALTH_TILES.map((item) => item.href),
];

// Spec 2026-12-24 (lần 2) R37: the sick-day pages light up Chăm sóc now;
// /dot-om/chi-tiet does so through the /dot-om prefix.
const TOOLS_PREFIXES = [
  "/tien-ich",
  HEALTH_EMERGENCY.href,
  ...[...CARE_SICK, ...CARE_SOOTHE].map((item) => item.href),
];

function under(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function activeTab(pathname: string): TabKey | null {
  if (pathname === "/" || under(pathname, "/cai-dat")) return "home";
  if (under(pathname, "/nhat-ky")) return "history";
  if (HEALTH_PREFIXES.some((prefix) => under(pathname, prefix)))
    return "health";
  if (TOOLS_PREFIXES.some((prefix) => under(pathname, prefix))) return "tools";
  return null;
}

// Spec 2026-11-19 §4: the Hôm nay tab shows the running timer on every page
// except Hôm nay, where the hero card already shows it.
export function showsTabTimer(pathname: string): boolean {
  return pathname !== "/";
}

// Spec 2026-12-24 (lần 2) R38–R40: the back button of a page.
export type Back = { href: string; label: string };

const BACK_HOME: Back = { href: "/", label: "Hôm nay" };
const BACK_GROW: Back = { href: "/suc-khoe", label: "Lớn lên" };
const BACK_CARE: Back = { href: "/tien-ich", label: "Chăm sóc" };
const BACK_EPISODES: Back = { href: "/dot-om", label: "Đợt ốm" };
const BACK_GROWTH: Back = { href: "/tang-truong", label: "Tăng trưởng" };
const BACK_WEANING: Back = { href: "/an-dam", label: "Ăn dặm" };

// R38: where a page goes back to when the address does not say where the
// user came from. The last three pages keep the button they had.
const BACK_DEFAULT = {
  "/khan-cap": BACK_CARE,
  "/dot-om": BACK_CARE,
  "/trieu-chung": BACK_CARE,
  "/benh-thuong-gap": BACK_CARE,
  "/bao-cao": BACK_CARE,
  "/on-trang": BACK_CARE,
  "/nhac": BACK_CARE,
  "/bong-be": BACK_CARE,
  "/dot-om/chi-tiet": BACK_EPISODES,
  "/an-dam": BACK_GROW,
  "/an-dam/lo-trinh": BACK_WEANING,
  "/an-dam/da-thu": BACK_WEANING,
  "/thong-ke": BACK_GROW,
  "/tang-truong/chieu-cao": BACK_GROWTH,
  "/cai-app": { href: "/", label: "Quay lại" },
} satisfies Record<string, Back>;

export type BackPage = keyof typeof BACK_DEFAULT;

// R39: the values of `tu` each page knows. "episode" is the episode the
// address names in `dot`.
const BACK_FROM: Partial<Record<BackPage, Record<string, Back | "episode">>> = {
  "/khan-cap": {
    "hom-nay": BACK_HOME,
    // Spec 2026-12-30 R52: the row "Hồ sơ dị ứng" of the page Bé đã thử.
    "da-thu": { href: WEANING_TRIED.href, label: WEANING_TRIED.label },
  },
  "/trieu-chung": {
    "hom-nay": BACK_HOME,
    "dot-om": "episode",
    benh: { href: "/benh-thuong-gap", label: "Bệnh thường gặp" },
  },
  "/an-dam": { "hom-nay": BACK_HOME },
  "/thong-ke": { "hom-nay": BACK_HOME },
  "/dot-om/chi-tiet": { "hom-nay": BACK_HOME },
  "/bao-cao": { "dot-om": "episode", "tang-truong": BACK_GROWTH },
  "/tang-truong/chieu-cao": { "lon-len": BACK_GROW },
  "/cai-app": { "cai-dat": { href: "/cai-dat", label: "Cài đặt" } },
};

// R40. `params` is the query of the address (useSearchParams); without it,
// or with a `tu` the page has no row for, the page's default comes back.
// `tu` only picks a row of the table and is never used as an address; `dot`
// is only ever the encoded value of `id`.
export function backFor(
  page: BackPage,
  params?: { get(name: string): string | null } | null,
): Back {
  const rows = BACK_FROM[page];
  const from = params?.get("tu");
  // hasOwn: "constructor" and the like are not rows.
  if (!rows || !from || !Object.hasOwn(rows, from)) return BACK_DEFAULT[page];
  const back = rows[from];
  if (back !== "episode") return back;
  const dot = params?.get("dot");
  return dot
    ? {
        href: `/dot-om/chi-tiet?id=${encodeURIComponent(dot)}`,
        label: BACK_EPISODES.label,
      }
    : BACK_EPISODES;
}
