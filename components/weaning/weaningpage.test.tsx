import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnDam from "@/app/an-dam/page";
import { NOW } from "@/lib/rules/testMeals";
import type { WeaningScreen } from "./WeaningScreen";

const state = vi.hoisted(() => ({
  search: "",
  dob: "",
  role: "",
  // What the page handed the screen, once for each time it was drawn.
  screens: [] as ComponentProps<typeof WeaningScreen>[],
}));
const RedirectTo = vi.hoisted(() => vi.fn((_props: { href: string }) => null));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(state.search),
}));
// The gate is stood in for: it hands the page a signed-in member with a baby.
vi.mock("@/components/AuthGate", () => ({
  GateLoading: () => <div data-gate-loading />,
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
vi.mock("./WeaningScreen", () => ({
  WeaningScreen: (props: ComponentProps<typeof WeaningScreen>) => {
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
  state.search = "";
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
  const html = renderToStaticMarkup(<AnDam />);
  expect(html).toContain("<div data-gate");
  return {
    screens: state.screens,
    redirects: RedirectTo.mock.calls.map(([props]) => props),
  };
};

// Spec 2026-12-30 R2, R5, R8, R70 (T2, T21): the address /an-dam.
describe("the page /an-dam", () => {
  it("C1/C4: where the phase is open it draws the screen, with the back button the address asks for", () => {
    // 212 days old.
    const direct = draw("2026-06-01");
    expect(direct.screens).toHaveLength(1);
    expect(direct.screens[0].back).toEqual({
      href: "/suc-khoe",
      label: "Lớn lên",
    });
    expect(direct.screens[0]).toMatchObject({
      baby: { id: "b1" },
      member: { role: "owner" },
      userId: "u1",
    });
    expect(direct.redirects).toEqual([]);
    state.search = "tu=hom-nay";
    const fromHome = draw("2026-06-01");
    expect(fromHome.screens).toHaveLength(1);
    expect(fromHome.screens[0].back).toEqual({ href: "/", label: "Hôm nay" });
    expect(fromHome.redirects).toEqual([]);
  });

  it("C1/C5: in any other phase it goes to Lớn lên and draws no screen; the owner's try-out opens it", () => {
    const away = { screens: [], redirects: [{ href: "/suc-khoe" }] };
    // 163 days old, the phase of the reading pages; 132 days old, closed.
    expect(draw("2026-07-20")).toEqual(away);
    expect(draw("2026-08-20")).toEqual(away);
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === "kb.weaning.tryOut" ? "1" : null),
        setItem: () => {},
        removeItem: () => {},
      },
    });
    expect(draw("2026-08-20", "member")).toEqual(away);
    const owner = draw("2026-08-20", "owner");
    expect(owner.screens).toHaveLength(1);
    expect(owner.redirects).toEqual([]);
  });
});
