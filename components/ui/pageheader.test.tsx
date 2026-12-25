import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ICON_PATHS } from "@/lib/ui/icons";
import { COMPACT_AFTER_PX, PageHeader, PageHeaderView } from "./PageHeader";
import { hostElements } from "./testTree";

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

  // Spec 2026-12-24 (lần 2) R62: a back button that stays on the page.
  describe("a back button with onClick in place of href", () => {
    const TITLE = "Kiểm tra triệu chứng";
    const classOf = (html: string, tag: string) =>
      new RegExp(`<${tag} [^>]*class="([^"]*)"[^>]*>`).exec(
        html.slice(html.indexOf("<header")),
      )?.[1];

    it("is a button with the look of the link, and no link", () => {
      const html = renderToStaticMarkup(
        <PageHeaderView
          title={TITLE}
          back={{ label: "Sửa câu trả lời", onClick: () => {} }}
          compact={false}
        />,
      );
      const link = renderToStaticMarkup(
        <PageHeaderView
          title={TITLE}
          back={{ href: "/tien-ich", label: "Chăm sóc" }}
          compact={false}
        />,
      );
      expect(html).not.toContain("<a ");
      expect(link).not.toContain("<button");
      expect(html).toMatch(
        /<header[^>]*><div class="flex items-center justify-between gap-3"><button type="button" class="[^"]*"><svg[^>]*>.*?<\/svg>Sửa câu trả lời<\/button><\/div>/,
      );
      expect(html).toContain(`d="${ICON_PATHS.chevronLeft}"`);
      expect(classOf(html, "button")).toBe(classOf(link, "a"));
      expect(classOf(html, "button")?.split(" ")).toContain("min-h-11");
    });

    it("a press calls onClick", () => {
      const onClick = vi.fn();
      const [button, ...rest] = hostElements(
        PageHeaderView({
          title: TITLE,
          back: { label: "Sửa câu trả lời", onClick },
          compact: false,
        }),
        "button",
      );
      expect(rest).toEqual([]);
      expect(button.props.type).toBe("button");
      (button.props.onClick as () => void)();
      expect(onClick).toHaveBeenCalledOnce();
    });

    it("the pending pill stands on its row as beside a link", () => {
      const html = renderToStaticMarkup(
        <PageHeaderView
          title={TITLE}
          back={{ label: "Sửa câu trả lời", onClick: () => {} }}
          compact={false}
          pill={() => <p>pill</p>}
        />,
      );
      expect(html).toContain("Sửa câu trả lời</button><p>pill</p></div>");
      expect(html.match(/<p>pill<\/p>/g)).toHaveLength(1);
    });
  });

  // Spec 2026-12-24 (lần 2) R48.
  it("a small title is 30 px on a 36 px line; nothing else changes", () => {
    const view = (small: boolean) =>
      renderToStaticMarkup(
        <PageHeaderView
          title="Kiểm tra triệu chứng"
          subtitle="Bun"
          back={{ href: "/tien-ich", label: "Chăm sóc" }}
          small={small}
          compact={false}
        />,
      );
    expect(view(true)).toContain(
      '<h1 class="text-[30px] leading-9 font-bold text-ink">Kiểm tra triệu chứng</h1>',
    );
    expect(view(true)).not.toContain("text-[34px]");
    expect(
      view(true).replace("text-[30px] leading-9", "text-[34px] leading-[41px]"),
    ).toBe(view(false));
  });

  // Spec 2026-12-24 (lần 2) R29 and R30: the pill "n mục chờ đồng bộ" sits in
  // the head of the page. The stub shows where it lands and in which form.
  describe("with a pending pill", () => {
    const Pill = ({ short }: { short?: boolean }) => (
      <p>pill:{short ? "short" : "full"}</p>
    );
    const BACK = { href: "/", label: "Hôm nay" };
    const ACTION = <button type="button">Thêm</button>;
    const view = (props: Partial<Parameters<typeof PageHeaderView>[0]>) =>
      renderToStaticMarkup(
        <PageHeaderView
          title="Nhật ký"
          compact={false}
          pill={Pill}
          {...props}
        />,
      );

    // R29.
    it("with a back button: on that button's row, at its right end, centred", () => {
      for (const html of [
        view({ back: BACK }),
        view({ back: BACK, action: ACTION }),
      ]) {
        expect(html).toMatch(
          /<header[^>]*><div class="flex items-center justify-between gap-3"><a [^>]*href="\/"[^>]*>.*?Hôm nay<\/a><p>pill:full<\/p><\/div><div class="flex items-end/,
        );
        expect(html.match(/pill:/g)).toHaveLength(1);
      }
      // The title row is as it was: its button alone after the title.
      expect(view({ back: BACK, action: ACTION })).toContain(
        '>Nhật ký</h1><button type="button">Thêm</button></div>',
      );
    });

    // R30.
    it("without a back button: at the right end of the title row, in full", () => {
      const html = view({});
      expect(html).toContain(
        '>Nhật ký</h1><div class="flex shrink-0 items-center gap-2"><p>pill:full</p></div></div>',
      );
      expect(html.match(/pill:/g)).toHaveLength(1);
    });

    it("without a back button, beside the title row's button: short, 8 px to its left", () => {
      const html = view({ action: ACTION });
      expect(html).toContain(
        '>Nhật ký</h1><div class="flex shrink-0 items-center gap-2"><p>pill:short</p><button type="button">Thêm</button></div></div>',
      );
      expect(html.match(/pill:/g)).toHaveLength(1);
    });

    it("takes no row of its own: the subtitle, or the end of the header, follows the title row", () => {
      expect(view({ subtitle: "Bun · 3 tháng" })).toContain(
        '<p>pill:full</p></div></div><p class="px-1 text-[15px] leading-5 text-muted">Bun · 3 tháng</p></header>',
      );
      for (const props of [{}, { action: ACTION }, { back: BACK }])
        expect(view(props).endsWith("</div></header>")).toBe(true);
    });

    it("is not in the compact bar", () => {
      const html = renderToStaticMarkup(
        <PageHeaderView title="Nhật ký" compact pill={Pill} />,
      );
      expect(html.slice(0, html.indexOf("<header"))).not.toContain("pill:");
    });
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
