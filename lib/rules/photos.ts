import { formatDayFull } from "./days";
import { formatAgeVi, vnDateString } from "./time";

// Spec §6.14: longest side at most 1600 px, JPEG quality 0.8.
export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.8;
export const QUOTA_BYTES = 1024 ** 3;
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

export type Usage = {
  level: "ok" | "warn" | "full";
  text: string;
  percent: number;
};

const mb = (bytes: number) =>
  new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(
    bytes / 1024 ** 2,
  );

export function usage(totalBytes: number): Usage {
  const percent = Math.min(100, (totalBytes / QUOTA_BYTES) * 100);
  const text = `Đã dùng ${mb(totalBytes)} MB / 1 GB`;
  if (totalBytes >= BLOCK_BYTES)
    return {
      level: "full",
      percent,
      text: `${text}. Đã đầy, không tải thêm ảnh được; xóa bớt ảnh cũ.`,
    };
  if (totalBytes >= WARN_BYTES)
    return { level: "warn", percent, text: `${text}. Sắp đầy dung lượng.` };
  return { level: "ok", percent, text };
}

// Whole months of age on a given day (VN dates), never below 0.
export function ageMonthsOn(dob: string, day: string): number {
  const [y1, m1, d1] = dob.split("-").map(Number);
  const [y2, m2, d2] = day.split("-").map(Number);
  let months = (y2 - y1) * 12 + (m2 - m1);
  if (d2 < d1) months -= 1;
  return Math.max(0, months);
}

export function monthLabel(months: number): string {
  if (months === 0) return "Dưới 1 tháng tuổi";
  return `${months} tháng tuổi`;
}

// Spec §6.14: grid grouped by month of age, newest first.
export function groupByAgeMonth<
  T extends { taken_on: string; created_at: string },
>(photos: T[], dob: string): { months: number; label: string; photos: T[] }[] {
  const groups = new Map<number, T[]>();
  for (const photo of photos) {
    const months = ageMonthsOn(dob, photo.taken_on);
    groups.set(months, [...(groups.get(months) ?? []), photo]);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([months, list]) => ({
      months,
      label: monthLabel(months),
      photos: list.sort(
        (a, b) =>
          b.taken_on.localeCompare(a.taken_on) ||
          b.created_at.localeCompare(a.created_at),
      ),
    }));
}

// Spec 2026-12-24 R65: the line under a memory's name, its day and the baby's
// age on that day. The day becomes a moment the way GrowthScreen does it.
export function memoryLine(dob: string, takenOn: string): string {
  return `${formatDayFull(takenOn)} · ${formatAgeVi(dob, new Date(`${takenOn}T05:00:00Z`))}`;
}

// Spec 2026-12-24 R65: what a screen reader calls a memory.
export function memoryLabel(photo: {
  title: string | null;
  caption: string | null;
  taken_on: string;
}): string {
  return photo.title ?? photo.caption ?? `Ảnh ngày ${photo.taken_on}`;
}

// Spec 2026-12-24 R65: the photos are signed in runs of 24, in list order,
// so adding one does not blank every card.
export const PHOTO_BATCH = 24;

export function photoBatches<T>(photos: T[], size = PHOTO_BATCH): T[][] {
  const batches: T[][] = [];
  for (let from = 0; from < photos.length; from += size)
    batches.push(photos.slice(from, from + size));
  return batches;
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
