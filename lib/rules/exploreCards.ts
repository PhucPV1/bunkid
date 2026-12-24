import { formatDayShort } from "./days";
import { doseProgress, nextDose, type ScheduleItem } from "./vaccines";

// Spec 2026-11-19 §9: the line on the Tiêm chủng card of Lớn lên, for the dose nextDose
// returned. The day comes first so a long dose name cannot cut it off.
export function vaccineCardText(next: ScheduleItem | null): string | null {
  if (next === null) return null;
  return next.state === "overdue"
    ? `Quá hạn: ${next.dose.name}`
    : `${formatDayShort(next.due)} · ${next.dose.name}`;
}

// Spec 2026-12-24 R44: what a tile of the Lớn lên page says. `warn` draws the
// note as a warning.
export type TileContent = {
  value: string;
  unit?: string;
  note: string;
  warn?: boolean;
};

const VACCINE_NOTE = "Mũi tiếp theo và lịch đã tiêm";

// Spec 2026-12-24 R44. `items` null: the doses are not known yet (loading,
// offline, error).
export function vaccineTile(items: ScheduleItem[] | null): TileContent {
  if (items === null) return { value: "—", note: VACCINE_NOTE };
  const next = nextDose(items);
  const { done, total } = doseProgress(items);
  return {
    value: `${done}/${total}`,
    unit: "mũi",
    note: vaccineCardText(next) ?? VACCINE_NOTE,
    warn: next?.state === "overdue",
  };
}

// Spec 2026-12-24 R46. `photos` undefined: not known yet.
export function memoryTile(
  photos: readonly { taken_on: string }[] | undefined,
): TileContent {
  if (photos === undefined)
    return { value: "—", note: "Ảnh và kỷ niệm của bé" };
  if (photos.length === 0) return { value: "0", note: "Chạm để thêm" };
  const newest = photos.reduce(
    (latest, photo) => (photo.taken_on > latest ? photo.taken_on : latest),
    photos[0].taken_on,
  );
  return {
    value: String(photos.length),
    note: `Mới nhất ${formatDayShort(newest)}`,
  };
}

// Spec 2026-12-24 R47 (decision D18): fixed words, the Thống kê page has the
// numbers.
export const STATS_TILE: TileContent = {
  value: "14",
  unit: "ngày",
  note: "Ngủ, bú, tã",
};
