import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { artMark } from "@/components/ui/testTree";
import { CONDITIONS } from "@/lib/content/conditions";
import {
  CARE_SICK,
  CARE_SOOTHE,
  HEALTH_EMERGENCY,
  HEALTH_GROWTH,
  HEALTH_TILES,
} from "@/lib/nav";
import { ICON_PATHS } from "@/lib/ui/icons";
import { ToolsScreen } from "./ToolsScreen";

const TITLE = '<h2 class="mx-1 text-xl leading-[26px] font-bold text-ink">';

// Spec 2026-12-24 (lần 2) R35: the Chăm sóc tab.
describe("ToolsScreen", () => {
  const html = renderToStaticMarkup(<ToolsScreen />);
  const sick = html.slice(html.indexOf(">Khi bé ốm<"), html.indexOf(">Dỗ bé<"));
  const soothe = html.slice(html.indexOf(">Dỗ bé<"));
  const inOrder = (part: string, hrefs: string[]) => {
    const at = hrefs.map((href) => part.indexOf(`href="${href}"`));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  };

  it("has the large title Chăm sóc and no back link", () => {
    expect(html).toContain(">Chăm sóc</h1>");
    expect(html).not.toContain("Tiện ích");
    expect(html).not.toContain(ICON_PATHS.chevronLeft);
  });

  it("has two sections under 20 px titles: Khi bé ốm, then Dỗ bé", () => {
    expect(html.match(/<h2 /g)).toHaveLength(2);
    expect(html).toContain(`${TITLE}Khi bé ốm</h2>`);
    expect(html).toContain(`${TITLE}Dỗ bé</h2>`);
    expect(html.indexOf(">Khi bé ốm<")).toBeLessThan(html.indexOf(">Dỗ bé<"));
    expect(
      html.match(/<section class="flex flex-col gap-2\.5">/g),
    ).toHaveLength(2);
  });

  it("Khi bé ốm opens with the red emergency card, as the Lớn lên page drew it", () => {
    expect(sick).toContain(
      '</h2><a class="flex items-center gap-3.5 rounded-[26px] border border-danger/30 bg-danger-soft/75 p-4 text-danger-ink backdrop-blur-xl" href="/khan-cap">',
    );
    expect(sick).toContain(
      '<span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger">',
    );
    expect(sick).toContain(`d="${ICON_PATHS.phone}"`);
    expect(sick).toContain(
      `<span class="text-[17px] font-bold">${HEALTH_EMERGENCY.label}</span><span class="text-[13px]">${HEALTH_EMERGENCY.detail}</span>`,
    );
    expect(soothe).not.toContain('href="/khan-cap"');
  });

  it("Khi bé ốm: then a two-column grid of four tiles, in spec order", () => {
    expect(sick).toContain('</a><div class="grid grid-cols-2 gap-2.5"><a ');
    expect(sick.match(/min-h-28/g)).toHaveLength(4);
    inOrder(sick, ["/khan-cap", ...CARE_SICK.map((item) => item.href)]);
    for (const [label, detail] of [
      ["Kiểm tra triệu chứng", "Biết khi nào cần đi khám"],
      ["Đợt ốm", "Sốt, thuốc, triệu chứng theo ngày"],
      ["Bệnh thường gặp", `${CONDITIONS.articles.length} bài`],
      ["Báo cáo cho bác sĩ", "In A4, 7 hoặc 14 ngày"],
    ]) {
      expect(sick).toContain(`>${label}</span>`);
      expect(sick).toContain(`>${detail}</span>`);
    }
  });

  it("Dỗ bé: a three-column grid of three tiles, in spec order", () => {
    expect(soothe).toContain('</h2><div class="grid grid-cols-3 gap-2.5"><a ');
    expect(soothe.match(/min-h-28/g)).toHaveLength(3);
    inOrder(
      soothe,
      CARE_SOOTHE.map((item) => item.href),
    );
    for (const [label, detail] of [
      ["Ồn trắng", "Dễ ngủ"],
      ["Nhạc", "Ru ngủ"],
      ["Bồng bế", "Tư thế"],
    ]) {
      expect(soothe).toContain(`>${label}</span>`);
      expect(soothe).toContain(`>${detail}</span>`);
    }
  });

  it("the icons: symptom and temp art, book and doc lines, then noise, music and holding art", () => {
    for (const name of ["symptom", "temp"] as const)
      expect(sick).toContain(artMark(name));
    for (const name of ["book", "doc"] as const)
      expect(sick).toContain(`d="${ICON_PATHS[name]}"`);
    for (const name of ["noise", "music", "holding"] as const)
      expect(soothe).toContain(artMark(name));
    expect(
      html.match(/viewBox="0 0 64 64" width="40" height="40"/g),
    ).toHaveLength(5);
  });

  it("links none of the Lớn lên pages", () => {
    for (const item of [HEALTH_GROWTH, ...HEALTH_TILES])
      expect(html).not.toContain(`href="${item.href}"`);
    expect(html).not.toContain('href="/suc-khoe"');
  });
});
