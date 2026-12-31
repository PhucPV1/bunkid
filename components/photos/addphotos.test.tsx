import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, type TreeProps } from "@/components/ui/testTree";
import type { NewPhoto, Sent } from "@/lib/data/photos";
import type { Picked } from "@/lib/photoPick";
import { pickGroups } from "@/lib/rules/photoPick";
import { vnDateString } from "@/lib/rules/time";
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
  groups: [],
  chosen: undefined,
  dob: baby.dob,
  today: "2026-12-31",
  reading: null,
  saving: null,
  online: state.online,
  notes: [],
  problem: null,
  retry: false,
  inputKey: 0,
  onPick: vi.fn(),
  onChoose: vi.fn(),
  onTitle: vi.fn(),
  onCaption: vi.fn(),
  onDay: vi.fn(),
  onHold: vi.fn(),
  onRemove: vi.fn(),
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
// The three photos as the sheet hands them to its view.
const picked = { groups: pickGroups(three), chosen: three[1] };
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

// The elements of a tag, also those inside the small parts of the sheet, which
// have no hooks and can be called.
const PARTS = ["PickButton", "PickTile", "DayPick", "Words"];
const elementsOf = (node: ReactNode, tag: string): ReactElement<TreeProps>[] =>
  findElements(
    node,
    (el) =>
      el.type === tag ||
      (typeof el.type === "function" && PARTS.includes(el.type.name)),
  ).flatMap((el) =>
    typeof el.type === "function"
      ? elementsOf((el.type as (props: unknown) => ReactNode)(el.props), tag)
      : [el],
  );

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
  // What is on the screen now, by its handlers.
  const elements = (tag: string) => {
    keptState.rewind();
    html(<Add />);
    return elementsOf(AddPhotosView(tree?.props as unknown as ViewProps), tag);
  };
  const press = (name: string) => {
    const button = elements("button").find(
      (el) => el.props["aria-label"] === name,
    );
    (button?.props.onClick as () => void)();
  };
  // The inputs of a type: the days one a group, the words two.
  const field = (type: string, at: number) =>
    elements("input").filter((el) => (el.props.type ?? "text") === type)[at]
      ?.props;
  const type = (kind: string, at: number, value: string) =>
    (field(kind, at)?.onChange as (event: unknown) => void)({
      target: { value },
    });
  // The square that is chosen, by the photo it shows.
  const chosen = () =>
    draw()
      .split("<section")
      .join("")
      .match(/aria-pressed="true"[^>]*><img src="blob:([^"]*)"/)?.[1];
  return { onClose, draw, props, pick, press, field, type, chosen };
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
    expect(/<input type="file"[^>]*>/.exec(first)?.[0]).toContain(
      'disabled=""',
    );

    const more = view({ ...picked, reading: { k: 1, n: 2 } }).page;
    expect(more).toContain(">Đang đọc ảnh 1/2…</p>");
    expect(tilesOf(more)).toHaveLength(3);
    expect(buttonOf(more, "Lưu 3 ảnh vào sổ")).toContain('disabled=""');
  });

  it("D/C11: the photos that were read, by day, the newest first, three squares a row", () => {
    const { page, dirty } = view({ ...picked });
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
    const { page, dirty } = view({ ...picked, saving: { k: 2, n: 3 } });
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
    const { page } = view({ ...picked });
    const off = /<fieldset disabled="".*?<\/fieldset>/.exec(page)?.[0] ?? "";
    expect(off).toContain(
      ">Cần kết nối mạng để thay đổi các mục dưới đây.</p>",
    );
    expect(tilesOf(off)).toHaveLength(3);
    // OnlineOnly shows its disabled fields at half strength; the day field, which
    // lies over "Đổi ngày", never shows.
    const days = off.match(/<input type="date"[^>]*>/g) ?? [];
    expect(days).toHaveLength(2);
    for (const day of days) expect(day).toContain("opacity-0!");
    expect(buttonOf(page, "Lưu 3 ảnh vào sổ")).toContain('disabled=""');
    expect(/<input type="file"[^>]*>/.exec(page)?.[0]).toContain('disabled=""');
  });
});

// Spec 2026-12-31 R94, T25.
describe("AddPhotosView: the chosen photo", () => {
  it("D/C18: is marked, and the fields for its words lie under the squares it is among", () => {
    const { page } = view({ ...picked, chosen: three[2] });
    const tile = (name: string) => buttonOf(page, name) ?? "";
    expect(tile("Ảnh 3")).toContain('aria-pressed="true"');
    // Not "outline-accent": at night that one can hardly be seen on the sheet.
    expect(tile("Ảnh 3")).toMatch(/outline-accent-text[" ]/);
    for (const name of ["Ảnh 1", "Ảnh 2"]) {
      expect(tile(name)).toContain('aria-pressed="false"');
      expect(tile(name)).not.toContain("outline-accent");
    }
    const [other, own] = page.split("<section").slice(1);
    const words = (group: string) =>
      [
        ...group.matchAll(
          /<span class="[^"]*">([^<]*)<\/span>(<input [^>]*>)/g,
        ),
      ].map(([, label, input]) => [
        label,
        /maxLength="(\d+)"/.exec(input)?.[1],
      ]);
    expect(words(other)).toEqual([]);
    expect(words(own)).toEqual([
      ["Tên của ảnh đang chọn (không bắt buộc)", "60"],
      ["Ghi chú (không bắt buộc)", "200"],
    ]);
    expect(own.indexOf("Tên của ảnh")).toBeGreaterThan(
      own.lastIndexOf("<img "),
    );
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
    expect(titleOf(left)).toBe("Thêm 2 ảnh");
    expect(left).toContain('src="blob:p"');
    expect(buttonOf(left, "Đang lưu 2/2…")).toBeDefined();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:q");
    job.onSaved("p");
    expect(add.onClose).not.toHaveBeenCalled();
    finish({ saved: 2, failed: 0, error: undefined });
    expect(add.onClose).toHaveBeenCalledOnce();
  });

  it("D/C14: Lưu does nothing offline, while photos are read, or a second time", async () => {
    const add = sheet();
    const [p, q] = three;
    await add.pick(p);
    state.online = false;
    add.props().onSave();
    state.online = true;
    let read = (_: Picked) => {};
    readPick.mockReturnValueOnce(new Promise((done) => (read = done)));
    add.props().onPick([q.file]);
    add.props().onSave();
    expect(uploadMany).not.toHaveBeenCalled();
    read(q);
    await vi.waitFor(() => expect(add.props().reading).toBeNull());
    add.props().onSave();
    add.props().onSave();
    expect(uploadMany).toHaveBeenCalledOnce();
  });

  // Spec 2026-12-31 R94, T24.
  it("D/C19: the first photo of the screen is chosen; what was typed stays with its photo", async () => {
    const add = sheet();
    await add.pick(...three);
    expect(add.chosen()).toBe("q");
    expect(add.field("text", 0)?.value).toBe("");
    add.type("text", 0, "A");
    add.type("text", 1, "Ở nhà bà");
    add.press("Ảnh 3");
    expect(add.chosen()).toBe("r");
    expect(add.field("text", 0)?.value).toBe("");
    add.type("text", 0, "B");
    expect(add.field("text", 0)?.value).toBe("B");
    add.press("Ảnh 1");
    expect(add.field("text", 0)?.value).toBe("A");
    expect(add.field("text", 1)?.value).toBe("Ở nhà bà");

    add.props().onSave();
    expect(
      lastJob().photos.map(({ id, title, caption }) => [id, title, caption]),
    ).toEqual([
      ["q", "A", "Ở nhà bà"],
      ["p", null, null],
      ["r", "B", null],
    ]);
  });

  it("D/R94: words longer than the field takes are not sent, and the sheet says why", async () => {
    const add = sheet();
    await add.pick(...three);
    add.press("Ảnh 2");
    add.type("text", 0, "x".repeat(61));
    add.press("Ảnh 1");
    add.props().onSave();
    expect(uploadMany).not.toHaveBeenCalled();
    expect(add.draw()).toMatch(/role="alert"[^>]*>Tên tối đa 60 ký tự\.<\/p>/);
    expect(add.chosen()).toBe("p");
  });

  // Spec 2026-12-31 R93.
  it("D/C20: Đổi ngày moves the whole group; an empty day or one before the birth changes nothing", async () => {
    const add = sheet();
    await add.pick(...three);
    const label = [
      ...add.draw().matchAll(/<label[^>]*>Đổi ngày(<input [^>]*>)<\/label>/g),
    ][1][1];
    for (const part of [
      'type="date"',
      'min="2026-08-15"',
      `max="${vnDateString(new Date())}"`,
      'value="2026-12-14"',
    ])
      expect(label).toContain(part);
    const days = () => add.props().groups.map(({ day }) => day);
    add.type("date", 1, "2026-12-10");
    expect(days()).toEqual(["2026-12-23", "2026-12-10"]);
    expect(add.props().groups[1].photos).toHaveLength(2);
    add.type("date", 1, "");
    add.type("date", 1, "2026-08-14");
    add.type("date", 1, "2999-01-01");
    expect(days()).toEqual(["2026-12-23", "2026-12-10"]);
    expect(add.chosen()).toBe("q");
  });

  it("D/R93: a group stays in its place while its calendar is open, and the chosen photo stays chosen", async () => {
    const add = sheet();
    await add.pick(...three);
    const days = () => add.props().groups.map(({ day }) => day);
    const at = (name: "onFocus" | "onBlur") =>
      (add.field("date", 0)?.[name] as () => void)();
    at("onFocus");
    add.type("date", 0, "2026-12-01");
    expect(days()).toEqual(["2026-12-01", "2026-12-14"]);
    at("onBlur");
    expect(days()).toEqual(["2026-12-14", "2026-12-01"]);
    expect(add.chosen()).toBe("q");
  });

  // Spec 2026-12-31 R95, T24.
  it("D/C21: X takes a photo out and chooses the next one; without photos the sheet starts over", async () => {
    const add = sheet();
    await add.pick(...three);
    add.press("Ảnh 2");
    add.type("text", 0, "A");
    add.press("Bỏ ảnh 2 ra");
    expect(add.chosen()).toBe("r");
    expect(titleOf(add.draw())).toBe("Thêm 2 ảnh");
    expect(vi.mocked(URL.revokeObjectURL).mock.calls).toEqual([["blob:p"]]);
    // Another one than the chosen: that stays.
    add.press("Bỏ ảnh 1 ra");
    expect(add.chosen()).toBe("r");
    add.press("Bỏ ảnh 1 ra");
    expect(add.draw()).toBe(sheetAtFirst());
  });

  // Spec 2026-12-31 R96, T24.
  it("D/C22: Chọn thêm ảnh adds to what is there: words, days and the chosen photo stay", async () => {
    const add = sheet();
    await add.pick(...three);
    add.type("text", 0, "A");
    add.type("date", 0, "2026-12-20");
    // Newer than the others, so it comes first on the screen.
    await add.pick(photo("s", "2026-12-24"), photo("t", "2026-12-14"));
    const { groups } = add.props();
    expect(
      groups.map(({ day, photos }) => [day, photos.map(({ id }) => id)]),
    ).toEqual([
      ["2026-12-24", ["s"]],
      ["2026-12-20", ["q"]],
      ["2026-12-14", ["p", "r", "t"]],
    ]);
    expect(add.chosen()).toBe("q");
    expect(add.field("text", 0)?.value).toBe("A");
    expect(titleOf(add.draw())).toBe("Thêm 5 ảnh");
  });

  it("D/C22: a newer photo does not take the place of the chosen one, though nobody pressed it", async () => {
    const add = sheet();
    await add.pick(three[0]);
    await add.pick(photo("s", "2026-12-24"));
    expect(add.chosen()).toBe("p");

    // Also while the first pick is still being read and words are typed.
    keptState.reset();
    const other = sheet();
    let read = (_: Picked) => {};
    readPick.mockResolvedValueOnce(three[0]);
    readPick.mockReturnValueOnce(new Promise((done) => (read = done)));
    other.props().onPick([three[0].file, three[1].file]);
    await vi.waitFor(() => expect(other.chosen()).toBe("p"));
    other.type("text", 0, "A");
    read(three[1]);
    await vi.waitFor(() => expect(other.props().reading).toBeNull());
    expect(other.chosen()).toBe("p");
    expect(other.field("text", 0)?.value).toBe("A");
  });

  // Spec 2026-12-31 R97, R98, T24.
  it("D/C23: 30 photos at most, and a file that is no picture is left out: the sheet says both, until the next pick", async () => {
    const add = sheet();
    const many = (from: number, count: number) =>
      Array.from({ length: count }, (_, i) =>
        photo(`n${from + i}`, "2026-12-14"),
      );
    await add.pick(...many(0, 28));
    const notes = () =>
      [...add.draw().matchAll(/<p role="status"[^>]*>([^<]*)<\/p>/g)].map(
        ([, words]) => words,
      );
    expect(notes()).toEqual([]);
    readPick.mockClear();
    readPick.mockResolvedValueOnce(photo("n28", "2026-12-14"));
    readPick.mockResolvedValueOnce(null);
    add.props().onPick(many(28, 5).map(({ file }) => file));
    await vi.waitFor(() => expect(add.props().reading).toBeNull());
    expect(readPick).toHaveBeenCalledTimes(2);
    expect(notes()).toEqual([
      "Mỗi lần thêm tối đa 30 ảnh, đã bỏ qua 3 ảnh.",
      "1 ảnh không đọc được, đã bỏ qua.",
    ]);
    expect(titleOf(add.draw())).toBe("Thêm 29 ảnh");

    await add.pick(photo("n29", "2026-12-14"));
    expect(notes()).toEqual([]);
    expect(titleOf(add.draw())).toBe("Thêm 30 ảnh");

    // Saving makes them go too: they are not about what is saved.
    await add.pick(photo("n30", "2026-12-14"));
    expect(notes()).toHaveLength(1);
    add.props().onSave();
    expect(notes()).toEqual([]);
  });
});

// Spec 2026-12-31 R101, T25.
describe("AddPhotosSheet: photos that were not saved", () => {
  // Three photos, the second one named "A"; it is the only one that fails.
  const failOne = async () => {
    const add = sheet();
    await add.pick(...three);
    add.press("Ảnh 2");
    add.type("text", 0, "A");
    add.props().onSave();
    const job = lastJob();
    expect(job.photos.map(({ id }) => id)).toEqual(["q", "p", "r"]);
    job.onSaved("q");
    job.onSaved("r");
    finish({
      saved: 2,
      failed: 1,
      error: { message: "TypeError: Failed to fetch", code: "" },
    });
    return { add, first: job.photos[1] };
  };
  const alertOf = (page: string) =>
    /<p role="alert" class="([^"]*)">([^<]*)<\/p>/.exec(page);

  it("D/C25: stay in the sheet with their words, and the sheet says what happened", async () => {
    const { add } = await failOne();
    const page = add.draw();
    expect(add.onClose).not.toHaveBeenCalled();
    expect(titleOf(page)).toBe("Còn 1 ảnh");
    const [, classes, words] = alertOf(page) ?? [];
    expect(words).toBe(
      "Đã lưu 2 ảnh. 1 ảnh chưa lưu được, kiểm tra mạng rồi thử lại.",
    );
    expect(classes.split(" ")).toEqual(
      expect.arrayContaining(["bg-danger-soft", "text-danger-ink"]),
    );
    expect(tilesOf(page)).toHaveLength(1);
    expect(add.chosen()).toBe("p");
    expect(add.field("text", 0)?.value).toBe("A");
    expect(buttonOf(page, "Thử lại")).not.toContain("disabled=");
    expect(page).not.toContain("Chọn thêm ảnh");
    expect(page).not.toContain('type="file"');
    expect(page).not.toContain("vào sổ");
  });

  it("D/C3, D/C26: Thử lại sends only those, under the same id, with the words as they are now", async () => {
    const { add, first } = await failOne();
    add.type("text", 0, "B");
    add.props().onSave();
    expect(uploadMany).toHaveBeenCalledTimes(2);
    expect(lastJob().photos).toEqual([{ ...first, title: "B" }]);
    const sending = add.draw();
    expect(alertOf(sending)).toBeNull();
    expect(titleOf(sending)).toBe("Còn 1 ảnh");
    expect(buttonOf(sending, "Đang lưu 1/1…")).toContain('disabled=""');
    expect(sending).not.toContain("Chọn thêm ảnh");
    lastJob().onSaved("p");
    finish({ saved: 1, failed: 0, error: undefined });
    expect(add.onClose).toHaveBeenCalledOnce();
  });

  it("D/C25: taken out instead, the sheet starts over", async () => {
    const { add } = await failOne();
    add.press("Bỏ ảnh 1 ra");
    expect(add.draw()).toBe(sheetAtFirst());
  });
});

// The sheet as it opens. Picking gives the file input a new key, which the
// markup does not show.
function sheetAtFirst() {
  keptState.reset();
  return sheet().draw();
}
