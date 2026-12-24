import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type NavItem, TOOLS } from "@/lib/nav";
import { ICON_PATHS } from "@/lib/ui/icons";
import { NavCard } from "./NavCard";
import { artMark } from "./testTree";

const LINE = "line-clamp-2 text-[13px] leading-[18px]";
const ROUND = "flex size-9 items-center justify-center rounded-full";
// A card with a line icon: none of the app's own cards is one any more.
const PLAIN: NavItem = {
  label: "Ghi chú",
  href: "/ghi-chu",
  icon: "doc",
  color: "cat-med",
  detail: "Một dòng mô tả",
};

// Spec 2026-11-25 §3.5 and 2026-12-24 R34.
describe("NavCard", () => {
  it("is a glass link, 128 px tall at least, with the name and the description", () => {
    const html = renderToStaticMarkup(<NavCard item={TOOLS[0]} />);
    expect(html).toContain(
      '<a class="glass flex min-h-32 flex-col gap-1.5 rounded-[26px] p-4 text-ink" href="/on-trang">',
    );
    expect(html).toContain('<span class="text-base font-bold">Ồn trắng</span>');
    expect(html).toContain(
      `<span class="${LINE} text-muted">Tiếng ồn đều giúp bé dễ ngủ</span>`,
    );
  });

  it("an item with an art icon draws it at 44 px, with no tinted round icon", () => {
    const html = renderToStaticMarkup(<NavCard item={TOOLS[0]} />);
    expect(html).toContain(
      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">',
    );
    expect(html).toContain(artMark("noise"));
    expect(html).not.toContain(ROUND);
    expect(html).not.toContain("size-9");
    expect(html).not.toContain(`d="${ICON_PATHS.wave}"`);
  });

  it("each card of Tiện ích draws its own art icon", () => {
    for (const item of TOOLS) {
      const html = renderToStaticMarkup(<NavCard item={item} />);
      expect(html.match(/<svg /g), item.label).toHaveLength(1);
      expect(html, item.label).toContain(artMark(item.art!));
    }
  });

  it("an item without an art icon keeps the tinted round line icon", () => {
    const html = renderToStaticMarkup(<NavCard item={PLAIN} />);
    expect(html).toContain(`${ROUND} bg-cat-med/15 text-cat-med`);
    expect(html).toContain(`d="${ICON_PATHS.doc}"`);
    expect(html).not.toContain('viewBox="0 0 64 64"');
    expect(html).toContain('<span class="text-base font-bold">Ghi chú</span>');
    expect(html).toContain(
      `<span class="${LINE} text-muted">Một dòng mô tả</span>`,
    );
  });
});
