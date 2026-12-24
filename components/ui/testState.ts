import type * as React from "react";

// Lets a node test (no DOM) see what a component draws after its state changed.
// renderToStaticMarkup forgets every setState made after the render; with this
// `useState` the value a handler sets is kept, and the next render starts from it.
//
//   vi.mock("react", async (importOriginal) =>
//     withKeptState(await importOriginal<typeof import("react")>()),
//   );
//   keptState.reset();           // in beforeEach: forget everything
//   keptState.rewind();          // before every render of the same component
//
// States are told apart by the order of the useState calls, so only the
// component under test, rendered first, may have its state set.
//
// Traps: (1) a render without `rewind()` shows the first state again, so a
// "stays off" assertion would pass for the wrong reason: always render through
// one helper that rewinds. (2) A state that was never set is initialised anew
// on every render (`new Date()`, "what the form held when it opened"), so
// those cannot be tested this way. (3) Every render is a fresh mount: bugs of
// a stale useCallback or useMemo are invisible.
const kept = new Map<number, unknown>();
let call = 0;

export const keptState = {
  reset() {
    kept.clear();
    call = 0;
  },
  rewind() {
    call = 0;
  },
};

export function withKeptState(actual: typeof React): typeof React {
  function useState(initial?: unknown) {
    const [first] = actual.useState(initial);
    const index = call++;
    const read = () => (kept.has(index) ? kept.get(index) : first);
    const set = (next: unknown) => {
      kept.set(index, typeof next === "function" ? next(read()) : next);
    };
    return [read(), set];
  }
  return { ...actual, useState: useState as typeof actual.useState };
}
