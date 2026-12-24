import { afterEach, describe, expect, it, vi } from "vitest";
import { THEMES } from "@/lib/ui/tokens";
import { applyTheme, setStatusBarOverride } from "./useTheme";

// No DOM here: <html>, the two theme-color metas, the device setting and the
// storage are stand-ins.
function page(theme: string) {
  const metas = [0, 1].map(() => {
    const meta = { content: "" };
    return {
      meta,
      setAttribute: (name: string, value: string) => {
        if (name === "content") meta.content = value;
      },
    };
  });
  const html = { dataset: { theme } as { theme?: string } };
  vi.stubGlobal("document", {
    documentElement: html,
    querySelectorAll: (selector: string) =>
      selector === 'meta[name="theme-color"]' ? metas : [],
  });
  vi.stubGlobal("window", {
    matchMedia: () => ({ matches: false }),
    // Hồng dịu by day, and no night schedule: the theme is "rose" at any hour.
    localStorage: {
      getItem: (key: string) =>
        key === "be-yeu-night-schedule"
          ? JSON.stringify({ enabled: false, start: "21:00", end: "06:00" })
          : null,
      setItem: () => {},
      removeItem: () => {},
    },
  });
  return { html, colors: () => metas.map(({ meta }) => meta.content) };
}

afterEach(() => {
  setStatusBarOverride(null);
  vi.unstubAllGlobals();
});

// Spec 2026-12-24 R17, as decided on 2026-12-24.
describe("the status bar colour", () => {
  it("is the theme's page colour until a page asks for another", () => {
    const { html, colors } = page("lavender");
    expect(applyTheme()).toBe("rose");
    expect(html.dataset.theme).toBe("rose");
    expect(colors()).toEqual([THEMES.rose.bg, THEMES.rose.bg]);
  });

  it("takes the colour a page asks for, on both metas, at once", () => {
    const { colors } = page("rose");
    setStatusBarOverride("#A9D6F8");
    expect(colors()).toEqual(["#A9D6F8", "#A9D6F8"]);
  });

  it("keeps that colour when the theme is applied again, as it is every minute", () => {
    const { colors } = page("rose");
    setStatusBarOverride("#A9D6F8");
    applyTheme();
    expect(colors()).toEqual(["#A9D6F8", "#A9D6F8"]);
  });

  it("goes back to the page colour of the theme in force when the page lets go", () => {
    const { colors } = page("night");
    setStatusBarOverride("#A9D6F8");
    expect(colors()).toEqual(["#A9D6F8", "#A9D6F8"]);
    setStatusBarOverride(null);
    expect(colors()).toEqual([THEMES.night.bg, THEMES.night.bg]);
  });
});
