import type { PhotoCover } from "@/lib/supabase/rows";
import { addMonths, formatDayFull } from "./days";
import { formatAgeVi, vnDateString } from "./time";

// Spec §6.14: longest side at most 1600 px, JPEG quality 0.8.
export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.8;
// Spec 2026-12-31 R10: the small copy a grid of photos draws.
export const THUMB_SIDE = 480;
export const THUMB_QUALITY = 0.75;
export const MAX_PHOTO_BYTES = 5_242_880; // the check on photos.size_bytes
export const WARN_BYTES = 900 * 1024 ** 2;
export const BLOCK_BYTES = 1000 * 1024 ** 2;

export function fitWithin(
  width: number,
  height: number,
  max: number = MAX_SIDE,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

// Spec §5.2: <family_id>/<baby_id>/<uuid>.jpg.
export function photoPath(
  familyId: string,
  babyId: string,
  id: string,
): string {
  return `${familyId}/${babyId}/${id}.jpg`;
}

// Spec 2026-12-31 R11: the small copy lives next to the file.
export function thumbPath(path: string): string {
  return path.replace(/\.jpg$/, ".thumb.jpg");
}

// Spec 2026-12-31 R17: what a run of the list asks links for: of each photo
// its file, then its small copy.
export function photoPaths(
  photos: readonly { storage_path: string }[],
): string[] {
  return photos.flatMap(({ storage_path }) => [
    storage_path,
    thumbPath(storage_path),
  ]);
}

// Spec 2026-12-31 R17: "thumb" is the small copy, else the file (a photo from
// before the small copies has none); "full" is the file. undefined: no link yet.
export function photoLink(
  urls: Record<string, string> | undefined,
  photo: { storage_path: string },
  size: "thumb" | "full",
): string | undefined {
  const full = urls?.[photo.storage_path];
  return size === "full"
    ? full
    : (urls?.[thumbPath(photo.storage_path)] ?? full);
}

export type Usage = {
  level: "ok" | "warn" | "full";
  text: string;
};

const whole = (value: number) =>
  new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(value);
const room = (bytes: number) => `${whole(bytes / 1024 ** 2)} MB / 1 GB`;

export function usage(totalBytes: number): Usage {
  const text = `Đã dùng ${room(totalBytes)}`;
  if (totalBytes >= BLOCK_BYTES)
    return {
      level: "full",
      text: `${text}. Đã đầy, không tải thêm ảnh được; xóa bớt ảnh cũ.`,
    };
  if (totalBytes >= WARN_BYTES)
    return { level: "warn", text: `${text}. Sắp đầy dung lượng.` };
  return { level: "ok", text };
}

// Spec 2026-12-31 R32: the last line of the memory book. undefined: the room the
// photos take is not known yet.
export function storageLine(
  count: number,
  totalBytes: number | undefined,
): string {
  const photos = `${whole(count)} ảnh`;
  return totalBytes === undefined
    ? photos
    : `${photos} · đã dùng ${room(totalBytes)}`;
}

// The baby's age on a day. The day becomes a moment the way GrowthScreen does it.
const ageOn = (dob: string, day: string) =>
  formatAgeVi(dob, new Date(`${day}T05:00:00Z`));

// Spec 2026-12-24 R65: the line under a memory's name, its day and the baby's
// age on that day.
export function memoryLine(dob: string, takenOn: string): string {
  return `${formatDayFull(takenOn)} · ${ageOn(dob, takenOn)}`;
}

// Spec 2026-12-24 R65: what a screen reader calls a memory.
export function memoryLabel(photo: {
  title: string | null;
  caption: string | null;
  taken_on: string;
}): string {
  return photo.title ?? photo.caption ?? `Ảnh ngày ${photo.taken_on}`;
}

// Spec 2026-12-31 R17: the photos are signed in runs of 24, in list order.
export const PHOTO_BATCH = 24;

export function photoBatches<T>(
  photos: readonly T[],
  size = PHOTO_BATCH,
): T[][] {
  const batches: T[][] = [];
  for (let from = 0; from < photos.length; from += size)
    batches.push(photos.slice(from, from + size));
  return batches;
}

// Spec 2026-12-31 R20: whole calendar months from the day of birth to that day,
// the number formatAgeVi writes; 0 before the birth.
export function ageMonthsOn(dob: string, day: string): number {
  const [birthYear, birthMonth] = dob.split("-").map(Number);
  const [year, month] = day.split("-").map(Number);
  const months = (year - birthYear) * 12 + (month - birthMonth);
  return Math.max(0, addMonths(dob, months) > day ? months - 1 : months);
}

// Spec 2026-12-31 R22.
export function monthLabel(months: number): string {
  return months === 0 ? "Dưới 1 tháng tuổi" : `${months} tháng tuổi`;
}

export type PhotoMonth<T> = {
  months: number;
  label: string;
  photos: T[];
  cover: T;
  rest: T[];
};

// Spec 2026-12-31 R21, R23, R24: the months that have photos, the oldest age
// first. `photos` comes in the order of the list, the newest first, and keeps
// it; `covers` comes in any order.
export function photoMonths<
  T extends { id: string; taken_on: string; title: string | null },
>(
  photos: readonly T[],
  dob: string,
  covers: readonly PhotoCover[],
): PhotoMonth<T>[] {
  const chosenAt = new Map(
    covers.map((cover) => [cover.photo_id, cover.chosen_at]),
  );
  const byMonths = new Map<number, T[]>();
  for (const photo of photos) {
    const months = ageMonthsOn(dob, photo.taken_on);
    const list = byMonths.get(months);
    if (list) list.push(photo);
    else byMonths.set(months, [photo]);
  }
  return [...byMonths]
    .sort(([a], [b]) => b - a)
    .map(([months, list]) => {
      const cover = coverOf(list, chosenAt);
      return {
        months,
        label: monthLabel(months),
        photos: list,
        cover,
        rest: list.filter((photo) => photo !== cover),
      };
    });
}

// Spec 2026-12-31 R23: the photo chosen last, else the first with a name, else
// the first. The moments are compared as the text the server sent: Date.parse
// drops the microseconds.
function coverOf<T extends { id: string; title: string | null }>(
  list: readonly T[],
  chosenAt: ReadonlyMap<string, string>,
): T {
  let chosen: T | undefined;
  let last = "";
  for (const photo of list) {
    const at = chosenAt.get(photo.id);
    if (at !== undefined && at > last) {
      chosen = photo;
      last = at;
    }
  }
  return chosen ?? list.find((photo) => photo.title) ?? list[0];
}

// Spec 2026-12-31 R58: this photo is the cover of its month because someone chose
// it, not because the app took it.
export function isChosenCover(
  photos: readonly { id: string; taken_on: string; title: string | null }[],
  dob: string,
  covers: readonly PhotoCover[],
  id: string,
): boolean {
  return (
    covers.some((cover) => cover.photo_id === id) &&
    photoMonths(photos, dob, covers).some((month) => month.cover.id === id)
  );
}

// Spec 2026-12-31 R25: the small squares of a month, two rows of four at most
// until it is opened. more > 0: the last of `shown` is dimmed and reads
// "+{more}", which counts that photo too.
const FOLDED_SQUARES = 8;

export function foldRest<T>(
  rest: readonly T[],
  open: boolean,
): { shown: T[]; more: number } {
  if (open || rest.length <= FOLDED_SQUARES)
    return { shown: [...rest], more: 0 };
  return {
    shown: rest.slice(0, FOLDED_SQUARES),
    more: rest.length - (FOLDED_SQUARES - 1),
  };
}

// Spec 2026-12-31 R52, R53: where the book stands in the list as it is now: at
// its photo, else at the one that took its place, else at the new last one.
// null: no photo is left. `last`: where it stood before.
export function bookIndex(
  ids: readonly string[],
  id: string,
  last: number,
): number | null {
  if (ids.length === 0) return null;
  const at = ids.indexOf(id);
  return at >= 0 ? at : Math.min(last, ids.length - 1);
}

// Spec 2026-12-31 R44: the page in the middle of the strip. iOS lets it scroll
// past both ends. `step`: from one page to the next, 0 before the first layout.
export function pageAt(
  scrollLeft: number,
  step: number,
  count: number,
): number {
  if (step <= 0) return 0;
  return Math.max(0, Math.min(count - 1, Math.round(scrollLeft / step)));
}

// Spec 2026-12-31 R46, R47: the words under a photo. Without a name its age
// stands large, and the line below has only the day.
export function bookText(
  dob: string,
  photo: { title: string | null; taken_on: string },
): { big: string; small: string } {
  return photo.title
    ? { big: photo.title, small: memoryLine(dob, photo.taken_on) }
    : { big: ageOn(dob, photo.taken_on), small: formatDayFull(photo.taken_on) };
}

// Default "Ngày chụp": the EXIF capture day if the photo has one, otherwise the
// file's last-modified day (VN time), kept within dob..today.
export function defaultTakenOn(
  exifDay: string | null,
  lastModified: number,
  dob: string,
  now: Date,
): string {
  const day = exifDay ?? vnDateString(new Date(lastModified));
  const today = vnDateString(now);
  if (day < dob) return dob;
  return day > today ? today : day;
}

// Spec 2026-12-24 R61, R67 (decision D24): the name and the note of a
// memory. Both are optional; blank becomes null.
export function parsePhotoText(raw: {
  title: string;
  caption: string;
}):
  | { ok: true; value: { title: string | null; caption: string | null } }
  | { ok: false; message: string } {
  const title = raw.title.trim();
  if (title.length > 60) return { ok: false, message: "Tên tối đa 60 ký tự." };
  const caption = raw.caption.trim();
  if (caption.length > 200)
    return { ok: false, message: "Ghi chú tối đa 200 ký tự." };
  return {
    ok: true,
    value: { title: title || null, caption: caption || null },
  };
}

export function parsePhotoForm(
  // `title` may be left out: a form with no name field has no name.
  raw: { takenOn: string; title?: string; caption: string },
  ctx: { dob: string; today: string },
):
  | {
      ok: true;
      value: { taken_on: string; title: string | null; caption: string | null };
    }
  | {
      ok: false;
      message: string;
    } {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(raw.takenOn) ||
    raw.takenOn < ctx.dob ||
    raw.takenOn > ctx.today
  )
    return { ok: false, message: "Ngày chụp phải từ ngày sinh đến hôm nay." };
  const text = parsePhotoText({
    title: raw.title ?? "",
    caption: raw.caption,
  });
  if (!text.ok) return text;
  return { ok: true, value: { taken_on: raw.takenOn, ...text.value } };
}
