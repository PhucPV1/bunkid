import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Switch } from "@/components/ui/Switch";
import { findElements } from "@/components/ui/testTree";
import { ICON_PATHS } from "@/lib/ui/icons";
import { WeaningTryOutRow, WeaningTryOutRowView } from "./WeaningTryOutRow";

// What the row would write to this device.
const writes = vi.hoisted(() => ({ setTryOut: vi.fn() }));
// What the row hands its switch; the switch is still drawn.
const seen = vi.hoisted(() => ({
  toggle: null as ComponentProps<typeof Switch> | null,
}));
// Under renderToStaticMarkup React always reads the server's snapshot, which
// is "off". The tests need what this device holds, so the row reads it.
vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  const useSyncExternalStore: typeof actual.useSyncExternalStore = (
    _subscribe,
    getSnapshot,
  ) => getSnapshot();
  return { ...actual, useSyncExternalStore };
});
vi.mock("@/lib/data/weaningTryOut", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data/weaningTryOut")>()),
  setTryOut: writes.setTryOut,
}));
vi.mock("@/components/ui/Switch", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/Switch")>();
  return {
    Switch: (props: ComponentProps<typeof Switch>) => {
      seen.toggle = props;
      return actual.Switch(props);
    },
  };
});

// 10:00 in Vietnam on 30/12/2026.
const NOW = new Date("2026-12-30T03:00:00.000Z");
const LABEL = "Xem thử Ăn dặm trên máy này";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  writes.setTryOut.mockReset();
  seen.toggle = null;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const row = (dob: string, role: string) =>
  renderToStaticMarkup(<WeaningTryOutRow dob={dob} role={role} />);

// Spec 2026-12-30 R5 (T2): the row of Cài đặt that opens Ăn dặm early on this device.
describe("WeaningTryOutRowView", () => {
  it("B1 C14: a row with its label, its line, the orange bowl and a switch that is off", () => {
    const html = renderToStaticMarkup(
      <WeaningTryOutRowView on={false} onChange={() => {}} />,
    );
    expect(html.startsWith("<li")).toBe(true);
    expect(html).toContain(`>${LABEL}</span>`);
    expect(html).toContain(">Tự hiện cho cả nhà khi bé đủ 6 tháng</span>");
    // The icon chip is orange and holds the bowl.
    expect(html).toMatch(
      new RegExp(
        `<span class="[^"]*bg-cat-solids[^"]*"><svg[^>]*><path d="${ICON_PATHS.bowl}"`,
      ),
    );
    expect(html).toContain(
      `role="switch" aria-checked="false" aria-label="${LABEL}"`,
    );
    expect(html).not.toContain("<a ");
  });

  it("B1 C15: a switch that is on, and that hands its change to the row", () => {
    const onChange = vi.fn();
    expect(
      renderToStaticMarkup(<WeaningTryOutRowView on onChange={onChange} />),
    ).toContain('aria-checked="true"');
    const [toggle] = findElements(
      WeaningTryOutRowView({ on: true, onChange }),
      (el) => el.props.checked !== undefined,
    );
    (toggle.props.onChange as (next: boolean) => void)(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe("WeaningTryOutRow", () => {
  it("B1 C16: the owner has the row while the phase is closed or a preview; nobody has it once it is open", () => {
    // 111 and 163 days old: closed, then a preview.
    for (const dob of ["2026-09-10", "2026-07-20"]) {
      const html = row(dob, "owner");
      expect(html).toContain(`>${LABEL}</span>`);
      expect(html).toContain('aria-checked="false"');
    }
    // 212 days old: open by age.
    expect(row("2026-06-01", "owner")).toBe("");
    expect(row("2026-09-10", "member")).toBe("");
  });

  it("B1 C17: the switch writes the try-out to this device", () => {
    row("2026-09-10", "owner");
    expect(seen.toggle).not.toBeNull();
    seen.toggle?.onChange(true);
    expect(writes.setTryOut).toHaveBeenCalledTimes(1);
    expect(writes.setTryOut).toHaveBeenCalledWith(true);
  });

  it("B1 C20: the switch is on when this device keeps the try-out", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => (key === "kb.weaning.tryOut" ? "1" : null),
        setItem: () => {},
        removeItem: () => {},
      },
    });
    expect(row("2026-09-10", "owner")).toContain(
      `role="switch" aria-checked="true" aria-label="${LABEL}"`,
    );
  });
});
