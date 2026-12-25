import { describe, expect, it, vi } from "vitest";
import {
  INITIAL_TOAST,
  replacedToast,
  TOAST_MS,
  toastDelay,
  toastReducer,
  type ToastItem,
} from "./toast";

describe("toastReducer", () => {
  it("shows one toast at a time with increasing ids", () => {
    const action = { label: "Hoàn tác", onAction: vi.fn() };
    const first = toastReducer(INITIAL_TOAST, {
      type: "show",
      message: "Đã ghi Tã ướt lúc 17:16",
      action,
    });
    expect(first.current).toEqual({
      id: 1,
      message: "Đã ghi Tã ướt lúc 17:16",
      action,
    });
    const second = toastReducer(first, {
      type: "show",
      message: "Đã ghi Bú bình lúc 17:20",
    });
    expect(second.current).toEqual({
      id: 2,
      message: "Đã ghi Bú bình lúc 17:20",
      action: undefined,
    });
  });

  it("an old timer does not dismiss a newer toast", () => {
    const first = toastReducer(INITIAL_TOAST, { type: "show", message: "a" });
    const second = toastReducer(first, { type: "show", message: "b" });
    expect(toastReducer(second, { type: "dismiss", id: 1 })).toBe(second);
    expect(toastReducer(second, { type: "dismiss", id: 2 }).current).toBeNull();
  });

  it("lasts five seconds", () => {
    expect(TOAST_MS).toBe(5000);
  });
});

// Spec 2026-12-24 (lần 2) R75 (T19): the toast of a held delete closes when
// the hold ends, and says so when another toast takes its place before that.
describe("a toast with a closing time", () => {
  const NOW = 1_000_000;
  const item = (id: number, until?: number): ToastItem => ({
    id,
    message: "Đã xóa Tã ướt",
    until,
  });

  it("keeps its closing time and what to do when it is replaced; a plain toast has neither", () => {
    const onReplaced = vi.fn();
    const held = toastReducer(INITIAL_TOAST, {
      type: "show",
      message: "Đã xóa Tã ướt",
      until: NOW + 5000,
      onReplaced,
    });
    expect(held.current).toEqual({
      id: 1,
      message: "Đã xóa Tã ướt",
      action: undefined,
      until: NOW + 5000,
      onReplaced,
    });
    const plain = toastReducer(held, { type: "show", message: "b" });
    expect(plain.current?.until).toBeUndefined();
    expect(plain.current?.onReplaced).toBeUndefined();
    // The reducer calls nothing: it may run twice for one event.
    expect(onReplaced).not.toHaveBeenCalled();
  });

  it("closes at that time, however late it appeared", () => {
    expect(toastDelay(item(1, NOW + 5000), NOW)).toBe(5000);
    expect(toastDelay(item(1, NOW + 5000), NOW + 1800)).toBe(3200);
    expect(toastDelay(item(1, NOW + 5000), NOW + 4999)).toBe(1);
  });

  it("closes at once when its time has passed, as when the app comes back to the front", () => {
    expect(toastDelay(item(1, NOW + 5000), NOW + 5000)).toBe(0);
    expect(toastDelay(item(1, NOW + 5000), NOW + 90_000)).toBe(0);
  });

  it("a plain toast lasts five seconds from when it appeared", () => {
    expect(toastDelay(item(1), NOW)).toBe(5000);
    expect(toastDelay(item(1), NOW + 90_000)).toBe(5000);
  });

  it("is replaced only when another toast took its place", () => {
    const first = item(1, NOW + 5000);
    const second = item(2);
    expect(replacedToast(first, second)).toBe(first);
    // Closed by its timer or by its own button.
    expect(replacedToast(first, null)).toBeNull();
    // The first toast, and a render that changed nothing.
    expect(replacedToast(null, first)).toBeNull();
    expect(replacedToast(first, first)).toBeNull();
    expect(replacedToast(first, { ...first })).toBeNull();
    expect(replacedToast(null, null)).toBeNull();
  });
});
