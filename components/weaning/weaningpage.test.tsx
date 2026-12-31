import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnDam from "@/app/an-dam/page";
import { NOW } from "@/lib/rules/testMeals";
import type { WeaningPreview } from "./WeaningPreview";
import type { WeaningScreen } from "./WeaningScreen";

const state = vi.hoisted(() => ({
  search: "",
  dob: "",
  role: "",
  // What the page handed the screen, and the reading page, once for each time
  // it was drawn.
  screens: [] as ComponentProps<typeof WeaningScreen>[],
  previews: [] as ComponentProps<typeof WeaningPreview>[],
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
vi.mock("./WeaningPreview", () => ({
  WeaningPreview: (props: ComponentProps<typeof WeaningPreview>) => {
    state.previews.push(props);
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
  state.previews = [];
  RedirectTo.mockClear();
  const html = renderToStaticMarkup(<AnDam />);
  expect(html).toContain("<div data-gate");
  return {
    screens: state.screens,
    previews: state.previews,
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

// Spec 2026-12-30 R2, R3, R5, R70 (T2, T21): the address /an-dam.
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

  it("C1/C5: in the closed phase it goes to Lớn lên and draws no screen; the owner's try-out opens it", () => {
    const away = {
      screens: [],
      previews: [],
      redirects: [{ href: "/suc-khoe" }],
    };
    // 132 days old.
    expect(draw("2026-08-20")).toEqual(away);
    turnTryOutOn();
    expect(draw("2026-08-20", "member")).toEqual(away);
    const owner = draw("2026-08-20", "owner");
    expect(owner.screens).toHaveLength(1);
    expect(owner.redirects).toEqual([]);
  });

  // Spec 2026-12-30 R1, R2, R3, R76 (T2).
  it("D/C33: one thing is drawn for each phase: the way to Lớn lên, the reading page from day 153, the screen from day 183", () => {
    const drew = (dob: string) => {
      const { screens, previews, redirects } = draw(dob);
      return [redirects.length, previews.length, screens.length];
    };
    // 152 days old; 153 and 182 days old; 183 days old.
    expect(drew("2026-07-31")).toEqual([1, 0, 0]);
    expect(RedirectTo.mock.calls[0][0]).toEqual({ href: "/suc-khoe" });
    expect(drew("2026-07-30")).toEqual([0, 1, 0]);
    expect(drew("2026-07-01")).toEqual([0, 1, 0]);
    expect(drew("2026-06-30")).toEqual([0, 0, 1]);
  });

  // Spec 2026-12-30 R5, R70, R76 (T2, T21).
  it("D/C34: the reading page has the back button the address asks for, and gives way to the screen only for the owner's try-out", () => {
    // 163 days old.
    const back = () => draw("2026-07-20").previews.map((props) => props.back);
    expect(back()).toEqual([{ href: "/suc-khoe", label: "Lớn lên" }]);
    state.search = "tu=hom-nay";
    expect(back()).toEqual([{ href: "/", label: "Hôm nay" }]);
    turnTryOutOn();
    const member = draw("2026-07-20", "member");
    expect(member.previews).toHaveLength(1);
    expect(member.previews[0]).toMatchObject({ baby: { id: "b1" } });
    expect(member.screens).toEqual([]);
    const owner = draw("2026-07-20", "owner");
    expect(owner.screens).toHaveLength(1);
    expect(owner.previews).toEqual([]);
  });
});
