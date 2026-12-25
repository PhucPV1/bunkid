import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { artMark } from "@/components/ui/testTree";
import { CARE_SICK, CARE_SOOTHE } from "@/lib/nav";
import { ICON_PATHS } from "@/lib/ui/icons";
import { CareTile } from "./CareTile";

// text-balance: a name or a line that wraps does not leave one word alone.
const NAME = "text-base leading-[21px] font-bold text-balance";
const DETAIL = "text-[13px] leading-[18px] text-balance text-muted";
const CHIP =
  "flex size-10 items-center justify-center rounded-full bg-accent-tint text-accent-text";

// Spec 2026-12-24 (lần 2) R35.
describe("CareTile", () => {
  it("is a glass link with 24 px corners, 112 px tall at least, the name over one muted line", () => {
    const html = renderToStaticMarkup(<CareTile item={CARE_SICK[0]} />);
    expect(html).toContain(
      '<a class="glass flex min-h-28 flex-col items-start gap-1.5 rounded-3xl p-3.5 text-ink" href="/trieu-chung">',
    );
    expect(
      html.endsWith(
        `<span class="${NAME}">Kiểm tra triệu chứng</span><span class="${DETAIL}">Biết khi nào cần đi khám</span></a>`,
      ),
    ).toBe(true);
  });

  it("an art icon is drawn at 40 px, with no round chip", () => {
    const html = renderToStaticMarkup(<CareTile item={CARE_SOOTHE[0]} />);
    expect(html).toContain(
      '<svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">',
    );
    expect(html).toContain(artMark("noise"));
    expect(html).not.toContain("size-10");
    expect(html.match(/<svg /g)).toHaveLength(1);
  });

  it("a line icon is 20 px in a 40 px round chip of the accent tint", () => {
    const html = renderToStaticMarkup(<CareTile item={CARE_SICK[3]} />);
    expect(html).toContain(
      `<span class="${CHIP}"><svg width="20" height="20" viewBox="0 0 24 24"`,
    );
    expect(html).toContain(`d="${ICON_PATHS.doc}"`);
    expect(html).not.toContain('viewBox="0 0 64 64"');
    expect(html.match(/<svg /g)).toHaveLength(1);
  });

  it("each of the seven tiles draws one icon, its own", () => {
    for (const item of [...CARE_SICK, ...CARE_SOOTHE]) {
      const html = renderToStaticMarkup(<CareTile item={item} />);
      expect(html.match(/<svg /g), item.label).toHaveLength(1);
      expect(html, item.label).toContain(
        "art" in item.icon
          ? artMark(item.icon.art)
          : `d="${ICON_PATHS[item.icon.line]}"`,
      );
    }
  });
});
