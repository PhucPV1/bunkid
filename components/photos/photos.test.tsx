import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { keptState } from "@/components/ui/testState";
import { hostElements } from "@/components/ui/testTree";
import { thumbPath } from "@/lib/rules/photos";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import type { MonthBlock } from "./MonthBlock";
import {
  PhotoEditForm,
  PhotosScreen,
  PhotoViewer,
  viewedPhoto,
} from "./PhotosScreen";

const state = vi.hoisted(() => ({
  photos: {} as Record<string, unknown>,
  covers: {} as Record<string, unknown>,
  usage: 0 as number | undefined,
  links: {} as Record<string, string>,
  online: true,
}));
const usePhotoLinks = vi.hoisted(() => vi.fn());
const usePhotoCovers = vi.hoisted(() => vi.fn());
// What each month of the latest draw returned: its buttons can be pressed.
const drawn = vi.hoisted(() => ({ months: [] as ReactElement[] }));
const idle = { isPending: false, mutate: () => {} };

vi.mock("@/lib/data/photos", () => ({
  usePhotos: () => state.photos,
  usePhotosUsage: () => ({ data: state.usage }),
  usePhotoLinks,
  usePhotoCovers,
  usePhotoActions: () => ({ upload: idle, edit: idle, remove: idle }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});
vi.mock("./MonthBlock", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./MonthBlock")>();
  return {
    MonthBlock: (props: ComponentProps<typeof MonthBlock>) => {
      const block = actual.MonthBlock(props);
      drawn.months.push(block);
      return block;
    },
  };
});

const MB = 1024 ** 2;
const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-09-10",
} as Baby;
const photo = (id: string, extra: Partial<PhotoRow> = {}) =>
  ({
    id,
    baby_id: "b1",
    storage_path: `f1/b1/${id}.jpg`,
    taken_on: "2026-11-01",
    title: null,
    caption: null,
    visit_id: null,
    created_by: "u1",
    ...extra,
  }) as PhotoRow;
const LOADING = { data: undefined, isPending: true, fetchStatus: "fetching" };
const loaded = (data: PhotoRow[]) => ({
  data,
  isPending: false,
  isError: false,
  fetchStatus: "idle",
});
const screen = (of: Baby = baby) => {
  keptState.rewind();
  drawn.months = [];
  // React writes "<!-- -->" between the pieces of a text; it is dropped.
  return renderToStaticMarkup(
    <PhotosScreen baby={of} userId="u1" isOwner={false} />,
  ).replaceAll("<!-- -->", "");
};
const html = (node: ReactNode) => renderToStaticMarkup(node);

// The memory book of a baby born on 2026-08-15: `count` photos from that day on
// back, one a day. "2026-12-31" is in the fourth month, "2026-12-10" in the third.
const BORN = { ...baby, dob: "2026-08-15" } as Baby;
const days = (id: string, last: string, count: number) =>
  Array.from({ length: count }, (_, i) =>
    photo(`${id}${i + 1}`, {
      taken_on: new Date(Date.parse(last) - i * 86_400_000)
        .toISOString()
        .slice(0, 10),
    }),
  );
const linksOf = (rows: PhotoRow[]) =>
  Object.fromEntries(
    rows.flatMap(({ storage_path: path }) =>
      [path, thumbPath(path)].map((file) => [file, `https://x.test/${file}`]),
    ),
  );
const buttonsOf = (month: ReactElement) => hostElements(month, "button");
const labelsOf = (month: ReactElement) =>
  buttonsOf(month).map((button) => button.props["aria-label"]);
const press = (label: string) => {
  const button = drawn.months
    .flatMap(buttonsOf)
    .find((one) => one.props["aria-label"] === label);
  (button?.props.onClick as () => void)();
};

beforeEach(() => {
  state.photos = LOADING;
  state.covers = { data: [] };
  state.usage = 0;
  state.links = {};
  state.online = true;
  keptState.reset();
  usePhotoLinks.mockReset();
  usePhotoLinks.mockImplementation(() => state.links);
  usePhotoCovers.mockReset();
  usePhotoCovers.mockImplementation(() => state.covers);
});

// Spec 2026-12-24 R62, R65, R68.
describe("PhotosScreen", () => {
  it("B/G1: is titled Sổ kỷ niệm, goes back to Lớn lên, and has the Thêm pill in its header", () => {
    const page = screen();
    expect(page).toContain(">Sổ kỷ niệm</h1>");
    expect(page).not.toContain("Ảnh của bé");
    expect(page).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
    expect(page).not.toContain('href="/tien-ich"');
    expect(page).toMatch(
      /<h1[^>]*>Sổ kỷ niệm<\/h1><button type="button" aria-label="Thêm kỷ niệm" class="[^"]*bg-accent[^"]*">.*?Thêm<\/button><\/div>/,
    );
  });

  it("B/G1: has no form on the page any more: nothing is open until Thêm is pressed", () => {
    state.photos = loaded([photo("p1")]);
    const page = screen();
    expect(page).not.toContain('type="file"');
    expect(page).not.toContain("Tải ảnh lên");
    expect(page).not.toContain("<dialog");
    expect(page).not.toContain("<form");
  });

  it("B/G1: offline at start and after an error: the words they had before", () => {
    state.photos = { ...LOADING, fetchStatus: "paused" };
    expect(screen()).toContain(">Cần mạng để tải ảnh.</p>");
    state.photos = {
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error("boom"),
      fetchStatus: "idle",
    };
    const failed = screen();
    expect(failed).toContain(">Thử lại</button>");
    expect(failed).not.toContain("aspect-[5/4]");
  });

  it("B/G1: no photo: the image icon and Chưa có kỷ niệm nào.", () => {
    state.photos = loaded([]);
    const page = screen();
    expect(page).toContain(">Chưa có kỷ niệm nào.</p>");
    expect(page).toContain(`d="${ICON_PATHS.image}"`);
    expect(page).not.toContain("Chưa có ảnh nào");
  });
});

// Spec 2026-12-31 R30–R32, R39, R40.
describe("the room the photos take, and a page with nothing to show yet", () => {
  const three = [photo("p1"), photo("p2"), photo("p3")];
  const LAST = /<p class="([^"]*)">([^<]*)<\/p><\/main>$/;
  const FAILED = {
    data: undefined,
    isPending: false,
    isError: true,
    error: new Error("boom"),
    fetchStatus: "idle",
  };

  it("B/G3: waiting for a network, failed, or empty: the words they had before", () => {
    state.photos = { ...LOADING, fetchStatus: "paused" };
    expect(screen()).toContain(">Cần mạng để tải ảnh.</p>");
    state.photos = FAILED;
    expect(screen()).toContain(">Thử lại</button>");
    state.photos = loaded([]);
    expect(screen()).toContain(">Chưa có kỷ niệm nào.</p>");
  });

  it("B/C19: no bar any more; the page ends with the count and the room it takes", () => {
    state.photos = loaded(three);
    state.usage = 6 * MB;
    const page = screen();
    expect(page).not.toContain("h-2 overflow-hidden");
    expect(page).not.toContain('role="status"');
    const [, classes, words] = LAST.exec(page) ?? [];
    expect(words).toBe("3 ảnh · đã dùng 6 MB / 1 GB");
    for (const name of ["text-[13px]", "text-muted", "text-center"])
      expect(classes.split(" ")).toContain(name);
  });

  it("B/C20: unknown, nearly full and full: the line, the warning under the header, and Thêm", () => {
    state.photos = loaded(three);
    state.usage = undefined;
    const unknown = screen();
    expect(LAST.exec(unknown)?.[2]).toBe("3 ảnh");
    expect(unknown).not.toContain('role="status"');
    expect(unknown).toContain("Thêm kỷ niệm");

    const warning = (page: string) => {
      const found = /<p role="status" class="([^"]*)">([^<]*)<\/p>/.exec(page);
      expect(found?.[1].split(" ")).toContain("text-danger");
      expect(page.indexOf("</header>")).toBeLessThan(found?.index ?? -1);
      expect(found?.index).toBeLessThan(page.indexOf("<section"));
      return found?.[2];
    };
    state.usage = 900 * MB;
    const nearly = screen();
    expect(warning(nearly)).toBe("Đã dùng 900 MB / 1 GB. Sắp đầy dung lượng.");
    expect(nearly).toContain("Thêm kỷ niệm");

    state.usage = 1000 * MB;
    const full = screen();
    expect(warning(full)).toBe(
      "Đã dùng 1.000 MB / 1 GB. Đã đầy, không tải thêm ảnh được; xóa bớt ảnh cũ.",
    );
    expect(full).not.toContain("Thêm kỷ niệm");
  });

  it("B/C21: a nearly full store warns on an empty list too, which has no last line", () => {
    state.photos = loaded([]);
    state.usage = 900 * MB;
    const page = screen();
    expect(page).toContain("Sắp đầy dung lượng.</p>");
    expect(page).not.toContain("h-2 overflow-hidden");
    expect(page).toContain(">Chưa có kỷ niệm nào.</p>");
    expect(page).not.toMatch(/\d ảnh/);
    expect(LAST.exec(page)).toBeNull();
  });

  it("B/C22: loading: two months of grey blocks, each a large square over a row of four", () => {
    const page = screen();
    const squares = [
      ...page.matchAll(
        /<div aria-hidden="true" class="([^"]*aspect-square[^"]*)"/g,
      ),
    ].map(([, classes]) => /rounded-\[(?:26|14)px\]/.exec(classes)?.[0]);
    const month = [
      "rounded-[26px]",
      ...Array.from({ length: 4 }, () => "rounded-[14px]"),
    ];
    expect(squares).toEqual([...month, ...month]);
    expect(page.match(/grid-cols-4/g)).toHaveLength(2);
    expect(page).not.toContain("aspect-[5/4]");
    expect(page).not.toContain(" ảnh");
    expect(usePhotoLinks.mock.calls).toEqual([[[]]]);
  });
});

// Spec 2026-12-31 R8, R17, R33, R36, R38.
describe("the months of the memory book", () => {
  // Months 4, 4, 3, 3 and 0. Only the second photo has a name.
  const five = [
    photo("p1", { taken_on: "2026-12-30" }),
    photo("p2", { taken_on: "2026-12-29", title: "A" }),
    photo("p3", { taken_on: "2026-12-10" }),
    photo("p4", { taken_on: "2026-11-20" }),
    photo("p5", { taken_on: "2026-08-20" }),
  ];
  const covers = () => drawn.months.map((month) => String(labelsOf(month)[0]));

  it("B/C12: one block for each month that has photos, the oldest age first, with the cover the family chose", () => {
    state.photos = loaded(five);
    state.covers = {
      data: [{ photo_id: "p1", chosen_at: "2026-12-31T00:00:00+00:00" }],
    };
    screen(BORN);
    expect(covers()).toEqual([
      "4 tháng tuổi, 2 ảnh, ảnh bìa: Ảnh ngày 2026-12-30",
      "3 tháng tuổi, 2 ảnh, ảnh bìa: Ảnh ngày 2026-12-10",
      "Dưới 1 tháng tuổi, 1 ảnh, ảnh bìa: Ảnh ngày 2026-08-20",
    ]);
    expect(usePhotoCovers).toHaveBeenCalledWith("b1");
    expect(usePhotoLinks.mock.calls).toEqual([[five]]);
  });

  it("B/C13: covers that cannot be read count as none chosen, with no error on the page", () => {
    state.photos = loaded(five);
    state.covers = {
      data: undefined,
      isPending: false,
      isError: true,
      error: new Error("boom"),
      fetchStatus: "idle",
    };
    const page = screen(BORN);
    expect(covers()).toEqual([
      "4 tháng tuổi, 2 ảnh, ảnh bìa: A",
      "3 tháng tuổi, 2 ảnh, ảnh bìa: Ảnh ngày 2026-12-10",
      "Dưới 1 tháng tuổi, 1 ảnh, ảnh bìa: Ảnh ngày 2026-08-20",
    ]);
    expect(page).not.toContain('role="alert"');
    expect(page).not.toContain("Thử lại");
  });

  it("B/C14: +N unfolds its own month and no other", () => {
    state.photos = loaded([
      ...days("a", "2026-12-31", 12),
      ...days("b", "2026-12-10", 12),
    ]);
    screen(BORN);
    expect(drawn.months.map((month) => buttonsOf(month).length)).toEqual([
      9, 9,
    ]);
    press("Hiện thêm 4 ảnh của 4 tháng tuổi");
    screen(BORN);
    expect(drawn.months.map((month) => buttonsOf(month).length)).toEqual([
      12, 9,
    ]);
    expect(labelsOf(drawn.months[1])[8]).toBe(
      "Hiện thêm 4 ảnh của 3 tháng tuổi",
    );
  });

  it("B/C15: a photo of the grid opens in the viewer, drawn from its file", () => {
    const rows = [photo("p1"), photo("p2", { taken_on: "2026-10-31" })];
    state.photos = loaded(rows);
    state.links = linksOf(rows);
    expect(screen(BORN)).not.toContain("<dialog");
    press("Ảnh ngày 2026-10-31");
    const page = screen(BORN);
    const dialog = page.slice(page.indexOf("<dialog"));
    expect(dialog).toContain(">31/10/2026</h2>");
    expect(dialog).toContain('src="https://x.test/f1/b1/p2.jpg"');
    expect(dialog).not.toContain(".thumb.jpg");
  });
});

// Spec 2026-12-24 R66, R113.
describe("B/G1: PhotoViewer", () => {
  const viewer = (row: PhotoRow, canDelete: boolean) =>
    html(
      <PhotoViewer
        photo={row}
        url="https://example.test/p1.jpg"
        baby={baby}
        canDelete={canDelete}
        onClose={() => {}}
      />,
    );

  it("is titled with the name; under the photo, the day and age, then the note", () => {
    const out = viewer(
      photo("p1", { title: "Biết lẫy", caption: "Ở nhà bà" }),
      true,
    );
    expect(out).toContain("<dialog");
    expect(out).toContain(">Biết lẫy</h2>");
    expect(out).not.toContain(">01/11/2026</h2>");
    const order = [
      'src="https://example.test/p1.jpg"',
      ">01/11/2026 · 1 tháng 22 ngày</p>",
      ">Ở nhà bà</p>",
    ].map((t) => out.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("without a name it is titled with the day, as before", () => {
    const out = viewer(photo("p1"), true);
    expect(out).toContain(">01/11/2026</h2>");
    expect(out).toContain(">01/11/2026 · 1 tháng 22 ngày</p>");
  });

  it("with the right to change it: Sửa tên và ghi chú above a red Xóa ảnh", () => {
    const out = viewer(photo("p1"), true);
    const edit = out.indexOf(">Sửa tên và ghi chú</button>");
    const remove = out.indexOf(">Xóa ảnh</button>");
    expect(edit).toBeGreaterThan(-1);
    expect(remove).toBeGreaterThan(edit);
    expect(out).toContain("text-danger!");
    expect(out).not.toContain(">Đóng</button>");
    // It opens as a view: no form yet.
    expect(out).not.toContain("<form");
  });

  // Spec 2026-12-24 Non-Goals: "Khi bé ốm" is unchanged. VisitsCard shows a
  // prescription with this viewer.
  it("a photo of a doctor's visit is shown as before: the day as title, no day-and-age line", () => {
    const out = viewer(
      photo("p1", { visit_id: "v1", caption: "Đơn thuốc" }),
      false,
    );
    expect(out).toContain(">01/11/2026</h2>");
    expect(out).not.toContain("tabular-nums");
    expect(out).not.toContain("1 tháng 22 ngày");
    expect(out).toContain(">Đơn thuốc</p>");
    expect(out).not.toContain("Sửa tên và ghi chú");
  });

  it("a row that has no visit field at all is a memory: it keeps the line", () => {
    const { visit_id: _, ...old } = photo("p1");
    expect(viewer(old as PhotoRow, false)).toContain(
      ">01/11/2026 · 1 tháng 22 ngày</p>",
    );
  });

  it("without that right: neither button", () => {
    const out = viewer(photo("p1", { title: "Biết lẫy" }), false);
    expect(out).not.toContain("Sửa tên và ghi chú");
    expect(out).not.toContain("Xóa ảnh");
    expect(out).toContain(">Biết lẫy</h2>");
  });
});

// Spec 2026-12-24 R67, R111.
describe("B/G1: PhotoEditForm", () => {
  const edit = (row: PhotoRow) =>
    html(
      <PhotoEditForm
        photo={row}
        baby={baby}
        onDone={() => {}}
        onCancel={() => {}}
      />,
    );

  it("has the name and the note filled in, then Lưu and Hủy", () => {
    const out = edit(photo("p1", { title: "Biết lẫy", caption: "Ở nhà bà" }));
    expect(out).toMatch(
      /Tên \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="60" value="Biết lẫy"\/>/,
    );
    expect(out).toMatch(
      /Ghi chú \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="200" value="Ở nhà bà"\/>/,
    );
    expect(out.match(/<input /g)).toHaveLength(2);
    expect(out).not.toContain('type="date"');
    const save = out.indexOf(">Lưu</button>");
    const cancel = out.indexOf(">Hủy</button>");
    expect(save).toBeGreaterThan(-1);
    expect(cancel).toBeGreaterThan(save);
    expect(out).toMatch(/<button type="submit"[^>]*>Lưu<\/button>/);
    expect(out).toMatch(/<button type="button"[^>]*>Hủy<\/button>/);
  });

  it("a photo with neither starts with two empty fields", () => {
    const out = edit(photo("p1"));
    expect(out.match(/value=""/g)).toHaveLength(2);
  });

  it("offline: the fields and Lưu are off under the needs-network note; Hủy still works", () => {
    state.online = false;
    const out = edit(photo("p1"));
    expect(out).toMatch(
      /^<div class="flex flex-col gap-3"><fieldset disabled=""/,
    );
    expect(out).toContain("Cần kết nối mạng để thay đổi các mục dưới đây.");
    // Lưu is inside the disabled block, Hủy after it.
    expect(out).toMatch(
      />Lưu<\/button><\/form><\/fieldset><button type="button"[^>]*>Hủy<\/button><\/div>$/,
    );
    state.online = true;
    const online = edit(photo("p1"));
    expect(online).not.toMatch(/<fieldset disabled/);
    expect(online).not.toContain("Cần kết nối mạng");
  });
});

// Spec 2026-12-24 R66.
describe("B/G1: viewedPhoto", () => {
  const rows = [photo("p1"), photo("p2", { title: "Hai" })];

  it("is the row the list has now for that id", () => {
    expect(viewedPhoto(rows, "p2")).toBe(rows[1]);
    const renamed = [rows[0], { ...rows[1], title: "Hai, tên mới" }];
    expect(viewedPhoto(renamed, "p2")?.title).toBe("Hai, tên mới");
  });

  it("is nothing when no photo is open, or when the photo left the list", () => {
    expect(viewedPhoto(rows, null)).toBeUndefined();
    expect(viewedPhoto(rows, "p9")).toBeUndefined();
    expect(viewedPhoto([], "p1")).toBeUndefined();
  });
});
