import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DaThu from "@/app/an-dam/da-thu/page";
import { NOW } from "@/lib/rules/testMeals";
import type { TriedScreen } from "./TriedScreen";

const state = vi.hoisted(() => ({
  dob: "",
  role: "",
  // What the page handed the screen, once for each time it was drawn.
  screens: [] as ComponentProps<typeof TriedScreen>[],
}));
const RedirectTo = vi.hoisted(() => vi.fn((_props: { href: string }) => null));

// The gate is stood in for: it hands the page a signed-in member with a baby.
vi.mock("@/components/AuthGate", () => ({
  AuthGate: ({ children }: { children: (gate: unknown) => unknown }) => (
    <div data-gate>
      {
        children({
          session: { user: { id: "u1" } },
          ctx: {
            baby: { id: "b1", dob: state.dob },
            member: { role: state.role },
          },
        }) as never
      }
    </div>
  ),
}));
vi.mock("@/components/nav/RedirectTo", () => ({ RedirectTo }));
vi.mock("./TriedScreen", () => ({
  TriedScreen: (props: ComponentProps<typeof TriedScreen>) => {
    state.screens.push(props);
    return null;
  },
}));
// Under renderToStaticMarkup React always reads the server's snapshot, which
// is "off". The tests need what this device holds, so the hook reads it.
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  const useSyncExternalStore: typeof actual.useSyncExternalStore = (
    _subscribe,
    getSnapshot,
  ) => getSnapshot();
  return { ...actual, useSyncExternalStore };
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// Draws the page for a baby born that day, and says what it drew.
const draw = (dob: string, role = "owner") => {
  state.dob = dob;
  state.role = role;
  state.screens = [];
  RedirectTo.mockClear();
  const html = renderToStaticMarkup(<DaThu />);
  expect(html).toContain("<div data-gate");
  return {
    screens: state.screens,
    redirects: RedirectTo.mock.calls.map(([props]) => props),
  };
};

// Spec 2026-12-30 R2, R3, R5 (T2): the address /an-dam/da-thu.
describe("the page /an-dam/da-thu", () => {
  it("E2/C12: before day 153 it goes to Lớn lên, in the reading days to Ăn dặm; the screen is there where the phase is open", () => {
    const away = (href: string) => ({ screens: [], redirects: [{ href }] });
    const expectScreen = (drawn: ReturnType<typeof draw>) => {
      expect(drawn.screens).toHaveLength(1);
      expect(drawn.screens[0]).toMatchObject({ baby: { id: "b1" } });
      expect(drawn.redirects).toEqual([]);
    };
    // 152, 153, 182 and 183 days old.
    expect(draw("2026-07-31")).toEqual(away("/suc-khoe"));
    expect(draw("2026-07-30")).toEqual(away("/an-dam"));
    expect(draw("2026-07-01")).toEqual(away("/an-dam"));
    expectScreen(draw("2026-06-30"));
    // 132 days old, with "Xem thử Ăn dặm trên máy này" turned on on this
    // device: it is the owner's alone.
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === "kb.weaning.tryOut" ? "1" : null),
        setItem: () => {},
        removeItem: () => {},
      },
    });
    expect(draw("2026-08-20", "member")).toEqual(away("/suc-khoe"));
    expectScreen(draw("2026-08-20", "owner"));
  });
});
