import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readTryOut,
  setTryOut,
  TRY_OUT_KEY,
  tryOutStore,
  writeTryOut,
  type FlagStore,
} from "./weaningTryOut";

// A storage held in a Map, as the browser's would hold it.
function mapStore(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  const store: FlagStore = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
  return { map, store };
}

// A storage the browser has blocked: every call throws.
const blocked: FlagStore = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

// Spec 2026-12-30 R5, R122: the try-out of Ăn dặm, kept on this device only.
describe("readTryOut and writeTryOut", () => {
  it("B1 C5: turning it on keeps 1 under the key", () => {
    const { map, store } = mapStore();
    expect(writeTryOut(store, true)).toBe(true);
    expect(TRY_OUT_KEY).toBe("kb.weaning.tryOut");
    expect(map.get("kb.weaning.tryOut")).toBe("1");
    expect(readTryOut(store)).toBe(true);
  });

  it("B1 C6: turning it off removes the key", () => {
    const { map, store } = mapStore({ "kb.weaning.tryOut": "1" });
    expect(writeTryOut(store, false)).toBe(true);
    expect(map.has("kb.weaning.tryOut")).toBe(false);
    expect(readTryOut(store)).toBe(false);
  });

  it("B1 C7: only the value 1 reads as on", () => {
    for (const value of ["0", "true", ""])
      expect(readTryOut(mapStore({ "kb.weaning.tryOut": value }).store)).toBe(
        false,
      );
    expect(readTryOut(mapStore().store)).toBe(false);
    expect(readTryOut(null)).toBe(false);
  });

  it("B1 C8: a storage that throws, or none, reads as off and keeps nothing, without an error", () => {
    expect(readTryOut(blocked)).toBe(false);
    expect(writeTryOut(blocked, true)).toBe(false);
    expect(writeTryOut(blocked, false)).toBe(false);
    expect(writeTryOut(null, true)).toBe(false);
  });
});

describe("tryOutStore and setTryOut", () => {
  it("B1 C9: setTryOut writes to this device and tells who listens", () => {
    const { map, store } = mapStore();
    vi.stubGlobal("window", { localStorage: store });
    const listener = vi.fn();
    const stop = tryOutStore.subscribe(listener);
    expect(setTryOut(true)).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(tryOutStore.getSnapshot()).toBe(true);
    expect(map.get("kb.weaning.tryOut")).toBe("1");
    stop();
  });

  it("B1 C10: turning it off tells them again, and one who stopped listening is told no more", () => {
    const { store } = mapStore();
    vi.stubGlobal("window", { localStorage: store });
    const listener = vi.fn();
    const stop = tryOutStore.subscribe(listener);
    setTryOut(true);
    expect(setTryOut(false)).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(tryOutStore.getSnapshot()).toBe(false);
    stop();
    expect(setTryOut(true)).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("B1 C11: when the storage throws, nothing is kept and nobody is told", () => {
    vi.stubGlobal("window", { localStorage: blocked });
    const listener = vi.fn();
    const stop = tryOutStore.subscribe(listener);
    expect(setTryOut(true)).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    expect(tryOutStore.getSnapshot()).toBe(false);
    stop();
  });

  it("B1 C12: outside a browser the try-out is off and cannot be turned on", () => {
    expect(typeof window).toBe("undefined");
    expect(tryOutStore.getSnapshot()).toBe(false);
    expect(tryOutStore.getServerSnapshot()).toBe(false);
    expect(setTryOut(true)).toBe(false);
  });
});
