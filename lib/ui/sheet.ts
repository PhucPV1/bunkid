export const SHEET_DRAG_CLOSE_PX = 80;

export function dragOffset(dy: number): number {
  return Math.max(0, dy);
}

export function shouldDismissDrag(dy: number): boolean {
  return dy > SHEET_DRAG_CLOSE_PX;
}

export type CloseStep = "close" | "confirm" | "keep" | "decline";

// Spec §5.1: every way of closing a sheet asks this first.
// While the discard dialog is up, another close request (Esc) means "Tiếp tục nhập".
// Spec 2026-12-24 (lần 2) R73: while a question of the sheet's owner is up
// ("Xóa bản ghi này?"), a close request declines it and the sheet stays.
export function closeStep(
  dirty: boolean,
  confirming: boolean,
  asking = false,
): CloseStep {
  if (asking) return "decline";
  if (confirming) return "keep";
  return dirty ? "confirm" : "close";
}
