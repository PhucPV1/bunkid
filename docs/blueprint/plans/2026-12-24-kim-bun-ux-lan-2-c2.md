# Kim Bun — UX lần 2, plan C2: dòng Vitamin D xuống "24 giờ qua" và một nút chữ "Quên dừng?" / "Quên bấm?" Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Màn đầu của Hôm nay gọn lại: dòng "Vitamin D đã uống …" rời thẻ trạng thái xuống cuối mục "24 giờ qua"; hai nút phụ dưới nút chính ("Quên dừng? Chọn số phút", "Bé bú xong rồi, ghi sau") và viên "Quên bấm? Ghi sau" được thay bằng một nút chữ nhỏ bên tiêu đề "Bấm giờ", ghi "Quên dừng?" khi thẻ đang có đồng hồ chạy và "Quên bấm?" khi không.

**Architecture:** `StatusCardView` bỏ prop `vitaminD`; `StatsSection` nhận nó và in làm dòng cuối. `MainActions` chỉ còn hàng nút chính (bỏ prop `onForgot`, `onLate`). `LateButton.tsx` có thêm `ForgotLink`: một nút chữ cao bằng tiêu đề (18 px) với vùng bấm 44 px. `TimerButtons` nhận prop `forgot` (chữ, hàm, có khóa hay không) thay cho `onLate`; `HomeScreen` chọn chữ và hàm theo thẻ trạng thái. Bảng nút cộng (`ActionSheet`) giữ viên `LateButton`; `TimerRow` và `LongTimerBanner` không đổi.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan C1 (6 commit trên `main` @ `549e215`). Baseline: `Test Files  246 passed (246)`, `Tests  2600 passed (2600)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1, A2 | A (§5.1) | Thuốc hạ sốt nhận theo tên; hai lỗi của trang triệu chứng. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md`, `…-a2.md` |
| B | B (§5.2) | Đồng hồ đang chạy có chữ. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md` |
| C1 | C (§5.3), tranh và hình học | 24 cảnh vẽ lại cho khung 390×244; khung tranh và chỗ bắt đầu của thẻ; màn đầu siết 24 px. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c1.md` |
| C2 | C, nội dung màn đầu | Dòng Vitamin D xuống "24 giờ qua"; một nút chữ "Quên dừng?" / "Quên bấm?". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c2.md` |
| C3 | C, viên chờ đồng bộ | Viên "n mục chờ đồng bộ" vẽ nổi trên Hôm nay và trong phần đầu của các trang khác. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c3.md` |
| C4 | C, kiểm cuối | Kiểu, test, build; trang fixture; đo R31 và phần của T20; M2; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c4.md` |
| D–F | D, E, F | Tab Chăm sóc; kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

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
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét từ `lib/ui/icons.ts`; icon màu qua `ArtIcon`. Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh; ngoại lệ duy nhất, do người dùng chọn, là nút chữ của R25 trên đốm màu của nền trang (D42).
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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `549e215`), đã áp đúng các patch của plan C1 tới plan này theo thứ tự, lấy lại từ chính các tệp plan. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** Bốn patch không đụng API nào của Next.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan C1–C4 chưa commit (`git status` thấy chúng là untracked), và file spec đang có phần sửa chưa commit (dòng Status; mục 3.2; D34, D37, D41, D42; câu về số R nhảy cách; R25, R27, R31, R33; T8, T20, M3; hai dòng mới ở mục 9). Chỉ commit chúng khi người dùng đồng ý (plan C4, Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan C4, Task 2. `main` được triển khai tự động khi có push. Theo R20, mã của mốc C chỉ được gộp sau khi người dùng xem ảnh ghép 24 cảnh và đồng ý (M2).

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R23 (phần dòng Vitamin D của test T9) |
| Task 2 | R24, R25, R26, R87; test T9 |
| Plan C1 | R17, R18, R19, R21, R22, R27, R32, R33, R86; test T7, T8 |
| Plan C3 | R28, R29, R30, R88; test T10 |
| Plan C4 | R20, R31; phần của T20 cho mốc C; M2; chuẩn bị M3, M5 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B) |
| Không ở mốc C | R34–R78, R81–R85, R89, R90; T11–T19, T21; phần còn lại của T20; M6–M9: các plan D–F. M1 (mốc A) và M4 (mốc B) do người dùng làm trên iPhone, và cùng M3, M5 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R25: chữ nút màu `accent-text`; §3.2: chữ đạt 4,5:1 ở cả 7 theme | Chữ nút màu `accent-text`, đúng R25. Trên nền trơn đạt từ 5,07:1 ở cả 7 theme (test `lib/ui/contrast.test.ts` có sẵn). Nhưng nút nằm trên một đốm màu của nền trang; đo trên ảnh chụp trang fixture (sai số khoảng 0,05): theme Trắng 4,3–4,5:1, Hồng dịu 4,5–4,6:1, Đào 4,7:1, Biển 5,2:1, Oải hương 5,5:1; Tối và Ban đêm tính trên màu token đều trên 6:1 | Người dùng xem ảnh so hai kiểu ngày 2026-12-24 và chọn giữ màu nhấn (spec D42), gạt đề xuất chữ màu `ink` | user |
| R25: "vùng bấm cao 44 px mà không làm hàng tiêu đề cao hơn 18 px"; §3.2: vùng bấm tối thiểu 44 px | Nút cao 18 px như tiêu đề; vùng bấm là phần tử giả `::after` của nó, vươn lên 10 px (hết khoảng trống dưới nút chính) và xuống 16 px: đủ 44 px. Nhưng 8 px cuối nằm chồng lên mép trên của hai ô "Hút sữa" và "Nằm sấp", và ở đó nút chữ nhận lần chạm (`z-10`; đo bằng `elementFromPoint`: 6 px dưới mép trên của ô còn là nút chữ, 10 px là ô). Hai ô đó vì vậy chỉ còn 50 trên 58 px của ô vuông (cả nút, kể cả nhãn, còn 70 trên 78 px) nhận lần chạm của chính nó | Sau khi siết khoảng cách (R33) chỉ còn 10 px trống phía trên và 8 px phía dưới hàng tiêu đề, nên vùng bấm 44 px phải lấn sang một bên. Lấn lên thì đụng nút chính; lấn xuống mà để ô thắng thì vùng bấm thật của nút chữ chỉ còn 36 px. Để nút chữ thắng thì chạm lệch chỉ mở một phiếu, không bấm nhầm một đồng hồ. Kiểu `::after` đã dùng ở chip của `EpisodeDayList` | gap filled — assistant; báo người dùng ở plan C4 |
| R25 không nói nút có khóa trong lúc app đang gửi lệnh bấm giờ hay không | Ở dạng "Quên dừng?" nút khóa (mờ 50%) trong lúc một lệnh bấm giờ hoặc dừng đang gửi, như nút "Quên dừng? Chọn số phút" mà nó thay và như nút "Quên dừng?" của `TimerRow`. Ở dạng "Quên bấm?" không khóa, như viên cũ | Giữ hành vi của hai nút mà nó thay | gap filled — assistant |
| R25 không nói hiệu ứng khi bấm; §3.2: không thêm chuyển động mới | Nút chữ không có hiệu ứng thu nhỏ khi bấm (viên cũ có) | Như các link chữ "Thống kê", "Tất cả" cùng kiểu trên trang | gap filled — assistant |
| R23: dòng Vitamin D "cùng kiểu chữ với dòng đó" | Một dòng `<p>` riêng cùng lớp chữ, cách dòng `Bình … · Tã bẩn …` 10 px như mọi dòng của mục | Khoảng cách sẵn có giữa các dòng của mục | gap filled — assistant |
| R25: khi tải dữ liệu lỗi (không có thẻ trạng thái) spec không nói nút ghi gì | Ghi "Quên bấm?" và mở phiếu Ghi sau | Không có đồng hồ nào trên thẻ, nên là nhánh "ngược lại" của R25 | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** plan C1: cột của `HomeFrame` `gap-2.5`, hai hàng nút `gap-2` và `gap-1`, thẻ trạng thái `gap-2.5`. Đã có sẵn: `useQuickActions` (`openStopAt(log)`, `openLate()`, `busy`), `LateButton`, `TimerRow`, `LongTimerBanner`, `vitaminDToday`.

**Produces:**

- `StatusCardView`: không còn prop `vitaminD` và không còn dòng Vitamin D; thẻ kết thúc bằng ba cột.
- `StatsSection({ tiles, totals, vitaminD })`: `vitaminD: string | null` (bắt buộc); in `Vitamin D đã uống {HH:mm}` làm dòng cuối.
- `MainActions({ state, busy, onTimer, onStop, nextSide })`: không còn `onForgot`, `onLate`.
- `ForgotLink({ label, onClick, disabled })` (`components/home/LateButton.tsx`); `LateButton` và `LATE_BUTTON_LABEL` giữ nguyên cho bảng nút cộng.
- `TimerButtons`: prop `forgot?: { label: string; onClick: () => void; disabled?: boolean }` thay cho `onLate`.
- Hai chuỗi "Quên dừng?" và "Quên bấm?" của nút chữ nằm trong `HomeScreen.tsx` (trang fixture của plan C4 chép lại hai chuỗi này).
- Nhánh sau plan này: 10 commit trên `549e215`; `Test Files  246 passed (246)`, `Tests  2604 passed (2604)`.

---

### Task 1: Dòng Vitamin D xuống cuối "24 giờ qua" (spec R23)

**Files:**

- Modify: `components/home/StatusCard.tsx`, `components/home/StatsSection.tsx`, `components/home/HomeScreen.tsx`
- Test: `components/home/statuscard.test.tsx`, `components/home/stats.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: `vitaminDToday(rows, now)` (đã có; trả giờ `HH:mm` hoặc `null`).
- Produces: `StatsSection` có prop `vitaminD: string | null`; `StatusCardView` không còn prop `vitaminD`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `6`; tsc sạch; Test Files 246 passed (246), Tests 2600 passed (2600).

Run: `git branch --show-current && git log --oneline 549e215..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `6` (sáu commit của plan C1); `tsc --noEmit` không in lỗi; `Test Files  246 passed (246)`, `Tests  2600 passed (2600)`. Khác đi thì dừng và hỏi: bốn patch được sinh trên đúng trạng thái đó. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 3 tệp "Applied … cleanly").

`statuscard.test.tsx`: bộ prop mẫu không còn `vitaminD`; test mới đưa lại giờ đó cho thẻ qua một phép ép kiểu (như một nơi gọi cũ) và đòi thẻ không in gì, kết thúc bằng ba cột. `stats.test.tsx`: bốn chỗ dựng `StatsSection` có thêm `vitaminD={null}`, và một test mới cho dòng cuối. `homescreen.test.tsx`: thứ tự các khối (dòng Vitamin D đứng sau dòng tổng của "24 giờ qua", trước "Gần đây") và dòng đó chỉ xuất hiện một lần, với lớp chữ của dòng tổng.

```diff
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index d421c13..4968e9a 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -371,3 +371,2 @@ describe("HomeScreen with logs", () => {
       ">Cữ bú tiếp<",
-      "Vitamin D đã uống 08:10",
       "Bé dậy",
@@ -379,2 +378,5 @@ describe("HomeScreen with logs", () => {
       ">24 giờ qua<",
+      ">Bình 90 ml</p>",
+      // Spec 2026-12-24 (lần 2) R23: the last line of "24 giờ qua".
+      ">Vitamin D đã uống 08:10</p></section>",
       ">Gần đây<",
@@ -414,3 +416,7 @@ describe("HomeScreen with logs", () => {
     expect(html).toContain(">ướt</span>");
-    expect(html).toContain(">Vitamin D đã uống 08:10</p>");
+    // Spec 2026-12-24 (lần 2) R23: once, under "24 giờ qua", not in the card.
+    expect(html.match(/Vitamin D đã uống/g)).toHaveLength(1);
+    expect(html).toContain(
+      '<p class="px-1 text-[13px] leading-[18px] text-muted tabular-nums">Vitamin D đã uống 08:10</p></section>',
+    );
     expect(html).not.toContain("Ghi Vitamin D hôm nay");
diff --git a/components/home/stats.test.tsx b/components/home/stats.test.tsx
index 82c40e7..ca5cefb 100644
--- a/components/home/stats.test.tsx
+++ b/components/home/stats.test.tsx
@@ -45,3 +45,7 @@ describe("StatsSection", () => {
     const html = renderToStaticMarkup(
-      <StatsSection tiles={tiles} totals="Bình 180 ml · Tã bẩn 2" />,
+      <StatsSection
+        tiles={tiles}
+        totals="Bình 180 ml · Tã bẩn 2"
+        vitaminD={null}
+      />,
     );
@@ -62,3 +66,3 @@ describe("StatsSection", () => {
     const html = renderToStaticMarkup(
-      <StatsSection tiles={tiles} totals={null} />,
+      <StatsSection tiles={tiles} totals={null} vitaminD={null} />,
     );
@@ -84,3 +88,3 @@ describe("StatsSection", () => {
     const html = renderToStaticMarkup(
-      <StatsSection tiles={rated} totals="Tã bẩn 1" />,
+      <StatsSection tiles={rated} totals="Tã bẩn 1" vitaminD={null} />,
     );
@@ -99,3 +103,3 @@ describe("StatsSection", () => {
     const html = renderToStaticMarkup(
-      <StatsSection tiles={tiles} totals={null} />,
+      <StatsSection tiles={tiles} totals={null} vitaminD={null} />,
     );
@@ -104,2 +108,24 @@ describe("StatsSection", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R23: the time of today's Vitamin D closes the
+  // section, in the type of the totals line.
+  it("ends with the Vitamin D line, after the totals line when there is one", () => {
+    const muted = "px-1 text-[13px] leading-[18px] text-muted tabular-nums";
+    const both = renderToStaticMarkup(
+      <StatsSection
+        tiles={tiles}
+        totals="Bình 180 ml · Tã bẩn 2"
+        vitaminD="08:10"
+      />,
+    );
+    expect(lines(both)).toEqual([
+      [muted, "Bình 180 ml · Tã bẩn 2"],
+      [muted, "Vitamin D đã uống 08:10"],
+    ]);
+    const alone = renderToStaticMarkup(
+      <StatsSection tiles={tiles} totals={null} vitaminD="08:10" />,
+    );
+    expect(lines(alone)).toEqual([[muted, "Vitamin D đã uống 08:10"]]);
+    expect(alone.endsWith(">Vitamin D đã uống 08:10</p></section>")).toBe(true);
+  });
 });
diff --git a/components/home/statuscard.test.tsx b/components/home/statuscard.test.tsx
index dec55f0..24119c6 100644
--- a/components/home/statuscard.test.tsx
+++ b/components/home/statuscard.test.tsx
@@ -42,3 +42,2 @@ const props = (state: HeroState<LogRow>, over: Partial<Props> = {}): Props => ({
   tiles: TILES,
-  vitaminD: null,
   ...over,
@@ -232,3 +231,3 @@ describe("StatusCardView", () => {
     expect(none).not.toContain("h-px bg-line");
-    const unknown = html(props(AWAKE, { tiles: null, vitaminD: "08:10" }));
+    const unknown = html(props(AWAKE, { tiles: null }));
     expect(unknown).toContain(">Đang thức</span>");
@@ -236,10 +235,12 @@ describe("StatusCardView", () => {
     expect(unknown).not.toContain("h-px bg-line");
-    expect(unknown).not.toContain("Vitamin D");
   });
 
-  it("adds the Vitamin D line under the columns once today's dose is logged", () => {
-    expect(html(props(AWAKE, { vitaminD: "08:10" }))).toContain(
-      '</div><p class="text-[13px] leading-[18px] text-muted">Vitamin D đã uống 08:10</p></section>',
-    );
-    expect(html(props(AWAKE))).not.toContain("Vitamin D");
+  // Spec 2026-12-24 (lần 2) R23: the Vitamin D line moved to "24 giờ qua"
+  // (StatsSection). The card ends with its three columns, even for a caller
+  // that still hands it the time.
+  it("has no Vitamin D line: the three columns close the card", () => {
+    const out = html({ ...props(AWAKE), vitaminD: "08:10" } as Props);
+    expect(out).not.toContain("Vitamin D");
+    expect(out).not.toContain("<p ");
+    expect(out.endsWith("</span></div></div></section>")).toBe(true);
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: bốn dòng × đúng bốn tên ở dưới, Test Files 3 failed (3), Tests 4 failed | 43 passed (47). Commit 3498887.

Run: `bunx vitest run components/home/statuscard.test.tsx components/home/stats.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bốn dòng `×` ("has no Vitamin D line: the three columns close the card", "ends with the Vitamin D line, after the totals line when there is one", "stacks the blocks 10 px apart, in the spec's order", "shows the three status tiles and the Vitamin D time, not the Vitamin D button"), `Test Files  3 failed (3)`, `Tests  4 failed | 43 passed (47)`.

```bash
git add components/home/homescreen.test.tsx components/home/stats.test.tsx components/home/statuscard.test.tsx
git commit -m "test(home): the Vitamin D line closes 24 giờ qua, not the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Dời dòng Vitamin D (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (3 tệp).

`StatusCardView` bỏ prop `vitaminD` và đoạn `<p>` cuối thẻ. `StatsSection` nhận `vitaminD` và in `Vitamin D đã uống {HH:mm}` sau dòng tổng, cùng lớp chữ (hằng `LINE`). `HomeScreen` chuyển `vitaminD` từ thẻ sang `StatsSection`. Nút "Ghi Vitamin D hôm nay" (`VitaminDButton`) không đổi: vẫn hiện cho tới khi có liều trong ngày.

```diff
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index a182998..e084d6f 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -162,3 +162,2 @@ export function HomeScreen({
                 }
-                vitaminD={vitaminD}
               />
@@ -223,2 +222,3 @@ export function HomeScreen({
               totals={totalsLine(windowTotals(rows, now))}
+              vitaminD={vitaminD}
             />
diff --git a/components/home/StatsSection.tsx b/components/home/StatsSection.tsx
index 3a6a256..f1b8d3f 100644
--- a/components/home/StatsSection.tsx
+++ b/components/home/StatsSection.tsx
@@ -7,4 +7,7 @@ import { GROUP_LABEL } from "./sectionTitle";
 
+const LINE = "px-1 text-[13px] leading-[18px] text-muted tabular-nums";
+
 // Spec 2026-11-19 §3.5: the tiles, then one sentence per yellow or red rating
 // (in tile order), then the totals line when there is something to total.
+// Spec 2026-12-24 (lần 2) R23: the time of today's Vitamin D comes last.
 export function StatsSection({
@@ -12,2 +15,3 @@ export function StatsSection({
   totals,
+  vitaminD,
 }: {
@@ -15,2 +19,4 @@ export function StatsSection({
   totals: string | null;
+  // The time of today's Vitamin D, once logged.
+  vitaminD: string | null;
 }) {
@@ -53,7 +59,4 @@ export function StatsSection({
       )}
-      {totals && (
-        <p className="px-1 text-[13px] leading-[18px] text-muted tabular-nums">
-          {totals}
-        </p>
-      )}
+      {totals && <p className={LINE}>{totals}</p>}
+      {vitaminD && <p className={LINE}>Vitamin D đã uống {vitaminD}</p>}
     </section>
diff --git a/components/home/StatusCard.tsx b/components/home/StatusCard.tsx
index 699d805..6bb856f 100644
--- a/components/home/StatusCard.tsx
+++ b/components/home/StatusCard.tsx
@@ -82,3 +82,2 @@ export function StatusCardView({
   tiles,
-  vitaminD,
 }: {
@@ -93,4 +92,2 @@ export function StatusCardView({
   tiles: StatusTile[] | null;
-  // The time of today's Vitamin D, once logged.
-  vitaminD: string | null;
 }) {
@@ -200,7 +197,2 @@ export function StatusCardView({
       )}
-      {tiles && vitaminD && (
-        <p className="text-[13px] leading-[18px] text-muted">
-          Vitamin D đã uống {vitaminD}
-        </p>
-      )}
     </Glass>
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 3 passed (3), Tests 47 passed (47), tsc sạch. Commit b85c21f.

Run: `bunx vitest run components/home/statuscard.test.tsx components/home/stats.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  3 passed (3)`, `Tests  47 passed (47)`, `tsc --noEmit` không in lỗi.

```bash
git add components/home/HomeScreen.tsx components/home/StatsSection.tsx components/home/StatusCard.tsx
git commit -m "feat(home): the Vitamin D line moves from the status card to 24 giờ qua" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Một nút chữ "Quên dừng?" / "Quên bấm?" bên tiêu đề "Bấm giờ" (spec R24, R25, R26, R87)

**Files:**

- Modify: `components/home/MainActions.tsx`, `components/home/LateButton.tsx`, `components/home/TimerButtons.tsx`, `components/home/HomeScreen.tsx`
- Test: `components/home/mainactions.test.tsx`, `components/home/buttons.test.tsx`, `components/home/homescreen.test.tsx`
- Không sửa (test canh): `components/actions/ActionSheet.tsx`, `components/home/TimerRow.tsx`, `components/home/LongTimerBanner.tsx` và ba tệp test của chúng

**Interfaces:**

- Consumes: `actions.openStopAt(log)`, `actions.openLate()`, `actions.busy` (`useQuickActions`); `heroLog` (đồng hồ trên thẻ trạng thái, đã có trong `HomeScreen`).
- Produces: `ForgotLink({ label, onClick, disabled })`; `TimerButtons` với prop `forgot`; `MainActions` không còn `onForgot`, `onLate`.

- [x] **Step 0: Chạy test canh trên mã chưa sửa (R26, R87)**

Kết quả khi thực thi: Test Files 3 passed (3), Tests 23 passed (23).

Run: `bunx vitest run components/actions/actionsheet.test.tsx components/home/timerrow.test.tsx components/home/longtimer.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `Test Files  3 passed (3)`, `Tests  23 passed (23)`. Ba tệp này canh những chỗ không được đổi: bảng nút cộng còn viên "Quên bấm? Ghi sau"; `TimerRow` và `LongTimerBanner` còn nút "Quên dừng?" của chúng. Task này không sửa dòng nào trong ba tệp đó; Step 4 chạy lại chúng.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (3 tệp).

`mainactions.test.tsx`: hàng nút chính đứng một mình (không còn "Quên dừng? Chọn số phút", không còn "Bé bú xong rồi, ghi sau"); dòng "Lần trước: … lúc …" còn nguyên. Hai test "Bé dậy stops the sleep" và "labels the suggested side and says which side was last, …" là test canh: xanh cả trước lẫn sau. `buttons.test.tsx`: khối test của viên cũ được thay bằng khối "TimerButtons 'Quên…' text button": nút chữ 13 px đậm 600 màu `accent-text` với icon đồng hồ 15 px, không nền kính, cao bằng tiêu đề và có vùng bấm `::after` vươn lên 10 px, xuống 16 px, nằm trên các ô bên dưới (`z-10`); chữ do nơi gọi đưa; hàm được gọi không tham số; khóa được. `homescreen.test.tsx`: bỏ lớp bọc của `MainActions`, thêm lớp bọc của `TimerButtons` để lấy prop `forgot`; khi thẻ có đồng hồ ngủ đang chạy và một đồng hồ nằm sấp chạy bên cạnh, nút chữ ghi "Quên dừng?" và mở phiếu cho đồng hồ ngủ (`s1`), còn băng vàng và `TimerRow` vẫn mở phiếu cho đồng hồ nằm sấp (`t1`): R87; khi không có đồng hồ trên thẻ, nút ghi "Quên bấm?" và gọi `openLate`. Mock của `useQuickActions` có thêm cờ `busy` để kiểm nút "Quên dừng?" khóa trong lúc một lệnh bấm giờ đang gửi, còn "Quên bấm?" thì không.

```diff
diff --git a/components/home/buttons.test.tsx b/components/home/buttons.test.tsx
index 375863b..355a268 100644
--- a/components/home/buttons.test.tsx
+++ b/components/home/buttons.test.tsx
@@ -5,3 +5,3 @@ import type { RunningLog } from "@/lib/rules/timer";
 import { ICON_PATHS } from "@/lib/ui/icons";
-import { LateButton } from "./LateButton";
+import { ForgotLink } from "./LateButton";
 import { QuickLogGrid } from "./QuickLogGrid";
@@ -187,5 +187,8 @@ describe("QuickLogGrid", () => {
 
-// Spec 2026-12-13 R31, R32.
-describe("TimerButtons 'Ghi sau' button", () => {
-  it("puts 'Quên bấm? Ghi sau' on the title row when given onLate", () => {
+// Spec 2026-12-24 (lần 2) R25: one text button beside the "Bấm giờ" title.
+// Its words and what it opens are the caller's.
+describe("TimerButtons 'Quên…' text button", () => {
+  const forgot = { label: "Quên dừng?", onClick: () => {} };
+
+  it("puts a 13 px accent text button with a 15 px clock on the title row", () => {
     const html = renderToStaticMarkup(
@@ -195,3 +198,3 @@ describe("TimerButtons 'Ghi sau' button", () => {
         onTimer={() => {}}
-        onLate={() => {}}
+        forgot={forgot}
       />,
@@ -199,3 +202,3 @@ describe("TimerButtons 'Ghi sau' button", () => {
     const row = html.match(
-      /<div class="flex items-center justify-between gap-3"><h2[^>]*>Bấm giờ<\/h2><button type="button" class="([^"]*)"><svg width="16" height="16"[^>]*><path d="([^"]*)"><\/path><\/svg>Quên bấm\? Ghi sau<\/button><\/div>/,
+      /<div class="flex items-center justify-between gap-3"><h2[^>]*>Bấm giờ<\/h2><button type="button" class="([^"]*)"><svg width="15" height="15"[^>]*><path d="([^"]*)"><\/path><\/svg>Quên dừng\?<\/button><\/div>/,
     );
@@ -203,26 +206,52 @@ describe("TimerButtons 'Ghi sau' button", () => {
     for (const part of [
-      "min-h-11",
-      "rounded-full",
-      "glass",
-      "px-3.5",
-      "text-sm font-semibold",
+      "text-[13px] leading-[18px] font-semibold",
+      "whitespace-nowrap",
       "text-accent-text",
+      // 18 px in the row, 44 px to press: the hit area reaches 10 px up, as
+      // far as the gap above goes, and 16 px down, where it lies over the
+      // top 8 px of two tiles and wins there (z-10).
+      "relative z-10",
+      "after:absolute after:inset-x-0 after:-top-2.5 after:-bottom-4",
     ])
       expect(row?.[1]).toContain(part);
-    // Measured 2026-12-13: accent text on the accent tint is 4.22:1 on the rose
-    // page and 4.27:1 on peach; on glass it is at least 5.5:1 in every theme.
-    expect(row?.[1]).not.toContain("bg-accent-tint");
+    // No height or margin of its own: the row stays as tall as its title.
+    for (const part of ["min-h-", "-my-", "py-"])
+      expect(row?.[1]).not.toContain(part);
+    // A text button, not the glass pill of the "+" sheet.
+    for (const part of ["glass", "rounded-full", "bg-"])
+      expect(row?.[1]).not.toContain(part);
     expect(row?.[2]).toBe(ICON_PATHS.clock);
     expect(html.match(/<button/g)).toHaveLength(6);
+    expect(html).not.toContain("Ghi sau");
+  });
+
+  it("shows the caller's words: Quên bấm? when no timer is on the card", () => {
+    const html = renderToStaticMarkup(
+      <TimerButtons
+        running={[]}
+        busy={false}
+        onTimer={() => {}}
+        forgot={{ label: "Quên bấm?", onClick: () => {} }}
+      />,
+    );
+    expect(html).toContain("</svg>Quên bấm?</button></div>");
+    expect(html).not.toContain("Quên dừng?");
   });
 
-  it("hands onLate to the button, which calls it with no argument", () => {
-    const onLate = vi.fn();
-    const [late] = findElements(
-      TimerButtons({ running: [], busy: false, onTimer: () => {}, onLate }),
-      (el) => el.type === LateButton,
+  it("hands the button its handler, which is called with no argument", () => {
+    const onClick = vi.fn();
+    const [link] = findElements(
+      TimerButtons({
+        running: [],
+        busy: false,
+        onTimer: () => {},
+        forgot: { label: "Quên dừng?", onClick, disabled: true },
+      }),
+      (el) => el.type === ForgotLink,
     );
-    expect(late.props.onClick).toBe(onLate);
+    expect(link.props.label).toBe("Quên dừng?");
+    expect(link.props.onClick).toBe(onClick);
+    expect(link.props.disabled).toBe(true);
     const [button] = findElements(
-      LateButton({ onClick: onLate }),
+      ForgotLink({ label: "Quên dừng?", onClick }),
       (el) => el.type === "button",
@@ -230,6 +259,22 @@ describe("TimerButtons 'Ghi sau' button", () => {
     (button.props.onClick as (event: unknown) => void)({ type: "click" });
-    expect(onLate).toHaveBeenCalledExactlyOnceWith();
+    expect(onClick).toHaveBeenCalledExactlyOnceWith();
   });
 
-  it("keeps the plain title without onLate", () => {
+  it("can be disabled, and is then drawn at half strength", () => {
+    const tag = (disabled: boolean) =>
+      /<button[^>]*>(?=<svg width="15")/.exec(
+        renderToStaticMarkup(
+          <ForgotLink
+            label="Quên dừng?"
+            onClick={() => {}}
+            disabled={disabled}
+          />,
+        ),
+      )?.[0] ?? "";
+    expect(tag(true)).toContain('disabled=""');
+    expect(tag(true)).toContain("disabled:opacity-50");
+    expect(tag(false)).not.toContain('disabled=""');
+  });
+
+  it("keeps the plain title without it", () => {
     const html = renderToStaticMarkup(
@@ -240,3 +285,3 @@ describe("TimerButtons 'Ghi sau' button", () => {
     );
-    expect(html).not.toContain("Ghi sau");
+    expect(html).not.toContain("Quên");
   });
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 4968e9a..f2edd5a 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -16,2 +16,4 @@ const state = vi.hoisted(() => ({
   actionError: null as Error | null,
+  // A timer call is on its way (useQuickActions().busy).
+  busy: false,
   // The handler HomeScreen gave to the "Khác" button.
@@ -29,2 +31,8 @@ const state = vi.hoisted(() => ({
   forgot: [] as [string, () => void][],
+  // The text button it put beside the "Bấm giờ" title.
+  link: null as {
+    label: string;
+    onClick: () => void;
+    disabled?: boolean;
+  } | null,
 }));
@@ -68,3 +76,3 @@ vi.mock("@/components/actions/QuickActions", () => ({
     running: [],
-    busy: false,
+    busy: state.busy,
     error: state.actionError,
@@ -108,10 +116,9 @@ vi.mock("./LongTimerBanner", async (importOriginal) => {
 });
-vi.mock("./MainActions", async (importOriginal) => {
-  const actual = await importOriginal<typeof import("./MainActions")>();
-  type Props = Parameters<typeof actual.MainActions>[0];
+vi.mock("./TimerButtons", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./TimerButtons")>();
+  type Props = Parameters<typeof actual.TimerButtons>[0];
   return {
-    MainActions: (props: Props) => {
-      const log = props.state.kind === "running" ? props.state.log : null;
-      if (log) state.forgot.push(["main", () => props.onForgot(log)]);
-      return actual.MainActions(props);
+    TimerButtons: (props: Props) => {
+      state.link = props.forgot ?? null;
+      return actual.TimerButtons(props);
     },
@@ -218,2 +225,3 @@ beforeEach(() => {
   state.actionError = null;
+  state.busy = false;
   state.onMore = null;
@@ -226,2 +234,3 @@ beforeEach(() => {
   state.forgot = [];
+  state.link = null;
   for (const mock of [
@@ -229,2 +238,3 @@ beforeEach(() => {
     openInstant,
+    openLate,
     openStopAt,
@@ -372,5 +382,6 @@ describe("HomeScreen with logs", () => {
       "Bé dậy",
-      "Quên dừng? Chọn số phút",
       "Nằm sấp · 1 giờ 00 phút · Ai đó",
       ">Bấm giờ<",
+      // Spec 2026-12-24 (lần 2) R25: the text button, with its 15 px clock.
+      '<svg width="15" height="15"',
       ">Ghi nhanh<",
@@ -385,5 +396,7 @@ describe("HomeScreen with logs", () => {
 
-  // Spec 2026-12-16 R10, R20–R22 (T10).
-  it("Quên dừng? on the banner, under the main button and on the timer row opens the sheet for that timer", () => {
-    loaded(DAY);
+  // Spec 2026-12-16 R10, R21, R22 (T10). Spec 2026-12-24 (lần 2) R25, R87:
+  // the text button beside "Bấm giờ" is about the timer on the status card;
+  // the other running timer keeps the button on its own row.
+  it("Quên dừng? on the banner, on the timer row and beside Bấm giờ opens the sheet for that timer", () => {
+    const html = loaded(DAY);
     const opened = state.forgot.map(([place, press]) => {
@@ -395,5 +408,39 @@ describe("HomeScreen with logs", () => {
       ["banner", "t1"],
-      ["main", "s1"],
       ["row", "t1"],
     ]);
+    expect(html).toMatch(
+      />Bấm giờ<\/h2><button[^>]*><svg width="15"[^>]*>.*?<\/svg>Quên dừng\?<\/button>/,
+    );
+    expect(state.link?.label).toBe("Quên dừng?");
+    expect(state.link?.disabled).toBe(false);
+    openStopAt.mockClear();
+    state.link?.onClick();
+    expect(openStopAt.mock.calls.map(([log]) => (log as LogRow).id)).toEqual([
+      "s1",
+    ]);
+    expect(openLate).not.toHaveBeenCalled();
+    // MainActions has no "Quên dừng? Chọn số phút" button any more (R24).
+    expect(html).not.toContain("Chọn số phút");
+    // Like the button it replaces, it is locked while a timer call runs.
+    state.busy = true;
+    loaded(DAY);
+    expect(state.link?.disabled).toBe(true);
+  });
+
+  // Spec 2026-12-24 (lần 2) R25: no timer on the card, so it is about a feed
+  // or a sleep that was never timed.
+  it("with no timer on the card the text button reads Quên bấm? and opens Ghi sau", () => {
+    const html = loaded([bottle("f1", "04:00")]);
+    expect(html).toMatch(
+      />Bấm giờ<\/h2><button[^>]*><svg width="15"[^>]*>.*?<\/svg>Quên bấm\?<\/button>/,
+    );
+    expect(html).not.toContain("Quên dừng?");
+    expect(state.link?.label).toBe("Quên bấm?");
+    // It only opens a sheet, so it is never locked.
+    state.busy = true;
+    loaded([bottle("f1", "04:00")]);
+    expect(state.link?.disabled).toBeFalsy();
+    state.link?.onClick();
+    expect(openLate).toHaveBeenCalledExactlyOnceWith();
+    expect(openStopAt).not.toHaveBeenCalled();
   });
@@ -650,5 +697,6 @@ describe("HomeScreen with an open illness episode", () => {
 
-// Spec 2026-12-13 R36.
+// Spec 2026-12-13 R36, as changed by spec 2026-12-24 (lần 2) R24 and R25: one
+// way to "Ghi sau" on the home page, the text button beside "Bấm giờ".
 describe("HomeScreen 'Ghi sau' entries", () => {
-  it("offers it beside Bấm giờ always, and under the feed buttons of an overdue card", () => {
+  it("offers it beside Bấm giờ only, and only while no timer is on the card", () => {
     // Fed four hours ago with a three-hour interval: the card is overdue.
@@ -656,8 +704,9 @@ describe("HomeScreen 'Ghi sau' entries", () => {
     expect(overdue).toContain(">Trễ cữ bú<");
-    expect(overdue).toContain("Quên bấm? Ghi sau</button>");
-    expect(overdue).toContain("Bé bú xong rồi, ghi sau</button>");
-    // A sleep timer is running: the card has no feed buttons.
+    expect(overdue).toContain("</svg>Quên bấm?</button>");
+    expect(overdue).not.toContain("Ghi sau");
+    expect(overdue).not.toContain("ghi sau");
+    // A sleep timer is running: the text button is about that timer.
     const running = loaded(DAY);
-    expect(running).toContain("Quên bấm? Ghi sau</button>");
-    expect(running).not.toContain("Bé bú xong rồi, ghi sau");
+    expect(running).not.toContain("Quên bấm?");
+    expect(running).not.toContain("ghi sau");
   });
diff --git a/components/home/mainactions.test.tsx b/components/home/mainactions.test.tsx
index ac70c00..6321b19 100644
--- a/components/home/mainactions.test.tsx
+++ b/components/home/mainactions.test.tsx
@@ -43,3 +43,2 @@ const props = (state: HeroState<LogRow>, over: Partial<Props> = {}): Props => ({
   onStop: () => {},
-  onForgot: () => {},
   ...over,
@@ -55,8 +54,11 @@ const labels = (out: string) =>
 
-// Spec 2026-12-24 R24.
+// Spec 2026-12-24 R24. Spec 2026-12-24 (lần 2) R24: the row is the main
+// buttons alone; "Quên dừng?" and "Quên bấm?" are one text button beside the
+// "Bấm giờ" title (TimerButtons).
 describe("MainActions", () => {
-  it("asleep: one 56 px primary Bé dậy with a sun, then Quên dừng?", () => {
+  it("asleep: one 56 px primary Bé dậy with a sun, and nothing under it", () => {
     const out = html(props(running(sleep)));
-    expect(labels(out)).toEqual(["Bé dậy", "Quên dừng? Chọn số phút"]);
-    const [wake, forgot] = out.match(/<button[^>]*>/g) ?? [];
+    expect(labels(out)).toEqual(["Bé dậy"]);
+    expect(out.startsWith("<button")).toBe(true);
+    const [wake] = out.match(/<button[^>]*>/g) ?? [];
     expect(wake).toContain("min-h-14");
@@ -65,16 +67,12 @@ describe("MainActions", () => {
     expect(wake).toContain("bg-accent text-on-accent");
-    expect(forgot).toContain("glass");
-    expect(forgot).toContain("min-h-11");
     expect(out).toContain(`d="${ICON_PATHS.sun}"`);
-    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
+    expect(out).not.toContain(`d="${ICON_PATHS.clock}"`);
+    expect(out).not.toContain("Quên dừng");
   });
 
-  it("Bé dậy stops the sleep; Quên dừng? opens the sheet for it", () => {
+  it("Bé dậy stops the sleep", () => {
     const onStop = vi.fn();
-    const onForgot = vi.fn();
-    const [wake, forgot] = buttons(props(running(sleep), { onStop, onForgot }));
+    const [wake] = buttons(props(running(sleep), { onStop }));
     (wake.props.onClick as () => void)();
-    (forgot.props.onClick as () => void)();
     expect(onStop).toHaveBeenCalledWith(sleep);
-    expect(onForgot).toHaveBeenCalledWith(sleep);
   });
@@ -83,4 +81,4 @@ describe("MainActions", () => {
     const out = html(props(running(breast)));
-    expect(labels(out)).toEqual(["Đổi bên", "Dừng", "Quên dừng? Chọn số phút"]);
-    expect(out).toContain('<div class="grid grid-cols-2 gap-2.5">');
+    expect(labels(out)).toEqual(["Đổi bên", "Dừng"]);
+    expect(out.startsWith('<div class="grid grid-cols-2 gap-2.5">')).toBe(true);
     const [swap, stop] = out.match(/<button[^>]*>/g) ?? [];
@@ -104,6 +102,6 @@ describe("MainActions", () => {
       labels(html(props(running(row({ type: "pump", details: {} }))))),
-    ).toEqual(["Dừng hút sữa", "Quên dừng? Chọn số phút"]);
+    ).toEqual(["Dừng hút sữa"]);
     expect(
       labels(html(props(running(row({ type: "tummy", details: {} }))))),
-    ).toEqual(["Dừng nằm sấp", "Quên dừng? Chọn số phút"]);
+    ).toEqual(["Dừng nằm sấp"]);
     // Spec R104: a type from a newer release of the app.
@@ -111,3 +109,3 @@ describe("MainActions", () => {
       labels(html(props(running(row({ type: "teeth", details: {} }))))),
-    ).toEqual(["Dừng bản ghi", "Quên dừng? Chọn số phút"]);
+    ).toEqual(["Dừng bản ghi"]);
   });
@@ -148,4 +146,5 @@ describe("MainActions", () => {
 
-  // Spec 2026-11-17 §5.3 and 2026-12-13 R33, as on the old hero card.
-  it("labels the suggested side, offers Ghi sau, and says which side was last", () => {
+  // Spec 2026-11-17 §5.3, as on the old hero card. Spec 2026-12-24 (lần 2)
+  // R24: the "Bé bú xong rồi, ghi sau" button is gone; the line stays.
+  it("labels the suggested side and says which side was last, with no Ghi sau button", () => {
     const nextSide: NextSide = {
@@ -155,29 +154,12 @@ describe("MainActions", () => {
     };
-    const onLate = vi.fn();
-    const out = html(props(OVERDUE, { nextSide, onLate }));
+    const out = html(props(OVERDUE, { nextSide }));
+    expect(labels(out)).toEqual(["Bú trái", "Bú phải"]);
     expect(out.match(/Nên bú/g)).toHaveLength(1);
     expect(out).toMatch(/Bú phải<span[^>]*>Nên bú<\/span>/);
-    expect(out).toContain("Bé bú xong rồi, ghi sau</button>");
-    expect(out).toContain(">Lần trước: trái lúc 09:00</span>");
-    expect(out.indexOf("Bú phải")).toBeLessThan(out.indexOf("ghi sau"));
-    expect(out.indexOf("ghi sau")).toBeLessThan(out.indexOf("Lần trước"));
-    const lateTag =
-      /<button[^>]*>(?:<svg.*?<\/svg>)?Bé bú xong rồi, ghi sau/.exec(
-        out,
-      )?.[0] ?? "";
-    expect(lateTag).toContain("glass");
-    expect(lateTag).toContain("min-h-11");
-    expect(lateTag).toContain("w-full");
-    const late = buttons(props(OVERDUE, { nextSide, onLate }))[2];
-    // The click event is not passed on.
-    (late.props.onClick as (event: unknown) => void)({ type: "click" });
-    expect(onLate).toHaveBeenCalledWith();
-    // It only opens a sheet, so it stays pressable while a timer call runs.
-    expect(html(props(OVERDUE, { nextSide, onLate, busy: true }))).toMatch(
-      /<button(?![^>]*disabled="")[^>]*>(?:<svg.*?<\/svg>)?Bé bú xong rồi/,
+    expect(out).not.toContain("ghi sau");
+    expect(out).toContain(
+      '</div><span class="text-center text-[13px] leading-[18px] text-muted tabular-nums">Lần trước: trái lúc 09:00</span></div>',
     );
-    // Not on the other rows, nor without onLate.
-    expect(html(props(OVERDUE))).not.toContain("ghi sau");
-    expect(html(props(AWAKE, { nextSide, onLate }))).not.toContain("ghi sau");
-    expect(html(props(AWAKE, { nextSide, onLate }))).not.toContain("Nên bú");
+    expect(html(props(AWAKE, { nextSide }))).not.toContain("Nên bú");
+    expect(html(props(AWAKE, { nextSide }))).not.toContain("Lần trước");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: mười một dòng × đúng mười một tên ở dưới, Test Files 3 failed (3), Tests 11 failed | 37 passed (48); hai test canh: Test Files 1 passed (1), Tests 2 passed | 7 skipped (9). Commit 004662f.

Run: `bunx vitest run components/home/mainactions.test.tsx components/home/buttons.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: mười một dòng `×` (ba của `mainactions.test.tsx`: "asleep: one 56 px primary Bé dậy with a sun, and nothing under it", "breast: Đổi bên secondary and Dừng primary, …", "another timer: one primary button that names it"; bốn của `buttons.test.tsx`: "puts a 13 px accent text button with a 15 px clock on the title row", "shows the caller's words: …", "hands the button its handler, …", "can be disabled, and is then drawn at half strength"; bốn của `homescreen.test.tsx`: "stacks the blocks 10 px apart, …", "Quên dừng? on the banner, on the timer row and beside Bấm giờ …", "with no timer on the card the text button reads Quên bấm? …", "offers it beside Bấm giờ only, …"), `Test Files  3 failed (3)`, `Tests  11 failed | 37 passed (48)`.

Run: `bunx vitest run components/home/mainactions.test.tsx -t "Bé dậy stops the sleep|labels the suggested side" 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  2 passed | 7 skipped (9)`: hai test canh xanh trên mã chưa sửa.

```bash
git add components/home/buttons.test.tsx components/home/homescreen.test.tsx components/home/mainactions.test.tsx
git commit -m "test(home): one text button beside Bấm giờ replaces the two Quên… buttons" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Bỏ hai nút phụ, thêm nút chữ (patch 4)**

Kết quả khi thực thi: patch 4 áp sạch (4 tệp).

`MainActions`: mỗi trạng thái trả về đúng hàng nút chính của nó (không còn khung bọc và nút "Quên dừng? Chọn số phút"; ở trạng thái trễ cữ bú không còn nút "Bé bú xong rồi, ghi sau", dòng "Lần trước" giữ); prop `onForgot`, `onLate` bị bỏ. `LateButton.tsx` có thêm `ForgotLink`: `<button>` chữ 13 px / 18 px đậm 600 màu `accent-text`, icon `clock` 15 px, `disabled:opacity-50`; nó cao 18 px, còn vùng bấm là `::after` (`after:-top-2.5 after:-bottom-4`): 10 + 18 + 16 = 44 px, và `relative z-10` để vùng đó thắng 8 px nó chồng lên các ô. `TimerButtons`: prop `forgot` thay `onLate`; có `forgot` thì hàng tiêu đề là tiêu đề bên trái, nút chữ bên phải. `HomeScreen`: khi thẻ trạng thái đang hiện một đồng hồ chạy (`heroLog`), `forgot` là "Quên dừng?" gọi `openStopAt(heroLog)`, khóa khi `actions.busy`; ngược lại là "Quên bấm?" gọi `openLate`. Viên `LateButton` còn nguyên cho bảng nút cộng.

```diff
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index e084d6f..2cf0c62 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -168,5 +168,3 @@ export function HomeScreen({
                 onStop={actions.stopTimer}
-                onForgot={actions.openStopAt}
                 nextSide={nextSide}
-                onLate={actions.openLate}
               />
@@ -193,3 +191,13 @@ export function HomeScreen({
             suggestSide={nextSide?.suggest ?? null}
-            onLate={actions.openLate}
+            // Spec 2026-12-24 (lần 2) R25: about the timer on the status
+            // card while one runs there, else about one never started.
+            forgot={
+              heroLog
+                ? {
+                    label: "Quên dừng?",
+                    onClick: () => actions.openStopAt(heroLog),
+                    disabled: actions.busy,
+                  }
+                : { label: "Quên bấm?", onClick: actions.openLate }
+            }
           />
diff --git a/components/home/LateButton.tsx b/components/home/LateButton.tsx
index 92689a5..da05116 100644
--- a/components/home/LateButton.tsx
+++ b/components/home/LateButton.tsx
@@ -5,4 +5,5 @@ export const LATE_BUTTON_LABEL = "Quên bấm? Ghi sau";
 // Spec 2026-12-13 R31: opens the "Ghi sau" sheet. Sits beside the "Bấm giờ"
-// title on the home page and in the "+" sheet. On glass, not on the accent
-// tint: accent text on the tint measured 4.22:1 on the rose page (2026-12-13).
+// title in the "+" sheet (spec 2026-12-24 lần 2, R26); the home page has the
+// text button below instead. On glass, not on the accent tint: accent text on
+// the tint measured 4.22:1 on the rose page (2026-12-13).
 export function LateButton({ onClick }: { onClick: () => void }) {
@@ -19 +20,30 @@ export function LateButton({ onClick }: { onClick: () => void }) {
 }
+
+// Spec 2026-12-24 (lần 2) R25: the one "Quên…" button of the home page, a text
+// button beside the "Bấm giờ" title. The caller picks its words and what it
+// opens: "Quên dừng?" for the timer on the status card, else "Quên bấm?".
+// It is as tall as the title beside it (18 px); its hit area is 44 px tall,
+// reaching 10 px up (the gap under the main button) and 16 px down. The last
+// 8 px lie over the top of two timer tiles; there the text button wins
+// (z-10), so a slip opens a sheet and never starts a timer.
+export function ForgotLink({
+  label,
+  onClick,
+  disabled = false,
+}: {
+  label: string;
+  onClick: () => void;
+  disabled?: boolean;
+}) {
+  return (
+    <button
+      type="button"
+      disabled={disabled}
+      onClick={() => onClick()}
+      className="relative z-10 inline-flex shrink-0 items-center gap-1 px-1 text-[13px] leading-[18px] font-semibold whitespace-nowrap text-accent-text after:absolute after:inset-x-0 after:-top-2.5 after:-bottom-4 after:content-[''] disabled:opacity-50"
+    >
+      <Icon name="clock" size={15} strokeWidth={2.2} />
+      {label}
+    </button>
+  );
+}
diff --git a/components/home/MainActions.tsx b/components/home/MainActions.tsx
index b3f086a..73c9fe7 100644
--- a/components/home/MainActions.tsx
+++ b/components/home/MainActions.tsx
@@ -15,3 +15,5 @@ const SLEEP: TimerButton = { type: "sleep" };
 // Spec 2026-12-24 R24: the main buttons, right under the status card. One
-// row of 56 px buttons that fits what the baby is doing now.
+// row of 56 px buttons that fits what the baby is doing now. Spec 2026-12-24
+// (lần 2) R24: nothing under that row but the "Lần trước" line; "Quên dừng?"
+// and "Quên bấm?" are the text button beside the "Bấm giờ" title.
 export function MainActions({
@@ -21,5 +23,3 @@ export function MainActions({
   onStop,
-  onForgot,
   nextSide = null,
-  onLate,
 }: {
@@ -29,8 +29,4 @@ export function MainActions({
   onStop: (log: LogRow) => void;
-  // Spec 2026-12-16 R20: opens "Quên dừng?" for the running timer.
-  onForgot: (log: LogRow) => void;
   // Spec 2026-11-17 §5.3: which side to offer first; null shows no hint.
   nextSide?: NextSide | null;
-  // Spec 2026-12-13 R33: opens "Ghi sau"; shown under the two feed buttons.
-  onLate?: () => void;
 }) {
@@ -39,39 +35,29 @@ export function MainActions({
     const side = (log.details as { side?: unknown } | null)?.side;
-    return (
-      <div className="flex flex-col gap-2.5">
-        {log.type === "sleep" ? (
-          <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
-            <Icon name="sun" size={22} strokeWidth={2.2} />
-            Bé dậy
+    if (log.type === "sleep")
+      return (
+        <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
+          <Icon name="sun" size={22} strokeWidth={2.2} />
+          Bé dậy
+        </Button>
+      );
+    if (log.type === "breast")
+      return (
+        <div className="grid grid-cols-2 gap-2.5">
+          <Button
+            variant="secondary"
+            size="xl"
+            disabled={busy}
+            onClick={() => onTimer(side === "left" ? RIGHT : LEFT)}
+          >
+            Đổi bên
           </Button>
-        ) : log.type === "breast" ? (
-          <div className="grid grid-cols-2 gap-2.5">
-            <Button
-              variant="secondary"
-              size="xl"
-              disabled={busy}
-              onClick={() => onTimer(side === "left" ? RIGHT : LEFT)}
-            >
-              Đổi bên
-            </Button>
-            <Button size="xl" disabled={busy} onClick={() => onStop(log)}>
-              Dừng
-            </Button>
-          </div>
-        ) : (
-          <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
-            Dừng {categoryOf(log.type).label.toLowerCase()}
+          <Button size="xl" disabled={busy} onClick={() => onStop(log)}>
+            Dừng
           </Button>
-        )}
-        <Button
-          variant="secondary"
-          size="md"
-          block
-          disabled={busy}
-          onClick={() => onForgot(log)}
-        >
-          <Icon name="clock" size={18} strokeWidth={2.2} />
-          Quên dừng? Chọn số phút
-        </Button>
-      </div>
+        </div>
+      );
+    return (
+      <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
+        Dừng {categoryOf(log.type).label.toLowerCase()}
+      </Button>
     );
@@ -111,8 +97,2 @@ export function MainActions({
       </div>
-      {onLate && (
-        <Button variant="secondary" size="md" block onClick={() => onLate()}>
-          <Icon name="clock" size={18} strokeWidth={2.2} />
-          Bé bú xong rồi, ghi sau
-        </Button>
-      )}
       {nextSide && (
diff --git a/components/home/TimerButtons.tsx b/components/home/TimerButtons.tsx
index d9e684c..7290431 100644
--- a/components/home/TimerButtons.tsx
+++ b/components/home/TimerButtons.tsx
@@ -13,3 +13,3 @@ import { CATEGORIES, CATEGORY_CHIP, CATEGORY_RING } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
-import { LateButton } from "./LateButton";
+import { ForgotLink } from "./LateButton";
 import { GROUP_LABEL } from "./sectionTitle";
@@ -28,3 +28,3 @@ export function TimerButtons({
   suggestSide = null,
-  onLate,
+  forgot,
 }: {
@@ -35,4 +35,5 @@ export function TimerButtons({
   suggestSide?: BreastSide | null;
-  // Spec 2026-12-13 R32: opens "Ghi sau"; the button sits beside the title.
-  onLate?: () => void;
+  // Spec 2026-12-24 (lần 2) R25: the text button beside the title, "Quên
+  // dừng?" or "Quên bấm?"; without it the title stands alone.
+  forgot?: { label: string; onClick: () => void; disabled?: boolean };
 }) {
@@ -40,6 +41,10 @@ export function TimerButtons({
     <section className="flex flex-col gap-2">
-      {onLate ? (
+      {forgot ? (
         <div className="flex items-center justify-between gap-3">
           <h2 className={GROUP_LABEL}>Bấm giờ</h2>
-          <LateButton onClick={onLate} />
+          <ForgotLink
+            label={forgot.label}
+            onClick={forgot.onClick}
+            disabled={forgot.disabled}
+          />
         </div>
```

- [x] **Step 4: Chạy để thấy test xanh, chạy lại test canh**

Kết quả khi thực thi: Test Files 3 passed (3), Tests 48 passed (48), tsc sạch; test canh: Test Files 3 passed (3), Tests 23 passed (23); `git diff --stat` không in gì. Commit 8d00056.

Run: `bunx vitest run components/home/mainactions.test.tsx components/home/buttons.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  3 passed (3)`, `Tests  48 passed (48)`, `tsc --noEmit` không in lỗi.

Run: `bunx vitest run components/actions/actionsheet.test.tsx components/home/timerrow.test.tsx components/home/longtimer.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "; git diff --stat 549e215 HEAD -- components/actions components/home/TimerRow.tsx components/home/LongTimerBanner.tsx | tail -1`
Expected: `Test Files  3 passed (3)`, `Tests  23 passed (23)`; lệnh `git diff --stat` không in gì (bảng nút cộng, `TimerRow`, `LongTimerBanner` không bị đụng tới: R26).

```bash
git add components/home/HomeScreen.tsx components/home/LateButton.tsx components/home/MainActions.tsx components/home/TimerButtons.tsx
git commit -m "feat(home): Quên dừng? and Quên bấm? are one text button beside Bấm giờ" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan C2**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2604 passed (2604); `10`. Thêm ngoài plan: cả 68 tệp đã đổi so với `549e215` giống từng tệp với bản dựng thử của plan ở cùng chỗ (sau commit thứ mười). Thực thi ngày 2026-12-25, người dùng bảo "Chạy plan C2"; chưa push, chưa đụng `main`, chưa nhìn trên trình duyệt.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "; git log --oneline 549e215..HEAD | wc -l`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2604 passed (2604)`; `10` (mười commit trên `549e215`).

Sau plan này app dùng được: màn đầu của Hôm nay chỉ còn thẻ, hàng nút chính, hàng "Bấm giờ" với nút chữ, và hàng "Ghi nhanh". Viên chờ đồng bộ vẫn nằm đầu cột như cũ cho tới plan C3. Chưa nhìn trên trình duyệt ở plan này: việc đo và nhìn nằm ở plan C4. Không push (xem Ghi chú khi thực thi).
