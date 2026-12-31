import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readPick } from "./photoPick";

const DOB = "2026-08-15";
const NOW = new Date("2026-12-31T05:00:00Z");
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// The start of a camera JPEG whose EXIF block says "2026:12:05 08:30:00".
const text = (words: string) => [...words].map((c) => c.charCodeAt(0));
const tiff = [
  ...[0x4d, 0x4d, 0, 42, 0, 0, 0, 8], // big-endian, the first list is at 8
  ...[0, 1, 0x01, 0x32, 0, 2, 0, 0, 0, 20, 0, 0, 0, 26, 0, 0, 0, 0], // DateTime
  ...text("2026:12:05 08:30:00"),
  0,
];
const CAMERA = Uint8Array.from([
  ...[0xff, 0xd8, 0xff, 0xe1, 0, tiff.length + 8],
  ...[...text("Exif"), 0, 0],
  ...tiff,
]);
const lastModified = Date.parse("2026-12-20T05:00:00Z");
const files = {
  camera: new File([CAMERA], "1.jpg", { lastModified }),
  plain: new File([Uint8Array.from([0xff, 0xd8])], "2.jpg", { lastModified }),
  words: new File(["not a picture"], "3.jpg", { lastModified }),
};

// What the made-up browser drew, and the links it made.
const drawn: { side: number; blob: Blob }[] = [];
const linked: Blob[] = [];

beforeEach(() => {
  drawn.length = 0;
  linked.length = 0;
  vi.stubGlobal("createImageBitmap", async (file: File) => {
    if (file === files.words) throw new Error("not a picture");
    return { width: 3024, height: 4032, close: () => {} };
  });
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({ drawImage: () => {} }),
        toBlob: (done: (blob: Blob) => void) => {
          const blob = new Blob([String(drawn.length)]);
          drawn.push({ side: Math.max(canvas.width, canvas.height), blob });
          done(blob);
        },
      };
      return canvas;
    },
  });
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    linked.push(blob as Blob);
    return `blob:${linked.length}`;
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Spec 2026-12-31 R91, R98, T24.
describe("readPick", () => {
  it("D/C3, D/C5: takes the day of the photo and its small copy, which is also its preview; a file that is no picture gives null", async () => {
    const camera = await readPick(files.camera, DOB, NOW);
    const plain = await readPick(files.plain, DOB, NOW);
    expect(drawn.map(({ side }) => side)).toEqual([480, 480]);
    expect(camera).toEqual({
      id: expect.stringMatching(UUID),
      file: files.camera,
      thumb: drawn[0].blob,
      preview: "blob:1",
      takenOn: "2026-12-05",
      title: "",
      caption: "",
    });
    expect(plain).toMatchObject({
      file: files.plain,
      preview: "blob:2",
      takenOn: "2026-12-20",
    });
    expect(camera?.thumb).toBe(drawn[0].blob);
    expect(plain?.thumb).toBe(drawn[1].blob);
    expect(linked[0]).toBe(drawn[0].blob);
    expect(linked[1]).toBe(drawn[1].blob);
    expect(plain?.id).toMatch(UUID);
    expect(plain?.id).not.toBe(camera?.id);

    await expect(readPick(files.words, DOB, NOW)).resolves.toBeNull();
    expect(linked).toHaveLength(2);
  });
});
