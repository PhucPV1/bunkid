import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { artMark } from "@/components/ui/testTree";
import { HEALTH_SICK, HEALTH_TILES, TOOLS } from "@/lib/nav";
import { ICON_PATHS } from "@/lib/ui/icons";
import { ToolsScreen } from "./ToolsScreen";

// Spec 2026-11-25 §3.5 and 2026-12-24 R33, R34.
describe("ToolsScreen", () => {
  const html = renderToStaticMarkup(<ToolsScreen />);

  it("has the large title and no back link", () => {
    expect(html).toContain(">Tiện ích</h1>");
    expect(html).not.toContain(ICON_PATHS.chevronLeft);
  });

  it("is one two-column grid of three tall cards, in spec order", () => {
    expect(html.match(/grid grid-cols-2 gap-2\.5/g)).toHaveLength(1);
    expect(html.match(/min-h-32/g)).toHaveLength(3);
    const order = TOOLS.map((item) => html.indexOf(`href="${item.href}"`));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("each card has its art icon, name and description, and no line icon", () => {
    for (const item of TOOLS) {
      expect(html).toContain(artMark(item.art!));
      expect(html).not.toContain(`d="${ICON_PATHS[item.icon]}"`);
      expect(html).toContain(`>${item.label}</span>`);
      expect(html).toContain(`>${item.detail}</span>`);
    }
    expect(
      html.match(/viewBox="0 0 64 64" width="44" height="44"/g),
    ).toHaveLength(3);
  });

  it("links none of the Lớn lên pages, the photos among them", () => {
    for (const item of [...HEALTH_TILES, ...HEALTH_SICK])
      expect(html).not.toContain(`href="${item.href}"`);
    expect(html).not.toContain('href="/anh"');
    expect(html).not.toContain(">Ảnh<");
  });
});
