import type { ComponentProps, ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmPanel, type SheetAsk } from "@/components/ui/Sheet";
import { keptState } from "@/components/ui/testState";
import { findElements, hostElements } from "@/components/ui/testTree";
import { photoPaths } from "@/lib/rules/photos";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { BookBar, PhotoBook, PhotoBookView } from "./PhotoBook";

type ViewProps = ComponentProps<typeof PhotoBookView>;
type BarProps = ComponentProps<typeof BookBar>;
type BookProps = ComponentProps<typeof PhotoBook>;

const state = vi.hoisted(() => ({
  online: true,
  removing: false,
  choosing: false,
}));
const remove = vi.hoisted(() => vi.fn());
const setCover = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/photos", () => ({
  usePhotoActions: () => ({
    edit: { isPending: false, mutate: () => {} },
    remove: { isPending: state.removing, mutate: remove },
  }),
  useSetCover: () => ({ isPending: state.choosing, mutate: setCover }),
}));
vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));
vi.mock("react", async (importOriginal) => {
  const { withKeptState } = await import("@/components/ui/testState");
  return withKeptState(await importOriginal<typeof import("react")>());
});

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

beforeEach(() => {
  state.online = true;
  state.removing = false;
  state.choosing = false;
  remove.mockReset();
  setCover.mockReset();
  keptState.reset();
});

// Spec 2026-12-31 §7.5, T16.
describe("D/G2: PhotoBookView", () => {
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

const barProps = (over: Partial<BarProps> = {}): BarProps => ({
  photoId: "p1",
  canEdit: true,
  chosen: false,
  online: true,
  busy: false,
  note: null,
  onEdit: () => {},
  onCover: () => {},
  onShare: () => {},
  onDelete: () => {},
  ...over,
});
const bar = (over: Partial<BarProps> = {}) =>
  html(<BookBar {...barProps(over)} />);
const buttonsOf = (page: string) => page.match(/<button.*?<\/button>/g) ?? [];
const wordsOf = (markup: string) => markup.replace(/<[^>]*>/g, "");
const isOff = (button: string) => /^<button[^>]* disabled=""/.test(button);

// Spec 2026-12-31 R54–R57, T18.
describe("BookBar", () => {
  it("C/C23: four buttons in a glass bar as high off the edge as the tab bar; two for a photo of someone else", () => {
    const mine = bar();
    const buttons = buttonsOf(mine);
    expect(buttons.map(wordsOf)).toEqual(["Sửa", "Đặt làm bìa", "Gửi", "Xóa"]);
    const icons = ["pencil", "star", "share", "trash"] as const;
    buttons.forEach((button, at) => {
      expect(button).toContain('<svg width="21" height="21"');
      expect(button).toContain(`d="${ICON_PATHS[icons[at]]}"`);
      expect(classesOf(button)).toContain("text-[12px]");
      expect(classesOf(button).includes("text-danger")).toBe(at === 3);
      expect(isOff(button)).toBe(false);
    });
    expect(mine).toMatch(
      /class="[^"]*pb-\[max\(calc\(env\(safe-area-inset-bottom\)\+10px\),26px\)\]/,
    );
    const glass = /<div[^>]*glass-strong[^>]*>/.exec(mine)?.[0];
    expect(classesOf(glass)).toEqual(
      expect.arrayContaining(["h-[62px]", "rounded-full"]),
    );

    expect(buttonsOf(bar({ canEdit: false })).map(wordsOf)).toEqual([
      "Đặt làm bìa",
      "Gửi",
    ]);
  });

  it("C/C24: one line over the buttons: no network, else what became of this photo, never of another", () => {
    const failed = {
      photoId: "p1",
      kind: "error",
      text: "Có lỗi xảy ra: boom",
    } as const;
    const lines = (markup: string) =>
      [
        ...markup.matchAll(/<p role="([a-z]+)" class="([^"]*)">([^<]*)<\/p>/g),
      ].map(([, role, classes, text]) => ({
        role,
        red: classes.split(" ").includes("text-danger"),
        small: classes.split(" ").includes("text-[13px]"),
        text,
      }));

    const offline = bar({ online: false, note: failed });
    expect(lines(offline)).toEqual([
      {
        role: "status",
        red: false,
        small: true,
        text: "Cần mạng để sửa, đặt bìa, gửi hoặc xóa ảnh.",
      },
    ]);
    expect(buttonsOf(offline).map(isOff)).toEqual([true, true, true, true]);

    expect(lines(bar({ note: failed }))).toEqual([
      { role: "alert", red: true, small: true, text: "Có lỗi xảy ra: boom" },
    ]);
    const other = bar({ note: { ...failed, photoId: "p2" } });
    expect(other).not.toContain("<p ");
    expect(other).not.toContain("boom");
    expect(
      lines(bar({ note: { ...failed, kind: "info", text: "Đã tải." } })),
    ).toEqual([{ role: "status", red: false, small: true, text: "Đã tải." }]);
  });
});

// Spec 2026-12-31 R58, T18.
describe("the cover button of BookBar", () => {
  it("C/C33: Đang là bìa with a full star, not to be pressed; else Đặt làm bìa with an empty one", () => {
    const star = (chosen: boolean) =>
      buttonsOf(bar({ chosen })).find((one) =>
        one.includes(`d="${ICON_PATHS.star}"`),
      ) ?? "";
    const chosen = star(true);
    expect(wordsOf(chosen)).toBe("Đang là bìa");
    expect(chosen).toContain('fill="currentColor"');
    expect(classesOf(chosen)).toContain("text-accent-text");
    expect(isOff(chosen)).toBe(true);
    // It says how things are, so it is not faded like a button that waits.
    expect(classesOf(chosen)).not.toContain("opacity-50");

    const open = star(false);
    expect(wordsOf(open)).toBe("Đặt làm bìa");
    expect(open).toContain('fill="none"');
    expect(isOff(open)).toBe(false);
  });
});

const baby = { id: "b1", family_id: "f1", name: "Bun", dob: DOB } as Baby;
// Draws the open book again from its kept state; `tree` is what it returned.
const book = (over: Partial<BookProps> = {}) => {
  const props: BookProps = {
    photos: five,
    startId: "p3",
    links: linksOf(over.photos ?? five),
    covers: [],
    baby,
    userId: "u1",
    isOwner: false,
    onClose: vi.fn(),
    ...over,
  };
  let tree: ReactElement | null = null;
  const Book = () => {
    tree = PhotoBook(props);
    return tree;
  };
  const draw = () => {
    keptState.rewind();
    return html(<Book />);
  };
  const part = <P,>(type: unknown) =>
    findElements(tree, (el) => el.type === type)[0]?.props as unknown as P;
  return {
    draw,
    props,
    view: () => part<ViewProps>(PhotoBookView),
    bar: () => part<BarProps>(BookBar),
    ask: () => part<SheetAsk | undefined>(ConfirmPanel),
    // The key handler of what the question stands in.
    keys: () =>
      findElements(
        tree,
        (el) =>
          el.type === "div" &&
          findElements(el, (one) => one.type === ConfirmPanel).length > 0,
      )[0]?.props.onKeyDown as ((event: unknown) => void) | undefined,
  };
};
const barButtons = (page: string) =>
  buttonsOf(page.slice(page.lastIndexOf("glass-strong"))).map(wordsOf);

// Spec 2026-12-31 R53, R55, R67, R68, T18, T21.
describe("PhotoBook", () => {
  it("C/C25: only the one who added a photo, or the owner of the family, may change it", () => {
    const two = ["Đặt làm bìa", "Gửi"];
    const four = ["Sửa", "Đặt làm bìa", "Gửi", "Xóa"];
    expect(barButtons(book({ userId: "u2" }).draw())).toEqual(two);
    expect(barButtons(book({ userId: "u1" }).draw())).toEqual(four);
    expect(barButtons(book({ userId: "u2", isOwner: true }).draw())).toEqual(
      four,
    );
  });

  it("C/C29: Xóa asks inside the book first; Esc answers no and leaves the book open", () => {
    const open = book();
    expect(open.draw()).not.toContain("Xóa ảnh này?");
    open.bar().onDelete();
    const page = open.draw();
    const inside = page.slice(
      page.indexOf("<dialog"),
      page.indexOf("</dialog>"),
    );
    expect(inside).toContain('role="alertdialog"');
    for (const words of [
      ">Xóa ảnh này?</h3>",
      ">Không khôi phục được.</p>",
      ">Xóa ảnh</button>",
      ">Giữ lại</button>",
    ])
      expect(inside).toContain(words);
    expect(remove).not.toHaveBeenCalled();
    // The arrow keys turn no page behind the question.
    const stopPropagation = vi.fn();
    open.keys()?.({ stopPropagation });
    expect(stopPropagation).toHaveBeenCalledOnce();

    const esc = () => {
      const preventDefault = vi.fn();
      open.view().onCancel?.({ preventDefault } as never);
      return preventDefault;
    };
    expect(esc()).toHaveBeenCalledOnce();
    const after = open.draw();
    expect(after).not.toContain("Xóa ảnh này?");
    expect(after).toContain(">3 / 5</span>");
    expect(open.props.onClose).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    // With nothing asked, Esc is left to close the book.
    expect(esc()).not.toHaveBeenCalled();

    open.bar().onDelete();
    open.draw();
    open.ask()?.onKeep();
    expect(open.draw()).not.toContain("Xóa ảnh này?");
    expect(remove).not.toHaveBeenCalled();
  });

  it("C/C30: Xóa ảnh deletes that photo once; the buttons wait; a failure is said under the same photo", () => {
    const open = book();
    open.draw();
    open.bar().onDelete();
    open.draw();
    open.ask()?.onConfirm();
    expect(remove).toHaveBeenCalledOnce();
    expect(remove.mock.calls[0][0]).toBe(five[2]);

    state.removing = true;
    const waiting = open.draw();
    expect(waiting).not.toContain("Xóa ảnh này?");
    const buttons = buttonsOf(
      waiting.slice(waiting.lastIndexOf("glass-strong")),
    );
    expect(buttons.map(isOff)).toEqual([true, true, true, true]);

    state.removing = false;
    remove.mock.calls[0][1].onError(new Error("boom"));
    const failed = open.draw();
    expect(failed).toMatch(
      /<p role="alert" class="[^"]*">Có lỗi xảy ra: boom<\/p>/,
    );
    expect(failed).toContain(">3 / 5</span>");
    expect(open.props.onClose).not.toHaveBeenCalled();
  });

  it("C/C30: the photo a question was about is gone meanwhile: no question about the one in its place", () => {
    const open = book();
    open.draw();
    open.bar().onDelete();
    const left = book({ photos: five.filter((one) => one.id !== "p3") });
    const page = left.draw();
    expect(page).toContain(" / 4</span>");
    expect(page).not.toContain("Xóa ảnh này?");
  });

  it("C/C31: the photo is gone from the list: the book shows the one that took its place", async () => {
    const react = await vi.importActual<typeof import("react")>("react");
    const three = five.slice(0, 3);
    const two = [three[0], three[2]];
    // Two draws of one mounted book: a state set while drawing draws it again
    // with its hooks kept, refs too.
    const Book = () => {
      const [rows, setRows] = react.useState(three);
      const tree = PhotoBook({ ...book().props, photos: rows, startId: "p2" });
      if (rows === three) setRows(two);
      return tree;
    };
    keptState.rewind();
    const page = html(<Book />);
    expect(page).toContain(">2 / 2</span>");
    const shown = pagesOf(page).findIndex((one) =>
      one.includes("Xem toàn màn hình"),
    );
    expect(shown).toBe(1);
    expect(pagesOf(page)[1]).toContain(">Ngồi vững</h2>");
  });
});

// Spec 2026-12-31 R59–R63, R115, T18, T19.
describe("the cover and Gửi in PhotoBook", () => {
  const LATER = "2026-12-31T00:00:00+00:00";
  const fetchFile = vi.fn();
  const share = vi.fn();
  const canShare = vi.fn();
  const anchor = { href: "", download: "", click: vi.fn() };
  const settled = () => new Promise((done) => setTimeout(done, 0));
  const line = (page: string) => {
    const found = /<p role="([a-z]+)" class="[^"]*">([^<]*)<\/p>/.exec(page);
    return found && { role: found[1], text: found[2] };
  };

  beforeEach(() => {
    fetchFile.mockReset();
    fetchFile.mockImplementation(async () => new Response("jpeg"));
    share.mockReset();
    share.mockResolvedValue(undefined);
    canShare.mockReset();
    canShare.mockReturnValue(true);
    vi.stubGlobal("fetch", fetchFile);
    vi.stubGlobal("navigator", { share, canShare });
    vi.stubGlobal("document", { createElement: () => anchor });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("C/C34: anyone may choose the cover, with a photo of someone else too; a refusal is said and the button stays", () => {
    const open = book({ userId: "u2" });
    expect(open.draw()).toContain("Đặt làm bìa");
    open.bar().onCover();
    expect(setCover).toHaveBeenCalledOnce();
    expect(setCover.mock.calls[0][0]).toBe("p3");
    state.choosing = true;
    open.draw();
    expect(open.bar().busy).toBe(true);
    state.choosing = false;
    setCover.mock.calls[0][1].onError({ code: "42501", message: "denied" });
    const page = open.draw();
    expect(line(page)).toEqual({
      role: "alert",
      text: "Bạn không có quyền thực hiện thao tác này",
    });
    expect(barButtons(page)).toEqual(["Đặt làm bìa", "Gửi"]);

    // Chosen by now: the book reads it from the covers of the list.
    const chosen = book({
      userId: "u2",
      covers: [{ photo_id: "p3", chosen_at: LATER }],
    });
    expect(barButtons(chosen.draw())).toEqual(["Đang là bìa", "Gửi"]);
  });

  it("C/C38: too long after the tap: it says to press again, and the next press loads nothing", async () => {
    share.mockRejectedValueOnce({ name: "NotAllowedError" });
    const open = book();
    open.draw();
    open.bar().onShare();
    const loading = open.draw();
    const buttons = buttonsOf(
      loading.slice(loading.lastIndexOf("glass-strong")),
    );
    expect(isOff(buttons[2])).toBe(true);
    await settled();
    expect(line(open.draw())).toEqual({
      role: "status",
      text: "Ảnh đã sẵn sàng, bấm Gửi lần nữa.",
    });
    expect(open.bar().busy).toBe(false);
    expect(fetchFile.mock.calls).toEqual([[url("p3")]]);

    // Another photo has its own file, the one that waits is not sent for it.
    const other = book({ startId: "p4" });
    other.draw();
    other.bar().onShare();
    await settled();
    expect(fetchFile.mock.calls).toEqual([[url("p3")], [url("p4")]]);
  });

  it("C/C38: the second press shares the file that waits, and the line goes", async () => {
    share.mockRejectedValueOnce({ name: "NotAllowedError" });
    const open = book();
    open.draw();
    open.bar().onShare();
    await settled();
    open.draw();
    open.bar().onShare();
    expect(share).toHaveBeenCalledTimes(2);
    expect(share.mock.calls[1][0].files[0].name).toBe("kim-bun-2026-12-20.jpg");
    await settled();
    expect(fetchFile).toHaveBeenCalledOnce();
    expect(line(open.draw())).toBeNull();
    // It has been shared, so it waits no more.
    open.bar().onShare();
    await settled();
    expect(fetchFile).toHaveBeenCalledTimes(2);
  });

  it("C/C38: saved to the phone, or not loaded: each has its line", async () => {
    canShare.mockReturnValue(false);
    const open = book();
    open.draw();
    open.bar().onShare();
    await settled();
    expect(line(open.draw())).toEqual({
      role: "status",
      text: "Đã tải ảnh về máy.",
    });

    fetchFile.mockRejectedValueOnce(new TypeError("Load failed"));
    open.bar().onShare();
    await settled();
    const failed = {
      role: "alert",
      text: "Không tải được ảnh, kiểm tra mạng rồi thử lại.",
    };
    expect(line(open.draw())).toEqual(failed);

    // Without a link there is nothing to load.
    keptState.reset();
    fetchFile.mockClear();
    const bare = book({ links: {} });
    bare.draw();
    bare.bar().onShare();
    await settled();
    expect(line(bare.draw())).toEqual(failed);
    expect(fetchFile).not.toHaveBeenCalled();
  });
});
