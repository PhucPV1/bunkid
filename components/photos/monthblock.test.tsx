import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { hostElements } from "@/components/ui/testTree";
import { photoMonths, thumbPath } from "@/lib/rules/photos";
import type { PhotoRow } from "@/lib/supabase/rows";
import { MonthBlock } from "./MonthBlock";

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
// `count` photos of the fourth month: p1 is its cover, p2, p3, … are its rest.
const photos = (count: number, cover: Partial<PhotoRow> = {}) =>
  Array.from({ length: count }, (_, i) =>
    photo(`p${i + 1}`, i === 0 ? cover : {}),
  );
const monthOf = (list: PhotoRow[]) => photoMonths(list, DOB, [])[0];

const full = (row: PhotoRow) => `https://x.test/${row.id}.jpg`;
const small = (row: PhotoRow) => `https://x.test/${row.id}.thumb.jpg`;
const linksOf = (list: PhotoRow[]) =>
  Object.fromEntries(
    list.flatMap((row) => [
      [row.storage_path, full(row)],
      [thumbPath(row.storage_path), small(row)],
    ]),
  );

const buttonsIn = (html: string): string[] =>
  html.match(/<button.*?<\/button>/g) ?? [];
const draw = (
  list: PhotoRow[],
  { links = linksOf(list), open = false } = {},
) => {
  // React writes "<!-- -->" between the pieces of a text; it is dropped.
  const html = renderToStaticMarkup(
    <MonthBlock
      month={monthOf(list)}
      links={links}
      open={open}
      onUnfold={() => {}}
      onOpen={() => {}}
    />,
  ).replaceAll("<!-- -->", "");
  return { html, buttons: buttonsIn(html) };
};
const labelOf = (button: string) => /aria-label="([^"]*)"/.exec(button)?.[1];
const imgOf = (button: string) => /<img [^>]*>/.exec(button)?.[0];

// Spec 2026-12-31 R33–R38.
describe("MonthBlock", () => {
  it("B/C5: the cover is a large square of the file, with the month, the count and its name on a dark foot", () => {
    const { buttons } = draw(photos(12, { title: "Ngồi vững" }));
    const cover = buttons[0];
    expect(labelOf(cover)).toBe("4 tháng tuổi, 12 ảnh, ảnh bìa: Ngồi vững");
    expect(cover).toMatch(/^<button [^>]*class="[^"]*rounded-\[26px\]/);
    const img = imgOf(cover);
    expect(img).toContain('src="https://x.test/p1.jpg"');
    expect(img).toContain('alt=""');
    expect(img).toContain('loading="lazy"');
    expect(img).toContain("aspect-square");
    expect(img).toContain("object-cover");
    expect(img).toContain("object-[50%_25%]");
    const [, classes, words] =
      /<span class="([^"]*photo-shade[^"]*)">(.*)<\/span><\/button>$/.exec(
        cover,
      ) ?? [];
    expect(classes).toContain("photo-ink");
    expect(words).toContain(">4 tháng tuổi</span>");
    expect(words).toContain(">12 ảnh · Ngồi vững</span>");
  });

  it("B/C6: a cover with no name: only the count, and the day names it for a screen reader", () => {
    const cover = draw(photos(12)).buttons[0];
    expect(cover).toContain(">12 ảnh</span>");
    expect(cover).not.toContain("·");
    expect(labelOf(cover)).toBe(
      "4 tháng tuổi, 12 ảnh, ảnh bìa: Ảnh ngày 2026-12-20",
    );
  });

  it("B/C7: a long name is cut by its line, not in the text", () => {
    const title = "Đi chơi xa ".repeat(6).slice(0, 60);
    expect(title).toHaveLength(60);
    const cover = draw(photos(12, { title })).buttons[0];
    const [, classes, words] =
      /<span class="([^"]*)">(12 ảnh · [^<]*)<\/span>/.exec(cover) ?? [];
    expect(classes.split(" ")).toContain("truncate");
    expect(words).toBe(`12 ảnh · ${title}`);
  });

  it("B/C8: the rest is a grid of four small squares in list order; a month of one photo has none", () => {
    const one = draw(photos(1));
    expect(one.buttons).toHaveLength(1);
    expect(one.html).not.toContain("grid-cols-4");

    const list = photos(4);
    list[1] = { ...list[1], title: "Hai" };
    // The cover is the photo the family chose, so the named one is in the grid.
    const month = photoMonths(list, DOB, [
      { photo_id: "p1", chosen_at: "2026-12-21T00:00:00+00:00" },
    ])[0];
    const html = renderToStaticMarkup(
      <MonthBlock
        month={month}
        links={linksOf(list)}
        open={false}
        onUnfold={() => {}}
        onOpen={() => {}}
      />,
    );
    const grids = html.match(/<div class="[^"]*grid-cols-4 gap-1\.5[^"]*">.*/g);
    expect(grids).toHaveLength(1);
    const squares = buttonsIn(String(grids));
    expect(squares.map(labelOf)).toEqual([
      "Hai",
      "Ảnh ngày 2026-12-20",
      "Ảnh ngày 2026-12-20",
    ]);
    expect(squares.map((square) => /src="([^"]*)"/.exec(square)?.[1])).toEqual(
      list.slice(1).map(small),
    );
    for (const square of squares) {
      expect(square).toMatch(/^<button [^>]*class="[^"]*rounded-\[14px\]/);
      const img = imgOf(square);
      expect(img).toContain('alt=""');
      expect(img).toContain('loading="lazy"');
      expect(img).toContain("aspect-square");
      expect(img).toContain("object-[50%_25%]");
    }
  });

  it("B/C9: a square draws the small copy, else the file, else a grey block; so does the cover", () => {
    const list = photos(4, { title: "Bìa" });
    const [cover, both, fileOnly] = list;
    const { buttons } = draw(list, {
      links: { ...linksOf([both]), [fileOnly.storage_path]: full(fileOnly) },
    });
    expect(imgOf(buttons[1])).toContain(`src="${small(both)}"`);
    expect(imgOf(buttons[2])).toContain(`src="${full(fileOnly)}"`);
    for (const button of [buttons[0], buttons[3]]) {
      expect(imgOf(button)).toBeUndefined();
      expect(button).toMatch(
        /<div aria-hidden="true" class="[^"]*aspect-square[^"]*">/,
      );
    }
    expect(buttons[0]).toContain(">4 tháng tuổi</span>");
    expect(buttons[0]).toContain(`>4 ảnh · ${cover.title}</span>`);
  });

  it("B/C10: more than eight: seven photos and a dimmed +N; opened, all of them", () => {
    const list = photos(12);
    const folded = draw(list).buttons.slice(1);
    expect(folded).toHaveLength(8);
    expect(labelOf(folded[7])).toBe("Hiện thêm 4 ảnh của 4 tháng tuổi");
    const [, classes, words] =
      /<span class="([^"]*photo-dim[^"]*)">([^<]*)<\/span>/.exec(folded[7]) ??
      [];
    expect(classes).toContain("photo-ink");
    expect(words).toBe("+4");
    expect(imgOf(folded[7])).toContain(`src="${small(list[8])}"`);
    expect(folded.slice(0, 7).join("")).not.toContain("photo-dim");

    const opened = draw(list, { open: true }).buttons.slice(1);
    expect(opened).toHaveLength(11);
    expect(opened.join("")).not.toContain("photo-dim");
    expect(opened.join("")).not.toContain(">+");
    expect(opened.map(labelOf).join()).not.toContain("Hiện thêm");
  });

  it("B/C11: the cover and a square open their photo; +N only unfolds", () => {
    const list = photos(12);
    const onOpen = vi.fn();
    const onUnfold = vi.fn();
    const buttons = hostElements(
      MonthBlock({
        month: monthOf(list),
        links: linksOf(list),
        open: false,
        onUnfold,
        onOpen,
      }),
      "button",
    );
    const press = (index: number) =>
      (buttons[index].props.onClick as () => void)();
    press(0);
    expect(onOpen.mock.calls).toEqual([[list[0]]]);
    press(2);
    expect(onOpen.mock.calls).toEqual([[list[0]], [list[2]]]);
    expect(onUnfold).not.toHaveBeenCalled();
    press(8);
    expect(onUnfold).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
});
