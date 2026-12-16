# Kim Bun — Quên dừng và sửa số phút, plan B: bảng "Quên dừng?" trên Hôm nay Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-16-kim-bun-quen-dung-design.md`

**Status:** approved 2026-12-16

**Goal:** Trên Hôm nay, đồng hồ bị quên dừng được dừng ở số phút thật bằng ba lần bấm: "Quên dừng?", một chip, "Lưu".

**Architecture:** `StopAtSheetView` không gọi hook, nhận câu trả lời đang dùng và tự tính mọi chữ, chip bằng luật của plan A, nên test duyệt cây được. `StopAtSheet` giữ câu trả lời (state kèm ref, vì giữ nút − + bước nhanh hơn render), tính giờ lúc bấm "Lưu" và ghi. `QuickActionsProvider` gắn bảng qua `openStopAt` và chạy `afterStop` sẵn có với giờ đã chọn.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-quen-dung`, chạy tiếp sau 4 commit của plan A. Baseline: `Test Files  229 passed (229)`, `Tests  2277 passed (2277)`.

**Các plan của spec này** (một unit, cắt theo mốc cho vừa một phiên; chạy lần lượt trên cùng nhánh, chỉ plan D đưa lên `main`):

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Luật tính giờ của bảng "Quên dừng?" (spec §5.1) và dừng đồng hồ ở giờ đã chọn. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-a.md` |
| B | Bảng "Quên dừng?" (§5.2) và ba chỗ mở nó trên Hôm nay (§5.3). Hết plan này tính năng quên dừng dùng được trọn vẹn. | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-b.md` |
| C | Số phút trong sheet "Bản ghi" (§5.4). | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-c.md` |
| D | Gần đây bấm được (§5.5); kiểm cuối, trình duyệt, checklist Bước 43, hỏi trước khi lên `main`. | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-d.md` |

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Không migration, không đổi RLS, không đổi RPC `stop_timer(p_log_id, p_ended_at)`. RPC này đã nhận giờ kết thúc tùy ý và cho mọi thành viên gia đình dừng.
- Mọi lần ghi đi qua `enqueueLogChange` (outbox) với `networkMode: "always"`. Dừng dùng op `stop` có sẵn với `row.ended_at` là giờ đã chọn. Sửa dùng op `update` có sẵn. Không sửa outbox.
- Bốn loại bấm giờ: `breast`, `sleep`, `pump`, `tummy` (`isTimerType`, `lib/rules/logDetails.ts`).
- Quyền sửa, xóa: `canModifyLog` (`lib/rules/history.ts`), giữ nguyên.

### 3.2 Giờ

- Múi giờ hiển thị `Asia/Ho_Chi_Minh`, qua `formatVnTime`, `vnDateString`, `toVnLocalInput`, `fromVnLocalInput` (`lib/rules/time.ts`).
- Số phút luôn là `Math.floor(mili giây / 60_000)`.
- Số phút in bằng `formatMinutes` (`lib/rules/hero.ts`), riêng 0 in "dưới 1 phút".

### 3.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu trừ trên nút là "−" (U+2212), dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px.
- Ở bề rộng 375 px và 390 px: không chữ nào trong nút hoặc chip bị cắt hay xuống dòng, không có thanh cuộn ngang.
- Chip: cùng kiểu với chip của sheet Ghi sau (`components/home/LateEntrySheet.tsx`): chọn là `bg-ink font-semibold text-bg`, chưa chọn là `glass font-medium text-ink`, `min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap`. Chip không bấm được: `disabled`, mờ 40%.
- Nút − + giữ để chạy liên tục bằng `useHoldRepeat` (`lib/hooks/useHoldRepeat.ts`), như `StepRow`.
- Icon chỉ lấy từ `lib/ui/icons.ts`; màu chỉ lấy token trong `lib/ui/tokens.ts`. Chữ đạt tương phản 4,5:1 ở cả 7 giao diện (`THEME_NAMES`) (không tính nút và chip đang `disabled`).
- Chạy được trên iOS 16.3 (browserslist `safari 16` trong `package.json`).
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.4 Chỗ bản vẽ khác spec

- Bản vẽ gọi hàng đồng hồ nhỏ là "Đồng hồ thứ hai"; thực tế là mọi đồng hồ không nằm trên thẻ lớn (`TimerRow`).
- Khung 5 không vẽ dòng gợi ý của ô "Kết thúc" khi bản ghi còn đang chạy; spec giữ dòng đó (R31).
- Khung 5 vẽ ô "Bên" là ô chữ; app giữ ô chọn hiện có.

### 3.5 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không jsdom). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Hết việc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này. Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-b.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo ở `761ec58`, đã áp đúng các patch này. Bước chưa chạy được thì ghi `Expected (not run here)`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec và bốn file plan chưa commit: `git status` thấy chúng là untracked. Plan D commit chúng khi người dùng đồng ý. Không push trước đó.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R6, R7, R8, R9, R11, R12, R13, R14, R15, R16, R17, R18, R37, R39, R40, R42; tests T7, T8 |
| Task 2 | R10, R19, R20, R21, R22, R23; test T10 |
| Not in this plan | R1–R5, R38, R41; T1–T6, T9 — plan A (đã xong) |
| Not in this plan | R24–R33, R43; T11–T13 — plan C |
| Not in this plan | R34–R36, R44; T14, T15; M1–M3 — plan D |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R37 không nói dòng cảnh báo nằm đâu | Dưới thẻ kết quả, nền vàng có icon `alert`, như dòng trùng giờ của Ghi sau | Sát nút "Lưu" đang mờ, giải thích vì sao mờ | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** từ plan A: `stopTime.ts`, `TimerType`, `useStopTimer().mutate({ id, endedAt? })`.

**Produces:** cho plan C: `GridChip`. Cho plan D: `QuickActionsValue.openStopAt`, `HomeScreen` đã truyền `onForgot` xuống ba chỗ.

---

### Task 1: Bảng "Quên dừng?" (spec §5.2)

**Files:**

- Create: `components/home/StopAtSheet.tsx`, `components/quick/GridChip.tsx`
- Modify: `components/home/LateEntrySheet.tsx`, `components/quick/StepRow.tsx`
- Test: `components/home/stopatsheet.test.tsx`

**Interfaces:**

- Consumes: plan A: `stopTime.ts`, `TimerType`, `useStopTimer`. Từ `main`: `Sheet`, `Button`, `Icon`, `useStatsLogs`, `usualBreastMinutes`, `timerLabel`, `useNow`.
- Produces: `components/quick/GridChip.tsx`: `GridChip({ on, label, disabled?, onClick })`. `components/quick/StepRow.tsx`: thêm export `StepButton({ glyph, side: StepSide })`. `components/home/StopAtSheet.tsx`: `StopAtSheet({ log, baby, userId, rows, onStopped: (log: LogRow, endedAt: Date) => void, onClose })`, `StopAtSheetView`, `STOPPED_ELSEWHERE`.

- [x] **Step 1: Viết test đỏ (Patch 1)**

```diff
diff --git a/components/home/stopatsheet.test.tsx b/components/home/stopatsheet.test.tsx
new file mode 100644
index 0000000..091a456
--- /dev/null
+++ b/components/home/stopatsheet.test.tsx
@@ -0,0 +1,348 @@
+import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
+import type { ComponentProps } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+import {
+  QuickActionsProvider,
+  useQuickActions,
+} from "@/components/actions/QuickActions";
+import type { StepSide } from "@/components/quick/StepRow";
+import { Button } from "@/components/ui/Button";
+import { Sheet } from "@/components/ui/Sheet";
+import { findElements } from "@/components/ui/testTree";
+import { ToastProvider } from "@/components/ui/Toast";
+import type { StopAnswer } from "@/lib/rules/stopTime";
+import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { STOPPED_ELSEWHERE, StopAtSheet, StopAtSheetView } from "./StopAtSheet";
+
+const data = vi.hoisted(() => ({
+  stop: { isPending: false, isSuccess: false, error: null as Error | null },
+  mutate: vi.fn(),
+  useStopTimer: vi.fn(),
+  useStatsLogs: vi.fn(),
+  // The handler of the sheet's main button.
+  save: null as (() => void) | null,
+}));
+vi.mock("@/lib/data/logs", async (importOriginal) => ({
+  ...(await importOriginal<typeof import("@/lib/data/logs")>()),
+  useStopTimer: (...args: unknown[]) => {
+    data.useStopTimer(...args);
+    return { ...data.stop, mutate: data.mutate };
+  },
+  useStatsLogs: (...args: unknown[]) => {
+    data.useStatsLogs(...args);
+    return { data: undefined };
+  },
+}));
+vi.mock("@/components/ui/Button", async (importOriginal) => {
+  const actual =
+    await importOriginal<typeof import("@/components/ui/Button")>();
+  type ButtonProps = Parameters<typeof actual.Button>[0];
+  return {
+    ...actual,
+    Button: (props: ButtonProps) => {
+      if (props.children === "Lưu") data.save = props.onClick as () => void;
+      return actual.Button(props);
+    },
+  };
+});
+
+type Props = ComponentProps<typeof StopAtSheetView>;
+
+const vn = (text: string) => new Date(`${text}+07:00`);
+const NOW = vn("2026-12-16T14:50:00");
+const timer = (type: string, details: unknown = {}): LogRow =>
+  ({
+    id: "t1",
+    baby_id: "b1",
+    type,
+    started_at: vn("2026-12-16T14:02:37").toISOString(),
+    ended_at: null,
+    details,
+    note: null,
+    created_by: "u1",
+    created_at: "2026-12-16T07:02:37.000Z",
+    updated_at: "2026-12-16T07:02:37.000Z",
+  }) as LogRow;
+const breast = timer("breast", { side: "left" });
+const sleep = timer("sleep");
+const fifteen: StopAnswer = { by: "length", minutes: 15 };
+
+const base: Props = {
+  log: breast,
+  answer: fifteen,
+  touched: false,
+  usual: 15,
+  babyName: "Bun",
+  now: NOW,
+  running: true,
+  busy: false,
+  error: null,
+  onAnswer: () => {},
+  onStep: () => true,
+  onSubmit: () => {},
+  onClose: () => {},
+};
+const html = (props: Partial<Props> = {}) =>
+  renderToStaticMarkup(<StopAtSheetView {...base} {...props} />);
+const tree = (props: Partial<Props> = {}) =>
+  StopAtSheetView({ ...base, ...props });
+// The text of every chip that is on, in page order.
+const pressed = (markup: string) =>
+  [...markup.matchAll(/aria-pressed="true"[^>]*>([^<]+)</g)].map((m) => m[1]);
+const buttonTag = (markup: string, text: string) =>
+  markup.match(new RegExp(`<button[^>]*>${text}</button>`))?.[0] ?? "";
+const chip = (props: Partial<Props>, label: string) =>
+  findElements(
+    tree(props),
+    (el) => el.props.label === label && typeof el.props.on === "boolean",
+  )[0];
+const side = (props: Partial<Props>, label: string) =>
+  findElements(
+    tree(props),
+    (el) => (el.props.side as StepSide | undefined)?.label === label,
+  )[0].props.side as StepSide;
+
+// Spec 2026-12-16 §5.2 (T7).
+describe("StopAtSheetView", () => {
+  it("breast: title, start, the two questions, the usual length and the card", () => {
+    const markup = html();
+    expect(markup).toContain(">Quên dừng?</h2>");
+    expect(markup).toContain("bg-cat-feed/15 text-cat-feed");
+    expect(markup).toContain(`d="${ICON_PATHS.heart}"`);
+    const at = [
+      ">Bú trái, bắt đầu lúc 14:02</p>",
+      ">Bú được bao lâu?</span>",
+      ">Bun thường bú 15 phút</span>",
+      ">Hoặc xong lúc nào?</span>",
+      ">Bú 15 phút</span>",
+      ">14:02 đến 14:17</span>",
+      ">xong 32 phút trước</span>",
+      ">Lưu</button>",
+    ].map((text) => markup.indexOf(text));
+    expect(at.every((index) => index >= 0)).toBe(true);
+    expect([...at].sort((a, b) => a - b)).toEqual(at);
+    expect(pressed(markup)).toEqual(["15p"]);
+    expect(markup).toContain(
+      'aria-label="Bú được bao lâu?" class="grid gap-1.5 grid-cols-5"',
+    );
+    expect(markup).toContain(
+      'aria-label="Hoặc xong lúc nào?" class="grid gap-1.5 grid-cols-3"',
+    );
+    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
+    expect(markup).not.toContain('role="status"');
+    expect(markup).not.toContain('role="alert"');
+  });
+
+  it("the other types ask in their own words and never show a usual length", () => {
+    const markup = html({ log: sleep, answer: null });
+    expect(markup).toContain(">Ngủ, bắt đầu lúc 14:02</p>");
+    expect(markup).toContain(">Ngủ được bao lâu?</span>");
+    expect(markup).toContain(">Hoặc dậy lúc nào?</span>");
+    expect(markup).toContain("grid-cols-4");
+    expect(markup).toContain(">Vừa dậy</button>");
+    expect(markup).not.toContain("thường bú");
+    const pump = html({ log: timer("pump"), answer: null });
+    expect(pump).toContain(">Hút được bao lâu?</span>");
+    expect(pump).toContain(">Hoặc xong lúc nào?</span>");
+    expect(pump).toContain("bg-cat-pump/15");
+    const tummy = html({ log: timer("tummy"), answer: null });
+    expect(tummy).toContain(">Nằm sấp được bao lâu?</span>");
+    expect(tummy).toContain(">3p</button>");
+    expect(html({ usual: null })).not.toContain("thường bú");
+  });
+
+  it("nothing chosen: no chip on, the card asks, Lưu is off", () => {
+    const markup = html({ log: sleep, answer: null });
+    expect(pressed(markup)).toEqual([]);
+    expect(markup).toContain(">Chọn số phút</span>");
+    expect(markup).toContain(">Đã chạy 47 phút</span>");
+    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
+  });
+
+  it("a chip that does not fit is disabled and faded", () => {
+    const markup = html({ log: sleep, answer: null });
+    expect(buttonTag(markup, "45p")).not.toContain('disabled=""');
+    expect(buttonTag(markup, "1 giờ")).toContain('disabled=""');
+    expect(buttonTag(markup, "1 giờ")).toContain("opacity-40");
+  });
+
+  it("chips answer by length or by ago; − and + pass the step on", () => {
+    const onAnswer = vi.fn();
+    const onStep = vi.fn(() => true);
+    (chip({ onAnswer }, "20p").props.onClick as () => void)();
+    (chip({ onAnswer }, "5p trước").props.onClick as () => void)();
+    expect(onAnswer.mock.calls).toEqual([
+      [{ by: "length", minutes: 20 }],
+      [{ by: "ago", minutes: 5 }],
+    ]);
+    expect(side({ onStep }, "Bớt 1 phút").onStep()).toBe(true);
+    side({ onStep }, "Thêm 1 phút").onStep();
+    expect(onStep.mock.calls).toEqual([[-1], [1]]);
+    expect(side({}, "Bớt 1 phút").disabled).toBe(false);
+    const now: StopAnswer = { by: "ago", minutes: 0 };
+    expect(side({ answer: now }, "Thêm 1 phút").disabled).toBe(true);
+  });
+
+  it("R11: only what the user touched makes closing ask", () => {
+    const dirty = (touched: boolean) =>
+      findElements(tree({ touched }), (el) => el.type === Sheet)[0].props.dirty;
+    expect(dirty(false)).toBe(false);
+    expect(dirty(true)).toBe(true);
+  });
+
+  it("Lưu submits", () => {
+    const onSubmit = vi.fn();
+    const [save] = findElements(
+      tree({ onSubmit }),
+      (el) => el.type === Button && el.props.children === "Lưu",
+    );
+    (save.props.onClick as () => void)();
+    expect(onSubmit).toHaveBeenCalledOnce();
+  });
+});
+
+// T8.
+describe("StopAtSheetView when something went wrong", () => {
+  it("R37: says the timer was stopped elsewhere and turns Lưu off", () => {
+    expect(STOPPED_ELSEWHERE).toBe(
+      "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký.",
+    );
+    const markup = html({ running: false });
+    expect(markup).toMatch(/role="status"[^>]*>.*Đồng hồ này đã dừng/);
+    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
+  });
+
+  it("R37: not while this sheet itself is saving", () => {
+    const markup = html({ running: false, busy: true });
+    expect(markup).not.toContain(STOPPED_ELSEWHERE);
+    expect(buttonTag(markup, "Lưu")).toContain('aria-busy="true"');
+  });
+
+  it("R39: shows a refused write above Lưu, which stays usable", () => {
+    const markup = html({ error: "Có lỗi xảy ra: boom" });
+    expect(markup).toMatch(/role="alert"[^>]*>Có lỗi xảy ra: boom</);
+    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
+  });
+});
+
+// R9, R18, R19, R37, R39: the sheet with its data.
+describe("StopAtSheet", () => {
+  const baby = { id: "b1", name: "Bun" } as Baby;
+  const onStopped = vi.fn();
+  const onClose = vi.fn();
+  // Three finished feeds of 15 minutes earlier today: the usual length is 15.
+  const feeds = [8, 10, 12].map((hour) => {
+    const start = vn(`2026-12-16T${String(hour).padStart(2, "0")}:00:00`);
+    return {
+      ...breast,
+      id: `f${hour}`,
+      started_at: start.toISOString(),
+      ended_at: new Date(start.getTime() + 15 * 60_000).toISOString(),
+    };
+  });
+  const render = (log: LogRow, rows: LogRow[] = [log, ...feeds]) =>
+    renderToStaticMarkup(
+      <StopAtSheet
+        log={log}
+        baby={baby}
+        userId="u1"
+        rows={rows}
+        onStopped={onStopped}
+        onClose={onClose}
+      />,
+    );
+
+  beforeEach(() => {
+    vi.useFakeTimers();
+    vi.setSystemTime(NOW);
+    data.stop = { isPending: false, isSuccess: false, error: null };
+    data.save = null;
+    for (const mock of [
+      data.mutate,
+      data.useStopTimer,
+      data.useStatsLogs,
+      onStopped,
+      onClose,
+    ])
+      mock.mockReset();
+  });
+  afterEach(() => {
+    vi.useRealTimers();
+  });
+
+  it("breast opens at the usual length and saves start + that length", () => {
+    expect(pressed(render(breast))).toEqual(["15p"]);
+    expect(data.useStopTimer).toHaveBeenCalledWith("b1", "u1");
+    data.save?.();
+    const endedAt = vn("2026-12-16T14:17:37");
+    expect(data.mutate.mock.calls[0][0]).toEqual({ id: "t1", endedAt });
+    expect(onClose).not.toHaveBeenCalled();
+    data.mutate.mock.calls[0][1].onSuccess();
+    expect(onClose).toHaveBeenCalledOnce();
+    expect(onStopped.mock.calls).toEqual([[breast, endedAt]]);
+  });
+
+  it("sleep opens with nothing chosen, reads no week of logs and saves nothing", () => {
+    expect(pressed(render(sleep))).toEqual([]);
+    expect(data.useStatsLogs.mock.calls[0][2]).toBe(false);
+    data.save?.();
+    expect(data.mutate).not.toHaveBeenCalled();
+  });
+
+  it("R37: sees that the timer no longer runs, but not right after its own save", () => {
+    const ended = { ...breast, ended_at: NOW.toISOString() };
+    expect(render(breast, [ended])).toContain(STOPPED_ELSEWHERE);
+    expect(render(breast, [])).toContain(STOPPED_ELSEWHERE);
+    data.stop.isSuccess = true;
+    expect(render(breast, [ended])).not.toContain(STOPPED_ELSEWHERE);
+  });
+
+  it("counts from the newest start when another phone moved it", () => {
+    const moved = {
+      ...breast,
+      started_at: vn("2026-12-16T14:20:00").toISOString(),
+    };
+    expect(render(breast, [moved, ...feeds])).toContain(
+      ">Bú trái, bắt đầu lúc 14:20</p>",
+    );
+    data.save?.();
+    expect(data.mutate.mock.calls[0][0].endedAt).toEqual(
+      vn("2026-12-16T14:35:00"),
+    );
+  });
+
+  it("R39: its own failed write shows in the sheet, not in actions.error", () => {
+    const boom = new Error("boom");
+    // The provider asks for its own stop first, then the sheet for another.
+    data.useStopTimer.mockImplementation(() => {
+      data.stop.error = data.useStopTimer.mock.calls.length > 1 ? boom : null;
+    });
+    const Probe = () => <i>{String(useQuickActions().error)}</i>;
+    const markup = renderToStaticMarkup(
+      <QueryClientProvider client={new QueryClient()}>
+        <ToastProvider>
+          <QuickActionsProvider
+            baby={baby}
+            member={{ role: "owner", user_id: "u1" } as FamilyMember}
+            userId="u1"
+          >
+            <Probe />
+            <StopAtSheet
+              log={breast}
+              baby={baby}
+              userId="u1"
+              rows={[breast]}
+              onStopped={onStopped}
+              onClose={onClose}
+            />
+          </QuickActionsProvider>
+        </ToastProvider>
+      </QueryClientProvider>,
+    );
+    expect(markup).toContain("<i>null</i>");
+    expect(markup).toMatch(/role="alert"[^>]*>[^<]*boom</);
+    expect(data.useStopTimer).toHaveBeenCalledTimes(2);
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run components/home/stopatsheet.test.tsx`
Expected: `Error: Cannot find module '/components/home/StopAtSheet'`; `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/home/stopatsheet.test.tsx
git commit -m "test(stop): the Quên dừng? sheet" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 2)**

Bốn điểm dễ thắc mắc:

- `Chip` cục bộ của `LateEntrySheet.tsx` chuyển thành `GridChip` để ba sheet dùng chung. Sheet Ghi sau không đổi gì trên màn hình; `lateentry.test.tsx` (so nguyên chuỗi class) giữ điều đó.
- `StopAtSheet` lấy bản mới nhất của đồng hồ trong `rows`, vì máy khác có thể vừa sửa giờ bắt đầu.
- `StopAtSheet` gọi `useStopTimer` riêng, không dùng của `QuickActionsProvider`, nên lỗi ghi chỉ hiện trong bảng (R39).
- `busy` gồm cả `isSuccess`: ngay sau khi ghi, đồng hồ đã hết chạy trong cache mà bảng chưa kịp đóng; thiếu nó thì câu "đã dừng ở máy khác" lóe lên (R37).

```diff
diff --git a/components/home/LateEntrySheet.tsx b/components/home/LateEntrySheet.tsx
index 4dd40ae..0f06394 100644
--- a/components/home/LateEntrySheet.tsx
+++ b/components/home/LateEntrySheet.tsx
@@ -3,2 +3,3 @@
 import { useRef, useState } from "react";
+import { GridChip } from "@/components/quick/GridChip";
 import { StepRow } from "@/components/quick/StepRow";
@@ -65,27 +66,2 @@ const TINT: Record<LateType, { card: string; icon: string }> = {
 
-// Spec 2026-12-13 §3.3: the app's chip colours (ChipGroup) in an even grid.
-function Chip({
-  on,
-  label,
-  onClick,
-}: {
-  on: boolean;
-  label: string;
-  onClick: () => void;
-}) {
-  return (
-    <button
-      type="button"
-      aria-pressed={on}
-      onClick={onClick}
-      className={cx(
-        "min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap",
-        on ? "bg-ink font-semibold text-bg" : "glass font-medium text-ink",
-      )}
-    >
-      {label}
-    </button>
-  );
-}
-
 // The sheet's two-way choices (type, mode, side). Chips like every other
@@ -107,3 +83,3 @@ export function Choices<T extends string>({
       {options.map((option) => (
-        <Chip
+        <GridChip
           key={option.value}
@@ -265,3 +241,3 @@ export function LateEntrySheetView({
               {DURATION_CHIPS[type].map((chip) => (
-                <Chip
+                <GridChip
                   key={chip.minutes}
@@ -274,3 +250,3 @@ export function LateEntrySheetView({
               ))}
-              <Chip
+              <GridChip
                 on={duration.custom}
@@ -317,3 +293,3 @@ export function LateEntrySheetView({
             {AGO_CHIPS.map((chip) => (
-              <Chip
+              <GridChip
                 key={chip}
@@ -324,3 +300,3 @@ export function LateEntrySheetView({
             ))}
-            <Chip
+            <GridChip
               on={ago.custom}
diff --git a/components/home/StopAtSheet.tsx b/components/home/StopAtSheet.tsx
new file mode 100644
index 0000000..85ed8ca
--- /dev/null
+++ b/components/home/StopAtSheet.tsx
@@ -0,0 +1,314 @@
+"use client";
+
+import { useRef, useState, type ReactNode } from "react";
+import { GridChip } from "@/components/quick/GridChip";
+import { StepButton } from "@/components/quick/StepRow";
+import { FIELD_LABEL } from "@/components/quick/styles";
+import { Button } from "@/components/ui/Button";
+import { Icon } from "@/components/ui/Icon";
+import { Sheet } from "@/components/ui/Sheet";
+import { toVietnameseError } from "@/lib/data/errors";
+import { useStatsLogs, useStopTimer } from "@/lib/data/logs";
+import { useNow } from "@/lib/hooks/useNow";
+import { statsFetchSince } from "@/lib/rules/dailyStats";
+import { vnDayRange } from "@/lib/rules/days";
+import { timerLabel } from "@/lib/rules/hero";
+import { usualBreastMinutes } from "@/lib/rules/lateEntry";
+import {
+  agoChips,
+  answerInUse,
+  lengthChips,
+  ranMinutes,
+  stepAnswer,
+  stopCard,
+  stopEnd,
+  stopShown,
+  type MinuteChip,
+  type StopAnswer,
+} from "@/lib/rules/stopTime";
+import { formatVnTime } from "@/lib/rules/time";
+import type { TimerType } from "@/lib/rules/timerMinutes";
+import type { Baby, LogRow } from "@/lib/supabase/rows";
+import { categoryOf, type CategoryToken } from "@/lib/ui/categories";
+import { cx } from "@/lib/ui/cx";
+
+const SMALL = "text-[13px] leading-[18px] tabular-nums";
+const QUESTION: Record<TimerType, string> = {
+  breast: "Bú được bao lâu?",
+  sleep: "Ngủ được bao lâu?",
+  pump: "Hút được bao lâu?",
+  tummy: "Nằm sấp được bao lâu?",
+};
+const TINT: Partial<Record<CategoryToken, string>> = {
+  "cat-feed": "bg-cat-feed/15",
+  "cat-sleep": "bg-cat-sleep/15",
+  "cat-pump": "bg-cat-pump/15",
+  "cat-tummy": "bg-cat-tummy/15",
+};
+
+export const STOPPED_ELSEWHERE =
+  "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký.";
+
+// Spec 2026-12-16 §5.2. No hooks here: a test may call it and walk the tree.
+export function StopAtSheetView({
+  log,
+  answer,
+  touched,
+  usual,
+  babyName,
+  now,
+  running,
+  busy,
+  error,
+  onAnswer,
+  onStep,
+  onSubmit,
+  onClose,
+}: {
+  log: LogRow;
+  // The answer in use: the user's, or the one chosen for them (R9).
+  answer: StopAnswer | null;
+  // True once the user pressed something: closing then asks first (R11).
+  touched: boolean;
+  // What the baby usually takes at the breast; null when not known.
+  usual: number | null;
+  babyName: string;
+  now: Date;
+  // False when the newest data no longer has this timer running (R37).
+  running: boolean;
+  // This sheet is saving, or has just saved.
+  busy: boolean;
+  error: string | null;
+  onAnswer: (answer: StopAnswer) => void;
+  // Returns true when the number changed.
+  onStep: (dir: -1 | 1) => boolean;
+  onSubmit: () => void;
+  onClose: () => void;
+}) {
+  const type = log.type as TimerType;
+  const startedAt = new Date(log.started_at);
+  const category = categoryOf(log.type);
+  const ran = ranMinutes(startedAt, now);
+  const shown = answer && stopShown(answer, startedAt, now);
+  const card = stopCard({ type, answer, startedAt, now });
+  const gone = !running && !busy;
+  const agoQuestion =
+    type === "sleep" ? "Hoặc dậy lúc nào?" : "Hoặc xong lúc nào?";
+
+  const row = (
+    question: string,
+    chips: MinuteChip[],
+    by: StopAnswer["by"],
+    columns: string,
+    side?: ReactNode,
+  ) => (
+    <div className="flex flex-col gap-2">
+      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
+        <span className={FIELD_LABEL}>{question}</span>
+        {side}
+      </div>
+      <div
+        role="group"
+        aria-label={question}
+        className={cx("grid gap-1.5", columns)}
+      >
+        {chips.map((chip) => (
+          <GridChip
+            key={chip.minutes}
+            on={chip.on}
+            label={chip.label}
+            disabled={chip.disabled}
+            onClick={() => onAnswer({ by, minutes: chip.minutes })}
+          />
+        ))}
+      </div>
+    </div>
+  );
+
+  return (
+    <Sheet
+      open
+      onClose={onClose}
+      title="Quên dừng?"
+      icon={category.icon}
+      iconColor={category.token}
+      dirty={touched}
+      footer={
+        <div className="flex flex-col gap-2">
+          {error && (
+            <p role="alert" className="text-[15px] text-danger">
+              {error}
+            </p>
+          )}
+          <Button
+            block
+            busy={busy}
+            disabled={answer === null || gone}
+            className="min-h-14!"
+            onClick={onSubmit}
+          >
+            Lưu
+          </Button>
+        </div>
+      }
+    >
+      <div className="flex flex-col gap-4 pt-1">
+        <p className="text-[15px] leading-5 text-muted tabular-nums">
+          {`${timerLabel(log)}, bắt đầu lúc ${formatVnTime(startedAt)}`}
+        </p>
+        {row(
+          QUESTION[type],
+          lengthChips(type, shown, ran),
+          "length",
+          type === "sleep" ? "grid-cols-4" : "grid-cols-5",
+          type === "breast" && usual !== null && (
+            <span className={cx(SMALL, "text-muted")}>
+              {`${babyName} thường bú ${usual} phút`}
+            </span>
+          ),
+        )}
+        {row(agoQuestion, agoChips(type, shown, ran), "ago", "grid-cols-3")}
+        <div
+          className={cx(
+            "flex items-center justify-between gap-2 rounded-[26px] p-3",
+            TINT[category.token],
+          )}
+        >
+          <StepButton
+            glyph="−"
+            side={{
+              label: "Bớt 1 phút",
+              disabled: stepAnswer(shown, -1, ran) === null,
+              onStep: () => onStep(-1),
+            }}
+          />
+          <div className="flex min-w-0 flex-col items-center text-center text-ink tabular-nums">
+            <span className="text-[17px] leading-[22px] font-bold">
+              {card.title}
+            </span>
+            {card.lines.map((line) => (
+              <span key={line} className={SMALL}>
+                {line}
+              </span>
+            ))}
+          </div>
+          <StepButton
+            glyph="+"
+            side={{
+              label: "Thêm 1 phút",
+              disabled: stepAnswer(shown, 1, ran) === null,
+              onStep: () => onStep(1),
+            }}
+          />
+        </div>
+        {gone && (
+          <p
+            role="status"
+            className="flex items-center gap-2 rounded-[18px] bg-warn-soft px-3.5 py-2.5 text-sm font-semibold text-warn-ink"
+          >
+            <Icon name="alert" size={18} className="shrink-0" />
+            {STOPPED_ELSEWHERE}
+          </p>
+        )}
+      </div>
+    </Sheet>
+  );
+}
+
+// Spec 2026-12-16 §5.2: the sheet with its data, answer and saving.
+export function StopAtSheet({
+  log,
+  baby,
+  userId,
+  rows,
+  onStopped,
+  onClose,
+}: {
+  // The timer as it was when the sheet opened.
+  log: LogRow;
+  baby: Baby;
+  userId: string;
+  // The home list (72 hours): whether the timer still runs, and the usual
+  // length until the seven-day list has loaded.
+  rows: LogRow[];
+  onStopped: (log: LogRow, endedAt: Date) => void;
+  onClose: () => void;
+}) {
+  const now = useNow(1000);
+  // Its own mutation, so an error shows here and not on the home page (R39).
+  const stop = useStopTimer(baby.id, userId);
+  const breast = log.type === "breast";
+  const week = useStatsLogs(
+    baby.id,
+    statsFetchSince(vnDayRange(now, 7)),
+    breast,
+  );
+  const usual = breast ? usualBreastMinutes(week.data ?? rows, now) : null;
+  const [chosen, setChosen] = useState<StopAnswer | null>(null);
+  // A held − or + steps faster than renders, so it reads the newest answer.
+  const latest = useRef(chosen);
+  // The newest copy: another phone may have moved the start meanwhile.
+  const timer = rows.find((row) => row.id === log.id) ?? log;
+  const startedAt = new Date(timer.started_at);
+
+  const inUse = (touched: StopAnswer | null, at: Date) =>
+    answerInUse({
+      chosen: touched,
+      type: timer.type as TimerType,
+      usual,
+      ran: ranMinutes(startedAt, at),
+    });
+
+  function choose(answer: StopAnswer) {
+    latest.current = answer;
+    setChosen(answer);
+  }
+
+  function step(dir: -1 | 1): boolean {
+    const at = new Date();
+    const answer = inUse(latest.current, at);
+    const next = stepAnswer(
+      answer && stopShown(answer, startedAt, at),
+      dir,
+      ranMinutes(startedAt, at),
+    );
+    if (!next) return false;
+    choose(next);
+    return true;
+  }
+
+  function submit() {
+    // R18: counted from the moment of the press.
+    const at = new Date();
+    const answer = inUse(latest.current, at);
+    if (!answer) return;
+    const endedAt = stopEnd(answer, startedAt, at);
+    stop.mutate(
+      { id: timer.id, endedAt },
+      {
+        onSuccess: () => {
+          onClose();
+          onStopped(timer, endedAt);
+        },
+      },
+    );
+  }
+
+  return (
+    <StopAtSheetView
+      log={timer}
+      answer={inUse(chosen, now)}
+      touched={chosen !== null}
+      usual={usual}
+      babyName={baby.name}
+      now={now}
+      running={rows.includes(timer) && timer.ended_at === null}
+      busy={stop.isPending || stop.isSuccess}
+      error={stop.error ? toVietnameseError(stop.error) : null}
+      onAnswer={choose}
+      onStep={step}
+      onSubmit={submit}
+      onClose={onClose}
+    />
+  );
+}
diff --git a/components/quick/GridChip.tsx b/components/quick/GridChip.tsx
new file mode 100644
index 0000000..5b5ab6c
--- /dev/null
+++ b/components/quick/GridChip.tsx
@@ -0,0 +1,31 @@
+import { cx } from "@/lib/ui/cx";
+
+// Spec 2026-12-13 §3.3, 2026-12-16 §3.3: the app's chip colours (ChipGroup) in
+// an even grid, for "how long" and "how long ago".
+export function GridChip({
+  on,
+  label,
+  disabled,
+  onClick,
+}: {
+  on: boolean;
+  label: string;
+  disabled?: boolean;
+  onClick: () => void;
+}) {
+  return (
+    <button
+      type="button"
+      aria-pressed={on}
+      disabled={disabled}
+      onClick={onClick}
+      className={cx(
+        "min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap",
+        on ? "bg-ink font-semibold text-bg" : "glass font-medium text-ink",
+        disabled && "opacity-40",
+      )}
+    >
+      {label}
+    </button>
+  );
+}
diff --git a/components/quick/StepRow.tsx b/components/quick/StepRow.tsx
index 08ee9a9..05fa18f 100644
--- a/components/quick/StepRow.tsx
+++ b/components/quick/StepRow.tsx
@@ -12,3 +12,4 @@ export type StepSide = {
 
-function StepButton({ glyph, side }: { glyph: string; side: StepSide }) {
+// A − or + on glass; holding it repeats the step.
+export function StepButton({ glyph, side }: { glyph: string; side: StepSide }) {
   const hold = useHoldRepeat(side.onStep);
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run components/home/stopatsheet.test.tsx && bun run typecheck && bunx vitest run`
Expected: `Test Files  1 passed (1)`, `Tests  15 passed (15)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  230 passed (230)`, `Tests  2292 passed (2292)`.

```bash
git add components/home/LateEntrySheet.tsx components/home/StopAtSheet.tsx components/quick/GridChip.tsx components/quick/StepRow.tsx
git commit -m "feat(stop): the Quên dừng? sheet" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 2: Ba chỗ mở bảng trên Hôm nay (spec R10, R19–R23)

**Files:**

- Modify: `components/actions/QuickActions.tsx`, `components/home/HeroCard.tsx`, `components/home/HomeScreen.tsx`, `components/home/LongTimerBanner.tsx`, `components/home/TimerRow.tsx`
- Test: `components/actions/quickactions.test.tsx`, `components/home/herocard.test.tsx`, `components/home/homescreen.test.tsx`, `components/home/longtimer.test.tsx`, `components/home/timerrow.test.tsx`

**Interfaces:**

- Consumes: Task 1: `StopAtSheet`.
- Produces: `QuickActionsValue.openStopAt: (log: LogRow) => void`. Prop bắt buộc mới `onForgot`: `HeroCardView` nhận `(log: LogRow) => void`; `TimerRow` và `LongTimerBanner` nhận `() => void`. `LongTimerBanner` bỏ prop `onStop`.

- [x] **Step 1: Viết test đỏ (Patch 3)**

```diff
diff --git a/components/actions/quickactions.test.tsx b/components/actions/quickactions.test.tsx
index fb7b39d..54ee077 100644
--- a/components/actions/quickactions.test.tsx
+++ b/components/actions/quickactions.test.tsx
@@ -32,2 +32,3 @@ function Probe() {
         typeof actions.openInstant,
+        typeof actions.openStopAt,
         actions.running.length,
@@ -54,3 +55,5 @@ describe("QuickActionsProvider", () => {
     );
-    expect(html).toContain("<span>function,function,function,0,false</span>");
+    expect(html).toContain(
+      "<span>function,function,function,function,0,false</span>",
+    );
     expect(html).not.toContain("<form");
diff --git a/components/home/herocard.test.tsx b/components/home/herocard.test.tsx
index 75f26a6..d782f61 100644
--- a/components/home/herocard.test.tsx
+++ b/components/home/herocard.test.tsx
@@ -37,2 +37,3 @@ const props = (
   onStop: () => {},
+  onForgot: () => {},
   ...over,
@@ -90,3 +91,3 @@ describe("HeroCardView running", () => {
     expect(classOf(out, "Dừng")).toContain("bg-accent");
-    expect(out.match(/<button/g)).toHaveLength(2);
+    expect(out.match(/<button/g)).toHaveLength(3);
   });
@@ -103,3 +104,3 @@ describe("HeroCardView running", () => {
 
-  it("other timers: one large Dừng at the right of the top row, no button row", () => {
+  it("other timers: one large Dừng at the right of the top row, no Đổi bên", () => {
     const onStop = vi.fn();
@@ -112,3 +113,3 @@ describe("HeroCardView running", () => {
     expect(out).not.toContain("grid-cols-2");
-    expect(out.match(/<button/g)).toHaveLength(1);
+    expect(out.match(/<button/g)).toHaveLength(2);
     expect(classOf(out, "Dừng")).toContain("bg-accent");
@@ -116,3 +117,2 @@ describe("HeroCardView running", () => {
     expect(classOf(out, "Dừng")).toContain("shrink-0");
-    expect(out).toMatch(/<\/button><\/div><\/section>$/);
     (byText(p, "Dừng")[0].props.onClick as () => void)();
@@ -121,2 +121,28 @@ describe("HeroCardView running", () => {
 
+  // Spec 2026-12-16 R20, R23 (T10).
+  it("every timer has Quên dừng? on its own last row, even when just started", () => {
+    for (const log of [
+      breast,
+      sleep,
+      row({ type: "pump", details: {} }),
+      row({ type: "tummy", details: {}, started_at: NOW.toISOString() }),
+    ]) {
+      const onForgot = vi.fn();
+      const p = props({ kind: "running", log }, { onForgot });
+      const out = html(p);
+      expect(out).toMatch(
+        /<button[^>]*class="[^"]*glass[^"]*min-h-11[^"]*w-full[^"]*"><svg[^>]*>.*<\/svg>Quên dừng\? Chọn số phút<\/button><\/section>$/,
+      );
+      const [button] = findElements(
+        HeroCardView(p),
+        (el) =>
+          Array.isArray(el.props.children) &&
+          el.props.children.includes("Quên dừng? Chọn số phút"),
+      );
+      expect(button.props.disabled).toBe(false);
+      (button.props.onClick as () => void)();
+      expect(onForgot.mock.calls).toEqual([[log]]);
+    }
+  });
+
   it("names every timer", () => {
@@ -199,6 +225,6 @@ describe("HeroCardView other states", () => {
     expect(disabled({ kind: "empty" })).toHaveLength(2);
-    expect(disabled({ kind: "running", log: row({}) })).toHaveLength(2);
+    expect(disabled({ kind: "running", log: row({}) })).toHaveLength(3);
     expect(
       disabled({ kind: "running", log: row({ type: "sleep", details: {} }) }),
-    ).toHaveLength(1);
+    ).toHaveLength(2);
   });
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 46159fe..2f0c92d 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -22,2 +22,4 @@ const state = vi.hoisted(() => ({
   reminder: null as Record<string, unknown> | null,
+  // The "Quên dừng?" handlers it gave to the yellow banners and the timer rows.
+  forgot: [] as [string, () => void][],
 }));
@@ -26,2 +28,3 @@ const openInstant = vi.hoisted(() => vi.fn());
 const openLate = vi.hoisted(() => vi.fn());
+const openStopAt = vi.hoisted(() => vi.fn());
 const useRangeLogs = vi.hoisted(() => vi.fn());
@@ -67,2 +70,3 @@ vi.mock("@/components/actions/QuickActions", () => ({
     openLate,
+    openStopAt,
   }),
@@ -89,2 +93,33 @@ vi.mock("./AlertBanners", async (importOriginal) => {
 });
+vi.mock("./LongTimerBanner", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./LongTimerBanner")>();
+  type Props = Parameters<typeof actual.LongTimerBanner>[0];
+  return {
+    LongTimerBanner: (props: Props) => {
+      state.forgot.push(["banner", props.onForgot]);
+      return actual.LongTimerBanner(props);
+    },
+  };
+});
+vi.mock("./HeroCard", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./HeroCard")>();
+  type Props = Parameters<typeof actual.HeroCardView>[0];
+  return {
+    HeroCardView: (props: Props) => {
+      const log = props.state.kind === "running" ? props.state.log : null;
+      if (log) state.forgot.push(["hero", () => props.onForgot(log)]);
+      return actual.HeroCardView(props);
+    },
+  };
+});
+vi.mock("./TimerRow", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./TimerRow")>();
+  type Props = Parameters<typeof actual.TimerRow>[0];
+  return {
+    TimerRow: (props: Props) => {
+      state.forgot.push(["row", props.onForgot]);
+      return actual.TimerRow(props);
+    },
+  };
+});
 vi.mock("./EpisodeHomeCards", async (importOriginal) => {
@@ -183,2 +218,3 @@ beforeEach(() => {
   state.reminder = null;
+  state.forgot = [];
   for (const mock of [
@@ -186,2 +222,3 @@ beforeEach(() => {
     openInstant,
+    openStopAt,
     startEpisode,
@@ -305,2 +342,17 @@ describe("HomeScreen with logs", () => {
 
+  // Spec 2026-12-16 R10, R20–R22 (T10).
+  it("Quên dừng? on the banner, the hero card and the timer row opens the sheet for that timer", () => {
+    loaded(DAY);
+    const opened = state.forgot.map(([place, press]) => {
+      openStopAt.mockClear();
+      press();
+      return [place, (openStopAt.mock.calls[0][0] as LogRow).id];
+    });
+    expect(opened).toEqual([
+      ["banner", "t1"],
+      ["hero", "s1"],
+      ["row", "t1"],
+    ]);
+  });
+
   it("shows the three status tiles and the Vitamin D time, not the Vitamin D button", () => {
diff --git a/components/home/longtimer.test.tsx b/components/home/longtimer.test.tsx
index 3ee02cc..9fda407 100644
--- a/components/home/longtimer.test.tsx
+++ b/components/home/longtimer.test.tsx
@@ -22,5 +22,10 @@ const tummy: LogRow = {
 describe("LongTimerBanner", () => {
-  it("is a yellow status row with a clock, the question and a Dừng button", () => {
+  it("is a yellow status row with a clock, the question and a Quên dừng? button, no Dừng", () => {
     const html = renderToStaticMarkup(
-      <LongTimerBanner log={tummy} now={NOW} busy={false} onStop={() => {}} />,
+      <LongTimerBanner
+        log={tummy}
+        now={NOW}
+        busy={false}
+        onForgot={() => {}}
+      />,
     );
@@ -32,9 +37,10 @@ describe("LongTimerBanner", () => {
     expect(html).toContain("min-h-11");
-    expect(html).toContain(">Dừng</button>");
+    expect(html).toContain(">Quên dừng?</button>");
+    expect(html).not.toContain(">Dừng</button>");
   });
 
-  it("Dừng calls onStop and is disabled while busy", () => {
-    const onStop = vi.fn();
+  it("Quên dừng? calls onForgot and is disabled while busy", () => {
+    const onForgot = vi.fn();
     const [button] = findElements(
-      LongTimerBanner({ log: tummy, now: NOW, busy: false, onStop }),
+      LongTimerBanner({ log: tummy, now: NOW, busy: false, onForgot }),
       (el) => el.type === "button",
@@ -42,5 +48,5 @@ describe("LongTimerBanner", () => {
     (button.props.onClick as () => void)();
-    expect(onStop).toHaveBeenCalledTimes(1);
+    expect(onForgot).toHaveBeenCalledTimes(1);
     const html = renderToStaticMarkup(
-      <LongTimerBanner log={tummy} now={NOW} busy onStop={onStop} />,
+      <LongTimerBanner log={tummy} now={NOW} busy onForgot={onForgot} />,
     );
diff --git a/components/home/timerrow.test.tsx b/components/home/timerrow.test.tsx
index 4e67067..58b5d92 100644
--- a/components/home/timerrow.test.tsx
+++ b/components/home/timerrow.test.tsx
@@ -32,2 +32,3 @@ describe("TimerRow", () => {
         onStop={() => {}}
+        onForgot={() => {}}
       />,
@@ -50,2 +51,3 @@ describe("TimerRow", () => {
       onStop,
+      onForgot: () => {},
     });
@@ -56,2 +58,27 @@ describe("TimerRow", () => {
   });
+
+  // Spec 2026-12-16 R21 (T10).
+  it("has Quên dừng? and Dừng side by side under the text", () => {
+    const onForgot = vi.fn();
+    const tree = TimerRow({
+      log: sleep,
+      who: "Ba",
+      now: NOW,
+      busy: true,
+      pending: false,
+      onStop: () => {},
+      onForgot,
+    });
+    const html = renderToStaticMarkup(tree);
+    expect(html).toMatch(
+      /<div class="grid grid-cols-2 gap-2"><button[^>]*glass[^>]*>Quên dừng\?<\/button><button[^>]*glass[^>]*>Dừng<\/button><\/div><\/div>$/,
+    );
+    const [forgot] = findElements(
+      tree,
+      (el) => el.props.children === "Quên dừng?",
+    );
+    expect(forgot.props.disabled).toBe(true);
+    (forgot.props.onClick as () => void)();
+    expect(onForgot).toHaveBeenCalledOnce();
+  });
 });
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run components/actions/quickactions.test.tsx components/home/herocard.test.tsx components/home/homescreen.test.tsx components/home/longtimer.test.tsx components/home/timerrow.test.tsx`
Expected: `Test Files  5 failed (5)`, `Tests  9 failed | 41 passed (50)`.

```bash
git add components/actions/quickactions.test.tsx components/home/herocard.test.tsx components/home/homescreen.test.tsx components/home/longtimer.test.tsx components/home/timerrow.test.tsx
git commit -m "test(stop): Quên dừng? on the home page" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 4)**

```diff
diff --git a/components/actions/QuickActions.tsx b/components/actions/QuickActions.tsx
index f049470..1ff2841 100644
--- a/components/actions/QuickActions.tsx
+++ b/components/actions/QuickActions.tsx
@@ -14,2 +14,3 @@ import { PumpSheet } from "@/components/home/PumpSheet";
 import { QuickEntrySheet } from "@/components/home/QuickEntrySheet";
+import { StopAtSheet } from "@/components/home/StopAtSheet";
 import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
@@ -120,2 +121,5 @@ export type QuickActionsValue = {
   openLate: () => void;
+  // Spec 2026-12-16 R10: opens "Quên dừng?" for a running timer, which keeps
+  // running until Lưu.
+  openStopAt: (log: LogRow) => void;
 };
@@ -154,2 +158,3 @@ export function QuickActionsProvider({
   const [late, setLate] = useState(false);
+  const [stopAt, setStopAt] = useState<LogRow | null>(null);
 
@@ -186,4 +191,4 @@ export function QuickActionsProvider({
 
-  function afterStop(log: LogRow) {
-    const item = stopToast(log, new Date());
+  function afterStop(log: LogRow, endedAt: Date) {
+    const item = stopToast(log, endedAt);
     if (shouldAskPumpAmounts(log, member, userId)) {
@@ -210,3 +215,3 @@ export function QuickActionsProvider({
           onSuccess: () => {
-            if (stopped) afterStop(stopped);
+            if (stopped) afterStop(stopped, new Date());
           },
@@ -216,3 +221,6 @@ export function QuickActionsProvider({
     stopTimer: (log) =>
-      stop.mutate({ id: log.id }, { onSuccess: () => afterStop(log) }),
+      stop.mutate(
+        { id: log.id },
+        { onSuccess: () => afterStop(log, new Date()) },
+      ),
     openInstant: (type, initial) => setSheet({ type, initial }),
@@ -224,2 +232,3 @@ export function QuickActionsProvider({
     openLate: () => setLate(true),
+    openStopAt: setStopAt,
   };
@@ -250,2 +259,12 @@ export function QuickActionsProvider({
       )}
+      {stopAt && (
+        <StopAtSheet
+          log={stopAt}
+          baby={baby}
+          userId={userId}
+          rows={rows}
+          onStopped={afterStop}
+          onClose={() => setStopAt(null)}
+        />
+      )}
       {pumpStopped && (
diff --git a/components/home/HeroCard.tsx b/components/home/HeroCard.tsx
index c6f313e..7395f36 100644
--- a/components/home/HeroCard.tsx
+++ b/components/home/HeroCard.tsx
@@ -75,2 +75,3 @@ export function HeroCardView({
   onStop,
+  onForgot,
   nextSide = null,
@@ -85,2 +86,4 @@ export function HeroCardView({
   onStop: (log: LogRow) => void;
+  // Spec 2026-12-16 R20: opens "Quên dừng?" for the running timer.
+  onForgot: (log: LogRow) => void;
   // Spec 2026-11-17 §5.3: which side to offer first; null shows no hint.
@@ -161,15 +164,28 @@ export function HeroCardView({
     });
-    if (breast)
-      buttons = (
-        <div className="grid grid-cols-2 gap-2.5">
-          <Button
-            variant="secondary"
-            disabled={busy}
-            onClick={() => onTimer(side === "left" ? RIGHT : LEFT)}
-          >
-            Đổi bên
-          </Button>
-          {stop}
-        </div>
-      );
+    buttons = (
+      <>
+        {breast && (
+          <div className="grid grid-cols-2 gap-2.5">
+            <Button
+              variant="secondary"
+              disabled={busy}
+              onClick={() => onTimer(side === "left" ? RIGHT : LEFT)}
+            >
+              Đổi bên
+            </Button>
+            {stop}
+          </div>
+        )}
+        <Button
+          variant="secondary"
+          size="md"
+          block
+          disabled={busy}
+          onClick={() => onForgot(log)}
+        >
+          <Icon name="clock" size={18} strokeWidth={2.2} />
+          Quên dừng? Chọn số phút
+        </Button>
+      </>
+    );
   } else if (state.kind === "overdue") {
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index a30c161..5066de2 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -103,3 +103,3 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
               busy={actions.busy}
-              onStop={() => actions.stopTimer(log)}
+              onForgot={() => actions.openStopAt(log)}
             />
@@ -133,2 +133,3 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
               onStop={actions.stopTimer}
+              onForgot={actions.openStopAt}
               nextSide={nextSide}
@@ -147,2 +148,3 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
               onStop={() => actions.stopTimer(log)}
+              onForgot={() => actions.openStopAt(log)}
             />
diff --git a/components/home/LongTimerBanner.tsx b/components/home/LongTimerBanner.tsx
index 935e613..affe32f 100644
--- a/components/home/LongTimerBanner.tsx
+++ b/components/home/LongTimerBanner.tsx
@@ -5,2 +5,4 @@ import type { LogRow } from "@/lib/supabase/rows";
 // Spec 2026-11-17 §5.1: one yellow row for each timer that ran past its limit.
+// Spec 2026-12-16 R22: such a timer was almost surely forgotten, so the button
+// asks for the real length; "Dừng" is on the timer's own card below.
 export function LongTimerBanner({
@@ -9,3 +11,3 @@ export function LongTimerBanner({
   busy,
-  onStop,
+  onForgot,
 }: {
@@ -14,3 +16,3 @@ export function LongTimerBanner({
   busy: boolean;
-  onStop: () => void;
+  onForgot: () => void;
 }) {
@@ -28,6 +30,6 @@ export function LongTimerBanner({
         disabled={busy}
-        onClick={onStop}
+        onClick={onForgot}
         className="min-h-11 shrink-0 rounded-full border border-warn px-4 text-[15px] font-semibold transition-transform duration-[120ms] active:scale-[0.97] disabled:opacity-50"
       >
-        Dừng
+        Quên dừng?
       </button>
diff --git a/components/home/TimerRow.tsx b/components/home/TimerRow.tsx
index ebe04d1..822e8c1 100644
--- a/components/home/TimerRow.tsx
+++ b/components/home/TimerRow.tsx
@@ -18,2 +18,3 @@ export function TimerRow({
   onStop,
+  onForgot,
 }: {
@@ -25,2 +26,4 @@ export function TimerRow({
   onStop: () => void;
+  // Spec 2026-12-16 R21: opens "Quên dừng?" for this timer.
+  onForgot: () => void;
 }) {
@@ -28,19 +31,31 @@ export function TimerRow({
   return (
-    <Glass radius="tile" className="flex items-center gap-3 py-2 pr-2 pl-3">
-      <span
-        className={cx(
-          "flex size-8 shrink-0 items-center justify-center rounded-full",
-          CATEGORY_CHIP[category.token],
-        )}
-      >
-        <Icon name={category.icon} size={17} strokeWidth={2.2} />
-      </span>
-      <span className="min-w-0 flex-1 text-[15px] text-ink tabular-nums">
-        {timerLabel(log)} ·{" "}
-        {formatDuration(now.getTime() - Date.parse(log.started_at))} · {who}{" "}
-        <PendingMark pending={pending} />
-      </span>
-      <Button size="md" variant="secondary" disabled={busy} onClick={onStop}>
-        Dừng
-      </Button>
+    <Glass radius="tile" className="flex flex-col gap-2 p-2.5">
+      <div className="flex items-center gap-3 px-0.5">
+        <span
+          className={cx(
+            "flex size-8 shrink-0 items-center justify-center rounded-full",
+            CATEGORY_CHIP[category.token],
+          )}
+        >
+          <Icon name={category.icon} size={17} strokeWidth={2.2} />
+        </span>
+        <span className="min-w-0 flex-1 text-[15px] text-ink tabular-nums">
+          {timerLabel(log)} ·{" "}
+          {formatDuration(now.getTime() - Date.parse(log.started_at))} · {who}{" "}
+          <PendingMark pending={pending} />
+        </span>
+      </div>
+      <div className="grid grid-cols-2 gap-2">
+        <Button
+          size="md"
+          variant="secondary"
+          disabled={busy}
+          onClick={onForgot}
+        >
+          Quên dừng?
+        </Button>
+        <Button size="md" variant="secondary" disabled={busy} onClick={onStop}>
+          Dừng
+        </Button>
+      </div>
     </Glass>
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run components/actions/quickactions.test.tsx components/home/herocard.test.tsx components/home/homescreen.test.tsx components/home/longtimer.test.tsx components/home/timerrow.test.tsx && bun run typecheck && bunx vitest run`
Expected: `Test Files  5 passed (5)`, `Tests  50 passed (50)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  230 passed (230)`, `Tests  2295 passed (2295)`.

```bash
git add components/actions/QuickActions.tsx components/home/HeroCard.tsx components/home/HomeScreen.tsx components/home/LongTimerBanner.tsx components/home/TimerRow.tsx
git commit -m "feat(stop): Quên dừng? on the home page" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Kết quả thực thi

2026-12-16, trên `feat/kim-bun-quen-dung`. Bốn commit: `ea0ae46`, `0202623`, `58fc49a`, `b363fe0`.

- Mọi số đỏ và xanh đúng như `Expected`; cuối plan 230 file, 2295 test, typecheck sạch.
