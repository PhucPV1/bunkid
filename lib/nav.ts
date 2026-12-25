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

export const HEALTH_SICK: NavItem[] = [
  // Spec 2026-11-26 §6.1: first of "Khi bé ốm". /dot-om/chi-tiet lights the
  // Lớn lên tab through this prefix.
  {
    label: "Đợt ốm",
    href: "/dot-om",
    icon: "calendar",
    color: "cat-temp",
    detail: "Gom sốt, thuốc, triệu chứng theo từng đợt",
  },
  {
    label: "Triệu chứng",
    href: "/trieu-chung",
    icon: "thermo",
    color: "cat-med",
    detail: "Hỏi từng bước, biết khi nào đi khám",
  },
  {
    label: "Bệnh thường gặp",
    href: "/benh-thuong-gap",
    icon: "book",
    color: "cat-feed",
    detail: "10 bài theo NHS",
  },
  {
    label: "Báo cáo cho bác sĩ",
    href: "/bao-cao",
    icon: "doc",
    color: "cat-temp",
    detail: "In A4 tóm tắt 14 ngày gần nhất",
  },
];

// Spec 2026-11-25 §3.5: the Tiện ích page.
export const TOOLS: NavItem[] = [
  {
    label: "Ồn trắng",
    href: "/on-trang",
    icon: "wave",
    color: "cat-sleep",
    detail: "Tiếng ồn đều giúp bé dễ ngủ",
    art: "noise",
  },
  {
    label: "Nhạc",
    href: "/nhac",
    icon: "music",
    color: "cat-feed",
    detail: "Danh sách nhạc cho bé",
    art: "music",
  },
  {
    label: "Bồng bế",
    href: "/bong-be",
    icon: "hands",
    color: "cat-tummy",
    detail: "Tư thế bế, ợ hơi, cho bú",
    art: "holding",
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
