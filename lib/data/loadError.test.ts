import { describe, expect, it } from "vitest";
import { classifyLoadError, LOAD_ERROR_TEXT } from "@/lib/data/loadError";

describe("classifyLoadError", () => {
  it("reports offline first", () => {
    expect(
      classifyLoadError({ message: "TypeError: Failed to fetch" }, false),
    ).toBe("offline");
  });
  it("treats fetch failures while online as the server being down", () => {
    expect(
      classifyLoadError(
        { message: "TypeError: Failed to fetch", code: "" },
        true,
      ),
    ).toBe("server-down");
    expect(classifyLoadError(new TypeError("Load failed"), true)).toBe(
      "server-down",
    );
  });
  it("leaves other errors generic", () => {
    expect(
      classifyLoadError({ message: "permission denied", code: "42501" }, true),
    ).toBe("other");
  });
  // Spec 2026-12-24 (lần 2) R45: the sentence says "mất mạng"; the kind
  // keeps the word of the code.
  it("says the phone has lost the network", () => {
    expect(LOAD_ERROR_TEXT.offline).toBe(
      "Bạn đang mất mạng. Kết nối mạng rồi thử lại.",
    );
    expect(Object.keys(LOAD_ERROR_TEXT)).toEqual([
      "offline",
      "server-down",
      "other",
    ]);
  });
  it("explains how to wake a paused Supabase project", () => {
    expect(LOAD_ERROR_TEXT["server-down"]).toBe(
      "Máy chủ đang ngủ hoặc không truy cập được. Nếu kéo dài, vào supabase.com, mở project và bấm Restore.",
    );
  });
});
