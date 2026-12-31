import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PhotoZoom } from "./PhotoZoom";

const zoom = (src: string | undefined) =>
  renderToStaticMarkup(
    <PhotoZoom src={src} alt="Ngồi vững" onClose={() => {}} />,
  );
const classesOf = (tag: string | undefined) =>
  /class="([^"]*)"/.exec(tag ?? "")?.[1].split(" ") ?? [];

// Spec 2026-12-31 R70, R74, R76, T23.
describe("PhotoZoom", () => {
  it("C/C11: the photo alone on a black screen, whole, under a round close button", () => {
    const html = zoom("https://x.test/f1/b1/p1.jpg");
    const dialog = /<dialog[^>]*>/.exec(html)?.[0];
    expect(dialog).toContain('aria-label="Ảnh toàn màn hình"');
    expect(classesOf(dialog)).toContain("photo-stage");

    const image = /<img[^>]*>/.exec(html)?.[0];
    expect(image).toContain('src="https://x.test/f1/b1/p1.jpg"');
    expect(image).toContain('alt="Ngồi vững"');
    expect(classesOf(image)).toEqual(
      expect.arrayContaining(["touch-none", "object-contain"]),
    );
    // R74: whole and in the middle each time it opens.
    expect(image).toContain("transform:translate(0px, 0px) scale(1)");

    expect(html.match(/<button/g)).toHaveLength(1);
    const close = /<button[^>]*>/.exec(html)?.[0];
    expect(close).toContain('aria-label="Đóng"');
    expect(classesOf(close)).toEqual(
      expect.arrayContaining(["size-11", "photo-dim", "photo-ink"]),
    );
    expect(close).toContain("env(safe-area-inset-top)");
    expect(html).not.toContain("Cần mạng");
  });

  it("C/C12: no link yet: a line in place of the photo, and the button still there", () => {
    const html = zoom(undefined);
    expect(html).toContain(">Cần mạng để xem ảnh.</p>");
    expect(html).not.toContain("<img");
    expect(html).toContain('aria-label="Đóng"');
  });
});
