import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements, hostElements } from "@/components/ui/testTree";
import { photoPaths } from "@/lib/rules/photos";
import type { PhotoRow } from "@/lib/supabase/rows";
import { PhotoBookView } from "./PhotoBook";

type ViewProps = ComponentProps<typeof PhotoBookView>;

const DOB = "2026-08-15";
const photo = (id: string, extra: Partial<PhotoRow> = {}) =>
  ({
    id,
    baby_id: "b1",
    storage_path: `f1/b1/${id}.jpg`,
    taken_on: "2026-12-20",
    title: null,
    caption: null,
    visit_id: null,
    created_by: "u1",
    ...extra,
  }) as PhotoRow;
const url = (id: string) => `https://x.test/f1/b1/${id}.jpg`;
const linksOf = (rows: readonly PhotoRow[]) =>
  Object.fromEntries(
    photoPaths(rows).map((path) => [path, `https://x.test/${path}`]),
  );
const NOTE = "Bé cười cả buổi. ".repeat(12).slice(0, 200);
const five = [
  photo("p1"),
  photo("p2"),
  photo("p3", { title: "Ngồi vững", caption: NOTE }),
  photo("p4"),
  photo("p5"),
];
const html = (node: ReactNode) =>
  renderToStaticMarkup(node).replaceAll("<!-- -->", "");

const viewProps = (over: Partial<ViewProps> = {}): ViewProps => ({
  photos: five,
  index: 2,
  links: linksOf(over.photos ?? five),
  dob: DOB,
  broken: new Set(),
  onGo: vi.fn(),
  onZoom: vi.fn(),
  onBroken: vi.fn(),
  onClose: vi.fn(),
  ...over,
});
const view = (over: Partial<ViewProps> = {}) =>
  html(<PhotoBookView {...viewProps(over)} />);
// The markup of each page: from its own tag up to the next page.
const pagesOf = (page: string) =>
  page
    .split(/(?=<[a-z]+ data-page)/)
    .slice(1)
    .map((part) => part.slice(0, part.indexOf("</article>")));
const classesOf = (tag: string | undefined) =>
  /class="([^"]*)"/.exec(tag ?? "")?.[1].split(" ") ?? [];
// Each page is memoised, so the tree of the book holds it uncalled: call it.
const pageTrees = (tree: ReactElement) =>
  findElements(tree, (el) => typeof el.type === "object").map((el) =>
    (el.type as unknown as { type: (props: unknown) => ReactElement }).type(
      el.props,
    ),
  );

// Spec 2026-12-31 §7.5, T16.
describe("PhotoBookView", () => {
  it("C/C17: a full-screen dialog; one page a photo on a snapping strip; only the photo and its two neighbours load", () => {
    const page = view();
    const dialog = /<dialog[^>]*>/.exec(page)?.[0];
    expect(page.match(/<dialog/g)).toHaveLength(1);
    expect(classesOf(dialog)).toEqual(
      expect.arrayContaining(["bg-bg", "h-dvh", "open:flex"]),
    );
    expect(classesOf(dialog)).not.toContain("flex");
    expect(dialog).toContain("env(safe-area-inset-top)");
    expect(page).toContain("data-backdrop");
    expect(page).toContain("max-w-md");
    expect(page).toContain(">3 / 5</span>");
    expect(page).toMatch(/<button type="button"[^>]*>.*?Sổ kỷ niệm<\/button>/);

    const strip = /<div[^>]*snap-x[^>]*>/.exec(page)?.[0];
    expect(classesOf(strip)).toEqual(
      expect.arrayContaining(["snap-x", "snap-mandatory", "overflow-x-auto"]),
    );
    expect(strip).toContain("touch-action:pan-x pan-y");

    const pages = pagesOf(page);
    expect(pages).toHaveLength(5);
    for (const one of pages)
      expect(classesOf(one)).toEqual(
        expect.arrayContaining(["snap-center", "snap-always"]),
      );
    const sources = pages.map((one) => /<img src="([^"]*)"/.exec(one)?.[1]);
    expect(sources).toEqual([
      undefined,
      url("p2"),
      url("p3"),
      url("p4"),
      undefined,
    ]);
    expect(page.match(/<img /g)).toHaveLength(3);
    const grey = pages.map((one) => /aspect-square[^"]*bg-line/.test(one));
    expect(grey).toEqual([true, false, false, false, true]);
  });

  it("C/C18: the photo whole, its words in full under it; a long page scrolls by itself", () => {
    const [, second, third, fourth] = pagesOf(view());
    const image = /<img[^>]*>/.exec(third)?.[0];
    expect(classesOf(image)).toEqual(
      expect.arrayContaining([
        "max-w-full",
        "max-h-[calc(100dvh-400px)]",
        "rounded-[18px]",
      ]),
    );
    expect(image).toContain('alt="Ngồi vững"');
    expect(third).not.toContain("object-cover");
    expect(third).toContain(">Ngồi vững</h2>");
    expect(third).toContain(">20/12/2026 · 4 tháng 5 ngày</p>");
    expect(NOTE).toHaveLength(200);
    expect(third).toContain(`>${NOTE}</p>`);
    expect(third).not.toMatch(/line-clamp|truncate/);
    expect(classesOf(third)).toContain("overflow-y-auto");
    // A photo without a name says neither its day nor its age twice.
    expect(fourth).toContain(">4 tháng 5 ngày</h2>");
    expect(fourth).toContain(">20/12/2026</p>");

    expect(third).toContain('aria-label="Xem toàn màn hình"');
    expect(second).not.toContain("Xem toàn màn hình");
    expect(fourth).not.toContain("Xem toàn màn hình");
  });

  it("C/C19: the arrow keys and a neighbour turn the page, up to the ends; the photo itself opens full screen", () => {
    const press = (props: ViewProps, key: string) => {
      const [dialog] = hostElements(PhotoBookView(props), "dialog");
      const preventDefault = vi.fn();
      (dialog.props.onKeyDown as (event: unknown) => void)({
        key,
        preventDefault,
      });
    };
    const props = viewProps();
    press(props, "ArrowRight");
    press(props, "ArrowLeft");
    press(props, "a");
    expect(vi.mocked(props.onGo).mock.calls).toEqual([[3], [1]]);

    const last = viewProps({ index: 4 });
    press(last, "ArrowRight");
    const first = viewProps({ index: 0 });
    press(first, "ArrowLeft");
    expect(last.onGo).not.toHaveBeenCalled();
    expect(first.onGo).not.toHaveBeenCalled();

    // A press runs its own handler, then the one of the page around it.
    const touched = viewProps();
    const pages = pageTrees(PhotoBookView(touched));
    const tap = (index: number) => {
      const [button] = hostElements(pages[index], "button");
      (button?.props.onClick as (() => void) | undefined)?.();
      (
        (pages[index].props as { onClick?: () => void }).onClick as
          (() => void) | undefined
      )?.();
    };
    tap(3);
    expect(vi.mocked(touched.onGo).mock.calls).toEqual([[3]]);
    expect(touched.onZoom).not.toHaveBeenCalled();
    tap(2);
    expect(touched.onZoom).toHaveBeenCalledOnce();
    expect(touched.onGo).toHaveBeenCalledOnce();
  });

  it("C/C20: no link yet: a grey square; a file that cannot be drawn: a line; the words stay", () => {
    const waiting = pagesOf(view({ links: {} }))[2];
    expect(waiting).toMatch(/aspect-square[^"]*bg-line/);
    expect(waiting).not.toContain("<img");
    expect(waiting).not.toContain("Không tải được ảnh.");
    expect(waiting).toContain(">Ngồi vững</h2>");

    const broken = pagesOf(view({ broken: new Set([url("p3")]) }))[2];
    expect(broken).toContain("Không tải được ảnh.");
    expect(broken).not.toContain("<img");
    expect(broken).toContain(">Ngồi vững</h2>");
    expect(broken).toContain(NOTE);

    // The picture reports the link that failed, so a newly signed one is tried.
    const props = viewProps();
    const [image] = hostElements(pageTrees(PhotoBookView(props))[2], "img");
    (image.props.onError as () => void)();
    expect(props.onBroken).toHaveBeenCalledWith(url("p3"));
  });
});
