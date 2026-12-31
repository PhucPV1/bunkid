import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements } from "@/components/ui/testTree";
import type { NewPhoto, Sent } from "@/lib/data/photos";
import type { Picked } from "@/lib/photoPick";
import type { Baby } from "@/lib/supabase/rows";
import { AddPhotosSheet, AddPhotosView } from "./AddPhotosSheet";

type ViewProps = ComponentProps<typeof AddPhotosView>;

const state = vi.hoisted(() => ({ online: true }));
const readPick = vi.hoisted(() => vi.fn());
const uploadMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/photoPick", () => ({ readPick }));
vi.mock("@/lib/data/photos", () => ({
  usePhotoActions: () => ({ uploadMany: { mutate: uploadMany } }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});

const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2026-08-15",
} as Baby;
const photo = (id: string, takenOn: string, extra: Partial<Picked> = {}) =>
  ({
    id,
    file: { name: `${id}.jpg` } as File,
    thumb: { size: 24 } as Blob,
    preview: `blob:${id}`,
    takenOn,
    title: "",
    caption: "",
    ...extra,
  }) satisfies Picked;
// Picked in this order; on the screen q comes first.
const three = [
  photo("p", "2026-12-14"),
  photo("q", "2026-12-23"),
  photo("r", "2026-12-14"),
];

const html = (node: ReactNode) =>
  renderToStaticMarkup(node).replaceAll("<!-- -->", "");
const viewProps = (over: Partial<ViewProps> = {}): ViewProps => ({
  photos: [],
  dob: baby.dob,
  reading: null,
  saving: null,
  online: state.online,
  inputKey: 0,
  onPick: vi.fn(),
  onSave: vi.fn(),
  onClose: vi.fn(),
  ...over,
});
const view = (over: Partial<ViewProps> = {}) => {
  const tree = AddPhotosView(viewProps(over));
  return {
    page: html(tree),
    dirty: findElements(tree, (el) => el.type === Sheet)[0].props.dirty,
  };
};
const titleOf = (page: string) => /<h2[^>]*>([^<]*)<\/h2>/.exec(page)?.[1];
// Every button with a word or a name, as [what it is called, its tag].
const buttonsOf = (page: string) =>
  [...page.matchAll(/(<button[^>]*>)(.*?)<\/button>/g)].map(
    ([, tag, inside]) =>
      [
        /aria-label="([^"]*)"/.exec(tag)?.[1] ?? inside.replace(/<[^>]*>/g, ""),
        tag,
      ] as const,
  );
const buttonOf = (page: string, name: string) =>
  buttonsOf(page).find(([called]) => called === name)?.[1];
const tilesOf = (page: string) =>
  buttonsOf(page)
    .map(([name]) => name)
    .filter((name) => /^Ảnh \d+$/.test(name));

// The sheet with its state: drawn again before anything is read or pressed.
const sheet = () => {
  const onClose = vi.fn();
  let tree: ReactElement | null = null;
  const Add = () => {
    tree = AddPhotosSheet({ baby, onClose });
    return tree;
  };
  const draw = () => {
    keptState.rewind();
    return html(<Add />);
  };
  const props = () => {
    draw();
    return tree?.props as unknown as ViewProps;
  };
  // Picks files that turn out to be these photos; null is no picture.
  const pick = async (...found: (Picked | null)[]) => {
    for (const one of found) readPick.mockResolvedValueOnce(one);
    const files = found.map(
      (one, i) => one?.file ?? ({ name: `${i}` } as File),
    );
    props().onPick(files);
    await vi.waitFor(() => expect(props().reading).toBeNull());
  };
  return { onClose, draw, props, pick };
};
type Job = {
  photos: NewPhoto[];
  signal: AbortSignal;
  onStart: (index: number) => void;
  onSaved: (id: string) => void;
};
const lastJob = () => uploadMany.mock.lastCall?.[0] as Job;
const finish = (sent: Sent) => uploadMany.mock.lastCall?.[1].onSuccess(sent);

beforeEach(() => {
  state.online = true;
  readPick.mockReset();
  uploadMany.mockReset();
  keptState.reset();
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

// Spec 2026-12-31 §7.8, T25.
describe("AddPhotosView", () => {
  it("D/C9: nothing picked yet: Thêm ảnh, with one button that opens the photos of the phone", () => {
    const { page, dirty } = view();
    expect(titleOf(page)).toBe("Thêm ảnh");
    expect(dirty).toBe(false);
    const pickers = [...page.matchAll(/<label[^>]*>(.*?)<\/label>/g)];
    expect(pickers).toHaveLength(1);
    expect(pickers[0][1]).toMatch(/Chọn ảnh<input [^>]*>$/);
    const input = /<input [^>]*>/.exec(pickers[0][1])?.[0];
    for (const part of ['type="file"', 'multiple=""', 'accept="image/*"'])
      expect(input).toContain(part);
    expect(input).not.toContain("disabled");
    expect(buttonsOf(page).map(([name]) => name)).toEqual(["Đóng"]);
  });

  it("D/C10: while it reads: which one of how many; Lưu waits; the photos that are there stay", () => {
    const first = view({ reading: { k: 2, n: 5 } }).page;
    expect(first).toMatch(/<p role="status"[^>]*>Đang đọc ảnh 2\/5…<\/p>/);
    expect(tilesOf(first)).toEqual([]);
    const save = buttonsOf(first).filter(([name]) => name.startsWith("Lưu"));
    expect(save).toHaveLength(1);
    expect(save[0][1]).toContain('disabled=""');

    const more = view({ photos: three, reading: { k: 1, n: 2 } }).page;
    expect(more).toContain(">Đang đọc ảnh 1/2…</p>");
    expect(tilesOf(more)).toHaveLength(3);
    expect(buttonOf(more, "Lưu 3 ảnh vào sổ")).toContain('disabled=""');
  });

  it("D/C11: the photos that were read, by day, the newest first, three squares a row", () => {
    const { page, dirty } = view({ photos: three });
    expect(titleOf(page)).toBe("Thêm 3 ảnh");
    expect(dirty).toBe(true);
    const groups = page.split("<section").slice(1);
    expect(groups.map((group) => /<h3[^>]*>([^<]*)</.exec(group)?.[1])).toEqual(
      ["23/12/2026 · 4 tháng 8 ngày", "14/12/2026 · 3 tháng 29 ngày"],
    );
    expect(groups.map(tilesOf)).toEqual([["Ảnh 1"], ["Ảnh 2", "Ảnh 3"]]);
    expect(
      groups.map((group) =>
        [...group.matchAll(/<img src="([^"]*)"/g)].map(([, src]) => src),
      ),
    ).toEqual([["blob:q"], ["blob:p", "blob:r"]]);
    for (const group of groups) expect(group).toContain("grid grid-cols-3");
    for (const name of tilesOf(page))
      expect(buttonOf(page, name)).toContain("rounded-[16px]");
    expect(page.match(/aspect-square/g)).toHaveLength(3);
    expect(page).toMatch(/Chọn thêm ảnh<input [^>]*>/);
    expect(buttonOf(page, "Lưu 3 ảnh vào sổ")).not.toContain("disabled=");
    expect(page).not.toContain('role="status"');
  });

  it("D/C12: while it saves: which one of how many, and everything else is off", () => {
    const { page, dirty } = view({ photos: three, saving: { k: 2, n: 3 } });
    expect(buttonOf(page, "Đang lưu 2/3…")).toContain('disabled=""');
    const on = buttonsOf(page).filter(
      ([, tag]) => !tag.includes('disabled=""'),
    );
    expect(on.map(([name]) => name)).toEqual(["Đóng"]);
    expect(page).toContain("Chọn thêm ảnh");
    const inputs = page.match(/<input [^>]*>/g) ?? [];
    expect(inputs.length).toBeGreaterThan(0);
    for (const input of inputs) expect(input).toContain('disabled=""');
    expect(dirty).toBe(true);
  });

  it("D/C13: offline: the line that says so, and the buttons below the photos are off too", () => {
    state.online = false;
    const { page } = view({ photos: three });
    const off = /<fieldset disabled="".*?<\/fieldset>/.exec(page)?.[0] ?? "";
    expect(off).toContain(
      ">Cần kết nối mạng để thay đổi các mục dưới đây.</p>",
    );
    expect(tilesOf(off)).toHaveLength(3);
    expect(buttonOf(page, "Lưu 3 ảnh vào sổ")).toContain('disabled=""');
    expect(/<input type="file"[^>]*>/.exec(page)?.[0]).toContain('disabled=""');
  });
});

// Spec 2026-12-31 §7.8, T26.
describe("AddPhotosSheet", () => {
  it("D/C14: picks two photos, saves them in the order of the screen, lets each go once it is saved, then closes", async () => {
    const add = sheet();
    expect(titleOf(add.draw())).toBe("Thêm ảnh");
    const [p, q] = three;
    await add.pick(p, q);
    expect(readPick.mock.calls.map(([file, dob]) => [file, dob])).toEqual([
      [p.file, baby.dob],
      [q.file, baby.dob],
    ]);
    expect(titleOf(add.draw())).toBe("Thêm 2 ảnh");

    add.props().onSave();
    expect(uploadMany).toHaveBeenCalledOnce();
    const job = lastJob();
    expect(job.photos).toEqual(
      [q, p].map(({ id, file, thumb, takenOn }) => ({
        id,
        file,
        thumb,
        takenOn,
        title: null,
        caption: null,
      })),
    );
    expect(job.signal.aborted).toBe(false);

    job.onStart(0);
    expect(buttonOf(add.draw(), "Đang lưu 1/2…")).toBeDefined();
    job.onSaved("q");
    job.onStart(1);
    const left = add.draw();
    expect(tilesOf(left)).toHaveLength(1);
    expect(left).toContain('src="blob:p"');
    expect(buttonOf(left, "Đang lưu 2/2…")).toBeDefined();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:q");
    job.onSaved("p");
    expect(add.onClose).not.toHaveBeenCalled();
    finish({ saved: 2, failed: 0, error: undefined });
    expect(add.onClose).toHaveBeenCalledOnce();
  });
});
