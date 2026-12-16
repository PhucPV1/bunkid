import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  QuickActionsProvider,
  useQuickActions,
} from "@/components/actions/QuickActions";
import type { StepSide } from "@/components/quick/StepRow";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { findElements } from "@/components/ui/testTree";
import { ToastProvider } from "@/components/ui/Toast";
import type { StopAnswer } from "@/lib/rules/stopTime";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { ICON_PATHS } from "@/lib/ui/icons";
import { STOPPED_ELSEWHERE, StopAtSheet, StopAtSheetView } from "./StopAtSheet";

const data = vi.hoisted(() => ({
  stop: { isPending: false, isSuccess: false, error: null as Error | null },
  mutate: vi.fn(),
  useStopTimer: vi.fn(),
  useStatsLogs: vi.fn(),
  // The handler of the sheet's main button.
  save: null as (() => void) | null,
}));
vi.mock("@/lib/data/logs", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/data/logs")>()),
  useStopTimer: (...args: unknown[]) => {
    data.useStopTimer(...args);
    return { ...data.stop, mutate: data.mutate };
  },
  useStatsLogs: (...args: unknown[]) => {
    data.useStatsLogs(...args);
    return { data: undefined };
  },
}));
vi.mock("@/components/ui/Button", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/ui/Button")>();
  type ButtonProps = Parameters<typeof actual.Button>[0];
  return {
    ...actual,
    Button: (props: ButtonProps) => {
      if (props.children === "Lưu") data.save = props.onClick as () => void;
      return actual.Button(props);
    },
  };
});

type Props = ComponentProps<typeof StopAtSheetView>;

const vn = (text: string) => new Date(`${text}+07:00`);
const NOW = vn("2026-12-16T14:50:00");
const timer = (type: string, details: unknown = {}): LogRow =>
  ({
    id: "t1",
    baby_id: "b1",
    type,
    started_at: vn("2026-12-16T14:02:37").toISOString(),
    ended_at: null,
    details,
    note: null,
    created_by: "u1",
    created_at: "2026-12-16T07:02:37.000Z",
    updated_at: "2026-12-16T07:02:37.000Z",
  }) as LogRow;
const breast = timer("breast", { side: "left" });
const sleep = timer("sleep");
const fifteen: StopAnswer = { by: "length", minutes: 15 };

const base: Props = {
  log: breast,
  answer: fifteen,
  touched: false,
  usual: 15,
  babyName: "Bun",
  now: NOW,
  running: true,
  busy: false,
  error: null,
  onAnswer: () => {},
  onStep: () => true,
  onSubmit: () => {},
  onClose: () => {},
};
const html = (props: Partial<Props> = {}) =>
  renderToStaticMarkup(<StopAtSheetView {...base} {...props} />);
const tree = (props: Partial<Props> = {}) =>
  StopAtSheetView({ ...base, ...props });
// The text of every chip that is on, in page order.
const pressed = (markup: string) =>
  [...markup.matchAll(/aria-pressed="true"[^>]*>([^<]+)</g)].map((m) => m[1]);
const buttonTag = (markup: string, text: string) =>
  markup.match(new RegExp(`<button[^>]*>${text}</button>`))?.[0] ?? "";
const chip = (props: Partial<Props>, label: string) =>
  findElements(
    tree(props),
    (el) => el.props.label === label && typeof el.props.on === "boolean",
  )[0];
const side = (props: Partial<Props>, label: string) =>
  findElements(
    tree(props),
    (el) => (el.props.side as StepSide | undefined)?.label === label,
  )[0].props.side as StepSide;

// Spec 2026-12-16 §5.2 (T7).
describe("StopAtSheetView", () => {
  it("breast: title, start, the two questions, the usual length and the card", () => {
    const markup = html();
    expect(markup).toContain(">Quên dừng?</h2>");
    expect(markup).toContain("bg-cat-feed/15 text-cat-feed");
    expect(markup).toContain(`d="${ICON_PATHS.heart}"`);
    const at = [
      ">Bú trái, bắt đầu lúc 14:02</p>",
      ">Bú được bao lâu?</span>",
      ">Bun thường bú 15 phút</span>",
      ">Hoặc xong lúc nào?</span>",
      ">Bú 15 phút</span>",
      ">14:02 đến 14:17</span>",
      ">xong 32 phút trước</span>",
      ">Lưu</button>",
    ].map((text) => markup.indexOf(text));
    expect(at.every((index) => index >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(pressed(markup)).toEqual(["15p"]);
    expect(markup).toContain(
      'aria-label="Bú được bao lâu?" class="grid gap-1.5 grid-cols-5"',
    );
    expect(markup).toContain(
      'aria-label="Hoặc xong lúc nào?" class="grid gap-1.5 grid-cols-3"',
    );
    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
    expect(markup).not.toContain('role="status"');
    expect(markup).not.toContain('role="alert"');
  });

  it("the other types ask in their own words and never show a usual length", () => {
    const markup = html({ log: sleep, answer: null });
    expect(markup).toContain(">Ngủ, bắt đầu lúc 14:02</p>");
    expect(markup).toContain(">Ngủ được bao lâu?</span>");
    expect(markup).toContain(">Hoặc dậy lúc nào?</span>");
    expect(markup).toContain("grid-cols-4");
    expect(markup).toContain(">Vừa dậy</button>");
    expect(markup).not.toContain("thường bú");
    const pump = html({ log: timer("pump"), answer: null });
    expect(pump).toContain(">Hút được bao lâu?</span>");
    expect(pump).toContain(">Hoặc xong lúc nào?</span>");
    expect(pump).toContain("bg-cat-pump/15");
    const tummy = html({ log: timer("tummy"), answer: null });
    expect(tummy).toContain(">Nằm sấp được bao lâu?</span>");
    expect(tummy).toContain(">3p</button>");
    expect(html({ usual: null })).not.toContain("thường bú");
  });

  it("nothing chosen: no chip on, the card asks, Lưu is off", () => {
    const markup = html({ log: sleep, answer: null });
    expect(pressed(markup)).toEqual([]);
    expect(markup).toContain(">Chọn số phút</span>");
    expect(markup).toContain(">Đã chạy 47 phút</span>");
    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
  });

  it("a chip that does not fit is disabled and faded", () => {
    const markup = html({ log: sleep, answer: null });
    expect(buttonTag(markup, "45p")).not.toContain('disabled=""');
    expect(buttonTag(markup, "1 giờ")).toContain('disabled=""');
    expect(buttonTag(markup, "1 giờ")).toContain("opacity-40");
  });

  it("chips answer by length or by ago; − and + pass the step on", () => {
    const onAnswer = vi.fn();
    const onStep = vi.fn(() => true);
    (chip({ onAnswer }, "20p").props.onClick as () => void)();
    (chip({ onAnswer }, "5p trước").props.onClick as () => void)();
    expect(onAnswer.mock.calls).toEqual([
      [{ by: "length", minutes: 20 }],
      [{ by: "ago", minutes: 5 }],
    ]);
    expect(side({ onStep }, "Bớt 1 phút").onStep()).toBe(true);
    side({ onStep }, "Thêm 1 phút").onStep();
    expect(onStep.mock.calls).toEqual([[-1], [1]]);
    expect(side({}, "Bớt 1 phút").disabled).toBe(false);
    const now: StopAnswer = { by: "ago", minutes: 0 };
    expect(side({ answer: now }, "Thêm 1 phút").disabled).toBe(true);
  });

  it("R11: only what the user touched makes closing ask", () => {
    const dirty = (touched: boolean) =>
      findElements(tree({ touched }), (el) => el.type === Sheet)[0].props.dirty;
    expect(dirty(false)).toBe(false);
    expect(dirty(true)).toBe(true);
  });

  it("Lưu submits", () => {
    const onSubmit = vi.fn();
    const [save] = findElements(
      tree({ onSubmit }),
      (el) => el.type === Button && el.props.children === "Lưu",
    );
    (save.props.onClick as () => void)();
    expect(onSubmit).toHaveBeenCalledOnce();
  });
});

// T8.
describe("StopAtSheetView when something went wrong", () => {
  it("R37: says the timer was stopped elsewhere and turns Lưu off", () => {
    expect(STOPPED_ELSEWHERE).toBe(
      "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký.",
    );
    const markup = html({ running: false });
    expect(markup).toMatch(/role="status"[^>]*>.*Đồng hồ này đã dừng/);
    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
  });

  it("R37: not while this sheet itself is saving", () => {
    const markup = html({ running: false, busy: true });
    expect(markup).not.toContain(STOPPED_ELSEWHERE);
    expect(buttonTag(markup, "Lưu")).toContain('aria-busy="true"');
  });

  it("R39: shows a refused write above Lưu, which stays usable", () => {
    const markup = html({ error: "Có lỗi xảy ra: boom" });
    expect(markup).toMatch(/role="alert"[^>]*>Có lỗi xảy ra: boom</);
    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
  });
});

// R9, R18, R19, R37, R39: the sheet with its data.
describe("StopAtSheet", () => {
  const baby = { id: "b1", name: "Bun" } as Baby;
  const onStopped = vi.fn();
  const onClose = vi.fn();
  // Three finished feeds of 15 minutes earlier today: the usual length is 15.
  const feeds = [8, 10, 12].map((hour) => {
    const start = vn(`2026-12-16T${String(hour).padStart(2, "0")}:00:00`);
    return {
      ...breast,
      id: `f${hour}`,
      started_at: start.toISOString(),
      ended_at: new Date(start.getTime() + 15 * 60_000).toISOString(),
    };
  });
  const render = (log: LogRow, rows: LogRow[] = [log, ...feeds]) =>
    renderToStaticMarkup(
      <StopAtSheet
        log={log}
        baby={baby}
        userId="u1"
        rows={rows}
        onStopped={onStopped}
        onClose={onClose}
      />,
    );

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    data.stop = { isPending: false, isSuccess: false, error: null };
    data.save = null;
    for (const mock of [
      data.mutate,
      data.useStopTimer,
      data.useStatsLogs,
      onStopped,
      onClose,
    ])
      mock.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("breast opens at the usual length and saves start + that length", () => {
    expect(pressed(render(breast))).toEqual(["15p"]);
    expect(data.useStopTimer).toHaveBeenCalledWith("b1", "u1");
    data.save?.();
    const endedAt = vn("2026-12-16T14:17:37");
    expect(data.mutate.mock.calls[0][0]).toEqual({ id: "t1", endedAt });
    expect(onClose).not.toHaveBeenCalled();
    data.mutate.mock.calls[0][1].onSuccess();
    expect(onClose).toHaveBeenCalledOnce();
    expect(onStopped.mock.calls).toEqual([[breast, endedAt]]);
  });

  it("sleep opens with nothing chosen, reads no week of logs and saves nothing", () => {
    expect(pressed(render(sleep))).toEqual([]);
    expect(data.useStatsLogs.mock.calls[0][2]).toBe(false);
    data.save?.();
    expect(data.mutate).not.toHaveBeenCalled();
  });

  it("R37: sees that the timer no longer runs, but not right after its own save", () => {
    const ended = { ...breast, ended_at: NOW.toISOString() };
    expect(render(breast, [ended])).toContain(STOPPED_ELSEWHERE);
    expect(render(breast, [])).toContain(STOPPED_ELSEWHERE);
    data.stop.isSuccess = true;
    expect(render(breast, [ended])).not.toContain(STOPPED_ELSEWHERE);
  });

  it("counts from the newest start when another phone moved it", () => {
    const moved = {
      ...breast,
      started_at: vn("2026-12-16T14:20:00").toISOString(),
    };
    expect(render(breast, [moved, ...feeds])).toContain(
      ">Bú trái, bắt đầu lúc 14:20</p>",
    );
    data.save?.();
    expect(data.mutate.mock.calls[0][0].endedAt).toEqual(
      vn("2026-12-16T14:35:00"),
    );
  });

  it("R39: its own failed write shows in the sheet, not in actions.error", () => {
    const boom = new Error("boom");
    // The provider asks for its own stop first, then the sheet for another.
    data.useStopTimer.mockImplementation(() => {
      data.stop.error = data.useStopTimer.mock.calls.length > 1 ? boom : null;
    });
    const Probe = () => <i>{String(useQuickActions().error)}</i>;
    const markup = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <ToastProvider>
          <QuickActionsProvider
            baby={baby}
            member={{ role: "owner", user_id: "u1" } as FamilyMember}
            userId="u1"
          >
            <Probe />
            <StopAtSheet
              log={breast}
              baby={baby}
              userId="u1"
              rows={[breast]}
              onStopped={onStopped}
              onClose={onClose}
            />
          </QuickActionsProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );
    expect(markup).toContain("<i>null</i>");
    expect(markup).toMatch(/role="alert"[^>]*>[^<]*boom</);
    expect(data.useStopTimer).toHaveBeenCalledTimes(2);
  });
});
