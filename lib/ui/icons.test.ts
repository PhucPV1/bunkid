import { describe, expect, it } from "vitest";
import { ICON_PATHS } from "./icons";

// Spec 2026-11-25 §3.6.
describe("icons of the Sức khỏe and Tiện ích work", () => {
  it.each(["pulse", "grid", "flag", "alert", "pencil"] as const)(
    "%s is a stroke path that starts with a move",
    (name) => {
      expect(ICON_PATHS[name]).toMatch(/^[Mm]/);
      expect(ICON_PATHS[name].length).toBeGreaterThan(10);
    },
  );

  // Spec 2026-12-24 R30: the icon of the Lớn lên tab.
  it("sprout is a stem with two leaves", () => {
    expect(ICON_PATHS.sprout).toBe(
      "M12 21v-9M12 12c0-4 2.5-7 8-7c0 5-3 8-8 7zM12 15c0-3-2-5.5-7-5.5c0 4 2.5 6.5 7 5.5z",
    );
  });

  it("keeps every path unique", () => {
    const paths = Object.values(ICON_PATHS);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
