export const TOAST_MS = 5000;

export type ToastAction = { label: string; onAction: () => void };
// Spec 2026-12-24 (lần 2) R75. `until` (epoch ms): the toast closes then, in
// place of TOAST_MS after it appeared. `onReplaced`: called when another toast
// is drawn while this one is still up; a toast that closed by its timer, or by
// its own button, was not replaced. At the edges: a button whose handler shows
// another toast at once does count as replaced, and a toast that was never
// drawn, because another came in the same render, is not told.
export type ToastOptions = { until?: number; onReplaced?: () => void };
export type ToastItem = {
  id: number;
  message: string;
  action?: ToastAction;
} & ToastOptions;
export type ToastState = { nextId: number; current: ToastItem | null };
export type ToastEvent =
  | ({ type: "show"; message: string; action?: ToastAction } & ToastOptions)
  | { type: "dismiss"; id: number };

export const INITIAL_TOAST: ToastState = { nextId: 1, current: null };

export function toastReducer(state: ToastState, event: ToastEvent): ToastState {
  if (event.type === "show")
    return {
      nextId: state.nextId + 1,
      current: {
        id: state.nextId,
        message: event.message,
        action: event.action,
        until: event.until,
        onReplaced: event.onReplaced,
      },
    };
  return state.current?.id === event.id ? { ...state, current: null } : state;
}

// How long from `now` (epoch ms) until the toast closes. Asked when it
// appears, and again when the app comes back to the front: a toast whose
// time passed meanwhile closes at once.
export function toastDelay(item: ToastItem, now: number): number {
  return item.until === undefined ? TOAST_MS : Math.max(0, item.until - now);
}

// The toast that `current` just took the place of, or null.
export function replacedToast(
  before: ToastItem | null,
  current: ToastItem | null,
): ToastItem | null {
  return before && current && before.id !== current.id ? before : null;
}
