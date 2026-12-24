import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import {
  PhotoEditForm,
  PhotosScreen,
  PhotoViewer,
  viewedPhoto,
} from "./PhotosScreen";

const state = vi.hoisted(() => ({
  photos: {} as Record<string, unknown>,
  usage: 0,
  urls: undefined as Record<string, string> | undefined,
  online: true,
}));
const usePhotoUrls = vi.hoisted(() => vi.fn());
const idle = { isPending: false, mutate: () => {} };

vi.mock("@/lib/data/photos", () => ({
  usePhotos: () => state.photos,
  usePhotosUsage: () => ({ data: state.usage }),
  usePhotoUrls,
  usePhotoActions: () => ({ upload: idle, edit: idle, remove: idle }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));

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
const screen = (userId = "u1", isOwner = false) =>
  renderToStaticMarkup(
    <PhotosScreen baby={baby} userId={userId} isOwner={isOwner} />,
  );
const html = (node: ReactNode) => renderToStaticMarkup(node);
const CARD =
  '<button type="button" aria-label="LABEL" class="glass flex flex-col overflow-hidden rounded-[28px] text-left text-ink">';

beforeEach(() => {
  state.photos = LOADING;
  state.usage = 0;
  state.urls = undefined;
  state.online = true;
  usePhotoUrls.mockReset();
  usePhotoUrls.mockImplementation(() => ({ data: state.urls }));
});

// Spec 2026-12-24 R62, R65, R68.
describe("PhotosScreen", () => {
  it("is titled Sổ kỷ niệm, goes back to Lớn lên, and has the Thêm pill in its header", () => {
    const page = screen();
    expect(page).toContain(">Sổ kỷ niệm</h1>");
    expect(page).not.toContain("Ảnh của bé");
    expect(page).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
    expect(page).not.toContain('href="/tien-ich"');
    expect(page).toMatch(
      /<h1[^>]*>Sổ kỷ niệm<\/h1><button type="button" aria-label="Thêm kỷ niệm" class="[^"]*bg-accent[^"]*">.*?Thêm<\/button><\/div>/,
    );
  });

  it("keeps the usage bar and its line right under the header", () => {
    const page = screen();
    expect(page).toContain("h-2 overflow-hidden rounded-full bg-line");
    expect(page).toContain("bg-accent-text");
    expect(page.indexOf("</header>")).toBeLessThan(page.indexOf("bg-line"));
    expect(page.indexOf("bg-line")).toBeLessThan(page.indexOf("aspect-[5/4]"));
  });

  it("has no form on the page any more: nothing is open until Thêm is pressed", () => {
    state.photos = loaded([photo("p1")]);
    const page = screen();
    expect(page).not.toContain('type="file"');
    expect(page).not.toContain("Tải ảnh lên");
    expect(page).not.toContain("<dialog");
    expect(page).not.toContain("<form");
  });

  it("a full store has no Thêm pill, and says so in its line", () => {
    state.usage = 1000 * MB;
    const page = screen();
    expect(page).not.toContain("Thêm kỷ niệm");
    expect(page).not.toContain("bg-accent px-4");
    expect(page).toContain('role="status"');
    expect(page).toContain("bg-danger");
  });

  it("loading: two card-sized blocks, no grid of squares", () => {
    const page = screen();
    expect(page.match(/aspect-\[5\/4\] rounded-\[28px\]/g)).toHaveLength(2);
    expect(page).not.toContain("aspect-square");
    expect(page).not.toContain("grid-cols-3");
    expect(usePhotoUrls).not.toHaveBeenCalled();
  });

  it("offline at start and after an error: the words they had before", () => {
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

  it("no photo: the image icon and Chưa có kỷ niệm nào.", () => {
    state.photos = loaded([]);
    const page = screen();
    expect(page).toContain(">Chưa có kỷ niệm nào.</p>");
    expect(page).toContain(`d="${ICON_PATHS.image}"`);
    expect(page).not.toContain("Chưa có ảnh nào");
  });

  it("the memories are one column of cards, 16 px apart, in the order of the list", () => {
    state.photos = loaded([
      photo("p3", { title: "Ba", taken_on: "2026-12-01" }),
      photo("p2", { title: "Hai", taken_on: "2026-10-05" }),
      photo("p1", { title: "Một", taken_on: "2026-11-20" }),
    ]);
    const page = screen();
    expect(page).toContain(
      `<div class="flex flex-col gap-4">${CARD.replace("LABEL", "Ba")}`,
    );
    const order = [">Ba<", ">Hai<", ">Một<"].map((t) => page.indexOf(t));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page.match(/rounded-\[28px\] text-left/g)).toHaveLength(3);
    // No headings by month of age any more.
    expect(page).not.toContain("<h2");
    expect(page).not.toContain("tháng tuổi");
    expect(page).not.toContain("grid-cols-3");
  });

  it("signs the photos in runs of 24, in list order", () => {
    const rows = Array.from({ length: 30 }, (_, i) => photo(`p${i}`));
    state.photos = loaded(rows);
    screen();
    expect(usePhotoUrls.mock.calls.map(([paths]) => paths.length)).toEqual([
      24, 6,
    ]);
    expect(usePhotoUrls.mock.calls.flatMap(([paths]) => paths)).toEqual(
      rows.map((row) => row.storage_path),
    );
  });

  it("a card shows its photo once the link is known, a grey block until then", () => {
    state.photos = loaded([photo("p1"), photo("p2")]);
    state.urls = { "f1/b1/p1.jpg": "https://example.test/p1.jpg" };
    const page = screen();
    expect(page).toContain(
      '<img src="https://example.test/p1.jpg" alt="" loading="lazy" class="aspect-[5/3] w-full object-cover"/>',
    );
    expect(page.match(/<img /g)).toHaveLength(1);
    expect(page.match(/aspect-\[5\/3\] w-full rounded-none/g)).toHaveLength(1);
  });
});

// Spec 2026-12-24 R66, R113.
describe("PhotoViewer", () => {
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
describe("PhotoEditForm", () => {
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
describe("viewedPhoto", () => {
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
