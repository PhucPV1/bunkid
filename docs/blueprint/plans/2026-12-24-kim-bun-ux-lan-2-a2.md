# Kim Bun — UX lần 2, plan A2: hai lỗi trên trang triệu chứng hiện tại, và kiểm cuối mốc A Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-24

**Goal:** Trang triệu chứng hiện tại không còn cho ra "Theo dõi tại nhà" khi ba mẹ chưa trả lời gì và chưa tự gõ nhiệt độ (phải bấm rõ "Bé không có dấu hiệu nào ở trên"), và kết quả "Đi cấp cứu ngay" luôn có nút gọi 115 ở đầu trang lẫn ở thanh đáy.

**Architecture:** Trang giữ nguyên cấu trúc. Luật khóa là hàm thuần `triageLocked` cạnh `triageAnswerCount`; `ResultBar` có thêm trạng thái khóa (hai hàng) và có thêm `RedCallBar` cho kết quả đỏ. Không đổi `evaluateTriage` hay nội dung câu hỏi. Plan E của spec sẽ thay cả trang này.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, ngay sau plan A1 (6 commit trên `322f5ff`). Baseline: `Test Files  246 passed (246)`, `Tests  2576 passed (2576)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1 | A (§5.1), phần thuốc | Thuốc hạ sốt nhận theo tên; cảnh báo liều ngay trên nút "Lưu". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md` |
| A2 | A (§5.1), phần triệu chứng | Hai lỗi của trang triệu chứng hiện tại; nhìn trên trình duyệt cả mốc A; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a2.md` |
| B–F | B, C, D, E, F | Đồng hồ; Hôm nay; tab Chăm sóc; kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Không migration, không đổi RLS, không thêm thư viện.
- Mọi lần ghi `logs` vẫn đi qua outbox (`enqueueLogChange`). Spec này không thêm cột hay trường nào vào `details`.
- Mục outbox lưu trên máy có thêm một trường tùy chọn `holdUntil` (R75); mục không có trường này được xử lý như hiện tại.
- Bản ghi đã có không bị đọc lại theo luật mới (R6).

### 3.2 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px. Ở bề rộng 375 px và 390 px: không chữ nào trong nút, nhãn hoặc ô bị cắt hay đè lên nhau, không có thanh cuộn ngang.
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét từ `lib/ui/icons.ts`; icon màu qua `ArtIcon`. Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh.
- Chạy được trên iOS 16.3 (browserslist `safari 16`). Thuộc tính mask viết cả `-webkit-mask-image` và `mask-image`.
- Không thêm chuyển động mới.
- Mọi phần tử bấm được là `<button>` hoặc `<a>` có tên đọc được; trạng thái chọn có `aria-pressed` hoặc `aria-current`, không chỉ bằng màu.
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.3 Tranh nguồn

- 24 tệp cảnh `{pose}-{period}-{family}.svg` giữ nguyên tên; khung nhìn đổi từ `0 0 390 340` thành `0 0 390 244` (R17).
- `docs/blueprint/art-src/build2.py` và `art_base.py` được sửa để sinh khung mới (`python3 build2.py <thư mục ra>`). Thư mục `docs/blueprint/art-src/app/scenes/` và `public/art/scenes/` giữ giống nhau từng byte.
- 42 tệp icon màu không đổi.

### 3.4 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không có DOM). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có. Vì vậy phần tương tác và phần hẹn giờ của toast (R2–R4, R54–R58, R72–R78) viết thành hàm thuần hoặc reducer để test được.
- Mốc làm việc gọi bằng chữ A–F (§5.7); M1–M9 là các bước kiểm thủ công (§7.2). Hết mỗi mốc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0. Mỗi mốc để app ở trạng thái dùng được.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.
- Đẩy lên `main` là triển khai: mỗi lần đẩy cần lời đồng ý của người dùng.

### 3.5 Chỗ bản vẽ khác spec

- Khung 1A chỉ cắt tranh cũ nên trăng bị cắt và mây nằm dưới lời chào; spec vẽ lại 24 cảnh (R17, R18).
- Khung 2A ghi nhãn "ĐANG NGỦ ĐƯỢC"; spec giữ nhãn hiện có ("ĐANG NGỦ"), vì nhãn dài nhất ("ĐANG NẰM SẤP ĐƯỢC") không vừa hàng có nhãn tuổi (R13).
- Khung 2A ghi "Đang ngủ" trên ô đồng hồ của thanh tab; spec ghi "Ngủ" (`timerLabel`), vì "Đang bú trái +1" không vừa ô (R14).
- Khung 3A ghi "Gọi 115, bác sĩ, nhóm máu và dị ứng"; spec giữ câu hiện có của thẻ Khẩn cấp (R35).
- Các khung 4A không vẽ dòng "Tuổi của bé", dòng miễn trừ và dòng "Lấy từ nhật ký trong 6 giờ qua."; xem R50, R63.
- Các khung "Hiện tại", 1B, 1C, 2B, 3B, 4B là để so sánh, không được chọn.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Spec đã được sửa sau khi duyệt** (mục Revisions của spec, 2026-12-24): R1 (thêm cách nhận tên, trừ miếng dán), R4 và R80 (công tắc app tự bật thì tự tắt khi tên đổi), R7, R55 và R57 (nhiệt độ điền sẵn từ nhật ký, và chip sốt nó khóa bật, không mở khóa). Plan này theo bản đã sửa.
- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (2 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan A1 rồi A2 theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác. Riêng các số đo và các bước đi thử trên trình duyệt (plan A2, Task 2 Step 3 và Step 4) được lấy trước ba chỗ sửa cuối cùng của luật (chip thuốc sau khi tên đã bật công tắc; chip sốt do nhiệt độ điền sẵn khóa bật không mở khóa; miếng dán hạ sốt không phải thuốc hạ sốt). Ba chỗ đó không đổi kích thước hay trạng thái nào trong các bước ấy, và mới chỉ có test, chưa được nhìn trên trình duyệt.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại). Cũng đừng chạy `prettier --write` lên `lib/rules/symptoms.test.ts`: tệp đó vốn chưa theo định dạng của prettier, chạy vào sẽ đổi cả những dòng không liên quan.
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec và hai file plan A1, A2 chưa commit: `git status` thấy chúng là untracked và chúng đi theo khi đổi nhánh. Chỉ commit chúng khi người dùng đồng ý (plan A2, Task 2 Step 6).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan A2, Task 2 Step 6. `main` được triển khai tự động khi có push.
- **Trình duyệt (plan A2).** Mặc định dùng Claude in Chrome; nếu không nối được thì hỏi người dùng một câu trước khi dùng khung Browser của app. Trang fixture không cần đăng nhập. Cổng dev đã dùng trước đó có thể còn service worker giữ CSS cũ: gỡ đăng ký service worker và xóa cache của trang trước khi nhìn.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R7, R8; test T4 |
| Task 2 | Kiểm cuối của mốc A (kiểu, toàn bộ test, build); phần của T20 cho phiếu thuốc và thanh đáy trang triệu chứng (375 px và 390 px); đi thử trên ba màn thật; chuẩn bị M1 và hỏi người dùng trước khi lên `main` |
| Đã xong ở plan A1 | R1–R6, R80; T1–T3 |
| Không ở mốc A | R10–R78, R81–R90; T5–T19, T21; phần còn lại của T20; M2–M9: các plan B–F. M1 do người dùng làm trên iPhone sau khi mốc A được triển khai, và được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R7 không nói chỗ trống dưới trang khi thanh đáy cao lên | Khi thanh đáy bị khóa (hai hàng, cao 122 px thay vì 70 px), `main` dùng `pb-10` thay cho `pb-4` | Để dòng cuối của danh sách không nằm dưới thanh | gap filled — assistant |
| R7: nút "Xem kết quả" bị khóa "mờ 50%, bấm không làm gì" | Thêm: nút đang khóa không có hiệu ứng nhấn (`active:scale`) | Nút không làm gì thì không nên lún xuống khi bấm | gap filled — assistant |
| R7 không nói thanh đang khóa ghi gì khi chip sốt đã bị nhiệt độ điền sẵn khóa bật | Thanh đang khóa luôn ghi "Xem kết quả", không ghi "· đã chọn n" | Con số đó đếm cả chip sốt không do ba mẹ chọn; ghi ra trên một nút đang khóa sẽ gây khó hiểu | gap filled — assistant |
| R7, R8 không nói hình dáng | Thanh khóa bo `rounded-[28px]` thay cho bo tròn hẳn vì có hai hàng; nút chữ 15 px đậm 600 màu `accent-text`; nút của thanh đỏ có icon điện thoại 22 px trước chữ | Theo cách các thanh và nút chữ khác của app đang vẽ | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** từ plan A1: nhánh và baseline (xem trên), và `keptState`, `withKeptState` của `components/ui/testState.ts` (patch test của Task 1 dùng chúng). Đã có trên `main`: `triageAnswerCount` (kết quả nằm trong biến `answers` của `TriageScreen`); state `celsius` của `TriageScreen` (`null` chừng nào người dùng chưa gõ vào ô nhiệt độ); `Call115Button` (`components/emergency/CallList.tsx`); `useHideChrome`; `hostElements` (`components/ui/testTree.ts`).

**Produces:** `lib/rules/symptoms.ts`: `triageLocked(input: { answers: number; typed: string | null }): boolean`. `components/triage/ResultBar.tsx`: `ResultBar({ count, locked, onSubmit, onNone })`, `RedCallBar()`. Plan E thay cả trang triệu chứng; R7 và R8 hết hiệu lực khi đó (spec R64), còn luật "nhiệt độ điền sẵn không mở khóa" được plan E giữ theo R57. Nhánh sau plan này: 8 commit trên `322f5ff`, `Test Files  246 passed (246)`, `Tests  2590 passed (2590)`.

---

### Task 1: Hai lỗi của trang triệu chứng hiện tại (spec R7, R8)

**Files:**

- Modify: `lib/rules/symptoms.ts`, `components/triage/ResultBar.tsx`, `components/triage/TriageScreen.tsx`
- Test: `lib/rules/symptoms.test.ts`, `components/triage/triage.test.tsx`

**Interfaces:**

- Consumes: `triageAnswerCount` (đã tính trong `TriageScreen` thành `answers`); `Call115Button`; `useHideChrome`.
- Produces: `triageLocked(input: { answers: number; typed: string | null }): boolean`; `ResultBar({ count, locked, onSubmit, onNone })`, `RedCallBar()`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: feat/kim-bun-ux-lan-2, 6 commit, tsc sạch, Test Files 246 passed (246), Tests 2576 passed (2576).

Run: `git branch --show-current && git log --oneline 322f5ff..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`, `6` (sáu commit của plan A1), `tsc --noEmit` không in lỗi, `Test Files  246 passed (246)`, `Tests  2576 passed (2576)`. Khác đi thì dừng: plan A1 chưa xong.

- [x] **Step 1: Viết test (patch 1)**

Test "sits where the tab bar sits…" và "a round 56 px 115 link, then the primary button" có sẵn canh việc thanh không khóa giữ nguyên markup; chúng phải xanh cả trước lẫn sau.

```diff
diff --git a/components/triage/triage.test.tsx b/components/triage/triage.test.tsx
index 6cdd049..dd7e81e 100644
--- a/components/triage/triage.test.tsx
+++ b/components/triage/triage.test.tsx
@@ -1,2 +1,3 @@
 import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
+import type { ComponentProps } from "react";
 import { renderToStaticMarkup } from "react-dom/server";
@@ -4,3 +5,7 @@ import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
 import { TabBarView } from "@/components/nav/TabBar";
-import { findElements } from "@/components/ui/testTree";
+import { Icon } from "@/components/ui/Icon";
+import type { Glass } from "@/components/ui/Glass";
+import type { Switch } from "@/components/ui/Switch";
+import { keptState } from "@/components/ui/testState";
+import { findElements, hostElements } from "@/components/ui/testTree";
 import { CONDITIONS } from "@/lib/content/conditions";
@@ -9,2 +14,4 @@ import { logsKey } from "@/lib/data/logs";
 import {
+  questionText,
+  RESULT_TITLE,
   visibleQuestions,
@@ -22,3 +29,12 @@ const state = vi.hoisted(() => ({
   hideChrome: undefined as boolean | undefined,
-  bar: null as { count: number; onSubmit: () => void } | null,
+  bar: null as {
+    count: number;
+    locked: boolean;
+    onSubmit: () => void;
+    onNone: () => void;
+  } | null,
+  chips: null as { onToggle: (code: string) => void } | null,
+  // The question switches, and the cards (the first holds the temperature).
+  switches: [] as ComponentProps<typeof Switch>[],
+  cards: [] as ComponentProps<typeof Glass>[],
   // Makes the temperature field read as invalid.
@@ -28,2 +44,34 @@ const state = vi.hoisted(() => ({
 }));
+vi.mock("react", async (importOriginal) => {
+  const { withKeptState } = await import("@/components/ui/testState");
+  return withKeptState(await importOriginal<typeof import("react")>());
+});
+vi.mock("@/components/ui/Glass", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("@/components/ui/Glass")>();
+  return {
+    Glass: (props: ComponentProps<typeof Glass>) => {
+      state.cards.push(props);
+      return actual.Glass(props);
+    },
+  };
+});
+vi.mock("@/components/ui/Switch", async (importOriginal) => {
+  const actual =
+    await importOriginal<typeof import("@/components/ui/Switch")>();
+  return {
+    Switch: (props: ComponentProps<typeof Switch>) => {
+      state.switches.push(props);
+      return actual.Switch(props);
+    },
+  };
+});
+vi.mock("./SymptomChips", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./SymptomChips")>();
+  return {
+    SymptomChips: (props: Parameters<typeof actual.SymptomChips>[0]) => {
+      state.chips = props;
+      return actual.SymptomChips(props);
+    },
+  };
+});
 vi.mock("@/components/actions/ChromeVisibility", () => ({
@@ -37,2 +85,3 @@ vi.mock("./ResultBar", async (importOriginal) => {
   return {
+    ...actual,
     ResultBar: (props: Props) => {
@@ -57,4 +106,6 @@ vi.mock("@/lib/rules/triage", async (importOriginal) => {
 beforeEach(() => {
+  keptState.reset();
   state.hideChrome = undefined;
   state.bar = null;
+  state.chips = null;
   state.badTemperature = false;
@@ -74,2 +125,6 @@ const baby = {
 function renderScreen(logs: LogRow[] = []) {
+  keptState.rewind();
+  state.bar = null;
+  state.switches = [];
+  state.cards = [];
   const client = new QueryClient();
@@ -83,2 +138,19 @@ function renderScreen(logs: LogRow[] = []) {
 
+// A temperature logged an hour ago.
+function loggedTemperature(celsius: number): LogRow {
+  const at = new Date(Date.now() - 3_600_000).toISOString();
+  return {
+    id: "c1",
+    baby_id: "b1",
+    type: "temperature",
+    started_at: at,
+    ended_at: at,
+    details: { celsius, method: "nach" },
+    note: null,
+    created_by: "u1",
+    created_at: at,
+    updated_at: at,
+  } as LogRow;
+}
+
 describe("TriageScreen", () => {
@@ -134,18 +206,7 @@ describe("TriageScreen", () => {
   it("the bar counts the fever chip locked by a logged temperature", () => {
-    const at = new Date(Date.now() - 3_600_000).toISOString();
-    const fever = {
-      id: "c1",
-      baby_id: "b1",
-      type: "temperature",
-      started_at: at,
-      ended_at: at,
-      details: { celsius: 38.5, method: "nach" },
-      note: null,
-      created_by: "u1",
-      created_at: at,
-      updated_at: at,
-    } as LogRow;
-    const html = renderScreen([fever]);
+    const html = renderScreen([loggedTemperature(38.5)]);
     expect(state.bar?.count).toBe(1);
-    expect(html).toContain(">Xem kết quả · đã chọn 1</button>");
+    // Spec 2026-12-24 (lần 2) R7: a reading from the diary keeps the bar
+    // locked, and a locked bar shows no count (the lock tests are below).
+    expect(html).toContain(">Xem kết quả</button>");
   });
@@ -178,3 +239,8 @@ describe("ResultBar", () => {
     return renderToStaticMarkup(
-      <ResultBar count={count} onSubmit={() => {}} />,
+      <ResultBar
+        count={count}
+        locked={false}
+        onSubmit={() => {}}
+        onNone={() => {}}
+      />,
     );
@@ -228,2 +294,230 @@ describe("ResultBar", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R7 (T4): with an answer the bar is what it was.
+  it("not locked: the markup of 2026-11-19, character for character", async () => {
+    expect(await bar(2)).toBe(
+      [
+        '<div class="glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center gap-2 rounded-full p-1.5 shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden">',
+        '<a href="tel:115" aria-label="Gọi cấp cứu 115" class="flex size-14 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger transition-transform duration-[120ms] active:scale-[0.97]">',
+        renderToStaticMarkup(<Icon name="phone" size={24} />),
+        "</a>",
+        '<button type="button" class="flex h-14 min-w-0 flex-1 items-center justify-center rounded-full bg-accent text-on-accent px-5 text-base font-semibold whitespace-nowrap transition-transform duration-[120ms] active:scale-[0.97]">Xem kết quả · đã chọn 2</button>',
+        "</div>",
+      ].join(""),
+    );
+  });
+
+  // Spec 2026-12-24 (lần 2) R7 (T4).
+  it("locked: Xem kết quả does nothing, and the way on is a text button under it", async () => {
+    const { ResultBar } =
+      await vi.importActual<typeof import("./ResultBar")>("./ResultBar");
+    const onSubmit = vi.fn();
+    const onNone = vi.fn();
+    const tree = ResultBar({ count: 0, locked: true, onSubmit, onNone });
+    const [result, none, ...rest] = hostElements(tree, "button");
+    expect(rest).toEqual([]);
+    expect(result.props.children).toBe("Xem kết quả");
+    // Locked with a fever chip the diary's temperature put on: no count shown.
+    const [withChip] = hostElements(
+      ResultBar({ count: 1, locked: true, onSubmit, onNone }),
+      "button",
+    );
+    expect(withChip.props.children).toBe("Xem kết quả");
+    expect(result.props["aria-disabled"]).toBe("true");
+    expect(result.props.onClick).toBeUndefined();
+    expect(String(result.props.className).split(" ")).toContain("opacity-50");
+    // A locked button does not answer a press.
+    expect(String(result.props.className).split(" ")).not.toContain(
+      "active:scale-[0.97]",
+    );
+    expect(none.props.children).toBe("Bé không có dấu hiệu nào ở trên");
+    expect(none.props.type).toBe("button");
+    for (const name of [
+      "basis-full",
+      "min-h-11",
+      "text-[15px]",
+      "font-semibold",
+      "text-accent-text",
+    ])
+      expect(String(none.props.className).split(" ")).toContain(name);
+    (none.props.onClick as () => void)();
+    expect(onNone).toHaveBeenCalledOnce();
+    expect(onSubmit).not.toHaveBeenCalled();
+    // The same bar in two rows: only the shape differs.
+    const outer = (html: string) =>
+      (/^<div class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");
+    const html = renderToStaticMarkup(tree);
+    const open = outer(await bar(0));
+    expect(outer(html).filter((name) => !open.includes(name))).toEqual([
+      "flex-wrap",
+      "rounded-[28px]",
+    ]);
+    expect(open.filter((name) => !outer(html).includes(name))).toEqual([
+      "rounded-full",
+    ]);
+    expect(html).toContain('<a href="tel:115" aria-label="Gọi cấp cứu 115"');
+  });
+
+  it("not locked: no text button and nothing disabled", async () => {
+    const html = await bar(0);
+    expect(html).not.toContain("Bé không có dấu hiệu nào ở trên");
+    expect(html).not.toContain("aria-disabled");
+    expect(html).not.toContain("opacity-50");
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R8 (T4).
+describe("RedCallBar", () => {
+  it("the same bar with one red 115 link across it", async () => {
+    const { RedCallBar, ResultBar } =
+      await vi.importActual<typeof import("./ResultBar")>("./ResultBar");
+    const html = renderToStaticMarkup(<RedCallBar />);
+    const open = renderToStaticMarkup(
+      <ResultBar
+        count={1}
+        locked={false}
+        onSubmit={() => {}}
+        onNone={() => {}}
+      />,
+    );
+    expect(html.slice(0, html.indexOf(">"))).toBe(
+      open.slice(0, open.indexOf(">")),
+    );
+    const link = /<a href="tel:115" class="([^"]*)">(.*)<\/a><\/div>$/.exec(
+      html,
+    );
+    for (const name of ["h-14", "flex-1", "bg-danger-solid", "text-on-danger"])
+      expect(link?.[1].split(" ")).toContain(name);
+    expect(link?.[2]).toBe(
+      `${renderToStaticMarkup(<Icon name="phone" size={22} />)}<span>Gọi cấp cứu 115</span>`,
+    );
+    expect(html).not.toContain("<button");
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R7 (T4).
+describe("TriageScreen: no result without an answer", () => {
+  const NONE = ">Bé không có dấu hiệu nào ở trên</button>";
+  const typeTemperature = (value: string) => {
+    const [input] = state.cards.flatMap((card) =>
+      hostElements(card.children, "input"),
+    );
+    (input.props.onChange as (e: unknown) => void)({ target: { value } });
+  };
+  const main = (html: string) => /<main class="([^"]*)"/.exec(html)?.[1] ?? "";
+
+  it("locked with no answer and no temperature, with room for the taller bar", () => {
+    const html = renderScreen();
+    expect(state.bar?.locked).toBe(true);
+    expect(html).toContain(NONE);
+    expect(main(html).split(" ")).toContain("pb-10");
+    expect(main(html).split(" ")).not.toContain("pb-4");
+  });
+
+  it("one chip opens it; taking the chip away locks it again", () => {
+    renderScreen();
+    const age = ageDays(baby.dob, new Date());
+    const [chip] = visibleSymptoms(TRIAGE.symptoms, age);
+    state.chips?.onToggle(chip.code);
+    const html = renderScreen();
+    expect(state.bar).toMatchObject({ locked: false, count: 1 });
+    expect(html).not.toContain(NONE);
+    expect(main(html).split(" ")).toContain("pb-4");
+    expect(main(html).split(" ")).not.toContain("pb-10");
+    state.chips?.onToggle(chip.code);
+    renderScreen();
+    expect(state.bar?.locked).toBe(true);
+  });
+
+  it("one switch opens it", () => {
+    renderScreen();
+    state.switches[0].onChange(true);
+    renderScreen();
+    expect(state.bar).toMatchObject({ locked: false, count: 1 });
+  });
+
+  it("a temperature filled in from the diary does not open it; a typed one does", () => {
+    const html = renderScreen([loggedTemperature(37)]);
+    expect(html).toContain(NONE);
+    expect(state.bar).toMatchObject({ locked: true, count: 0 });
+    // The logged value is cleared by hand, then only spaces are typed.
+    typeTemperature("");
+    renderScreen([loggedTemperature(37)]);
+    expect(state.bar?.locked).toBe(true);
+    typeTemperature("  ");
+    renderScreen();
+    expect(state.bar?.locked).toBe(true);
+    typeTemperature("36,8");
+    renderScreen();
+    expect(state.bar?.locked).toBe(false);
+  });
+
+  it("a logged fever does not open it either: the chip it locks on is not an answer", () => {
+    const html = renderScreen([loggedTemperature(38.5)]);
+    expect(state.bar).toMatchObject({ locked: true, count: 1 });
+    expect(html).toContain(NONE);
+    // Typing the same reading by hand is an answer.
+    typeTemperature("38,5");
+    const typed = renderScreen([loggedTemperature(38.5)]);
+    expect(state.bar).toMatchObject({ locked: false, count: 1 });
+    expect(typed).toContain(">Xem kết quả · đã chọn 1</button>");
+    expect(typed).not.toContain(NONE);
+  });
+
+  it("Bé không có dấu hiệu nào ở trên gives Theo dõi tại nhà", () => {
+    vi.stubGlobal("window", { scrollTo: vi.fn() });
+    renderScreen();
+    state.bar?.onNone();
+    const html = renderScreen();
+    expect(state.evaluated).toBe(1);
+    expect(html).toContain(">Theo dõi tại nhà</p>");
+    expect(state.bar).toBeNull();
+    expect(main(html).split(" ")).toContain("pb-4");
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R8 (T4).
+describe("TriageScreen: 115 by the level of the result", () => {
+  const PILL = ">Gọi cấp cứu 115</span>";
+  function resultWith(level: "red" | "yellow" | null) {
+    vi.stubGlobal("window", { scrollTo: vi.fn() });
+    renderScreen();
+    if (level) {
+      const age = ageDays(baby.dob, new Date());
+      const index = visibleQuestions(TRIAGE.questions, age).findIndex(
+        (question) => question.level === level,
+      );
+      const label = questionText(
+        visibleQuestions(TRIAGE.questions, age)[index],
+        age,
+      );
+      state.switches.find((s) => s.label === label)?.onChange(true);
+      renderScreen();
+      state.bar?.onSubmit();
+    } else state.bar?.onNone();
+    return renderScreen();
+  }
+
+  it("red: the pill stays under the header, a red bar at the bottom, no tab bar", () => {
+    const html = resultWith("red");
+    expect(html).toContain(`>${RESULT_TITLE.red}</p>`);
+    // The pill, then the bar.
+    expect(html.split(PILL)).toHaveLength(3);
+    expect(html.indexOf(PILL)).toBeLessThan(html.indexOf(RESULT_TITLE.red));
+    expect(html.lastIndexOf(PILL)).toBeGreaterThan(html.indexOf(">Làm lại<"));
+    expect(html.match(/fixed inset-x-4/g)).toHaveLength(1);
+    expect(state.hideChrome).toBe(true);
+    expect(state.bar).toBeNull();
+  });
+
+  it("yellow and green: no pill, no bar, the tab bar is back", () => {
+    for (const level of ["yellow", null] as const) {
+      keptState.reset();
+      const html = resultWith(level);
+      expect(html).toContain(`>${RESULT_TITLE[level ?? "green"]}</p>`);
+      expect(html).not.toContain(PILL);
+      expect(html).not.toContain("fixed inset-x-4");
+      expect(state.hideChrome).toBe(false);
+    }
+  });
 });
diff --git a/lib/rules/symptoms.test.ts b/lib/rules/symptoms.test.ts
index b0b793f..c00c264 100644
--- a/lib/rules/symptoms.test.ts
+++ b/lib/rules/symptoms.test.ts
@@ -14,2 +14,3 @@ import {
   triageAnswerCount,
+  triageLocked,
   visibleSymptoms,
@@ -235 +236,17 @@ describe("triageAnswerCount (spec 2026-11-19 §6)", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R7 (T4). `typed` is what the user typed into the
+// temperature field; null while the field still shows what the app filled in.
+describe("triageLocked", () => {
+  it("is locked with no answer and no temperature typed by hand", () => {
+    expect(triageLocked({ answers: 0, typed: null })).toBe(true);
+    expect(triageLocked({ answers: 0, typed: "" })).toBe(true);
+    expect(triageLocked({ answers: 0, typed: "  " })).toBe(true);
+  });
+
+  it("a typed temperature or one answer opens it", () => {
+    expect(triageLocked({ answers: 0, typed: "36,8" })).toBe(false);
+    expect(triageLocked({ answers: 1, typed: null })).toBe(false);
+    expect(triageLocked({ answers: 2, typed: "" })).toBe(false);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: mười ba dòng ×, Test Files 2 failed (2), Tests 13 failed | 36 passed (49); đã commit.

Run: `bunx vitest run lib/rules/symptoms.test.ts components/triage/triage.test.tsx 2>&1 | grep -E "^ +×|Error: Cannot find|Test Files|^ +Tests "`
Expected: mười ba dòng `×`, `Test Files  2 failed (2)`, `Tests  13 failed | 36 passed (49)`. Trong đó có test có sẵn "the bar counts the fever chip locked by a logged temperature", được sửa trong patch này: thanh đang khóa không ghi số đã chọn.

```bash
git add components/triage/triage.test.tsx lib/rules/symptoms.test.ts
git commit -m "test(triage): no result without an answer, and 115 under a red result" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Khóa thanh đáy khi chưa trả lời gì, và giữ nút 115 khi kết quả đỏ (patch 2)**

`triageLocked` (trong `lib/rules/symptoms.ts`, cạnh `triageAnswerCount`) đúng khi `answers === 0` và người dùng chưa tự gõ gì vào ô nhiệt độ: state `celsius` của `TriageScreen` là `null` chừng nào ô còn hiện số app điền sẵn từ nhật ký, nên một nhiệt độ điền sẵn không mở khóa. Nhiệt độ sốt điền sẵn có khóa bật chip sốt, nhưng chip đó không phải câu trả lời của ba mẹ: `TriageScreen` đếm riêng `given` bằng `triageAnswerCount` với `feverLocked: false` rồi mới hỏi `triageLocked`, nên thanh vẫn khóa; thanh đang khóa chỉ ghi "Xem kết quả", không ghi "· đã chọn n". Khi khóa, thanh thành hai hàng: nút "Xem kết quả" có `aria-disabled="true"`, mờ 50%, không gắn `onClick`; hàng dưới là nút chữ "Bé không có dấu hiệu nào ở trên", gọi đúng `submit` hiện có nên ra "Theo dõi tại nhà" như hôm nay. Khi không khóa, markup của thanh giống hệt hôm nay. Kết quả đỏ: `Call115Button` ở đầu trang không bị ẩn nữa, `RedCallBar` thay thanh đáy, và thanh tab vẫn ẩn. Trang kết quả đỏ vì vậy có ba liên kết `tel:115`: nút lớn đầu trang, "Cấp cứu 115" trong `CallList` có sẵn, và thanh đáy.

```diff
diff --git a/components/triage/ResultBar.tsx b/components/triage/ResultBar.tsx
index c536d36..af0095f 100644
--- a/components/triage/ResultBar.tsx
+++ b/components/triage/ResultBar.tsx
@@ -2,2 +2,11 @@ import { Icon } from "@/components/ui/Icon";
 
+// The place, width and shadow of the tab bar; `shape` is one round row or two.
+const bar = (shape: string) =>
+  `glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center gap-2 ${shape} p-1.5 shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden`;
+
+const RESULT_BUTTON =
+  "flex h-14 min-w-0 flex-1 items-center justify-center rounded-full bg-accent text-on-accent px-5 text-base font-semibold whitespace-nowrap";
+// A locked button does not answer a press.
+const PRESS = "transition-transform duration-[120ms] active:scale-[0.97]";
+
 // Spec 2026-11-19 §6: in place of the tab bar while there is no result, with
@@ -6,3 +15,5 @@ export function ResultBar({
   count,
+  locked,
   onSubmit,
+  onNone,
 }: {
@@ -10,6 +21,10 @@ export function ResultBar({
   count: number;
+  // Spec 2026-12-24 (lần 2) R7: no answer and no temperature yet, so "Xem kết
+  // quả" does nothing and "không có dấu hiệu nào" has to be said out loud.
+  locked: boolean;
   onSubmit: () => void;
+  onNone: () => void;
 }) {
   return (
-    <div className="glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center gap-2 rounded-full p-1.5 shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden">
+    <div className={bar(locked ? "flex-wrap rounded-[28px]" : "rounded-full")}>
       <a
@@ -23,7 +38,36 @@ export function ResultBar({
         type="button"
-        onClick={onSubmit}
-        className="flex h-14 min-w-0 flex-1 items-center justify-center rounded-full bg-accent text-on-accent px-5 text-base font-semibold whitespace-nowrap transition-transform duration-[120ms] active:scale-[0.97]"
+        aria-disabled={locked ? "true" : undefined}
+        onClick={locked ? undefined : onSubmit}
+        className={
+          locked ? `${RESULT_BUTTON} opacity-50` : `${RESULT_BUTTON} ${PRESS}`
+        }
       >
-        {count > 0 ? `Xem kết quả · đã chọn ${count}` : "Xem kết quả"}
+        {count > 0 && !locked
+          ? `Xem kết quả · đã chọn ${count}`
+          : "Xem kết quả"}
       </button>
+      {locked && (
+        <button
+          type="button"
+          onClick={onNone}
+          className="min-h-11 basis-full text-[15px] font-semibold text-accent-text"
+        >
+          Bé không có dấu hiệu nào ở trên
+        </button>
+      )}
+    </div>
+  );
+}
+
+// Spec 2026-12-24 (lần 2) R8: the bar under a red result.
+export function RedCallBar() {
+  return (
+    <div className={bar("rounded-full")}>
+      <a
+        href="tel:115"
+        className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-danger-solid px-5 text-base font-semibold whitespace-nowrap text-on-danger transition-transform duration-[120ms] active:scale-[0.97]"
+      >
+        <Icon name="phone" size={22} />
+        <span>Gọi cấp cứu 115</span>
+      </a>
     </div>
diff --git a/components/triage/TriageScreen.tsx b/components/triage/TriageScreen.tsx
index 2414023..d738450 100644
--- a/components/triage/TriageScreen.tsx
+++ b/components/triage/TriageScreen.tsx
@@ -22,2 +22,3 @@ import {
   triageAnswerCount,
+  triageLocked,
   visibleSymptoms,
@@ -35,3 +36,4 @@ import {
 import type { Baby } from "@/lib/supabase/rows";
-import { ResultBar } from "./ResultBar";
+import { cx } from "@/lib/ui/cx";
+import { RedCallBar, ResultBar } from "./ResultBar";
 import { SymptomChips } from "./SymptomChips";
@@ -60,3 +62,5 @@ export function TriageScreen({ baby }: { baby: Baby }) {
   // is a result; leaving the page shows the tab bar again.
-  useHideChrome(outcome === null);
+  // Spec 2026-12-24 (lần 2) R8: a red result keeps 115 there instead.
+  const red = outcome?.result.level === "red";
+  useHideChrome(outcome === null || red);
   // Step 1 (spec gốc §6.6): prefilled from a temperature logged in the last 6 hours, editable.
@@ -75,2 +79,12 @@ export function TriageScreen({ baby }: { baby: Baby }) {
   });
+  // Spec 2026-12-24 (lần 2) R7: nothing answered, nothing to work out. A fever
+  // chip that a temperature locked on is not an answer the user gave.
+  const given = triageAnswerCount({
+    chips,
+    selected: symptoms,
+    feverLocked: false,
+    questions,
+    checked,
+  });
+  const locked = triageLocked({ answers: given, typed: celsius });
   const wet = wetDiapersInWindow(logs.data ?? [], now);
@@ -139,5 +153,11 @@ export function TriageScreen({ baby }: { baby: Baby }) {
   // plus pb-4 clear its 70 px (56 px buttons, 6 px padding, 1 px border), also
-  // when it sits 44 px above the bottom on a notched phone.
+  // when it sits 44 px above the bottom on a notched phone. Locked, the bar is
+  // 122 px (a second row of 44 px and its 8 px gap) and gets pb-10.
   return (
-    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
+    <main
+      className={cx(
+        "mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2",
+        locked && !outcome ? "pb-10" : "pb-4",
+      )}
+    >
       <PageHeader
@@ -147,3 +167,3 @@ export function TriageScreen({ baby }: { baby: Baby }) {
       <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
-      {!outcome && <Call115Button label="Gọi cấp cứu 115" />}
+      {(!outcome || red) && <Call115Button label="Gọi cấp cứu 115" />}
       {outcome ? (
@@ -245,5 +265,11 @@ export function TriageScreen({ baby }: { baby: Baby }) {
           })}
-          <ResultBar count={answers} onSubmit={submit} />
+          <ResultBar
+            count={answers}
+            locked={locked}
+            onSubmit={submit}
+            onNone={submit}
+          />
         </>
       )}
+      {red && <RedCallBar />}
     </main>
diff --git a/lib/rules/symptoms.ts b/lib/rules/symptoms.ts
index 7bbb246..900eacc 100644
--- a/lib/rules/symptoms.ts
+++ b/lib/rules/symptoms.ts
@@ -77,2 +77,13 @@ export function triageAnswerCount(input: {
 
+// Spec 2026-12-24 (lần 2) R7: nothing has been answered yet, so "Xem kết quả"
+// is locked. A temperature the app filled in from the diary is not an answer;
+// `typed` is what the user typed into the field, null while they have not.
+// `answers` counts what the user picked: not a fever chip a temperature locked on.
+export function triageLocked(input: {
+  answers: number;
+  typed: string | null;
+}): boolean {
+  return input.answers === 0 && (input.typed ?? "").trim() === "";
+}
+
 // A copy of the set with the item added, or removed if it was there.
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 2 passed (2), Tests 49 passed (49), tsc sạch; đã commit.

Run: `bunx vitest run lib/rules/symptoms.test.ts components/triage/triage.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  2 passed (2)`, `Tests  49 passed (49)`, `tsc --noEmit` không in lỗi.

```bash
git add components/triage/ResultBar.tsx components/triage/TriageScreen.tsx lib/rules/symptoms.ts
git commit -m "feat(triage): lock an empty result, and keep 115 under a red one" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Kiểm cuối của mốc A

**Files:**

- Create rồi xóa, không commit: `app/fixture-a1/page.tsx`, `app/fixture-a2/page.tsx`

**Interfaces:**

- Consumes: mọi thứ plan A1 và Task 1 tạo ra.
- Produces: nhánh `feat/kim-bun-ux-lan-2` sẵn sàng gộp; câu hỏi cho người dùng.

- [x] **Step 1: Kiểm kiểu, toàn bộ test và build**

Kết quả khi thực thi: tsc sạch, Test Files 246 passed (246), Tests 2590 passed (2590); bun run build exit 0, ba dòng cuối là phần chú giải (SSG, Dynamic, dòng trống); lệnh diff đầu không in gì; 20 files changed, 1268 insertions(+), 76 deletions(-).

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi, `Test Files  246 passed (246)`, `Tests  2590 passed (2590)`.

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; tail -3 "${TMPDIR:-/tmp}/kb-build.log"`
Expected: `exit 0`, rồi ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống). (Trên bản sao, build được chạy với hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả đặt ngay trên dòng lệnh; trong repo thật các biến đó đã có sẵn.)

Run: `git diff --stat 322f5ff..HEAD -- lib/rules/alerts.ts lib/rules/alerts.test.ts lib/rules/triage.ts package.json bun.lock supabase | tail -1; git diff --stat 322f5ff..HEAD | tail -1`
Expected: lệnh đầu không in gì (luật đếm liều, luật mức kết quả, gói và cơ sở dữ liệu không đổi); lệnh sau in ` 20 files changed, 1268 insertions(+), 76 deletions(-)`.

- [x] **Step 2: Dựng hai trang fixture tạm**

Kết quả khi thực thi: hai tệp được chép nguyên văn từ plan bằng script; tsc sạch.

Tạo hai tệp dưới (không commit). Trang thứ nhất vẽ các mảnh của phiếu thuốc; trang thứ hai vẽ các thanh đáy và, sau khi bấm một nút ở đầu trang, gắn ba màn thật: `QuickEntrySheet`, `LogEditSheet`, `TriageScreen`, với một em bé giả 105 ngày tuổi và một liều hạ sốt giả cách đây một giờ. Không có gì được ghi chừng nào không bấm "Lưu" trên hai trang này.

`app/fixture-a1/page.tsx`:

```tsx
"use client";

// Temporary page for a visual check of plan A1. Never committed.
import { useState, type CSSProperties, type ReactNode } from "react";
import { MedicineFields } from "@/components/quick/MedicineFields";
import { MedicineWarnings } from "@/components/quick/MedicineWarnings";
import { Button } from "@/components/ui/Button";
import {
  changeMedicineForm,
  pickMedicine,
  type MedicineForm,
} from "@/lib/rules/medicineForm";

// Each box is drawn twice, 375 px and 390 px wide (ids `a375`, `a390`, …).
const WIDTHS = [375, 390];

function Box({
  id,
  caption,
  style,
  children,
}: {
  id: string;
  caption: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <>
      {WIDTHS.map((width) => (
        <figure
          key={width}
          id={`${id}${width}`}
          className="flex shrink-0 flex-col gap-2"
          style={{ width }}
        >
          <figcaption className="text-[13px] text-muted">
            {caption} · {width} px
          </figcaption>
          <div className="relative border border-line" style={style}>
            {children}
          </div>
        </figure>
      ))}
    </>
  );
}

export default function Page() {
  const [form, setForm] = useState<MedicineForm>({
    values: {
      name: "Hapacol 150",
      amount: "1",
      unit: "gói",
      antipyretic: true,
    },
    auto: true,
  });
  return (
    <main className="flex flex-wrap items-start gap-6 p-4">
      <Box id="a" caption="(a) MedicineFields, tên được nhận ra, auto">
        <div className="px-5 py-3">
          <MedicineFields
            values={form.values}
            onChange={(next) => setForm(changeMedicineForm(form, next))}
            names={["Paracetamol", "Siro ho"]}
            onPick={(name) => setForm(pickMedicine(form, name, []))}
            auto={form.auto}
          />
        </div>
      </Box>
      <Box id="b" caption="(b) MedicineWarnings ở chân phiếu, trên Lưu">
        {/* The Sheet's own footer box: p-2 around, then px-5 pt-2 pb-5. */}
        <div className="p-2">
          <div className="glass-strong rounded-[38px] px-5 pt-2 pb-5">
            <div className="flex flex-col gap-2">
              <MedicineWarnings
                warnings={[
                  "Chưa đủ 4 giờ từ liều hạ sốt trước (09:00).",
                  "Chưa đủ 4 giờ trước liều hạ sốt sau (12:30).",
                ]}
              />
              <Button type="submit" block className="min-h-14!">
                Lưu
              </Button>
            </div>
          </div>
        </div>
      </Box>
    </main>
  );
}
```

`app/fixture-a2/page.tsx`:

```tsx
"use client";

// Temporary page for a visual check of plan A2. Never committed.
// Nothing is written as long as "Lưu" is never pressed on this page.
import { useState, type CSSProperties, type ReactNode } from "react";
import { LogEditSheet } from "@/components/history/LogEditSheet";
import { QuickEntrySheet } from "@/components/home/QuickEntrySheet";
import { RedCallBar, ResultBar } from "@/components/triage/ResultBar";
import { TriageScreen } from "@/components/triage/TriageScreen";
import type { Baby, LogRow } from "@/lib/supabase/rows";

// The transform makes the box the containing block of the `fixed` bars.
const BAR_BOX: CSSProperties = { transform: "translateZ(0)", height: 220 };

// Each box is drawn twice, 375 px and 390 px wide (ids `a375`, `a390`, …).
const WIDTHS = [375, 390];

function Box({
  id,
  caption,
  style,
  children,
}: {
  id: string;
  caption: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <>
      {WIDTHS.map((width) => (
        <figure
          key={width}
          id={`${id}${width}`}
          className="flex shrink-0 flex-col gap-2"
          style={{ width }}
        >
          <figcaption className="text-[13px] text-muted">
            {caption} · {width} px
          </figcaption>
          <div className="relative border border-line" style={style}>
            {children}
          </div>
        </figure>
      ))}
    </>
  );
}

type Mode = "bars" | "med" | "edit" | "triage";

// A made-up baby, 105 days old, and one fever dose an hour ago. Built on the
// first click, so the server and the browser never disagree about the time.
function fake() {
  const baby = {
    id: "00000000-0000-4000-8000-00000000000b",
    family_id: "00000000-0000-4000-8000-00000000000f",
    name: "Bun",
    dob: new Date(Date.now() - 105 * 86_400_000).toISOString().slice(0, 10),
  } as unknown as Baby;
  const at = new Date(Date.now() - 3_600_000).toISOString();
  const dose = {
    id: "00000000-0000-4000-8000-00000000000d",
    baby_id: baby.id,
    type: "medicine",
    started_at: at,
    ended_at: at,
    details: { name: "Hapacol", amount: 1, unit: "gói", antipyretic: true },
    note: null,
    created_by: "00000000-0000-4000-8000-00000000000a",
  } as unknown as LogRow;
  return { baby, dose };
}

export default function Page() {
  const [mode, setMode] = useState<Mode>("bars");
  const [data, setData] = useState<ReturnType<typeof fake> | null>(null);
  const [log, setLog] = useState("chưa bấm");
  const open = (next: Mode) => {
    setData((current) => current ?? fake());
    setMode(next);
  };
  const close = () => setMode("bars");
  const USER = "00000000-0000-4000-8000-00000000000a";
  return (
    <>
      <nav className="flex flex-wrap gap-2 p-4">
        {(
          [
            ["bars", "Các thanh đáy"],
            ["med", "Phiếu thuốc thật"],
            ["edit", "Thêm bản ghi thật"],
            ["triage", "Trang triệu chứng thật"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            id={`mode-${key}`}
            onClick={() => open(key)}
            className="glass min-h-11 rounded-full px-4 text-[15px] font-semibold text-ink"
          >
            {label}
          </button>
        ))}
      </nav>
      {mode === "bars" && (
        <main className="flex flex-wrap items-start gap-6 p-4">
          <Box id="c" caption={`(c) ResultBar khóa · ${log}`} style={BAR_BOX}>
            <ResultBar
              count={0}
              locked
              onSubmit={() => setLog("onSubmit")}
              onNone={() => setLog("onNone")}
            />
          </Box>
          <Box id="d" caption="(d) ResultBar mở, đã chọn 2" style={BAR_BOX}>
            <ResultBar
              count={2}
              locked={false}
              onSubmit={() => setLog("onSubmit")}
              onNone={() => setLog("onNone")}
            />
          </Box>
          <Box id="e" caption="(e) RedCallBar" style={BAR_BOX}>
            <RedCallBar />
          </Box>
        </main>
      )}
      {mode === "med" && data && (
        <QuickEntrySheet
          type="medicine"
          babyId={data.baby.id}
          userId={USER}
          onClose={close}
          recentLogs={[data.dose]}
        />
      )}
      {mode === "edit" && data && (
        <LogEditSheet
          babyId={data.baby.id}
          userId={USER}
          log={null}
          canModify
          who="Mẹ"
          recentLogs={[data.dose]}
          onClose={close}
        />
      )}
      {mode === "triage" && data && <TriageScreen baby={data.baby} />}
    </>
  );
}
```

Run: `bun run typecheck`
Expected: `tsc --noEmit` không in lỗi.

- [x] **Step 3: Đo các mảnh ở 375 px và 390 px (phần của T20)**

Kết quả khi thực thi: khung Browser của app (người dùng chọn; Claude in Chrome không nối được), cửa sổ 1680×1000, theme night, không có service worker hay cache cũ. Hai đoạn đo trả đúng từng ký tự chuỗi Expected của fixture-a1 và fixture-a2. Hộp (c): bấm "Xem kết quả" thì chú thích vẫn "chưa bấm"; bấm "Bé không có dấu hiệu nào ở trên" thì thành "onNone".

Chạy `bun run dev`. Mở `http://localhost:3000/fixture-a1` trong một cửa sổ rộng ít nhất 1680 px và chạy đoạn sau trong trang (đoạn đo bỏ qua nút gạt: vùng bấm mở rộng của nó luôn rộng hơn khung 7 px, không phải chữ bị cắt):

```js
const r = (el) => { const b = el.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}`; };
const out = { sideways: document.documentElement.scrollWidth > innerWidth };
for (const w of [375, 390]) {
  const box = (id) => document.getElementById(id + w);
  const hint = [...box("a").querySelectorAll("p")].find((p) => p.textContent === "Tự bật theo tên thuốc.");
  out[w] = {
    hint: hint ? getComputedStyle(hint).fontSize : null,
    footer: [...box("b").querySelectorAll("[role=status], button")].map((k) => k.tagName + " " + r(k)),
    cut: [...document.querySelectorAll(`[id$="${w}"] button:not([role=switch]), [id$="${w}"] p`)].filter((el) => el.scrollWidth > el.clientWidth + 1).length,
  };
}
JSON.stringify(out);
```

Expected (đo trên khung Browser của app, cửa sổ 1680×1000): `{"375":{"hint":"13px","footer":["P 315x47","P 315x69","BUTTON 315x56"],"cut":0},"390":{"hint":"13px","footer":["P 330x47","P 330x47","BUTTON 330x56"],"cut":0},"sideways":false}`. Nghĩa là: dòng "Tự bật theo tên thuốc." có mặt dưới công tắc; hai cảnh báo đứng trước nút "Lưu" (ở 375 px câu thứ hai xuống hai dòng); không chữ nào bị cắt, không cuộn ngang.

Mở `http://localhost:3000/fixture-a2` (cùng cỡ cửa sổ) và chạy:

```js
const r = (el) => { const b = el.getBoundingClientRect(); return `${Math.round(b.width)}x${Math.round(b.height)}`; };
const out = { sideways: document.documentElement.scrollWidth > innerWidth };
for (const w of [375, 390]) {
  const bar = (id) => document.getElementById(id + w).querySelector(".fixed");
  const locked = bar("c").querySelectorAll("button")[0];
  out[w] = {
    locked: [r(bar("c")), ...[...bar("c").querySelectorAll("a, button")].map(r)],
    lockedState: [locked.getAttribute("aria-disabled"), getComputedStyle(locked).opacity],
    open: [r(bar("d")), ...[...bar("d").querySelectorAll("a, button")].map(r)],
    red: [r(bar("e")), ...[...bar("e").querySelectorAll("a")].map((x) => r(x) + " " + x.getAttribute("href"))],
    cut: [...document.querySelectorAll(`[id$="${w}"] button, [id$="${w}"] a`)].filter((el) => el.scrollWidth > el.clientWidth + 1).length,
  };
}
JSON.stringify(out);
```

Expected (cùng điều kiện): `{"375":{"locked":["341x122","56x56","263x56","327x44"],"lockedState":["true","0.5"],"open":["341x70","56x56","263x56"],"red":["341x70","327x56 tel:115"],"cut":0},"390":{"locked":["356x122","56x56","278x56","342x44"],"lockedState":["true","0.5"],"open":["356x70","56x56","278x56"],"red":["356x70","342x56 tel:115"],"cut":0},"sideways":false}`. Nghĩa là: thanh khóa cao 122 px với nút chữ cao 44 px; thanh mở và thanh đỏ cao 70 px như thanh hiện tại. Trong hộp (c): bấm "Xem kết quả" thì chú thích của hộp vẫn là "chưa bấm"; bấm "Bé không có dấu hiệu nào ở trên" thì chú thích thành "onNone".

- [x] **Step 4: Đi thử trên ba màn thật**

Kết quả khi thực thi: khung Browser của app ở 390×844, theme night, trên /fixture-a2; không bấm "Lưu", không bấm liên kết tel:115. (1) Phiếu thuốc: gõ "Hapacol" thì công tắc bật, có dòng "Tự bật theo tên thuốc." 13 px, câu cảnh báo ở 705–751 px và nút "Lưu" ở 759–815 px, cả hai ngoài form; sửa thành "Men" thì công tắc tắt, dòng và cảnh báo mất; Esc rồi "Bỏ thay đổi". (2) Thêm bản ghi, Loại "Thuốc", gõ "Panadol": như mục 1, cùng vị trí. (3) Trang triệu chứng: thanh 358×122, "Xem kết quả" aria-disabled=true mờ 0,5, nút chữ 344×44; chọn chip "Sổ mũi, nghẹt mũi, hắt hơi" thì thanh 358×70 ghi "Xem kết quả · đã chọn 1"; bỏ chọn thì khóa lại. (4) "Bé không có dấu hiệu nào ở trên" ra "Theo dõi tại nhà", không còn thanh đáy, không có nút 115 đầu trang. (5) Bật "Bé thở rên, hoặc có lúc ngừng thở" rồi "Xem kết quả · đã chọn 1": "Đi cấp cứu ngay", nút "Gọi cấp cứu 115" ở đầu trang dưới dòng miễn trừ, thanh đáy 358×70 với một liên kết đỏ 344×56, ba liên kết tel:115. Xem thêm ngoài plan: "Miếng dán hạ sốt" không bật công tắc; "Panado" làm công tắc app tự bật tắt lại, công tắc gạt tay giữ nguyên khi đổi tên; gõ 36,8 vào ô nhiệt độ thì mở khóa, xóa đi thì khóa lại; bấm nút đang khóa không làm gì. Trang /trieu-chung thật (khung Browser còn đăng nhập, chỉ xem): thanh khóa như trên, kết quả xanh thì thanh tab hiện lại, kết quả đỏ thì thanh tab vẫn ẩn và nút "Làm lại" cách thanh đỏ 40 px ở cuối trang. Chưa nhìn được: ô nhiệt độ điền sẵn từ nhật ký (nhật ký thật không có lần đo nào trong 6 giờ qua), và chip thuốc hạ sốt sau khi tên đã bật công tắc (fixture không có chip như vậy); hai trường hợp này mới chỉ có test.

Thu cửa sổ hẹp lại như điện thoại, vẫn ở `/fixture-a2`: khung Browser của app đặt được 390×844 (dùng khung đó thì phải hỏi người dùng trước, nên hỏi từ trước Step 3); Chrome chỉ hẹp tới 455 px, dùng 455×844 cũng được, vì mọi kỳ vọng dưới đây là trạng thái và chiều cao của thanh, trừ hai con số vị trí ở mục 1 là đo ở 390×844. Không bấm "Lưu" ở bước nào. Mọi dòng dưới đây đã thấy đúng trên bản sao (theme `night`, vì lúc đo đã quá 21 giờ).

1. Bấm "Phiếu thuốc thật". Gõ "Hapacol" vào ô "Tên thuốc". Kỳ vọng: công tắc "Thuốc hạ sốt" bật (`aria-checked="true"`), có dòng "Tự bật theo tên thuốc.", và câu `Chưa đủ 4 giờ từ liều hạ sốt trước (HH:mm).` nằm ở chân phiếu, ngoài `<form>`, ngay trên nút "Lưu" (đo được: câu ở 705–751 px, nút ở 759–815 px trên màn cao 844 px). Sửa tên thành "Men". Kỳ vọng: công tắc tắt lại, dòng và câu cảnh báo mất. Bấm Esc rồi "Bỏ thay đổi".
2. Bấm "Thêm bản ghi thật". Chọn Loại "Thuốc", gõ "Panadol" vào "Tên thuốc". Kỳ vọng: như mục 1 (công tắc bật, có dòng, câu cảnh báo ở chân phiếu trên nút "Lưu"). Bấm Esc rồi "Bỏ thay đổi".
3. Bấm "Trang triệu chứng thật". Kỳ vọng: thanh đáy cao 122 px, "Xem kết quả" mờ với `aria-disabled="true"`, bên dưới là "Bé không có dấu hiệu nào ở trên". Mở nhóm "Hô hấp" trong "Bé đang có gì?" và chọn "Sổ mũi, nghẹt mũi, hắt hơi". Kỳ vọng: thanh về 70 px, chỉ còn nút "Xem kết quả · đã chọn 1". Bỏ chọn chip đó. Kỳ vọng: thanh khóa lại như lúc đầu.
4. Bấm "Bé không có dấu hiệu nào ở trên". Kỳ vọng: kết quả "Theo dõi tại nhà"; không còn thanh đáy và không có nút "Gọi cấp cứu 115" ở đầu trang (như hiện tại với mức xanh). Bấm "Làm lại".
5. Bật công tắc "Bé thở rên, hoặc có lúc ngừng thở" rồi bấm "Xem kết quả · đã chọn 1". Kỳ vọng: kết quả "Đi cấp cứu ngay"; nút "Gọi cấp cứu 115" vẫn ở đầu trang, dưới dòng miễn trừ; thanh đáy cao 70 px chỉ có một liên kết đỏ "Gọi cấp cứu 115"; cả trang có ba liên kết `tel:115` (nút đầu trang, thanh đáy, "Cấp cứu 115" trong danh bạ). Không bấm gọi.

Chưa nhìn được trên trình duyệt, chỉ có test: trường hợp ô nhiệt độ được điền sẵn từ nhật ký (trang fixture không có nhật ký). Nếu phiên thực thi có dữ liệu thật với một lần đo nhiệt độ trong 6 giờ qua thì xem thêm trên trang `/trieu-chung` thật (chỉ xem): ô có số, thanh vẫn khóa.

- [x] **Step 5: Dọn hai trang fixture**

Kết quả khi thực thi: đã dừng dev server; xóa app/fixture-a1, app/fixture-a2 và .next/dev/types; tsc sạch; git status chỉ còn ba tệp tài liệu.

Dừng dev server, rồi:

Run: `rm -rf app/fixture-a1 app/fixture-a2 .next/dev/types && bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status --short` chỉ còn các tệp tài liệu chưa commit (spec và hai file plan). (Phải xóa `.next/dev/types`: sau khi dev server đã phục vụ trang fixture, thư mục sinh tự động đó còn trỏ tới trang vừa xóa và làm `tsc` báo lỗi.)

- [x] **Step 6: Dừng lại, hỏi người dùng**

Kết quả khi thực thi: người dùng trả lời trên thẻ câu hỏi ngày 2026-12-24: (1) "Gộp và push ngay": gộp nhánh feat/kim-bun-ux-lan-2 vào main và push; (2) "Commit cả ba": commit spec và hai file plan A1, A2; (3) đã nhắc bước kiểm M1 trên iPhone, việc công tắc do app tự bật sẽ tự tắt khi tên không còn được nhận ra, và miếng dán hạ sốt không tính là thuốc hạ sốt.

Không gộp, không push trước khi hỏi. Hỏi người dùng ba việc, một lần: (1) gộp nhánh `feat/kim-bun-ux-lan-2` vào `main` và push (push là triển khai) ngay sau mốc A, hay đợi các plan sau; (2) có commit spec và hai file plan A1, A2 cùng lúc không; (3) nhắc bước kiểm tay M1 họ sẽ làm trên iPhone sau khi triển khai: ghi thuốc tên "Hapacol" thì công tắc tự bật và có dòng "Tự bật theo tên thuốc."; ghi lần hai trong 4 giờ thì cảnh báo hiện ngay trên nút "Lưu"; xong thì xóa hai bản ghi thử. Trên trang triệu chứng: chưa chọn gì thì "Xem kết quả" mờ và có nút "Bé không có dấu hiệu nào ở trên"; chọn một dấu hiệu đỏ thì nút "Gọi cấp cứu 115" có ở đầu trang và ở thanh đáy (không bấm gọi). Nhắc thêm một điều họ đã chọn: công tắc do app tự bật sẽ tự tắt khi tên được sửa thành tên app không nhận ra (gõ sai chính tả, hãng không có trong danh sách), nên nhìn công tắc trước khi bấm "Lưu"; và miếng dán hạ sốt không được tính là thuốc hạ sốt.

Expected: câu trả lời của người dùng được ghi lại vào file plan này (bằng script), và chỉ làm đúng những việc họ đồng ý.
