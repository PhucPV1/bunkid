import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GUIDES, OfflineView } from "./OfflineView";

describe("OfflineView", () => {
  it("a large title, a glass retry card and the cached guides as plain links", () => {
    const html = renderToStaticMarkup(
      <OfflineView cached={GUIDES.slice(0, 2)} onRetry={() => {}} />,
    );
    expect(html).toContain(">Bạn đang mất mạng</h1>");
    expect(html).toContain("Những trang đã mở trước đó vẫn xem được.");
    expect(html).toMatch(/min-h-\[50px\][^>]*>Thử lại<\/button>/);
    expect(html).toContain(">Xem được khi mất mạng</h2>");
    expect(html).toContain('<a href="/khan-cap"');
    expect(html).toContain(">Khẩn cấp<");
    expect(html).not.toContain('href="/trieu-chung"');
    expect(html).not.toContain("divide-y");
  });

  it("no list when nothing is cached", () => {
    const html = renderToStaticMarkup(
      <OfflineView cached={[]} onRetry={() => {}} />,
    );
    expect(html).not.toContain("Xem được khi");
  });

  // Spec 2026-12-24 (lần 2) R43: the five pages carry the names they have in
  // the app, and the page says "mất mạng".
  it("names the five guides as the app names them", () => {
    expect(GUIDES).toEqual([
      { href: "/khan-cap", label: "Khẩn cấp" },
      { href: "/tiem-chung", label: "Tiêm chủng" },
      { href: "/trieu-chung", label: "Kiểm tra triệu chứng" },
      { href: "/bong-be", label: "Bồng bế" },
      { href: "/phat-trien", label: "Mốc phát triển" },
    ]);
  });

  it("never says offline", () => {
    const html = renderToStaticMarkup(
      <OfflineView cached={GUIDES} onRetry={() => {}} />,
    );
    expect(html).not.toMatch(/offline/i);
    expect(html).not.toContain("Thông tin khẩn cấp");
  });
});
