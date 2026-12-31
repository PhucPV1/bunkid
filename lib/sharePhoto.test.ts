import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sharePhoto } from "./sharePhoto";

const LINK = "https://x.test/f1/b1/p1.jpg?token=t";
const NAME = "kim-bun-2026-12-20.jpg";
const fetchFile = vi.fn();
const share = vi.fn();
const canShare = vi.fn();
const anchors: { href: string; download: string; click: () => void }[] = [];

const named = (name: string) => Object.assign(new Error(name), { name });
const send = (file?: File) =>
  sharePhoto({ link: LINK, takenOn: "2026-12-20", file });

beforeEach(() => {
  fetchFile.mockReset();
  fetchFile.mockImplementation(
    async () => new Response("jpeg", { status: 200 }),
  );
  share.mockReset();
  share.mockResolvedValue(undefined);
  canShare.mockReset();
  canShare.mockReturnValue(true);
  anchors.length = 0;
  vi.stubGlobal("fetch", fetchFile);
  vi.stubGlobal("navigator", { share, canShare });
  vi.stubGlobal("document", {
    createElement: (tag: string) => {
      expect(tag).toBe("a");
      const anchor = { href: "", download: "", click: vi.fn() };
      anchors.push(anchor);
      return anchor;
    },
  });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Spec 2026-12-31 R60–R63, T19.
describe("sharePhoto", () => {
  const saved = () => {
    expect(anchors).toHaveLength(1);
    expect(anchors[0]).toMatchObject({ href: "blob:x", download: NAME });
    expect(anchors[0].click).toHaveBeenCalledOnce();
  };

  it("C/C36: hands the file alone to the phone, with no words", async () => {
    await expect(send()).resolves.toEqual({ kind: "shared" });
    expect(fetchFile.mock.calls).toEqual([[LINK]]);
    expect(share).toHaveBeenCalledOnce();
    const [data] = share.mock.calls[0];
    expect(Object.keys(data)).toEqual(["files"]);
    expect(data.files).toHaveLength(1);
    expect(data.files[0]).toBeInstanceOf(File);
    expect(data.files[0].name).toBe(NAME);
    expect(data.files[0].type).toBe("image/jpeg");
    await expect(data.files[0].text()).resolves.toBe("jpeg");
    // The phone was asked about the very same thing.
    expect(canShare.mock.calls).toEqual([[data]]);
    expect(anchors).toEqual([]);
  });

  it("C/C36: closing the sheet without sending says nothing and saves nothing", async () => {
    share.mockRejectedValue(named("AbortError"));
    await expect(send()).resolves.toEqual({ kind: "cancelled" });
    expect(anchors).toEqual([]);
  });

  it("C/C36: a phone that cannot share a file saves it", async () => {
    vi.stubGlobal("navigator", {});
    await expect(send()).resolves.toEqual({ kind: "saved" });
    saved();
  });

  it("C/C36: neither does one that says no", async () => {
    canShare.mockReturnValue(false);
    await expect(send()).resolves.toEqual({ kind: "saved" });
    expect(share).not.toHaveBeenCalled();
    saved();
  });

  it("C/C36: a share sheet that breaks for another reason: the file is saved", async () => {
    // Not every DOMException is an Error, so it is told by its name.
    share.mockRejectedValue({ name: "DataError" });
    await expect(send()).resolves.toEqual({ kind: "saved" });
    saved();
  });

  it("C/C37: too long after the tap: the file is handed back, and the next press shares it at once", async () => {
    share.mockRejectedValueOnce({ name: "NotAllowedError" });
    const first = await send();
    expect(first).toEqual({ kind: "again", file: expect.any(File) });
    const { file } = first as { file: File };
    expect(file.name).toBe(NAME);

    fetchFile.mockClear();
    share.mockClear();
    const second = send(file);
    // Called before anything was waited for: the tap still counts.
    expect(share.mock.calls).toEqual([[{ files: [file] }]]);
    await expect(second).resolves.toEqual({ kind: "shared" });
    expect(fetchFile).not.toHaveBeenCalled();
    expect(anchors).toEqual([]);
  });

  it("C/C37: a file that does not arrive is neither shared nor saved", async () => {
    fetchFile.mockRejectedValueOnce(new TypeError("Load failed"));
    await expect(send()).resolves.toEqual({ kind: "failed" });
    fetchFile.mockResolvedValueOnce(new Response("no", { status: 403 }));
    await expect(send()).resolves.toEqual({ kind: "failed" });
    expect(share).not.toHaveBeenCalled();
    expect(anchors).toEqual([]);
  });
});
