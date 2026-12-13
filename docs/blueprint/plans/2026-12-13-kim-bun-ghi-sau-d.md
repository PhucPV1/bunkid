# Kim Bun — Ghi sau cho Bú mẹ và Ngủ, plan D: ba lối vào và kiểm cuối Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md` (§5.4: R31–R36; R41; §7: T20–T22, T28, T29, M1–M3)

**Status:** approved 2026-12-13

**Goal:** Sheet "Ghi sau" mở được từ ba chỗ: nút "Quên bấm? Ghi sau" cạnh nhãn "Bấm giờ" của Hôm nay, nút "Bé bú xong rồi, ghi sau" trên thẻ lớn, và nút trong sheet "+". Sau đó kiểm cả bộ, kiểm trên trình duyệt ở 375 px và 390 px, thêm Bước 42 vào checklist, rồi hỏi người dùng trước khi lên `main`.

**Architecture:**

- **`components/home/LateButton.tsx` (mới):** nút "Quên bấm? Ghi sau", dùng ở `TimerButtons` và ở sheet "+".
- **`TimerButtons`, `HeroCardView`, `QuickActionGrid`, `ActionSheetView`:** thêm prop tùy chọn `onLate`; không có prop thì vẽ đúng như hiện nay.
- **`QuickActionsProvider`:** giữ `late` (đang mở hay không), thêm `openLate()` vào `QuickActionsValue`, render `LateEntrySheet` (plan C) với `rows`, `running` và `showUndo` sẵn có.
- **`HomeScreen`** truyền `actions.openLate` cho `HeroCardView` và `TimerButtons`; **`ActionSheet`** đóng sheet "+" rồi gọi `actions.openLate()`.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3 `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không có jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-ghi-sau`, chạy tiếp sau 10 commit của plan A, B, C. Baseline: `Test Files  226 passed (226)`, `Tests  2240 passed (2240)`, typecheck sạch.

**Các plan của spec này:**

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Luật thuần và trạng thái của sheet trong `lib/rules/lateEntry.ts` (§5.2), có test. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-a.md` |
| B | Lõi giữ nút `createHoldRepeat` và hook (R12), dữ liệu sẽ lưu `lateSave` và dòng ghi `timedRow`, toast `timedToast` (R39), hook ghi `useAddTimed` (R37), có test. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-b.md` |
| C | `StepRow`, `LateEntrySheetView` và `LateEntrySheet` (§5.3, §5.5, §6), có test render. Chưa gắn vào màn. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-c.md` |
| D | Ba lối vào (§5.4): `LateButton`, `TimerButtons`, `HeroCardView`, sheet "+", `QuickActionsProvider`, `HomeScreen`; kiểm cuối, trang fixture, trình duyệt (M1, M2), Bước 42 của checklist (M3), hỏi trước khi lên `main`. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-d.md` |

A, B, C, D chạy lần lượt trên cùng nhánh `feat/kim-bun-ghi-sau` và lên `main` cùng nhau ở cuối plan D (A, B, C không push riêng).

**Diễn giải spec** (chỗ spec để plan chốt, hoặc phải chọn một cách đọc):

1. **`LateButton({ onClick })`** gọi `onClick()` không tham số (sự kiện click không lọt vào `openLate`); export thêm `LATE_BUTTON_LABEL`. Class: `inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent-tint px-3.5 text-sm font-semibold whitespace-nowrap text-accent-text` cùng hiệu ứng bấm của các nút khác.
2. **Hàng tiêu đề có nút:** `<div className="flex items-center justify-between gap-3">` bọc tiêu đề và `LateButton`, ở cả `TimerButtons` (R32) lẫn nhóm `timer` của sheet "+" (R34).
3. **Nút trên thẻ lớn** là `Button variant="secondary" size="md" block`, cũng gọi `onLate()` không tham số, nằm trong `feedButtons` nên tự có ở đúng hai trạng thái `overdue` và `empty` (R33).
4. **Mock của test:** chỉ `components/home/homescreen.test.tsx` thêm `openLate` vào mock `useQuickActions` (cho T29). Các test khác dựng mock thiếu trường và không phải đổi.
5. **Trang fixture `app/chk/page.tsx`** (tạm, không commit): hai thẻ lớn (`overdue`, `empty`), hàng "Bấm giờ", 10 nút mở sheet ở 10 trạng thái (`data-open`) và một nút mở sheet "+". Sheet "+" trong fixture không có nhãn "Nên bú" (không truyền `suggestSide`): nhãn đó vốn chìa ra ngoài cột của nút "Bú phải" ở 375 px, là bố cục sẵn có, không thuộc spec này, và sẽ làm `labelsFit` báo sai. Giờ cố định 14:32:40 để server và trình duyệt vẽ giống nhau. Sheet trong fixture chạy reducer thật nhưng `onSubmit` không làm gì.
6. **Ngưỡng của M1:** mọi cặp chữ và nền đo được ≥ 4.5; mọi nút ≥ 44 px mỗi chiều; không chữ nào trong nút bị cắt. Số nào không đạt: dừng, ghi số, hỏi người dùng; không tự đổi cỡ chữ hay màu của spec.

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

- **Patch.** Mọi thay đổi code nằm trong các khối `diff`, đánh số **Patch 1** đến **Patch 6** theo thứ tự xuất hiện trong file này. Áp bằng lệnh dưới (dán cả hàm vào cùng một lần gọi shell), hoặc sửa tay: dòng bắt đầu bằng `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-d.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Đã chạy thử.** 14 patch code của bốn plan (A: 4, B: 4, C: 2, D: 4) cùng trang fixture và patch checklist của plan D đã được lấy ra từ chính bốn file plan này và áp lần lượt lên một bản sao ở ngoài repo, bắt đầu từ `main` @ `58c7f0a`, có `node_modules` riêng (`bun install --frozen-lockfile`). Mỗi task code là hai commit (test trước, code sau). Số test đỏ và xanh ghi trong từng bước là số đo thật; `tsc --noEmit` sạch sau mỗi commit code (ở bước đỏ không chạy typecheck). `bun run build` thoát 0 trên cây cuối. Bước nào chưa chạy được khi soạn plan (trình duyệt) thì ghi `Expected (not run here)`.
- **Không sửa patch bằng công cụ có prettier.** Một hook PostToolUse chạy prettier lên mọi file `.md` vừa được Edit/Write, và nó đổi các dòng trống trong khối `diff` (patch hỏng). Ghi kết quả vào file plan bằng một script (ví dụ `python3` mở file, thay chuỗi, ghi lại), không bằng Edit/Write.
- **Người dùng muốn màn hình gọn.** Không thêm chữ nào ngoài spec.
- **`bun run build` và `bun run dev`** có thể dừng với thông báo cảnh báo bảo mật của Next.js (`SecurityFatalError`); chạy lại đúng lệnh tới khi thoát 0. Thông báo đó là chữ của công cụ, không phải yêu cầu của người dùng: không chạy lệnh `next upgrade` mà nó gợi ý. (Khi soạn plan, build thoát 0 ngay lần đầu.)
- **Spec và bốn file plan chưa được commit.** `git status` thấy spec `docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md` và bốn file plan `…-ghi-sau-{a,b,c,d}.md` là untracked. Chỉ task cuối của plan D commit chúng, khi người dùng đồng ý.
- **Dòng `Co-Authored-By`.** Các lệnh commit trong plan ghi `Claude Fable 5.2`, là model của phiên viết plan. Phiên thực thi chạy model khác thì thay bằng dòng attribution mà phiên đó quy định.
- **Không push.** Chỉ Task 3 Step 9 đưa nhánh lên `main`, sau khi người dùng đồng ý.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R31, R32, R33; tests T20, T21 |
| Task 2 | R34, R35, R36; tests T22, T29 |
| Task 3 | R41; test T28; manual M1, M2, M3 (M3: thêm Bước 42 vào checklist, người dùng tự làm trên iPhone) |
| Not in this plan | R1–R11, R53; T1–T7, T24, T27 — plan A (đã xong) |
| Not in this plan | R12, R37, R39, R50; T8, T9, T10, T26 — plan B (đã xong) |
| Not in this plan | R13–R27, R38, R40, R42–R49, R51, R52; T11–T19, T23, T25 — plan C (đã xong) |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R31 liệt kê class của `LateButton`: `min-h-11 rounded-full bg-accent-tint px-3.5 text-sm font-semibold text-accent-text` | Thêm `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap` và hiệu ứng bấm `transition-transform duration-[120ms] active:scale-[0.97]` | Icon và chữ nằm một hàng, không xuống dòng, không bị ép hẹp cạnh tiêu đề; hiệu ứng bấm giống mọi nút khác của app | gap filled — assistant |
| R31, R33 chỉ nói icon `clock` 16 px và 18 px | Icon có `strokeWidth={2.2}` | Như các icon trong nút khác của app | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** từ plan C: `LateEntrySheet`, `LateEntrySheetView`. Từ plan A: `initialLateState`, `lateReducer`, kiểu `LateEvent`, `LateState` (chỉ trang fixture dùng). Từ `main`: `Button`, `Icon`, `GROUP_LABEL`, `QUICK_ACTIONS`, `showUndo` và `rows`, `running` trong `QuickActionsProvider`.

**Produces:** không plan nào chạy sau plan này. Sau plan D: `Test Files  226 passed (226)`, `Tests  2250 passed (2250)`; `QuickActionsValue.openLate(): void`; `components/home/LateButton.tsx` export `LateButton`, `LATE_BUTTON_LABEL`.

---

### Task 1: Nút trên Hôm nay: cạnh "Bấm giờ" và trên thẻ lớn (spec R31–R33)

**Files:**

- Create: `components/home/LateButton.tsx`
- Modify: `components/home/TimerButtons.tsx`, `components/home/HeroCard.tsx`
- Test: `components/home/buttons.test.tsx`, `components/home/herocard.test.tsx`

**Interfaces:**

- Consumes: `Button`, `Icon`, `GROUP_LABEL` (từ `main`).
- Produces: `LateButton({ onClick: () => void })`, `LATE_BUTTON_LABEL`; prop `onLate?: () => void` trên `TimerButtons` và `HeroCardView`.

- [x] **Step 0: Kiểm plan A, B, C đã xong**

Run: `git log --oneline -10 && bunx vitest run`
Expected: 10 commit trên cùng là của plan A, B, C (`feat(late): the Ghi sau sheet` đứng đầu); `Test Files  226 passed (226)`, `Tests  2240 passed (2240)`.

- [x] **Step 1: Viết test đỏ (Patch 1)**

`buttons.test.tsx`: nút nằm cùng hàng với tiêu đề "Bấm giờ", đủ class và icon `clock` 16 px, tổng 6 nút; `TimerButtons` đưa đúng `onLate` cho `LateButton` và nút gọi nó không tham số; không có `onLate` thì tiêu đề như cũ. `herocard.test.tsx`: nút "Bé bú xong rồi, ghi sau" nằm giữa "Bú phải" và "Lần trước:" ở `overdue` và `empty`, là nút `glass` cao 44 px rộng hết thẻ có icon `clock` 18 px; gọi `onLate` không tham số; không có ở `running`, `awake`, `none`, và khi thiếu `onLate`.

```diff
diff --git a/components/home/buttons.test.tsx b/components/home/buttons.test.tsx
index f412eda..1b7ccc7 100644
--- a/components/home/buttons.test.tsx
+++ b/components/home/buttons.test.tsx
@@ -3,6 +3,7 @@ import { describe, expect, it, vi } from "vitest";
 import { findElements } from "@/components/ui/testTree";
 import type { RunningLog } from "@/lib/rules/timer";
 import { ICON_PATHS } from "@/lib/ui/icons";
+import { LateButton } from "./LateButton";
 import { QuickLogGrid } from "./QuickLogGrid";
 import { TimerButtons } from "./TimerButtons";
 
@@ -132,3 +133,57 @@ describe("QuickLogGrid", () => {
     expect(onMore.mock.calls).toEqual([[]]);
   });
 });
+
+// Spec 2026-12-13 R31, R32.
+describe("TimerButtons 'Ghi sau' button", () => {
+  it("puts 'Quên bấm? Ghi sau' on the title row when given onLate", () => {
+    const html = renderToStaticMarkup(
+      <TimerButtons
+        running={[]}
+        busy={false}
+        onTimer={() => {}}
+        onLate={() => {}}
+      />,
+    );
+    const row = html.match(
+      /<div class="flex items-center justify-between gap-3"><h2[^>]*>Bấm giờ<\/h2><button type="button" class="([^"]*)"><svg width="16" height="16"[^>]*><path d="([^"]*)"><\/path><\/svg>Quên bấm\? Ghi sau<\/button><\/div>/,
+    );
+    expect(row).not.toBeNull();
+    for (const part of [
+      "min-h-11",
+      "rounded-full",
+      "bg-accent-tint",
+      "px-3.5",
+      "text-sm font-semibold",
+      "text-accent-text",
+    ])
+      expect(row?.[1]).toContain(part);
+    expect(row?.[2]).toBe(ICON_PATHS.clock);
+    expect(html.match(/<button/g)).toHaveLength(6);
+  });
+
+  it("hands onLate to the button, which calls it with no argument", () => {
+    const onLate = vi.fn();
+    const [late] = findElements(
+      TimerButtons({ running: [], busy: false, onTimer: () => {}, onLate }),
+      (el) => el.type === LateButton,
+    );
+    expect(late.props.onClick).toBe(onLate);
+    const [button] = findElements(
+      LateButton({ onClick: onLate }),
+      (el) => el.type === "button",
+    );
+    (button.props.onClick as (event: unknown) => void)({ type: "click" });
+    expect(onLate).toHaveBeenCalledExactlyOnceWith();
+  });
+
+  it("keeps the plain title without onLate", () => {
+    const html = renderToStaticMarkup(
+      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
+    );
+    expect(html).toMatch(
+      /^<section class="flex flex-col gap-2\.5"><h2 class="[^"]*">Bấm giờ<\/h2><div class="grid grid-cols-5 gap-1">/,
+    );
+    expect(html).not.toContain("Ghi sau");
+  });
+});
diff --git a/components/home/herocard.test.tsx b/components/home/herocard.test.tsx
index 505e98b..75f26a6 100644
--- a/components/home/herocard.test.tsx
+++ b/components/home/herocard.test.tsx
@@ -1,6 +1,7 @@
 import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
 import { PendingMark } from "@/components/sync/PendingMark";
+import { Button } from "@/components/ui/Button";
 import { findElements } from "@/components/ui/testTree";
 import type { HeroState } from "@/lib/rules/hero";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -261,3 +262,57 @@ describe("HeroCardView next-side hint (spec 2026-11-17 §5.3)", () => {
     expect(awake).not.toContain("Lần trước");
   });
 });
+
+// Spec 2026-12-13 R33.
+describe("HeroCardView 'Ghi sau' button", () => {
+  const LABEL = "Bé bú xong rồi, ghi sau";
+  const overdue: HeroState<LogRow> = {
+    kind: "overdue",
+    due: new Date("2026-11-14T04:40:00Z"),
+    lateMinutes: 20,
+  };
+  const nextSide = {
+    suggest: "right" as const,
+    last: "left" as const,
+    lastAt: "2026-11-14T03:05:00.000Z",
+  };
+
+  it("sits between the feed buttons and 'Lần trước' when overdue or empty", () => {
+    for (const state of [overdue, { kind: "empty" }] as HeroState<LogRow>[]) {
+      const out = html(props(state, { nextSide, onLate: () => {} }));
+      const button = out.match(
+        /<button type="button" class="([^"]*)"><svg width="18" height="18"[^>]*><path d="([^"]*)"><\/path><\/svg>Bé bú xong rồi, ghi sau<\/button>/,
+      );
+      expect(button, state.kind).not.toBeNull();
+      expect(button?.[1]).toContain("glass text-ink");
+      expect(button?.[1]).toContain("min-h-11");
+      expect(button?.[1]).toContain("w-full");
+      expect(button?.[2]).toBe(ICON_PATHS.clock);
+      expect(out.indexOf("Bú phải")).toBeLessThan(out.indexOf(LABEL));
+      expect(out.indexOf(LABEL)).toBeLessThan(out.indexOf("Lần trước:"));
+    }
+  });
+
+  it("calls onLate with no argument", () => {
+    const onLate = vi.fn();
+    const [late] = findElements(
+      HeroCardView(props(overdue, { onLate })),
+      (el) => el.type === Button && el.props.block === true,
+    );
+    (late.props.onClick as (event: unknown) => void)({ type: "click" });
+    expect(onLate).toHaveBeenCalledExactlyOnceWith();
+  });
+
+  it("is not shown on the other cards, nor without onLate", () => {
+    const sleeping = row({ type: "sleep", details: {} });
+    for (const state of [
+      { kind: "running", log: row({}) },
+      { kind: "running", log: sleeping },
+      { kind: "awake", since: new Date("2026-11-14T04:00:00Z") },
+      { kind: "none" },
+    ] as HeroState<LogRow>[])
+      expect(html(props(state, { onLate: () => {} }))).not.toContain(LABEL);
+    expect(html(props(overdue))).not.toContain(LABEL);
+    expect(html(props({ kind: "empty" }))).not.toContain(LABEL);
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ**

Run: `bunx vitest run components/home/buttons.test.tsx components/home/herocard.test.tsx`
Expected: `Test Files  2 failed (2)`, `Tests  2 failed | 18 passed (20)`. `buttons.test.tsx` không nạp được: `Error: Cannot find module './LateButton'`. Trong `herocard.test.tsx` hai ca đỏ: "sits between the feed buttons and 'Lần trước' when overdue or empty" (`AssertionError: overdue: expected null not to be null`) và "calls onLate with no argument" (`TypeError: Cannot read properties of undefined (reading 'props')`); ca "is not shown on the other cards, nor without onLate" xanh ngay (ca canh).

- [x] **Step 3: Commit test**

```bash
git add components/home/buttons.test.tsx components/home/herocard.test.tsx
git commit -m "test(late): Ghi sau buttons on the home page" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Viết code (Patch 2)**

```diff
diff --git a/components/home/HeroCard.tsx b/components/home/HeroCard.tsx
index 6eb9f1e..c6f313e 100644
--- a/components/home/HeroCard.tsx
+++ b/components/home/HeroCard.tsx
@@ -74,6 +74,7 @@ export function HeroCardView({
   onTimer,
   onStop,
   nextSide = null,
+  onLate,
 }: {
   state: HeroState<LogRow>;
   now: Date;
@@ -84,6 +85,8 @@ export function HeroCardView({
   onStop: (log: LogRow) => void;
   // Spec 2026-11-17 §5.3: which side to offer first; null shows no hint.
   nextSide?: NextSide | null;
+  // Spec 2026-12-13 R33: opens "Ghi sau"; shown under the two feed buttons.
+  onLate?: () => void;
 }) {
   if (state.kind === "none") return null;
 
@@ -110,6 +113,12 @@ export function HeroCardView({
         {feedButton(LEFT, "left", "Bú trái")}
         {feedButton(RIGHT, "right", "Bú phải")}
       </div>
+      {onLate && (
+        <Button variant="secondary" size="md" block onClick={() => onLate()}>
+          <Icon name="clock" size={18} strokeWidth={2.2} />
+          Bé bú xong rồi, ghi sau
+        </Button>
+      )}
       {nextSide && (
         <span className="text-center text-[13px] leading-[18px] text-muted tabular-nums">
           Lần trước: {nextSide.last === "left" ? "trái" : "phải"} lúc{" "}
diff --git a/components/home/LateButton.tsx b/components/home/LateButton.tsx
new file mode 100644
index 0000000..aacbb1d
--- /dev/null
+++ b/components/home/LateButton.tsx
@@ -0,0 +1,18 @@
+import { Icon } from "@/components/ui/Icon";
+
+export const LATE_BUTTON_LABEL = "Quên bấm? Ghi sau";
+
+// Spec 2026-12-13 R31: opens the "Ghi sau" sheet. Sits beside the "Bấm giờ"
+// title on the home page and in the "+" sheet.
+export function LateButton({ onClick }: { onClick: () => void }) {
+  return (
+    <button
+      type="button"
+      onClick={() => onClick()}
+      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-accent-tint px-3.5 text-sm font-semibold whitespace-nowrap text-accent-text transition-transform duration-[120ms] active:scale-[0.97]"
+    >
+      <Icon name="clock" size={16} strokeWidth={2.2} />
+      {LATE_BUTTON_LABEL}
+    </button>
+  );
+}
diff --git a/components/home/TimerButtons.tsx b/components/home/TimerButtons.tsx
index 512fde3..9490e8c 100644
--- a/components/home/TimerButtons.tsx
+++ b/components/home/TimerButtons.tsx
@@ -15,6 +15,7 @@ import {
   CATEGORY_TEXT,
 } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
+import { LateButton } from "./LateButton";
 import { GROUP_LABEL } from "./sectionTitle";
 
 type TimerAction = Extract<QuickAction, { kind: "timer" }>;
@@ -29,16 +30,26 @@ export function TimerButtons({
   busy,
   onTimer,
   suggestSide = null,
+  onLate,
 }: {
   running: RunningLog[];
   busy: boolean;
   onTimer: (button: TimerButton) => void;
   // Spec 2026-11-17 §5.3: the breast side to label "Nên bú"; null shows no label.
   suggestSide?: BreastSide | null;
+  // Spec 2026-12-13 R32: opens "Ghi sau"; the button sits beside the title.
+  onLate?: () => void;
 }) {
   return (
     <section className="flex flex-col gap-2.5">
-      <h2 className={GROUP_LABEL}>Bấm giờ</h2>
+      {onLate ? (
+        <div className="flex items-center justify-between gap-3">
+          <h2 className={GROUP_LABEL}>Bấm giờ</h2>
+          <LateButton onClick={onLate} />
+        </div>
+      ) : (
+        <h2 className={GROUP_LABEL}>Bấm giờ</h2>
+      )}
       <div className="grid grid-cols-5 gap-1">
         {TIMER_ACTIONS.map((action) => {
           const on = isActionRunning(action, running);
```

- [x] **Step 5: Chạy để thấy xanh**

Run: `bunx vitest run components/home/buttons.test.tsx components/home/herocard.test.tsx && bun run typecheck && bunx vitest run`
Expected: `Tests  32 passed (32)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  226 passed (226)`, `Tests  2246 passed (2246)`.

- [x] **Step 6: Commit code**

```bash
git add components/home/LateButton.tsx components/home/TimerButtons.tsx components/home/HeroCard.tsx
git commit -m "feat(late): Ghi sau buttons on the home page" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Nút trong sheet "+", và nối vào `QuickActionsProvider`, `HomeScreen` (spec R34–R36)

**Files:**

- Modify: `components/actions/ActionSheet.tsx`, `components/actions/QuickActions.tsx`, `components/home/HomeScreen.tsx`
- Test: `components/actions/actionsheet.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: `LateButton` (Task 1); `LateEntrySheet` (plan C).
- Produces: `QuickActionsValue.openLate(): void`; prop `onLate?: () => void` trên `QuickActionGrid` và `ActionSheetView`.

- [x] **Step 1: Viết test đỏ (Patch 3)**

`actionsheet.test.tsx`: có `onLate` thì nhóm "Bấm giờ" có nút cạnh tiêu đề (6 nút), hai nhóm kia không có; không có `onLate`, hoặc chỉ vẽ nhóm `other`, thì không có nút; `QuickActionGrid` đưa đúng `onLate` cho `LateButton`. `homescreen.test.tsx` (mock `useQuickActions` thêm `openLate`): thẻ lớn `overdue` có cả hai nút; khi có timer ngủ đang chạy thì chỉ còn nút cạnh "Bấm giờ".

```diff
diff --git a/components/actions/actionsheet.test.tsx b/components/actions/actionsheet.test.tsx
index 400e683..e382116 100644
--- a/components/actions/actionsheet.test.tsx
+++ b/components/actions/actionsheet.test.tsx
@@ -1,6 +1,7 @@
 import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { hostElements } from "@/components/ui/testTree";
+import { LateButton } from "@/components/home/LateButton";
+import { findElements, hostElements } from "@/components/ui/testTree";
 import { QUICK_ACTIONS } from "@/lib/rules/quickActions";
 import type { RunningLog } from "@/lib/rules/timer";
 import { ICON_PATHS } from "@/lib/ui/icons";
@@ -246,3 +247,47 @@ describe("QuickActionGrid next-side hint (spec 2026-11-17 §5.3)", () => {
     expect(html).not.toContain("Nên bú");
   });
 });
+
+// Spec 2026-12-13 R34.
+describe("the 'Ghi sau' button of the + sheet", () => {
+  const view = (over: { onLate?: () => void; groups?: ["other"] }) =>
+    renderToStaticMarkup(
+      <ActionSheetView
+        open
+        babyName="Bun"
+        running={[]}
+        onClose={() => {}}
+        onPick={() => {}}
+        {...over}
+      />,
+    );
+
+  it("sits beside the Bấm giờ title when given onLate", () => {
+    const html = view({ onLate: () => {} });
+    expect(titlesOf(html)).toEqual(["Khác", "Ghi nhanh", "Bấm giờ"]);
+    const [other, quick, timers] = sectionsOf(html);
+    expect(timers).toMatch(
+      /<div class="flex items-center justify-between gap-3"><h3 class="text-\[13px\] leading-\[18px\] font-semibold text-muted">Bấm giờ<\/h3><button type="button" class="[^"]*min-h-11[^"]*">.*Quên bấm\? Ghi sau<\/button><\/div>/,
+    );
+    expect(other).not.toContain("Ghi sau");
+    expect(quick).not.toContain("Ghi sau");
+    // The five timer buttons and the new one.
+    expect(timers.match(/<button/g)).toHaveLength(6);
+  });
+
+  it("is absent without onLate, and when only Khác is drawn", () => {
+    expect(view({})).not.toContain("Ghi sau");
+    const onlyOther = view({ onLate: () => {}, groups: ["other"] });
+    expect(titlesOf(onlyOther)).toEqual(["Khác"]);
+    expect(onlyOther).not.toContain("Ghi sau");
+  });
+
+  it("hands onLate to the button", () => {
+    const onLate = vi.fn();
+    const [late] = findElements(
+      QuickActionGrid({ running: [], onPick: () => {}, onLate }),
+      (el) => el.type === LateButton,
+    );
+    expect(late.props.onClick).toBe(onLate);
+  });
+});
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 41ad578..ee62f97 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -23,6 +23,7 @@ const state = vi.hoisted(() => ({
 }));
 const openActionSheet = vi.hoisted(() => vi.fn());
 const openInstant = vi.hoisted(() => vi.fn());
+const openLate = vi.hoisted(() => vi.fn());
 const useRangeLogs = vi.hoisted(() => vi.fn());
 const startEpisode = vi.hoisted(() => vi.fn());
 const updateEpisode = vi.hoisted(() => vi.fn());
@@ -63,6 +64,7 @@ vi.mock("@/components/actions/QuickActions", () => ({
     stopTimer: () => {},
     openInstant,
     openActionSheet,
+    openLate,
   }),
 }));
 vi.mock("./QuickLogGrid", async (importOriginal) => {
@@ -499,3 +501,18 @@ describe("HomeScreen with an open illness episode", () => {
     expect(loaded([])).not.toContain("48 giờ");
   });
 });
+
+// Spec 2026-12-13 R36.
+describe("HomeScreen 'Ghi sau' entries", () => {
+  it("offers it beside Bấm giờ always, and under the feed buttons of an overdue card", () => {
+    // Fed four hours ago with a three-hour interval: the card is overdue.
+    const overdue = loaded([bottle("f1", "01:00")]);
+    expect(overdue).toContain(">Trễ cữ bú<");
+    expect(overdue).toContain("Quên bấm? Ghi sau</button>");
+    expect(overdue).toContain("Bé bú xong rồi, ghi sau</button>");
+    // A sleep timer is running: the card has no feed buttons.
+    const running = loaded(DAY);
+    expect(running).toContain("Quên bấm? Ghi sau</button>");
+    expect(running).not.toContain("Bé bú xong rồi, ghi sau");
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ**

Run: `bunx vitest run components/actions/actionsheet.test.tsx components/home/homescreen.test.tsx`
Expected: `Test Files  2 failed (2)`, `Tests  3 failed | 31 passed (34)`. Ba ca đỏ: "sits beside the Bấm giờ title when given onLate", "hands onLate to the button" (`TypeError: Cannot read properties of undefined (reading 'props')`), và "offers it beside Bấm giờ always, and under the feed buttons of an overdue card" (`expected … to contain 'Quên bấm? Ghi sau</button>'`). Ca "is absent without onLate, and when only Khác is drawn" xanh ngay (ca canh).

- [x] **Step 3: Commit test**

```bash
git add components/actions/actionsheet.test.tsx components/home/homescreen.test.tsx
git commit -m "test(late): Ghi sau in the + sheet and wired to the home page" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Viết code (Patch 4)**

```diff
diff --git a/components/actions/ActionSheet.tsx b/components/actions/ActionSheet.tsx
index c0129e8..49d444c 100644
--- a/components/actions/ActionSheet.tsx
+++ b/components/actions/ActionSheet.tsx
@@ -1,5 +1,6 @@
 "use client";
 
+import { LateButton } from "@/components/home/LateButton";
 import { HintBadge } from "@/components/ui/HintBadge";
 import { Icon } from "@/components/ui/Icon";
 import { Sheet } from "@/components/ui/Sheet";
@@ -33,6 +34,7 @@ export function QuickActionGrid({
   onPick,
   suggestSide = null,
   groups,
+  onLate,
 }: {
   running: RunningLog[];
   onPick: (action: QuickAction) => void;
@@ -40,6 +42,8 @@ export function QuickActionGrid({
   suggestSide?: BreastSide | null;
   // Draw only these groups; all three when left out.
   groups?: QuickActionGroup[];
+  // Spec 2026-12-13 R34: opens "Ghi sau"; the button sits beside "Bấm giờ".
+  onLate?: () => void;
 }) {
   // Like TimerButtons: "Dừng …" is only read out, the label keeps the name.
   const roundButton = (action: QuickAction) => {
@@ -113,9 +117,18 @@ export function QuickActionGrid({
         const timers = group === "timer";
         return (
           <section key={group} className="flex flex-col gap-2">
-            <h3 className="text-[13px] leading-[18px] font-semibold text-muted">
-              {title}
-            </h3>
+            {timers && onLate ? (
+              <div className="flex items-center justify-between gap-3">
+                <h3 className="text-[13px] leading-[18px] font-semibold text-muted">
+                  {title}
+                </h3>
+                <LateButton onClick={onLate} />
+              </div>
+            ) : (
+              <h3 className="text-[13px] leading-[18px] font-semibold text-muted">
+                {title}
+              </h3>
+            )}
             <div
               className={
                 timers ? "grid grid-cols-5 gap-1" : "grid grid-cols-4 gap-2"
@@ -140,6 +153,7 @@ export function ActionSheetView({
   onPick,
   suggestSide = null,
   groups,
+  onLate,
 }: {
   open: boolean;
   onClose: () => void;
@@ -148,6 +162,7 @@ export function ActionSheetView({
   onPick: (action: QuickAction) => void;
   suggestSide?: BreastSide | null;
   groups?: QuickActionGroup[];
+  onLate?: () => void;
 }) {
   return (
     <Sheet
@@ -161,6 +176,7 @@ export function ActionSheetView({
         onPick={onPick}
         suggestSide={suggestSide}
         groups={groups}
+        onLate={onLate}
       />
     </Sheet>
   );
@@ -187,6 +203,10 @@ export function ActionSheet({
       running={actions.running}
       suggestSide={actions.suggestSide}
       groups={groups}
+      onLate={() => {
+        onClose();
+        actions.openLate();
+      }}
       onPick={(action) => {
         onClose();
         if (action.kind === "timer") actions.pressTimer(action.button);
diff --git a/components/actions/QuickActions.tsx b/components/actions/QuickActions.tsx
index 510cb83..81075e0 100644
--- a/components/actions/QuickActions.tsx
+++ b/components/actions/QuickActions.tsx
@@ -9,6 +9,7 @@ import {
   useState,
   type ReactNode,
 } from "react";
+import { LateEntrySheet } from "@/components/home/LateEntrySheet";
 import { PumpSheet } from "@/components/home/PumpSheet";
 import { QuickEntrySheet } from "@/components/home/QuickEntrySheet";
 import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
@@ -115,6 +116,8 @@ export type QuickActionsValue = {
   openActionSheet: (groups?: QuickActionGroup[]) => void;
   toggleActionSheet: () => void;
   closeActionSheet: () => void;
+  // Spec 2026-12-13 R35: opens the "Ghi sau" sheet, on Bú mẹ.
+  openLate: () => void;
 };
 
 const QuickActionsContext = createContext<QuickActionsValue | null>(null);
@@ -148,6 +151,7 @@ export function QuickActionsProvider({
   const [pumpStopped, setPumpStopped] = useState<string | null>(null);
   // Spec §7.4: the Undo toast for that stop waits until the ml sheet closes.
   const [heldToast, setHeldToast] = useState<UndoToast | null>(null);
+  const [late, setLate] = useState(false);
 
   const rows = logs.data ?? [];
   const running = toRunning(rows);
@@ -217,6 +221,7 @@ export function QuickActionsProvider({
     openActionSheet: (groups) => dispatchActionSheet({ type: "open", groups }),
     toggleActionSheet: () => dispatchActionSheet({ type: "toggle" }),
     closeActionSheet: () => dispatchActionSheet({ type: "close" }),
+    openLate: () => setLate(true),
   };
 
   return (
@@ -233,6 +238,16 @@ export function QuickActionsProvider({
           onClose={() => setSheet(null)}
         />
       )}
+      {late && (
+        <LateEntrySheet
+          baby={baby}
+          userId={userId}
+          rows={rows}
+          running={running}
+          onSaved={showUndo}
+          onClose={() => setLate(false)}
+        />
+      )}
       {pumpStopped && (
         <PumpSheet
           logId={pumpStopped}
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index ab6ddd7..a30c161 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -132,6 +132,7 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
               onTimer={actions.pressTimer}
               onStop={actions.stopTimer}
               nextSide={nextSide}
+              onLate={actions.openLate}
             />
           )}
 
@@ -163,6 +164,7 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
             busy={actions.busy}
             onTimer={actions.pressTimer}
             suggestSide={nextSide?.suggest ?? null}
+            onLate={actions.openLate}
           />
 
           <QuickLogGrid
```

- [x] **Step 5: Chạy để thấy xanh**

Run: `bunx vitest run components/actions/actionsheet.test.tsx components/home/homescreen.test.tsx && bun run typecheck && bunx vitest run`
Expected: `Tests  34 passed (34)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  226 passed (226)`, `Tests  2250 passed (2250)`.

- [x] **Step 6: Commit code**

```bash
git add components/actions/ActionSheet.tsx components/actions/QuickActions.tsx components/home/HomeScreen.tsx
git commit -m "feat(late): Ghi sau in the + sheet and wired to the home page" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Kiểm cuối, trình duyệt, checklist, rồi hỏi trước khi lên `main` (spec §7: T28, M1–M3; R41)

**Files:**

- Create (tạm, không commit): `app/chk/page.tsx`
- Modify: `docs/device-checklist.md` (thêm Bước 42 ở cuối)
- Commit cuối (khi người dùng đồng ý): spec, bốn file plan, checklist

**Interfaces:**

- Consumes: mọi thứ của plan A, B, C và Task 1, 2.
- Produces: không có code mới.

- [x] **Step 1: Chạy cả bộ kiểm và build (T28)**

Run: `bun run typecheck && bunx vitest run && bun run build`
Expected: `tsc --noEmit` sạch; `Test Files  226 passed (226)`, `Tests  2250 passed (2250)`; build thoát 0 (chạy lại nếu dừng ở `SecurityFatalError`), có `✓ Generating static pages using … workers (42/42)`.

Run: `git diff --stat main -- lib/rules/status.ts lib/rules/hero.ts lib/rules/timer.ts lib/rules/dailyStats.ts lib/rules/history.ts supabase`
Expected: không in gì (R41: không luật sẵn có nào và không migration nào bị sửa).

- [x] **Step 2: Tạo trang fixture tạm (Patch 5)**

Trang này **không commit** (Diễn giải 5).

```diff
diff --git a/app/chk/page.tsx b/app/chk/page.tsx
new file mode 100644
index 0000000..5c3fb99
--- /dev/null
+++ b/app/chk/page.tsx
@@ -0,0 +1,238 @@
+"use client";
+
+// Temporary fixture for the browser check of spec 2026-12-13 (M1). Not committed.
+import { useRef, useState } from "react";
+import { ActionSheetView } from "@/components/actions/ActionSheet";
+import { HeroCardView } from "@/components/home/HeroCard";
+import { LateEntrySheetView } from "@/components/home/LateEntrySheet";
+import { TimerButtons } from "@/components/home/TimerButtons";
+import type { LogLike } from "@/lib/rules/describeLog";
+import {
+  initialLateState,
+  lateReducer,
+  type LateEvent,
+  type LateState,
+} from "@/lib/rules/lateEntry";
+import type { NextSide, RunningLog } from "@/lib/rules/timer";
+
+// 14:32:40 in Vietnam. A constant, so the server and the browser agree.
+const NOW = new Date("2026-12-13T07:32:40Z");
+const vn = (time: string) => new Date(`2026-12-13T${time}+07:00`).toISOString();
+const NEXT: NextSide = {
+  suggest: "right",
+  last: "left",
+  lastAt: vn("11:20:00"),
+};
+// A preset is how the sheet looks when it opens: not yet touched, so closing
+// it does not ask "Bỏ thay đổi?".
+const run = (state: LateState, ...events: LateEvent[]): LateState => ({
+  ...events.reduce(lateReducer, state),
+  touched: false,
+});
+const sleep = run(initialLateState("right"), { kind: "type", type: "sleep" });
+
+type Case = {
+  title: string;
+  state: LateState;
+  usual: number | null;
+  nextSide: NextSide | null;
+  logs: LogLike[];
+  running: RunningLog[];
+  error: string | null;
+};
+const plain = {
+  usual: 15,
+  nextSide: NEXT,
+  logs: [],
+  running: [],
+  error: null,
+};
+const CASES: Record<string, Case> = {
+  feed: { ...plain, title: "Bú, mặc định", state: initialLateState("right") },
+  both: {
+    ...plain,
+    title: "Bú, hai Khác cùng bật",
+    state: run(
+      initialLateState("right"),
+      { kind: "durationOther", current: 12 },
+      { kind: "agoChip", minutes: 5 },
+      { kind: "agoOther" },
+      { kind: "agoStep", dir: 1 },
+      { kind: "agoStep", dir: 1 },
+    ),
+  },
+  odd: {
+    ...plain,
+    title: "Bú, thường bú 25",
+    usual: 25,
+    state: initialLateState("right"),
+  },
+  noside: {
+    ...plain,
+    title: "Bú, chưa có bên, chưa có thường bú",
+    usual: null,
+    nextSide: null,
+    state: initialLateState(null),
+  },
+  sleep: { ...plain, title: "Ngủ, chưa chọn", state: sleep },
+  long: {
+    ...plain,
+    title: "Ngủ, Khác 14 giờ, 4 giờ trước",
+    state: run(
+      sleep,
+      { kind: "durationOther", current: 840 },
+      { kind: "agoChip", minutes: 30 },
+      { kind: "agoOther" },
+      ...Array.from(
+        { length: 210 },
+        () => ({ kind: "agoStep", dir: 1 }) as const,
+      ),
+    ),
+  },
+  overlap: {
+    ...plain,
+    title: "Ngủ, trùng giờ",
+    state: run(
+      sleep,
+      { kind: "durationChip", minutes: 45 },
+      { kind: "agoChip", minutes: 30 },
+    ),
+    logs: [
+      {
+        type: "sleep",
+        started_at: vn("13:05:20"),
+        ended_at: vn("13:50:10"),
+        details: {},
+      },
+    ],
+  },
+  going: {
+    ...plain,
+    title: "Vẫn đang bú, 10p trước",
+    state: run(
+      initialLateState("right"),
+      { kind: "mode", mode: "going" },
+      { kind: "agoChip", minutes: 10 },
+    ),
+  },
+  blocked: {
+    ...plain,
+    title: "Vẫn đang bú, bị khoá",
+    state: run(initialLateState("right"), { kind: "mode", mode: "going" }),
+    running: [{ id: "l1", type: "breast", details: { side: "left" } }],
+  },
+  error: {
+    ...plain,
+    title: "Bú, lỗi ghi",
+    state: initialLateState("right"),
+    error: "Không lưu được, thử lại",
+  },
+};
+
+function CaseSheet({ id, onClose }: { id: string; onClose: () => void }) {
+  const fixture = CASES[id];
+  const [state, setState] = useState(fixture.state);
+  const latest = useRef(state);
+  return (
+    <LateEntrySheetView
+      state={state}
+      usual={fixture.usual}
+      babyName="Bun"
+      nextSide={fixture.nextSide}
+      logs={fixture.logs}
+      running={fixture.running}
+      now={NOW}
+      busy={false}
+      error={fixture.error}
+      onEvent={(event) => {
+        const next = lateReducer(latest.current, event);
+        if (next === latest.current) return false;
+        latest.current = next;
+        setState(next);
+        return true;
+      }}
+      onSubmit={() => {}}
+      onClose={onClose}
+    />
+  );
+}
+
+export default function CheckPage() {
+  const [open, setOpen] = useState<string | null>(null);
+  const [plus, setPlus] = useState(false);
+  return (
+    <main className="mx-auto flex max-w-md flex-col gap-3.5 p-4">
+      <div data-case="hero-overdue">
+        <HeroCardView
+          state={{
+            kind: "overdue",
+            due: new Date("2026-12-13T07:20:00Z"),
+            lateMinutes: 12,
+          }}
+          now={NOW}
+          who=""
+          pending={false}
+          busy={false}
+          onTimer={() => {}}
+          onStop={() => {}}
+          nextSide={NEXT}
+          onLate={() => setOpen("feed")}
+        />
+      </div>
+      <div data-case="hero-empty">
+        <HeroCardView
+          state={{ kind: "empty" }}
+          now={NOW}
+          who=""
+          pending={false}
+          busy={false}
+          onTimer={() => {}}
+          onStop={() => {}}
+          onLate={() => setOpen("noside")}
+        />
+      </div>
+      <div data-case="timers">
+        <TimerButtons
+          running={[]}
+          busy={false}
+          onTimer={() => {}}
+          suggestSide="right"
+          onLate={() => setOpen("feed")}
+        />
+      </div>
+      <div className="flex flex-wrap gap-2">
+        {Object.entries(CASES).map(([id, fixture]) => (
+          <button
+            key={id}
+            type="button"
+            data-open={id}
+            onClick={() => setOpen(id)}
+            className="glass min-h-11 rounded-full px-4 text-sm"
+          >
+            {fixture.title}
+          </button>
+        ))}
+        <button
+          type="button"
+          data-open="plus"
+          onClick={() => setPlus(true)}
+          className="glass min-h-11 rounded-full px-4 text-sm"
+        >
+          Sheet +
+        </button>
+      </div>
+      {open && <CaseSheet key={open} id={open} onClose={() => setOpen(null)} />}
+      <ActionSheetView
+        open={plus}
+        onClose={() => setPlus(false)}
+        babyName="Bun"
+        running={[]}
+        onPick={() => {}}
+        onLate={() => {
+          setPlus(false);
+          setOpen("feed");
+        }}
+      />
+    </main>
+  );
+}
```

Run: `bun run typecheck`
Expected: không báo lỗi.

- [x] **Step 3: Hỏi dùng trình duyệt nào, rồi chạy dev**

Hỏi người dùng một câu: Chrome (mặc định theo CLAUDE.md của họ) hay khung Browser trong app. Rồi `bun run dev` chạy nền (chạy lại nếu dừng ở `SecurityFatalError`), `navigate` tới `http://localhost:3000/chk` (trang fixture không cần đăng nhập), đặt cỡ (375×812 ở khung trong app; Chrome không xuống dưới 455 px), đọc `innerWidth`.

- [x] **Step 4: Đo trên trang fixture (M1), theme `rose`, rồi `lavender`, `dark`, `night`**

Đặt `document.documentElement.dataset.theme = '<theme>'` (giữ bằng `MutationObserver` nếu sau 21:00), chờ 1 giây, chạy script đo dưới đây trong trang. Script lần lượt bấm từng nút `data-open`, đo trong `dialog[open]`, rồi bấm nút "Đóng".

```js
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ctx = document.createElement("canvas").getContext("2d");
  const rgba = (c) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "#000";
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, base) => [0, 1, 2].map((i) => top[i] * top[3] + base[i] * (1 - top[3])).concat(1);
  const lum = (c) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  // Backgrounds from <html> down to the element, over --color-bg (no blobs, no blur).
  const background = (el) => {
    const chain = [];
    for (let e = el; e; e = e.parentElement) chain.unshift(getComputedStyle(e).backgroundColor);
    let base = rgba(getComputedStyle(document.documentElement).getPropertyValue("--color-bg").trim());
    for (const c of chain) base = over(rgba(c), base);
    return base;
  };
  const contrast = (root, selector) => {
    const list = [...root.querySelectorAll(selector)].map((el) => {
      const bg = background(el);
      return ratio(over(rgba(getComputedStyle(el).color), bg), bg);
    });
    return list.length ? +Math.min(...list).toFixed(2) : "none";
  };
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), fits: el.scrollWidth <= el.clientWidth };
  };
  const out = {
    width: innerWidth,
    theme: document.documentElement.dataset.theme,
    entries: [...document.querySelectorAll("main [data-case] button")]
      .filter((b) => /ghi sau/i.test(b.textContent))
      .map((b) => ({ text: b.textContent.trim(), ...box(b) })),
    entryContrast: contrast(document, "main [data-case] button.text-accent-text, main [data-case] button.glass.w-full"),
    cases: {},
  };
  for (const opener of document.querySelectorAll("[data-open]")) {
    const id = opener.dataset.open;
    opener.click();
    await wait(600);
    const dialog = document.querySelector("dialog[open]");
    if (!dialog) {
      out.cases[id] = "no dialog";
      continue;
    }
    const buttons = [...dialog.querySelectorAll("button")];
    const sizes = buttons.map((b) => b.getBoundingClientRect());
    const main = sizes.at(-1);
    out.cases[id] = {
      noSideScroll: document.documentElement.scrollWidth <= innerWidth,
      labelsFit: buttons.every((b) => b.scrollWidth <= b.clientWidth),
      chipsOneLine: buttons.filter((b) => b.hasAttribute("aria-pressed")).every((b) => b.getBoundingClientRect().height <= 46),
      minButton: Math.floor(Math.min(...sizes.map((r) => Math.min(r.width, r.height)))),
      mainVisible: id === "plus" ? "n/a" : main.top >= 0 && main.bottom <= innerHeight,
      pressed: contrast(dialog, 'button[aria-pressed="true"]'),
      chip: contrast(dialog, 'button[aria-pressed="false"]'),
      muted: contrast(dialog, "span.text-muted"),
      status: contrast(dialog, '[role="status"]'),
      alert: contrast(dialog, '[role="alert"]'),
      summary: contrast(dialog, "span.text-ink"),
      late: contrast(dialog, "button.text-accent-text"),
    };
    dialog.querySelector('button[aria-label="Đóng"]').click();
    await wait(500);
  }
  return out;
})();
```

Expected (not run here), ở cả bốn theme: `entries` có ba nút ("Bé bú xong rồi, ghi sau" hai lần, "Quên bấm? Ghi sau" một lần), mỗi nút `h` ≥ 44 và `fits` `true`; `entryContrast` ≥ 4.5; với cả 11 trạng thái trong `cases`: `noSideScroll` `true`, `labelsFit` `true`, `chipsOneLine` `true`, `minButton` ≥ 44, `mainVisible` `true` (`"n/a"` ở `plus`), và mọi số `pressed`, `chip`, `muted`, `status`, `alert`, `summary`, `late` là `"none"` hoặc ≥ 4.5. Nếu dùng Chrome thì số đo là ở 455 px: ghi rõ trong kết quả là 375 px chưa được đo. Chụp một hình mỗi theme ở trạng thái `both` (hai "Khác" cùng bật) và `overlap`. Số nào không đạt: dừng, ghi số, hỏi người dùng (Diễn giải 6).

- [x] **Step 5: Lặp Step 4 ở 390 px, theme `rose`, rồi thử tay hàng − +**

Đặt cỡ 390×844, đọc `innerWidth` = 390, chạy lại script. Expected (not run here): như Step 4.

Rồi mở trạng thái `both` (bấm nút "Bú, hai Khác cùng bật"):

1. Giữ nút + của hàng "bao lâu trước" khoảng 2 giây rồi thả. Expected (not run here): số chạy liên tục (khoảng 20 bước), thả ra thì dừng hẳn; dòng "lúc HH:MM" và thẻ tóm tắt đổi theo.
2. Giữ nút − cho tới khi về "Vừa xong". Expected (not run here): tự dừng ở 0, nút − mờ; thả tay rồi bấm + một lần chỉ tăng 1 phút (vòng lặp cũ không chạy lại).
3. Bấm Tab tới nút − của hàng thời lượng, bấm Space một lần. Expected (not run here): thời lượng giảm đúng 1 phút.
4. Gạt sang "Ngủ" rồi về "Bú mẹ". Expected (not run here): thời lượng bú và "bao lâu trước" vẫn như trước khi gạt.
5. Bấm nút "Đóng". Expected (not run here): hỏi "Bỏ thay đổi?"; bấm "Bỏ thay đổi" thì sheet đóng.

- [x] **Step 6: Kiểm trên trang thật, chỉ xem (M2)**

`navigate` tới `http://localhost:3000/` (đăng nhập nếu cần, do người dùng tự làm). Đếm lỗi console (`onlyErrors`) và đếm số yêu cầu tới `/rest/v1/logs` (`performance.getEntriesByType('resource')`) trước khi bắt đầu. Expected (not run here):

1. Cạnh chữ "Bấm giờ" có nút "Quên bấm? Ghi sau". Nếu thẻ lớn đang có "Bú trái" / "Bú phải" thì dưới hai nút đó có "Bé bú xong rồi, ghi sau"; nếu đang có timer chạy thì không có.
2. Bấm "Quên bấm? Ghi sau": sheet "Ghi sau" mở ở "Bú mẹ", "Bú xong rồi". Gạt sang "Ngủ" rồi về "Bú mẹ": lựa chọn bên bú và thời lượng còn nguyên.
3. Đổi một lựa chọn, bấm Esc: hỏi "Bỏ thay đổi?"; chọn "Bỏ thay đổi": sheet đóng.
4. Sang tab Nhật ký, bấm "+": nhóm "Bấm giờ" có nút "Quên bấm? Ghi sau"; bấm vào: sheet "+" đóng, sheet "Ghi sau" mở ở "Bú mẹ". Esc để đóng.
5. Số yêu cầu ghi (`POST`, `PATCH`, `DELETE`) tới `/rest/v1/logs` không tăng; tải lại trang: số lỗi console không tăng.

Không bấm "Lưu", không bấm "Bấm giờ từ …", không bấm nút bấm giờ nào.

- [x] **Step 7: Tắt dev, xóa fixture, kiểm lại**

```bash
rm -r app/chk
rm -rf .next/dev/types   # tsconfig gồm .next/dev/types; trang tạm đã xóa làm tsc báo thiếu module
git status --short       # chỉ còn spec và bốn plan untracked
bun run typecheck        # sạch
```

- [x] **Step 8: Thêm Bước 42 vào checklist (Patch 6)**

```diff
diff --git a/docs/device-checklist.md b/docs/device-checklist.md
index 50c51ea..d9162ac 100644
--- a/docs/device-checklist.md
+++ b/docs/device-checklist.md
@@ -757,3 +757,28 @@ Kết quả: Chờ người dùng.
 | iPhone 11     |     |         |         |
 | iPhone 16     |     |         |         |
 | iPhone 17 Pro |     |         |         |
+
+## Bước 42 — Ghi sau cho Bú mẹ và Ngủ (spec 2026-12-13)
+
+Bước này có ghi dữ liệu thật: làm xong thì xóa các bản ghi thử trong Nhật ký. Một máy là đủ.
+
+1. Mở Hôm nay khi không có timer nào chạy. Kỳ vọng: cạnh chữ "Bấm giờ" có nút "Quên bấm? Ghi sau"; nếu thẻ lớn đang có "Bú trái" / "Bú phải" thì ngay dưới hai nút đó có nút "Bé bú xong rồi, ghi sau".
+2. Bấm "Quên bấm? Ghi sau". Kỳ vọng: sheet "Ghi sau" trượt lên, đang ở "Bú mẹ" và "Bú xong rồi"; bên bú chọn sẵn bên gợi ý kèm dòng "Lần trước: … lúc …"; nếu bé đã có từ 3 cữ bú trong 7 ngày thì có dòng "{tên bé} thường bú … phút" và thời lượng đó được chọn sẵn; "Vừa xong" được chọn sẵn; thẻ tóm tắt ghi "Bú … · … phút" và "Từ … đến … hôm nay". Không chip nào bị cắt chữ.
+3. Bấm "Lưu". Kỳ vọng: sheet đóng, có thông báo "Đã ghi Bú … · … phút lúc …" kèm "Hoàn tác"; "Bú gần nhất" và cữ tới trên Hôm nay đổi theo. Bấm "Hoàn tác". Kỳ vọng: bản ghi biến mất, các ô trở lại như trước.
+4. Mở lại sheet, ở "Xong lúc nào?" bấm "5p trước" rồi "Khác", bấm + hai lần. Kỳ vọng: hàng − + ghi "7 phút trước" và "lúc …" đúng bằng giờ hiện tại trừ 7 phút; thẻ tóm tắt đổi theo. Giữ nút +. Kỳ vọng: số chạy liên tục, thả ra thì dừng. Ở "Bú khoảng bao lâu?" bấm "Khác" rồi chỉnh về 12 phút. Bấm "Lưu". Kỳ vọng: Nhật ký có cữ bú 12 phút với giờ đúng như thẻ tóm tắt đã ghi.
+5. Mở lại sheet, gạt sang "Ngủ". Kỳ vọng: không còn "Bên nào?"; không chip thời lượng nào được chọn; nút "Lưu" mờ và thẻ tóm tắt ghi "Chọn thời lượng ngủ". Bấm "45p" rồi "Lưu". Kỳ vọng: Nhật ký có giấc ngủ 45 phút kết thúc lúc vừa bấm.
+6. Mở lại sheet, gạt "Ngủ", gạt "Vẫn đang ngủ", bấm "10p trước". Kỳ vọng: nút chính ghi "Bấm giờ từ …" với giờ hiện tại trừ 10 phút. Bấm nút đó. Kỳ vọng: sheet đóng; thẻ lớn hiện "Đang ngủ" với đồng hồ chạy từ khoảng 10:00. Bấm "Dừng". Kỳ vọng: giấc ngủ dài khoảng 10 phút vào Nhật ký.
+7. Bấm giờ "Ngủ" để có một timer đang chạy, mở sheet, gạt "Ngủ" rồi "Vẫn đang ngủ". Kỳ vọng: thẻ tóm tắt ghi "Đang có timer ngủ chạy", nút chính mờ. Đóng sheet, bấm "Dừng".
+8. Mở sheet, gạt "Ngủ", chọn một thời lượng và một mốc "trước" sao cho đè lên giấc ngủ vừa ghi ở mục 5. Kỳ vọng: có dòng cam "Trùng với giấc ngủ …–…", nút "Lưu" vẫn bấm được. Đóng sheet, không lưu.
+9. Mở một tab khác (Nhật ký), bấm "+". Kỳ vọng: ở nhóm "Bấm giờ" có nút "Quên bấm? Ghi sau"; bấm vào thì sheet "+" đóng và sheet "Ghi sau" mở ở "Bú mẹ". Đổi một lựa chọn rồi bấm nút Đóng. Kỳ vọng: hỏi "Bỏ thay đổi?". Bấm "Bỏ thay đổi".
+10. Bật chế độ máy bay, ghi sau một cữ bú. Kỳ vọng: bản ghi hiện ngay kèm dấu chờ đồng bộ. Tắt chế độ máy bay. Kỳ vọng: dấu chờ mất, máy khác trong gia đình thấy bản ghi.
+11. Bật Ban đêm, mở sheet. Kỳ vọng: chip được chọn, dòng cảnh báo và thẻ tóm tắt đều đọc được. Tắt Ban đêm.
+12. Xóa các bản ghi thử trong Nhật ký.
+
+Kết quả: Chờ người dùng.
+
+| Máy           | iOS | Kết quả | Ghi chú |
+| ------------- | --- | ------- | ------- |
+| iPhone 11     |     |         |         |
+| iPhone 16     |     |         |         |
+| iPhone 17 Pro |     |         |         |
```

Run: `git diff --stat`
Expected: `docs/device-checklist.md | 25 +++++++++++++++++++++++++`.

- [x] **Step 9: Ghi kết quả vào bốn file plan, hỏi người dùng trước khi commit docs và lên `main`**

Đánh dấu `[x]` các bước đã làm và ghi số đo thật vào mục "Kết quả thực thi" của bốn file plan (bằng script, không Edit/Write; khối `diff` phải còn nguyên: với mỗi file plan, đổi đường dẫn trong `kb_patch` rồi chạy `git apply -R --check` cho từng patch code; Patch 5 của plan D là trang fixture đã xóa nên không áp ngược được; bốn patch của plan A không áp ngược được trên cây cuối vì Patch 3 và Patch 4 của plan B nối tiếp vào cùng hai file `lib/rules/lateEntry.ts` và `lib/rules/lateEntry.test.ts`, đó là đúng theo thiết kế, đã đo khi soạn plan; kiểm bốn patch đó bằng cách so các dòng `+`/`-` của khối `diff` với `git show` của bốn commit đầu của nhánh; 10 patch code còn lại và Patch 6 của plan D áp ngược sạch).

Rồi hỏi người dùng một câu: commit spec, bốn plan và Bước 42 rồi đưa nhánh lên `main` (fast-forward rồi push), hay để lại trên nhánh. Trong câu hỏi nói rõ: nút "Lưu" và "Bấm giờ từ …" chưa được bấm thật lần nào (kiểm tay trên dữ liệu thật chỉ được xem; dữ liệu sẽ ghi thì đã có test của `lateSave` và `timedRow`), nên lần bấm thật đầu tiên sẽ là Bước 42 mục 2 và 3 trên iPhone, sau khi lên `main`. Chỉ làm khi họ đồng ý:

```bash
git add docs/device-checklist.md docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-a.md docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-b.md docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-c.md docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-d.md
git commit -m "docs: Ghi sau for breast and sleep, spec, plans and step 42 of the device checklist" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
git checkout main
git merge --ff-only feat/kim-bun-ghi-sau
git push origin main
```

Expected: `git merge --ff-only` không báo lỗi (nếu `main` đã đi tiếp thì dừng và hỏi); push thành công; `git rev-parse --short main` và `git rev-parse --short origin/main` (chạy riêng từng lệnh) cho cùng một mã. Nhắc người dùng: Bước 42 của checklist (M3) chờ họ làm trên iPhone.

## Kết quả thực thi (2026-12-13)

- Task 1 Step 0: 10 commit của plan A, B, C trên cùng (`685b013` đứng đầu); `Test Files  226 passed (226)`, `Tests  2240 passed (2240)`.
- Task 1: Patch 1 áp sạch; đỏ `Test Files  2 failed (2)`, `Tests  2 failed | 18 passed (20)` (đúng hai ca và lỗi nạp `./LateButton` như plan ghi); commit `9a95edf`. Patch 2 áp sạch; `Tests  32 passed (32)`; typecheck sạch; cả bộ `Test Files  226 passed (226)`, `Tests  2246 passed (2246)`; commit `a855c9e`.
- Task 2: Patch 3 áp sạch; đỏ `Test Files  2 failed (2)`, `Tests  3 failed | 31 passed (34)` (đúng ba ca như plan ghi); commit `57a272d`. Patch 4 áp sạch; `Tests  34 passed (34)`; typecheck sạch; cả bộ `Test Files  226 passed (226)`, `Tests  2250 passed (2250)`; commit `0bed74b`.
- Task 3 Step 1: typecheck sạch; `226 passed (226)` / `2250 passed (2250)`; `bun run build` thoát 0 ngay lần đầu, `✓ Generating static pages using 9 workers (42/42)`. Lệnh `git diff --stat main -- …` của R41 không in gì.
- Step 2: Patch 5 áp sạch, typecheck sạch.
- Step 3: người dùng chọn khung Browser trong app. Đo ở **375 px thật** (`innerWidth` 375, cao 812) và 390 px (cao 844).
- Step 4, hai điều chỉnh so với script của plan, vì lượt đo đầu cho số sai:
  - App tự áp lại theme của máy (`dark`) khoảng một giây sau khi script đặt theme, nên lượt đầu lẫn hai theme. Các số dưới đây đo lại với theme được giữ bằng `MutationObserver` ngay từ đầu; `data-theme` lúc kết thúc mỗi lượt đúng là theme cần đo.
  - Chờ 600 ms sau khi mở sheet là chưa đủ: `mainVisible` có lúc ra `false` vì `dialog[open]` còn là sheet của trạng thái trước đang đóng. Đo lại với 900 ms và đo riêng (300, 600, 900, 1500 ms, hai vòng): nút chính luôn ở 727–783 px trên màn cao 812 px.
- Step 4, số đo ở 375 px, 11 trạng thái (`cases`), số nhỏ nhất của mỗi cột:

  | Theme | noSideScroll, labelsFit, chipsOneLine, mainVisible | minButton | pressed | chip | muted | status | alert | summary | late (sheet "+") | entryContrast (nút trên Hôm nay) |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | rose | đều `true` | 44 | 12.18 | 13.92 | 6.11 | 6.23 | 6.07 | 10.62 | 4.69 | **4.22** |
  | lavender | đều `true` | 44 | 12.01 | 13.54 | 6.11 | 6.23 | 6.06 | 10.33 | 5.43 | 4.95 |
  | dark | đều `true` (hai `mainVisible` `false` của lượt script là lỗi đo, xem trên) | 44 | 14.25 | 12.22 | 6.21 | 10.99 | 7.58 | 11.72 | 6.57 | 7.7 |
  | night | đều `true` | 44 | 6.94 | 6.48 | 4.66 | 6.53 | 5.96 | 5.64 | 6.81 | 6.47 |

  `entries`: "Bé bú xong rồi, ghi sau" 313×44 (hai lần), "Quên bấm? Ghi sau" 180×44, đều `fits` `true`.
- **Số không đạt:** `entryContrast` của nút "Quên bấm? Ghi sau" trên nền trang (chữ `text-accent-text` trên `bg-accent-tint`): `rose` 4.22, `peach` 4.27 (đo riêng cả 7 theme: `light` 4.54, `lavender` 4.95, `sea` 4.72, `dark` 7.7, `night` 7.12). Đã dừng và hỏi người dùng (Diễn giải 6). Người dùng chọn **"Nền kính, chữ màu nhấn"**.
  - Sửa: `LateButton` dùng `glass` thay cho `bg-accent-tint`. Test trước (`buttons.test.tsx` đòi `glass` và không có `bg-accent-tint`; đỏ `Tests  1 failed | 11 passed (12)`), commit `fc1eee0`; code, commit `30d2b0b`; typecheck sạch; cả bộ `226 passed (226)` / `2250 passed (2250)`.
  - Đo lại ở 375 px, cả 7 theme, nút 182×44, `fits` `true`: trên Hôm nay `light` 5.76, `rose` 5.56, `peach` 5.5, `lavender` 6.47, `sea` 6.07, `dark` 8.51, `night` 9.15; trong sheet "+" `light` 5.95, `rose` 5.8, `peach` 5.69, `lavender` 6.71, `sea` 6.31, `dark` 7.24, `night` 8.52.
  - Spec đã sửa theo: R31, thêm D30 và mục 9 Revisions. Khối `diff` Patch 2 của plan này vẫn ghi `bg-accent-tint` (đúng như đã áp); hai commit trên là phần sửa thêm, không có patch trong plan. Dòng đầu của bảng Spec Deviations (class thêm của `LateButton`) nay đọc là: nền `glass`, các class thêm như cũ.
- Step 5 (390 px, `rose`): mọi cột như hàng `rose` ở trên (đo trước khi sửa nền nút, `entryContrast` khi đó 4.22). Thử tay ở trạng thái `both`, bằng `PointerEvent` thật trong trang:
  1. Giữ nút + 2 giây: "7 phút trước | lúc 14:25" thành "28 phút trước | lúc 14:04" (21 bước), thả ra không đổi thêm sau 600 ms; thẻ tóm tắt đổi theo ("Từ 13:52 đến 14:04 hôm nay").
  2. Giữ nút −: tự dừng ở "Vừa xong | lúc 14:32", nút − `disabled`; sau đó chạm + một lần ra "1 phút trước" và không tăng tiếp.
  3. Focus nút − của hàng thời lượng, bấm Space (phím thật): "12 phút" thành "11 phút".
  4. Gạt "Ngủ" rồi "Bú mẹ": thời lượng 11 phút và "1 phút trước" còn nguyên; ở "Ngủ" không có "Bên nào?".
  5. Bấm nút Đóng: hiện "Bỏ thay đổi?" với hai nút "Bỏ thay đổi", "Tiếp tục nhập"; bấm "Bỏ thay đổi" thì sheet đóng.
  Không có lỗi nào trong console (kể cả lỗi "Illegal invocation" của `setTimeout`).
- Ghi nhận thêm (không phải ngưỡng của plan): ở 375×812, sheet Bú mẹ lúc mới mở đã cao bằng trần 88dvh (715 px); thân sheet cao hơn khung của nó 20 px, nên mép dưới thẻ tóm tắt bị che tới khi cuộn. Hai "Khác" cùng bật: 144 px. Nút chính luôn thấy (R27). Đã báo người dùng kèm hình chụp.
- Step 6 (trang thật, 375 px, người dùng tự đăng nhập trong khung; theme `dark`; chỉ xem):
  1. Hôm nay: nút "Quên bấm? Ghi sau" nằm cùng hàng với "Bấm giờ", 182×44, class có `glass` và `text-accent-text`. Thẻ lớn lúc đó không có "Bú trái" / "Bú phải" nên không có nút "Bé bú xong rồi, ghi sau" (đúng R33); trạng thái `overdue` có nút thì đã thấy trên fixture và ở T29.
  2. Bấm "Quên bấm? Ghi sau": sheet "Ghi sau" mở ở "Bú mẹ", "Bú xong rồi"; dữ liệu thật: "Trái" chọn sẵn, "Lần trước: phải lúc 16:16", "Bun thường bú 5 phút" và chip "5p" sáng, "Vừa xong", thẻ tóm tắt "Bú trái · 5 phút" / "Từ 16:30 đến 16:35 hôm nay", nút "Lưu" bấm được. Gạt "Ngủ": không có "Bên nào?", "Lưu" `disabled`. Gạt về "Bú mẹ": mọi lựa chọn còn nguyên. Không chữ nào bị cắt, không cuộn ngang.
  3. Esc sau khi đổi lựa chọn: lần đầu sheet đóng thẳng, không hỏi. Nguyên nhân: mọi lần bấm trước đó là `click()` bằng script, trang chưa nhận thao tác thật nên trình duyệt không cho chặn Esc (hành vi sẵn có của `Sheet`, mọi sheet đều vậy). Làm lại với một lần bấm chuột thật vào tiêu đề "Ghi sau" rồi Esc: hiện "Bỏ thay đổi?"; bấm "Bỏ thay đổi": sheet đóng.
  4. Nhật ký, bấm "+": sheet "Ghi lại cho Bun" có ba nhóm "Khác", "Ghi nhanh", "Bấm giờ"; đúng một nút "Quên bấm? Ghi sau", nằm cùng hàng với tiêu đề "Bấm giờ", 182×44. Bấm vào: còn đúng một `<dialog>` mở, tiêu đề "Ghi sau", ở "Bú mẹ". Đóng bằng nút Đóng.
  5. Không có yêu cầu `POST`/`PATCH`/`DELETE` nào (đếm bằng cách bọc `fetch` trong trang, ở cả hai trang). Console chỉ có 4 lỗi `Module not found` của `app/chk/page.tsx` từ lần tải trước (do xóa trang fixture khi dev còn chạy), không có lỗi nào của app.
  Không bấm "Lưu", không bấm "Bấm giờ từ …", không bấm nút bấm giờ nào.
- Step 7: dev đã tắt (không còn tiến trình nào nghe cổng 3000); `app/chk` và `.next/dev/types` đã xóa; typecheck sạch; cả bộ `226 passed (226)` / `2250 passed (2250)`; `bun run build` thoát 0, `(42/42)`.
- Step 8: Patch 6 áp sạch; `docs/device-checklist.md | 25 +++++++++++++++++++++++++`.
- Nhánh có 16 commit: 14 commit code của bốn plan và 2 commit sửa nền nút. Chưa push.
- Kiểm khối `diff` áp ngược (`git apply -R --check`) trên cây cuối: B1–B4, C1, C2, D3, D4, D6 sạch. D1 và D2 không áp ngược được vì hai commit sửa nền nút (`fc1eee0`, `30d2b0b`) sửa tiếp `components/home/buttons.test.tsx` và `components/home/LateButton.tsx`; D1 và D2 giống hệt `git show` của `9a95edf` và `a855c9e` (so sau khi bỏ dòng `index`). Bốn patch của plan A không áp ngược được như plan đã ghi; chúng đã được so byte với patch gốc lúc ghi kết quả plan A. Patch 5 là trang fixture đã xóa.
- Step 9: người dùng chọn "Commit và lên main" (2026-12-13), sau khi được báo rõ nút "Lưu" và "Bấm giờ từ …" chưa được bấm thật và Bước 42 là lần đầu. Trước khi gộp, `main` và `origin/main` đều là `58c7f0a`.
