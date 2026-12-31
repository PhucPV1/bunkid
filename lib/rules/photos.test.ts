import { describe, expect, it } from "vitest";
import type { PhotoCover } from "@/lib/supabase/rows";
import { addDays, addMonths } from "./days";
import {
  ageMonthsOn,
  bookIndex,
  bookText,
  defaultTakenOn,
  fitWithin,
  foldRest,
  isChosenCover,
  memoryLabel,
  memoryLine,
  monthLabel,
  pageAt,
  parsePhotoForm,
  parsePhotoText,
  PHOTO_BATCH,
  photoBatches,
  photoLink,
  photoMonths,
  photoPath,
  photoPaths,
  storageLine,
  thumbPath,
  usage,
} from "./photos";
import { formatAgeVi } from "./time";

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
  it("B/G2: warns from 900 MB and blocks from 1000 MB", () => {
    expect(usage(250 * MB)).toEqual({
      level: "ok",
      text: "Đã dùng 250 MB / 1 GB",
    });
    expect(usage(900 * MB).level).toBe("warn");
    expect(usage(900 * MB).text).toBe(
      "Đã dùng 900 MB / 1 GB. Sắp đầy dung lượng.",
    );
    expect(usage(1000 * MB).level).toBe("full");
  });

  // Spec 2026-12-31 R32.
  it("B/C18: storageLine counts the photos, and says what they take once that is known", () => {
    expect(storageLine(16, 6 * MB)).toBe("16 ảnh · đã dùng 6 MB / 1 GB");
    expect(storageLine(1, undefined)).toBe("1 ảnh");
    expect(storageLine(1234, 900 * MB)).toBe(
      "1.234 ảnh · đã dùng 900 MB / 1 GB",
    );
  });
});

// Spec 2026-12-24 R65.
describe("the list of memories", () => {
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

// Spec 2026-12-31 R20–R25: the memory book is sorted by month of age.
describe("the months of the memory book", () => {
  const D = "2026-08-15";
  const memory = (id: string, taken_on: string, title: string | null) => ({
    id,
    taken_on,
    title,
  });
  const a = memory("a", "2026-12-20", null);
  const b = memory("b", "2026-12-16", "A");
  const c = memory("c", "2026-12-14", null);
  const d = memory("d", "2026-11-15", "B");
  const e = memory("e", "2026-08-20", null);
  const L = [a, b, c, d, e];

  it("A/G5: the rules in use before the months stay as they are", () => {
    expect(memoryLine(D, "2026-12-16")).toBe("16/12/2026 · 4 tháng 1 ngày");
    expect(memoryLabel({ ...b, caption: "Ở nhà bà" })).toBe("A");
    expect(photoBatches(L).map((batch) => batch.length)).toEqual([5]);
    expect(usage(250 * MB).text).toBe("Đã dùng 250 MB / 1 GB");
  });

  it.each(["2026-01-31", "2024-02-29", "2026-08-15"])(
    "A/C35: ageMonthsOn counts the months formatAgeVi writes, every day of 26 months from %s",
    (dob) => {
      const end = addMonths(dob, 26);
      let days = 0;
      for (let day = dob; day <= end; day = addDays(day, 1)) {
        const age = formatAgeVi(dob, new Date(`${day}T05:00:00Z`));
        const written = Number(/^(\d+) tháng/.exec(age)?.[1] ?? 0);
        expect(ageMonthsOn(dob, day), `${day}: ${age}`).toBe(written);
        days += 1;
      }
      expect(days).toBeGreaterThan(780);
    },
  );

  it("A/C35: a month ends on the last day of a short month; before the birth is 0", () => {
    const months = [
      "2026-02-27",
      "2026-02-28",
      "2026-03-30",
      "2026-03-31",
      "2025-12-31",
    ].map((day) => ageMonthsOn("2026-01-31", day));
    expect(months).toEqual([0, 1, 1, 2, 0]);
  });

  it("A/C36: the oldest month of age first, each with its label, cover and other photos", () => {
    const f = memory("f", "2026-08-01", null); // before the day of birth
    expect(photoMonths([...L, f], D, [])).toEqual([
      {
        months: 4,
        label: "4 tháng tuổi",
        photos: [a, b],
        cover: b,
        rest: [a],
      },
      {
        months: 3,
        label: "3 tháng tuổi",
        photos: [c, d],
        cover: d,
        rest: [c],
      },
      {
        months: 0,
        label: "Dưới 1 tháng tuổi",
        photos: [e, f],
        cover: e,
        rest: [f],
      },
    ]);
    expect(photoMonths([], D, [])).toEqual([]);
    expect(monthLabel(1)).toBe("1 tháng tuổi");
    expect(monthLabel(15)).toBe("15 tháng tuổi");
  });

  // The two moments differ only below the millisecond.
  const early = "2026-12-31T07:00:00.1234+00:00";
  const late = "2026-12-31T07:00:00.123456+00:00";
  const chose = (photo_id: string, chosen_at = early): PhotoCover => ({
    photo_id,
    chosen_at,
  });
  it.each([
    ["one photo chosen", [chose("a")], "a", ["b"], "d"],
    ["two chosen", [chose("a"), chose("b", late)], "b", ["a"], "d"],
    ["the same two", [chose("b", late), chose("a")], "b", ["a"], "d"],
    ["a choice in another month", [chose("c")], "b", ["a"], "c"],
    ["a photo that is gone", [chose("z")], "b", ["a"], "d"],
    ["two at the same moment", [chose("a"), chose("b")], "a", ["b"], "d"],
  ])(
    "A/C37: %s: the cover is the last one chosen of that month",
    (_, covers, cover, rest, coverOf3) => {
      const [four, three] = photoMonths(L, D, covers);
      expect(four.months).toBe(4);
      expect(four.cover.id).toBe(cover);
      expect(four.rest.map((photo) => photo.id)).toEqual(rest);
      expect(three.months).toBe(3);
      expect(three.cover.id).toBe(coverOf3);
    },
  );

  // Spec 2026-12-31 R58, T18.
  it("C/C32: a photo is a chosen cover only when someone chose it, and last", () => {
    const month = [
      memory("a", "2026-12-20", "A"),
      memory("b", "2026-12-16", null),
    ];
    const chosen = (covers: PhotoCover[]) =>
      ["a", "b"].map((id) => isChosenCover(month, D, covers, id));
    expect(chosen([chose("a")])).toEqual([true, false]);
    expect(chosen([chose("a"), chose("b", late)])).toEqual([false, true]);
    // The app itself takes "a", the one with a name.
    expect(chosen([])).toEqual([false, false]);
  });

  it("A/C38: at most 8 small squares, the last one counting what is behind it", () => {
    const rest = (n: number) => Array.from({ length: n }, (_, i) => i);
    const folded = [0, 1, 8, 9, 39].map((n) => foldRest(rest(n), false));
    expect(folded.map(({ shown }) => shown)).toEqual([0, 1, 8, 8, 8].map(rest));
    expect(folded.map(({ more }) => more)).toEqual([0, 0, 0, 2, 32]);
    expect(foldRest(rest(39), true)).toEqual({ shown: rest(39), more: 0 });
  });
});

// Spec 2026-12-31 R44, R46, R47, R52, R53, T16, T17.
describe("the pages of the memory book", () => {
  it("C/C14: the book stays at its photo; when that is gone, at the one that took its place", () => {
    const list = ["a", "b", "c", "d"];
    expect(bookIndex(list, "c", 2)).toBe(2);
    expect(bookIndex(["x", ...list], "c", 2)).toBe(3);
    expect(bookIndex(["a", "c", "d"], "b", 1)).toBe(1);
    expect(bookIndex(["a", "b", "c"], "d", 3)).toBe(2);
    expect(bookIndex([], "a", 0)).toBeNull();
  });

  it("C/C15: the page in the middle of the strip, also past its two ends", () => {
    const at = [-40, 164, 166, 660, 9999].map((left) => pageAt(left, 330, 5));
    expect(at).toEqual([0, 0, 1, 2, 4]);
    expect(pageAt(660, 0, 5)).toBe(0);
  });

  it("C/C16: the name over the day and the age; without a name the age, then the day alone", () => {
    const photo = { title: "Ngồi vững", taken_on: "2026-12-20" };
    expect(bookText("2026-08-15", photo)).toEqual({
      big: "Ngồi vững",
      small: "20/12/2026 · 4 tháng 5 ngày",
    });
    expect(bookText("2026-08-15", { ...photo, title: null })).toEqual({
      big: "4 tháng 5 ngày",
      small: "20/12/2026",
    });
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
