import { describe, expect, it } from "vitest";
import {
  closeStep,
  dragOffset,
  SHEET_DRAG_CLOSE_PX,
  shouldDismissDrag,
} from "./sheet";

describe("sheet drag", () => {
  it("closes only past 80 px downwards", () => {
    expect(SHEET_DRAG_CLOSE_PX).toBe(80);
    expect(shouldDismissDrag(80)).toBe(false);
    expect(shouldDismissDrag(81)).toBe(true);
    expect(shouldDismissDrag(-200)).toBe(false);
  });

  it("follows the finger downwards only", () => {
    expect(dragOffset(40)).toBe(40);
    expect(dragOffset(-30)).toBe(0);
  });
});

describe("closeStep", () => {
  it("closes straight away when nothing was typed", () => {
    expect(closeStep(false, false)).toBe("close");
  });

  it("asks first when there is unsaved input", () => {
    expect(closeStep(true, false)).toBe("confirm");
  });

  it("a second close request while asking keeps the sheet (Esc = Tiếp tục nhập)", () => {
    expect(closeStep(true, true)).toBe("keep");
    expect(closeStep(false, true)).toBe("keep");
  });

  // Spec 2026-12-24 (lần 2) R73: Esc while "Xóa bản ghi này?" is up means
  // "Giữ lại": the question goes, the sheet stays, nothing is thrown away.
  it("a close request while the owner's question is up declines it", () => {
    expect(closeStep(false, false, true)).toBe("decline");
    expect(closeStep(true, false, true)).toBe("decline");
    expect(closeStep(true, true, true)).toBe("decline");
    expect(closeStep(false, false, false)).toBe("close");
  });
});
