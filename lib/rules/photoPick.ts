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
