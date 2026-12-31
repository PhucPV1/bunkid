import { CONNECTION_LOST } from "@/lib/data/errors";

// Spec 2026-12-31 §7.8: the photos of the "Thêm ảnh" sheet, before they are sent.

// `key` is the id of the group's first photo: it stays when the group takes
// another day, so what is open in the group stays open (R93).
export type PickGroup<T> = { key: string; day: string; photos: T[] };

// Spec 2026-12-31 R92, R93: a group for each day, the newest first; within a day
// the photos in the order they were picked.
export function pickGroups<T extends { id: string; takenOn: string }>(
  photos: readonly T[],
): PickGroup<T>[] {
  const byDay = new Map<string, T[]>();
  for (const photo of photos) {
    const list = byDay.get(photo.takenOn);
    if (list) list.push(photo);
    else byDay.set(photo.takenOn, [photo]);
  }
  return [...byDay]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([day, list]) => ({ key: list[0].id, day, photos: list }));
}

// Spec 2026-12-31 R93: while a calendar is open the groups stay in the places they
// had, `held` by key: a phone closes the calendar of a field that moves. A group
// that was not there yet comes last. null: no calendar is open.
export function holdOrder<T>(
  groups: PickGroup<T>[],
  held: readonly string[] | null,
): PickGroup<T>[] {
  if (!held) return groups;
  const place = ({ key }: PickGroup<T>) => {
    const at = held.indexOf(key);
    return at >= 0 ? at : held.length;
  };
  return [...groups].sort((a, b) => place(a) - place(b));
}

// Spec 2026-12-31 R93: a whole group takes another day.
export function moveDay<T extends { id: string; takenOn: string }>(
  photos: readonly T[],
  from: string,
  to: string,
): T[] {
  return photos.map((photo) =>
    photo.takenOn === from ? { ...photo, takenOn: to } : photo,
  );
}

// Spec 2026-12-31 R95: the photo to choose once `id` is taken out: the next one,
// or the one before when it was the last. `order`: the ids as the screen shows them.
export function nextPick(order: readonly string[], id: string): string | null {
  const at = order.indexOf(id);
  return order[at + 1] ?? order[at - 1] ?? null;
}

// Spec 2026-12-31 R97: a phone's memory sets how many photos one go can hold.
export const PICK_MAX = 30;

export function roomFor<T>(
  have: number,
  files: readonly T[],
): { taken: T[]; skipped: number } {
  const taken = files.slice(0, Math.max(0, PICK_MAX - have));
  return { taken, skipped: files.length - taken.length };
}

// Spec 2026-12-31 R101: what a save did when some photos did not go up. `reason`:
// what toVietnameseError says of the last one.
export function sentText(
  { saved, failed }: { saved: number; failed: number },
  reason: string,
): string {
  const done = saved > 0 ? `Đã lưu ${saved} ảnh. ` : "";
  const left = `${failed} ảnh chưa lưu được`;
  return reason === CONNECTION_LOST
    ? `${done}${left}, kiểm tra mạng rồi thử lại.`
    : `${done}${left}. ${reason}`;
}
