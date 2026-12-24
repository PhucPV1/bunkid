import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ICON_PATHS } from "@/lib/ui/icons";
import { COMPACT_AFTER_PX, PageHeader, PageHeaderView } from "./PageHeader";

describe("PageHeaderView", () => {
  it("shows a 34 pt large title and hides the compact bar at the top", () => {
    const html = renderToStaticMarkup(
      <PageHeaderView title="Sức khỏe" compact={false} />,
    );
    expect(html).toContain(
      '<h1 class="text-[34px] leading-[41px] font-bold text-ink">Sức khỏe</h1>',
    );
    expect(html).toContain("pointer-events-none opacity-0");
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("<a ");
  });

  it("shows the compact glass bar once scrolled", () => {
    const html = renderToStaticMarkup(
      <PageHeaderView title="Sức khỏe" compact />,
    );
    expect(html).toContain("glass-strong");
    expect(html).toContain("opacity-100");
    expect(html).toContain("h-[calc(env(safe-area-inset-top)+44px)]");
    expect(html).toContain(">Sức khỏe</span>");
    expect(html).toContain("duration-[160ms]");
  });

  it("a child page has a back pill and a right-side action", () => {
    const html = renderToStaticMarkup(
      <PageHeaderView
        title="Cài đặt"
        back={{ href: "/", label: "Hôm nay" }}
        action={<button type="button">Thêm</button>}
        compact={false}
      />,
    );
    expect(html).toContain('href="/"');
    expect(html).toContain(`d="${ICON_PATHS.chevronLeft}"`);
    expect(html).toContain("Hôm nay</a>");
    expect(html).toContain("min-h-11");
    expect(html).toContain('<button type="button">Thêm</button>');
  });
  // Spec 2026-12-24 R35.
  it("a subtitle is a muted line under the large title, with the title's left margin", () => {
    const html = renderToStaticMarkup(
      <PageHeaderView
        title="Lớn lên"
        subtitle="Bun · 3 tháng"
        compact={false}
      />,
    );
    expect(html).toContain(
      '</div><p class="px-1 text-[15px] leading-5 text-muted">Bun · 3 tháng</p></header>',
    );
    expect(html.indexOf(">Lớn lên</h1>")).toBeLessThan(
      html.indexOf(">Bun · 3 tháng</p>"),
    );
  });

  it("the compact bar shows the title only, never the subtitle", () => {
    const html = renderToStaticMarkup(
      <PageHeaderView title="Lớn lên" subtitle="Bun · 3 tháng" compact />,
    );
    const bar = html.slice(0, html.indexOf("<header"));
    expect(bar).toContain(">Lớn lên</span>");
    expect(bar).not.toContain("Bun · 3 tháng");
    expect(html.match(/Bun · 3 tháng/g)).toHaveLength(1);
  });

  it("no subtitle, no line", () => {
    expect(
      renderToStaticMarkup(<PageHeaderView title="Lớn lên" compact={false} />),
    ).not.toContain("<p");
  });

  it("keeps the compact bar below the old z-20 sheets", () => {
    const html = renderToStaticMarkup(
      <PageHeaderView title="Sức khỏe" compact />,
    );
    expect(html).toContain(" z-10 ");
    expect(html).not.toContain("z-30");
  });
});

describe("PageHeader", () => {
  it("starts expanded and compacts after 40 px", () => {
    expect(COMPACT_AFTER_PX).toBe(40);
    expect(renderToStaticMarkup(<PageHeader title="Sức khỏe" />)).toContain(
      "opacity-0",
    );
  });
});
