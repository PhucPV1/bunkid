import { describe, expect, it } from "vitest";
import * as photos from "./photos";
import {
  defaultTakenOn,
  fitWithin,
  memoryLabel,
  memoryLine,
  parsePhotoForm,
  parsePhotoText,
  PHOTO_BATCH,
  photoBatches,
  photoLink,
  photoPath,
  photoPaths,
  thumbPath,
  usage,
} from "./photos";

const MB = 1024 ** 2;

describe("fitWithin (spec §6.14)", () => {
  it("keeps small images and scales the longest side down to 1600 px", () => {
    expect(fitWithin(1200, 800)).toEqual({ width: 1200, height: 800 });
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(1600, 900)).toEqual({ width: 1600, height: 900 });
  });
});

describe("photoPath", () => {
  it("uses <family_id>/<baby_id>/<uuid>.jpg", () => {
    expect(photoPath("f", "b", "p")).toBe("f/b/p.jpg");
  });
});

// Spec 2026-12-31 R11, R17: the small copy next to the file.
describe("the small copy of a photo", () => {
  it("A/C3: thumbPath is the path with .thumb before .jpg", () => {
    expect(thumbPath("a/b/c.jpg")).toBe("a/b/c.thumb.jpg");
  });

  it("A/C14: photoPaths asks for the file, then the small copy, of each photo", () => {
    const run = Array.from({ length: 24 }, (_, i) => ({
      storage_path: `f/b/p${i + 1}.jpg`,
    }));
    const paths = photoPaths(run);
    expect(paths).toHaveLength(48);
    expect(paths.slice(0, 4)).toEqual([
      "f/b/p1.jpg",
      "f/b/p1.thumb.jpg",
      "f/b/p2.jpg",
      "f/b/p2.thumb.jpg",
    ]);
    expect(paths.slice(-2)).toEqual(["f/b/p24.jpg", "f/b/p24.thumb.jpg"]);
  });

  it("A/C15: photoLink is the small copy, else the file, else nothing yet", () => {
    const photo = { storage_path: "f/b/p.jpg" };
    const file = { "f/b/p.jpg": "file" };
    const both = { ...file, "f/b/p.thumb.jpg": "small" };
    const links = [both, file, {}, undefined];
    expect(links.map((urls) => photoLink(urls, photo, "thumb"))).toEqual([
      "small",
      "file",
      undefined,
      undefined,
    ]);
    expect(links.map((urls) => photoLink(urls, photo, "full"))).toEqual([
      "file",
      "file",
      undefined,
      undefined,
    ]);
  });
});

describe("usage (spec §6.14)", () => {
  it("warns from 900 MB and blocks from 1000 MB", () => {
    expect(usage(250 * MB)).toEqual({
      level: "ok",
      percent: (250 / 1024) * 100,
      text: "Đã dùng 250 MB / 1 GB",
    });
    expect(usage(900 * MB).level).toBe("warn");
    expect(usage(900 * MB).text).toBe(
      "Đã dùng 900 MB / 1 GB. Sắp đầy dung lượng.",
    );
    expect(usage(1000 * MB).level).toBe("full");
    expect(usage(2000 * MB).percent).toBe(100);
  });
});

// Spec 2026-12-24 R65, R69.
describe("the list of memories", () => {
  it("is no longer grouped by month of age", () => {
    for (const name of ["groupByAgeMonth", "monthLabel", "ageMonthsOn"])
      expect(Object.keys(photos), name).not.toContain(name);
  });

  it("memoryLine is the day in full and the age on that day", () => {
    expect(memoryLine("2026-09-14", "2026-11-14")).toBe("14/11/2026 · 2 tháng");
    expect(memoryLine("2026-09-14", "2026-09-20")).toBe("20/09/2026 · 6 ngày");
    expect(memoryLine("2026-09-14", "2027-10-01")).toBe(
      "01/10/2027 · 12 tháng 17 ngày",
    );
  });

  it("memoryLabel is the name, else the note, else the day", () => {
    const photo = {
      title: "Biết lẫy",
      caption: "Ở nhà bà",
      taken_on: "2026-11-14",
    };
    expect(memoryLabel(photo)).toBe("Biết lẫy");
    expect(memoryLabel({ ...photo, title: null })).toBe("Ở nhà bà");
    expect(memoryLabel({ ...photo, title: null, caption: null })).toBe(
      "Ảnh ngày 2026-11-14",
    );
  });

  it("photoBatches cuts the list into runs of 24, in order", () => {
    expect(PHOTO_BATCH).toBe(24);
    expect(photoBatches([])).toEqual([]);
    const list = Array.from({ length: 50 }, (_, i) => i);
    const batches = photoBatches(list);
    expect(batches.map((batch) => batch.length)).toEqual([24, 24, 2]);
    expect(batches.flat()).toEqual(list);
    expect(photoBatches(list.slice(0, 24))).toHaveLength(1);
    expect(photoBatches([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  });
});

describe("photo form", () => {
  const now = new Date("2026-11-14T03:00:00Z");
  it("defaults the day to the EXIF day, else the file date, within dob..today", () => {
    const picked = Date.parse("2026-11-14T02:00:00Z");
    expect(defaultTakenOn("2026-10-05", picked, "2026-09-14", now)).toBe(
      "2026-10-05",
    );
    expect(
      defaultTakenOn(
        null,
        Date.parse("2026-11-10T20:00:00Z"),
        "2026-09-14",
        now,
      ),
    ).toBe("2026-11-11");
    expect(defaultTakenOn("2025-01-01", picked, "2026-09-14", now)).toBe(
      "2026-09-14",
    );
    expect(
      defaultTakenOn(
        null,
        Date.parse("2027-01-01T00:00:00Z"),
        "2026-09-14",
        now,
      ),
    ).toBe("2026-11-14");
  });

  const ctx = { dob: "2026-09-14", today: "2026-11-14" };

  it("checks the day and the caption", () => {
    expect(
      parsePhotoForm(
        { takenOn: "2026-11-14", title: "", caption: "  Lần đầu cười " },
        ctx,
      ),
    ).toEqual({
      ok: true,
      value: { taken_on: "2026-11-14", title: null, caption: "Lần đầu cười" },
    });
    expect(
      parsePhotoForm({ takenOn: "2026-11-15", title: "", caption: "" }, ctx),
    ).toEqual({
      ok: false,
      message: "Ngày chụp phải từ ngày sinh đến hôm nay.",
    });
    expect(
      parsePhotoForm(
        { takenOn: "2026-11-14", title: "", caption: "x".repeat(201) },
        ctx,
      ),
    ).toEqual({
      ok: false,
      message: "Ghi chú tối đa 200 ký tự.",
    });
  });

  // Spec 2026-12-24 R61, R110.
  it("takes an optional name: trimmed, blank is none, 60 characters at most", () => {
    const form = (title: string) =>
      parsePhotoForm({ takenOn: "2026-11-14", title, caption: "" }, ctx);
    const named = (title: string | null) => ({
      ok: true,
      value: { taken_on: "2026-11-14", title, caption: null },
    });
    expect(form("")).toEqual(named(null));
    expect(form("   ")).toEqual(named(null));
    expect(form("  Biết lẫy ")).toEqual(named("Biết lẫy"));
    expect(form("x".repeat(60))).toEqual(named("x".repeat(60)));
    // The spaces around a name do not count towards its length.
    expect(form(` ${"x".repeat(60)} `)).toEqual(named("x".repeat(60)));
    expect(form("x".repeat(61))).toEqual({
      ok: false,
      message: "Tên tối đa 60 ký tự.",
    });
  });

  it("a form with no name field has no name", () => {
    expect(
      parsePhotoForm({ takenOn: "2026-11-14", caption: "Tắm" }, ctx),
    ).toEqual({
      ok: true,
      value: { taken_on: "2026-11-14", title: null, caption: "Tắm" },
    });
  });

  it("says the day first, then the name, then the note", () => {
    const long = { title: "x".repeat(61), caption: "x".repeat(201) };
    expect(parsePhotoForm({ takenOn: "", ...long }, ctx)).toMatchObject({
      message: "Ngày chụp phải từ ngày sinh đến hôm nay.",
    });
    expect(
      parsePhotoForm({ takenOn: "2026-11-14", ...long }, ctx),
    ).toMatchObject({ message: "Tên tối đa 60 ký tự." });
  });

  // Spec 2026-12-24 R67: the same rules when a saved photo is renamed.
  it("parsePhotoText checks the name and the note without a day", () => {
    expect(
      parsePhotoText({ title: " Biết lẫy ", caption: " Ở nhà bà " }),
    ).toEqual({ ok: true, value: { title: "Biết lẫy", caption: "Ở nhà bà" } });
    expect(parsePhotoText({ title: "", caption: " " })).toEqual({
      ok: true,
      value: { title: null, caption: null },
    });
    expect(parsePhotoText({ title: "x".repeat(61), caption: "" })).toEqual({
      ok: false,
      message: "Tên tối đa 60 ký tự.",
    });
    expect(parsePhotoText({ title: "", caption: "x".repeat(201) })).toEqual({
      ok: false,
      message: "Ghi chú tối đa 200 ký tự.",
    });
  });
});
