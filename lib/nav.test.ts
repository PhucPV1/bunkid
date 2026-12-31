import { describe, expect, it } from "vitest";
import { CONDITIONS } from "@/lib/content/conditions";
import * as nav from "./nav";
import {
  activeTab,
  type Back,
  type BackPage,
  backFor,
  showsTabTimer,
  TABS,
} from "./nav";

const HEALTH_PAGES = [nav.HEALTH_GROWTH, ...nav.HEALTH_TILES];

// Spec 2026-11-25 §3.1.
describe("nav", () => {
  it("has four tabs with SVG icons", () => {
    expect(TABS).toEqual([
      { key: "home", href: "/", label: "Hôm nay", icon: "home" },
      { key: "history", href: "/nhat-ky", label: "Nhật ký", icon: "list" },
      // Spec 2026-12-24 R31: a new name and icon, the same key and address.
      { key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" },
      // Spec 2026-12-24 (lần 2) R34: again a new name and icon only.
      { key: "tools", href: "/tien-ich", label: "Chăm sóc", icon: "hands" },
    ]);
  });

  it("Hôm nay and Nhật ký light up as before", () => {
    expect(activeTab("/")).toBe("home");
    expect(activeTab("/cai-dat")).toBe("home");
    expect(activeTab("/cai-dat/thanh-vien")).toBe("home");
    expect(activeTab("/nhat-ky")).toBe("history");
  });

  it("Lớn lên lights up on its page, its sub-pages and the two old addresses", () => {
    for (const path of [
      "/suc-khoe",
      "/kham-pha",
      "/cam-nang",
      "/tang-truong/chieu-cao",
      ...HEALTH_PAGES.map((item) => item.href),
    ])
      expect(activeTab(path), path).toBe("health");
    expect(HEALTH_PAGES.map((item) => item.href)).toEqual([
      "/tang-truong",
      "/tiem-chung",
      "/phat-trien",
      "/anh",
      "/thong-ke",
    ]);
  });

  // Spec 2026-12-24 R33: the photos moved from Tiện ích to Lớn lên.
  it("the photos page lights up Lớn lên, with its sub-paths", () => {
    expect(activeTab("/anh")).toBe("health");
    expect(activeTab("/anh/x")).toBe("health");
    expect(activeTab("/anh-cu")).toBeNull();
  });

  // Spec 2026-12-30 R70.
  it("C1/C1: the page Ăn dặm lights up Lớn lên, with the pages under its address", () => {
    expect(activeTab("/an-dam")).toBe("health");
    expect(activeTab("/an-dam/x")).toBe("health");
    expect(activeTab("/an-dam-cu")).toBeNull();
  });

  // Spec 2026-12-24 (lần 2) R37: the five sick-day pages moved here from
  // Lớn lên; the three soothing pages were here before.
  it("Chăm sóc lights up on its page, the sick-day pages and the soothing pages", () => {
    // What the Chăm sóc page links to (R35).
    const pages = [
      nav.HEALTH_EMERGENCY,
      ...nav.CARE_SICK,
      ...nav.CARE_SOOTHE,
    ].map((item) => item.href);
    for (const path of ["/tien-ich", "/dot-om/chi-tiet", ...pages])
      expect(activeTab(path), path).toBe("tools");
    expect(pages).toEqual([
      "/khan-cap",
      "/trieu-chung",
      "/dot-om",
      "/benh-thuong-gap",
      "/bao-cao",
      "/on-trang",
      "/nhac",
      "/bong-be",
    ]);
  });

  it("other pages light no tab, and a prefix alone is not a match", () => {
    expect(activeTab("/nhat-ky-cu")).toBeNull();
    expect(activeTab("/suc-khoe-cu")).toBeNull();
    expect(activeTab("/dot-om-cu")).toBeNull();
    expect(activeTab("/khan-cap-cu")).toBeNull();
    expect(activeTab("/dang-nhap")).toBeNull();
    expect(activeTab("/cai-app")).toBeNull();
  });

  it("the Khám phá names are gone", () => {
    expect(Object.keys(nav).filter((name) => /explore/i.test(name))).toEqual(
      [],
    );
  });
});

describe("showsTabTimer (spec 2026-11-19 §4)", () => {
  it("is off on Hôm nay, which already has the hero card, and on elsewhere", () => {
    expect(showsTabTimer("/")).toBe(false);
    expect(showsTabTimer("/nhat-ky")).toBe(true);
    expect(showsTabTimer("/suc-khoe")).toBe(true);
    expect(showsTabTimer("/tien-ich")).toBe(true);
    expect(showsTabTimer("/cai-dat")).toBe(true);
    expect(showsTabTimer("/cai-dat/cu-bu")).toBe(true);
  });

  it("replaces showsTimerPill: the old name is gone", () => {
    expect(Object.keys(nav)).not.toContain("showsTimerPill");
  });
});

// Spec 2026-11-25 §3.4 and §3.5.
describe("Lớn lên and Tiện ích items", () => {
  const brief = (i: nav.NavItem) => [
    i.label,
    i.href,
    i.icon,
    i.color,
    i.detail,
  ];

  it("the emergency card and the growth card; the sick-day rows are gone", () => {
    expect(nav.HEALTH_EMERGENCY).toEqual({
      label: "Khẩn cấp",
      href: "/khan-cap",
      detail: "Gọi 115, bác sĩ, hồ sơ nhóm máu và dị ứng",
    });
    expect(brief(nav.HEALTH_GROWTH)).toEqual([
      "Tăng trưởng",
      "/tang-truong",
      "ruler",
      "cat-tummy",
      "Cân nặng, chiều dài theo chuẩn WHO",
    ]);
    // The two cards and the stats row they replace are gone.
    expect(Object.keys(nav)).not.toContain("HEALTH_CARDS");
    expect(Object.keys(nav)).not.toContain("HEALTH_STATS");
    // Spec 2026-12-24 (lần 2) R36: the list of sick-day rows is deleted, and
    // its three stale lines with it.
    expect(Object.keys(nav)).not.toContain("HEALTH_SICK");
  });

  // Spec 2026-12-24 R43–R47.
  it("Lớn lên: the art icon of the growth card, and the four tiles under it", () => {
    expect(nav.HEALTH_GROWTH.art).toBe("growth");
    expect(nav.HEALTH_TILES).toEqual([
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
    ]);
  });

  // Spec 2026-12-24 (lần 2) R35: the three cards became the Dỗ bé tiles.
  it("the list of the old Tiện ích cards is gone", () => {
    expect(Object.keys(nav)).not.toContain("TOOLS");
  });
});

// Spec 2026-12-24 (lần 2) R35.
describe("Chăm sóc tiles", () => {
  it("Khi bé ốm: four tiles in order, two with an art icon and two with a line icon", () => {
    expect(nav.CARE_SICK).toEqual([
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
        detail: `${nav.CONDITION_ARTICLES} bài`,
        icon: { line: "book" },
      },
      {
        label: "Báo cáo cho bác sĩ",
        href: "/bao-cao",
        detail: "In A4, 7 hoặc 14 ngày",
        icon: { line: "doc" },
      },
    ]);
  });

  // The number is written in nav.ts, so the tab bar does not load the
  // articles; this is what keeps it true.
  it("the number of articles is the number the content holds", () => {
    expect(nav.CONDITION_ARTICLES).toBe(CONDITIONS.articles.length);
    expect(nav.CARE_SICK[2].detail).toBe("19 bài");
  });

  it("Dỗ bé: three tiles in order, each with its art icon", () => {
    expect(nav.CARE_SOOTHE).toEqual([
      {
        label: "Ồn trắng",
        href: "/on-trang",
        detail: "Dễ ngủ",
        icon: { art: "noise" },
      },
      {
        label: "Nhạc",
        href: "/nhac",
        detail: "Ru ngủ",
        icon: { art: "music" },
      },
      {
        label: "Bồng bế",
        href: "/bong-be",
        detail: "Tư thế",
        icon: { art: "holding" },
      },
    ]);
  });
});

// Spec 2026-12-24 (lần 2) R38–R41, R89.
describe("backFor", () => {
  const q = (query: string) => new URLSearchParams(query);
  const HOME: Back = { href: "/", label: "Hôm nay" };
  const GROW: Back = { href: "/suc-khoe", label: "Lớn lên" };
  const CARE: Back = { href: "/tien-ich", label: "Chăm sóc" };
  const EPISODES: Back = { href: "/dot-om", label: "Đợt ốm" };
  const GROWTH: Back = { href: "/tang-truong", label: "Tăng trưởng" };
  const episode = (id: string): Back => ({
    href: `/dot-om/chi-tiet?id=${id}`,
    label: "Đợt ốm",
  });
  // The ten links of R39: the page each opens, its query, the back button.
  const ROWS: [BackPage, string, Back][] = [
    ["/khan-cap", "tu=hom-nay", HOME],
    ["/trieu-chung", "tu=hom-nay", HOME],
    ["/thong-ke", "tu=hom-nay", HOME],
    ["/dot-om/chi-tiet", "id=e1&tu=hom-nay", HOME],
    ["/trieu-chung", "tu=dot-om&dot=e1", episode("e1")],
    ["/bao-cao", "dot=e1&tu=dot-om", episode("e1")],
    ["/bao-cao", "tu=tang-truong", GROWTH],
    [
      "/trieu-chung",
      "tu=benh",
      { href: "/benh-thuong-gap", label: "Bệnh thường gặp" },
    ],
    ["/tang-truong/chieu-cao", "tu=lon-len", GROW],
    ["/cai-app", "tu=cai-dat", { href: "/cai-dat", label: "Cài đặt" }],
  ];

  // R38.
  it("the eight pages under Chăm sóc go back to it by default", () => {
    for (const page of [
      "/khan-cap",
      "/dot-om",
      "/trieu-chung",
      "/benh-thuong-gap",
      "/bao-cao",
      "/on-trang",
      "/nhac",
      "/bong-be",
    ] as const) {
      expect(backFor(page), page).toEqual(CARE);
      expect(backFor(page, null), page).toEqual(CARE);
      expect(backFor(page, q("")), page).toEqual(CARE);
    }
  });

  // R38 and R40: "the back button the code already has".
  it("the four other pages keep the back button they had", () => {
    expect(backFor("/dot-om/chi-tiet", q("id=e1"))).toEqual(EPISODES);
    expect(backFor("/thong-ke")).toEqual(GROW);
    expect(backFor("/tang-truong/chieu-cao")).toEqual(GROWTH);
    expect(backFor("/cai-app")).toEqual({ href: "/", label: "Quay lại" });
  });

  // Spec 2026-12-30 R70.
  it("C1/C2: the page Ăn dặm goes back to Lớn lên, or to Hôm nay when opened from it", () => {
    expect(backFor("/an-dam")).toEqual(GROW);
    expect(backFor("/an-dam", q("tu=hom-nay"))).toEqual(HOME);
    expect(backFor("/an-dam", q("tu=lon-len"))).toEqual(GROW);
  });

  // Spec 2026-12-30 R70.
  it("D/C11: the page Lộ trình lights up Lớn lên and goes back to Ăn dặm, whatever the address says", () => {
    const WEANING: Back = { href: "/an-dam", label: "Ăn dặm" };
    expect(activeTab("/an-dam/lo-trinh")).toBe("health");
    expect(backFor("/an-dam/lo-trinh")).toEqual(WEANING);
    expect(backFor("/an-dam/lo-trinh", q("tu=hom-nay"))).toEqual(WEANING);
  });

  // Spec 2026-12-30 R52, R70.
  it("E2/C13: the page Bé đã thử lights up Lớn lên and goes back to Ăn dặm; Khẩn cấp opened from it goes back to it", () => {
    const WEANING: Back = { href: "/an-dam", label: "Ăn dặm" };
    expect(activeTab("/an-dam/da-thu")).toBe("health");
    expect(backFor("/an-dam/da-thu")).toEqual(WEANING);
    expect(backFor("/an-dam/da-thu", q("tu=hom-nay"))).toEqual(WEANING);
    expect(backFor("/khan-cap", q("tu=da-thu"))).toEqual({
      href: "/an-dam/da-thu",
      label: "Bé đã thử",
    });
  });

  // R39.
  it("each of the ten links names the place it came from", () => {
    expect(ROWS).toHaveLength(10);
    for (const [page, query, back] of ROWS)
      expect(backFor(page, q(query)), `${page}?${query}`).toEqual(back);
  });

  // R40 and R89.
  it("a tu the page has no row for gives the page's default", () => {
    // A value that is right on another page.
    expect(backFor("/khan-cap", q("tu=benh"))).toEqual(CARE);
    expect(backFor("/bao-cao", q("tu=hom-nay"))).toEqual(CARE);
    expect(backFor("/thong-ke", q("tu=lon-len"))).toEqual(GROW);
    expect(backFor("/dot-om/chi-tiet", q("tu=dot-om&dot=e1"))).toEqual(
      EPISODES,
    );
    // A page with no row at all.
    expect(backFor("/on-trang", q("tu=hom-nay"))).toEqual(CARE);
    expect(backFor("/dot-om", q("tu=hom-nay"))).toEqual(CARE);
    // Not a value of the table, the names every object has among them.
    for (const tu of [
      "",
      "x",
      "HOM-NAY",
      "hom-nay ",
      "constructor",
      "__proto__",
      "toString",
      "/cai-dat",
      "https://example.org",
    ])
      expect(
        backFor("/trieu-chung", q(`tu=${encodeURIComponent(tu)}`)),
        tu,
      ).toEqual(CARE);
  });

  // R40.
  it("tu=dot-om without dot goes back to the list of episodes", () => {
    for (const page of ["/trieu-chung", "/bao-cao"] as const)
      for (const query of ["tu=dot-om", "tu=dot-om&dot="])
        expect(backFor(page, q(query)), `${page}?${query}`).toEqual(EPISODES);
  });

  // R40.
  it("dot is only ever the encoded value of id, and tu is never an address", () => {
    const dot = "a b&tu=x/../?#";
    expect(
      backFor("/trieu-chung", q(`tu=dot-om&dot=${encodeURIComponent(dot)}`)),
    ).toEqual(episode("a%20b%26tu%3Dx%2F..%2F%3F%23"));
    // Whatever the address says, the way back is a page of the app.
    for (const [page] of ROWS)
      for (const query of [
        "tu=//example.org",
        "tu=dot-om&dot=//example.org",
        "tu=javascript:alert(1)",
      ])
        expect(backFor(page, q(query)).href, `${page}?${query}`).toMatch(
          /^\/(?!\/)/,
        );
  });

  // R41: the tab bar reads the path alone.
  it("the lit tab is that of the page, whatever the back button says", () => {
    const tab: Record<BackPage, ReturnType<typeof activeTab>> = {
      "/khan-cap": "tools",
      "/dot-om": "tools",
      "/dot-om/chi-tiet": "tools",
      "/trieu-chung": "tools",
      "/benh-thuong-gap": "tools",
      "/bao-cao": "tools",
      "/on-trang": "tools",
      "/nhac": "tools",
      "/bong-be": "tools",
      "/an-dam": "health",
      "/an-dam/lo-trinh": "health",
      "/an-dam/da-thu": "health",
      "/thong-ke": "health",
      "/tang-truong/chieu-cao": "health",
      "/cai-app": null,
    };
    for (const [page, query, back] of ROWS) {
      expect(activeTab(page), page).toBe(tab[page]);
      expect(backFor(page, q(query))).toEqual(back);
    }
    expect(Object.keys(tab)).toHaveLength(15);
  });
});
