# Kim Bun — Ghi sau cho Bú mẹ và Ngủ, plan C: sheet Ghi sau Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md` (§5.3: R13–R27; §5.5: R38, R40; §6: R42–R49, R51, R52)

**Status:** approved 2026-12-13

**Goal:** Có sheet "Ghi sau" hoàn chỉnh: `LateEntrySheetView` vẽ mọi trạng thái của spec và có test render, `LateEntrySheet` nối dữ liệu, giữ trạng thái và ghi. Chưa gắn vào màn: sau plan C chưa có nút nào mở nó.

**Architecture:**

- **`components/quick/StepRow.tsx` (mới):** hàng − + của "Khác". Mỗi nút là một component con gọi `useHoldRepeat` (plan B).
- **`components/home/LateEntrySheet.tsx` (mới), hai export:**
  - `LateEntrySheetView`: không gọi hook. Nhận `state`, `usual`, `logs`, `running`, `now` và tự tính thời lượng đang dùng, bị chặn, trùng giờ, thẻ tóm tắt bằng luật của plan A. Mọi lần bấm đi ra qua `onEvent(event)`.
  - `LateEntrySheet`: `useNow(1000)`, `useStatsLogs` (7 ngày), `useAddTimed`; giữ `LateState` bằng `useState` kèm một ref; `submit` tính giờ tại lúc bấm rồi ghi.
- Chưa sửa `QuickActionsProvider`, `HomeScreen`: plan D gắn.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3 `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không có jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-ghi-sau`, chạy tiếp sau 8 commit của plan A và B. Baseline: `Test Files  225 passed (225)`, `Tests  2219 passed (2219)`, typecheck sạch.

**Các plan của spec này:**

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Luật thuần và trạng thái của sheet trong `lib/rules/lateEntry.ts` (§5.2), có test. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-a.md` |
| B | Lõi giữ nút `createHoldRepeat` và hook (R12), dữ liệu sẽ lưu `lateSave` và dòng ghi `timedRow`, toast `timedToast` (R39), hook ghi `useAddTimed` (R37), có test. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-b.md` |
| C | `StepRow`, `LateEntrySheetView` và `LateEntrySheet` (§5.3, §5.5, §6), có test render. Chưa gắn vào màn. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-c.md` |
| D | Ba lối vào (§5.4): `LateButton`, `TimerButtons`, `HeroCardView`, sheet "+", `QuickActionsProvider`, `HomeScreen`; kiểm cuối, trang fixture, trình duyệt (M1, M2), Bước 42 của checklist (M3), hỏi trước khi lên `main`. | `docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-d.md` |

A, B, C, D chạy lần lượt trên cùng nhánh `feat/kim-bun-ghi-sau` và lên `main` cùng nhau ở cuối plan D (A, B, C không push riêng).

**Diễn giải spec** (chỗ spec để plan chốt, hoặc phải chọn một cách đọc):

1. **View không gọi hook để test duyệt cây được.** Test gọi thẳng `LateEntrySheetView(props)` rồi tìm phần tử bằng `findElements` (`components/ui/testTree.ts`) và gọi `onClick`, `onChange`, `onStep`; phần chữ thì dùng `renderToStaticMarkup` (`Sheet` vẽ con của nó trong `<dialog>` đóng nên vẫn thấy được chữ).
2. **Props của view:** `{ state: LateState; usual: number | null; babyName: string; nextSide: NextSide | null; logs: LogLike[]; running: RunningLog[]; now: Date; busy: boolean; error: string | null; onEvent: (event: LateEvent) => boolean; onSubmit: () => void; onClose: () => void }`. `onEvent` trả đúng khi trạng thái đã đổi; `StepRow` dùng giá trị đó để dừng vòng giữ nút.
3. **Chip** là component cục bộ `Chip({ on, label, onClick })` trong cùng file, vẽ `<button aria-pressed>` với class của spec §3.3. Test tìm chip bằng hai prop `label` và `on`.
4. **Nút gạt bên bú khi chưa có bên:** `Segmented` nhận `value=""` (không lựa chọn nào trùng), nên không nút nào có `aria-pressed="true"`; `onChange("")` bị bỏ qua.
5. **`StepRow`:** `StepRow({ minus, plus, children })` với `minus`, `plus` là `StepSide = { label: string; disabled: boolean; onStep: () => boolean }`; `children` là phần chữ ở giữa. Nút có thêm `touch-none select-none` (giữ nút trên iOS không bôi chữ, không cuộn sheet) và `disabled:opacity-40`.
6. **Giờ "lúc HH:MM"** của hàng − + là `nowMin − giá trị`, tính bằng `lateTimes` ở chế độ `going`.
7. **`LateEntrySheet` không có test tự động.** Nó chỉ gồm hook, một mutation và `submit`. Dữ liệu sẽ ghi do hàm thuần `lateSave` (plan B, có test) tính; `submit` chỉ gọi `lateSave` với `new Date()`, đưa kết quả cho `useAddTimed`, rồi đóng sheet và hiện toast. Phần nối đó (R38, R40, R42, R51, R52) có bằng chứng ở plan này là typecheck, và chỉ được bấm thật ở M3 (Bước 42 của checklist, plan D). Mọi nhánh hiển thị đã nằm trong view và có test.
8. **`submit` bỏ qua lần bấm khi `lateSave` trả `null`** (chưa sẵn sàng), dù nút đã `disabled`; `tapFeedback()` chỉ gọi khi tạo timer chạy tiếp (R40).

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

- **Patch.** Mọi thay đổi code nằm trong các khối `diff`, đánh số **Patch 1** đến **Patch 2** theo thứ tự xuất hiện trong file này. Áp bằng lệnh dưới (dán cả hàm vào cùng một lần gọi shell), hoặc sửa tay: dòng bắt đầu bằng `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-13-kim-bun-ghi-sau-c.md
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
| Task 1 | R13–R27, R38, R40, R42–R49, R51, R52; tests T11–T19, T23, T25 |
| Not in this plan | R1–R11, R53; T1–T7, T24, T27 — plan A (đã xong) |
| Not in this plan | R12, R37, R39, R50; T8, T9, T10, T26 — plan B (đã xong) |
| Not in this plan | R31–R36, R41; T20–T22, T28, T29; M1–M3 — plan D |

R38, R40, R51, R52 có code ở Task 1 nhưng bằng chứng chạy thật của chúng là M2, M3 ở plan D (spec §7).

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R16: giá trị bên bú lúc mở là `nextBreastSide(rows, now)?.suggest`; không nói có đổi theo dữ liệu về sau không | Tính một lần khi sheet mở; dòng "Lần trước: …" thì theo dữ liệu mới nhất | Bên đang chọn không được tự nhảy dưới tay người dùng | gap filled — assistant |
| R17, R21, R23 không nói thuộc tính trợ năng của lưới chip | Mỗi lưới có `role="group"` và `aria-label` là câu hỏi của nó; mỗi chip có `aria-pressed` | Giống `Segmented` và `ChipGroup` của app; theme `night` không được chỉ dựa vào màu | gap filled — assistant |
| R42 không nói chữ lỗi cũ mất lúc nào | Bấm nút chính lần nữa thì xóa chữ lỗi cũ trước khi ghi lại | Như `QuickEntrySheet` | gap filled — assistant |
| R20, R22 chỉ nói nút − + là `glass`, 44 × 44 px, `disabled` ở giới hạn | Nút có thêm `touch-none select-none` và `disabled:opacity-40` | Giữ nút trên iOS không được bôi chữ hay cuộn sheet; nút hết bấm được phải trông mờ đi | gap filled — assistant |
| R17: dòng "… thường bú …" cùng hàng với nhãn, căn phải | Hàng đó có `flex-wrap`: tên bé dài thì dòng "… thường bú …" rớt xuống hàng riêng, căn trái | Không cắt chữ, không tràn ngang ở 375 px | gap filled — assistant |
| R16, R17, R22, R24, R25 không nói kiểu chữ số | Các dòng có giờ hoặc số phút (dòng nhỏ, hàng − +, cảnh báo, thẻ tóm tắt) có `tabular-nums` | Số không nhảy bề ngang khi giờ đổi mỗi phút; app đã dùng ở thẻ lớn | gap filled — assistant |
| R25 chỉ nói icon `clock` 22 px | Icon có `strokeWidth={2.2}` | Như các icon loại bản ghi khác của app (`TimerRow`, `HeroCard`) | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** từ plan A: các export của `lib/rules/lateEntry.ts`. Từ plan B: `lateSave`, `useHoldRepeat`, `timedToast`, `useAddTimed`. Từ `main`: `Sheet`, `Segmented`, `Button`, `Icon`, `FIELD_LABEL`, `CATEGORIES`, `cx`, `tapFeedback`, `toVietnameseError`, `useNow`, `useStatsLogs`, `statsFetchSince`, `vnDayRange`, `nextBreastSide`, `NextSide`, `formatMinutes`, `formatVnTime`, `findElements`, kiểu `Baby`, `LogRow`, `UndoToast`.

**Produces (plan D dùng):**

- `components/quick/StepRow.tsx`: `StepRow`, kiểu `StepSide`
- `components/home/LateEntrySheet.tsx`:
  - `LateEntrySheetView(props)` (props ở Diễn giải 2)
  - `LateEntrySheet(props: { baby: Baby; userId: string; rows: LogRow[]; running: RunningLog[]; onSaved: (toast: UndoToast) => void; onClose: () => void })` — `rows` là danh sách 72 giờ của `useRecentLogs`
- **Vitest sau plan C:** `Test Files  226 passed (226)`, `Tests  2240 passed (2240)`.

---

### Task 1: Sheet Ghi sau (spec §5.3, §5.5, §6)

**Files:**

- Create: `components/quick/StepRow.tsx`, `components/home/LateEntrySheet.tsx`
- Test: `components/home/lateentry.test.tsx`

**Interfaces:**

- Consumes: xem Contracts.
- Produces: `StepRow`, `StepSide`, `LateEntrySheetView`, `LateEntrySheet` (xem Contracts).

- [x] **Step 0: Kiểm plan A và B đã xong**

Run: `git log --oneline -8 && bunx vitest run`
Expected: 8 commit trên cùng là của plan A và B (`feat(late): what to save, its toast and the insert hook` đứng đầu); `Test Files  225 passed (225)`, `Tests  2219 passed (2219)`.

- [x] **Step 1: Viết test đỏ (Patch 1)**

21 ca, giờ cố định 14:32:40 (giờ Việt Nam):

- **Cữ bú đã xong:** mở ra có tiêu đề "Ghi sau", icon tim, các nút đang bật đúng là "Bú mẹ", "Bú xong rồi", "Phải", "15p", "Vừa xong"; dòng "Lần trước: trái lúc 11:20" và "Bun thường bú 15 phút"; thẻ tóm tắt; nút "Lưu" có `min-h-14!` và không `disabled`. Thứ tự các khối (R27). Hai lưới chip với class và 12 nhãn. Mỗi lần bấm gửi đúng sự kiện; nút chính gọi `onSubmit`. Không có bên gợi ý. Chọn sẵn theo "thường bú": null, 10, đã chọn 20, và 25 (bật "Khác").
- **"Khác":** hàng − + của thời lượng (chữ, `aria-label`, cỡ 44 px, ký tự "−" và "+", sự kiện, giá trị trả về của `onStep`); `disabled` ở giới hạn; hàng − + của "bao lâu trước" với "7 phút trước" và "lúc 14:25"; 0 và 240.
- **Ngủ:** không có "Bên nào?", 8 chip, chờ chọn thời lượng; thẻ tóm tắt "Ngủ · 1 giờ 30 phút".
- **Vẫn đang:** chỉ một câu hỏi, chip "Vừa mới", nút "Bấm giờ từ 14:22"; câu trả lời riêng với "Xong lúc nào?"; bản ngủ; bị chặn khi có timer cùng loại (và không chặn loại kia, không chặn chế độ đã xong).
- **Cảnh báo, lỗi, đồng hồ:** dòng trùng giờ nằm trên thẻ tóm tắt và vẫn lưu được; cữ kết thúc trong đúng phút bắt đầu thì không cảnh báo; chữ lỗi nằm trên nút chính, nút vẫn bấm được, `aria-busy` khi đang ghi; mọi giờ chạy theo `now`; `dirty` theo `touched`.

```diff
diff --git a/components/home/lateentry.test.tsx b/components/home/lateentry.test.tsx
new file mode 100644
index 0000000..3c3724d
--- /dev/null
+++ b/components/home/lateentry.test.tsx
@@ -0,0 +1,534 @@
+import type { ComponentProps } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { StepRow, type StepSide } from "@/components/quick/StepRow";
+import { Button } from "@/components/ui/Button";
+import { Segmented } from "@/components/ui/Segmented";
+import { findElements } from "@/components/ui/testTree";
+import {
+  initialLateState,
+  lateReducer,
+  type LateEvent,
+  type LateState,
+} from "@/lib/rules/lateEntry";
+import type { RunningLog } from "@/lib/rules/timer";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { LateEntrySheetView } from "./LateEntrySheet";
+
+type Props = ComponentProps<typeof LateEntrySheetView>;
+
+// 14:32:40 in Vietnam.
+const NOW = new Date("2026-12-13T07:32:40Z");
+const vn = (hhmmss: string) =>
+  new Date(`2026-12-13T${hhmmss}+07:00`).toISOString();
+const run = (state: LateState, ...events: LateEvent[]) =>
+  events.reduce(lateReducer, state);
+
+const base: Props = {
+  state: initialLateState("right"),
+  usual: 15,
+  babyName: "Bun",
+  nextSide: { suggest: "right", last: "left", lastAt: vn("11:20:00") },
+  logs: [],
+  running: [],
+  now: NOW,
+  busy: false,
+  error: null,
+  onEvent: () => true,
+  onSubmit: () => {},
+  onClose: () => {},
+};
+const sleepState = run(initialLateState("right"), {
+  kind: "type",
+  type: "sleep",
+});
+const leftFeed: RunningLog = {
+  id: "l1",
+  type: "breast",
+  details: { side: "left" },
+};
+
+const html = (props: Partial<Props> = {}) =>
+  renderToStaticMarkup(<LateEntrySheetView {...base} {...props} />);
+// The text of every button that is switched on, in page order.
+const pressed = (markup: string) =>
+  [...markup.matchAll(/aria-pressed="true"[^>]*>([^<]+)</g)].map((m) => m[1]);
+// The opening tag of the button with this text.
+const buttonTag = (markup: string, text: string) =>
+  markup.match(new RegExp(`<button[^>]*>${text}</button>`))?.[0] ?? "";
+const stepTag = (markup: string, label: string) =>
+  markup.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ??
+  "";
+const chips = (props: Partial<Props> = {}) =>
+  findElements(
+    LateEntrySheetView({ ...base, ...props }),
+    (el) =>
+      typeof el.props.label === "string" && typeof el.props.on === "boolean",
+  );
+
+describe("LateEntrySheetView: a finished breast feed", () => {
+  it("opens with the suggested side, the usual length and 'just now'", () => {
+    const markup = html();
+    expect(markup).toContain(">Ghi sau</h2>");
+    expect(markup).toContain(`d="${ICON_PATHS.heart}"`);
+    expect(pressed(markup)).toEqual([
+      "Bú mẹ",
+      "Bú xong rồi",
+      "Phải",
+      "15p",
+      "Vừa xong",
+    ]);
+    expect(markup).toContain(">Lần trước: trái lúc 11:20</span>");
+    expect(markup).toContain(">Bun thường bú 15 phút</span>");
+    expect(markup).toContain("bg-cat-feed/15");
+    expect(markup).toContain(">Bú phải · 15 phút</span>");
+    expect(markup).toContain(">Từ 14:17 đến 14:32 hôm nay</span>");
+    expect(markup).not.toContain('role="status"');
+    expect(markup).not.toContain('role="alert"');
+    expect(buttonTag(markup, "Lưu")).toContain("min-h-14!");
+    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
+  });
+
+  it("lays the blocks out in the spec's order", () => {
+    const markup = html();
+    const at = [
+      'aria-label="Ghi sau cho"',
+      'aria-label="Xong chưa?"',
+      ">Bên nào?</span>",
+      ">Bú khoảng bao lâu?</span>",
+      ">Xong lúc nào?</span>",
+      ">Bú phải · 15 phút</span>",
+      ">Lưu</button>",
+    ].map((text) => markup.indexOf(text));
+    expect(at.every((index) => index >= 0)).toBe(true);
+    expect([...at].sort((a, b) => a - b)).toEqual(at);
+  });
+
+  it("draws the chips in even grids with the app's chip colours", () => {
+    const markup = html();
+    expect(markup).toContain(
+      'aria-label="Bú khoảng bao lâu?" class="grid gap-1.5 grid-cols-6"',
+    );
+    expect(markup).toContain(
+      'aria-label="Xong lúc nào?" class="grid grid-cols-3 gap-1.5"',
+    );
+    expect(chips().map((chip) => chip.props.label)).toEqual([
+      "5p",
+      "10p",
+      "15p",
+      "20p",
+      "30p",
+      "Khác",
+      "Vừa xong",
+      "5p trước",
+      "10p trước",
+      "15p trước",
+      "30p trước",
+      "Khác",
+    ]);
+    expect(markup).toContain(
+      'aria-pressed="true" class="min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap bg-ink font-semibold text-bg">15p<',
+    );
+    expect(markup).toContain(
+      'aria-pressed="false" class="min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap glass font-medium text-ink">20p<',
+    );
+  });
+
+  it("sends an event for each control", () => {
+    const onEvent = vi.fn<(event: LateEvent) => boolean>(() => true);
+    const onSubmit = vi.fn();
+    const tree = LateEntrySheetView({ ...base, onEvent, onSubmit });
+    const press = (label: string, nth = 0) =>
+      (
+        findElements(
+          tree,
+          (el) => el.props.label === label && "on" in el.props,
+        )[nth].props.onClick as () => void
+      )();
+    const segment = (label: string) =>
+      findElements(
+        tree,
+        (el) => el.type === Segmented && el.props.label === label,
+      )[0].props.onChange as (next: string) => void;
+
+    press("20p");
+    press("Khác");
+    press("10p trước");
+    press("Khác", 1);
+    segment("Ghi sau cho")("sleep");
+    segment("Xong chưa?")("going");
+    segment("Bên nào?")("left");
+    // The side control has no empty choice to send.
+    segment("Bên nào?")("");
+    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
+      { kind: "durationChip", minutes: 20 },
+      { kind: "durationOther", current: 15 },
+      { kind: "agoChip", minutes: 10 },
+      { kind: "agoOther" },
+      { kind: "type", type: "sleep" },
+      { kind: "mode", mode: "going" },
+      { kind: "side", side: "left" },
+    ]);
+
+    const [save] = findElements(tree, (el) => el.type === Button);
+    (save.props.onClick as () => void)();
+    expect(onSubmit).toHaveBeenCalledOnce();
+  });
+
+  it("asks for a side when there is none to suggest", () => {
+    const markup = html({ state: initialLateState(null), nextSide: null });
+    expect(pressed(markup)).toEqual([
+      "Bú mẹ",
+      "Bú xong rồi",
+      "15p",
+      "Vừa xong",
+    ]);
+    expect(markup).not.toContain("Lần trước");
+    expect(markup).toContain(">Chọn bên bú</span>");
+    expect(markup).toContain(">Bấm Trái hoặc Phải ở trên</span>");
+    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
+  });
+
+  it("follows the usual length until the user picks a duration", () => {
+    const unknown = html({ usual: null });
+    expect(pressed(unknown)).toEqual([
+      "Bú mẹ",
+      "Bú xong rồi",
+      "Phải",
+      "Vừa xong",
+    ]);
+    expect(unknown).not.toContain("thường bú");
+    expect(unknown).toContain(">Chọn thời lượng bú</span>");
+    expect(buttonTag(unknown, "Lưu")).toContain('disabled=""');
+
+    expect(pressed(html({ usual: 10 }))).toContain("10p");
+
+    const picked = html({
+      usual: 10,
+      state: run(base.state, { kind: "durationChip", minutes: 20 }),
+    });
+    expect(pressed(picked)).toContain("20p");
+    expect(pressed(picked)).not.toContain("10p");
+    expect(picked).toContain(">Bun thường bú 10 phút</span>");
+
+    // A usual length that is no chip opens "Khác" on it.
+    const odd = html({ usual: 25 });
+    expect(pressed(odd)).toEqual([
+      "Bú mẹ",
+      "Bú xong rồi",
+      "Phải",
+      "Khác",
+      "Vừa xong",
+    ]);
+    expect(odd).toContain(">25 phút</span>");
+    expect(odd).toContain(">Bun thường bú 25 phút</span>");
+    expect(odd).toContain(">Bú phải · 25 phút</span>");
+  });
+});
+
+describe("LateEntrySheetView: Khác", () => {
+  it("shows the duration step row, with only Khác lit", () => {
+    const state = run(base.state, { kind: "durationOther", current: 12 });
+    const markup = html({ state });
+    expect(pressed(markup)).toEqual([
+      "Bú mẹ",
+      "Bú xong rồi",
+      "Phải",
+      "Khác",
+      "Vừa xong",
+    ]);
+    expect(markup).toContain(
+      '<span class="text-base font-bold text-ink">12 phút</span>',
+    );
+    expect(stepTag(markup, "Bớt 1 phút")).not.toContain('disabled=""');
+    expect(stepTag(markup, "Thêm 1 phút")).not.toContain('disabled=""');
+    expect(stepTag(markup, "Bớt 1 phút")).toContain("size-11");
+    expect(markup).toContain(">−</button>");
+    expect(markup).toContain(">+</button>");
+
+    const onEvent = vi.fn<(event: LateEvent) => boolean>(() => true);
+    const [row] = findElements(
+      LateEntrySheetView({ ...base, state, onEvent }),
+      (el) => el.type === StepRow,
+    );
+    expect((row.props.minus as StepSide).onStep()).toBe(true);
+    (row.props.plus as StepSide).onStep();
+    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
+      { kind: "durationStep", dir: -1, current: 12 },
+      { kind: "durationStep", dir: 1, current: 12 },
+    ]);
+  });
+
+  it("disables the duration steps at the limits", () => {
+    const top = html({
+      state: run(base.state, { kind: "durationOther", current: 60 }),
+    });
+    expect(stepTag(top, "Thêm 1 phút")).toContain('disabled=""');
+    const low = html({
+      state: run(sleepState, { kind: "durationOther", current: 15 }),
+    });
+    expect(low).toContain(">15 phút</span>");
+    expect(stepTag(low, "Bớt 15 phút")).toContain('disabled=""');
+    expect(stepTag(low, "Thêm 15 phút")).not.toContain('disabled=""');
+  });
+
+  it("shows the how-long-ago step row with the clock time", () => {
+    const state = run(
+      base.state,
+      { kind: "agoChip", minutes: 5 },
+      { kind: "agoOther" },
+      { kind: "agoStep", dir: 1 },
+      { kind: "agoStep", dir: 1 },
+    );
+    const markup = html({ state });
+    expect(pressed(markup)).toEqual([
+      "Bú mẹ",
+      "Bú xong rồi",
+      "Phải",
+      "15p",
+      "Khác",
+    ]);
+    expect(markup).toContain(
+      '<span class="text-base font-bold text-ink">7 phút trước</span>',
+    );
+    expect(markup).toContain(">lúc 14:25</span>");
+    expect(markup).toContain(">Từ 14:10 đến 14:25 hôm nay</span>");
+    expect(stepTag(markup, "Gần bây giờ hơn 1 phút")).not.toContain(
+      'disabled=""',
+    );
+    expect(stepTag(markup, "Xa bây giờ hơn 1 phút")).not.toContain(
+      'disabled=""',
+    );
+
+    const onEvent = vi.fn<(event: LateEvent) => boolean>(() => false);
+    const [row] = findElements(
+      LateEntrySheetView({ ...base, state, onEvent }),
+      (el) => el.type === StepRow,
+    );
+    expect((row.props.minus as StepSide).onStep()).toBe(false);
+    (row.props.plus as StepSide).onStep();
+    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
+      { kind: "agoStep", dir: -1 },
+      { kind: "agoStep", dir: 1 },
+    ]);
+  });
+
+  it("disables the how-long-ago steps at 0 and 240", () => {
+    const zero = html({ state: run(base.state, { kind: "agoOther" }) });
+    expect(zero).toContain(
+      '<span class="text-base font-bold text-ink">Vừa xong</span>',
+    );
+    expect(zero).toContain(">lúc 14:32</span>");
+    expect(stepTag(zero, "Gần bây giờ hơn 1 phút")).toContain('disabled=""');
+
+    let far = run(base.state, { kind: "agoOther" });
+    for (let i = 0; i < 240; i += 1)
+      far = lateReducer(far, { kind: "agoStep", dir: 1 });
+    const markup = html({ state: far });
+    expect(markup).toContain(">4 giờ 00 phút trước</span>");
+    expect(markup).toContain(">lúc 10:32</span>");
+    expect(stepTag(markup, "Xa bây giờ hơn 1 phút")).toContain('disabled=""');
+  });
+});
+
+describe("LateEntrySheetView: sleep", () => {
+  it("has no side, its own chips, and waits for a duration", () => {
+    const markup = html({ state: sleepState });
+    expect(markup).toContain(`d="${ICON_PATHS.moon}"`);
+    expect(markup).toContain("bg-cat-sleep/15");
+    expect(markup).not.toContain("Bên nào?");
+    expect(markup).not.toContain("thường bú");
+    expect(pressed(markup)).toEqual(["Ngủ", "Bé dậy rồi", "Vừa dậy"]);
+    expect(markup).toContain(
+      'aria-label="Ngủ được khoảng bao lâu?" class="grid gap-1.5 grid-cols-4"',
+    );
+    expect(
+      chips({ state: sleepState })
+        .slice(0, 8)
+        .map((chip) => chip.props.label),
+    ).toEqual(["20p", "30p", "45p", "1 giờ", "1g30", "2 giờ", "3 giờ", "Khác"]);
+    expect(markup).toContain(">Dậy lúc nào?</span>");
+    expect(markup).toContain(">Chọn thời lượng ngủ</span>");
+    expect(markup).toContain(">Bấm một chip ở trên, hoặc Khác</span>");
+    expect(buttonTag(markup, "Lưu")).toContain('disabled=""');
+  });
+
+  it("sums up a chosen sleep", () => {
+    const markup = html({
+      state: run(sleepState, { kind: "durationChip", minutes: 90 }),
+    });
+    expect(pressed(markup)).toEqual(["Ngủ", "Bé dậy rồi", "1g30", "Vừa dậy"]);
+    expect(markup).toContain(">Ngủ · 1 giờ 30 phút</span>");
+    expect(markup).toContain(">Từ 13:02 đến 14:32 hôm nay</span>");
+    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
+  });
+});
+
+describe("LateEntrySheetView: still going", () => {
+  const going = run(
+    base.state,
+    { kind: "mode", mode: "going" },
+    { kind: "agoChip", minutes: 10 },
+  );
+
+  it("asks only when it started, and offers to start the timer there", () => {
+    const markup = html({ state: going });
+    expect(markup).not.toContain("Bú khoảng bao lâu?");
+    expect(markup).not.toContain("Xong lúc nào?");
+    expect(markup).toContain(">Bé bắt đầu bú từ lúc nào?</span>");
+    expect(pressed(markup)).toEqual([
+      "Bú mẹ",
+      "Vẫn đang bú",
+      "Phải",
+      "10p trước",
+    ]);
+    expect(chips({ state: going }).map((chip) => chip.props.label)).toEqual([
+      "Vừa mới",
+      "5p trước",
+      "10p trước",
+      "15p trước",
+      "30p trước",
+      "Khác",
+    ]);
+    expect(markup).toContain(">Đang bú phải · từ 14:22</span>");
+    expect(markup).toContain(">Đồng hồ chạy tiếp, bú xong thì bấm Dừng</span>");
+    expect(buttonTag(markup, "Bấm giờ từ 14:22")).not.toContain('disabled=""');
+  });
+
+  it("keeps its own answer, apart from 'Xong lúc nào?'", () => {
+    const back = html({ state: run(going, { kind: "mode", mode: "done" }) });
+    expect(pressed(back)).toContain("Vừa xong");
+    expect(pressed(back)).not.toContain("10p trước");
+  });
+
+  it("words the sleep version", () => {
+    const markup = html({ state: run(going, { kind: "type", type: "sleep" }) });
+    expect(markup).not.toContain("Bên nào?");
+    expect(markup).toContain(">Bé ngủ từ lúc nào?</span>");
+    expect(markup).toContain(">Đang ngủ · từ 14:22</span>");
+    expect(markup).toContain(">Đồng hồ chạy tiếp, bé dậy thì bấm Dừng</span>");
+    expect(pressed(markup)).toEqual(["Ngủ", "Vẫn đang ngủ", "10p trước"]);
+  });
+
+  it("is blocked while a timer of that type runs", () => {
+    const runningRow = {
+      type: "breast",
+      started_at: vn("14:02:00"),
+      ended_at: null,
+      details: { side: "left" },
+    };
+    const markup = html({
+      state: going,
+      running: [leftFeed],
+      logs: [runningRow],
+    });
+    expect(markup).toContain(">Bé bắt đầu bú từ lúc nào?</span>");
+    expect(markup).toContain(">Đang có timer bú chạy</span>");
+    expect(markup).toContain(">Bấm Dừng ở Hôm nay khi bé bú xong</span>");
+    expect(markup).not.toContain('role="status"');
+    expect(buttonTag(markup, "Bấm giờ từ 14:22")).toContain('disabled=""');
+
+    // The same timer does not block a sleep, nor a finished feed: that one
+    // only gets the overlap warning.
+    const sleep = html({
+      state: run(going, { kind: "type", type: "sleep" }),
+      running: [leftFeed],
+      logs: [runningRow],
+    });
+    expect(buttonTag(sleep, "Bấm giờ từ 14:22")).not.toContain('disabled=""');
+    const doneFeed = html({
+      state: base.state,
+      running: [leftFeed],
+      logs: [runningRow],
+    });
+    expect(doneFeed).toContain("Trùng với cữ bú đang bấm giờ từ 14:02</p>");
+    expect(buttonTag(doneFeed, "Lưu")).not.toContain('disabled=""');
+  });
+});
+
+describe("LateEntrySheetView: warnings, errors and the clock", () => {
+  it("warns about an overlap above the summary, and still lets it save", () => {
+    const markup = html({
+      state: run(
+        sleepState,
+        { kind: "durationChip", minutes: 45 },
+        { kind: "agoChip", minutes: 30 },
+      ),
+      logs: [
+        {
+          type: "sleep",
+          started_at: vn("13:05:20"),
+          ended_at: vn("13:50:10"),
+          details: {},
+        },
+      ],
+    });
+    expect(markup).toContain(
+      '<p role="status" class="flex items-center gap-2 rounded-[18px] bg-warn-soft px-3.5 py-2.5 text-sm font-semibold text-warn-ink tabular-nums">',
+    );
+    expect(markup).toContain(`d="${ICON_PATHS.alert}"`);
+    expect(markup).toContain("Trùng với giấc ngủ 13:05–13:50</p>");
+    expect(markup.indexOf('role="status"')).toBeLessThan(
+      markup.indexOf(">Ngủ · 45 phút</span>"),
+    );
+    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
+  });
+
+  it("does not warn about a feed that ended in the minute this one starts", () => {
+    const markup = html({
+      state: run(base.state, { kind: "durationChip", minutes: 10 }),
+      logs: [
+        {
+          type: "breast",
+          started_at: vn("14:10:20"),
+          ended_at: vn("14:22:30"),
+          details: { side: "left" },
+        },
+      ],
+    });
+    expect(markup).toContain(">Từ 14:22 đến 14:32 hôm nay</span>");
+    expect(markup).not.toContain('role="status"');
+  });
+
+  it("shows a save error above the button, which stays usable", () => {
+    const markup = html({ error: "Không lưu được, thử lại" });
+    expect(markup).toContain(
+      '<p role="alert" class="text-[15px] text-danger">Không lưu được, thử lại</p>',
+    );
+    expect(markup.indexOf('role="alert"')).toBeLessThan(
+      markup.indexOf(">Lưu</button>"),
+    );
+    expect(buttonTag(markup, "Lưu")).not.toContain('disabled=""');
+    expect(buttonTag(html({ busy: true }), "Lưu")).toContain(
+      'aria-busy="true"',
+    );
+  });
+
+  it("moves every clock time with now", () => {
+    const state = run(
+      base.state,
+      { kind: "agoOther" },
+      { kind: "agoStep", dir: 1 },
+    );
+    const later = new Date(NOW.getTime() + 60_000);
+    const first = html({ state });
+    const second = html({ state, now: later });
+    expect(first).toContain(">lúc 14:31</span>");
+    expect(second).toContain(">lúc 14:32</span>");
+    expect(first).toContain(">Từ 14:16 đến 14:31 hôm nay</span>");
+    expect(second).toContain(">Từ 14:17 đến 14:32 hôm nay</span>");
+    const going = run(state, { kind: "mode", mode: "going" });
+    expect(html({ state: going })).toContain(">Bấm giờ từ 14:32</button>");
+    expect(html({ state: going, now: later })).toContain(
+      ">Bấm giờ từ 14:33</button>",
+    );
+  });
+
+  it("is dirty once the user changed something", () => {
+    const dirtyOf = (state: LateState) =>
+      (LateEntrySheetView({ ...base, state }) as { props: { dirty: boolean } })
+        .props.dirty;
+    expect(dirtyOf(base.state)).toBe(false);
+    expect(dirtyOf(run(base.state, { kind: "side", side: "left" }))).toBe(true);
+  });
+});
```

- [x] **Step 2: Chạy để thấy đỏ**

Run: `bunx vitest run components/home/lateentry.test.tsx`
Expected: FAIL, `Error: Cannot find package '@/components/quick/StepRow'`; `Test Files  1 failed (1)`, `Tests  no tests`.

- [x] **Step 3: Commit test**

```bash
git add components/home/lateentry.test.tsx
git commit -m "test(late): the Ghi sau sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Viết code (Patch 2)**

```diff
diff --git a/components/home/LateEntrySheet.tsx b/components/home/LateEntrySheet.tsx
new file mode 100644
index 0000000..11061ce
--- /dev/null
+++ b/components/home/LateEntrySheet.tsx
@@ -0,0 +1,461 @@
+"use client";
+
+import { useRef, useState } from "react";
+import { StepRow } from "@/components/quick/StepRow";
+import { FIELD_LABEL } from "@/components/quick/styles";
+import { Button } from "@/components/ui/Button";
+import { Icon } from "@/components/ui/Icon";
+import { Segmented } from "@/components/ui/Segmented";
+import { Sheet } from "@/components/ui/Sheet";
+import { toVietnameseError } from "@/lib/data/errors";
+import { useAddTimed, useStatsLogs } from "@/lib/data/logs";
+import { useNow } from "@/lib/hooks/useNow";
+import { statsFetchSince } from "@/lib/rules/dailyStats";
+import { vnDayRange } from "@/lib/rules/days";
+import type { LogLike } from "@/lib/rules/describeLog";
+import { formatMinutes } from "@/lib/rules/hero";
+import {
+  AGO_CHIPS,
+  AGO_MAX,
+  agoChipLabel,
+  agoStepText,
+  DURATION_CHIPS,
+  DURATION_LIMIT,
+  initialLateState,
+  LATE_MODES,
+  LATE_TYPES,
+  lateAgo,
+  lateBlocked,
+  lateCta,
+  lateDuration,
+  lateOverlap,
+  lateReady,
+  lateReducer,
+  lateSave,
+  lateSummary,
+  lateTimes,
+  OTHER_LABEL,
+  overlapText,
+  usualBreastMinutes,
+  type LateEvent,
+  type LateState,
+  type LateType,
+} from "@/lib/rules/lateEntry";
+import { formatVnTime } from "@/lib/rules/time";
+import {
+  nextBreastSide,
+  type BreastSide,
+  type NextSide,
+  type RunningLog,
+} from "@/lib/rules/timer";
+import { timedToast, type UndoToast } from "@/lib/rules/undo";
+import type { Baby, LogRow } from "@/lib/supabase/rows";
+import { CATEGORIES } from "@/lib/ui/categories";
+import { cx } from "@/lib/ui/cx";
+import { tapFeedback } from "@/lib/ui/haptics";
+
+const SIDES: { value: BreastSide | ""; label: string }[] = [
+  { value: "left", label: "Trái" },
+  { value: "right", label: "Phải" },
+];
+const SMALL = "text-[13px] leading-[18px] tabular-nums";
+const TINT: Record<LateType, { card: string; icon: string }> = {
+  breast: { card: "bg-cat-feed/15", icon: "text-cat-feed" },
+  sleep: { card: "bg-cat-sleep/15", icon: "text-cat-sleep" },
+};
+
+// Spec 2026-12-13 §3.3: the app's chip colours (ChipGroup) in an even grid.
+function Chip({
+  on,
+  label,
+  onClick,
+}: {
+  on: boolean;
+  label: string;
+  onClick: () => void;
+}) {
+  return (
+    <button
+      type="button"
+      aria-pressed={on}
+      onClick={onClick}
+      className={cx(
+        "min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap",
+        on ? "bg-ink font-semibold text-bg" : "glass font-medium text-ink",
+      )}
+    >
+      {label}
+    </button>
+  );
+}
+
+// Spec 2026-12-13 §5.3. No hooks here: a test may call it and walk the tree.
+export function LateEntrySheetView({
+  state,
+  usual,
+  babyName,
+  nextSide,
+  logs,
+  running,
+  now,
+  busy,
+  error,
+  onEvent,
+  onSubmit,
+  onClose,
+}: {
+  state: LateState;
+  // What the baby usually takes at the breast; null when not known.
+  usual: number | null;
+  babyName: string;
+  nextSide: NextSide | null;
+  logs: LogLike[];
+  running: RunningLog[];
+  now: Date;
+  busy: boolean;
+  error: string | null;
+  // Returns true when the state changed.
+  onEvent: (event: LateEvent) => boolean;
+  onSubmit: () => void;
+  onClose: () => void;
+}) {
+  const { type, mode } = state;
+  const breast = type === "breast";
+  const done = mode === "done";
+  const category = CATEGORIES[type];
+  const duration = lateDuration(state, usual);
+  const ago = lateAgo(state);
+  const blocked = lateBlocked(running, type);
+  const stuck = !done && blocked;
+  const limit = DURATION_LIMIT[type];
+  const summary = lateSummary({ state, duration, blocked, now });
+
+  const minutes = duration.minutes;
+  const overlap =
+    stuck || (done && minutes === null)
+      ? null
+      : lateOverlap({
+          logs,
+          type,
+          ...lateTimes({
+            mode,
+            durationMin: minutes ?? 0,
+            agoMin: ago.minutes,
+            now,
+          }),
+          now,
+        });
+
+  const durationQuestion = breast
+    ? "Bú khoảng bao lâu?"
+    : "Ngủ được khoảng bao lâu?";
+  const agoQuestion = done
+    ? breast
+      ? "Xong lúc nào?"
+      : "Dậy lúc nào?"
+    : breast
+      ? "Bé bắt đầu bú từ lúc nào?"
+      : "Bé ngủ từ lúc nào?";
+  const stepUnit = breast ? "1 phút" : "15 phút";
+
+  return (
+    <Sheet
+      open
+      onClose={onClose}
+      title="Ghi sau"
+      icon={category.icon}
+      iconColor={category.token}
+      dirty={state.touched}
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
+            disabled={!lateReady({ state, duration, blocked })}
+            className="min-h-14!"
+            onClick={onSubmit}
+          >
+            {lateCta(state, now)}
+          </Button>
+        </div>
+      }
+    >
+      <div className="flex flex-col gap-4 pt-1">
+        <Segmented
+          label="Ghi sau cho"
+          options={LATE_TYPES}
+          value={type}
+          onChange={(next) => onEvent({ kind: "type", type: next })}
+        />
+        <Segmented
+          label="Xong chưa?"
+          options={LATE_MODES[type]}
+          value={mode}
+          onChange={(next) => onEvent({ kind: "mode", mode: next })}
+        />
+
+        {breast && (
+          <div className="flex flex-col gap-2">
+            <span className={FIELD_LABEL}>Bên nào?</span>
+            <Segmented
+              label="Bên nào?"
+              options={SIDES}
+              value={state.side ?? ""}
+              onChange={(next) => {
+                if (next !== "") onEvent({ kind: "side", side: next });
+              }}
+            />
+            {nextSide && (
+              <span className={cx(SMALL, "text-muted")}>
+                Lần trước: {nextSide.last === "left" ? "trái" : "phải"} lúc{" "}
+                {formatVnTime(new Date(nextSide.lastAt))}
+              </span>
+            )}
+          </div>
+        )}
+
+        {done && (
+          <div className="flex flex-col gap-2">
+            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
+              <span className={FIELD_LABEL}>{durationQuestion}</span>
+              {breast && usual !== null && (
+                <span className={cx(SMALL, "text-muted")}>
+                  {babyName} thường bú {usual} phút
+                </span>
+              )}
+            </div>
+            <div
+              role="group"
+              aria-label={durationQuestion}
+              className={cx(
+                "grid gap-1.5",
+                breast ? "grid-cols-6" : "grid-cols-4",
+              )}
+            >
+              {DURATION_CHIPS[type].map((chip) => (
+                <Chip
+                  key={chip.minutes}
+                  on={!duration.custom && minutes === chip.minutes}
+                  label={chip.label}
+                  onClick={() =>
+                    onEvent({ kind: "durationChip", minutes: chip.minutes })
+                  }
+                />
+              ))}
+              <Chip
+                on={duration.custom}
+                label={OTHER_LABEL}
+                onClick={() =>
+                  onEvent({ kind: "durationOther", current: minutes })
+                }
+              />
+            </div>
+            {duration.custom && minutes !== null && (
+              <StepRow
+                minus={{
+                  label: `Bớt ${stepUnit}`,
+                  disabled: minutes <= limit.min,
+                  onStep: () =>
+                    onEvent({
+                      kind: "durationStep",
+                      dir: -1,
+                      current: minutes,
+                    }),
+                }}
+                plus={{
+                  label: `Thêm ${stepUnit}`,
+                  disabled: minutes >= limit.max,
+                  onStep: () =>
+                    onEvent({ kind: "durationStep", dir: 1, current: minutes }),
+                }}
+              >
+                <span className="text-base font-bold text-ink">
+                  {formatMinutes(minutes)}
+                </span>
+              </StepRow>
+            )}
+          </div>
+        )}
+
+        <div className="flex flex-col gap-2">
+          <span className={FIELD_LABEL}>{agoQuestion}</span>
+          <div
+            role="group"
+            aria-label={agoQuestion}
+            className="grid grid-cols-3 gap-1.5"
+          >
+            {AGO_CHIPS.map((chip) => (
+              <Chip
+                key={chip}
+                on={!ago.custom && ago.minutes === chip}
+                label={agoChipLabel(chip, type, mode)}
+                onClick={() => onEvent({ kind: "agoChip", minutes: chip })}
+              />
+            ))}
+            <Chip
+              on={ago.custom}
+              label={OTHER_LABEL}
+              onClick={() => onEvent({ kind: "agoOther" })}
+            />
+          </div>
+          {ago.custom && (
+            <StepRow
+              minus={{
+                label: "Gần bây giờ hơn 1 phút",
+                disabled: ago.minutes <= 0,
+                onStep: () => onEvent({ kind: "agoStep", dir: -1 }),
+              }}
+              plus={{
+                label: "Xa bây giờ hơn 1 phút",
+                disabled: ago.minutes >= AGO_MAX,
+                onStep: () => onEvent({ kind: "agoStep", dir: 1 }),
+              }}
+            >
+              <span className="text-base font-bold text-ink">
+                {agoStepText(ago.minutes, type, mode)}
+              </span>
+              <span className={cx(SMALL, "text-muted")}>
+                lúc{" "}
+                {formatVnTime(
+                  lateTimes({
+                    mode: "going",
+                    durationMin: 0,
+                    agoMin: ago.minutes,
+                    now,
+                  }).start,
+                )}
+              </span>
+            </StepRow>
+          )}
+        </div>
+
+        {overlap && (
+          <p
+            role="status"
+            className="flex items-center gap-2 rounded-[18px] bg-warn-soft px-3.5 py-2.5 text-sm font-semibold text-warn-ink tabular-nums"
+          >
+            <Icon name="alert" size={18} className="shrink-0" />
+            {overlapText(overlap)}
+          </p>
+        )}
+
+        <div
+          className={cx(
+            "flex items-center gap-3 rounded-[22px] px-4 py-3",
+            TINT[type].card,
+          )}
+        >
+          <Icon
+            name="clock"
+            size={22}
+            strokeWidth={2.2}
+            className={cx("shrink-0", TINT[type].icon)}
+          />
+          <div className="flex min-w-0 flex-col tabular-nums">
+            <span className="text-base font-bold text-ink">
+              {summary.title}
+            </span>
+            <span className={cx(SMALL, "text-ink")}>{summary.sub}</span>
+          </div>
+        </div>
+      </div>
+    </Sheet>
+  );
+}
+
+// Spec 2026-12-13 §5.5: the sheet with its data, state and saving.
+export function LateEntrySheet({
+  baby,
+  userId,
+  rows,
+  running,
+  onSaved,
+  onClose,
+}: {
+  baby: Baby;
+  userId: string;
+  // The home list (72 hours): the side to suggest, overlaps, and the usual
+  // length until the seven-day list has loaded.
+  rows: LogRow[];
+  running: RunningLog[];
+  onSaved: (toast: UndoToast) => void;
+  onClose: () => void;
+}) {
+  const now = useNow(1000);
+  const add = useAddTimed(baby.id, userId);
+  const week = useStatsLogs(baby.id, statsFetchSince(vnDayRange(now, 7)));
+  const nextSide = nextBreastSide(rows, now);
+  const [state, setState] = useState(() =>
+    initialLateState(nextBreastSide(rows, new Date())?.suggest ?? null),
+  );
+  // A held − or + button steps faster than renders: it needs the newest state
+  // and has to know at once whether a step changed anything (R12, R53).
+  const latest = useRef(state);
+  const [message, setMessage] = useState<string | null>(null);
+  const usual = usualBreastMinutes(week.data ?? rows, now);
+
+  function send(event: LateEvent): boolean {
+    const next = lateReducer(latest.current, event);
+    if (next === latest.current) return false;
+    latest.current = next;
+    setState(next);
+    return true;
+  }
+
+  function submit() {
+    // R49: the times are counted back from the moment of the press.
+    const input = lateSave({
+      state,
+      duration: lateDuration(state, usual),
+      blocked: lateBlocked(running, state.type),
+      now: new Date(),
+    });
+    if (!input) return;
+    const onError = (error: unknown) => setMessage(toVietnameseError(error));
+    setMessage(null);
+    const end = input.endedAt;
+    if (end === null) {
+      // A timer that keeps running: like pressing a timer button, no toast.
+      tapFeedback();
+      add.mutate(input, { onSuccess: onClose, onError });
+      return;
+    }
+    add.mutate(input, {
+      onSuccess: (id) => {
+        onSaved(
+          timedToast({
+            id,
+            type: input.type,
+            details: input.details,
+            start: input.startedAt,
+            end,
+          }),
+        );
+        onClose();
+      },
+      onError,
+    });
+  }
+
+  return (
+    <LateEntrySheetView
+      state={state}
+      usual={usual}
+      babyName={baby.name}
+      nextSide={nextSide}
+      logs={rows}
+      running={running}
+      now={now}
+      busy={add.isPending}
+      error={message}
+      onEvent={send}
+      onSubmit={submit}
+      onClose={onClose}
+    />
+  );
+}
diff --git a/components/quick/StepRow.tsx b/components/quick/StepRow.tsx
new file mode 100644
index 0000000..08ee9a9
--- /dev/null
+++ b/components/quick/StepRow.tsx
@@ -0,0 +1,48 @@
+"use client";
+
+import type { ReactNode } from "react";
+import { useHoldRepeat } from "@/lib/hooks/useHoldRepeat";
+
+export type StepSide = {
+  label: string;
+  disabled: boolean;
+  // Returns true when the value changed; false ends a held repeat.
+  onStep: () => boolean;
+};
+
+function StepButton({ glyph, side }: { glyph: string; side: StepSide }) {
+  const hold = useHoldRepeat(side.onStep);
+  return (
+    <button
+      type="button"
+      aria-label={side.label}
+      disabled={side.disabled}
+      className="glass flex size-11 shrink-0 touch-none items-center justify-center rounded-full text-[22px] leading-none text-ink select-none disabled:opacity-40"
+      {...hold}
+    >
+      {glyph}
+    </button>
+  );
+}
+
+// Spec 2026-12-13 R20, R22: the − / + row under a "Khác" chip. Holding a
+// button repeats the step.
+export function StepRow({
+  minus,
+  plus,
+  children,
+}: {
+  minus: StepSide;
+  plus: StepSide;
+  children: ReactNode;
+}) {
+  return (
+    <div className="glass flex items-center justify-between gap-2 rounded-full p-1">
+      <StepButton glyph="−" side={minus} />
+      <div className="flex min-w-0 flex-col items-center text-center tabular-nums">
+        {children}
+      </div>
+      <StepButton glyph="+" side={plus} />
+    </div>
+  );
+}
```

- [x] **Step 5: Chạy để thấy xanh**

Run: `bunx vitest run components/home/lateentry.test.tsx && bun run typecheck && bunx vitest run`
Expected: `Tests  21 passed (21)`; `tsc --noEmit` không báo lỗi (bằng chứng của `LateEntrySheet`, Diễn giải 7); cả bộ `Test Files  226 passed (226)`, `Tests  2240 passed (2240)`. Có thể thấy một dòng cảnh báo của `@supabase/supabase-js` về Node.js 20 trên stderr: đó là chữ của thư viện, không phải lỗi.

- [x] **Step 6: Commit code**

```bash
git add components/quick/StepRow.tsx components/home/LateEntrySheet.tsx
git commit -m "feat(late): the Ghi sau sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Run: `git log --oneline -10 && grep -rn "LateEntrySheet" components app --include="*.tsx" -l`
Expected: 10 commit của plan A, B, C; lệnh `grep` chỉ ra `components/home/LateEntrySheet.tsx` và `components/home/lateentry.test.tsx` (chưa nơi nào mở sheet). Plan C xong. Chạy tiếp plan D.

## Kết quả thực thi (2026-12-13)

- Task 1 Step 0: 8 commit của plan A và B trên cùng (`3230c88` đứng đầu); `Test Files  225 passed (225)`, `Tests  2219 passed (2219)`.
- Task 1: Patch 1 áp sạch; đỏ `Error: Cannot find package '@/components/quick/StepRow'`, `Test Files  1 failed (1)`, `Tests  no tests`; commit `e2bd055`. Patch 2 áp sạch; `Tests  21 passed (21)`; typecheck sạch; cả bộ `Test Files  226 passed (226)`, `Tests  2240 passed (2240)`; commit `685b013`.
- `grep -rln "LateEntrySheet" components app` chỉ ra `components/home/LateEntrySheet.tsx` và `components/home/lateentry.test.tsx`: chưa nơi nào mở sheet.
- Mọi số khớp `Expected` của plan. Nhánh có 10 commit của plan A, B, C, chưa push. `LateEntrySheet` (phần nối dữ liệu và ghi) mới có bằng chứng là typecheck; chưa chạy trong trình duyệt, chưa bấm "Lưu" lần nào.
