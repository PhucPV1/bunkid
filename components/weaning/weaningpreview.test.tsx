import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WEANING, WEANING_SOURCES } from "@/lib/content/weaning";
import { NOW } from "@/lib/rules/testMeals";
import type { Baby } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { WeaningPreview } from "./WeaningPreview";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

// React writes "<!-- -->" between the pieces of a text; it is dropped.
const draw = (dob: string) =>
  renderToStaticMarkup(
    <WeaningPreview baby={{ id: "b1", name: "Bun", dob } as Baby} />,
  ).replaceAll("<!-- -->", "");
// Each mark is found after the one before it.
const expectOrder = (html: string, marks: string[]) => {
  let from = 0;
  for (const mark of marks) {
    const at = html.indexOf(mark, from);
    expect(at, mark).toBeGreaterThan(-1);
    from = at + mark.length;
  }
};
const links = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gs)].map(
    ([, href, inner]) => ({ href, inner }),
  );

// Spec 2026-12-30 R76 (T21): the page Ăn dặm in the thirty days before it opens.
describe("WeaningPreview", () => {
  it("D/C32: counts the days, lists the signs of readiness with their sources, and leads to the milestones and the road", () => {
    // 163 days old.
    const html = draw("2026-07-20");
    expectOrder(html, [
      ">Ăn dặm</h1>",
      ">Bun · 5 tháng 10 ngày</p>",
      ">Bun sắp ăn dặm</h2>",
      ">Còn 20 ngày nữa Kim Bun mở phần ghi bữa ăn dặm. Bé sẵn sàng khi có các dấu hiệu này:</p>",
      "<ul",
      `>${WEANING_SOURCES}</p>`,
      'href="/phat-trien"',
      'href="/an-dam/lo-trinh"',
    ]);

    expect(WEANING.readiness).toHaveLength(5);
    const signs = html
      .slice(html.indexOf("<ul"), html.indexOf("</ul>"))
      .split("<li")
      .slice(1);
    expect(signs).toHaveLength(5);
    signs.forEach((sign, index) => {
      expect(sign).toContain(`>${WEANING.readiness[index]}<`);
      expect(sign.split("<svg")).toHaveLength(2);
      expect(sign).toMatch(
        new RegExp(
          `<svg[^>]*class="[^"]*\\btext-good\\b[^"]*"[^>]*><path d="${ICON_PATHS.check}"`,
        ),
      );
    });

    const [back, milestones, road, ...others] = links(html);
    expect(others).toEqual([]);
    expect(back.href).toBe("/suc-khoe");
    expect(back.inner).toContain("Lớn lên");
    expect(milestones.href).toBe("/phat-trien");
    expectOrder(milestones.inner, [
      "bg-cat-diaper",
      ICON_PATHS.star,
      ">Mốc phát triển<",
      ">Các mốc 6 tháng<",
    ]);
    expect(road.href).toBe("/an-dam/lo-trinh");
    expectOrder(road.inner, [
      "bg-cat-tummy",
      ICON_PATHS.flag,
      ">Lộ trình<",
      ">Xem trước giai đoạn 6–8 tháng<",
    ]);

    // Nothing here writes a meal or speaks of one.
    expect(html).not.toContain("Ghi bữa");
    expect(html).not.toContain("Ăn dặm hôm nay");

    // 182 days old: the last day of the reading pages.
    expect(draw("2026-07-01")).toContain(
      ">Còn 1 ngày nữa Kim Bun mở phần ghi bữa ăn dặm. ",
    );
  });
});
