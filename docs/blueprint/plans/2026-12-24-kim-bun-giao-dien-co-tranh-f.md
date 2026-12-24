# Kim Bun — Giao diện có tranh, plan F: Tăng trưởng, Tiêm chủng và kiểm cuối Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Màn Tăng trưởng có nút "Thêm" dạng viên thuốc, và thẻ biểu đồ mở đầu bằng icon màu cùng số đo mới nhất cỡ to. Màn Tiêm chủng có thẻ tóm tắt: mũi cần làm trước, số mũi đã tiêm trên tổng số, và một thanh tiến độ. Rồi cả spec được kiểm một lượt cuối, bảng kiểm trên điện thoại có Bước 44, và người dùng được hỏi trước khi nhánh lên `main`.

**Architecture:** Hai thay đổi giao diện nhỏ dùng lại những thứ đã có: `AddPill` (plan E2), `doseProgress` và `CATEGORY_TINT` (plan D1), `ArtIcon` (plan A). `VaccineSummaryCard` thay `NextDoseCard` ở đúng chỗ cũ. Không đổi luật, dữ liệu hay đường ghi nào. Bước kiểm cuối dựng lại ba trang fixture của các plan trước cùng một trang mới, và đo cả bốn ở bề rộng 375 px và 390 px, 7 theme.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh` @ `0600ce3` (đầu nhánh sau plan E3; hơn `main` 69 commit). Baseline: `Test Files  244 passed (244)`, `Tests  2532 passed (2532)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A–E3 | A, B, C, D, E | Bộ tranh; icon màu; trang Hôm nay; tab và trang Lớn lên; Sổ kỷ niệm. Đã xong (đầu nhánh `0600ce3`). | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md` … `-e3.md` (9 tệp) |
| F | F | Tăng trưởng, Tiêm chủng; kiểm cuối; Bước 44; hỏi trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-f.md` |

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Đúng một migration: `supabase/migrations/20261224000100_photo_title.sql`, chỉ thêm cột `title` (R60). Không đổi RLS, trigger, RPC, bucket.
- `lib/supabase/types.ts` có thêm `title: string | null` cho bảng `photos`.
- Mọi lần ghi `logs` vẫn đi qua outbox như hiện tại; spec này không thêm đường ghi nào cho `logs`. "Bé ngủ" gọi đúng hàm mà nút "Ngủ" của hàng Bấm giờ đang gọi; "Bé dậy" gọi đúng hàm mà nút "Dừng" đang gọi.
- Ảnh vẫn chỉ ghi khi có mạng (`OnlineOnly`), như hiện tại.
- Lệnh `supabase db push` lên cơ sở dữ liệu thật do người dùng tự chạy (M1). Code của mốc E chỉ được triển khai sau khi bước thủ công M1 xong.

### 3.2 Giờ

- Múi giờ `Asia/Ho_Chi_Minh` (`VN_TZ`, `lib/rules/time.ts`).
- Buổi tính theo giờ Việt Nam của `now`: sáng 05:00–10:59, trưa 11:00–13:59, chiều 14:00–17:59, tối 18:00–04:59.
- Tuổi in bằng `formatAgeVi`; ngày in bằng `formatDayShort`, `formatDayFull`, `formatDueDate` có sẵn.

### 3.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px.
- Ở bề rộng 375 px và 390 px: không chữ nào trong nút, nhãn hoặc ô bị cắt hay đè lên nhau, không có thanh cuộn ngang.
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét chỉ lấy từ `lib/ui/icons.ts`; icon màu chỉ lấy qua `ArtIcon` (R5). Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh.
- Ba họ tranh: `light` cho các theme `light`, `rose`, `peach`, `lavender`, `sea`; `dark` cho theme `dark`; `night` cho theme `night`.
- Chạy được trên iOS 16.3 (browserslist `safari 16` trong `package.json`). Thuộc tính mask viết cả `-webkit-mask-image` và `mask-image`.
- Không thêm chuyển động nào ngoài một lần hiện dần 200 ms của tranh (R18); lần hiện dần đó tắt khi `prefers-reduced-motion: reduce`.
- Tranh và icon màu là trang trí: `alt=""` hoặc `aria-hidden="true"`. Tên cho trình đọc màn hình luôn đến từ chữ của nút hoặc `aria-label`.
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.4 Tranh nguồn

- `docs/blueprint/art-src/app/scenes/`: 24 tệp `{pose}-{period}-{family}.svg`, `pose` ∈ `awake`, `sleep`; `period` ∈ `sang`, `trua`, `chieu`, `toi`; `family` ∈ `light`, `dark`, `night`. Khung nhìn `0 0 390 340`. Không có dải mờ ở đáy.
- `docs/blueprint/art-src/app/icons/`: 42 tệp, mỗi icon hai tệp `{name}.svg` và `{name}.night.svg`, khung nhìn `0 0 64 64`. 21 tên: `feed`, `bottle`, `sleep`, `diaper`, `pump`, `tummy`, `med`, `temp`, `solids`, `water`, `bath`, `note`, `symptom`, `growth`, `vaccine`, `milestone`, `memory`, `stats`, `noise`, `music`, `holding`.
- `docs/blueprint/art-src/build2.py` và `art_base.py` là mã đã sinh ra các tệp trên (chạy `python3 build2.py <thư mục ra>`). Chúng là tài liệu tham khảo, không phải một bước build của app. Từ khi các tệp SVG được chép vào chỗ của app (R1, R2), bản trong app là bản gốc; sửa tranh là sửa thẳng tệp SVG đó.
- Không sửa nét vẽ, màu hay bố cục của tranh trong spec này.

### 3.5 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không jsdom). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Migration có test pgTAP trong `supabase/tests/` (`bun run db:test`, cần Docker đang chạy).
- Mốc làm việc gọi bằng chữ A–F (§5.9); M1–M11 là các bước kiểm thủ công (§7.2). Hết mỗi mốc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0. Mỗi mốc để app ở trạng thái dùng được.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

### 3.6 Chỗ bản vẽ khác spec

- Khung 1A vẽ vòng tròn trạng thái trong thẻ là vòng đậm với icon nét; spec dùng icon màu trên nền nhạt (R9, R21), theo quyết định D8.
- Khung 1A không vẽ băng cảnh báo; spec đặt chúng giữa tranh và thẻ (R19).
- Khung 1A vẽ nền ô icon ở 13%; spec dùng lớp `CATEGORY_CHIP` có sẵn (15%).
- Khung 3B bản đã sửa không vẽ mục "Cần chú ý"; spec giữ mục đó ở trên cùng (R41).
- Khung 3B ghi "Tiếp: 16/02" dưới ô Tiêm chủng; spec dùng dòng `vaccineCardText` có sẵn (R44).
- Khung 4A vẽ ô ảnh là khối màu; app hiện ảnh thật.
- Khung 5B và 6B vẽ biểu đồ và bảng bằng hình mẫu; app giữ `GrowthChart` và `DoseGrid` hiện có.
- Các khung 1B, 2B, 3A, 4B, 5A, 6A không được chọn.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (5 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-f.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, mười file plan và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Task 4 commit chúng, chỉ khi người dùng đồng ý.
- **Không push, không đụng `main`, không chạy `supabase db push`** trước khi người dùng trả lời ở Task 4. `main` được triển khai tự động khi có push; cơ sở dữ liệu thật chưa có cột `photos.title` cho tới khi người dùng tự chạy bước M1.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R80, R81, R82; test T24 |
| Task 2 | R90, R91, R92, phần thẻ tóm tắt của R109; test T25 |
| Task 3 | T26 lần cuối; đo 375 px và 390 px cho mọi màn mới của spec (hỗ trợ M6) |
| Task 4 | §7.2: "Bước 44" trong `docs/device-checklist.md`, ghi đủ M1–M11; hỏi người dùng về M1, commit tài liệu và `main` |
| Đã xong ở plan A–E3 | R1–R48, R60–R70, R100–R113; T1–T23, T27, T28 |
| Người dùng làm, sau plan này | M1 (đẩy migration), M2–M11 (Bước 44 trên iPhone) |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R90: nhãn của mũi tiếp theo màu `text-cat-temp` khi không quá hạn | Nhãn màu `ink`; quá hạn thì `text-warn` như spec | Chữ màu loại trên nền nhạt cùng màu không đạt 4,5:1 ở vài theme | user, 2026-12-24 (hỏi khi viết plan C: "Nhãn ô dùng màu mực") |
| R90: nền `bg-cat-temp/10` | Màu loại ở 10% phủ lên nền đặc màu trang (`CATEGORY_TINT`), như các ô của Lớn lên | Không có nền đặc thì đốm màu của nền trang hiện qua thẻ và chữ phụ không đủ rõ; test tương phản của plan D1 đã đo `ink`, `muted` và `warn` trên đúng nền này | gap filled — assistant (đã duyệt cùng plan D1, D2) |
| R91: không có mũi cần làm trước mà `total > 0` và `done === total` thì thẻ ghi "Đã tiêm đủ các mũi trong lịch" | Câu đó chỉ hiện khi có thêm hai điều kiện: bước thiết lập lịch tiêm không đang hiện, và không còn nhóm nào chưa chọn loại vắc xin. Thiếu một trong hai thì thẻ chỉ có phần tiến độ | `doseProgress` không đếm mũi của nhóm chưa chọn loại (R70, R109), nên thanh có thể đầy trong lúc gia đình còn phải chọn loại; nói "đã tiêm đủ" lúc đó là sai. R91 cũng nói lúc thiết lập thẻ chỉ có phần tiến độ | gap filled — assistant (người soát plan phát hiện) |
| R81, R90 không nói khoảng cách trong đầu thẻ biểu đồ và trong thẻ tóm tắt | Icon cách cột chữ 12 px; đơn vị cách số 4 px; trong thẻ tóm tắt, dòng số cách thanh tiến độ 8 px | Theo cách các ô của Lớn lên đã làm | gap filled — assistant |
| §7.2: ghi các bước M1–M11 thành "Bước 44" | Ngoài Bước 44, sửa tám chỗ trong các bước cũ (12, 17, 18, 29, 38) còn chỉ đường "Tiện ích → Ảnh", còn chờ câu "Đã tải ảnh lên." hay nút "+ Thêm lần đo"; Bước 44 có thêm mục 12, liệt kê những chỗ các phiên thực thi thấy lạ mắt để người dùng xem và quyết. Mục 6 (M6) không ghi bề rộng 375 px và 390 px như bảng của spec: ba máy trong bảng rộng hơn, nên hai bề rộng đó chỉ được đo bằng script ở Task 3 | Các bước cũ đó không còn làm theo được sau mốc D, E và F; mục 12 để không điều nào đã thấy bị quên | gap filled — assistant |
| §3.5: kiểm trình duyệt trên dữ liệu thật là chỉ xem | Không xem trang thật ở plan này; lần xem trang thật đầu tiên là Bước 44 trên iPhone | Trình duyệt của phiên thực thi không đăng nhập vào app, và cơ sở dữ liệu thật chưa có cột `title` | gap filled — assistant |

## Contracts with Other Plans

**Consumes** (đã có trên nhánh): `AddPill({ label, "aria-label", onClick })` (plan E2); `doseProgress(items)`, `CATEGORY_TINT` (plan D1); `ArtIcon`, `artMark` (plan A, B); `nextDoseLabel`, `nextDose`, `formatDueDate`, `IndicatorSummary`; ba trang fixture nằm trong các file plan `…-c2.md`, `…-d2.md`, `…-e3.md` (khối `tsx` duy nhất của mỗi file).

**Produces:** trạng thái cuối của spec. `components/vaccines/NextDoseCard.tsx` không còn; `VaccineSummaryCard({ next, today, progress, complete, onOpen })` thay nó. `GrowthChartCard` nhận thêm prop tùy chọn `value?: string | null`. `lib/rules/growthView.ts` có `valueParts(value: string): { number: string; unit: string }`.

---

### Task 1: Màn Tăng trưởng (spec R80, R81)

**Files:**

- Modify: `lib/rules/growthView.ts`, `components/growth/GrowthChartCard.tsx`, `components/growth/GrowthScreen.tsx`
- Test: `lib/rules/growthView.test.ts`, `components/growth/growthparts.test.tsx`, `components/growth/growthscreen.test.tsx`

**Interfaces:**

- Consumes: `AddPill`; `ArtIcon`; `summaries` (đã có trong `GrowthScreen`).
- Produces: `valueParts(value)`; `GrowthChartCard({ title, value?, babyName, alertTone, shifted, children })`.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `0600ce3`, `tsc --noEmit` không in lỗi, `Test Files  244 passed (244)`, `Tests  2532 passed (2532)`. Nếu nhánh đã đi quá `0600ce3`: ghi lại số baseline thật và cộng phần chênh vào con số toàn bộ ở Task 3 Step 1 (plan này thêm 12 test; số file test không đổi).

- [x] **Step 1: Sửa test (patch 1)**

```diff
diff --git a/components/growth/growthparts.test.tsx b/components/growth/growthparts.test.tsx
index fa3ae72..ef27a69 100644
--- a/components/growth/growthparts.test.tsx
+++ b/components/growth/growthparts.test.tsx
@@ -6,2 +6,3 @@ import type { IndicatorSummary, VerdictHead } from "@/lib/rules/growthView";
 import { ICON_PATHS } from "@/lib/ui/icons";
+import { artMark } from "@/components/ui/testTree";
 import { GrowthAlertCard } from "./GrowthAlertCard";
@@ -396,3 +397,7 @@ describe("GrowthAlertCard", () => {
 describe("GrowthChartCard", () => {
-  const render = (alertTone: "warn" | "danger" | null, shifted = false) =>
+  const render = (
+    alertTone: "warn" | "danger" | null,
+    shifted = false,
+    value: string | null = "6,1 kg",
+  ) =>
     renderToStaticMarkup(
@@ -400,2 +405,3 @@ describe("GrowthChartCard", () => {
         title="Cân nặng theo tháng tuổi"
+        value={value}
         babyName="Bun"
@@ -425,2 +431,28 @@ describe("GrowthChartCard", () => {
 
+  // Spec 2026-12-24 R81.
+  it("the head: the growth art icon, the title in the muted colour, the newest value in large digits", () => {
+    const html = render(null);
+    expect(html).toContain(
+      '<div class="flex items-center gap-3 px-1"><svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" class="shrink-0">',
+    );
+    expect(html).toContain(artMark("growth"));
+    expect(html).toContain(
+      '<h2 class="text-[15px] font-semibold text-muted">Cân nặng theo tháng tuổi</h2>' +
+        '<p class="text-[28px] leading-8 font-bold text-ink tabular-nums">6,1<span class="ml-1 text-[15px] font-semibold text-muted">kg</span></p>',
+    );
+    expect(html.indexOf("</h2>")).toBeLessThan(html.indexOf("data-chart"));
+  });
+
+  it("an indicator with no summary has no value line", () => {
+    const html = render(null, false, null);
+    expect(html).toContain(">Cân nặng theo tháng tuổi</h2></div></div>");
+    expect(html).not.toContain("text-[28px]");
+  });
+
+  it("a value with no unit draws no unit", () => {
+    expect(render(null, false, "—")).toContain(
+      '<p class="text-[28px] leading-8 font-bold text-ink tabular-nums">—</p>',
+    );
+  });
+
   it("with an alert the legend names the coloured dot", () => {
diff --git a/components/growth/growthscreen.test.tsx b/components/growth/growthscreen.test.tsx
index f410600..9d19581 100644
--- a/components/growth/growthscreen.test.tsx
+++ b/components/growth/growthscreen.test.tsx
@@ -114,6 +114,10 @@ beforeEach(() => {
 describe("GrowthScreen", () => {
-  it("goes back to Sức khỏe and keeps the add button", () => {
+  // Spec 2026-12-24 R32, R80.
+  it("goes back to Lớn lên, and adds a measurement with the Thêm pill", () => {
     const html = render([measure("2026-11-15", 5500)]);
-    expect(html).toContain('href="/suc-khoe"');
-    expect(html).toContain('aria-label="Thêm lần đo"');
+    expect(html).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
+    expect(html).toMatch(
+      /<h1[^>]*>Tăng trưởng<\/h1><button type="button" aria-label="Thêm lần đo" class="[^"]*bg-accent[^"]*">.*?Thêm<\/button><\/div>/,
+    );
+    expect(html.match(/aria-label="Thêm lần đo"/g)).toHaveLength(1);
   });
@@ -213,2 +217,7 @@ describe("GrowthScreen", () => {
     expect(html).toContain('data-chart="cm:1"');
+    // Spec 2026-12-24 R81: the large value follows the indicator shown.
+    expect(html).toContain(
+      'tabular-nums">43<span class="ml-1 text-[15px] font-semibold text-muted">cm</span></p>',
+    );
+    expect(html).not.toContain('tabular-nums">5,5<span');
   });
@@ -238,2 +247,4 @@ describe("GrowthScreen", () => {
     expect(html).not.toContain(ICON_PATHS.alert);
+    // No summary yet, so the chart card has no value line (R81).
+    expect(html).not.toContain("text-[28px]");
   });
@@ -262,2 +273,6 @@ describe("GrowthScreen", () => {
     expect(html).toContain(">Cân nặng theo tháng tuổi</h2>");
+    // Spec 2026-12-24 R81: the newest value of the indicator shown.
+    expect(html).toContain(
+      '<p class="text-[28px] leading-8 font-bold text-ink tabular-nums">5,5<span class="ml-1 text-[15px] font-semibold text-muted">kg</span></p>',
+    );
     expect(html).toContain('data-band="day,low,mid,high"');
diff --git a/lib/rules/growthView.test.ts b/lib/rules/growthView.test.ts
index ce8cacb..3ac3235 100644
--- a/lib/rules/growthView.test.ts
+++ b/lib/rules/growthView.test.ts
@@ -19,2 +19,3 @@ import {
   verdictHead,
+  valueParts,
 } from "./growthView";
@@ -859 +860,14 @@ describe("listRows", () => {
 });
+
+// Spec 2026-12-24 R81.
+describe("valueParts", () => {
+  it("parts the number from the unit at the last space", () => {
+    expect(valueParts("6,1 kg")).toEqual({ number: "6,1", unit: "kg" });
+    expect(valueParts("58,5 cm")).toEqual({ number: "58,5", unit: "cm" });
+    expect(valueParts("1 234 g")).toEqual({ number: "1 234", unit: "g" });
+  });
+
+  it("a text with no space is all number", () => {
+    expect(valueParts("—")).toEqual({ number: "—", unit: "" });
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/rules/growthView.test.ts components/growth/growthparts.test.tsx components/growth/growthscreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: tám dòng `×`, `Test Files  3 failed (3)`, `Tests  8 failed | 116 passed (124)`.

```bash
git add lib/rules/growthView.test.ts components/growth/growthparts.test.tsx components/growth/growthscreen.test.tsx
git commit -m "test(growth): the Thêm pill, and the newest value on the chart card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa code (patch 2)**

Số to là `value` của mục trong `summaries` ứng với chỉ số đang chọn, nên nó đổi theo nút chọn chỉ số; chỉ số chưa có lần đo nào thì không có dòng số. Test "opens on the first indicator that has an alert" canh việc số đi theo chỉ số đang chọn: ở đó màn mở trên Chiều dài và số to phải là 43 cm, không phải cân nặng. Số và đơn vị tách ở khoảng trắng cuối cùng (`valueParts`). Mọi phần khác của màn giữ nguyên (R82): thẻ cảnh báo, thẻ nhận định, liên kết mục tiêu chiều cao, nút chọn chỉ số, danh sách lần đo, các sheet.

```diff
diff --git a/components/growth/GrowthChartCard.tsx b/components/growth/GrowthChartCard.tsx
index 876bec5..692c4ad 100644
--- a/components/growth/GrowthChartCard.tsx
+++ b/components/growth/GrowthChartCard.tsx
@@ -1,3 +1,5 @@
 import type { ReactNode } from "react";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Glass } from "@/components/ui/Glass";
+import { valueParts } from "@/lib/rules/growthView";
 import { cx } from "@/lib/ui/cx";
@@ -5,5 +7,8 @@ import { cx } from "@/lib/ui/cx";
 // Spec 2026-11-25 §5.4: the title, legend and source line around the chart.
-// The chart itself is loaded lazily and passed in as children.
+// The chart itself is loaded lazily and passed in as children. Spec
+// 2026-12-24 R81: the head is the growth art icon, the title, and under it
+// the newest value of the indicator in large digits.
 export function GrowthChartCard({
   title,
+  value = null,
   babyName,
@@ -14,2 +19,5 @@ export function GrowthChartCard({
   title: string;
+  // The newest measurement of the indicator shown, e.g. "6,1 kg"; null when
+  // the indicator has no summary, and then there is no line for it.
+  value?: string | null;
   babyName: string;
@@ -21,5 +29,21 @@ export function GrowthChartCard({
 }) {
+  const parts = value === null ? null : valueParts(value);
   return (
     <Glass className="flex flex-col gap-2.5 p-3">
-      <h2 className="px-1 text-[15px] font-semibold text-ink">{title}</h2>
+      <div className="flex items-center gap-3 px-1">
+        <ArtIcon name="growth" size={44} className="shrink-0" />
+        <div className="flex min-w-0 flex-col">
+          <h2 className="text-[15px] font-semibold text-muted">{title}</h2>
+          {parts && (
+            <p className="text-[28px] leading-8 font-bold text-ink tabular-nums">
+              {parts.number}
+              {parts.unit && (
+                <span className="ml-1 text-[15px] font-semibold text-muted">
+                  {parts.unit}
+                </span>
+              )}
+            </p>
+          )}
+        </div>
+      </div>
       {children}
diff --git a/components/growth/GrowthScreen.tsx b/components/growth/GrowthScreen.tsx
index d5a1794..65df4fb 100644
--- a/components/growth/GrowthScreen.tsx
+++ b/components/growth/GrowthScreen.tsx
@@ -6,3 +6,3 @@ import { EmptyState } from "@/components/ui/EmptyState";
 import { ErrorCard } from "@/components/ui/ErrorCard";
-import { IconButton } from "@/components/ui/IconButton";
+import { AddPill } from "@/components/ui/AddPill";
 import { PageHeader } from "@/components/ui/PageHeader";
@@ -112,5 +112,5 @@ export function GrowthScreen({
         action={
-          <IconButton
-            label="Thêm lần đo"
-            icon="plus"
+          <AddPill
+            label="Thêm"
+            aria-label="Thêm lần đo"
             onClick={() => setSheet({ row: null })}
@@ -162,2 +162,6 @@ export function GrowthScreen({
             title={chart.title}
+            value={
+              summaries.find((item) => item.indicator === indicator)?.value ??
+              null
+            }
             babyName={baby.name}
diff --git a/lib/rules/growthView.ts b/lib/rules/growthView.ts
index 63699a3..91f93b3 100644
--- a/lib/rules/growthView.ts
+++ b/lib/rules/growthView.ts
@@ -27,2 +27,11 @@ import { formatAgeVi } from "./time";
 
+// Spec 2026-12-24 R81: "6,1 kg" drawn as a large number and a small unit.
+// The two part at the last space of the text.
+export function valueParts(value: string): { number: string; unit: string } {
+  const at = value.lastIndexOf(" ");
+  return at < 0
+    ? { number: value, unit: "" }
+    : { number: value.slice(0, at), unit: value.slice(at + 1) };
+}
+
 // Spec 2026-11-25 §5.3: one block of the verdict card.
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/rules/growthView.test.ts components/growth/growthparts.test.tsx components/growth/growthscreen.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  3 passed (3)`, `Tests  124 passed (124)`.

```bash
git add lib/rules/growthView.ts components/growth/GrowthChartCard.tsx components/growth/GrowthScreen.tsx
git commit -m "feat(growth): the Thêm pill, and the newest value on the chart card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Thẻ tóm tắt của màn Tiêm chủng (spec R90, R91)

**Files:**

- Create: `components/vaccines/VaccineSummaryCard.tsx`
- Modify: `components/vaccines/VaccineScreen.tsx`
- Delete: `components/vaccines/NextDoseCard.tsx`, `components/vaccines/nextdose.test.tsx`
- Test: `components/vaccines/vaccinesummary.test.tsx` (mới), `components/vaccines/vaccinescreen.test.tsx`

**Interfaces:**

- Consumes: `doseProgress` (plan D1); `CATEGORY_TINT`; `nextDoseLabel`, `formatDueDate`; `ArtIcon`.
- Produces: `VaccineSummaryCard({ next: ScheduleItem | null, today: string, progress: { done: number; total: number }, complete: boolean, onOpen: (item: ScheduleItem) => void })`.

- [x] **Step 1: Viết test, và xóa test của thẻ cũ (patch 3)**

`nextdose.test.tsx` thử `NextDoseCard`, thẻ bị thay hẳn; mọi điều nó canh giữ (nhãn theo trạng thái, tên mũi, dòng hẹn, viền cảnh báo, bấm mở phiếu) có lại trong `vaccinesummary.test.tsx`.

```diff
diff --git a/components/vaccines/vaccinescreen.test.tsx b/components/vaccines/vaccinescreen.test.tsx
index 783d91e..d7f26d0 100644
--- a/components/vaccines/vaccinescreen.test.tsx
+++ b/components/vaccines/vaccinescreen.test.tsx
@@ -104,3 +104,11 @@ vi.mock("./DoseGrid", async (importOriginal) => {
 const CHOSEN = { dtp_combo: "6in1" };
-const CARD = /<button type="button" class="glass [^"]*rounded-\[28px\]/;
+// Spec 2026-12-24 R90: the summary card that took the place of NextDoseCard.
+const CARD =
+  /<div class="flex flex-col gap-3\.5 rounded-\[28px\] border p-4 text-ink /;
+// The card alone: from its opening tag to the end of its progress bar.
+function cardOf(html: string) {
+  const start = html.search(CARD);
+  const bar = html.indexOf('role="img"', start);
+  return html.slice(start, html.indexOf("</div></div></div>", bar));
+}
 
@@ -153,4 +161,4 @@ afterAll(() => vi.useRealTimers());
 
-// Spec 2026-11-19 §7.
-describe("VaccineScreen: the cần làm trước card", () => {
+// Spec 2026-11-19 §7 and 2026-12-24 R90, R91.
+describe("VaccineScreen: the summary card", () => {
   it("sits right under the page header, above the source row, for the first open dose", () => {
@@ -158,4 +166,5 @@ describe("VaccineScreen: the cần làm trước card", () => {
     expect(html).toMatch(CARD);
-    expect(html.match(/border-warn!/g)).toHaveLength(1);
+    expect(cardOf(html)).toContain("text-ink border-warn bg-bg");
     expect(html).toContain(">Quá hạn 67 ngày</span>");
+    expect(cardOf(html)).toContain('aria-label="Đã tiêm 0 trên 4 mũi"');
     expect(html).toContain(
@@ -174,7 +183,7 @@ describe("VaccineScreen: the cần làm trước card", () => {
   it("moves on once a dose is marked: the next one by due date and code", () => {
-    const html = render([done("bcg")]);
-    const card = html.slice(html.search(CARD), html.indexOf("Nguồn lịch tiêm"));
-    expect(card).toContain(">Quá hạn 6 ngày</span>");
-    expect(card).toContain(">6 trong 1 mũi 1</span>");
-    expect(card).toContain(">Hẹn Thứ Bảy, 14/11/2026 · Dịch vụ</span>");
+    const html = cardOf(render([done("bcg")]));
+    expect(html).toContain(">Quá hạn 6 ngày</span>");
+    expect(html).toContain(">6 trong 1 mũi 1</span>");
+    expect(html).toContain(">Hẹn Thứ Bảy, 14/11/2026 · Dịch vụ</span>");
+    expect(html).toContain('aria-label="Đã tiêm 1 trên 4 mũi"');
   });
@@ -182,5 +191,6 @@ describe("VaccineScreen: the cần làm trước card", () => {
   it("passes over the doses of a group with no series chosen", () => {
-    const html = render([done("bcg")], {}, false);
-    const card = html.slice(html.search(CARD), html.indexOf("Nguồn lịch tiêm"));
-    expect(card).toContain(">Phế cầu mũi 1</span>");
+    const html = cardOf(render([done("bcg")], {}, false));
+    expect(html).toContain(">Phế cầu mũi 1</span>");
+    // Spec R109: the group's dose is not counted either.
+    expect(html).toContain('aria-label="Đã tiêm 1 trên 3 mũi"');
   });
@@ -188,17 +198,21 @@ describe("VaccineScreen: the cần làm trước card", () => {
   it("a dose that is not overdue: no warn border", () => {
-    const html = render([done("bcg"), done("hexa"), done("pcv")]);
-    const card = html.slice(html.search(CARD), html.indexOf("Nguồn lịch tiêm"));
-    expect(card).toContain(">Mũi tiếp theo</span>");
-    expect(card).toContain(">Sởi mũi 1</span>");
-    expect(html).not.toContain("border-warn!");
+    const html = cardOf(render([done("bcg"), done("hexa"), done("pcv")]));
+    expect(html).toContain(">Mũi tiếp theo</span>");
+    expect(html).toContain(">Sởi mũi 1</span>");
+    expect(html).toContain("text-ink border-edge bg-bg");
+    expect(html).not.toContain("border-warn");
+    expect(html).toContain('aria-label="Đã tiêm 3 trên 4 mũi"');
   });
 
-  it("is hidden during setup", () => {
+  it("during setup it has no dose to do first, only the progress", () => {
     const html = render([], {});
     expect(html).toContain(">Thiết lập lịch tiêm</h2>");
-    expect(html).not.toMatch(CARD);
+    expect(html).toMatch(CARD);
+    expect(cardOf(html)).not.toContain("<button");
+    expect(cardOf(html)).toContain('aria-label="Đã tiêm 0 trên 3 mũi"');
     expect(html).not.toContain("Quá hạn 67 ngày");
+    expect(html).not.toContain("Đã tiêm đủ");
   });
 
-  it("is hidden when no dose is left to do", () => {
+  it("when no dose is left to do it says every dose is given", () => {
     const html = render(["bcg", "hexa", "pcv", "mmr"].map(done));
@@ -207,3 +221,22 @@ describe("VaccineScreen: the cần làm trước card", () => {
     ).toHaveLength(4);
-    expect(html).not.toMatch(CARD);
+    expect(cardOf(html)).not.toContain("<button");
+    expect(cardOf(html)).toContain(">Đã tiêm đủ các mũi trong lịch</p>");
+    expect(cardOf(html)).toContain('aria-label="Đã tiêm 4 trên 4 mũi"');
+  });
+
+  // The group's dose is not counted (R109), so a full bar is reached while
+  // a series is still to be chosen: the card must not call that complete.
+  it("every counted dose given but a group has no series chosen: no complete line", () => {
+    const html = render(["bcg", "pcv", "mmr"].map(done), {}, false);
+    expect(html).toContain("Còn 1 nhóm chưa chọn loại vaccine");
+    expect(cardOf(html)).toContain('aria-label="Đã tiêm 3 trên 3 mũi"');
+    expect(cardOf(html)).not.toContain("Đã tiêm đủ");
+    expect(cardOf(html)).not.toContain("<button");
+  });
+
+  it("the same during setup: only the progress", () => {
+    const html = render(["bcg", "pcv", "mmr"].map(done), {});
+    expect(html).toContain(">Thiết lập lịch tiêm</h2>");
+    expect(cardOf(html)).toContain('aria-label="Đã tiêm 3 trên 3 mũi"');
+    expect(html).not.toContain("Đã tiêm đủ");
   });
diff --git a/components/vaccines/vaccinesummary.test.tsx b/components/vaccines/vaccinesummary.test.tsx
new file mode 100644
index 0000000..cd8513f
--- /dev/null
+++ b/components/vaccines/vaccinesummary.test.tsx
@@ -0,0 +1,157 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { artMark, hostElements } from "@/components/ui/testTree";
+import type { ScheduleItem } from "@/lib/rules/vaccines";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { VaccineSummaryCard } from "./VaccineSummaryCard";
+
+const TODAY = "2026-11-20";
+const item = (state: string, due: string, program = "dich_vu") =>
+  ({
+    dose: {
+      code: "pcv",
+      doseNo: 1,
+      name: "Phế cầu mũi 1",
+      protects: ["Phế cầu"],
+      program,
+    },
+    due,
+    state,
+    record: null,
+    unchosen: false,
+    pastMaxAge: false,
+  }) as unknown as ScheduleItem;
+
+const render = (
+  next: ScheduleItem | null,
+  done = 3,
+  total = 12,
+  complete = false,
+) =>
+  renderToStaticMarkup(
+    <VaccineSummaryCard
+      next={next}
+      today={TODAY}
+      progress={{ done, total }}
+      complete={complete}
+      onOpen={() => {}}
+    />,
+  );
+const CARD = "flex flex-col gap-3.5 rounded-[28px] border p-4 text-ink";
+const TINT = "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10";
+const LABEL =
+  "text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";
+
+// Spec 2026-12-24 R90, R91.
+describe("VaccineSummaryCard", () => {
+  it("a dose coming up: a tinted card with an edge; the art icon, label, name, due line and an arrow in one button", () => {
+    const html = render(item("upcoming", "2026-12-10", "tcmr"));
+    expect(html).toMatch(
+      new RegExp(
+        `^<div class="${CARD.replace(/[.[\]]/g, "\\$&")} border-edge ${TINT.replace(/[/]/g, "\\/")}"><button type="button" class="flex w-full items-center gap-3 text-left">`,
+      ),
+    );
+    expect(html).not.toMatch(/[" ]glass[" ]/);
+    expect(html).toContain(
+      '<svg viewBox="0 0 64 64" width="48" height="48" aria-hidden="true" class="shrink-0">',
+    );
+    expect(html).toContain(artMark("vaccine"));
+    // The label is in ink (the card's colour), not in the category colour.
+    expect(html).toContain(
+      `<span class="${LABEL}">Sắp tới · còn 20 ngày</span>`,
+    );
+    expect(html).not.toContain("text-cat-");
+    expect(html).toContain(
+      '<span class="text-xl leading-[26px] font-bold">Phế cầu mũi 1</span>',
+    );
+    expect(html).toContain(
+      '<span class="text-[13px] leading-[18px] text-muted">Hẹn Thứ Năm, 10/12/2026 · Tiêm chủng mở rộng</span>',
+    );
+    expect(html).toMatch(
+      new RegExp(
+        `<svg[^>]*width="18" height="18"[^>]*class="shrink-0 text-muted"[^>]*><path d="${ICON_PATHS.chevronRight}"[^>]*></path></svg></button>`,
+      ),
+    );
+    expect(html.match(/<button/g)).toHaveLength(1);
+    expect(html).not.toContain("text-warn");
+    expect(html).not.toContain("border-warn");
+  });
+
+  it("an overdue dose: the label and the edge of the card are in the warn colour", () => {
+    const html = render(item("overdue", "2026-11-14"));
+    expect(html).toContain(`class="${CARD} border-warn ${TINT}"`);
+    expect(html).not.toContain("border-edge");
+    expect(html).toContain(
+      `<span class="${LABEL} text-warn">Quá hạn 6 ngày</span>`,
+    );
+    expect(html).toContain(">Hẹn Thứ Bảy, 14/11/2026 · Dịch vụ</span>");
+  });
+
+  it("due today, and further away", () => {
+    expect(render(item("upcoming", TODAY))).toContain(">Sắp tới · hôm nay<");
+    expect(render(item("later", "2027-06-14"))).toContain(">Mũi tiếp theo<");
+  });
+
+  it("the progress: the doses given in large digits, the total, and a bar with a name", () => {
+    const html = render(item("later", "2027-06-14"), 3, 12);
+    expect(html).toContain(
+      '<p class="text-[13px] text-muted"><span class="text-[28px] leading-8 font-bold text-ink tabular-nums">3</span> / 12 mũi đã tiêm</p>',
+    );
+    expect(html).toContain(
+      '<div role="img" aria-label="Đã tiêm 3 trên 12 mũi" class="h-2.5 overflow-hidden rounded-full bg-glass-solid/60"><div class="h-full rounded-full bg-cat-temp" style="width:25%"></div></div>',
+    );
+    expect(html.indexOf("</button>")).toBeLessThan(html.indexOf("mũi đã tiêm"));
+  });
+
+  it("the schedule is complete: says so, with a full bar and no button", () => {
+    const html = render(null, 12, 12, true);
+    expect(html).toContain(
+      '<p class="text-base font-semibold">Đã tiêm đủ các mũi trong lịch</p>',
+    );
+    expect(html).toContain('aria-label="Đã tiêm 12 trên 12 mũi"');
+    expect(html).toContain('style="width:100%"');
+    expect(html).not.toContain("<button");
+    expect(html).toContain(`class="${CARD} border-edge ${TINT}"`);
+  });
+
+  it("no dose to do first yet (setup): only the progress", () => {
+    const html = render(null, 2, 9);
+    expect(html).not.toContain("<button");
+    expect(html).not.toContain("Đã tiêm đủ");
+    expect(html).toContain('aria-label="Đã tiêm 2 trên 9 mũi"');
+  });
+
+  // Every counted dose is given, but the schedule is not complete (a group
+  // has no series chosen, or setup is showing): the card must not say so.
+  it("a full bar alone does not say every dose is given", () => {
+    const html = render(null, 3, 3, false);
+    expect(html).toContain('aria-label="Đã tiêm 3 trên 3 mũi"');
+    expect(html).not.toContain("Đã tiêm đủ");
+  });
+
+  it("a dose to do first wins over the complete line", () => {
+    const html = render(item("later", "2027-06-14"), 3, 3, true);
+    expect(html).toContain("<button");
+    expect(html).not.toContain("Đã tiêm đủ");
+  });
+
+  it("nothing counted: no card at all", () => {
+    expect(render(null, 0, 0)).toBe("");
+    expect(render(item("later", "2027-06-14"), 0, 0)).toBe("");
+  });
+
+  it("opens its dose when tapped", () => {
+    const onOpen = vi.fn();
+    const dose = item("overdue", "2026-11-14");
+    const tree = VaccineSummaryCard({
+      next: dose,
+      today: TODAY,
+      progress: { done: 1, total: 4 },
+      complete: false,
+      onOpen,
+    });
+    const [button] = hostElements(tree, "button");
+    (button.props.onClick as () => void)();
+    expect(onOpen).toHaveBeenCalledExactlyOnceWith(dose);
+  });
+});
```

```bash
git rm -q components/vaccines/nextdose.test.tsx
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/vaccines/vaccinesummary.test.tsx components/vaccines/vaccinescreen.test.tsx 2>&1 | grep -E "^ +×|Error: Cannot|Test Files|^ +Tests "`
Expected: chín dòng `×`, `Error: Cannot find module './VaccineSummaryCard' imported from …/components/vaccines/vaccinesummary.test.tsx`, `Test Files  2 failed (2)`, `Tests  9 failed | 5 passed (14)`.

```bash
git add components/vaccines/vaccinesummary.test.tsx components/vaccines/vaccinescreen.test.tsx
git commit -m "test(vaccines): the summary card with the progress bar" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `VaccineSummaryCard.tsx`, dùng nó trong `VaccineScreen.tsx` (patch 4), rồi xóa thẻ cũ**

Thẻ đứng đúng chỗ `NextDoseCard` từng đứng. Khác với thẻ cũ, nó luôn được vẽ khi có ít nhất một mũi được đếm: lúc đang thiết lập lịch tiêm nó chỉ có phần tiến độ, và khi lịch đã xong nó ghi "Đã tiêm đủ các mũi trong lịch". "Đã xong" là prop `complete`, do màn tính: mọi mũi được đếm đã tiêm, bước thiết lập không đang hiện, và không còn nhóm nào chưa chọn loại. Thanh đầy mà còn nhóm chưa chọn loại thì thẻ không được nói "đã tiêm đủ" (Spec Deviations); hai test của màn canh đúng hai trường hợp đó. Tiến độ là `doseProgress(items)` của R70, nên nhóm chưa chọn loại không được đếm (R109). Chỉ phần trên của thẻ là nút; phần tiến độ không bấm được. Bảng `DoseGrid`, nguồn lịch tiêm, bước thiết lập, chọn loại vaccine và `DoseSheet` giữ nguyên (R92).

```diff
diff --git a/components/vaccines/VaccineScreen.tsx b/components/vaccines/VaccineScreen.tsx
index c0c7dc7..1119e2e 100644
--- a/components/vaccines/VaccineScreen.tsx
+++ b/components/vaccines/VaccineScreen.tsx
@@ -22,2 +22,3 @@ import {
   buildSchedule,
+  doseProgress,
   nextDose,
@@ -29,5 +30,5 @@ import { DoseGrid } from "./DoseGrid";
 import { DoseSheet } from "./DoseSheet";
-import { NextDoseCard } from "./NextDoseCard";
 import { VaccineSetup } from "./VaccineSetup";
 import { VaccineSourceRow } from "./VaccineSourceRow";
+import { VaccineSummaryCard } from "./VaccineSummaryCard";
 
@@ -98,2 +99,4 @@ export function VaccineScreen({
   const next = needsSetup ? null : nextDose(items);
+  // Spec 2026-12-24 R70, R90: how far the family is through the schedule.
+  const progress = doseProgress(items);
   // Spec 2026-11-19 §7.2: an unchosen row opens "Loại vaccine" at the top of
@@ -113,3 +116,14 @@ export function VaccineScreen({
       {header}
-      {next && <NextDoseCard item={next} today={today} onOpen={setOpen} />}
+      <VaccineSummaryCard
+        next={next}
+        today={today}
+        progress={progress}
+        // Not while a group still has no series chosen, nor during setup:
+        // the doses of that group are not counted, so "every dose" would be
+        // said too early.
+        complete={
+          !needsSetup && unchosen === 0 && progress.done === progress.total
+        }
+        onOpen={setOpen}
+      />
       <VaccineSourceRow text={VACCINES.disclaimer} />
diff --git a/components/vaccines/VaccineSummaryCard.tsx b/components/vaccines/VaccineSummaryCard.tsx
new file mode 100644
index 0000000..4661354
--- /dev/null
+++ b/components/vaccines/VaccineSummaryCard.tsx
@@ -0,0 +1,89 @@
+import { ArtIcon } from "@/components/ui/ArtIcon";
+import { Icon } from "@/components/ui/Icon";
+import { formatDueDate } from "@/lib/rules/vaccineForm";
+import { nextDoseLabel, type ScheduleItem } from "@/lib/rules/vaccines";
+import { CATEGORY_TINT } from "@/lib/ui/categories";
+import { cx } from "@/lib/ui/cx";
+
+const LABEL =
+  "text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";
+
+// Spec 2026-12-24 R90, R91: the dose to deal with first, and how far the
+// family is through the schedule. `next` is null during setup and when no
+// dose is left; `today` is a Vietnam day. `complete` says the schedule is
+// done: every counted dose is given and nothing is left to set up or choose.
+// The label is in ink unless the dose is overdue: a category colour on its
+// own tint is too faint in some themes.
+export function VaccineSummaryCard({
+  next,
+  today,
+  progress,
+  complete,
+  onOpen,
+}: {
+  next: ScheduleItem | null;
+  today: string;
+  progress: { done: number; total: number };
+  complete: boolean;
+  onOpen: (item: ScheduleItem) => void;
+}) {
+  const { done, total } = progress;
+  if (total === 0) return null;
+  const label = next ? nextDoseLabel(next, today) : null;
+  return (
+    <div
+      className={cx(
+        "flex flex-col gap-3.5 rounded-[28px] border p-4 text-ink",
+        label?.overdue ? "border-warn" : "border-edge",
+        CATEGORY_TINT["cat-temp"],
+      )}
+    >
+      {next && label ? (
+        <button
+          type="button"
+          onClick={() => onOpen(next)}
+          className="flex w-full items-center gap-3 text-left"
+        >
+          <ArtIcon name="vaccine" size={48} className="shrink-0" />
+          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
+            <span className={cx(LABEL, label.overdue && "text-warn")}>
+              {label.text}
+            </span>
+            <span className="text-xl leading-[26px] font-bold">
+              {next.dose.name}
+            </span>
+            <span className="text-[13px] leading-[18px] text-muted">
+              Hẹn {formatDueDate(next.due)} ·{" "}
+              {next.dose.program === "tcmr" ? "Tiêm chủng mở rộng" : "Dịch vụ"}
+            </span>
+          </span>
+          <Icon name="chevronRight" size={18} className="shrink-0 text-muted" />
+        </button>
+      ) : (
+        complete && (
+          <p className="text-base font-semibold">
+            Đã tiêm đủ các mũi trong lịch
+          </p>
+        )
+      )}
+      <div className="flex flex-col gap-2">
+        <p className="text-[13px] text-muted">
+          <span className="text-[28px] leading-8 font-bold text-ink tabular-nums">
+            {done}
+          </span>{" "}
+          / {total} mũi đã tiêm
+        </p>
+        <div
+          role="img"
+          aria-label={`Đã tiêm ${done} trên ${total} mũi`}
+          className="h-2.5 overflow-hidden rounded-full bg-glass-solid/60"
+        >
+          <div
+            className="h-full rounded-full bg-cat-temp"
+            style={{ width: `${(done / total) * 100}%` }}
+          />
+        </div>
+      </div>
+    </div>
+  );
+}
```

```bash
git rm -q components/vaccines/NextDoseCard.tsx
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/vaccines/vaccinesummary.test.tsx components/vaccines/vaccinescreen.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck && grep -rn "NextDoseCard" --include="*.ts" --include="*.tsx" app components lib | grep -v "\.test\."`
Expected: `Test Files  2 passed (2)`, `Tests  24 passed (24)`, `tsc --noEmit` không in lỗi, và lệnh `grep` không in dòng nào.

```bash
git add components/vaccines/VaccineSummaryCard.tsx components/vaccines/VaccineScreen.tsx
git commit -m "feat(vaccines): the summary card with the progress bar" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Kiểm cuối của cả spec

**Files:**

- Create rồi xóa (không commit): `app/fixture-home/page.tsx`, `app/fixture-grow/page.tsx`, `app/fixture-memories/page.tsx`, `app/fixture-final/page.tsx`

**Interfaces:**

- Consumes: mọi thứ của spec; ba khối `tsx` trong các file plan C2, D2, E3.
- Produces: không có.

- [x] **Step 1: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  244 passed (244)`, `Tests  2544 passed (2544)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

Run: `git diff --stat e708bea..HEAD -- supabase package.json bun.lock | tail -1 && git diff --name-only e708bea..HEAD -- supabase`
Expected: cả spec chỉ đụng `supabase` ở hai tệp, `supabase/migrations/20261224000100_photo_title.sql` và `supabase/tests/019_photo_title.test.sql`; `package.json` và `bun.lock` không đổi (dòng thống kê ghi `2 files changed`). Đó là các ràng buộc của §3.1 và "không thêm gói nào".

Run: `git diff --stat 0600ce3..HEAD -- lib/rules | tail -1`
Expected: `2 files changed, 23 insertions(+)`: plan này chỉ thêm `valueParts` và test của nó vào `lib/rules/`, không sửa luật nào của Tăng trưởng hay Tiêm chủng (T26).

- [x] **Step 2: Dựng bốn trang fixture tạm**

Ba trang đầu lấy lại từ các file plan đã chạy; mỗi file có đúng một khối `tsx`:

```bash
kb_fixture() {
  awk 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "tsx" { on = 1; next }
    $0 == f { on = 0 }
    on' "docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-$1.md"
}
mkdir -p app/fixture-home app/fixture-grow app/fixture-memories app/fixture-final
kb_fixture c2 > app/fixture-home/page.tsx
kb_fixture d2 > app/fixture-grow/page.tsx
kb_fixture e3 > app/fixture-memories/page.tsx
wc -l app/fixture-home/page.tsx app/fixture-grow/page.tsx app/fixture-memories/page.tsx
```

Expected: `123`, `101` và `110` dòng.

Trang thứ tư là của plan này. Tạo `app/fixture-final/page.tsx` (lấy bằng `kb_fixture f > app/fixture-final/page.tsx`, hoặc chép khối dưới):

```tsx
"use client";

import { useState } from "react";
import { GrowthChartCard } from "@/components/growth/GrowthChartCard";
import { VaccineSummaryCard } from "@/components/vaccines/VaccineSummaryCard";
import { AddPill } from "@/components/ui/AddPill";
import { PageHeader } from "@/components/ui/PageHeader";
import type { ScheduleItem } from "@/lib/rules/vaccines";

// Temporary page of plan F's last check. Never committed.
const TODAY = "2026-12-24";
const dose = (state: string, due: string, name: string) =>
  ({
    dose: { code: "x", doseNo: 1, name, protects: ["X"], program: "dich_vu" },
    due,
    state,
    record: null,
    unchosen: false,
    pastMaxAge: false,
  }) as unknown as ScheduleItem;
const STATES: Record<
  string,
  {
    next: ScheduleItem | null;
    done: number;
    total: number;
    complete?: boolean;
    value: string | null;
  }
> = {
  "Sắp tới": {
    next: dose("upcoming", "2027-01-05", "Viêm não Nhật Bản mũi 2"),
    done: 12,
    total: 18,
    value: "9,4 kg",
  },
  "Quá hạn": {
    next: dose(
      "overdue",
      "2026-12-01",
      "6 trong 1 mũi 3 (Hexaxim hoặc Infanrix Hexa)",
    ),
    done: 11,
    total: 18,
    value: "74,5 cm",
  },
  "Đã đủ": {
    next: null,
    done: 18,
    total: 18,
    complete: true,
    value: "45,5 cm",
  },
  "Thiết lập": { next: null, done: 2, total: 9, value: null },
};

export default function Page() {
  const [name, setName] = useState("Sắp tới");
  const state = STATES[name];
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-40">
      <PageHeader
        title="Tăng trưởng"
        back={{ href: "/suc-khoe", label: "Lớn lên" }}
        action={
          <AddPill label="Thêm" aria-label="Thêm lần đo" onClick={() => {}} />
        }
      />
      <div data-chart-card>
        <GrowthChartCard
          title="Cân nặng theo tháng tuổi"
          value={state.value}
          babyName="Bun"
          alertTone={null}
          shifted={false}
        >
          <div className="h-40 rounded-[16px] bg-line" />
        </GrowthChartCard>
      </div>
      <div data-summary>
        <VaccineSummaryCard
          next={state.next}
          today={TODAY}
          progress={{ done: state.done, total: state.total }}
          complete={state.complete ?? false}
          onOpen={() => {}}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {Object.keys(STATES).map((key) => (
          <button
            key={key}
            type="button"
            data-state={key}
            onClick={() => setName(key)}
            className="glass min-h-11 rounded-full px-3 text-ink"
          >
            {key}
          </button>
        ))}
      </div>
    </main>
  );
}
```

Run: `bun run typecheck`
Expected: `tsc --noEmit` không in lỗi.

Cổng 3917 phải đang trống: `lsof -ti tcp:3917 -sTCP:LISTEN` không in gì. Nếu có tiến trình đang giữ cổng đó thì dừng và hỏi người dùng; đừng tắt nó. Rồi bật máy chủ dev với khóa Supabase giả (hai biến này đè lên tệp `.env.local`, nên không trang fixture nào tới được dữ liệu của gia đình):

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3917 > "${TMPDIR:-/tmp}/kb-art-dev.log" 2>&1 &
```

- [x] **Step 3: Nhìn hai màn của plan này**

Mở `http://localhost:3917/fixture-final` trong một tab nền của Chrome (Claude in Chrome). Gỡ service worker và cache cũ của cổng này rồi tải lại trang:

```js
for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
for (const k of await caches.keys()) await caches.delete(k);
```

Đo bốn trạng thái của trang:

```js
document.documentElement.dataset.theme = "lavender";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = () => {
  const value = document.querySelector("[data-chart-card] h2").nextElementSibling;
  const card = document.querySelector("[data-summary]").firstElementChild;
  const bar = card?.querySelector('[role="img"]');
  return {
    value: value ? [value.firstChild.textContent, value.querySelector("span")?.textContent ?? null] : null,
    edge: card ? getComputedStyle(card).borderColor : null,
    dose: [...(card?.querySelectorAll("button span span") ?? [])].map((s) => s.textContent),
    lines: [...(card?.querySelectorAll("p") ?? [])].map((p) => p.textContent),
    bar: bar ? [bar.getAttribute("aria-label"), Math.round((bar.firstElementChild.getBoundingClientRect().width / bar.getBoundingClientRect().width) * 100)] : null,
  };
};
const out = {};
const pill = document.querySelector("header button");
out.pill = [pill.textContent, pill.getAttribute("aria-label")];
out.art = [...document.querySelectorAll('svg[viewBox="0 0 64 64"]')].map((s) => s.getAttribute("width")).join(",");
const first = document.querySelector("[data-summary]").firstElementChild;
out.card = [getComputedStyle(first).borderRadius, getComputedStyle(first).backgroundColor, getComputedStyle(first).padding];
for (const key of ["Sắp tới", "Quá hạn", "Đã đủ", "Thiết lập"]) {
  document.querySelector(`[data-state="${key}"]`).click();
  await wait(300);
  out[key] = read();
}
JSON.stringify(out);
```

Expected (đo trên Chrome, theme `lavender`): `pill` là `["Thêm", "Thêm lần đo"]`; `art` là `44,48` (icon cái cân của thẻ biểu đồ, icon mũi tiêm của thẻ tóm tắt); `card` là `["28px", "rgb(227, 221, 233)", "16px"]` (bo 28 px, nền đặc màu trang, đệm 16 px). Từng trạng thái:

| Trạng thái | `value` | `edge` | `dose` | `lines` | `bar` |
| --- | --- | --- | --- | --- | --- |
| Sắp tới | `["9,4", "kg"]` | `rgba(255, 255, 255, 0.45)` | `["Sắp tới · còn 12 ngày", "Viêm não Nhật Bản mũi 2", "Hẹn Thứ Ba, 05/01/2027 · Dịch vụ"]` | `["12 / 18 mũi đã tiêm"]` | `["Đã tiêm 12 trên 18 mũi", 67]` |
| Quá hạn | `["74,5", "cm"]` | `rgb(127, 74, 0)` (màu cảnh báo) | `["Quá hạn 23 ngày", "6 trong 1 mũi 3 (Hexaxim hoặc Infanrix Hexa)", "Hẹn Thứ Ba, 01/12/2026 · Dịch vụ"]` | `["11 / 18 mũi đã tiêm"]` | `["Đã tiêm 11 trên 18 mũi", 61]` |
| Đã đủ | `["45,5", "cm"]` | `rgba(255, 255, 255, 0.45)` | `[]` (không có nút) | `["Đã tiêm đủ các mũi trong lịch", "18 / 18 mũi đã tiêm"]` | `["Đã tiêm 18 trên 18 mũi", 100]` |
| Thiết lập | `null` (không có dòng số) | `rgba(255, 255, 255, 0.45)` | `[]` (không có nút) | `["2 / 9 mũi đã tiêm"]` | `["Đã tiêm 2 trên 9 mũi", 22]` |

Nhìn bằng mắt (trên Chrome) ở theme `lavender` và `night` (đặt `document.documentElement.dataset.theme` ngay trước khi nhìn; app ghi lại theme theo cài đặt mỗi 60 giây): đầu trang có nút "Thêm" màu nhấn; thẻ biểu đồ mở đầu bằng icon cái cân, tiêu đề màu phụ và số to với đơn vị nhỏ; thẻ tóm tắt có icon mũi tiêm, nhãn in hoa, tên mũi đậm, dòng hẹn, mũi tên, rồi số mũi đã tiêm cỡ to và thanh tiến độ; ở "Quá hạn" viền thẻ và nhãn màu cam, tên mũi dài xuống hai dòng.

- [x] **Step 4: Đo mọi màn mới của spec ở 375 px và 390 px, 7 theme**

Vẫn ở tab đó. Đoạn script dưới mở từng trang fixture trong một `iframe` rộng đúng 375 px (rồi 390 px), bấm lần lượt các nút đổi trạng thái của trang, đặt từng theme, và ghi lại năm loại lỗi: trang cuộn ngang; một phần tử thò ra ngoài bề rộng; chữ chạy ra ngoài màn hình; chữ bị một khung cắt mất mà không có dấu ba chấm hay giới hạn số dòng; hai đoạn chữ vẽ đè lên nhau. Nó cũng báo khi một trang không tải, khi trang thiếu nút trạng thái, hoặc khi bấm một nút mà trang không đổi. Nó chạy khoảng nửa phút:

```js
// `fault` is CSS added to every page, to prove a check can fail.
window.kbMeasure = async function (width, fault = "") {
  const THEMES = ["light", "rose", "peach", "lavender", "sea", "dark", "night"];
  // Each fixture page and the number of state buttons it must have.
  const PAGES = { "/fixture-home": 5, "/fixture-grow": 3, "/fixture-memories": 0, "/fixture-final": 4 };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frame = document.createElement("iframe");
  frame.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:812px;border:0;z-index:99999;background:#fff`;
  document.body.append(frame);
  const problems = new Set();
  let looked = 0;
  for (const [page, count] of Object.entries(PAGES)) {
    await new Promise((r) => {
      frame.onload = r;
      frame.src = page;
    });
    await wait(1500);
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (fault) doc.head.append(Object.assign(doc.createElement("style"), { textContent: fault }));
    const main = doc.querySelector("main");
    if (!main) {
      problems.add(`${page}: no <main>, the page did not load`);
      continue;
    }
    const style = (el) => win.getComputedStyle(el);
    // Drawn at all: not hidden, and not inside something fully transparent.
    const shown = (el) => {
      for (let at = el; at && at !== doc.body; at = at.parentElement) {
        const cs = style(at);
        if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
      }
      return true;
    };
    // Bars that float over the page are not part of its flow.
    const floats = (el) => {
      for (let at = el; at && at !== doc.body; at = at.parentElement)
        if (["fixed", "sticky"].includes(style(at).position)) return true;
      return false;
    };
    // The nearest box that hides what leaves it.
    const clipOf = (el) => {
      for (let at = el; at && at !== doc.body; at = at.parentElement) {
        const cs = style(at);
        if (cs.overflowX !== "visible" || cs.overflowY !== "visible") return at;
      }
      return null;
    };
    const states = [...doc.querySelectorAll("[data-state]")];
    if (states.length !== count) problems.add(`${page}: ${states.length} state buttons, expected ${count}`);
    const seen = new Set();
    for (const state of states.length ? states : [null]) {
      if (state) {
        state.click();
        await wait(250);
        if (seen.has(main.innerHTML)) problems.add(`${page} ${state.textContent}: the click changed nothing`);
        seen.add(main.innerHTML);
      }
      for (const theme of THEMES) {
        doc.documentElement.dataset.theme = theme;
        await wait(60);
        looked += 1;
        const where = `${page} ${state ? state.textContent : "-"} ${theme}`;
        const over = doc.documentElement.scrollWidth - doc.documentElement.clientWidth;
        if (over > 0) problems.add(`${where}: the page scrolls sideways by ${over} px`);
        const texts = [];
        for (const el of main.querySelectorAll("*")) {
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || !shown(el)) continue;
          const name = `<${el.tagName.toLowerCase()}> "${(el.textContent || "").trim().slice(0, 24)}"`;
          if ((r.right > width + 0.5 || r.left < -0.5) && !el.closest("[data-scene]"))
            problems.add(`${where}: ${name} sticks out (${Math.round(r.left)}..${Math.round(r.right)})`);
          // The ink of this element's own text, as one box.
          const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
          const range = doc.createRange();
          for (const node of el.childNodes) {
            if (node.nodeType !== 3 || !node.textContent.trim()) continue;
            range.selectNodeContents(node);
            for (const q of range.getClientRects()) {
              if (q.width < 1 || q.height < 1) continue;
              box.left = Math.min(box.left, q.left);
              box.top = Math.min(box.top, q.top);
              box.right = Math.max(box.right, q.right);
              box.bottom = Math.max(box.bottom, q.bottom);
            }
          }
          if (box.left === Infinity) continue;
          if (box.right > width + 0.5 || box.left < -0.5) problems.add(`${where}: the text of ${name} runs off the screen`);
          const clip = clipOf(el);
          if (clip) {
            const c = clip.getBoundingClientRect();
            const cs = style(clip);
            // A dotted end or a line clamp is a cut that was asked for.
            const meant = cs.textOverflow === "ellipsis" || cs.webkitLineClamp !== "none";
            const sideways = !["auto", "scroll"].includes(cs.overflowX) && (box.right > c.right + 1 || box.left < c.left - 1);
            const upDown = !["auto", "scroll"].includes(cs.overflowY) && (box.bottom > c.bottom + 4 || box.top < c.top - 4);
            if (!meant && (sideways || upDown)) problems.add(`${where}: text cut in ${name}`);
          }
          if (!floats(el)) texts.push({ el, box, name });
        }
        // Two pieces of text drawn on top of each other.
        for (let i = 0; i < texts.length; i += 1)
          for (let j = i + 1; j < texts.length; j += 1) {
            const a = texts[i];
            const b = texts[j];
            if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
            const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
            const y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
            if (x > 4 && y > 4) problems.add(`${where}: ${a.name} overlaps ${b.name}`);
          }
      }
    }
  }
  frame.remove();
  return { width, looked, problems: [...problems] };
};
window.kbResult = null;
(async () => {
  const result = {};
  for (const width of [375, 390]) result[width] = await window.kbMeasure(width);
  window.kbResult = result;
})();
```

Chờ tới khi `window.kbResult` khác `null`, rồi đọc `JSON.stringify(window.kbResult)`.
Expected (đo trên Chrome): `{"375":{"width":375,"looked":91,"problems":[]},"390":{"width":390,"looked":91,"problems":[]}}`. `looked` là 91 vì bốn trang có 5 + 3 + 1 + 4 trạng thái, mỗi trạng thái 7 theme.

Phép đo này phải bắt được lỗi thật. Hai phép thử, mỗi phép trả về số lỗi theo loại:

```js
const kinds = (list) => {
  const count = {};
  for (const problem of list) {
    const kind = /scrolls sideways|sticks out|runs off the screen|text cut|overlaps/.exec(problem)?.[0] ?? "other";
    count[kind] = (count[kind] ?? 0) + 1;
  }
  return count;
};
window.kbProof = null;
(async () => {
  const narrow = await window.kbMeasure(240);
  const cut = await window.kbMeasure(375, ".line-clamp-3{display:block!important;-webkit-line-clamp:unset!important;max-height:20px;overflow:hidden}");
  window.kbProof = JSON.stringify({ narrow: kinds(narrow.problems), cut: kinds(cut.problems) });
})();
```

Chờ khoảng nửa phút tới khi `window.kbProof` khác `null`, rồi đọc nó.
Expected (đo trên Chrome): `{"narrow":{"scrolls sideways":63,"sticks out":35,"overlaps":63,"runs off the screen":7},"cut":{"text cut":7}}`. Ở 240 px trang Hôm nay cuộn ngang và ba cột của thẻ trạng thái đè chữ lên nhau; phép thử thứ hai bỏ giới hạn ba dòng của ghi chú trong thẻ kỷ niệm và cắt nó ở 20 px, và bị bắt ở cả 7 theme. Con số có thể lệch vài đơn vị theo phông chữ của máy; điều phải đúng là cả năm loại đều lớn hơn 0.

Nhìn bằng mắt ở 375 px. Đặt một `iframe` lên góc trái rồi lần lượt đổi `src` sang bốn trang:

```js
document.getElementById("kb-look")?.remove();
const look = Object.assign(document.createElement("iframe"), { id: "kb-look", src: "/fixture-grow" });
look.style.cssText = "position:fixed;left:0;top:0;width:375px;height:812px;border:0;z-index:99999;background:#fff";
document.body.append(look);
```

Expected (đo trên Chrome, theme `lavender`): ở `/fixture-grow`, hai ô mỗi hàng, tên, số và dòng phụ nằm gọn trong ô; ở `/fixture-final` với "Quá hạn", tên mũi dài xuống ba dòng trong thẻ, không đè lên mũi tên; ở `/fixture-home` với "Trễ cữ", hai nút "Bú trái", "Bú phải" chia đôi hàng, ba cột của thẻ không đè nhau; ở `/fixture-memories`, thẻ rộng hết cột, tên dài xuống hai dòng. Xong thì `document.getElementById("kb-look").remove()`.

Có mục trong `problems` ở 375 px hoặc 390 px: dừng, chép nguyên danh sách, chụp màn hình trạng thái đó, và hỏi người dùng; không tự sửa.

Chưa đo ở đây: Safari và iOS (thanh trạng thái, vùng tai thỏ, mask của tranh), độ rõ của chữ trên ảnh thật, các sheet đang mở ở 375 px, và chữ bị che theo chiều dọc ít hơn 4 px. Chúng thuộc Bước 44.

- [x] **Step 5: Dọn các trang fixture**

```bash
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
rm -rf app/fixture-home app/fixture-grow app/fixture-memories app/fixture-final
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
```

Đóng tab.

Run: `bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status` chỉ còn các dòng `??` của `docs/blueprint/`, không có thư mục `app/fixture-…` nào.

### Task 4: Bước 44 của bảng kiểm, rồi hỏi người dùng

**Files:**

- Modify: `docs/device-checklist.md`
- Modify: file plan này (đánh dấu và ghi kết quả)

**Interfaces:**

- Consumes: kết quả của Task 1–3.
- Produces: tài liệu sẵn sàng để commit; một câu hỏi cho người dùng.

- [x] **Step 1: Thêm Bước 44 và sửa các bước cũ (patch 5)**

Bước 44 ghi đủ các bước thủ công M1–M11 của spec, cùng những điều các plan trước để lại: màu thanh trạng thái trên iPhone (plan C2), số trên ô khớp với từng màn (plan D2), thêm và đặt tên kỷ niệm (plan E3). Tám chỗ trong Bước 12, 17, 18, 29 và 38 được sửa: trang Ảnh đã thành Sổ kỷ niệm và vào từ Lớn lên, biểu mẫu thêm ảnh nằm trong phiếu "Thêm kỷ niệm", thẻ mới xếp theo ngày chụp chứ không luôn ở đầu, và nút thêm lần đo giờ ghi "Thêm". Mục 12 liệt kê những chỗ các phiên thực thi thấy lạ mắt mà chưa ai quyết.

```diff
diff --git a/docs/device-checklist.md b/docs/device-checklist.md
index d74113a..56ac0ac 100644
--- a/docs/device-checklist.md
+++ b/docs/device-checklist.md
@@ -190,3 +190,3 @@ Nhắc thức cũng bị tạm tắt chặn: kiểm ở bước 11, mục 5.
 
-1. Tiện ích → Tăng trưởng → "+ Thêm lần đo": ngày đo, cân nặng (ví dụ "5,2"), chiều dài, vòng đầu theo sổ khám gần nhất → Lưu. Kỳ vọng: lần đo hiện ngay trong "Các lần đo"; biểu đồ Cân nặng có chấm của bé giữa các đường P3–P97 của đúng giới tính; dòng đo có nhãn "z … · P…".
+1. Lớn lên → Tăng trưởng → "Thêm": ngày đo, cân nặng (ví dụ "5,2"), chiều dài, vòng đầu theo sổ khám gần nhất → Lưu. Kỳ vọng: lần đo hiện ngay trong "Các lần đo"; biểu đồ Cân nặng có chấm của bé giữa các đường P3–P97 của đúng giới tính; dòng đo có nhãn "z … · P…".
 2. Bấm "Chiều dài" rồi "Vòng đầu". Kỳ vọng: biểu đồ và nhãn z đổi theo chỉ số.
@@ -259,7 +259,7 @@ Nhắc thức cũng bị tạm tắt chặn: kiểm ở bước 11, mục 5.
 
-1. Tiện ích → Ảnh. Kỳ vọng: thanh dung lượng "Đã dùng … MB / 1 GB".
-2. "Chọn ảnh" → chọn một ảnh chụp bằng camera iPhone từ vài ngày trước. Kỳ vọng: "Ngày chụp" tự điền đúng ngày chụp (đọc từ thông tin ảnh; ảnh không có thông tin này thì là hôm nay, sửa được); thêm ghi chú → "Tải ảnh lên". Kỳ vọng: "Đã tải ảnh lên."; ảnh hiện trong nhóm "N tháng tuổi", không bị xoay ngang.
-3. Bấm ảnh. Kỳ vọng: xem ảnh lớn, ngày, ghi chú. Máy thứ hai mở Ảnh cũng thấy ảnh này.
+1. Lớn lên → Sổ kỷ niệm. Kỳ vọng: thanh dung lượng "Đã dùng … MB / 1 GB".
+2. "Thêm" → "Chọn ảnh" → chọn một ảnh chụp bằng camera iPhone từ vài ngày trước. Kỳ vọng: "Ngày chụp" tự điền đúng ngày chụp (đọc từ thông tin ảnh; ảnh không có thông tin này thì là hôm nay, sửa được); thêm ghi chú → "Tải ảnh lên". Kỳ vọng: phiếu đóng; ảnh hiện thành một thẻ trong danh sách (xếp theo ngày chụp, mới nhất ở trên), không bị xoay ngang.
+3. Bấm ảnh. Kỳ vọng: xem ảnh lớn, ngày, ghi chú. Máy thứ hai mở Sổ kỷ niệm cũng thấy ảnh này.
 4. Tải ảnh về máy tính từ Supabase → Storage → photos và xem thông tin ảnh. Kỳ vọng: cạnh dài tối đa 1600 px, không còn vị trí GPS hay thông tin máy chụp.
-5. Bật chế độ máy bay → Ảnh. Kỳ vọng: form tải lên mờ kèm "Cần kết nối mạng".
+5. Bật chế độ máy bay → Sổ kỷ niệm → "Thêm". Kỳ vọng: phiếu "Thêm kỷ niệm" mờ kèm "Cần kết nối mạng".
 6. Tắt máy bay, mở ảnh thử → "Xóa ảnh" → xác nhận. Kỳ vọng: ảnh biến mất; tài khoản thành viên khác không thấy nút xóa ảnh của chủ gia đình.
@@ -275,3 +275,3 @@ Nhắc thức cũng bị tạm tắt chặn: kiểm ở bước 11, mục 5.
 1. Cẩm nang → Phát triển. Kỳ vọng: phần "Mốc vận động lớn" (Lật, Ngồi không cần đỡ, … Tự đi) có nhãn khoảng tuổi; tiếp theo là mốc của tháng hiện tại và tháng kế tiếp, chia 4 lĩnh vực, mỗi tháng có khung "Khi nào nên hỏi bác sĩ" và link "Nguồn: CDC".
-2. Bấm một mốc bé đã làm được → chọn ngày, ghi chú, chọn một ảnh (nếu đã có ảnh ở Tiện ích → Ảnh) → Lưu. Kỳ vọng: mốc có dấu ✓ và dòng "Đạt ngày … · có ảnh"; máy thứ hai thấy giống vậy.
+2. Bấm một mốc bé đã làm được → chọn ngày, ghi chú, chọn một ảnh (nếu đã có ảnh ở Lớn lên → Sổ kỷ niệm) → Lưu. Kỳ vọng: mốc có dấu ✓ và dòng "Đạt ngày … · có ảnh"; máy thứ hai thấy giống vậy.
 3. Bật chế độ máy bay, đánh dấu thêm một mốc. Kỳ vọng: hiện ngay với ⏳ và chip chờ đồng bộ. Tắt máy bay. Kỳ vọng: ⏳ biến mất trong ≤ 30 giây.
@@ -471,3 +471,3 @@ Kết quả: Chờ người dùng.
    - nhãn nút gạt ("Hậu môn", "Đổi ngày hẹn", "30 phút", "Tự động") nằm trên một dòng;
-   - ô chọn ảnh là nút "Chọn ảnh" tiếng Việt;
+   - trong phiếu "Thêm kỷ niệm" của Sổ kỷ niệm, ô chọn ảnh là nút "Chọn ảnh" tiếng Việt;
    - thanh dung lượng ảnh nhìn thấy rõ ở cả 3 theme.
@@ -678,3 +678,3 @@ Phần của mốc M1 (bản ghi Triệu chứng, spec §3) là mục 1–5; ph
 28. Về trang chi tiết, bấm "Bé đã khỏi", rồi "Báo cáo cho bác sĩ". Kỳ vọng: dòng dưới tên bé là "Đợt ốm {dd/mm} – {dd/mm} · 1 ngày · in ngày …". Đóng hẳn app, bật chế độ máy bay, mở lại app → Sức khỏe → "Đợt ốm" → hàng của đợt vừa đóng → "Báo cáo cho bác sĩ". Kỳ vọng: trang mở ra (không phải trang "Bạn đang offline") và vẫn chọn "Đợt ốm". Nếu thay vào đó thấy "Cần mạng để tải báo cáo. …" hay một màn khác: ghi lại đúng màn hình đã thấy. Tắt chế độ máy bay. Dọn: bút chì → "Xóa đợt ốm"; vào Nhật ký xóa bản ghi 38,5.
-29. Sức khỏe → "Đợt ốm" → "Bắt đầu đợt ốm". Kỳ vọng: trang chi tiết có thẻ "Lần khám" (sau "So với thường ngày", trên "Báo cáo cho bác sĩ") với nút "Thêm" và dòng "Chưa có lần khám nào.". Bấm "Thêm". Kỳ vọng: phiếu "Lần khám" có dòng "Chỉ cần ngày giờ. Các ô khác điền được sau.", ô "Lúc khám" ghi giờ hiện tại, ba ô "Nơi khám", "Bác sĩ kết luận", "Lời dặn", mục "Ảnh đơn thuốc, giấy khám" có ô "Thêm". Gõ "thử" vào "Nơi khám", bấm ô "Thêm", chụp một tờ giấy bất kỳ. Kỳ vọng: ảnh hiện thành một ô có viền nét đứt và dấu × đỏ. Bấm "Lưu". Kỳ vọng: phiếu đóng; thẻ có dòng "{dd/mm} {HH:mm} · thử" và một ô ảnh; bấm ô ảnh thì thấy ảnh lớn. Đóng ảnh. Vào Tiện ích → Ảnh. Kỳ vọng: ảnh vừa chụp **không** có ở trang Ảnh.
+29. Sức khỏe → "Đợt ốm" → "Bắt đầu đợt ốm". Kỳ vọng: trang chi tiết có thẻ "Lần khám" (sau "So với thường ngày", trên "Báo cáo cho bác sĩ") với nút "Thêm" và dòng "Chưa có lần khám nào.". Bấm "Thêm". Kỳ vọng: phiếu "Lần khám" có dòng "Chỉ cần ngày giờ. Các ô khác điền được sau.", ô "Lúc khám" ghi giờ hiện tại, ba ô "Nơi khám", "Bác sĩ kết luận", "Lời dặn", mục "Ảnh đơn thuốc, giấy khám" có ô "Thêm". Gõ "thử" vào "Nơi khám", bấm ô "Thêm", chụp một tờ giấy bất kỳ. Kỳ vọng: ảnh hiện thành một ô có viền nét đứt và dấu × đỏ. Bấm "Lưu". Kỳ vọng: phiếu đóng; thẻ có dòng "{dd/mm} {HH:mm} · thử" và một ô ảnh; bấm ô ảnh thì thấy ảnh lớn. Đóng ảnh. Vào Lớn lên → Sổ kỷ niệm. Kỳ vọng: ảnh vừa chụp **không** có ở Sổ kỷ niệm.
 30. Về trang chi tiết, bấm dòng "… · thử". Kỳ vọng: phiếu mở với "thử" và ảnh đã lưu (không còn viền nét đứt). Gõ "thử kết luận" vào "Bác sĩ kết luận", gõ hai dòng vào "Lời dặn", bấm "Lưu". Kỳ vọng: thẻ có nhãn nhỏ "Bác sĩ kết luận", dưới là "thử kết luận" chữ đậm, rồi lời dặn đúng hai dòng; không chữ nào bị cắt. Mở lại, đặt "Lúc khám" sang hôm qua (trước giờ bắt đầu của đợt), bấm "Lưu". Kỳ vọng: dòng đỏ "Lúc khám nằm ngoài đợt ốm." dưới ô, phiếu không đóng. Đóng phiếu, chọn bỏ thay đổi.
@@ -808 +808,26 @@ Kết quả: Chờ người dùng.
 | iPhone 17 Pro |     |         |         |
+
+## Bước 44 — Giao diện có tranh (spec 2026-12-24)
+
+Từ bản này tab "Sức khỏe" tên là "Lớn lên", và trang Ảnh tên là "Sổ kỷ niệm", mở từ Lớn lên; các bước ở trên còn ghi tên cũ của tab. Mục 3 và 8 có ghi dữ liệu thật: làm xong thì xóa bản ghi và ảnh thử. Mục 8 cần hai tài khoản.
+
+1. Trước mọi mục khác: migration `20261224000100_photo_title.sql` đã được đẩy lên (`bunx supabase db push --linked`). Kỳ vọng: trong Supabase → Table editor, bảng `photos` có cột `title`.
+2. Mở app đã cài ra màn hình chính. Kỳ vọng: trang Hôm nay mở đầu bằng tranh em bé, ngay dưới thanh giờ và pin; thanh đó có màu trời của tranh, không có dải màu nền giữa thanh và tranh; đáy tranh tan vào nền; lời chào theo buổi và tên bé đọc rõ. Cuộn xuống quá nửa tranh. Kỳ vọng: thanh giờ và pin về màu nền. Cuộn lên đầu trang. Kỳ vọng: lại màu trời. Sang Nhật ký. Kỳ vọng: thanh màu nền. Nếu ở Hôm nay thanh không đổi màu: ghi lại đúng điều đã thấy (phần này chưa kiểm được trên máy tính).
+3. Bấm "Bé ngủ". Kỳ vọng: tranh thành cảnh bé ngủ, thẻ ghi "Đang ngủ", nút thành "Bé dậy". Bấm "Bé dậy". Kỳ vọng: tranh về cảnh bé thức, nút thành "Bé ngủ". Đây là lần ghi thật đầu tiên của hai nút này. Dọn: vào Nhật ký xóa giấc ngủ thử.
+4. Cài đặt: đổi lần lượt năm nền sáng, rồi Tối, rồi bật Ban đêm; sau mỗi lần về Hôm nay. Kỳ vọng: tranh và mọi icon màu đổi theo ngay, không cần tải lại; ở Ban đêm tranh và icon chỉ có màu hổ phách, không có mảng sáng nào. Tắt Ban đêm.
+5. Bật chế độ máy bay, đóng hẳn app, mở lại. Kỳ vọng: tranh của buổi hiện tại vẫn hiện; icon màu ở Bấm giờ, Ghi nhanh và Nhật ký vẫn hiện. Tắt chế độ máy bay.
+6. Trên từng máy, xem Hôm nay, Lớn lên, Sổ kỷ niệm, Tiêm chủng. Kỳ vọng: thẻ trạng thái, hàng Bấm giờ, hàng Ghi nhanh, bốn ô của Lớn lên, các thẻ kỷ niệm và thẻ tóm tắt Tiêm chủng không có chữ bị cắt hay đè lên nhau; không trang nào cuộn ngang. Bề rộng 375 px và 390 px mới chỉ được đo bằng script trên máy tính; ba máy trong bảng rộng hơn, nên nếu có máy rộng 375 px (iPhone SE, mini) thì xem cả trên máy đó.
+7. Tab thứ ba. Kỳ vọng: tên "Lớn lên", icon mầm cây; dưới tiêu đề là tên bé và tuổi; số trên ô Tiêm chủng khớp số "mũi đã tiêm" trong màn Tiêm chủng; ô Mốc phát triển khớp dòng "đạt …/…" của nhóm tháng bé đang ở trong màn Mốc phát triển; ô Sổ kỷ niệm khớp số thẻ trong Sổ kỷ niệm; "Cần chú ý" (nếu có) và "Khi bé ốm" còn đủ; nút quay lại ở các màn con ghi "Lớn lên". Tiện ích. Kỳ vọng: còn ba thẻ Ồn trắng, Nhạc, Bồng bế, mỗi thẻ một icon màu.
+8. Lớn lên → Sổ kỷ niệm → "Thêm" → chọn một ảnh, gõ tên và ghi chú → "Tải ảnh lên". Kỳ vọng: phiếu đóng; thẻ mới hiện trong danh sách, đúng chỗ theo ngày chụp (mới nhất ở trên), có tên đậm, dòng ngày và tuổi, ghi chú. Đây là lần ghi `title` thật đầu tiên. Mở một ảnh cũ → "Sửa tên và ghi chú" → gõ tên → "Lưu". Kỳ vọng: tiêu đề phiếu và thẻ trong danh sách có tên mới ngay. Bật chế độ máy bay, vào lại "Sửa tên và ghi chú". Kỳ vọng: "Lưu" mờ kèm "Cần kết nối mạng", "Hủy" vẫn bấm được. Tắt chế độ máy bay. Đăng nhập tài khoản thành viên khác, mở ảnh của chủ gia đình. Kỳ vọng: không có nút "Sửa tên và ghi chú" và "Xóa ảnh". Mở một ảnh đơn thuốc trong một đợt ốm (nếu có). Kỳ vọng: như trước, tiêu đề là ngày, không có dòng tuổi. Dọn: xóa ảnh thử.
+9. Tăng trưởng. Kỳ vọng: nút "Thêm" ở đầu trang mở phiếu thêm lần đo (đóng, không lưu); thẻ biểu đồ có icon cái cân và số đo mới nhất cỡ to, số đó đổi theo nút chọn chỉ số. Tiêm chủng. Kỳ vọng: thẻ tóm tắt có mũi cần làm trước (viền và nhãn màu cam nếu quá hạn), số "mũi đã tiêm" và thanh tiến độ khớp với bảng; bấm phần trên của thẻ mở phiếu của mũi đó (đóng, không lưu); thẻ chỉ ghi "Đã tiêm đủ các mũi trong lịch" khi mọi mũi đã tiêm và không còn nhóm nào chưa chọn loại.
+10. Cài đặt của iPhone → Trợ năng → Màn hình & Cỡ chữ → bật "Giảm độ trong suốt", mở app. Kỳ vọng: tranh vẫn hiện; các thẻ thành nền đặc như trước đây. Tắt lại.
+11. iPhone 11 chạy iOS 16.3. Kỳ vọng: tranh có đáy tan vào nền; cuộn Nhật ký thật dài thì icon màu vẫn hiện đủ màu.
+12. Những chỗ đã thấy lạ mắt lúc làm, xem rồi ghi ý vào cột Ghi chú: ở cảnh bé thức, bàn chân em bé nằm dưới mép thẻ; Tiện ích có thẻ "Bồng bế" đứng một mình ở hàng hai; ô của Lớn lên hiện dấu "—" đậm lúc chưa tải, và hai ô cùng hàng cao bằng nhau nên có ô dư khoảng trống; ở Sổ kỷ niệm, cuộn xuống thì không còn nút "Thêm", ô "Ghi chú" ở dạng sửa chỉ có một dòng, thẻ chưa tải được ảnh là khối xám; ở Ban đêm, dòng "Quá hạn" và nút "Xóa ảnh" cùng màu với chữ khác.
+
+Kết quả: Chờ người dùng.
+
+| Máy           | iOS | Kết quả | Ghi chú |
+| ------------- | --- | ------- | ------- |
+| iPhone 11     |     |         |         |
+| iPhone 16     |     |         |         |
+| iPhone 17 Pro |     |         |         |
```

Run: `git diff --stat docs/device-checklist.md | tail -1 && grep -c "^## Bước 44" docs/device-checklist.md`
Expected: `1 file changed, 33 insertions(+), 8 deletions(-)` và `1`. Chưa commit tệp này.

- [x] **Step 2: Ghi kết quả vào các file plan**

Bằng script (không dùng Edit/Write): đánh dấu các checkbox đã làm của file này, và thêm cuối file một mục "Kết quả thực thi" ghi ngày, các commit, số đo cuối, kết quả Step 3 và Step 4 của Task 3, và mọi điều khác với `Expected`.

- [x] **Step 3: Dừng lại và hỏi người dùng**

Báo cho người dùng, bằng tiếng Việt, ba điều rồi chờ trả lời. Không làm bước nào dưới đây khi chưa có lời đồng ý của họ cho đúng bước đó.

1. **Bước M1 là của họ.** Trước khi nhánh lên `main`, họ tự chạy lệnh dưới và xác nhận bảng `photos` có cột `title`. Phiên thực thi không chạy lệnh này:

```bash
bunx supabase db push --linked
```

2. **Commit tài liệu và đưa nhánh lên `main`**, chỉ khi họ đồng ý, và chỉ sau khi họ báo M1 đã xong (push lên `main` là triển khai; chưa có cột `title` thì lưu ảnh có tên và sửa tên sẽ lỗi).

3. **Bước 44 chờ họ làm trên iPhone.** Nói rõ những gì chưa ai xem trên dữ liệu thật: mọi màn mới mới chỉ được xem qua trang fixture; "Bé ngủ", "Bé dậy", thêm kỷ niệm và sửa tên chưa từng ghi thật; màu thanh trạng thái trên iPhone chưa kiểm được trên máy tính.

Khi họ trả lời, ghi câu trả lời vào mục "Kết quả thực thi" của file này trước (bằng script), để file plan không đổi nữa sau khi đã commit. Rồi, nếu họ đồng ý cả hai điều đầu:

```bash
git add docs/device-checklist.md docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-*.md docs/blueprint/art-src
git diff --cached --name-only | wc -l
```

Expected (not run here): `80`, tức 1 spec, 10 file plan, 68 tệp của `docs/blueprint/art-src/` (2 tệp `.py`, 66 tệp `.svg`) và bảng kiểm. (Lúc soạn plan, `git add -n` với đúng các đường dẫn này liệt kê 79 tệp, vì bảng kiểm chưa đổi.) Con số khác 80: dừng, xem `git diff --cached --name-only` có tệp lạ nào như `.DS_Store` hay `__pycache__` không, và hỏi.

```bash
git commit -m "docs: illustrated UI, spec, plans, art sources and step 44 of the device checklist" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
git fetch origin main
git checkout main
git merge --ff-only feat/kim-bun-giao-dien-co-tranh
git push origin main
```

Expected (not run here): `git merge --ff-only` không báo lỗi (lúc soạn plan `main` và `origin/main` cùng ở `e708bea`, là tổ tiên của nhánh; nếu `main` đã đi tiếp thì dừng và hỏi); push thành công. Nhắc họ làm Bước 44.

Nếu họ muốn để nhánh lại, không lên `main`: `docs/device-checklist.md` đang là tệp đã sửa mà chưa commit, và sẽ đi theo lần `git checkout` kế tiếp. Hỏi họ một trong hai: commit tài liệu ngay trên nhánh này mà không push (ba lệnh đầu ở trên), hoặc để nguyên. Làm đúng điều họ chọn và ghi lại.

## Kết quả thực thi

Ngày 2026-12-24, một phiên riêng chạy Task 1 tới Task 4 Step 2. Task 4 Step 3 **chưa chạy**: phiên này không hỏi người dùng, không `git add` tài liệu, không commit tài liệu, không `git fetch`, không đụng `main`, không push, không chạy lệnh `supabase` nào. Phiên đã mở phiên này sẽ hỏi.

### Commit

Nhánh `feat/kim-bun-giao-dien-co-tranh`, từ `0600ce3` lên `38c7af6` (hơn `main` 73 commit), chưa push. Bốn commit, đúng thông điệp của plan:

- `8e6e625` test(growth): the Thêm pill, and the newest value on the chart card
- `09e8f8c` feat(growth): the Thêm pill, and the newest value on the chart card
- `5b4c59e` test(vaccines): the summary card with the progress bar
- `38c7af6` feat(vaccines): the summary card with the progress bar

### Số đo

- Cả 5 patch áp sạch bằng `kb_patch N | git apply --verbose`.
- Task 1 Step 0: `feat/kim-bun-giao-dien-co-tranh`, `0600ce3`, `tsc --noEmit` sạch, `Test Files  244 passed (244)`, `Tests  2532 passed (2532)`. Khớp.
- Task 1 Step 2: tám dòng `×`, `Test Files  3 failed (3)`, `Tests  8 failed | 116 passed (124)`. Khớp. Step 4: `Test Files  3 passed (3)`, `Tests  124 passed (124)`. Khớp.
- Task 2 Step 2: chín dòng `×`, `Error: Cannot find module './VaccineSummaryCard' imported from …/components/vaccines/vaccinesummary.test.tsx`, `Test Files  2 failed (2)`, `Tests  9 failed | 5 passed (14)`. Khớp. Step 4: `Test Files  2 passed (2)`, `Tests  24 passed (24)`, `tsc --noEmit` sạch, `grep NextDoseCard` không in dòng nào. Khớp.
- Task 3 Step 1: `tsc --noEmit` sạch, `Test Files  244 passed (244)`, `Tests  2544 passed (2544)`; `bun run build` thoát 0 (với hai khóa Supabase giả truyền qua biến môi trường), ba dòng cuối là `●  (SSG) …`, `ƒ  (Dynamic) …` và một dòng trống. `git diff --stat e708bea..HEAD -- supabase package.json bun.lock`: `2 files changed, 101 insertions(+)`, hai tệp là `supabase/migrations/20261224000100_photo_title.sql` và `supabase/tests/019_photo_title.test.sql`; `package.json`, `bun.lock` không đổi. `git diff --stat 0600ce3..HEAD -- lib/rules`: `2 files changed, 23 insertions(+)`. Khớp hết.
- Task 3 Step 2: ba trang fixture `123`, `101`, `110` dòng; trang thứ tư 104 dòng; `tsc --noEmit` sạch; cổng 3917 trống trước khi bật máy chủ dev.
- Task 3 Step 5: máy chủ dev (pid 91146, do phiên này bật) đã tắt, cổng 3917 trống; bốn thư mục `app/fixture-…` và `.next/dev/types` đã xóa; `tsc --noEmit` sạch; `git status --short` chỉ còn các dòng `??` của `docs/blueprint/`.
- Task 4 Step 1: `1 file changed, 33 insertions(+), 8 deletions(-)` và `1`. Khớp. `docs/device-checklist.md` đang sửa mà chưa commit.

### Task 3 Step 3 (Claude in Chrome, tab mới trên `http://localhost:3917/fixture-final`, đã đóng)

Cổng không có service worker hay cache cũ (0 đăng ký, 0 cache). Console không có lỗi. Cửa sổ Chrome rộng 2845 px CSS, cột nội dung 448 px.

Một lần chạy sạch của đoạn script (trang đứng ở "Sắp tới", theme đã yên) cho đúng từng chữ của `Expected`: `pill` `["Thêm", "Thêm lần đo"]`; `art` `44,48`; `card` `["28px", "rgb(227, 221, 233)", "16px"]`; bốn trạng thái đúng cả `value`, `edge`, `dose`, `lines`, `bar` (so bằng `JSON.stringify`, bằng nhau).

Hai lần chạy trước đó lệch, đều do cách đo chứ không do code:

- Lần đầu, chạy ngay sau khi tải trang: `edge` ra `rgba(255, 255, 255, 0.14)` ở ba trạng thái và `rgb(255, 197, 107)` ở "Quá hạn", thay cho `rgba(255, 255, 255, 0.45)` và `rgb(127, 74, 0)`. Lý do: Chrome của máy đang ở chế độ tối, app ghi lại theme `dark` ngay sau khi trang nạp xong và đè lên `lavender` mà script vừa đặt (đọc lại thì `data-theme` là `dark`, nền thẻ `rgb(15, 11, 18)`). Mọi giá trị khác của lần này khớp.
- Lần hai, chạy lại nguyên script: mọi `edge` khớp, nhưng `art` ra `44` vì trang còn đứng ở "Thiết lập" từ lần trước (không có nút nên không có icon mũi tiêm).

Nhìn bằng mắt ở 448 px, theme `lavender` ("Sắp tới", "Quá hạn") và `night` ("Quá hạn"): nút "Thêm" màu nhấn ở đầu trang; thẻ biểu đồ mở đầu bằng icon cái cân, tiêu đề màu phụ, số to với đơn vị nhỏ; thẻ tóm tắt có icon mũi tiêm, nhãn in hoa, tên mũi đậm, dòng hẹn, mũi tên, số mũi cỡ to và thanh tiến độ; ở "Quá hạn" viền thẻ và nhãn màu cam, tên mũi dài xuống hai dòng. Đúng như plan tả.

### Task 3 Step 4

- Đo 375 px và 390 px: `{"375":{"width":375,"looked":91,"problems":[]},"390":{"width":390,"looked":91,"problems":[]}}`. Khớp nguyên văn.
- Hai phép thử cố ý gây lỗi: `{"narrow":{"scrolls sideways":63,"sticks out":35,"overlaps":63,"runs off the screen":7},"cut":{"text cut":7}}`. Khớp nguyên văn; cả năm loại lớn hơn 0.
- Nhìn bằng mắt ở 375 px (`iframe`, theme `lavender`): `/fixture-grow` hai ô mỗi hàng, tên, số và dòng phụ nằm gọn trong ô; `/fixture-final` với "Quá hạn", tên mũi xuống ba dòng, mép phải của tên ở 297 px, mũi tên bắt đầu ở 309 px, không đè nhau; `/fixture-home` với "Trễ cữ", "Bú trái" (16–175 px) và "Bú phải" (185–344 px) chia đôi hàng, ba cột của thẻ không đè nhau; `/fixture-memories`, thẻ rộng hết cột, tên dài xuống hai dòng. Đúng như plan tả.

Ảnh chụp nằm trong thư mục ghi chú chung của nhóm phiên (ngoài repo): `plan-f-final-qua-han-lavender-448.png`, `plan-f-final-qua-han-night-448.png`, `plan-f-375-lon-len.png`, `plan-f-375-final-qua-han.png`, `plan-f-375-hom-nay-tre-cu.png`, `plan-f-375-so-ky-niem.png`.

### Khác plan, và điều thấy lạ

- Không `Expected` nào lệch ở lần đo cuối. Hai lần lệch ở Step 3 ghi ở trên.
- Chrome của máy này vẽ thanh cuộn dọc chiếm chỗ (15 px) trong `iframe`: `iframe` rộng 375 px nhưng trang bên trong chỉ rộng 360 px (`clientWidth`), và 390 px thành 375 px. Phép đo vì vậy chặt hơn bề rộng ghi trên nhãn; bề rộng 390 px thật (không thanh cuộn) chưa được đo riêng.
- Log của máy chủ dev ghi vào scratchpad của phiên, không vào `${TMPDIR:-/tmp}`. Máy chủ dev được tắt bằng đúng pid của nó.
- Theme `night`: phần chưa đầy của thanh tiến độ gần như lẫn vào nền thẻ; nhãn "Quá hạn" cùng màu hổ phách với chữ khác (điều sau đã có trong mục 12 của Bước 44).
- Chỉ có ở fixture: thẻ biểu đồ ghi "Cân nặng theo tháng tuổi" với số `74,5 cm` và `45,5 cm` (trang fixture cố ý trộn số); ở `/fixture-home` "Trễ cữ", thẻ ghi "Dự kiến lúc 11:30" cạnh "Cữ bú tiếp 14:07". Không phải dữ liệu của app.
- Nút tròn "N" ở góc dưới trái trong ảnh là công cụ dev của Next, che chữ "Hôm nay" của thanh tab; không có trong bản build.

### Chưa kiểm

- Trang thật với dữ liệu gia đình (cần đăng nhập và cột `photos.title`); Safari, iOS, iPhone; các sheet đang mở ở 375 px; chữ bị che theo chiều dọc ít hơn 4 px. Thuộc Bước 44.
- Bấm thật nút "Thêm" của Tăng trưởng và phần trên của thẻ tóm tắt để mở phiếu (fixture nối chúng vào hàm rỗng; chỉ có unit test).
- Bước M1 (`bunx supabase db push --linked`) là của người dùng, chưa chạy.

### Task 4 Step 3: câu trả lời của người dùng (2026-12-24)

Phiên đã mở phiên thực thi kiểm lại trước khi hỏi: 13 tệp giống hệt bản đã đo lúc soạn plan, `tsc --noEmit` sạch, `Test Files  244 passed (244)`, `Tests  2544 passed (2544)`, không còn trang fixture, cổng 3917 trống.

1. **M1:** người dùng tự chạy `bunx supabase db push --linked` trong terminal của họ. Lệnh in `Applying migration 20261224000100_photo_title.sql...` rồi `Finished supabase db push.`, không báo lỗi. Chưa ai nhìn trực tiếp cột `title` của bảng `photos`; lần lưu kỷ niệm có tên đầu tiên ở Bước 44 là lần kiểm thật.
2. **Commit tài liệu và `main`:** người dùng trả lời "Lên main". Mục này được ghi trước khi commit tài liệu, nên kết quả của `git merge --ff-only` và `git push origin main` không nằm trong file này.
3. **Bước 44:** chờ người dùng làm trên iPhone.
