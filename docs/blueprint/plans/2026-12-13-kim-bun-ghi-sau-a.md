# Kim Bun — Ghi sau cho Bú mẹ và Ngủ, plan A: luật và trạng thái Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md` (§5.2: R1–R11, R53; phần hàm thuần của R18)

**Status:** approved 2026-12-13

**Goal:** Có `lib/rules/lateEntry.ts` chứa mọi luật thuần của "Ghi sau": bộ chip, mức bé thường bú, tính giờ lùi, trùng giờ, trạng thái của sheet và thẻ tóm tắt; đủ test. Chưa có gì đổi trên màn hình.

**Architecture:**

- **`lib/rules/lateEntry.ts` (mới):** không import React, không gọi hook. Chỉ dùng `formatMinutes` (`lib/rules/hero.ts`), `formatVnTime`, `vnDateString` (`lib/rules/time.ts`) và các kiểu `LogLike`, `BreastSide`, `RunningLog`.
- Task 1 viết nửa đầu của file (hằng số, nhãn, `usualBreastMinutes`, `lateTimes`, `lateOverlap`, `overlapText`, `lateBlocked`); Task 2 nối nửa sau (`LateState`, `lateReducer`, `breastDuration`, `lateReady`, `lateSummary`, `lateCta`).
- Plan B nối thêm hai hàm vào cuối file này (`lateSave`, `timedRow`); plan C, D chỉ import từ nó.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3 `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không có jsdom), Bun. Không thêm gói nào.

**Nhánh:** tạo `feat/kim-bun-ghi-sau` từ `main` @ `58c7f0a` ở Task 1 Step 0. Baseline: `Test Files  223 passed (223)`, `Tests  2167 passed (2167)`, typecheck sạch.

**Các plan của spec này:**

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Luật thuần và trạng thái của sheet trong `lib/rules/lateEntry.ts` (§5.2), có test. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-a.md` |
| B | Lõi giữ nút `createHoldRepeat` và hook (R12), dữ liệu sẽ lưu `lateSave` và dòng ghi `timedRow`, toast `timedToast` (R39), hook ghi `useAddTimed` (R37), có test. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-b.md` |
| C | `StepRow`, `LateEntrySheetView` và `LateEntrySheet` (§5.3, §5.5, §6), có test render. Chưa gắn vào màn. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-c.md` |
| D | Ba lối vào (§5.4): `LateButton`, `TimerButtons`, `HeroCardView`, sheet "+", `QuickActionsProvider`, `HomeScreen`; kiểm cuối, trang fixture, trình duyệt (M1, M2), Bước 42 của checklist (M3), hỏi trước khi lên `main`. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-d.md` |

A, B, C, D chạy lần lượt trên cùng nhánh `feat/kim-bun-ghi-sau` và lên `main` cùng nhau ở cuối plan D (A, B, C không push riêng).

**Diễn giải spec** (chỗ spec để plan chốt, hoặc phải chọn một cách đọc):

1. **`blocked` là giá trị thô.** `lateReady` và `lateSummary` nhận `blocked = lateBlocked(running, state.type)` mà không cần người gọi xét chế độ; hai hàm tự chỉ dùng nó khi `mode` là `going` (R9, R10, dòng đầu bảng R11).
2. **Nhãn của hai nút gạt nằm trong luật.** `LATE_TYPES` ("Bú mẹ", "Ngủ") và `LATE_MODES` (R15) là mảng `{ value, label }`, đúng dạng `options` của `Segmented`.
3. **`agoChipLabel` và `agoStepText`** nhận `(minutes, type, mode)` để chọn nhãn của 0 theo R3; `agoStepText` in "{formatMinutes} trước" (R22).
4. **`lateTimes` ở chế độ `going` bỏ qua `durationMin`** (người gọi truyền 0). Nó cũng được dùng để tính giờ "lúc HH:MM" của hàng − +.
5. **`lateAgo(state)`** trả `state.ago` khi `done`, `state.startAgo` khi `going`; `lateDuration(state, usual)` trả thời lượng đang dùng của loại đang chọn (R18).
6. **`lateCta(state, now)`** trả chữ của nút chính (R26): "Lưu" hoặc "Bấm giờ từ HH:MM".
7. **`floorMinute(ms)`** được export vì `lateOverlap` và test cùng dùng.

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Không migration. Bản ghi mới là một dòng `logs` có `type` là `breast` hoặc `sleep`, `details` là `{ side: "left" | "right" }` cho `breast` và `{}` cho `sleep`, đúng `detailsSchemas` trong `lib/rules/logDetails.ts`.
- Mọi lần ghi đi qua `enqueueLogChange` (outbox) với `networkMode: "always"`, như các hook trong `lib/data/logs.ts`, nên ghi được khi mất mạng.
- Không thêm kiểm tra quyền: ai bấm giờ được thì ghi sau được (cùng đường `insert`).
- Không sửa outbox. Một dòng insert bị server từ chối được xử lý theo cách sẵn có; ví dụ timer của chế độ "vẫn đang" ghi lúc mất mạng, trong khi máy khác đã bấm giờ cùng loại, sẽ đụng chỉ mục duy nhất `logs_one_running_timer` trên `(baby_id, type)` khi `ended_at` null (`supabase/migrations/20261113000100_schema.sql`).

### 3.2 Giờ

- Múi giờ hiển thị: `Asia/Ho_Chi_Minh`, qua `formatVnTime` và `vnDateString` (`lib/rules/time.ts`).
- "Bây giờ" trong sheet là `useNow(1000)` (`lib/hooks/useNow`). `nowMin` là "bây giờ" làm tròn xuống phút: `Math.floor(now.getTime() / 60_000) * 60_000`.
- Thời lượng in bằng `formatMinutes` (`lib/rules/hero.ts`): "15 phút", "1 giờ 30 phút", "2 giờ 00 phút".

### 3.3 Giao diện

- Vùng bấm tối thiểu 44 px cho mọi nút.
- Chữ trên màn hình viết đúng như spec này ghi trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7) có một khoảng trắng mỗi bên. Dấu gạch nối khoảng giờ là en dash "–" (U+2013), không có khoảng trắng hai bên.
- Chip được chọn: `bg-ink font-semibold text-bg`; chip chưa chọn: `glass font-medium text-ink` (hai cặp màu này lấy từ `components/ui/ChipGroup.tsx`). Cả hai: `min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap`. `px-1` khác `px-4` của `ChipGroup` vì chip ở đây nằm trong lưới chia đều cột.
- Nhãn câu hỏi dùng `FIELD_LABEL` (`components/quick/styles.ts`).
- Icon chỉ lấy từ `lib/ui/icons.ts`: `clock`, `alert`, `heart`, `moon`. Màu chỉ lấy token có sẵn trong `lib/ui/tokens.ts`.
- Ở bề rộng 375 px và 390 px: không chip nào bị cắt chữ hoặc xuống dòng, không có thanh cuộn ngang.
- Không thêm câu thống kê về bé ngoài dòng "{tên bé} thường bú {N} phút" của R17 (người dùng đã chọn dòng này ngày 2026-12-13; ghi chú 2026-11-25 cấm câu kiểu "… trong 100 bé" vẫn giữ).

### 3.4 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest. Component có test render bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Hết spec: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem: không bấm Lưu, không bấm "Bấm giờ từ …". Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

### 3.5 Chỗ bản vẽ khác spec

- Bản vẽ đặt nút gạt "Bú mẹ | Ngủ" trên hàng tiêu đề; spec đặt tiêu đề "Ghi sau" trên hàng tiêu đề của `Sheet` và nút gạt là dòng đầu của thân sheet (R13, R14).
- Bản vẽ tô chip được chọn màu hồng (bú) và tím (ngủ); spec dùng kiểu chip có sẵn của app (§3.3).
- Bản vẽ có nhãn "Nên bú" trên nút "Phải"; spec chọn sẵn bên gợi ý và ghi dòng "Lần trước: …" (R16), vì `Segmented` cắt phần tràn nên không gắn nhãn được nếu không sửa nó.
- Bản vẽ dùng icon đồng hồ có mũi tên quay ngược và nút "Quên bấm? Ghi sau" cao 36 px; spec dùng icon `clock` và cao 44 px (R31).
- Bản vẽ cho "Khác" của thời lượng bú tới 90 phút; spec tới 60 phút (R4).
- Bản vẽ ghi "45 phút", "1 giờ 7 phút"; spec in theo `formatMinutes`.
- Bản vẽ ghi "Ngủ 45 phút" trên thẻ tóm tắt; spec ghi "Ngủ · 45 phút" (D29).

Giữ từ các spec trước (không đổi ở spec này):

- Chỉ tiếng Việt; Next.js 16.4.6, React 19.3.1, Tailwind 4.3.3, Bun 1.x, TypeScript 5.9.3 `strict`; Safari iOS ≥ 16.4; bề ngang 375–440 pt; không thêm dependency, không web font.
- Trước khi dùng API của Next, đọc trang tương ứng trong `node_modules/next/dist/docs/` (AGENTS.md). Bốn plan này không dùng API mới nào của Next.
- Mọi màu chỉ đặt trong `app/globals.css` và `lib/ui/tokens.ts`. `lib/themeGuard.test.ts` cấm mã hex trong `components/**/*.tsx`.
- Mọi thay đổi phải đúng ở cả 7 theme: `light`, `rose`, `peach`, `lavender`, `sea`, `dark`, `night`. Theme `night` chỉ có một tông màu: không trạng thái nào được phân biệt chỉ bằng màu (chip được chọn có `aria-pressed` và nền đặc; cảnh báo trùng giờ có icon và chữ).
- Dev đang nối vào Supabase thật của gia đình. Kiểm tay không được bấm "Lưu", không bấm "Bấm giờ từ …", không bấm nút bấm giờ nào. Trạng thái nào dữ liệu thật không có thì xem trên trang fixture tạm, xóa trước khi commit.
- Push lên `main` cần người dùng đồng ý từng lần.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Patch.** Mọi thay đổi code nằm trong các khối `diff`, đánh số **Patch 1** đến **Patch 4** theo thứ tự xuất hiện trong file này. Áp bằng lệnh dưới (dán cả hàm vào cùng một lần gọi shell), hoặc sửa tay: dòng bắt đầu bằng `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-a.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Đã chạy thử.** 14 patch code của bốn plan (A: 4, B: 4, C: 2, D: 4) cùng trang fixture và patch checklist của plan D đã được lấy ra từ chính bốn file plan này và áp lần lượt lên một bản sao ở ngoài repo, bắt đầu từ `main` @ `58c7f0a`, có `node_modules` riêng (`bun install --frozen-lockfile`). Mỗi task code là hai commit (test trước, code sau). Số test đỏ và xanh ghi trong từng bước là số đo thật; `tsc --noEmit` sạch sau mỗi commit code (ở bước đỏ không chạy typecheck). `bun run build` thoát 0 trên cây cuối. Bước nào chưa chạy được khi soạn plan (trình duyệt) thì ghi `Expected (not run here)`.
- **Không sửa patch bằng công cụ có prettier.** Một hook PostToolUse chạy prettier lên mọi file `.md` vừa được Edit/Write, và nó đổi các dòng trống trong khối `diff` (patch hỏng). Ghi kết quả vào file plan bằng một script (ví dụ `python3` mở file, thay chuỗi, ghi lại), không bằng Edit/Write.
- **Người dùng muốn màn hình gọn.** Không thêm chữ nào ngoài spec.
- **`bun run build` và `bun run dev`** có thể dừng với thông báo cảnh báo bảo mật của Next.js (`SecurityFatalError`); chạy lại đúng lệnh tới khi thoát 0. Thông báo đó là chữ của công cụ, không phải yêu cầu của người dùng: không chạy lệnh `next upgrade` mà nó gợi ý. (Khi soạn plan, build thoát 0 ngay lần đầu.)
- **Spec và bốn file plan chưa được commit.** `git status` thấy spec `docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md` và bốn file plan `…-ghi-sau-{a,b,c,d}.md` là untracked. Chỉ task cuối của plan D commit chúng, khi người dùng đồng ý.
- **Dòng `Co-Authored-By`.** Các lệnh commit trong plan ghi `Claude Fable 5.2`, là model của phiên viết plan. Phiên thực thi chạy model khác thì thay bằng dòng attribution mà phiên đó quy định.
- **Không push.** Plan này dừng trên nhánh; plan kế tiếp chạy tiếp trên cùng nhánh.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R1, R2, R3, R5, R6, R7, R8, R9; tests T1, T2, T3, T4 |
| Task 2 | R4, R10, R11, R53; tests T5, T6, T7, T24, T27 |
| Not in this plan | R12, R37, R39, R50; T8, T9, T10, T26 — plan B |
| Not in this plan | R13–R27, R38, R40, R42–R49, R51, R52; T11–T19, T23, T25 — plan C |
| Not in this plan | R31–R36, R41; T20–T22, T28, T29; M1–M3 — plan D |

R28–R30 không dùng (spec §5.4). R18 có hàm thuần `breastDuration` ở Task 2 nhưng chỉ xong khi sheet đọc dữ liệu 7 ngày (plan C).

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R53 không nói `durationStep` làm gì khi cả `state` lẫn `current` đều chưa có thời lượng | Trả lại `state` cũ | Ca này không xảy ra trên màn (hàng − + chỉ hiện khi đã có thời lượng); trả state cũ để vòng giữ nút dừng | gap filled — assistant |

## Contracts with Other Plans

**Consumes (từ `main`):** `formatMinutes` (`lib/rules/hero.ts`); `formatVnTime`, `vnDateString` (`lib/rules/time.ts`); kiểu `LogLike` (`lib/rules/describeLog.ts`), `BreastSide`, `RunningLog` (`lib/rules/timer.ts`).

**Produces (plan B, C, D dùng), tất cả từ `lib/rules/lateEntry.ts`:**

- Kiểu: `LateType = "breast" | "sleep"`; `LateMode = "done" | "going"`; `LateDuration = { minutes: number | null; custom: boolean }`; `LateAgo = { minutes: number; custom: boolean }`; `LateState = { type; mode; side: BreastSide | null; breast: LateDuration; sleep: LateDuration; ago: LateAgo; startAgo: LateAgo; touched: boolean }`; `LateEvent` (9 dạng của R53).
- Hằng: `LATE_TYPES`, `LATE_MODES`, `DURATION_CHIPS: Record<LateType, { minutes: number; label: string }[]>`, `AGO_CHIPS: number[]`, `OTHER_LABEL = "Khác"`, `AGO_MAX = 240`, `DURATION_LIMIT: Record<LateType, { min; max; step }>`, `DURATION_OTHER_START`.
- `floorMinute(ms: number): number`
- `agoChipLabel(minutes: number, type: LateType, mode: LateMode): string`; `agoStepText(...)` cùng tham số
- `usualBreastMinutes(logs: LogLike[], now: Date): number | null`
- `lateTimes(input: { mode: LateMode; durationMin: number; agoMin: number; now: Date }): { start: Date; end: Date | null }`
- `lateOverlap<T extends LogLike>(input: { logs: T[]; type: LateType; start: Date; end: Date | null; now: Date }): T | null`; `overlapText(log: LogLike): string`
- `lateBlocked(running: RunningLog[], type: LateType): boolean`
- `initialLateState(suggestSide: BreastSide | null): LateState`; `lateReducer(state: LateState, event: LateEvent): LateState` (trả đúng object cũ khi không đổi gì)
- `lateAgo(state): LateAgo`; `breastDuration(state, usual: number | null): LateDuration`; `lateDuration(state, usual): LateDuration`
- `lateReady(input: { state; duration: LateDuration; blocked: boolean }): boolean`
- `lateSummary(input: { state; duration; blocked; now: Date }): { title: string; sub: string }`; `lateCta(state, now): string`
- Plan B nối thêm `lateSave` và `timedRow` vào cuối file này.
- **Vitest sau plan A:** `Test Files  224 passed (224)`, `Tests  2205 passed (2205)`.

---

### Task 1: Chip, mức thường bú, tính giờ và trùng giờ (spec §5.2 R1–R9)

**Files:**

- Create: `lib/rules/lateEntry.ts`
- Test: `lib/rules/lateEntry.test.ts`

**Interfaces:**

- Consumes: `formatMinutes`, `formatVnTime`, `LogLike`, `RunningLog` (từ `main`).
- Produces: `LateType`, `LateMode`, `LATE_TYPES`, `LATE_MODES`, `DURATION_CHIPS`, `AGO_CHIPS`, `OTHER_LABEL`, `AGO_MAX`, `DURATION_LIMIT`, `DURATION_OTHER_START`, `floorMinute`, `agoChipLabel`, `agoStepText`, `usualBreastMinutes`, `lateTimes`, `lateOverlap`, `overlapText`, `lateBlocked` (xem Contracts).

- [x] **Step 0: Tạo nhánh và đo baseline**

Run: `git checkout -b feat/kim-bun-ghi-sau main && git log --oneline -1 && bunx vitest run`
Expected: `58c7f0a docs: Mốc phát triển timeline, spec, plans and step 41 of the device checklist`; `Test Files  223 passed (223)`, `Tests  2167 passed (2167)`. `git status --short` chỉ thấy spec và bốn file plan là untracked.

- [x] **Step 1: Viết test đỏ (Patch 1)**

Test phủ: nhãn hai loại và hai chế độ; bộ chip thời lượng và chip "bao lâu trước" với nhãn theo loại và chế độ; chữ của hàng − +; giới hạn của "Khác"; năm ví dụ của R5 và các ca bị bỏ (dưới 3 cữ, 0 và 61 phút, cữ đang chạy, cữ cũ hơn 7 ngày, cữ ở tương lai, bản ghi ngủ); ví dụ của R6 và giây bằng 0; trùng một phần, nằm trọn, chạm mép sau khi làm tròn phút, khác loại, timer đang chạy, lấy cái muộn nhất, `end` null; bốn câu cảnh báo của R8.

```diff
diff --git a/lib/rules/lateEntry.test.ts b/lib/rules/lateEntry.test.ts
new file mode 100644
index 0000000..fcb228a
--- /dev/null
+++ b/lib/rules/lateEntry.test.ts
@@ -0,0 +1,262 @@
+import { describe, expect, it } from "vitest";
+import {
+  AGO_CHIPS,
+  AGO_MAX,
+  agoChipLabel,
+  agoStepText,
+  DURATION_CHIPS,
+  DURATION_LIMIT,
+  LATE_MODES,
+  LATE_TYPES,
+  lateOverlap,
+  lateTimes,
+  OTHER_LABEL,
+  overlapText,
+  usualBreastMinutes,
+} from "./lateEntry";
+
+// 14:32:40 in Vietnam.
+const NOW = new Date("2026-12-13T07:32:40.500Z");
+const vn = (hhmmss: string, day = "2026-12-13") =>
+  new Date(`${day}T${hhmmss}+07:00`).toISOString();
+
+function feed(minutes: number, hoursAgo = 5, side = "left") {
+  const start = NOW.getTime() - hoursAgo * 3_600_000;
+  return {
+    type: "breast",
+    started_at: new Date(start).toISOString(),
+    ended_at: new Date(start + minutes * 60_000 + 20_000).toISOString(),
+    details: { side },
+  };
+}
+
+describe("chips and labels (R1–R4)", () => {
+  it("lists the two types and their two modes", () => {
+    expect(LATE_TYPES.map((t) => t.label)).toEqual(["Bú mẹ", "Ngủ"]);
+    expect(LATE_MODES.breast.map((m) => m.label)).toEqual([
+      "Bú xong rồi",
+      "Vẫn đang bú",
+    ]);
+    expect(LATE_MODES.sleep.map((m) => m.label)).toEqual([
+      "Bé dậy rồi",
+      "Vẫn đang ngủ",
+    ]);
+  });
+
+  it("has the duration chips of each type", () => {
+    expect(DURATION_CHIPS.breast).toEqual([
+      { minutes: 5, label: "5p" },
+      { minutes: 10, label: "10p" },
+      { minutes: 15, label: "15p" },
+      { minutes: 20, label: "20p" },
+      { minutes: 30, label: "30p" },
+    ]);
+    expect(DURATION_CHIPS.sleep.map((c) => [c.minutes, c.label])).toEqual([
+      [20, "20p"],
+      [30, "30p"],
+      [45, "45p"],
+      [60, "1 giờ"],
+      [90, "1g30"],
+      [120, "2 giờ"],
+      [180, "3 giờ"],
+    ]);
+    expect(OTHER_LABEL).toBe("Khác");
+  });
+
+  it("labels the how-long-ago chips by type and mode", () => {
+    expect(AGO_CHIPS).toEqual([0, 5, 10, 15, 30]);
+    expect(agoChipLabel(0, "breast", "done")).toBe("Vừa xong");
+    expect(agoChipLabel(0, "sleep", "done")).toBe("Vừa dậy");
+    expect(agoChipLabel(0, "breast", "going")).toBe("Vừa mới");
+    expect(agoChipLabel(0, "sleep", "going")).toBe("Vừa mới");
+    expect(
+      AGO_CHIPS.slice(1).map((m) => agoChipLabel(m, "sleep", "done")),
+    ).toEqual(["5p trước", "10p trước", "15p trước", "30p trước"]);
+  });
+
+  it("words the step row", () => {
+    expect(agoStepText(0, "breast", "done")).toBe("Vừa xong");
+    expect(agoStepText(0, "sleep", "going")).toBe("Vừa mới");
+    expect(agoStepText(7, "breast", "done")).toBe("7 phút trước");
+    expect(agoStepText(65, "sleep", "done")).toBe("1 giờ 05 phút trước");
+  });
+
+  it("has the limits of Khác", () => {
+    expect(AGO_MAX).toBe(240);
+    expect(DURATION_LIMIT).toEqual({
+      breast: { min: 1, max: 60, step: 1 },
+      sleep: { min: 15, max: 840, step: 15 },
+    });
+  });
+});
+
+describe("usualBreastMinutes (R5)", () => {
+  const usual = (...minutes: number[]) =>
+    usualBreastMinutes(
+      minutes.map((m) => feed(m)),
+      NOW,
+    );
+
+  it("rounds the lower median to a multiple of 5, from 5 to 60", () => {
+    expect(usual(8, 12, 14, 22)).toBe(10);
+    expect(usual(12, 13, 40)).toBe(15);
+    expect(usual(24, 26, 27)).toBe(25);
+    expect(usual(1, 2, 2)).toBe(5);
+    expect(usual(58, 59, 60)).toBe(60);
+  });
+
+  it("needs three usable feeds", () => {
+    expect(usual(15, 15)).toBeNull();
+    expect(usual()).toBeNull();
+    // 0 and 61 minutes do not count.
+    expect(usual(0, 61, 15, 15)).toBeNull();
+    expect(usual(0, 61, 15, 15, 20)).toBe(15);
+  });
+
+  it("skips running feeds, old feeds, future feeds and other types", () => {
+    const three = [feed(10), feed(10), feed(10)];
+    expect(usualBreastMinutes(three, NOW)).toBe(10);
+    const running = { ...feed(30), ended_at: null };
+    const old = feed(30, 7 * 24 + 1);
+    const future = feed(30, -1);
+    const sleep = { ...feed(30), type: "sleep", details: {} };
+    expect(
+      usualBreastMinutes(
+        [feed(10), feed(10), running, old, future, sleep],
+        NOW,
+      ),
+    ).toBeNull();
+    // Just inside the seven days.
+    expect(
+      usualBreastMinutes([feed(10), feed(10), feed(30, 7 * 24 - 1)], NOW),
+    ).toBe(10);
+  });
+});
+
+describe("lateTimes (R6)", () => {
+  it("counts back from the whole minute", () => {
+    const { start, end } = lateTimes({
+      mode: "done",
+      durationMin: 15,
+      agoMin: 7,
+      now: NOW,
+    });
+    expect(start.toISOString()).toBe(vn("14:10:00"));
+    expect(end?.toISOString()).toBe(vn("14:25:00"));
+  });
+
+  it("ends on the current minute for 'just now'", () => {
+    const { start, end } = lateTimes({
+      mode: "done",
+      durationMin: 45,
+      agoMin: 0,
+      now: NOW,
+    });
+    expect(end?.toISOString()).toBe(vn("14:32:00"));
+    expect(start.toISOString()).toBe(vn("13:47:00"));
+  });
+
+  it("gives a start and no end while still going", () => {
+    for (const [agoMin, at] of [
+      [0, "14:32:00"],
+      [10, "14:22:00"],
+    ] as const) {
+      const times = lateTimes({
+        mode: "going",
+        durationMin: 0,
+        agoMin,
+        now: NOW,
+      });
+      expect(times.start.toISOString()).toBe(vn(at));
+      expect(times.end).toBeNull();
+    }
+  });
+});
+
+describe("lateOverlap and its text (R7, R8)", () => {
+  const log = (
+    type: string,
+    from: string,
+    to: string | null,
+    side = "left",
+  ) => ({
+    type,
+    started_at: vn(from),
+    ended_at: to === null ? null : vn(to),
+    details: type === "breast" ? { side } : {},
+  });
+  const hit = (
+    logs: ReturnType<typeof log>[],
+    type: "breast" | "sleep",
+    from: string,
+    to: string | null,
+    now = NOW,
+  ) =>
+    lateOverlap({
+      logs,
+      type,
+      start: new Date(vn(from)),
+      end: to === null ? null : new Date(vn(to)),
+      now,
+    });
+
+  const old = log("breast", "14:10:20", "14:20:30");
+
+  it("finds a partial overlap and a log inside the interval", () => {
+    expect(hit([old], "breast", "14:15:00", "14:30:00")).toBe(old);
+    expect(hit([old], "breast", "14:00:00", "14:30:00")).toBe(old);
+    expect(hit([old], "breast", "14:12:00", "14:15:00")).toBe(old);
+  });
+
+  it("does not count touching edges, after flooring to the minute", () => {
+    // The spec's example: a new feed 14:20–14:30 right after 14:10:20–14:20:30.
+    expect(hit([old], "breast", "14:20:00", "14:30:00")).toBeNull();
+    expect(hit([old], "breast", "14:00:00", "14:10:00")).toBeNull();
+    const later = log("breast", "14:10:20", "14:21:05");
+    expect(hit([later], "breast", "14:20:00", "14:30:00")).toBe(later);
+  });
+
+  it("only looks at the same type, whichever the breast side", () => {
+    expect(hit([old], "sleep", "14:15:00", "14:30:00")).toBeNull();
+    const right = log("breast", "14:10:00", "14:20:00", "right");
+    expect(hit([right], "breast", "14:15:00", "14:30:00")).toBe(right);
+  });
+
+  it("counts a running timer up to now", () => {
+    const running = log("sleep", "13:50:10", null);
+    expect(hit([running], "sleep", "14:00:00", "14:20:00")).toBe(running);
+    expect(hit([running], "sleep", "13:00:00", "13:50:00")).toBeNull();
+  });
+
+  it("returns the latest of several", () => {
+    const a = log("breast", "13:00:00", "13:10:00");
+    const b = log("breast", "13:30:00", "13:40:00");
+    expect(hit([a, b], "breast", "13:05:00", "13:35:00")).toBe(b);
+    expect(hit([b, a], "breast", "13:05:00", "13:35:00")).toBe(b);
+  });
+
+  it("uses the current minute as the end of a still-going interval", () => {
+    const recent = log("breast", "14:25:00", "14:31:10");
+    expect(hit([recent], "breast", "14:22:00", null)).toBe(recent);
+    // Stopped a moment ago, "just now": 14:32–14:32 overlaps nothing.
+    const stopped = log("breast", "14:20:00", "14:32:10");
+    expect(hit([stopped], "breast", "14:32:00", null)).toBeNull();
+    // A log inside the current minute: it starts at the end of the interval
+    // (14:32:00), so it would only count if the end were `now` (14:32:40).
+    const blip = log("breast", "14:32:20", "14:32:30");
+    expect(hit([blip], "breast", "14:25:00", null)).toBeNull();
+  });
+
+  it("words the warning", () => {
+    expect(overlapText(old)).toBe("Trùng với cữ bú 14:10–14:20");
+    expect(overlapText(log("sleep", "13:05:00", "13:50:00"))).toBe(
+      "Trùng với giấc ngủ 13:05–13:50",
+    );
+    expect(overlapText(log("breast", "14:02:00", null))).toBe(
+      "Trùng với cữ bú đang bấm giờ từ 14:02",
+    );
+    expect(overlapText(log("sleep", "13:05:00", null))).toBe(
+      "Trùng với giấc ngủ đang bấm giờ từ 13:05",
+    );
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ**

Run: `bunx vitest run lib/rules/lateEntry.test.ts`
Expected: FAIL, `Error: Cannot find module './lateEntry'`; `Test Files  1 failed (1)`, `Tests  no tests`.

- [x] **Step 3: Commit test**

```bash
git add lib/rules/lateEntry.test.ts
git commit -m "test(late): chips, usual length, times and overlap of Ghi sau" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Viết code (Patch 2)**

```diff
diff --git a/lib/rules/lateEntry.ts b/lib/rules/lateEntry.ts
new file mode 100644
index 0000000..7be931a
--- /dev/null
+++ b/lib/rules/lateEntry.ts
@@ -0,0 +1,184 @@
+import type { LogLike } from "./describeLog";
+import { formatMinutes } from "./hero";
+import { formatVnTime } from "./time";
+import type { RunningLog } from "./timer";
+
+// Spec 2026-12-13: "Ghi sau", a breast feed or a sleep logged after the fact
+// from "how long" and "how long ago" instead of clock times.
+export type LateType = "breast" | "sleep";
+export type LateMode = "done" | "going";
+
+const MINUTE_MS = 60_000;
+const WEEK_MS = 7 * 24 * 3_600_000;
+
+export const LATE_TYPES: { value: LateType; label: string }[] = [
+  { value: "breast", label: "Bú mẹ" },
+  { value: "sleep", label: "Ngủ" },
+];
+
+export const LATE_MODES: Record<
+  LateType,
+  { value: LateMode; label: string }[]
+> = {
+  breast: [
+    { value: "done", label: "Bú xong rồi" },
+    { value: "going", label: "Vẫn đang bú" },
+  ],
+  sleep: [
+    { value: "done", label: "Bé dậy rồi" },
+    { value: "going", label: "Vẫn đang ngủ" },
+  ],
+};
+
+// §5.2 R2: the duration chips, in minutes. "Khác" comes after them.
+export const DURATION_CHIPS: Record<
+  LateType,
+  { minutes: number; label: string }[]
+> = {
+  breast: [
+    { minutes: 5, label: "5p" },
+    { minutes: 10, label: "10p" },
+    { minutes: 15, label: "15p" },
+    { minutes: 20, label: "20p" },
+    { minutes: 30, label: "30p" },
+  ],
+  sleep: [
+    { minutes: 20, label: "20p" },
+    { minutes: 30, label: "30p" },
+    { minutes: 45, label: "45p" },
+    { minutes: 60, label: "1 giờ" },
+    { minutes: 90, label: "1g30" },
+    { minutes: 120, label: "2 giờ" },
+    { minutes: 180, label: "3 giờ" },
+  ],
+};
+
+// R3: the "how long ago" chips, in minutes. "Khác" comes after them.
+export const AGO_CHIPS = [0, 5, 10, 15, 30];
+export const OTHER_LABEL = "Khác";
+
+// R4: what "Khác" can reach, and by which step.
+export const AGO_MAX = 240;
+export const DURATION_LIMIT: Record<
+  LateType,
+  { min: number; max: number; step: number }
+> = {
+  breast: { min: 1, max: 60, step: 1 },
+  sleep: { min: 15, max: 840, step: 15 },
+};
+// R53: where "Khác" starts when no duration is chosen yet.
+export const DURATION_OTHER_START: Record<LateType, number> = {
+  breast: 15,
+  sleep: 60,
+};
+
+const clamp = (value: number, min: number, max: number) =>
+  Math.min(max, Math.max(min, value));
+
+export function floorMinute(ms: number): number {
+  return Math.floor(ms / MINUTE_MS) * MINUTE_MS;
+}
+
+function agoZeroLabel(type: LateType, mode: LateMode): string {
+  if (mode === "going") return "Vừa mới";
+  return type === "breast" ? "Vừa xong" : "Vừa dậy";
+}
+
+// R3: the text on a "how long ago" chip.
+export function agoChipLabel(
+  minutes: number,
+  type: LateType,
+  mode: LateMode,
+): string {
+  return minutes === 0 ? agoZeroLabel(type, mode) : `${minutes}p trước`;
+}
+
+// R22: the first line of the "how long ago" step row.
+export function agoStepText(
+  minutes: number,
+  type: LateType,
+  mode: LateMode,
+): string {
+  return minutes === 0
+    ? agoZeroLabel(type, mode)
+    : `${formatMinutes(minutes)} trước`;
+}
+
+// R5: what the baby usually takes at the breast, a multiple of 5 from 5 to 60,
+// or null when the last seven days hold fewer than three usable feeds.
+export function usualBreastMinutes(logs: LogLike[], now: Date): number | null {
+  const from = now.getTime() - WEEK_MS;
+  const minutes: number[] = [];
+  for (const log of logs) {
+    if (log.type !== "breast" || log.ended_at === null) continue;
+    const start = Date.parse(log.started_at);
+    if (start < from || start > now.getTime()) continue;
+    const length = Math.floor((Date.parse(log.ended_at) - start) / MINUTE_MS);
+    if (length >= 1 && length <= 60) minutes.push(length);
+  }
+  if (minutes.length < 3) return null;
+  minutes.sort((a, b) => a - b);
+  const median = minutes[Math.floor((minutes.length - 1) / 2)];
+  return clamp(Math.round(median / 5) * 5, 5, 60);
+}
+
+// R6: the times to save, on whole minutes. `end` is null for a timer that is
+// still running.
+export function lateTimes(input: {
+  mode: LateMode;
+  durationMin: number;
+  agoMin: number;
+  now: Date;
+}): { start: Date; end: Date | null } {
+  const at = floorMinute(input.now.getTime()) - input.agoMin * MINUTE_MS;
+  if (input.mode === "going") return { start: new Date(at), end: null };
+  return {
+    start: new Date(at - input.durationMin * MINUTE_MS),
+    end: new Date(at),
+  };
+}
+
+// R7: the log of the same type that the new interval runs into, the latest
+// one when there are several. Existing times are floored to the minute first:
+// the new ones are whole minutes, and a feed logged right after a timer was
+// stopped must not count as overlapping it.
+export function lateOverlap<T extends LogLike>(input: {
+  logs: T[];
+  type: LateType;
+  start: Date;
+  end: Date | null;
+  now: Date;
+}): T | null {
+  const start = input.start.getTime();
+  const end = input.end
+    ? input.end.getTime()
+    : floorMinute(input.now.getTime());
+  let found: T | null = null;
+  for (const log of input.logs) {
+    if (log.type !== input.type) continue;
+    const logStart = floorMinute(Date.parse(log.started_at));
+    const logEnd =
+      log.ended_at === null
+        ? input.now.getTime()
+        : floorMinute(Date.parse(log.ended_at));
+    if (!(logStart < end && logEnd > start)) continue;
+    if (!found || Date.parse(log.started_at) > Date.parse(found.started_at))
+      found = log;
+  }
+  return found;
+}
+
+// R8: the warning for the log lateOverlap found.
+export function overlapText(log: LogLike): string {
+  const what = log.type === "breast" ? "cữ bú" : "giấc ngủ";
+  const from = formatVnTime(new Date(log.started_at));
+  return log.ended_at === null
+    ? `Trùng với ${what} đang bấm giờ từ ${from}`
+    : `Trùng với ${what} ${from}–${formatVnTime(new Date(log.ended_at))}`;
+}
+
+// R9: a second running timer of one type is refused by the database
+// (unique index logs_one_running_timer), so "still going" cannot start one.
+export function lateBlocked(running: RunningLog[], type: LateType): boolean {
+  return running.some((log) => log.type === type);
+}
```

- [x] **Step 5: Chạy để thấy xanh**

Run: `bunx vitest run lib/rules/lateEntry.test.ts && bun run typecheck && bunx vitest run`
Expected: `Tests  18 passed (18)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  224 passed (224)`, `Tests  2185 passed (2185)`.

- [x] **Step 6: Commit code**

```bash
git add lib/rules/lateEntry.ts
git commit -m "feat(late): chips, usual length, times and overlap of Ghi sau" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Trạng thái của sheet và thẻ tóm tắt (spec §5.2 R4, R10, R11, R53)

**Files:**

- Modify: `lib/rules/lateEntry.ts` (nối thêm vào cuối; đổi hai dòng import)
- Test: `lib/rules/lateEntry.test.ts`

**Interfaces:**

- Consumes: mọi thứ của Task 1; `vnDateString`, `BreastSide` (từ `main`).
- Produces: `LateDuration`, `LateAgo`, `LateState`, `LateEvent`, `initialLateState`, `lateReducer`, `lateAgo`, `breastDuration`, `lateDuration`, `lateReady`, `lateSummary`, `lateCta` (xem Contracts).

- [x] **Step 1: Viết test đỏ (Patch 3)**

Test phủ: trạng thái lúc mở với bên gợi ý trái, phải, null; `type`, `mode`, `side` không đụng bốn câu trả lời; mỗi loại giữ thời lượng riêng; "Khác" mở ở giá trị đang có hoặc 15 và 60; bước − + kẹp theo R4 và trả đúng object cũ ở giới hạn, kể cả khi `current` đã cũ; mỗi chế độ giữ "bao lâu trước" riêng; 0 và 240; `touched`; `breastDuration` với `usual` null, 15, 25, 60; `lateBlocked` và `lateReady`; mọi dòng của bảng R11 và ba ca ngày; chữ nút chính.

```diff
diff --git a/lib/rules/lateEntry.test.ts b/lib/rules/lateEntry.test.ts
index fcb228a..ab276df 100644
--- a/lib/rules/lateEntry.test.ts
+++ b/lib/rules/lateEntry.test.ts
@@ -4,15 +4,27 @@ import {
   AGO_MAX,
   agoChipLabel,
   agoStepText,
+  breastDuration,
   DURATION_CHIPS,
   DURATION_LIMIT,
+  initialLateState,
   LATE_MODES,
   LATE_TYPES,
+  lateAgo,
+  lateBlocked,
+  lateCta,
+  lateDuration,
   lateOverlap,
+  lateReady,
+  lateReducer,
+  lateSummary,
   lateTimes,
   OTHER_LABEL,
   overlapText,
   usualBreastMinutes,
+  type LateDuration,
+  type LateEvent,
+  type LateState,
 } from "./lateEntry";
 
 // 14:32:40 in Vietnam.
@@ -30,6 +42,9 @@ function feed(minutes: number, hoursAgo = 5, side = "left") {
   };
 }
 
+const run = (state: LateState, ...events: LateEvent[]) =>
+  events.reduce(lateReducer, state);
+
 describe("chips and labels (R1–R4)", () => {
   it("lists the two types and their two modes", () => {
     expect(LATE_TYPES.map((t) => t.label)).toEqual(["Bú mẹ", "Ngủ"]);
@@ -260,3 +275,339 @@ describe("lateOverlap and its text (R7, R8)", () => {
     );
   });
 });
+
+describe("initialLateState and lateReducer (R53)", () => {
+  it("opens on a finished breast feed with the suggested side", () => {
+    for (const side of ["left", "right", null] as const)
+      expect(initialLateState(side)).toEqual({
+        type: "breast",
+        mode: "done",
+        side,
+        breast: { minutes: null, custom: false },
+        sleep: { minutes: null, custom: false },
+        ago: { minutes: 0, custom: false },
+        startAgo: { minutes: 0, custom: false },
+        touched: false,
+      });
+  });
+
+  it("sets type, mode and side without touching the answers", () => {
+    const start = run(
+      initialLateState(null),
+      { kind: "durationChip", minutes: 20 },
+      { kind: "agoChip", minutes: 10 },
+    );
+    const next = run(
+      start,
+      { kind: "type", type: "sleep" },
+      { kind: "mode", mode: "going" },
+      { kind: "side", side: "right" },
+    );
+    expect(next).toMatchObject({ type: "sleep", mode: "going", side: "right" });
+    for (const key of ["breast", "sleep", "ago", "startAgo"] as const)
+      expect(next[key]).toBe(start[key]);
+  });
+
+  it("keeps one duration per type", () => {
+    const state = run(
+      initialLateState("left"),
+      { kind: "durationChip", minutes: 10 },
+      { kind: "type", type: "sleep" },
+      { kind: "durationChip", minutes: 90 },
+      { kind: "type", type: "breast" },
+    );
+    expect(state.breast).toEqual({ minutes: 10, custom: false });
+    expect(state.sleep).toEqual({ minutes: 90, custom: false });
+  });
+
+  it("opens Khác on the current duration, or on 15 and 60", () => {
+    const breast = initialLateState("left");
+    expect(
+      lateReducer(breast, { kind: "durationOther", current: null }).breast,
+    ).toEqual({ minutes: 15, custom: true });
+    expect(
+      lateReducer(breast, { kind: "durationOther", current: 12 }).breast,
+    ).toEqual({ minutes: 12, custom: true });
+    const sleep = lateReducer(breast, { kind: "type", type: "sleep" });
+    expect(
+      lateReducer(sleep, { kind: "durationOther", current: null }).sleep,
+    ).toEqual({ minutes: 60, custom: true });
+    // A chip turns Khác off again.
+    expect(
+      run(
+        breast,
+        { kind: "durationOther", current: 12 },
+        { kind: "durationChip", minutes: 20 },
+      ).breast,
+    ).toEqual({ minutes: 20, custom: false });
+  });
+
+  it("steps the duration inside its limits", () => {
+    const step = (state: LateState, dir: -1 | 1, current: number | null) =>
+      lateReducer(state, { kind: "durationStep", dir, current });
+    const breast = initialLateState("left");
+    // Not in the state yet: starts from what the view shows.
+    expect(step(breast, 1, 25).breast).toEqual({ minutes: 26, custom: true });
+    // Once in the state, a stale `current` is ignored.
+    expect(step(step(breast, 1, 25), 1, 25).breast.minutes).toBe(27);
+    const top = run(breast, { kind: "durationOther", current: 60 });
+    expect(step(top, 1, 60)).toBe(top);
+    const bottom = run(breast, { kind: "durationOther", current: 1 });
+    expect(step(bottom, -1, 1)).toBe(bottom);
+    expect(step(breast, 1, null)).toBe(breast);
+
+    const sleep = run(breast, { kind: "type", type: "sleep" });
+    const twenty = run(sleep, { kind: "durationChip", minutes: 20 });
+    expect(step(twenty, -1, 20).sleep).toEqual({ minutes: 15, custom: true });
+    expect(step(twenty, 1, 20).sleep.minutes).toBe(35);
+    const long = run(sleep, { kind: "durationOther", current: 840 });
+    expect(step(long, 1, 840)).toBe(long);
+    const short = run(sleep, { kind: "durationOther", current: 15 });
+    expect(step(short, -1, 15)).toBe(short);
+  });
+
+  it("keeps one how-long-ago answer per mode", () => {
+    const done = run(
+      initialLateState("left"),
+      { kind: "agoChip", minutes: 10 },
+      { kind: "agoOther" },
+      { kind: "agoStep", dir: -1 },
+    );
+    expect(done.ago).toEqual({ minutes: 9, custom: true });
+    expect(done.startAgo).toEqual({ minutes: 0, custom: false });
+    expect(lateAgo(done)).toBe(done.ago);
+
+    const going = run(
+      done,
+      { kind: "mode", mode: "going" },
+      { kind: "agoChip", minutes: 15 },
+    );
+    expect(going.startAgo).toEqual({ minutes: 15, custom: false });
+    expect(going.ago).toBe(done.ago);
+    expect(lateAgo(going)).toBe(going.startAgo);
+  });
+
+  it("stops the how-long-ago steps at 0 and 240", () => {
+    const zero = run(initialLateState("left"), { kind: "agoOther" });
+    expect(zero.ago).toEqual({ minutes: 0, custom: true });
+    expect(lateReducer(zero, { kind: "agoStep", dir: -1 })).toBe(zero);
+    let far = zero;
+    for (let i = 0; i < 240; i += 1)
+      far = lateReducer(far, { kind: "agoStep", dir: 1 });
+    expect(far.ago.minutes).toBe(240);
+    expect(lateReducer(far, { kind: "agoStep", dir: 1 })).toBe(far);
+  });
+
+  it("is touched only by an event that changed something", () => {
+    const start = initialLateState("left");
+    expect(start.touched).toBe(false);
+    for (const event of [
+      { kind: "type", type: "breast" },
+      { kind: "mode", mode: "done" },
+      { kind: "side", side: "left" },
+      { kind: "agoChip", minutes: 0 },
+    ] as LateEvent[])
+      expect(lateReducer(start, event)).toBe(start);
+    for (const event of [
+      { kind: "type", type: "sleep" },
+      { kind: "mode", mode: "going" },
+      { kind: "side", side: "right" },
+      { kind: "durationChip", minutes: 5 },
+      { kind: "durationOther", current: null },
+      { kind: "agoChip", minutes: 5 },
+      { kind: "agoOther" },
+    ] as LateEvent[])
+      expect(lateReducer(start, event).touched).toBe(true);
+  });
+});
+
+describe("breastDuration and lateDuration (R18)", () => {
+  const start = initialLateState("left");
+
+  it("follows the usual length until the user picks one", () => {
+    expect(breastDuration(start, null)).toEqual({
+      minutes: null,
+      custom: false,
+    });
+    expect(breastDuration(start, 15)).toEqual({ minutes: 15, custom: false });
+    expect(breastDuration(start, 25)).toEqual({ minutes: 25, custom: true });
+    expect(breastDuration(start, 60)).toEqual({ minutes: 60, custom: true });
+  });
+
+  it("keeps the user's pick whatever the usual length", () => {
+    const picked = run(start, { kind: "durationChip", minutes: 20 });
+    expect(breastDuration(picked, 10)).toBe(picked.breast);
+  });
+
+  it("gives sleep its own duration and never the usual length", () => {
+    const sleep = run(start, { kind: "type", type: "sleep" });
+    expect(lateDuration(sleep, 15)).toBe(sleep.sleep);
+    expect(lateDuration(start, 15)).toEqual({ minutes: 15, custom: false });
+  });
+});
+
+describe("lateBlocked and lateReady (R9, R10)", () => {
+  const leftFeed = {
+    id: "l1",
+    type: "breast" as const,
+    details: { side: "left" },
+  };
+
+  it("is blocked by a running timer of the same type, either side", () => {
+    expect(lateBlocked([leftFeed], "breast")).toBe(true);
+    expect(lateBlocked([leftFeed], "sleep")).toBe(false);
+    expect(lateBlocked([], "breast")).toBe(false);
+  });
+
+  it("needs a side and a duration for a finished feed", () => {
+    const none: LateDuration = { minutes: null, custom: false };
+    const some = { minutes: 15, custom: false };
+    const noSide = initialLateState(null);
+    const withSide = initialLateState("right");
+    expect(lateReady({ state: noSide, duration: some, blocked: false })).toBe(
+      false,
+    );
+    expect(lateReady({ state: withSide, duration: none, blocked: false })).toBe(
+      false,
+    );
+    expect(lateReady({ state: withSide, duration: some, blocked: false })).toBe(
+      true,
+    );
+    // A running timer does not stop a finished entry.
+    expect(lateReady({ state: withSide, duration: some, blocked: true })).toBe(
+      true,
+    );
+  });
+
+  it("needs only a duration for a finished sleep", () => {
+    const sleep = run(initialLateState(null), { kind: "type", type: "sleep" });
+    expect(
+      lateReady({ state: sleep, duration: sleep.sleep, blocked: false }),
+    ).toBe(false);
+    expect(
+      lateReady({
+        state: sleep,
+        duration: { minutes: 45, custom: false },
+        blocked: false,
+      }),
+    ).toBe(true);
+  });
+
+  it("needs a side and no running timer while still going", () => {
+    const none: LateDuration = { minutes: null, custom: false };
+    const going = run(initialLateState("left"), {
+      kind: "mode",
+      mode: "going",
+    });
+    expect(lateReady({ state: going, duration: none, blocked: false })).toBe(
+      true,
+    );
+    expect(lateReady({ state: going, duration: none, blocked: true })).toBe(
+      false,
+    );
+    const noSide = run(initialLateState(null), { kind: "mode", mode: "going" });
+    expect(lateReady({ state: noSide, duration: none, blocked: false })).toBe(
+      false,
+    );
+    const sleep = run(noSide, { kind: "type", type: "sleep" });
+    expect(lateReady({ state: sleep, duration: none, blocked: false })).toBe(
+      true,
+    );
+  });
+});
+
+describe("lateSummary and lateCta (R11, R26)", () => {
+  const none: LateDuration = { minutes: null, custom: false };
+  const min = (minutes: number) => ({ minutes, custom: false });
+  const summary = (
+    state: LateState,
+    duration = none,
+    blocked = false,
+    now = NOW,
+  ) => lateSummary({ state, duration, blocked, now });
+  const right = initialLateState("right");
+  const sleep = run(right, { kind: "type", type: "sleep" });
+
+  it("says a running timer blocks 'still going', before anything else", () => {
+    const going = run(initialLateState(null), { kind: "mode", mode: "going" });
+    expect(summary(going, none, true)).toEqual({
+      title: "Đang có timer bú chạy",
+      sub: "Bấm Dừng ở Hôm nay khi bé bú xong",
+    });
+    expect(
+      summary(run(going, { kind: "type", type: "sleep" }), none, true),
+    ).toEqual({
+      title: "Đang có timer ngủ chạy",
+      sub: "Bấm Dừng ở Hôm nay khi bé dậy",
+    });
+    // Not while a finished entry is being made.
+    expect(summary(right, min(15), true).title).toBe("Bú phải · 15 phút");
+  });
+
+  it("asks for the side, then for the duration", () => {
+    const noSide = initialLateState(null);
+    expect(summary(noSide)).toEqual({
+      title: "Chọn bên bú",
+      sub: "Bấm Trái hoặc Phải ở trên",
+    });
+    expect(summary(run(noSide, { kind: "mode", mode: "going" })).title).toBe(
+      "Chọn bên bú",
+    );
+    expect(summary(right)).toEqual({
+      title: "Chọn thời lượng bú",
+      sub: "Bấm một chip ở trên, hoặc Khác",
+    });
+    expect(summary(sleep)).toEqual({
+      title: "Chọn thời lượng ngủ",
+      sub: "Bấm một chip ở trên, hoặc Khác",
+    });
+  });
+
+  it("sums up a finished entry", () => {
+    expect(summary(right, min(15))).toEqual({
+      title: "Bú phải · 15 phút",
+      sub: "Từ 14:17 đến 14:32 hôm nay",
+    });
+    expect(summary(initialLateState("left"), min(5)).title).toBe(
+      "Bú trái · 5 phút",
+    );
+    const earlier = run(sleep, { kind: "agoChip", minutes: 30 });
+    expect(summary(earlier, min(90))).toEqual({
+      title: "Ngủ · 1 giờ 30 phút",
+      sub: "Từ 12:32 đến 14:02 hôm nay",
+    });
+  });
+
+  it("names the day when the interval starts or ends yesterday", () => {
+    // 00:20 in Vietnam.
+    const night = new Date("2026-12-12T17:20:10Z");
+    expect(summary(sleep, min(120), false, night).sub).toBe(
+      "Từ 22:20 hôm qua đến 00:20 hôm nay",
+    );
+    const earlier = run(sleep, { kind: "agoChip", minutes: 30 });
+    expect(summary(earlier, min(120), false, night).sub).toBe(
+      "Từ 21:50 đến 23:50 hôm qua",
+    );
+  });
+
+  it("sums up a timer about to start", () => {
+    const going = run(
+      right,
+      { kind: "mode", mode: "going" },
+      { kind: "agoChip", minutes: 10 },
+    );
+    expect(summary(going)).toEqual({
+      title: "Đang bú phải · từ 14:22",
+      sub: "Đồng hồ chạy tiếp, bú xong thì bấm Dừng",
+    });
+    expect(summary(run(going, { kind: "side", side: "left" })).title).toBe(
+      "Đang bú trái · từ 14:22",
+    );
+    expect(summary(run(going, { kind: "type", type: "sleep" }))).toEqual({
+      title: "Đang ngủ · từ 14:22",
+      sub: "Đồng hồ chạy tiếp, bé dậy thì bấm Dừng",
+    });
+    expect(lateCta(going, NOW)).toBe("Bấm giờ từ 14:22");
+    expect(lateCta(right, NOW)).toBe("Lưu");
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ**

Run: `bunx vitest run lib/rules/lateEntry.test.ts`
Expected: FAIL, `TypeError: initialLateState is not a function` (file test dựng trạng thái ngay ở mức `describe`, nên cả file không chạy); `Test Files  1 failed (1)`, `Tests  no tests`.

- [x] **Step 3: Commit test**

```bash
git add lib/rules/lateEntry.test.ts
git commit -m "test(late): sheet state and summary" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Viết code (Patch 4)**

```diff
diff --git a/lib/rules/lateEntry.ts b/lib/rules/lateEntry.ts
index 7be931a..c0886fb 100644
--- a/lib/rules/lateEntry.ts
+++ b/lib/rules/lateEntry.ts
@@ -1,7 +1,7 @@
 import type { LogLike } from "./describeLog";
 import { formatMinutes } from "./hero";
-import { formatVnTime } from "./time";
-import type { RunningLog } from "./timer";
+import { formatVnTime, vnDateString } from "./time";
+import type { BreastSide, RunningLog } from "./timer";
 
 // Spec 2026-12-13: "Ghi sau", a breast feed or a sleep logged after the fact
 // from "how long" and "how long ago" instead of clock times.
@@ -182,3 +182,219 @@ export function overlapText(log: LogLike): string {
 export function lateBlocked(running: RunningLog[], type: LateType): boolean {
   return running.some((log) => log.type === type);
 }
+
+export type LateDuration = { minutes: number | null; custom: boolean };
+export type LateAgo = { minutes: number; custom: boolean };
+
+// R53: everything the sheet remembers.
+export type LateState = {
+  type: LateType;
+  mode: LateMode;
+  side: BreastSide | null;
+  // null minutes: not chosen yet (breast then follows the usual length).
+  breast: LateDuration;
+  sleep: LateDuration;
+  // "Xong lúc nào?" and "Bé bắt đầu … từ lúc nào?" keep separate answers.
+  ago: LateAgo;
+  startAgo: LateAgo;
+  touched: boolean;
+};
+
+export type LateEvent =
+  | { kind: "type"; type: LateType }
+  | { kind: "mode"; mode: LateMode }
+  | { kind: "side"; side: BreastSide }
+  | { kind: "durationChip"; minutes: number }
+  | { kind: "durationOther"; current: number | null }
+  | { kind: "durationStep"; dir: -1 | 1; current: number | null }
+  | { kind: "agoChip"; minutes: number }
+  | { kind: "agoOther" }
+  | { kind: "agoStep"; dir: -1 | 1 };
+
+export function initialLateState(suggestSide: BreastSide | null): LateState {
+  return {
+    type: "breast",
+    mode: "done",
+    side: suggestSide,
+    breast: { minutes: null, custom: false },
+    sleep: { minutes: null, custom: false },
+    ago: { minutes: 0, custom: false },
+    startAgo: { minutes: 0, custom: false },
+    touched: false,
+  };
+}
+
+function withDuration(state: LateState, next: LateDuration): LateState {
+  const now = state[state.type];
+  if (now.minutes === next.minutes && now.custom === next.custom) return state;
+  return { ...state, [state.type]: next, touched: true };
+}
+
+function withAgo(state: LateState, next: LateAgo): LateState {
+  const key = state.mode === "done" ? "ago" : "startAgo";
+  const now = state[key];
+  if (now.minutes === next.minutes && now.custom === next.custom) return state;
+  return { ...state, [key]: next, touched: true };
+}
+
+// R53. An event that changes nothing returns the same object, which is how a
+// held − or + button learns that it reached the limit.
+export function lateReducer(state: LateState, event: LateEvent): LateState {
+  switch (event.kind) {
+    case "type":
+      return event.type === state.type
+        ? state
+        : { ...state, type: event.type, touched: true };
+    case "mode":
+      return event.mode === state.mode
+        ? state
+        : { ...state, mode: event.mode, touched: true };
+    case "side":
+      return event.side === state.side
+        ? state
+        : { ...state, side: event.side, touched: true };
+    case "durationChip":
+      return withDuration(state, { minutes: event.minutes, custom: false });
+    case "durationOther":
+      return withDuration(state, {
+        minutes: event.current ?? DURATION_OTHER_START[state.type],
+        custom: true,
+      });
+    case "durationStep": {
+      const base = state[state.type].minutes ?? event.current;
+      if (base === null) return state;
+      const { min, max, step } = DURATION_LIMIT[state.type];
+      return withDuration(state, {
+        minutes: clamp(base + event.dir * step, min, max),
+        custom: true,
+      });
+    }
+    case "agoChip":
+      return withAgo(state, { minutes: event.minutes, custom: false });
+    case "agoOther":
+      return withAgo(state, { minutes: lateAgo(state).minutes, custom: true });
+    case "agoStep":
+      return withAgo(state, {
+        minutes: clamp(lateAgo(state).minutes + event.dir, 0, AGO_MAX),
+        custom: true,
+      });
+  }
+}
+
+// The "how long ago" answer of the current mode.
+export function lateAgo(state: LateState): LateAgo {
+  return state.mode === "done" ? state.ago : state.startAgo;
+}
+
+// R18: the breast duration in use. Until the user picks one it follows the
+// usual length; a usual length that is not a chip shows in the "Khác" row.
+export function breastDuration(
+  state: LateState,
+  usual: number | null,
+): LateDuration {
+  if (state.breast.minutes !== null) return state.breast;
+  if (usual === null) return { minutes: null, custom: false };
+  const chip = DURATION_CHIPS.breast.some((c) => c.minutes === usual);
+  return { minutes: usual, custom: !chip };
+}
+
+// R18: the duration in use for the current type.
+export function lateDuration(
+  state: LateState,
+  usual: number | null,
+): LateDuration {
+  return state.type === "breast" ? breastDuration(state, usual) : state.sleep;
+}
+
+// R10.
+export function lateReady(input: {
+  state: LateState;
+  duration: LateDuration;
+  blocked: boolean;
+}): boolean {
+  const { state, duration, blocked } = input;
+  if (state.type === "breast" && state.side === null) return false;
+  if (state.mode === "going") return !blocked;
+  return duration.minutes !== null;
+}
+
+const SIDE_TEXT: Record<BreastSide, string> = { left: "trái", right: "phải" };
+
+function dayWords(start: Date, end: Date, now: Date): string {
+  const today = vnDateString(now);
+  const from = formatVnTime(start);
+  const to = formatVnTime(end);
+  if (vnDateString(end) !== today) return `Từ ${from} đến ${to} hôm qua`;
+  if (vnDateString(start) !== today)
+    return `Từ ${from} hôm qua đến ${to} hôm nay`;
+  return `Từ ${from} đến ${to} hôm nay`;
+}
+
+// R11: the two lines of the summary card. `blocked` only matters while "still
+// going" is chosen.
+export function lateSummary(input: {
+  state: LateState;
+  duration: LateDuration;
+  blocked: boolean;
+  now: Date;
+}): { title: string; sub: string } {
+  const { state, duration, blocked, now } = input;
+  const breast = state.type === "breast";
+  if (state.mode === "going" && blocked)
+    return breast
+      ? {
+          title: "Đang có timer bú chạy",
+          sub: "Bấm Dừng ở Hôm nay khi bé bú xong",
+        }
+      : {
+          title: "Đang có timer ngủ chạy",
+          sub: "Bấm Dừng ở Hôm nay khi bé dậy",
+        };
+  if (breast && state.side === null)
+    return { title: "Chọn bên bú", sub: "Bấm Trái hoặc Phải ở trên" };
+  const name = breast ? `bú ${SIDE_TEXT[state.side ?? "left"]}` : "ngủ";
+  if (state.mode === "going") {
+    const { start } = lateTimes({
+      mode: "going",
+      durationMin: 0,
+      agoMin: state.startAgo.minutes,
+      now,
+    });
+    return {
+      title: `Đang ${name} · từ ${formatVnTime(start)}`,
+      sub: breast
+        ? "Đồng hồ chạy tiếp, bú xong thì bấm Dừng"
+        : "Đồng hồ chạy tiếp, bé dậy thì bấm Dừng",
+    };
+  }
+  if (duration.minutes === null)
+    return {
+      title: breast ? "Chọn thời lượng bú" : "Chọn thời lượng ngủ",
+      sub: "Bấm một chip ở trên, hoặc Khác",
+    };
+  const { start, end } = lateTimes({
+    mode: "done",
+    durationMin: duration.minutes,
+    agoMin: state.ago.minutes,
+    now,
+  });
+  const length = formatMinutes(duration.minutes);
+  return {
+    title: breast
+      ? `Bú ${SIDE_TEXT[state.side ?? "left"]} · ${length}`
+      : `Ngủ · ${length}`,
+    sub: dayWords(start, end ?? start, now),
+  };
+}
+
+// R26: the text of the main button.
+export function lateCta(state: LateState, now: Date): string {
+  if (state.mode === "done") return "Lưu";
+  const { start } = lateTimes({
+    mode: "going",
+    durationMin: 0,
+    agoMin: state.startAgo.minutes,
+    now,
+  });
+  return `Bấm giờ từ ${formatVnTime(start)}`;
+}
```

- [x] **Step 5: Chạy để thấy xanh**

Run: `bunx vitest run lib/rules/lateEntry.test.ts && bun run typecheck && bunx vitest run`
Expected: `Tests  38 passed (38)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  224 passed (224)`, `Tests  2205 passed (2205)`.

- [x] **Step 6: Commit code**

```bash
git add lib/rules/lateEntry.ts
git commit -m "feat(late): sheet state and summary" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Run: `git log --oneline -4`
Expected: 4 commit của plan A, `feat(late): sheet state and summary` đứng đầu. Plan A xong; chưa có gì đổi trên màn hình. Chạy tiếp plan B.

## Kết quả thực thi (2026-12-13)

- Task 1 Step 0: nhánh `feat/kim-bun-ghi-sau` tạo từ `main` @ `58c7f0a`; `Test Files  223 passed (223)`, `Tests  2167 passed (2167)`; `git status --short` chỉ có spec và bốn plan untracked.
- Task 1: Patch 1 áp sạch; đỏ `Error: Cannot find module './lateEntry'`, `Test Files  1 failed (1)`, `Tests  no tests`; commit `aff5822`. Patch 2 áp sạch; `Tests  18 passed (18)`; typecheck sạch; cả bộ `Test Files  224 passed (224)`, `Tests  2185 passed (2185)`; commit `9e50199`.
- Task 2: Patch 3 áp sạch; đỏ `TypeError: initialLateState is not a function`, `Test Files  1 failed (1)`, `Tests  no tests`; commit `c59e098`. Patch 4 áp sạch; `Tests  38 passed (38)`; typecheck sạch; cả bộ `Test Files  224 passed (224)`, `Tests  2205 passed (2205)`; commit `0b4cccd`.
- Mọi số khớp `Expected` của plan. Nhánh có 4 commit của plan A, chưa push. Chưa có gì đổi trên màn hình.
