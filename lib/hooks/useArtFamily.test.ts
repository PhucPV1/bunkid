import { afterEach, describe, expect, it, vi } from "vitest";
import { artFamilyStore } from "./useArtFamily";

afterEach(() => vi.unstubAllGlobals());

// Spec 2026-12-24 R4. No DOM here: <html> and MutationObserver are stand-ins.
describe("artFamilyStore", () => {
  it("is light where there is no document", () => {
    expect(artFamilyStore.getServerSnapshot()).toBe("light");
  });

  it("reads the family from <html data-theme>", () => {
    const html = { dataset: { theme: "night" } as { theme?: string } };
    vi.stubGlobal("document", { documentElement: html });
    expect(artFamilyStore.getSnapshot()).toBe("night");
    html.dataset.theme = "lavender";
    expect(artFamilyStore.getSnapshot()).toBe("light");
    html.dataset.theme = "dark";
    expect(artFamilyStore.getSnapshot()).toBe("dark");
    delete html.dataset.theme;
    expect(artFamilyStore.getSnapshot()).toBe("light");
  });

  it("follows data-theme and stops when unsubscribed", () => {
    const html = { dataset: {} };
    const observe = vi.fn();
    const disconnect = vi.fn();
    let changed: (() => void) | undefined;
    vi.stubGlobal("document", { documentElement: html });
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(callback: () => void) {
          changed = callback;
        }
        observe = observe;
        disconnect = disconnect;
      },
    );
    const onChange = vi.fn();
    const stop = artFamilyStore.subscribe(onChange);
    expect(observe).toHaveBeenCalledWith(html, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    changed!();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(disconnect).not.toHaveBeenCalled();
    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
