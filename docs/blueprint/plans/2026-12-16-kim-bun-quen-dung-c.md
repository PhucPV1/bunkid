# Kim Bun — Quên dừng và sửa số phút, plan C: số phút trong sheet Bản ghi Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-16-kim-bun-quen-dung-design.md`

**Status:** approved 2026-12-16

**Goal:** Trong sheet "Bản ghi" và "Ghi bù", số phút của bốn loại bấm giờ chọn được bằng chip hoặc − +, ô Kết thúc tự khớp, và giờ không sửa thì giữ nguyên tới mili giây.

**Architecture:** `lib/rules/editTimes.ts` giữ chữ của hai ô và hai giờ thật sẽ lưu, kèm số phút người dùng đã chọn; mọi thao tác là một hàm thuần. `MinutesField` vẽ câu hỏi, chip và hàng − +, không gọi hook. `LogEditSheet` giữ `EditTimes` bằng state kèm ref, `buildLogPatch` nhận thẳng hai giờ đó thay vì đọc lại chữ trong ô.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-quen-dung`, chạy tiếp sau 8 commit của plan A và B. Baseline: `Test Files  230 passed (230)`, `Tests  2295 passed (2295)`.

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
    on' docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-c.md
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
| Task 1 | R28, R29; test T11 |
| Task 2 | R24, R25, R26, R27, R30, R31, R32, R33, R43; tests T12 (phần tính giờ nằm ở Task 1), T13 |
| Not in this plan | R1–R5, R38, R41; T1–T6, T9 — plan A (đã xong) |
| Not in this plan | R6–R23, R37, R39, R40, R42; T7, T8, T10 — plan B (đã xong) |
| Not in this plan | R34–R36, R44; T14, T15; M1–M3 — plan D |

## Spec Deviations

None.

## Contracts with Other Plans

**Consumes:** từ plan A: `TimerType`, `MINUTE_MS`, `LENGTH_CHIPS`, `minutesText`. Từ plan B: `GridChip`.

**Produces:** cho plan D: `LogEditSheet` với props như cũ.

---

### Task 1: Luật hai ô giờ và số phút (spec R25–R31)

**Files:**

- Create: `lib/rules/editTimes.ts`
- Test: `lib/rules/editTimes.test.ts`

**Interfaces:**

- Consumes: plan A: `MINUTE_MS`, `minutesText`. Từ `main`: `fromVnLocalInput`, `toVnLocalInput`.
- Produces: `lib/rules/editTimes.ts`: `EditTimes = { startText: string; endText: string; start: Date; end: Date | null; chosen: number | null }`, `EditEvent = { kind: "start" | "end"; text: string } | { kind: "minutes"; minutes: number }`, `EditLength = { kind: "minutes"; minutes } | { kind: "running"; ran } | { kind: "unknown" }`, `EDIT_MINUTES`, `openTimes(log: { started_at; ended_at } | null, now: Date): EditTimes`, `editTimes(times, event): EditTimes`, `editLength(times, allowOpenEnd: boolean, now: Date): EditLength`, `editLengthText(length): string`, `stepMinutes(length, dir: -1 | 1): number | null`, `sameTimes(a, b): boolean`. `start` là Invalid Date khi ô Bắt đầu không hợp lệ; `end` là `null` khi ô Kết thúc trống.

- [x] **Step 1: Viết test đỏ (Patch 1)**

```diff
diff --git a/lib/rules/editTimes.test.ts b/lib/rules/editTimes.test.ts
new file mode 100644
index 0000000..9dfed1a
--- /dev/null
+++ b/lib/rules/editTimes.test.ts
@@ -0,0 +1,166 @@
+import { describe, expect, it } from "vitest";
+import {
+  editLength,
+  editLengthText,
+  editTimes,
+  openTimes,
+  sameTimes,
+  stepMinutes,
+  type EditEvent,
+  type EditTimes,
+} from "./editTimes";
+
+const vn = (text: string) => new Date(`${text}+07:00`);
+const NOW = vn("2026-12-16T15:00:20");
+const day = (time: string) => `2026-12-16T${time}`;
+const log = (start: string, end: string | null) => ({
+  started_at: vn(day(start)).toISOString(),
+  ended_at: end === null ? null : vn(day(end)).toISOString(),
+});
+// 14 minutes 28.4 seconds long; the fields read 14:02 and 14:17.
+const OPENED = openTimes(log("14:02:37.100", "14:17:05.500"), NOW);
+const RUNNING = openTimes(log("14:02:37", null), NOW);
+const run = (times: EditTimes, ...events: EditEvent[]) =>
+  events.reduce(editTimes, times);
+const start = (time: string): EditEvent => ({
+  kind: "start",
+  text: time && day(time),
+});
+const end = (time: string): EditEvent => ({
+  kind: "end",
+  text: time && day(time),
+});
+const minutes = (n: number): EditEvent => ({ kind: "minutes", minutes: n });
+const text = (times: EditTimes, open = false) =>
+  editLengthText(editLength(times, open, NOW));
+
+// T12.
+describe("the times to save", () => {
+  it("R30: an untouched log keeps its exact times", () => {
+    expect(OPENED.startText).toBe("2026-12-16T14:02");
+    expect(OPENED.endText).toBe("2026-12-16T14:17");
+    expect(OPENED.start).toEqual(vn(day("14:02:37.100")));
+    expect(OPENED.end).toEqual(vn(day("14:17:05.500")));
+  });
+
+  it("R25: an untouched log shows its real length, not the fields' difference", () => {
+    expect(text(OPENED)).toBe("14 phút");
+  });
+
+  it("R30: a chosen length counts from the exact start", () => {
+    const times = run(OPENED, minutes(15));
+    expect(times.end).toEqual(vn(day("14:17:37.100")));
+    expect(times.endText).toBe("2026-12-16T14:17");
+    expect(text(times)).toBe("15 phút");
+    expect(sameTimes(OPENED, times)).toBe(false);
+  });
+
+  it("R30: a typed end takes the seconds of the start", () => {
+    const times = run(OPENED, end("14:17"));
+    expect(times.end).toEqual(vn(day("14:17:37.100")));
+    expect(text(times)).toBe("15 phút");
+    const same = run(OPENED, end("14:02"));
+    expect(same.end).toEqual(same.start);
+    expect(text(same)).toBe("dưới 1 phút");
+  });
+
+  it("R30: a typed start is at second 0 and leaves a typed end as it is", () => {
+    const times = run(OPENED, start("14:00"));
+    expect(times.start).toEqual(vn(day("14:00:00")));
+    expect(times.end).toEqual(OPENED.end);
+    expect(text(times)).toBe("17 phút");
+    const both = run(OPENED, end("14:20"), start("14:00"));
+    expect(both.end).toEqual(vn(day("14:20:37.100")));
+    expect(text(both)).toBe("20 phút");
+  });
+
+  it("R30: typing the same text again still counts as an edit", () => {
+    const times = run(OPENED, start("14:02"));
+    expect(times.start).toEqual(vn(day("14:02:00")));
+    expect(sameTimes(OPENED, times)).toBe(false);
+  });
+
+  it("R30: a new log starts at this minute, second 0", () => {
+    const fresh = openTimes(null, NOW);
+    expect(fresh.start).toEqual(vn(day("15:00:00")));
+    expect(fresh.end).toEqual(fresh.start);
+  });
+
+  it("R33: nothing edited, and a running log cleared again, are no change", () => {
+    expect(
+      sameTimes(OPENED, openTimes(log("14:02:37.100", "14:17:05.500"), NOW)),
+    ).toBe(true);
+    expect(sameTimes(RUNNING, run(RUNNING, minutes(10)))).toBe(false);
+    expect(sameTimes(RUNNING, run(RUNNING, minutes(10), end("")))).toBe(true);
+  });
+});
+
+// T11.
+describe("editing", () => {
+  it("R29: the end stands until a length was chosen, then it moves along", () => {
+    expect(run(OPENED, start("14:10")).end).toEqual(OPENED.end);
+    const moved = run(OPENED, minutes(10), start("13:30"));
+    expect(moved.end).toEqual(vn(day("13:40:00")));
+    expect(moved.endText).toBe("2026-12-16T13:40");
+    expect(text(moved)).toBe("10 phút");
+  });
+
+  it("R28: typing an end drops the chosen length", () => {
+    const times = run(OPENED, minutes(10), end("14:30"), start("14:00"));
+    expect(times.chosen).toBeNull();
+    expect(text(times)).toBe("30 phút");
+  });
+
+  it("R29: an empty start keeps the end and the chosen length, and applies it again", () => {
+    const empty = run(OPENED, minutes(10), start(""));
+    expect(empty.end).toEqual(vn(day("14:12:37.100")));
+    expect(empty.endText).toBe("2026-12-16T14:12");
+    expect(text(empty)).toBe("Chưa rõ");
+    expect(run(empty, start("14:05")).end).toEqual(vn(day("14:15:00")));
+    // A chip does nothing without a start (R26).
+    expect(run(empty, minutes(20))).toBe(empty);
+  });
+
+  it("R30: an end typed while the start is empty is at second 0", () => {
+    const times = run(OPENED, start(""), end("14:20"), start("14:02"));
+    expect(times.end).toEqual(vn(day("14:20:00")));
+    expect(text(times)).toBe("18 phút");
+  });
+
+  it("R25: unknown when the end is missing or before the start", () => {
+    expect(text(run(OPENED, end("")))).toBe("Chưa rõ");
+    expect(text(run(OPENED, end("14:00")))).toBe("Chưa rõ");
+  });
+
+  it("R25, R31: an empty end on a running log reads as still running", () => {
+    expect(text(RUNNING, true)).toBe("Vẫn đang chạy");
+    expect(RUNNING.end).toBeNull();
+    expect(text(run(RUNNING, start("")), true)).toBe("Chưa rõ");
+    expect(text(run(RUNNING, minutes(15)), true)).toBe("15 phút");
+  });
+});
+
+describe("stepMinutes", () => {
+  const at = (n: number) => ({ kind: "minutes" as const, minutes: n });
+  it("R27, R43: one minute at a time, from 1 to 840", () => {
+    expect(stepMinutes(at(14), 1)).toBe(15);
+    expect(stepMinutes(at(14), -1)).toBe(13);
+    expect(stepMinutes(at(0), -1)).toBeNull();
+    expect(stepMinutes(at(0), 1)).toBe(1);
+    expect(stepMinutes(at(1), -1)).toBeNull();
+    expect(stepMinutes(at(839), 1)).toBe(840);
+    expect(stepMinutes(at(840), 1)).toBeNull();
+    expect(stepMinutes(at(900), -1)).toBe(899);
+    expect(stepMinutes(at(900), 1)).toBeNull();
+  });
+
+  it("R27: a running log steps down from the minutes run; unknown does not step", () => {
+    const running = editLength(RUNNING, true, NOW);
+    expect(running).toEqual({ kind: "running", ran: 57 });
+    expect(stepMinutes(running, -1)).toBe(56);
+    expect(stepMinutes(running, 1)).toBeNull();
+    expect(stepMinutes({ kind: "running", ran: 1 }, -1)).toBeNull();
+    expect(stepMinutes({ kind: "unknown" }, -1)).toBeNull();
+    expect(stepMinutes({ kind: "unknown" }, 1)).toBeNull();
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run lib/rules/editTimes.test.ts`
Expected: `Error: Cannot find module './editTimes'`; `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add lib/rules/editTimes.test.ts
git commit -m "test(edit): the two times of the log sheet and their length" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 2)**

```diff
diff --git a/lib/rules/editTimes.ts b/lib/rules/editTimes.ts
new file mode 100644
index 0000000..e0e5221
--- /dev/null
+++ b/lib/rules/editTimes.ts
@@ -0,0 +1,129 @@
+import { fromVnLocalInput, toVnLocalInput } from "./time";
+import { MINUTE_MS, minutesText } from "./timerMinutes";
+
+// Spec 2026-12-16 §5.4: the two times of the "Bản ghi" sheet. The fields show
+// minutes; `start` and `end` are the exact times to save (R30).
+export type EditTimes = {
+  startText: string;
+  endText: string;
+  // An Invalid Date while the field holds no valid time.
+  start: Date;
+  // Null while the field is empty.
+  end: Date | null;
+  // The length the user chose, until they edit the end (R28, R29).
+  chosen: number | null;
+};
+export type EditEvent =
+  | { kind: "start"; text: string }
+  | { kind: "end"; text: string }
+  | { kind: "minutes"; minutes: number };
+export type EditLength =
+  | { kind: "minutes"; minutes: number }
+  | { kind: "running"; ran: number }
+  | { kind: "unknown" };
+
+// R27: how far − and + go.
+export const EDIT_MINUTES = { min: 1, max: 840 };
+
+const valid = (at: Date) => !Number.isNaN(at.getTime());
+
+// R30: a log keeps its exact times; a new one starts at this minute.
+export function openTimes(
+  log: { started_at: string; ended_at: string | null } | null,
+  now: Date,
+): EditTimes {
+  if (!log) {
+    const text = toVnLocalInput(now);
+    const at = fromVnLocalInput(text);
+    return { startText: text, endText: text, start: at, end: at, chosen: null };
+  }
+  const start = new Date(log.started_at);
+  const end = log.ended_at === null ? null : new Date(log.ended_at);
+  return {
+    startText: toVnLocalInput(start),
+    endText: end ? toVnLocalInput(end) : "",
+    start,
+    end,
+    chosen: null,
+  };
+}
+
+function withLength(times: EditTimes, minutes: number): EditTimes {
+  const end = new Date(times.start.getTime() + minutes * MINUTE_MS);
+  return { ...times, end, endText: toVnLocalInput(end), chosen: minutes };
+}
+
+export function editTimes(times: EditTimes, event: EditEvent): EditTimes {
+  switch (event.kind) {
+    case "start": {
+      const next = {
+        ...times,
+        startText: event.text,
+        start: fromVnLocalInput(event.text),
+      };
+      // R29: a chosen length moves the end along; otherwise the end stands.
+      return next.chosen !== null && valid(next.start)
+        ? withLength(next, next.chosen)
+        : next;
+    }
+    case "end": {
+      const typed = event.text === "" ? null : fromVnLocalInput(event.text);
+      // R30: the end takes the seconds of the start, so the length is exactly
+      // the difference between the two fields.
+      const seconds = valid(times.start)
+        ? times.start.getTime() % MINUTE_MS
+        : 0;
+      return {
+        ...times,
+        endText: event.text,
+        end: typed && new Date(typed.getTime() + seconds),
+        chosen: null,
+      };
+    }
+    case "minutes":
+      return valid(times.start) ? withLength(times, event.minutes) : times;
+  }
+}
+
+// R25: the length of the times to save, not of the text in the fields.
+export function editLength(
+  times: EditTimes,
+  allowOpenEnd: boolean,
+  now: Date,
+): EditLength {
+  const { start, end } = times;
+  if (!valid(start)) return { kind: "unknown" };
+  if (end === null)
+    return allowOpenEnd
+      ? { kind: "running", ran: minutesBetween(start, now) }
+      : { kind: "unknown" };
+  return valid(end) && end.getTime() >= start.getTime()
+    ? { kind: "minutes", minutes: minutesBetween(start, end) }
+    : { kind: "unknown" };
+}
+
+function minutesBetween(from: Date, to: Date): number {
+  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / MINUTE_MS));
+}
+
+export function editLengthText(length: EditLength): string {
+  if (length.kind === "minutes") return minutesText(length.minutes);
+  return length.kind === "running" ? "Vẫn đang chạy" : "Chưa rõ";
+}
+
+// R27: the length after one press of − or +, or null when there is none.
+export function stepMinutes(length: EditLength, dir: -1 | 1): number | null {
+  const { min, max } = EDIT_MINUTES;
+  if (length.kind === "unknown") return null;
+  if (length.kind === "running")
+    return dir === -1 && length.ran > min ? length.ran - 1 : null;
+  if (dir === -1 ? length.minutes <= min : length.minutes >= max) return null;
+  return length.minutes + dir;
+}
+
+// R33: whether closing the sheet would lose a change of the times.
+export function sameTimes(a: EditTimes, b: EditTimes): boolean {
+  const key = ({ start, end }: EditTimes) =>
+    `${start.getTime()} ${end ? end.getTime() : "open"}`;
+  return key(a) === key(b);
+}
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run lib/rules/editTimes.test.ts && bun run typecheck && bunx vitest run`
Expected: `Test Files  1 passed (1)`, `Tests  16 passed (16)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  231 passed (231)`, `Tests  2311 passed (2311)`.

```bash
git add lib/rules/editTimes.ts
git commit -m "feat(edit): the two times of the log sheet and their length" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 2: Số phút trong sheet "Bản ghi" (spec R24–R33)

**Files:**

- Create: `components/history/MinutesField.tsx`
- Modify: `components/history/LogEditSheet.tsx`, `lib/rules/logForm.ts`
- Test: `components/history/logedit.test.tsx`, `components/history/minutesfield.test.tsx`, `lib/rules/logForm.test.ts`

**Interfaces:**

- Consumes: Task 1: `editTimes.ts`. Plan A: `LENGTH_CHIPS`, `TimerType`. Plan B: `GridChip`. Từ `main`: `StepRow`.
- Produces: `components/history/MinutesField.tsx`: `MinutesField({ type, length, disabled, onMinutes, onStep })`. `buildLogPatch` nay nhận `start: Date` và `end: Date | null` thay cho hai chuỗi; Invalid Date là ô không hợp lệ, `null` là ô trống. Props của `LogEditSheet` không đổi.

- [x] **Step 1: Viết test đỏ (Patch 3)**

```diff
diff --git a/components/history/logedit.test.tsx b/components/history/logedit.test.tsx
index 5206b77..ab53334 100644
--- a/components/history/logedit.test.tsx
+++ b/components/history/logedit.test.tsx
@@ -57,2 +57,52 @@ describe("LogEditSheet", () => {
 
+  // Spec 2026-12-16 R24, R25, R31, R33 (T13).
+  it("a timed log: the length between the two times, as Gần đây counts it", () => {
+    const timed = (type: string, ended: string | null) =>
+      render({
+        log: {
+          ...diaper,
+          type,
+          details: type === "breast" ? { side: "left" } : {},
+          started_at: "2026-11-14T04:02:37.100Z",
+          ended_at: ended,
+        } as LogRow,
+      });
+    const questions = {
+      breast: "Bú bao lâu?",
+      sleep: "Ngủ bao lâu?",
+      pump: "Hút bao lâu?",
+      tummy: "Nằm sấp bao lâu?",
+    };
+    for (const [type, question] of Object.entries(questions)) {
+      const html = timed(type, "2026-11-14T04:17:05.500Z");
+      const at = [
+        ">Bắt đầu</span>",
+        'value="2026-11-14T11:02"',
+        `>${question}</span>`,
+        ">14 phút</span>",
+        ">Kết thúc</span>",
+        'value="2026-11-14T11:17"',
+      ].map((text) => html.indexOf(text));
+      expect(at.every((index) => index >= 0)).toBe(true);
+      expect([...at].sort((a, b) => a - b)).toEqual(at);
+      expect(html).not.toContain("Để trống nếu vẫn đang chạy.");
+    }
+    const running = timed("sleep", null);
+    expect(running).toContain(">Vẫn đang chạy</span>");
+    expect(running).toContain("Để trống nếu vẫn đang chạy.");
+  });
+
+  it("no length for a log without a timer, or when only looking", () => {
+    expect(render({ log: diaper })).not.toContain("bao lâu?");
+    const breast = {
+      ...diaper,
+      type: "breast",
+      details: { side: "left" },
+    } as LogRow;
+    expect(render({ log: breast })).toContain("Bú bao lâu?");
+    expect(render({ log: breast, canModify: false })).not.toContain("bao lâu?");
+    // Ghi bù opens at this minute, 0 minutes long.
+    expect(render({})).toContain(">dưới 1 phút</span>");
+  });
+
   it("own log: description, switches for the diaper, Lưu and Xóa bản ghi", () => {
diff --git a/components/history/minutesfield.test.tsx b/components/history/minutesfield.test.tsx
new file mode 100644
index 0000000..2089512
--- /dev/null
+++ b/components/history/minutesfield.test.tsx
@@ -0,0 +1,79 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { GridChip } from "@/components/quick/GridChip";
+import { StepRow, type StepSide } from "@/components/quick/StepRow";
+import { findElements } from "@/components/ui/testTree";
+import type { EditLength } from "@/lib/rules/editTimes";
+import { MinutesField } from "./MinutesField";
+
+const field = (
+  length: EditLength,
+  over: Partial<Parameters<typeof MinutesField>[0]> = {},
+) =>
+  MinutesField({
+    type: "breast",
+    length,
+    disabled: false,
+    onMinutes: () => {},
+    onStep: () => true,
+    ...over,
+  });
+const minutes = (n: number): EditLength => ({ kind: "minutes", minutes: n });
+const chips = (tree: ReturnType<typeof field>) =>
+  findElements(tree, (el) => el.type === GridChip).map((el) => el.props);
+const steps = (tree: ReturnType<typeof field>) =>
+  findElements(tree, (el) => el.type === StepRow)[0].props as unknown as {
+    minus: StepSide;
+    plus: StepSide;
+  };
+
+// Spec 2026-12-16 R24–R27, R43.
+describe("MinutesField", () => {
+  it("asks in the words of each type and shows its chips", () => {
+    const html = (type: "breast" | "sleep" | "pump" | "tummy") =>
+      renderToStaticMarkup(field(minutes(14), { type }));
+    expect(html("breast")).toContain(">Bú bao lâu?</span>");
+    expect(html("breast")).toContain(
+      'aria-label="Bú bao lâu?" class="grid gap-1.5 grid-cols-5"',
+    );
+    expect(html("sleep")).toContain(">Ngủ bao lâu?</span>");
+    expect(html("sleep")).toContain("grid-cols-4");
+    expect(html("pump")).toContain(">Hút bao lâu?</span>");
+    expect(html("tummy")).toContain(">Nằm sấp bao lâu?</span>");
+    expect(html("tummy")).toContain(">3p</button>");
+  });
+
+  it("lights the chip of the length and writes the length between − and +", () => {
+    const on = (length: EditLength) =>
+      chips(field(length))
+        .filter((chip) => chip.on)
+        .map((chip) => chip.label);
+    expect(on(minutes(15))).toEqual(["15p"]);
+    expect(on(minutes(14))).toEqual([]);
+    expect(on({ kind: "running", ran: 15 })).toEqual([]);
+    const html = (length: EditLength) => renderToStaticMarkup(field(length));
+    expect(html(minutes(14))).toContain(">14 phút</span>");
+    expect(html(minutes(0))).toContain(">dưới 1 phút</span>");
+    expect(html({ kind: "running", ran: 57 })).toContain(
+      ">Vẫn đang chạy</span>",
+    );
+    expect(html({ kind: "unknown" })).toContain(">Chưa rõ</span>");
+  });
+
+  it("passes chips and steps on, and turns off what cannot be pressed", () => {
+    const onMinutes = vi.fn();
+    const onStep = vi.fn(() => false);
+    const tree = field(minutes(1), { onMinutes, onStep });
+    (chips(tree)[2].onClick as () => void)();
+    expect(onMinutes).toHaveBeenCalledWith(15);
+    const { minus, plus } = steps(tree);
+    expect([minus.label, minus.disabled]).toEqual(["Bớt 1 phút", true]);
+    expect([plus.label, plus.disabled]).toEqual(["Thêm 1 phút", false]);
+    expect(minus.onStep()).toBe(false);
+    plus.onStep();
+    expect(onStep.mock.calls).toEqual([[-1], [1]]);
+    const off = field({ kind: "unknown" }, { disabled: true });
+    expect(chips(off).every((chip) => chip.disabled)).toBe(true);
+    expect(steps(off).minus.disabled && steps(off).plus.disabled).toBe(true);
+  });
+});
diff --git a/lib/rules/logForm.test.ts b/lib/rules/logForm.test.ts
index 1fe924d..ee41015 100644
--- a/lib/rules/logForm.test.ts
+++ b/lib/rules/logForm.test.ts
@@ -13,2 +13,3 @@ import { QUICK_FIELDS } from "./quickEntry";
 const now = new Date("2026-11-14T03:00:00Z"); // 10:00 on 14/11 in VN
+const vn = (text: string) => new Date(`${text}:00+07:00`);
 const base = {
@@ -63,4 +64,4 @@ describe("logForm", () => {
       values: { celsius: "37,8", method: "nach" },
-      start: "2026-11-14T08:30",
-      end: "",
+      start: vn("2026-11-14T08:30"),
+      end: null,
       note: "  sau khi tắm  ",
@@ -82,4 +83,4 @@ describe("logForm", () => {
       type: "sleep" as const,
-      start: "2026-11-14T07:00",
-      end: "",
+      start: vn("2026-11-14T07:00"),
+      end: null,
     };
@@ -98,4 +99,4 @@ describe("logForm", () => {
         ...sleep,
-        start: "2026-11-14T07:00",
-        end: "2026-11-14T06:59",
+        start: vn("2026-11-14T07:00"),
+        end: vn("2026-11-14T06:59"),
       }),
@@ -105,4 +106,4 @@ describe("logForm", () => {
         ...sleep,
-        start: "2026-11-14T10:02",
-        end: "2026-11-14T10:03",
+        start: vn("2026-11-14T10:02"),
+        end: vn("2026-11-14T10:03"),
       }),
@@ -112,7 +113,7 @@ describe("logForm", () => {
         ...sleep,
-        start: "2026-11-14T09:00",
-        end: "2026-11-14T10:05",
+        start: vn("2026-11-14T09:00"),
+        end: vn("2026-11-14T10:05"),
       }),
     ).toEqual({ ok: false, message: "Giờ kết thúc không được ở tương lai" });
-    expect(buildLogPatch({ ...sleep, start: "", end: "" })).toEqual({
+    expect(buildLogPatch({ ...sleep, start: vn(""), end: null })).toEqual({
       ok: false,
@@ -122,2 +123,23 @@ describe("logForm", () => {
 
+  it("spec 2026-12-16 R30, R32: saves the exact times, and checks those", () => {
+    const at = (time: string) => new Date(`2026-11-14T${time}Z`);
+    const sleep = { ...base, type: "sleep" as const };
+    const start = at("01:02:37.100");
+    const built = buildLogPatch({ ...sleep, start, end: at("01:17:05.500") });
+    expect(built.ok && [built.patch.started_at, built.patch.ended_at]).toEqual([
+      "2026-11-14T01:02:37.100Z",
+      "2026-11-14T01:17:05.500Z",
+    ]);
+    expect(buildLogPatch({ ...sleep, start, end: start }).ok).toBe(true);
+    expect(buildLogPatch({ ...sleep, start, end: at("01:02:37.099") })).toEqual(
+      { ok: false, message: "Giờ kết thúc phải sau giờ bắt đầu" },
+    );
+    expect(buildLogPatch({ ...sleep, start, end: at("03:01:00.000") }).ok).toBe(
+      true,
+    );
+    expect(buildLogPatch({ ...sleep, start, end: at("03:01:00.001") })).toEqual(
+      { ok: false, message: "Giờ kết thúc không được ở tương lai" },
+    );
+  });
+
   it("buildLogPatch limits notes to 500 characters and validates details first", () => {
@@ -127,4 +149,4 @@ describe("logForm", () => {
         type: "sleep",
-        start: "2026-11-14T07:00",
-        end: "2026-11-14T08:00",
+        start: vn("2026-11-14T07:00"),
+        end: vn("2026-11-14T08:00"),
         note: "a".repeat(501),
@@ -137,4 +159,4 @@ describe("logForm", () => {
         values: { ml: "", milk: "formula" },
-        start: "2026-11-14T07:00",
-        end: "",
+        start: vn("2026-11-14T07:00"),
+        end: null,
       }),
@@ -191,4 +213,4 @@ describe("logForm", () => {
         values: { codes: "cough", note: " Ho về đêm " },
-        start: "2026-11-14T08:30",
-        end: "",
+        start: vn("2026-11-14T08:30"),
+        end: null,
         note: "gõ lúc còn chọn loại khác",
@@ -215,4 +237,4 @@ describe("logForm", () => {
         values: { text: " Bé cười nhiều " },
-        start: "2026-11-14T08:30",
-        end: "",
+        start: vn("2026-11-14T08:30"),
+        end: null,
         note: "gõ lúc còn chọn loại khác",
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run components/history/logedit.test.tsx components/history/minutesfield.test.tsx lib/rules/logForm.test.ts`
Expected: `Test Files  3 failed (3)`, `Tests  4 failed | 19 passed (23)`; `minutesfield.test.tsx` không nạp được vì `Cannot find module './MinutesField'`. Các test cũ của `logForm.test.ts` chỉ đổi cách đưa giờ vào, câu lỗi mong đợi giữ nguyên (R32).

```bash
git add components/history/logedit.test.tsx components/history/minutesfield.test.tsx lib/rules/logForm.test.ts
git commit -m "test(edit): choose the length in the log sheet" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 4)**

```diff
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index c861754..34763f7 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -2,3 +2,3 @@
 
-import { useId, useState, type FormEvent } from "react";
+import { useId, useRef, useState, type FormEvent } from "react";
 import { FieldList } from "@/components/quick/FieldList";
@@ -11,2 +11,10 @@ import { medicineWarnings } from "@/lib/rules/alerts";
 import { describeLog } from "@/lib/rules/describeLog";
+import {
+  editLength,
+  editTimes,
+  openTimes,
+  sameTimes,
+  stepMinutes,
+  type EditEvent,
+} from "@/lib/rules/editTimes";
 import { isTimerType, type LogType } from "@/lib/rules/logDetails";
@@ -21,9 +29,7 @@ import {
 import type { QuickValues } from "@/lib/rules/quickEntry";
-import {
-  formatVnTime,
-  fromVnLocalInput,
-  toVnLocalInput,
-} from "@/lib/rules/time";
+import { formatVnTime } from "@/lib/rules/time";
+import type { TimerType } from "@/lib/rules/timerMinutes";
 import type { LogRow } from "@/lib/supabase/rows";
 import { categoryOf } from "@/lib/ui/categories";
+import { MinutesField } from "./MinutesField";
 
@@ -58,9 +64,5 @@ export function LogEditSheet({
   );
-  const [start, setStart] = useState(() =>
-    toVnLocalInput(log ? new Date(log.started_at) : new Date()),
-  );
-  const [end, setEnd] = useState(() => {
-    if (!log) return toVnLocalInput(new Date());
-    return log.ended_at ? toVnLocalInput(new Date(log.ended_at)) : "";
-  });
+  const [times, setTimes] = useState(() => openTimes(log, new Date()));
+  // A held − or + steps faster than renders, so it reads the newest times.
+  const latest = useRef(times);
   const [note, setNote] = useState(log?.note ?? "");
@@ -68,5 +70,6 @@ export function LogEditSheet({
   // What the form held when it opened, to tell whether the user has changed anything.
-  const [opened] = useState(() =>
-    JSON.stringify({ type, values, start, end, note }),
-  );
+  const [opened] = useState(() => ({
+    fields: JSON.stringify({ type, values, note }),
+    times,
+  }));
 
@@ -75,8 +78,6 @@ export function LogEditSheet({
   const allowOpenEnd = log !== null && log.ended_at === null;
-  const startAt = fromVnLocalInput(start);
+  const startAt = times.start;
+  const startValid = !Number.isNaN(startAt.getTime());
   const warnings =
-    !log &&
-    type === "medicine" &&
-    values.antipyretic === true &&
-    !Number.isNaN(startAt.getTime())
+    !log && type === "medicine" && values.antipyretic === true && startValid
       ? medicineWarnings({ logs: recentLogs, at: startAt })
@@ -85,5 +86,22 @@ export function LogEditSheet({
   const dirty =
-    !readOnly && JSON.stringify({ type, values, start, end, note }) !== opened;
+    !readOnly &&
+    (JSON.stringify({ type, values, note }) !== opened.fields ||
+      !sameTimes(times, opened.times));
   const category = categoryOf(type);
 
+  function edit(event: EditEvent) {
+    latest.current = editTimes(latest.current, event);
+    setTimes(latest.current);
+  }
+
+  function step(dir: -1 | 1): boolean {
+    const minutes = stepMinutes(
+      editLength(latest.current, allowOpenEnd, new Date()),
+      dir,
+    );
+    if (minutes === null) return false;
+    edit({ kind: "minutes", minutes });
+    return true;
+  }
+
   function submit(event: FormEvent) {
@@ -93,4 +111,4 @@ export function LogEditSheet({
       values,
-      start,
-      end,
+      start: times.start,
+      end: times.end,
       note,
@@ -123,3 +141,3 @@ export function LogEditSheet({
     value: string,
-    setValue: (next: string) => void,
+    kind: "start" | "end",
     hint?: string,
@@ -132,3 +150,3 @@ export function LogEditSheet({
         value={value}
-        onChange={(event) => setValue(event.target.value)}
+        onChange={(event) => edit({ kind, text: event.target.value })}
       />
@@ -223,3 +241,16 @@ export function LogEditSheet({
             />
-            {dateField(timer ? "Bắt đầu" : "Thời điểm", start, setStart)}
+            {dateField(
+              timer ? "Bắt đầu" : "Thời điểm",
+              times.startText,
+              "start",
+            )}
+            {timer && (
+              <MinutesField
+                type={type as TimerType}
+                length={editLength(times, allowOpenEnd, new Date())}
+                disabled={!startValid}
+                onMinutes={(minutes) => edit({ kind: "minutes", minutes })}
+                onStep={step}
+              />
+            )}
             {timer &&
@@ -227,4 +258,4 @@ export function LogEditSheet({
                 "Kết thúc",
-                end,
-                setEnd,
+                times.endText,
+                "end",
                 allowOpenEnd ? "Để trống nếu vẫn đang chạy." : undefined,
diff --git a/components/history/MinutesField.tsx b/components/history/MinutesField.tsx
new file mode 100644
index 0000000..f5b9cb6
--- /dev/null
+++ b/components/history/MinutesField.tsx
@@ -0,0 +1,76 @@
+import { GridChip } from "@/components/quick/GridChip";
+import { StepRow } from "@/components/quick/StepRow";
+import { FIELD_LABEL } from "@/components/quick/styles";
+import {
+  editLengthText,
+  stepMinutes,
+  type EditLength,
+} from "@/lib/rules/editTimes";
+import { LENGTH_CHIPS, type TimerType } from "@/lib/rules/timerMinutes";
+import { cx } from "@/lib/ui/cx";
+
+const QUESTION: Record<TimerType, string> = {
+  breast: "Bú bao lâu?",
+  sleep: "Ngủ bao lâu?",
+  pump: "Hút bao lâu?",
+  tummy: "Nằm sấp bao lâu?",
+};
+
+// Spec 2026-12-16 R24–R27: how long a timed log lasted, between its two time
+// fields. No hooks here: a test may call it and walk the tree.
+export function MinutesField({
+  type,
+  length,
+  disabled,
+  onMinutes,
+  onStep,
+}: {
+  type: TimerType;
+  length: EditLength;
+  // True while the start field holds no valid time (R26).
+  disabled: boolean;
+  onMinutes: (minutes: number) => void;
+  // Returns true when the length changed.
+  onStep: (dir: -1 | 1) => boolean;
+}) {
+  const question = QUESTION[type];
+  return (
+    <div className="flex flex-col gap-2">
+      <span className={FIELD_LABEL}>{question}</span>
+      <div
+        role="group"
+        aria-label={question}
+        className={cx(
+          "grid gap-1.5",
+          type === "sleep" ? "grid-cols-4" : "grid-cols-5",
+        )}
+      >
+        {LENGTH_CHIPS[type].map((chip) => (
+          <GridChip
+            key={chip.minutes}
+            on={length.kind === "minutes" && length.minutes === chip.minutes}
+            label={chip.label}
+            disabled={disabled}
+            onClick={() => onMinutes(chip.minutes)}
+          />
+        ))}
+      </div>
+      <StepRow
+        minus={{
+          label: "Bớt 1 phút",
+          disabled: stepMinutes(length, -1) === null,
+          onStep: () => onStep(-1),
+        }}
+        plus={{
+          label: "Thêm 1 phút",
+          disabled: stepMinutes(length, 1) === null,
+          onStep: () => onStep(1),
+        }}
+      >
+        <span className="text-base font-bold text-ink">
+          {editLengthText(length)}
+        </span>
+      </StepRow>
+    </div>
+  );
+}
diff --git a/lib/rules/logForm.ts b/lib/rules/logForm.ts
index f53196b..0c58181 100644
--- a/lib/rules/logForm.ts
+++ b/lib/rules/logForm.ts
@@ -8,3 +8,2 @@ import {
 } from "./quickEntry";
-import { fromVnLocalInput } from "./time";
 
@@ -122,4 +121,6 @@ export function buildLogPatch(input: {
   values: QuickValues;
-  start: string;
-  end: string;
+  // The exact times to save (editTimes.ts). A field without a valid time is an
+  // Invalid Date; an empty end field is null.
+  start: Date;
+  end: Date | null;
   note: string;
@@ -131,3 +132,3 @@ export function buildLogPatch(input: {
   const latest = input.now.getTime() + FUTURE_SLACK_MS;
-  const start = fromVnLocalInput(input.start);
+  const { start } = input;
   if (Number.isNaN(start.getTime()))
@@ -138,3 +139,3 @@ export function buildLogPatch(input: {
   if (isTimerType(input.type)) {
-    if (input.end === "") {
+    if (input.end === null) {
       if (!input.allowOpenEnd)
@@ -143,3 +144,3 @@ export function buildLogPatch(input: {
     } else {
-      end = fromVnLocalInput(input.end);
+      end = input.end;
       if (Number.isNaN(end.getTime()))
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run components/history/logedit.test.tsx components/history/minutesfield.test.tsx lib/rules/logForm.test.ts && bun run typecheck && bunx vitest run`
Expected: `Test Files  3 passed (3)`, `Tests  26 passed (26)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  232 passed (232)`, `Tests  2317 passed (2317)`.

```bash
git add components/history/LogEditSheet.tsx components/history/MinutesField.tsx lib/rules/logForm.ts
git commit -m "feat(edit): choose the length in the log sheet" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Kết quả thực thi

2026-12-16, trên `feat/kim-bun-quen-dung`. Bốn commit: `553a745`, `020df61`, `4f2d83e`, `71a8515`.

- Mọi số đỏ và xanh đúng như `Expected`; cuối plan 232 file, 2317 test, typecheck sạch.
