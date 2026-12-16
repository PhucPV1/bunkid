# Kim Bun — Quên dừng và sửa số phút, plan A: luật tính giờ và lệnh dừng Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-16-kim-bun-quen-dung-design.md`

**Status:** approved 2026-12-16

**Goal:** Có luật thuần tính giờ kết thúc từ "bú được bao lâu" hoặc "xong bao lâu trước", và lệnh dừng đồng hồ ở đúng giờ đó, đều có test.

**Architecture:** `lib/rules/timerMinutes.ts` giữ mốc chip và chữ số phút, dùng chung với plan C. `lib/rules/stopTime.ts` giữ mọi phép tính của bảng: câu trả lời là "số phút" hoặc "cách đây", số còn lại suy ra từ giờ bắt đầu. `stopTimerAt` trong `lib/data/logs.ts` là phần không có hook của `useStopTimer`, để test được.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Tạo nhánh `feat/kim-bun-quen-dung` từ `main` @ `761ec58` (Task 1 Step 0). Baseline: `Test Files  226 passed (226)`, `Tests  2252 passed (2252)`.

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
    on' docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-a.md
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
| Task 1 | R1, R2, R3, R4, R5, R41; tests T1–T6 |
| Task 2 | R38; test T9 |
| Not in this plan | R6–R23, R37, R39, R40, R42; T7, T8, T10 — plan B |
| Not in this plan | R24–R33, R43; T11–T13 — plan C |
| Not in this plan | R34–R36, R44; T14, T15; M1–M3 — plan D |

## Spec Deviations

None.

## Contracts with Other Plans

**Consumes:** không có.

**Produces:** cho plan B: mọi export của `lib/rules/stopTime.ts`, `TimerType`, và `useStopTimer().mutate({ id, endedAt? })`. Cho plan C: `TimerType`, `MINUTE_MS`, `LENGTH_CHIPS`, `minutesText`. Chữ ký ghi ở Interfaces của từng task.

---

### Task 1: Luật tính giờ dừng và chip số phút (spec §5.1)

**Files:**

- Create: `lib/rules/stopTime.ts`, `lib/rules/timerMinutes.ts`
- Test: `lib/rules/stopTime.test.ts`, `lib/rules/timerMinutes.test.ts`

**Interfaces:**

- Consumes: từ `main`: `DURATION_CHIPS`, `AGO_CHIPS`, `agoChipLabel` (`lib/rules/lateEntry.ts`), `formatMinutes` (`lib/rules/hero.ts`), `formatVnTime`, `vnDateString` (`lib/rules/time.ts`).
- Produces: `lib/rules/timerMinutes.ts`: `TimerType` (`"breast" | "sleep" | "pump" | "tummy"`), `MINUTE_MS`, `LENGTH_CHIPS: Record<TimerType, { minutes: number; label: string }[]>`, `minutesText(minutes: number): string`. `lib/rules/stopTime.ts`: `StopAnswer = { by: "length" | "ago"; minutes: number }`, `StopShown = { length: number; ago: number }`, `MinuteChip = { minutes; label; on; disabled }`, `ranMinutes(startedAt: Date, now: Date): number`, `stopEnd(answer, startedAt, now): Date`, `stopShown(answer, startedAt, now): StopShown`, `answerInUse({ chosen, type, usual, ran }): StopAnswer | null`, `stepAnswer(shown: StopShown | null, dir: -1 | 1, ran: number): StopAnswer | null`, `lengthChips(type, shown, ran): MinuteChip[]`, `agoChips(type, shown, ran): MinuteChip[]`, `stopCard({ type, answer, startedAt, now }): { title: string; lines: string[] }`.

- [x] **Step 0: Tạo nhánh và đo baseline**

```bash
git checkout main && git checkout -b feat/kim-bun-quen-dung
```

Run: `git log -1 --format=%h && bun run typecheck && bunx vitest run`
Expected: `761ec58`; không lỗi; `Test Files  226 passed (226)`, `Tests  2252 passed (2252)`. `main` đã đi tiếp thì chạy tiếp trên `main` mới, ghi số baseline thật và cộng chênh lệch vào mọi số "cả bộ" phía sau.

- [x] **Step 1: Viết test đỏ (Patch 1)**

```diff
diff --git a/lib/rules/stopTime.test.ts b/lib/rules/stopTime.test.ts
new file mode 100644
index 0000000..b210ef8
--- /dev/null
+++ b/lib/rules/stopTime.test.ts
@@ -0,0 +1,216 @@
+import { describe, expect, it } from "vitest";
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
+} from "./stopTime";
+
+const vn = (text: string) => new Date(`${text}+07:00`);
+const START = vn("2026-12-16T14:02:37");
+// 47 minutes and 23 seconds later.
+const NOW = vn("2026-12-16T14:50:00");
+const length = (minutes: number): StopAnswer => ({ by: "length", minutes });
+const ago = (minutes: number): StopAnswer => ({ by: "ago", minutes });
+const on = (chips: MinuteChip[]) =>
+  chips.filter((chip) => chip.on).map((chip) => chip.label);
+const usable = (chips: MinuteChip[]) =>
+  chips.filter((chip) => !chip.disabled).map((chip) => chip.label);
+
+// T1.
+describe("the end and the two numbers on screen", () => {
+  it("R2: a length keeps the seconds of the start, an ago those of now", () => {
+    expect(stopEnd(length(15), START, NOW)).toEqual(vn("2026-12-16T14:17:37"));
+    expect(stopEnd(ago(5), START, NOW)).toEqual(vn("2026-12-16T14:45:00"));
+    expect(stopEnd(ago(0), START, NOW)).toEqual(NOW);
+  });
+
+  it("R2: the end never passes now and never comes before the start", () => {
+    expect(stopEnd(length(60), START, NOW)).toEqual(NOW);
+    expect(stopEnd(ago(60), START, NOW)).toEqual(START);
+  });
+
+  it("R3: each answer gives the other number", () => {
+    expect(ranMinutes(START, NOW)).toBe(47);
+    expect(stopShown(length(15), START, NOW)).toEqual({ length: 15, ago: 32 });
+    expect(stopShown(ago(5), START, NOW)).toEqual({ length: 42, ago: 5 });
+  });
+
+  it("R3: the length shown is the length saved", () => {
+    for (const answer of [length(1), length(47), ago(0), ago(5), ago(46)]) {
+      const end = stopEnd(answer, START, NOW);
+      expect(ranMinutes(START, end)).toBe(stopShown(answer, START, NOW).length);
+    }
+  });
+
+  it("R3: while the sheet stays open the answer stands and the other moves", () => {
+    const later = new Date(NOW.getTime() + 60_000);
+    expect(stopShown(length(15), START, later)).toEqual({
+      length: 15,
+      ago: 33,
+    });
+    expect(stopShown(ago(5), START, later)).toEqual({ length: 43, ago: 5 });
+  });
+
+  it("R41: a start in the future counts as 0 minutes", () => {
+    const early = vn("2026-12-16T14:00:00");
+    expect(ranMinutes(START, early)).toBe(0);
+    expect(stopShown(ago(0), START, early)).toEqual({ length: 0, ago: 0 });
+    expect(stopEnd(ago(0), START, early)).toEqual(START);
+  });
+});
+
+// T2, T3.
+describe("chips", () => {
+  it("R5: the ago chips say dậy for sleep and xong for the rest", () => {
+    const labels = (type: "breast" | "sleep" | "pump" | "tummy") =>
+      agoChips(type, null, 47).map((chip) => chip.label);
+    const rest = ["5p trước", "10p trước", "15p trước", "30p trước"];
+    expect(labels("sleep")).toEqual(["Vừa dậy", ...rest]);
+    for (const type of ["breast", "pump", "tummy"] as const)
+      expect(labels(type)).toEqual(["Vừa xong", ...rest]);
+  });
+
+  it("R6: a chip is on when its number is the one on screen, in either row", () => {
+    const shown = (answer: StopAnswer, now = NOW) =>
+      stopShown(answer, START, now);
+    expect(on(lengthChips("breast", shown(length(15)), 47))).toEqual(["15p"]);
+    expect(on(agoChips("breast", shown(length(15)), 47))).toEqual([]);
+    // 20 minutes run: 15 minutes long is also 5 minutes ago.
+    const at20 = vn("2026-12-16T14:23:00");
+    expect(on(lengthChips("breast", shown(ago(5), at20), 20))).toEqual(["15p"]);
+    expect(on(agoChips("breast", shown(ago(5), at20), 20))).toEqual([
+      "5p trước",
+    ]);
+    expect(on(lengthChips("breast", null, 47))).toEqual([]);
+    expect(on(agoChips("breast", null, 47))).toEqual([]);
+  });
+
+  it("R7, R40: only what fits in the minutes run can be pressed", () => {
+    const at = (ran: number) => [
+      usable(lengthChips("breast", null, ran)),
+      usable(agoChips("breast", null, ran)),
+    ];
+    expect(at(0)).toEqual([[], ["Vừa xong"]]);
+    expect(at(1)).toEqual([[], ["Vừa xong"]]);
+    expect(at(5)).toEqual([["5p"], ["Vừa xong"]]);
+    expect(at(20)).toEqual([
+      ["5p", "10p", "15p", "20p"],
+      ["Vừa xong", "5p trước", "10p trước", "15p trước"],
+    ]);
+    expect(at(47)[0]).toHaveLength(5);
+    expect(at(47)[1]).toHaveLength(5);
+    expect(usable(lengthChips("sleep", null, 130))).toEqual([
+      "20p",
+      "30p",
+      "45p",
+      "1 giờ",
+      "1g30",
+      "2 giờ",
+    ]);
+  });
+});
+
+// T4.
+describe("stepAnswer", () => {
+  it("R8: steps from the length on screen and answers with a length", () => {
+    expect(stepAnswer({ length: 15, ago: 32 }, 1, 47)).toEqual(length(16));
+    expect(stepAnswer({ length: 42, ago: 5 }, -1, 47)).toEqual(length(41));
+  });
+
+  it("R8: starts from the minutes run when nothing is chosen", () => {
+    expect(stepAnswer(null, -1, 47)).toEqual(length(46));
+    expect(stepAnswer(null, 1, 47)).toBeNull();
+  });
+
+  it("R8: stops at 1 minute and at the minutes run", () => {
+    expect(stepAnswer({ length: 1, ago: 46 }, -1, 47)).toBeNull();
+    expect(stepAnswer({ length: 47, ago: 0 }, 1, 47)).toBeNull();
+    expect(stepAnswer({ length: 0, ago: 0 }, -1, 0)).toBeNull();
+    expect(stepAnswer(null, -1, 1)).toBeNull();
+    expect(stepAnswer(null, -1, 0)).toBeNull();
+  });
+});
+
+// T5.
+describe("answerInUse", () => {
+  const untouched = { chosen: null, type: "breast" as const, ran: 47 };
+  it("R9: a breast feed starts at the usual length when that fits", () => {
+    expect(answerInUse({ ...untouched, usual: 15 })).toEqual(length(15));
+    expect(answerInUse({ ...untouched, usual: 15, ran: 15 })).toEqual(
+      length(15),
+    );
+    expect(answerInUse({ ...untouched, usual: 15, ran: 8 })).toBeNull();
+    expect(answerInUse({ ...untouched, usual: null })).toBeNull();
+  });
+
+  it("R9: no other type has one", () => {
+    for (const type of ["sleep", "pump", "tummy"] as const)
+      expect(answerInUse({ ...untouched, type, usual: 15 })).toBeNull();
+  });
+
+  it("R42: a new usual length moves an untouched answer, never a touched one", () => {
+    expect(answerInUse({ ...untouched, usual: 20 })).toEqual(length(20));
+    for (const usual of [15, 20, null])
+      expect(answerInUse({ ...untouched, chosen: ago(5), usual })).toEqual(
+        ago(5),
+      );
+  });
+});
+
+// T6.
+describe("stopCard", () => {
+  const card = (
+    type: "breast" | "sleep" | "pump" | "tummy",
+    answer: StopAnswer | null,
+    startedAt = START,
+    now = NOW,
+  ) => stopCard({ type, answer, startedAt, now });
+
+  it("R15: the length, the two times and how long ago", () => {
+    expect(card("breast", length(15))).toEqual({
+      title: "Bú 15 phút",
+      lines: ["14:02 đến 14:17", "xong 32 phút trước"],
+    });
+    expect(card("pump", ago(0))).toEqual({
+      title: "Hút sữa 47 phút",
+      lines: ["14:02 đến 14:50", "Vừa xong"],
+    });
+    expect(card("tummy", ago(5)).title).toBe("Nằm sấp 42 phút");
+    expect(card("sleep", ago(0)).lines[1]).toBe("Vừa dậy");
+  });
+
+  it("R15: names the day when a time is not today's", () => {
+    const now = vn("2026-12-16T06:30:00");
+    expect(card("sleep", ago(20), vn("2026-12-15T22:40:00"), now)).toEqual({
+      title: "Ngủ 7 giờ 30 phút",
+      lines: ["22:40 hôm qua đến 06:10", "dậy 20 phút trước"],
+    });
+    expect(
+      card("sleep", length(60), vn("2026-12-14T22:40:00"), now).lines[0],
+    ).toBe("22:40 14/12 đến 23:40 14/12");
+  });
+
+  it("R16, R40: nothing chosen yet", () => {
+    expect(card("breast", null)).toEqual({
+      title: "Chọn số phút",
+      lines: ["Đã chạy 47 phút"],
+    });
+    expect(card("breast", null, NOW).lines).toEqual(["Đã chạy dưới 1 phút"]);
+  });
+
+  it("R40, R41: under a minute, and a start in the future", () => {
+    expect(card("breast", ago(0), NOW).title).toBe("Bú dưới 1 phút");
+    const future = vn("2026-12-16T14:51:00");
+    expect(card("breast", ago(0), future)).toEqual({
+      title: "Bú dưới 1 phút",
+      lines: ["14:51 đến 14:51", "Vừa xong"],
+    });
+  });
+});
diff --git a/lib/rules/timerMinutes.test.ts b/lib/rules/timerMinutes.test.ts
new file mode 100644
index 0000000..61f79b7
--- /dev/null
+++ b/lib/rules/timerMinutes.test.ts
@@ -0,0 +1,36 @@
+import { describe, expect, it } from "vitest";
+import { LENGTH_CHIPS, minutesText } from "./timerMinutes";
+
+// Spec 2026-12-16 R4 (T2).
+describe("LENGTH_CHIPS", () => {
+  it("has the chips of every timer type, in order", () => {
+    const labels = (type: keyof typeof LENGTH_CHIPS) =>
+      LENGTH_CHIPS[type].map((chip) => chip.label);
+    expect(labels("breast")).toEqual(["5p", "10p", "15p", "20p", "30p"]);
+    expect(labels("sleep")).toEqual([
+      "20p",
+      "30p",
+      "45p",
+      "1 giờ",
+      "1g30",
+      "2 giờ",
+      "3 giờ",
+    ]);
+    expect(labels("pump")).toEqual(["10p", "15p", "20p", "30p", "45p"]);
+    expect(labels("tummy")).toEqual(["3p", "5p", "10p", "15p", "20p"]);
+    expect(LENGTH_CHIPS.sleep.map((chip) => chip.minutes)).toEqual([
+      20, 30, 45, 60, 90, 120, 180,
+    ]);
+    expect(LENGTH_CHIPS.tummy.map((chip) => chip.minutes)).toEqual([
+      3, 5, 10, 15, 20,
+    ]);
+  });
+});
+
+describe("minutesText", () => {
+  it("writes 0 in words and the rest like the app does", () => {
+    expect(minutesText(0)).toBe("dưới 1 phút");
+    expect(minutesText(47)).toBe("47 phút");
+    expect(minutesText(125)).toBe("2 giờ 05 phút");
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run lib/rules/stopTime.test.ts lib/rules/timerMinutes.test.ts`
Expected: `Error: Cannot find module './stopTime'` và `'./timerMinutes'`; `Test Files  2 failed (2)`, `Tests  no tests`.

```bash
git add lib/rules/stopTime.test.ts lib/rules/timerMinutes.test.ts
git commit -m "test(stop): rules for stopping a timer at an earlier time" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 2)**

```diff
diff --git a/lib/rules/stopTime.ts b/lib/rules/stopTime.ts
new file mode 100644
index 0000000..8aa073f
--- /dev/null
+++ b/lib/rules/stopTime.ts
@@ -0,0 +1,151 @@
+import { agoChipLabel, AGO_CHIPS } from "./lateEntry";
+import { formatVnTime, vnDateString } from "./time";
+import {
+  LENGTH_CHIPS,
+  MINUTE_MS,
+  minutesText,
+  type TimerType,
+} from "./timerMinutes";
+
+// Spec 2026-12-16 §5.1: stopping a timer that should have been stopped
+// earlier. The start is known, so "how long" and "how long ago" each give the
+// other; the one the user touched last is kept (R1).
+export type StopAnswer = { by: "length" | "ago"; minutes: number };
+export type StopShown = { length: number; ago: number };
+export type MinuteChip = {
+  minutes: number;
+  label: string;
+  on: boolean;
+  disabled: boolean;
+};
+
+// E: how many whole minutes the timer has run, never below 0 (R41).
+export function ranMinutes(startedAt: Date, now: Date): number {
+  return Math.max(
+    0,
+    Math.floor((now.getTime() - startedAt.getTime()) / MINUTE_MS),
+  );
+}
+
+// R2: the end to save. Never in the future, never before the start.
+export function stopEnd(answer: StopAnswer, startedAt: Date, now: Date): Date {
+  const start = startedAt.getTime();
+  const end =
+    answer.by === "length"
+      ? Math.min(start + answer.minutes * MINUTE_MS, now.getTime())
+      : now.getTime() - answer.minutes * MINUTE_MS;
+  return new Date(Math.max(start, end));
+}
+
+// R3: the two numbers on screen. They always add up to the minutes run.
+export function stopShown(
+  answer: StopAnswer,
+  startedAt: Date,
+  now: Date,
+): StopShown {
+  const ran = ranMinutes(startedAt, now);
+  const minutes = Math.min(answer.minutes, ran);
+  return answer.by === "length"
+    ? { length: minutes, ago: ran - minutes }
+    : { length: ran - minutes, ago: minutes };
+}
+
+// R9, R42: the answer in use. What the user touched stands; until then a
+// breast feed has the usual length, when that fits in the minutes run.
+export function answerInUse(input: {
+  chosen: StopAnswer | null;
+  type: TimerType;
+  // What the baby usually takes at the breast (usualBreastMinutes).
+  usual: number | null;
+  ran: number;
+}): StopAnswer | null {
+  const { chosen, type, usual, ran } = input;
+  if (chosen) return chosen;
+  return type === "breast" && usual !== null && usual <= ran
+    ? { by: "length", minutes: usual }
+    : null;
+}
+
+// R8: one press of − or +. Null when there is nowhere to go.
+export function stepAnswer(
+  shown: StopShown | null,
+  dir: -1 | 1,
+  ran: number,
+): StopAnswer | null {
+  const base = shown ? shown.length : ran;
+  if (dir === -1 ? base <= 1 : base >= ran) return null;
+  return { by: "length", minutes: base + dir };
+}
+
+// R4, R6, R7.
+export function lengthChips(
+  type: TimerType,
+  shown: StopShown | null,
+  ran: number,
+): MinuteChip[] {
+  return LENGTH_CHIPS[type].map((chip) => ({
+    ...chip,
+    on: shown?.length === chip.minutes,
+    disabled: chip.minutes > ran,
+  }));
+}
+
+// R5, R6, R7.
+export function agoChips(
+  type: TimerType,
+  shown: StopShown | null,
+  ran: number,
+): MinuteChip[] {
+  return AGO_CHIPS.map((minutes) => ({
+    minutes,
+    label: agoChipLabel(minutes, type === "sleep" ? "sleep" : "breast", "done"),
+    on: shown?.ago === minutes,
+    disabled: minutes !== 0 && minutes >= ran,
+  }));
+}
+
+const DAY_MS = 24 * 3_600_000;
+
+// R15: a time of day, with the day when it is not today.
+function dayTime(at: Date, now: Date): string {
+  const time = formatVnTime(at);
+  const day = vnDateString(at);
+  if (day === vnDateString(now)) return time;
+  if (day === vnDateString(new Date(now.getTime() - DAY_MS)))
+    return `${time} hôm qua`;
+  return `${time} ${day.slice(8, 10)}/${day.slice(5, 7)}`;
+}
+
+const DID: Record<TimerType, string> = {
+  breast: "Bú",
+  sleep: "Ngủ",
+  pump: "Hút sữa",
+  tummy: "Nằm sấp",
+};
+
+// R15, R16: the text of the result card.
+export function stopCard(input: {
+  type: TimerType;
+  answer: StopAnswer | null;
+  startedAt: Date;
+  now: Date;
+}): { title: string; lines: string[] } {
+  const { type, answer, startedAt, now } = input;
+  if (!answer)
+    return {
+      title: "Chọn số phút",
+      lines: [`Đã chạy ${minutesText(ranMinutes(startedAt, now))}`],
+    };
+  const { length, ago } = stopShown(answer, startedAt, now);
+  const end = stopEnd(answer, startedAt, now);
+  const woke = type === "sleep";
+  return {
+    title: `${DID[type]} ${minutesText(length)}`,
+    lines: [
+      `${dayTime(startedAt, now)} đến ${dayTime(end, now)}`,
+      ago === 0
+        ? agoChipLabel(0, woke ? "sleep" : "breast", "done")
+        : `${woke ? "dậy" : "xong"} ${minutesText(ago)} trước`,
+    ],
+  };
+}
diff --git a/lib/rules/timerMinutes.ts b/lib/rules/timerMinutes.ts
new file mode 100644
index 0000000..3ea557e
--- /dev/null
+++ b/lib/rules/timerMinutes.ts
@@ -0,0 +1,26 @@
+import { DURATION_CHIPS } from "./lateEntry";
+import { formatMinutes } from "./hero";
+import type { LogType } from "./logDetails";
+
+// Spec 2026-12-16: choosing how long a timed log lasted, shared by the
+// "Quên dừng?" sheet and the "Bản ghi" sheet.
+export type TimerType = Extract<LogType, "breast" | "sleep" | "pump" | "tummy">;
+
+export const MINUTE_MS = 60_000;
+
+const chip = (minutes: number) => ({ minutes, label: `${minutes}p` });
+
+// R4: the length chips, in minutes. Breast and sleep are the ones of "Ghi sau".
+export const LENGTH_CHIPS: Record<
+  TimerType,
+  { minutes: number; label: string }[]
+> = {
+  ...DURATION_CHIPS,
+  pump: [10, 15, 20, 30, 45].map(chip),
+  tummy: [3, 5, 10, 15, 20].map(chip),
+};
+
+// §3.2: every length on screen; 0 has its own words.
+export function minutesText(minutes: number): string {
+  return minutes === 0 ? "dưới 1 phút" : formatMinutes(minutes);
+}
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run lib/rules/stopTime.test.ts lib/rules/timerMinutes.test.ts && bun run typecheck && bunx vitest run`
Expected: `Test Files  2 passed (2)`, `Tests  21 passed (21)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  228 passed (228)`, `Tests  2273 passed (2273)`.

```bash
git add lib/rules/stopTime.ts lib/rules/timerMinutes.ts
git commit -m "feat(stop): rules for stopping a timer at an earlier time" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 2: Dừng đồng hồ ở giờ đã chọn (spec R18, R38)

**Files:**

- Modify: `components/actions/QuickActions.tsx`, `lib/data/logs.ts`
- Test: `lib/data/stopTimer.test.ts`, `lib/rules/undo.test.ts`

**Interfaces:**

- Consumes: từ `main`: `enqueueLogChange` (`lib/data/outbox.ts`), op `stop`.
- Produces: `stopTimerAt(queryClient: QueryClient, input: { id: string; babyId: string; userId: string; endedAt?: Date }): Promise<void>`; `useStopTimer(babyId, userId)` nay có `mutate({ id: string; endedAt?: Date })` thay cho `mutate(id)`. Không có `endedAt` thì lấy giờ lúc gọi.

- [x] **Step 1: Viết test đỏ (Patch 3)**

```diff
diff --git a/lib/data/stopTimer.test.ts b/lib/data/stopTimer.test.ts
new file mode 100644
index 0000000..e940031
--- /dev/null
+++ b/lib/data/stopTimer.test.ts
@@ -0,0 +1,54 @@
+import type { QueryClient } from "@tanstack/react-query";
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+import { stopTimerAt } from "./logs";
+
+const enqueueLogChange = vi.hoisted(() => vi.fn());
+vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
+vi.mock("./outbox", () => ({ enqueueLogChange, withPending: vi.fn() }));
+
+const queryClient = {} as QueryClient;
+const timer = { id: "t1", babyId: "b1", userId: "u1" };
+const NOW = new Date("2026-12-16T07:50:00.000Z");
+
+beforeEach(() => {
+  vi.useFakeTimers();
+  vi.setSystemTime(NOW);
+  enqueueLogChange.mockReset();
+});
+afterEach(() => {
+  vi.useRealTimers();
+});
+
+// Spec 2026-12-16 R18, R38 (T9).
+describe("stopTimerAt", () => {
+  it("queues a stop at the chosen time, to the second", async () => {
+    await stopTimerAt(queryClient, {
+      ...timer,
+      endedAt: new Date("2026-12-16T07:17:37.000Z"),
+    });
+    expect(enqueueLogChange.mock.calls).toEqual([
+      [
+        queryClient,
+        {
+          op: "stop",
+          rowId: "t1",
+          babyId: "b1",
+          userId: "u1",
+          row: { ended_at: "2026-12-16T07:17:37.000Z" },
+        },
+      ],
+    ]);
+  });
+
+  it("queues a stop at the press when no time is given", async () => {
+    await stopTimerAt(queryClient, timer);
+    expect(enqueueLogChange.mock.calls[0][1].row).toEqual({
+      ended_at: "2026-12-16T07:50:00.000Z",
+    });
+  });
+
+  it("passes a refused write on to the caller", async () => {
+    enqueueLogChange.mockRejectedValue(new Error("đầy bộ nhớ"));
+    await expect(stopTimerAt(queryClient, timer)).rejects.toThrow("đầy bộ nhớ");
+  });
+});
diff --git a/lib/rules/undo.test.ts b/lib/rules/undo.test.ts
index a8b5f86..b5978fb 100644
--- a/lib/rules/undo.test.ts
+++ b/lib/rules/undo.test.ts
@@ -125,2 +125,9 @@ describe("undo toasts", () => {
 
+  it("spec 2026-12-16 R19: a timer stopped at an earlier time says that length and time", () => {
+    expect(stopToast(breastLog, new Date("2026-11-14T04:53:00.000Z"))).toEqual({
+      message: "Đã ghi Bú trái · 5 phút lúc 11:53",
+      undo: { kind: "resume", log: breastLog },
+    });
+  });
+
   it("resuming clears ended_at and keeps everything else", () => {
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run lib/data/stopTimer.test.ts lib/rules/undo.test.ts`
Expected: `Test Files  1 failed | 1 passed (2)`, `Tests  3 failed | 12 passed (15)`; ba test của `stopTimerAt` đỏ vì `stopTimerAt is not a function`. Test mới trong `undo.test.ts` xanh ngay từ đầu: nó giữ `stopToast` sẵn có (R19) đúng với một giờ dừng sớm hơn.

```bash
git add lib/data/stopTimer.test.ts lib/rules/undo.test.ts
git commit -m "test(stop): stop a timer at a chosen time" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 4)**

```diff
diff --git a/components/actions/QuickActions.tsx b/components/actions/QuickActions.tsx
index 81075e0..f049470 100644
--- a/components/actions/QuickActions.tsx
+++ b/components/actions/QuickActions.tsx
@@ -216,3 +216,3 @@ export function QuickActionsProvider({
     stopTimer: (log) =>
-      stop.mutate(log.id, { onSuccess: () => afterStop(log) }),
+      stop.mutate({ id: log.id }, { onSuccess: () => afterStop(log) }),
     openInstant: (type, initial) => setSheet({ type, initial }),
diff --git a/lib/data/logs.ts b/lib/data/logs.ts
index e04a22f..14efae5 100644
--- a/lib/data/logs.ts
+++ b/lib/data/logs.ts
@@ -7,2 +7,3 @@ import {
   useQueryClient,
+  type QueryClient,
 } from "@tanstack/react-query";
@@ -132,2 +133,17 @@ export function useTimerPress(babyId: string, userId: string) {
 
+// Spec 2026-12-16 R18: stops a timer at the time the user chose, or now. Op
+// "stop" calls the stop_timer function, so anyone in the family may do it.
+export async function stopTimerAt(
+  queryClient: QueryClient,
+  input: { id: string; babyId: string; userId: string; endedAt?: Date },
+): Promise<void> {
+  await enqueueLogChange(queryClient, {
+    op: "stop",
+    rowId: input.id,
+    babyId: input.babyId,
+    userId: input.userId,
+    row: { ended_at: (input.endedAt ?? new Date()).toISOString() },
+  });
+}
+
 export function useStopTimer(babyId: string, userId: string) {
@@ -136,10 +152,4 @@ export function useStopTimer(babyId: string, userId: string) {
     networkMode: "always",
-    mutationFn: (id: string) =>
-      enqueueLogChange(queryClient, {
-        op: "stop",
-        rowId: id,
-        babyId,
-        userId,
-        row: { ended_at: new Date().toISOString() },
-      }),
+    mutationFn: (input: { id: string; endedAt?: Date }) =>
+      stopTimerAt(queryClient, { ...input, babyId, userId }),
   });
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run lib/data/stopTimer.test.ts lib/rules/undo.test.ts && bun run typecheck && bunx vitest run`
Expected: `Test Files  2 passed (2)`, `Tests  15 passed (15)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  229 passed (229)`, `Tests  2277 passed (2277)`.

```bash
git add components/actions/QuickActions.tsx lib/data/logs.ts
git commit -m "feat(stop): stop a timer at a chosen time" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Kết quả thực thi

2026-12-16, trên `feat/kim-bun-quen-dung` từ `761ec58`. Bốn commit: `22a96be`, `0726577`, `807e962`, `8a98647`.

- Baseline 226 file, 2252 test. Mọi số đỏ và xanh đúng như `Expected`; cuối plan 229 file, 2277 test, typecheck sạch.
