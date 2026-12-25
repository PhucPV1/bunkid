"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import {
  INITIAL_TOAST,
  replacedToast,
  toastDelay,
  toastReducer,
  type ToastAction,
  type ToastItem,
  type ToastOptions,
} from "@/lib/ui/toast";

export type ShowToast = (
  message: string,
  action?: ToastAction,
  options?: ToastOptions,
) => void;

const ToastContext = createContext<ShowToast | null>(null);

export function ToastView({
  item,
  onDismiss,
}: {
  item: ToastItem | null;
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-[calc(max(env(safe-area-inset-bottom)+10px,26px)+74px)] z-40 flex justify-center print:hidden"
    >
      {item && (
        <div className="glass-strong pointer-events-auto flex max-w-md items-center gap-3 rounded-full py-1.5 pr-1.5 pl-5 shadow-[0_10px_30px_rgb(0_0_0/0.15)]">
          <span className="text-[15px] font-medium text-ink">
            {item.message}
          </span>
          {item.action && (
            <button
              type="button"
              onClick={() => {
                item.action?.onAction();
                onDismiss(item.id);
              }}
              className="min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold text-accent-text"
            >
              {item.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(toastReducer, INITIAL_TOAST);
  const show = useCallback<ShowToast>(
    (message, action, options) =>
      dispatch({ type: "show", message, action, ...options }),
    [],
  );
  const current = state.current;
  // Spec 2026-12-24 (lần 2) R75: tells a toast that another took its place.
  const last = useRef<ToastItem | null>(null);
  useEffect(() => {
    const before = last.current;
    last.current = current;
    replacedToast(before, current)?.onReplaced?.();
  }, [current]);
  useEffect(() => {
    if (!current) return;
    const close = () => dispatch({ type: "dismiss", id: current.id });
    let timer = window.setTimeout(close, toastDelay(current, Date.now()));
    // R75: a page that was hidden may not have counted its timers down. Back
    // in front, a toast with a closing time is timed anew, and one whose
    // time has passed closes at once.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (current.until === undefined) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(close, toastDelay(current, Date.now()));
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [current]);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <ToastView
        item={current}
        onDismiss={(id) => dispatch({ type: "dismiss", id })}
      />
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside ToastProvider");
  return show;
}
