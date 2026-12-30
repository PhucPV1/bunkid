// Spec 2026-12-30 R5: "Xem thử Ăn dặm trên máy này". The owner's choice is
// kept on this device only, so no other phone of the family changes.
export const TRY_OUT_KEY = "kb.weaning.tryOut";

export type FlagStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// The browser's storage; null where there is none or it may not be used
// (private mode, blocked storage, a render outside the browser).
function deviceStore(): FlagStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Only the value "1" is on. A storage that cannot be read is off (R122).
export function readTryOut(store: FlagStore | null): boolean {
  try {
    return store?.getItem(TRY_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

// On keeps "1" under the key, off removes the key. true when the change was kept.
export function writeTryOut(store: FlagStore | null, on: boolean): boolean {
  if (store === null) return false;
  try {
    if (on) store.setItem(TRY_OUT_KEY, "1");
    else store.removeItem(TRY_OUT_KEY);
    return true;
  } catch {
    return false;
  }
}

const listeners = new Set<() => void>();

// useSyncExternalStore source. The storage is read again at every call: the
// answer is a boolean, so it is stable between two changes. Prerender counts
// as off.
export const tryOutStore = {
  subscribe(onChange: () => void): () => void {
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  },
  getSnapshot: (): boolean => readTryOut(deviceStore()),
  getServerSnapshot: (): boolean => false,
};

// Writes to this device and tells the subscribers; false, and nobody is told,
// when it was not kept.
export function setTryOut(on: boolean): boolean {
  if (!writeTryOut(deviceStore(), on)) return false;
  for (const listener of [...listeners]) listener();
  return true;
}
