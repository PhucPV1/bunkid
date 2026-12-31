import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LoTrinh from "@/app/an-dam/lo-trinh/page";
import { NOW } from "@/lib/rules/testMeals";
import type { RoadScreen } from "./RoadScreen";

const state = vi.hoisted(() => ({
  dob: "",
  role: "",
  // What the page handed the screen, once for each time it was drawn.
  screens: [] as ComponentProps<typeof RoadScreen>[],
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
vi.mock("./RoadScreen", () => ({
  RoadScreen: (props: ComponentProps<typeof RoadScreen>) => {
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
  const html = renderToStaticMarkup(<LoTrinh />);
  expect(html).toContain("<div data-gate");
  return {
    screens: state.screens,
    redirects: RedirectTo.mock.calls.map(([props]) => props),
  };
};
// The owner turned "Xem thử Ăn dặm trên máy này" on, on this device.
const turnTryOutOn = () =>
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => (key === "kb.weaning.tryOut" ? "1" : null),
      setItem: () => {},
      removeItem: () => {},
    },
  });

// Spec 2026-12-30 R2, R3, R5 (T2): the address /an-dam/lo-trinh.
describe("the page /an-dam/lo-trinh", () => {
  it("D/C10: before day 153 it goes to Lớn lên; from then on, and with the owner's try-out, it draws the screen", () => {
    const away = { screens: [], redirects: [{ href: "/suc-khoe" }] };
    const expectScreen = (drawn: ReturnType<typeof draw>) => {
      expect(drawn.screens).toHaveLength(1);
      expect(drawn.screens[0]).toMatchObject({ baby: { id: "b1" } });
      expect(drawn.redirects).toEqual([]);
    };
    // 152 days old, closed; 153 days old, the first day of the reading pages;
    // 212 days old, open.
    expect(draw("2026-07-31")).toEqual(away);
    expectScreen(draw("2026-07-30"));
    expectScreen(draw("2026-06-01"));
    // 132 days old: only the owner's try-out opens it.
    turnTryOutOn();
    expect(draw("2026-08-20", "member")).toEqual(away);
    expectScreen(draw("2026-08-20", "owner"));
  });

  // Spec 2026-12-30 R3, R5, R78.
  it("D/C27: the screen may suggest foods only where the phase is open, by age or by the owner's try-out", () => {
    const open = (dob: string) => draw(dob).screens.map((props) => props.open);
    // 163 days old, a preview; 212 days old, open.
    expect(open("2026-07-20")).toEqual([false]);
    expect(open("2026-06-01")).toEqual([true]);
    // 132 days old.
    turnTryOutOn();
    expect(open("2026-08-20")).toEqual([true]);
  });
});
