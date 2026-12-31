import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compressPhoto, makeThumb } from "./photoCompress";

const FILE = {} as File;
const BLOB = { size: 7 } as Blob;

// What the made-up browser was asked to do.
const seen = {
  bitmap: [] as unknown[][],
  draw: [] as unknown[][],
  encode: [] as unknown[][],
  canvas: { width: 0, height: 0 },
  close: vi.fn(),
};

function browserWith(photo: { width: number; height: number }) {
  const bitmap = { ...photo, close: seen.close };
  vi.stubGlobal("createImageBitmap", async (...args: unknown[]) => {
    seen.bitmap.push(args);
    return bitmap;
  });
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        getContext: () => ({
          drawImage: (source: unknown, ...box: unknown[]) => {
            expect(source).toBe(bitmap);
            seen.draw.push(box);
          },
        }),
        toBlob: (done: (blob: Blob) => void, ...args: unknown[]) => {
          seen.encode.push(args);
          done(BLOB);
        },
      };
      seen.canvas = canvas;
      return canvas;
    },
  });
}

const canvasSize = () => [seen.canvas.width, seen.canvas.height];

beforeEach(() => {
  seen.bitmap = [];
  seen.draw = [];
  seen.encode = [];
  seen.close.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// Spec 2026-12-31 R10.
describe("compressPhoto", () => {
  it("A/G1: without options: 1600 px at most, JPEG 0.8, upright, and the bitmap is let go", async () => {
    browserWith({ width: 4032, height: 3024 });
    await expect(compressPhoto(FILE)).resolves.toBe(BLOB);
    expect(canvasSize()).toEqual([1600, 1200]);
    expect(seen.draw).toEqual([[0, 0, 1600, 1200]]);
    expect(seen.encode).toEqual([["image/jpeg", 0.8]]);
    expect(seen.bitmap).toEqual([[FILE, { imageOrientation: "from-image" }]]);
    expect(seen.close).toHaveBeenCalledTimes(1);
  });

  it("A/C1: takes another longest side and quality", async () => {
    browserWith({ width: 3024, height: 4032 });
    await expect(
      compressPhoto(FILE, { maxSide: 480, quality: 0.75 }),
    ).resolves.toBe(BLOB);
    expect(canvasSize()).toEqual([360, 480]);
    expect(seen.draw).toEqual([[0, 0, 360, 480]]);
    expect(seen.encode).toEqual([["image/jpeg", 0.75]]);
  });
});

describe("makeThumb", () => {
  it.each([
    ["a large photo is drawn at 480 px", [1200, 1600], [360, 480]],
    ["a smaller photo keeps its size", [400, 300], [400, 300]],
  ])("A/C2: %s, JPEG 0.75", async (_, [width, height], drawn) => {
    browserWith({ width, height });
    await expect(makeThumb(FILE)).resolves.toBe(BLOB);
    expect(canvasSize()).toEqual(drawn);
    expect(seen.draw).toEqual([[0, 0, ...drawn]]);
    expect(seen.encode).toEqual([["image/jpeg", 0.75]]);
  });
});
