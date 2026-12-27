// Spec §8.3: W(ageDays), how long a baby of that age is usually awake, in
// minutes. The push reminder and the home page read the same table; it stands
// alone so that the home page does not load the push rules (spec 2026-12-27 R6).
export function wakeWindowMin(days: number): number {
  if (days <= 27) return 60;
  if (days <= 90) return 90;
  if (days <= 150) return 120;
  if (days <= 240) return 180;
  if (days <= 365) return 210;
  return 240;
}
