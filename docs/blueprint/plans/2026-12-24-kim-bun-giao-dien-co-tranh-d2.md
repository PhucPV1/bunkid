# Kim Bun — Giao diện có tranh, plan D2: trang Lớn lên mới và Tiện ích Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Trang Lớn lên có dòng "{tên bé} · {tuổi}" dưới tiêu đề, thẻ Tăng trưởng trên nền màu có icon màu, và bốn ô màu có số thật: số mũi đã tiêm, số mốc đã đạt, số kỷ niệm, và ô Thống kê. "Cần chú ý" và "Khi bé ốm" giữ nguyên. Trang Tiện ích còn ba thẻ, mỗi thẻ một icon màu; trang Ảnh thuộc về tab Lớn lên và nút quay lại của nó về Lớn lên.

**Architecture:** `HealthScreen` vẫn là nơi đọc dữ liệu; nó đọc thêm các mốc đã đạt và danh sách ảnh (cùng truy vấn và bộ nhớ đệm với màn Mốc phát triển và trang Ảnh), đổi chúng thành `TileContent` bằng các hàm của plan D1, và vẽ bốn `GrowTile` theo `HEALTH_TILES`. `NavCard` chỉ còn trang Tiện ích dùng, nên hai prop `live` và `short` của nó bị bỏ.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh`, ngay sau plan D1 (12 commit sau `63e1ff9`). Baseline: `Test Files  241 passed (241)`, `Tests  2478 passed (2478)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; mốc D cắt làm hai; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A, B | A, B | Bộ tranh; icon màu ở mọi chỗ có icon loại ghi. Đã xong. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md`, `…-b.md` |
| C1, C2 | C | Trang Hôm nay có tranh. Đã xong (đầu nhánh `63e1ff9`, gồm cả lần dời ngôi sao). | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-c1.md`, `…-c2.md` |
| D1 | D, nửa đầu | Tab thứ ba tên "Lớn lên"; dòng phụ của đầu trang; các luật và ô màu mà trang Lớn lên mới cần. Trang Lớn lên chưa đổi bố cục. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-d1.md` |
| D2 | D, nửa sau | Trang Lớn lên mới; Tiện ích còn ba thẻ có icon màu; kiểm cuối. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-d2.md` |
| E | E | Sổ kỷ niệm (cần bước thủ công M1 trước khi triển khai). | chưa viết |
| F | F | Tăng trưởng, Tiêm chủng; kiểm cuối, checklist Bước 44, hỏi trước khi lên `main`. | chưa viết |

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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-d2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, các file plan và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Plan F commit chúng khi người dùng đồng ý. Không push trước đó.
- **Tìm icon màu trong test** bằng `artMark(...)` (`components/ui/testTree.ts`, plan B). Hàm `link(html, href)` của `health.test.tsx` cắt từ `href="…"` tới `</a>`, nên lớp CSS của thẻ `<a>` (đứng trước `href`) không nằm trong chuỗi nó trả về.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R40–R48, R109 trên trang; tests T15, T16, phần trang của T19 |
| Task 2 | R33, R34; nhãn nút quay lại của R62 (theo Spec Deviations); phần còn lại của T13 |
| Task 3 | Lượt chạy của T26 cho mốc D; nhìn trang trong trình duyệt |
| Đã xong ở plan A–D1 | R1–R26, R30–R32, R35, R70, R100–R108; T1–T12, T14, T17, T18, phần `TABS` của T13, phần `PageHeader` của T15, phần component của T19, phần của mốc D trong T27 |
| Not in this plan | R60–R69, R110–R113; T20–T23, T28; M1, M8 — plan E |
| Not in this plan | R80–R82, R90–R92; T24, T25; M2–M7, M9–M11; T26 lần cuối — plan F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R43: chữ "Tăng trưởng" màu `text-cat-tummy`. R44: nhãn ô "màu loại" | Cả hai dùng màu `ink` (lớp `text-ink` của thẻ) | Đo khi viết plan C: chữ màu loại trên nền nhạt cùng màu không đạt 4,5:1 ở vài theme (`cat-tummy` 4,08–4,41) | user, 2026-12-24 (hỏi khi viết plan C: "Nhãn ô dùng màu mực") |
| T27: chữ màu `cat-tummy`, `cat-temp`, `cat-diaper`, `cat-feed`, `cat-sleep` trên nền chính màu đó ở 10% đạt 4,5:1 | Test thay bằng: chữ `ink` và `muted` trên nền 10% của năm màu đó, và chữ `warn` trên nền ô Tiêm chủng, ở cả 7 theme. Ô có nền đặc (hàng dưới), nên nền được đo đúng là nền được vẽ. Đo được: `muted` thấp nhất 4,55; `warn` trên `cat-temp` thấp nhất 4,61 | Hệ quả của hàng trên: không còn chữ màu loại trên nền nhạt | user, 2026-12-24 (cùng quyết định) |
| R43: nền `bg-cat-tummy/10`. R44: "nền màu loại ở 10%" | Màu loại ở 10% phủ lên một lớp nền đặc màu trang (`bg-bg` cùng một dải màu `from-cat-…/10 to-cat-…/10`), cho cả thẻ Tăng trưởng và bốn ô. Các đốm màu của nền trang không hiện qua ô | §3.3 đòi chữ đạt 4,5:1. Thẻ và ô không còn là `glass`; nếu để nền trong suốt thì ở chỗ có đốm màu phía sau, người soát plan tính ra chữ `muted` chỉ còn 3,90–4,34 ở năm theme sáng và 3,97 ở Ban đêm, chữ `warn` 3,47 ở theme `light` | gap filled — assistant (người soát plan phát hiện) |
| R44 không nói khoảng cách giữa các hàng trong ô, và giá trị khi không có mũi nào được đếm. R35 không nói khoảng cách của dòng phụ. R44–R46 không nói gì khi mất mạng mà máy còn dữ liệu cũ | Nhãn cách hàng icon 8 px; đơn vị cách giá trị 4 px; các hàng còn lại sát nhau. Hai ô cùng hàng cao bằng nhau. Không có mũi nào được đếm (mọi mũi đều bỏ qua hoặc chưa chọn loại): ô ghi "0/0 mũi". Dòng phụ cách tiêu đề 6 px; dòng phụ rỗng thì không vẽ. Mất mạng mà còn dữ liệu đã lưu: ô hiện số đã biết, như dòng Tiêm chủng hiện nay | Giữ ô gọn trong 140–175 px ở bề rộng 375 px; "0/0" là đúng con số của R70 | gap filled — assistant |
| R62 (mốc E): nút quay lại của trang `/anh` thành `{ href: "/suc-khoe", label: "Lớn lên" }` | Làm ngay ở plan D2, cùng lúc mục Ảnh rời Tiện ích. Phần còn lại của R62 (tiêu đề "Sổ kỷ niệm", nút "Thêm") vẫn thuộc plan E | Không làm thì từ cuối mốc D tới mốc E, nút quay lại của trang Ảnh đưa về Tiện ích, nơi không còn thẻ Ảnh | gap filled — assistant (người soát plan gợi ý) |
| §7.2: M7 chứng minh R31, R41, R44–R48 trên điện thoại | Dời sang plan F, cùng các bước thủ công khác | Cần bản đã triển khai và dữ liệu thật của gia đình | gap filled — assistant |

Hàng 2 đã được làm ở plan D1, cùng lớp nền của hàng 3 và component ô của hàng 1 và 4; các hàng được ghi ở cả hai plan để người duyệt thấy trọn mốc D một lần.

## Contracts with Other Plans

**Consumes** (từ plan D1): `PageHeader` có `subtitle`; `doseProgress`; `TileContent`, `vaccineTile`, `memoryTile`, `STATS_TILE`; `milestoneTile`; `GrowTile({ item, content })`; `HEALTH_TILES`, `GrowTileKey`, `NavItem.art`, `HEALTH_GROWTH.art`. Đã có trên nhánh: `useMilestones(babyId)` (`lib/data/milestones.ts`), `usePhotos(babyId)` (`lib/data/photos.ts`), `MILESTONES` (`lib/content/milestones.ts`), `ageInMonths`, `ageDays`, `formatAgeVi`.

**Produces** (cho plan E và F):

- `lib/nav.ts`: `TOOLS` còn ba mục, mục nào cũng có `art`; `HEALTH_CARDS` và `HEALTH_STATS` không còn; `activeTab("/anh")` là `"health"`.
- `components/ui/NavCard.tsx`: `NavCard({ item })`, không còn prop `live`, `short` và kiểu `LiveLine`.
- `GrowthCard` (xuất từ `components/health/HealthScreen.tsx`) giữ nguyên props `{ latest, status, goal }`.
- `components/photos/PhotosScreen.tsx`: nút quay lại đã là `{ href: "/suc-khoe", label: "Lớn lên" }` (phần đó của R62); plan E làm phần còn lại của R62.
- Việc để lại cho plan F: bước thủ công M7; nhãn của thẻ tóm tắt Tiêm chủng (R90) cũng dùng màu `ink`.

---

### Task 1: Trang Lớn lên mới (spec R40–R48)

**Files:**

- Modify: `components/health/HealthScreen.tsx`
- Test: `components/health/health.test.tsx`

**Interfaces:**

- Consumes: mọi thứ của plan D1; `useMilestones`, `usePhotos`.
- Produces: `HealthScreen({ baby })` và `GrowthCard({ latest, status, goal })` với giao diện mới; không đổi props.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && ls components/health/GrowTile.tsx`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2478 passed (2478)`, và tệp `GrowTile.tsx` của plan D1 có mặt.

- [x] **Step 1: Sửa test (patch 1)**

Tiêu đề mục "Theo dõi" bị bỏ, nên các test đang dùng chuỗi đó làm mốc ("mọi thứ phía trên là Cần chú ý") đổi sang mốc `TRACK`, là một lớp nền của thẻ Tăng trưởng (`from-cat-tummy/10`). Hai hook mới (`useMilestones`, `usePhotos`) được thay bằng vật thế như bốn hook sẵn có. Các test của "Cần chú ý", thẻ Tăng trưởng và cảnh báo tăng trưởng giữ nguyên nội dung: chúng canh giữ R41 và R43.

```diff
diff --git a/components/health/health.test.tsx b/components/health/health.test.tsx
index 58a29b0..0214ef6 100644
--- a/components/health/health.test.tsx
+++ b/components/health/health.test.tsx
@@ -2,4 +2,5 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
+import { artMark } from "@/components/ui/testTree";
+import { MILESTONES as MILESTONE_CONTENT } from "@/lib/content/milestones";
 import {
-  HEALTH_CARDS,
   HEALTH_EMERGENCY,
@@ -7,4 +8,3 @@ import {
   HEALTH_SICK,
-  HEALTH_STATS,
-  TOOLS,
+  HEALTH_TILES,
 } from "@/lib/nav";
@@ -22,2 +22,4 @@ const state = vi.hoisted(() => ({
   logs: {} as Record<string, unknown>,
+  marks: {} as Record<string, unknown>,
+  photos: {} as Record<string, unknown>,
 }));
@@ -27,2 +29,4 @@ const useVaccineDoses = vi.hoisted(() => vi.fn());
 const useStatsLogs = vi.hoisted(() => vi.fn());
+const useMilestones = vi.hoisted(() => vi.fn());
+const usePhotos = vi.hoisted(() => vi.fn());
 // Four doses: one at birth, two at two months (one of them in a group), one late.
@@ -95,2 +99,4 @@ vi.mock("@/lib/data/vaccines", () => ({ useVaccineDoses }));
 vi.mock("@/lib/data/logs", () => ({ useStatsLogs }));
+vi.mock("@/lib/data/milestones", () => ({ useMilestones }));
+vi.mock("@/lib/data/photos", () => ({ usePhotos }));
 
@@ -133,4 +139,7 @@ const TABLES = { wfa: flat(5.5), lhfa: flat(58.5), hcfa: flat(38) };
 const CHOSEN = { dtp_combo: "6in1" };
-const [VACCINE, MILESTONES] = HEALTH_CARDS;
+const [VACCINE, MILESTONES, MEMORIES, STATS] = HEALTH_TILES;
 const LINE = "line-clamp-2 text-[13px] leading-[18px]";
+// Where the growth card starts: everything before it is the header and
+// "Cần chú ý", whose rows link to the same pages as the card and the tiles.
+const TRACK = "from-cat-tummy/10";
 
@@ -167,2 +176,5 @@ function render(
     logs?: unknown;
+    marks?: unknown;
+    photos?: unknown;
+    choices?: Record<string, string>;
   } = {},
@@ -175,2 +187,4 @@ function render(
   state.logs = (query.logs ?? LOADING) as Record<string, unknown>;
+  state.marks = (query.marks ?? LOADING) as Record<string, unknown>;
+  state.photos = (query.photos ?? LOADING) as Record<string, unknown>;
   const baby = {
@@ -180,3 +194,3 @@ function render(
     dob,
-    vaccine_choices: CHOSEN,
+    vaccine_choices: query.choices ?? CHOSEN,
     father_height_cm: null,
@@ -202,2 +216,4 @@ beforeAll(() => {
   useStatsLogs.mockImplementation(() => state.logs);
+  useMilestones.mockImplementation(() => state.marks);
+  usePhotos.mockImplementation(() => state.photos);
   vi.useFakeTimers({ toFake: ["Date"] });
@@ -207,14 +223,22 @@ afterAll(() => vi.useRealTimers());
 
-// Spec 2026-11-25 §3.4.
+// Spec 2026-11-25 §3.4 and 2026-12-24 §5.4.
 describe("HealthScreen", () => {
-  it("has the large title, no back link, and the two sections in order", () => {
+  it("is titled Lớn lên with the baby's name and age under it, and no back link", () => {
     const page = render();
     expect(page).toContain(">Lớn lên</h1>");
+    expect(page).toContain(
+      '<p class="px-1 text-[15px] leading-5 text-muted">Bun · 2 tháng 6 ngày</p>',
+    );
     expect(page).not.toContain("Sức khỏe");
     expect(page).not.toContain(ICON_PATHS.chevronLeft);
+  });
+
+  it("has no Theo dõi title: the growth card, the four tiles, then Khi bé ốm with its four rows", () => {
+    const page = render();
+    expect(page).not.toContain("Theo dõi");
     const order = [
-      "Theo dõi",
       "Tăng trưởng",
       "Tiêm chủng",
-      "Phát triển",
+      "Mốc phát triển",
+      "Sổ kỷ niệm",
       "Thống kê",
@@ -229,12 +253,21 @@ describe("HealthScreen", () => {
     expect([...order].sort((a, b) => a - b)).toEqual(order);
+    // The card and the grid of tiles are 10 px apart, as are the tiles.
+    expect(page).toContain(
+      '<div class="flex flex-col gap-2.5"><a class="flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink bg-bg bg-linear-to-b from-cat-tummy/10 to-cat-tummy/10" href="/tang-truong">',
+    );
+    expect(page).toContain('</a><div class="grid grid-cols-2 gap-2.5"><a ');
+    expect(page.match(/grid grid-cols-2 gap-2\.5/g)).toHaveLength(1);
+    expect(page.match(/min-h-\[140px\]/g)).toHaveLength(4);
   });
 
-  it("links every item with its icon, and none of the Tiện ích pages", () => {
+  it("links every item, with art icons on the card and the tiles and line icons on the rows; none of the Tiện ích pages", () => {
     const page = render();
-    for (const item of [
-      HEALTH_GROWTH,
-      ...HEALTH_CARDS,
-      HEALTH_STATS,
-      ...HEALTH_SICK,
-    ]) {
+    for (const item of [HEALTH_GROWTH, ...HEALTH_TILES]) {
+      expect(page).toContain(`href="${item.href}"`);
+      expect(page).toContain(artMark(item.art!));
+    }
+    expect(
+      page.match(/viewBox="0 0 64 64" width="44" height="44"/g),
+    ).toHaveLength(5);
+    for (const item of HEALTH_SICK) {
       expect(page).toContain(`href="${item.href}"`);
@@ -242,3 +275,15 @@ describe("HealthScreen", () => {
     }
-    for (const item of TOOLS) expect(page).not.toContain(`href="${item.href}"`);
+    for (const href of ["/tien-ich", "/on-trang", "/nhac", "/bong-be"])
+      expect(page).not.toContain(`href="${href}"`);
+  });
+
+  it("has neither the two old cards nor the Thống kê row", () => {
+    const page = render();
+    expect(page).not.toContain("min-h-28");
+    expect(page).not.toContain("min-h-32");
+    expect(page).not.toContain(">Phát triển<");
+    expect(page).not.toContain("Biểu đồ ngủ, bú, tã 7 và 14 ngày");
+    for (const name of ["ruler", "syringe", "star", "chart"] as const)
+      expect(page, name).not.toContain(`d="${ICON_PATHS[name]}"`);
+    expect(page.match(/href="\/thong-ke"/g)).toHaveLength(1);
   });
@@ -254,8 +299,8 @@ describe("HealthScreen", () => {
 
-  it("reads the growth and the vaccine doses of this baby", () => {
-    useGrowth.mockClear();
-    useVaccineDoses.mockClear();
+  it("reads the growth, the vaccine doses, the milestone marks and the photos of this baby", () => {
+    for (const hook of [useGrowth, useVaccineDoses, useMilestones, usePhotos])
+      hook.mockClear();
     render();
-    expect(useGrowth).toHaveBeenCalledExactlyOnceWith("b1");
-    expect(useVaccineDoses).toHaveBeenCalledExactlyOnceWith("b1");
+    for (const hook of [useGrowth, useVaccineDoses, useMilestones, usePhotos])
+      expect(hook).toHaveBeenCalledExactlyOnceWith("b1");
   });
@@ -280,5 +325,3 @@ describe("HealthScreen: Cần chú ý", () => {
     expect(page.indexOf(">Cần chú ý<")).toBeGreaterThan(-1);
-    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(
-      page.indexOf(">Theo dõi<"),
-    );
+    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(TRACK));
     const row = link(page, "/tiem-chung");
@@ -347,5 +390,3 @@ describe("HealthScreen: habits in Cần chú ý", () => {
     const page = render({ logs: loaded(everyDay("sleep", 13 * 60 + 30)) });
-    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(
-      page.indexOf(">Theo dõi<"),
-    );
+    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(TRACK));
     const row = link(page, "/thong-ke");
@@ -381,3 +422,3 @@ describe("HealthScreen: habits in Cần chú ý", () => {
       ">Nằm sấp còn ít<",
-      ">Theo dõi<",
+      TRACK,
     ].map((text) => page.indexOf(text));
@@ -398,5 +439,3 @@ describe("HealthScreen: Đến kỳ đo in Cần chú ý", () => {
     const page = render({ growth: loaded([measure("2026-10-21", 5500)]) });
-    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(
-      page.indexOf(">Theo dõi<"),
-    );
+    expect(page.indexOf(">Cần chú ý<")).toBeLessThan(page.indexOf(TRACK));
     const row = link(page, "/tang-truong");
@@ -437,4 +476,4 @@ describe("HealthScreen: Đến kỳ đo in Cần chú ý", () => {
     });
-    const order = [">Quá hạn: Lao (BCG)<", ">Đến kỳ đo<", ">Theo dõi<"].map(
-      (text) => page.indexOf(text),
+    const order = [">Quá hạn: Lao (BCG)<", ">Đến kỳ đo<", TRACK].map((text) =>
+      page.indexOf(text),
     );
@@ -458,2 +497,23 @@ describe("HealthScreen: the Tăng trưởng card", () => {
 
+  // Spec 2026-12-24 R43: the same card on its tint, with the art icon. The
+  // name stays in ink.
+  it("is a tinted card with an edge and the growth art icon, not glass with a line icon", () => {
+    const page = render({ growth: loaded([measure("2026-11-18", 5500)]) });
+    const from = page.indexOf(TRACK);
+    const card = link(page.slice(from), HEALTH_GROWTH.href);
+    expect(page.slice(page.lastIndexOf("<a ", from), from + TRACK.length)).toBe(
+      '<a class="flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink bg-bg bg-linear-to-b from-cat-tummy/10',
+    );
+    expect(card).toContain(
+      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" class="shrink-0">',
+    );
+    expect(card).toContain(artMark("growth"));
+    expect(card).not.toContain(`d="${ICON_PATHS.ruler}"`);
+    expect(card).not.toContain("size-9");
+    expect(card).toContain(
+      '<span class="text-base font-bold">Tăng trưởng</span>',
+    );
+    expect(card).not.toContain("text-cat-tummy");
+  });
+
   it("shows the day of the newest measurement and the newest value of each indicator", () => {
@@ -484,3 +544,3 @@ describe("HealthScreen: the Tăng trưởng card", () => {
     // The card itself, not a row of "Cần chú ý" that also opens Tăng trưởng.
-    return link(page.slice(page.indexOf(">Theo dõi<")), HEALTH_GROWTH.href);
+    return link(page.slice(page.indexOf(TRACK)), HEALTH_GROWTH.href);
   };
@@ -537,5 +597,5 @@ describe("HealthScreen: growth alerts", () => {
   const CHIP = "font-semibold whitespace-nowrap";
-  // The card sits below "Theo dõi"; an alert row above it links to the same page.
+  // The card sits below "Cần chú ý"; an alert row above it links to the same page.
   const growthCard = (page: string) =>
-    link(page.slice(page.indexOf(">Theo dõi<")), HEALTH_GROWTH.href);
+    link(page.slice(page.indexOf(TRACK)), HEALTH_GROWTH.href);
   const growthRow = (page: string) => {
@@ -543,3 +603,3 @@ describe("HealthScreen: growth alerts", () => {
       page.indexOf(">Cần chú ý<"),
-      page.indexOf(">Theo dõi<"),
+      page.indexOf(TRACK),
     );
@@ -691,37 +751,110 @@ describe("HealthScreen: growth alerts", () => {
 
-describe("HealthScreen: the Tiêm chủng and Phát triển cards", () => {
-  it("are short cards in a two-column grid", () => {
-    const page = render();
-    expect(page).toContain("grid grid-cols-2 gap-2.5");
-    expect(page.match(/min-h-28/g)).toHaveLength(2);
-    expect(page).not.toContain("min-h-32");
+// Spec 2026-12-24 R44–R47, R109.
+describe("HealthScreen: the four tiles", () => {
+  const VALUE = '<span class="text-[28px] leading-8 font-bold tabular-nums">';
+  const UNIT = '<span class="ml-1 text-[15px] font-semibold text-muted">';
+  // The tile itself, not a row of "Cần chú ý" that opens the same page.
+  const tile = (page: string, href: string) =>
+    link(page.slice(page.indexOf(TRACK)), href);
+  const note = (text: string, warn = false) =>
+    `<span class="${LINE} ${warn ? "font-semibold text-warn" : "text-muted"}">${text}</span>`;
+  const group2 = MILESTONE_CONTENT.groups.find((g) => g.months === 2)!;
+
+  it.each([
+    ["loading", LOADING],
+    ["offline", OFFLINE],
+    ["after an error", FAILED],
+  ])("%s: three tiles show a dash, no unit and their description", (_, q) => {
+    const page = render({ doses: q, marks: q, photos: q });
+    for (const [item, text] of [
+      [VACCINE, "Mũi tiếp theo và lịch đã tiêm"],
+      [MILESTONES, "Các mốc theo tháng tuổi"],
+      [MEMORIES, "Ảnh và kỷ niệm của bé"],
+    ] as const) {
+      const html = tile(page, item.href);
+      expect(html, item.label).toContain(`${VALUE}—</span>`);
+      expect(html, item.label).toContain(note(text));
+    }
   });
 
-  it("Tiêm chủng overdue: Quá hạn and the dose name in warn", () => {
-    const card = link(
-      render({ doses: loaded([]) }).split(">Theo dõi<")[1],
+  it("Tiêm chủng overdue: given over counted doses, Quá hạn and the dose name in warn", () => {
+    const html = tile(render({ doses: loaded([]) }), VACCINE.href);
+    expect(html).toContain(`${VALUE}0/4${UNIT}mũi</span></span>`);
+    expect(html).toContain(note("Quá hạn: Lao (BCG)", true));
+  });
+
+  it("Tiêm chủng not overdue: the due day first, then the dose name", () => {
+    const html = tile(
+      render({ doses: loaded([done("bcg"), done("hexa"), done("pcv")]) }),
       VACCINE.href,
     );
-    expect(card).toContain(
-      `<span class="${LINE} font-semibold text-warn">Quá hạn: Lao (BCG)</span>`,
+    expect(html).toContain(`${VALUE}3/4${UNIT}mũi</span></span>`);
+    expect(html).toContain(note("14/06 · Sởi mũi 1"));
+  });
+
+  it("Tiêm chủng with every dose given: the description again", () => {
+    const html = tile(
+      render({
+        doses: loaded([done("bcg"), done("hexa"), done("pcv"), done("mmr")]),
+      }),
+      VACCINE.href,
     );
+    expect(html).toContain(`${VALUE}4/4${UNIT}mũi</span></span>`);
+    expect(html).toContain(note("Mũi tiếp theo và lịch đã tiêm"));
   });
 
-  it("Tiêm chủng not overdue: the due day first, then the dose name", () => {
-    const page = render({
-      doses: loaded([done("bcg"), done("hexa"), done("pcv")]),
-    });
-    expect(link(page, VACCINE.href)).toContain(
-      `<span class="${LINE} text-muted">14/06 · Sởi mũi 1</span>`,
+  it("Tiêm chủng with no series chosen: the group's dose is not counted", () => {
+    const html = tile(
+      render({ doses: loaded([done("bcg")]), choices: {} }),
+      VACCINE.href,
     );
+    expect(html).toContain(`${VALUE}1/3${UNIT}mũi</span></span>`);
   });
 
-  it("Phát triển and Thống kê keep their descriptions", () => {
-    const page = render({ doses: loaded([]) });
-    expect(link(page, MILESTONES.href)).toContain(
-      `>${MILESTONES.detail}</span>`,
+  it("Mốc phát triển: the marks of the baby's month group", () => {
+    const total = group2.items.length;
+    const none = tile(render({ marks: loaded([]) }), MILESTONES.href);
+    expect(none).toContain(`${VALUE}0/${total}</span>`);
+    expect(none).toContain(note("Mốc 2 tháng"));
+    const one = tile(
+      render({
+        marks: loaded([{ milestone_code: group2.items[0].code }]),
+      }),
+      MILESTONES.href,
     );
-    expect(link(page, HEALTH_STATS.href)).toContain(
-      `>${HEALTH_STATS.detail}</span>`,
+    expect(one).toContain(`${VALUE}1/${total}</span>`);
+  });
+
+  it("Mốc phát triển for a baby younger than the first group: a dash", () => {
+    const html = tile(
+      render({ marks: loaded([]) }, "2026-10-26"),
+      MILESTONES.href,
+    );
+    expect(html).toContain(`${VALUE}—</span>`);
+    expect(html).toContain(note("Các mốc theo tháng tuổi"));
+  });
+
+  it("Sổ kỷ niệm: the number of photos and the newest day, or an invitation", () => {
+    const empty = tile(render({ photos: loaded([]) }), MEMORIES.href);
+    expect(empty).toContain(`${VALUE}0</span>`);
+    expect(empty).toContain(note("Chạm để thêm"));
+    const two = tile(
+      render({
+        photos: loaded([
+          { taken_on: "2026-11-18" },
+          { taken_on: "2026-11-02" },
+        ]),
+      }),
+      MEMORIES.href,
     );
+    expect(two).toContain(`${VALUE}2</span>`);
+    expect(two).toContain(note("Mới nhất 18/11"));
+  });
+
+  it("Thống kê: fixed words, whatever has loaded", () => {
+    for (const page of [render(), render({ logs: loaded([]) })]) {
+      const html = tile(page, STATS.href);
+      expect(html).toContain(`${VALUE}14${UNIT}ngày</span></span>`);
+      expect(html).toContain(note("Ngủ, bú, tã"));
+    }
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/health/health.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 37 dòng `×`, `Test Files  1 failed (1)`, `Tests  37 failed | 23 passed (60)`.

```bash
git add components/health/health.test.tsx
git commit -m "test(health): Lớn lên with the tinted growth card and four tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `HealthScreen.tsx` (patch 2)**

Thẻ Tăng trưởng giữ mọi nội dung và điều kiện; chỉ đổi nền (lấy từ `CATEGORY_TINT`, nền đặc như các ô), viền và ô icon (R43). Lịch tiêm được dựng một lần (`schedule`) rồi dùng cho cả dòng "Cần chú ý" và ô Tiêm chủng. Ô Sổ kỷ niệm đếm đúng danh sách mà trang Ảnh hiện (`usePhotos` đã bỏ ảnh của lần khám). Sau bước này trang Tiện ích vẫn còn thẻ Ảnh cho tới Task 2.

```diff
diff --git a/components/health/HealthScreen.tsx b/components/health/HealthScreen.tsx
index 05b29c0..0729bd0 100644
--- a/components/health/HealthScreen.tsx
+++ b/components/health/HealthScreen.tsx
@@ -3,7 +3,8 @@
 import Link from "next/link";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Icon } from "@/components/ui/Icon";
 import { ListGroup, ListRow } from "@/components/ui/ListGroup";
-import { type LiveLine, NavCard } from "@/components/ui/NavCard";
 import { PageHeader } from "@/components/ui/PageHeader";
 import { StatusChip } from "@/components/ui/StatusChip";
+import { MILESTONES } from "@/lib/content/milestones";
 import { VACCINES } from "@/lib/content/vaccines";
@@ -12,5 +13,7 @@ import { useGrowth, useWhoTable } from "@/lib/data/growth";
 import { useStatsLogs } from "@/lib/data/logs";
+import { useMilestones } from "@/lib/data/milestones";
+import { usePhotos } from "@/lib/data/photos";
 import { useVaccineDoses } from "@/lib/data/vaccines";
 import {
-  HEALTH_CARDS,
+  type GrowTileKey,
   HEALTH_EMERGENCY,
@@ -18,3 +21,3 @@ import {
   HEALTH_SICK,
-  HEALTH_STATS,
+  HEALTH_TILES,
 } from "@/lib/nav";
@@ -28,3 +31,8 @@ import {
 } from "@/lib/rules/growthAlerts";
-import { vaccineCardText } from "@/lib/rules/exploreCards";
+import {
+  memoryTile,
+  STATS_TILE,
+  type TileContent,
+  vaccineTile,
+} from "@/lib/rules/exploreCards";
 import {
@@ -38,3 +46,4 @@ import { goalLine } from "@/lib/rules/heightView";
 import { latestDay, nextMeasureDue } from "@/lib/rules/measureSchedule";
-import { vnDateString } from "@/lib/rules/time";
+import { ageInMonths, milestoneTile } from "@/lib/rules/milestones";
+import { ageDays, formatAgeVi, vnDateString } from "@/lib/rules/time";
 import { parseChoices, toDoseRecords } from "@/lib/rules/vaccineForm";
@@ -42,4 +51,5 @@ import { buildSchedule, nextDose } from "@/lib/rules/vaccines";
 import type { Baby } from "@/lib/supabase/rows";
-import { CATEGORY_CHIP } from "@/lib/ui/categories";
+import { CATEGORY_TINT } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
+import { GrowTile } from "./GrowTile";
 
@@ -72,3 +82,5 @@ function growthCells(latest: LatestGrowth): [title: string, value: string][] {
 
-// Exported for the temporary fixture pages of the browser checks.
+// Spec 2026-12-24 R43: everything the card showed before, on the tint of its
+// category with the art icon. Exported for the temporary fixture pages of the
+// browser checks.
 export function GrowthCard({
@@ -88,13 +100,9 @@ export function GrowthCard({
       href={HEALTH_GROWTH.href}
-      className="glass flex flex-col gap-3.5 rounded-[26px] p-4 text-ink"
+      className={cx(
+        "flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink",
+        CATEGORY_TINT[HEALTH_GROWTH.color],
+      )}
     >
       <span className="flex items-center gap-3">
-        <span
-          className={cx(
-            "flex size-9 shrink-0 items-center justify-center rounded-full",
-            CATEGORY_CHIP[HEALTH_GROWTH.color],
-          )}
-        >
-          <Icon name={HEALTH_GROWTH.icon} size={18} strokeWidth={2.2} />
-        </span>
+        <ArtIcon name="growth" size={44} className="shrink-0" />
         <span className="flex min-w-0 flex-1 flex-col">
@@ -170,2 +178,4 @@ export function HealthScreen({ baby }: { baby: Baby }) {
   const doses = useVaccineDoses(baby.id);
+  const marks = useMilestones(baby.id);
+  const photos = usePhotos(baby.id);
   const now = new Date();
@@ -179,13 +189,12 @@ export function HealthScreen({ baby }: { baby: Baby }) {
   // No data yet (loading, offline, error): no row and the static description.
-  const next = doses.data
-    ? nextDose(
-        buildSchedule({
-          doses: VACCINES.doses,
-          choices: parseChoices(baby.vaccine_choices),
-          dob: baby.dob,
-          records: toDoseRecords(doses.data),
-          today,
-        }),
-      )
+  const schedule = doses.data
+    ? buildSchedule({
+        doses: VACCINES.doses,
+        choices: parseChoices(baby.vaccine_choices),
+        dob: baby.dob,
+        records: toDoseRecords(doses.data),
+        today,
+      })
     : null;
+  const next = schedule ? nextDose(schedule) : null;
   const sex = whoSex(baby.sex);
@@ -253,7 +262,13 @@ export function HealthScreen({ baby }: { baby: Baby }) {
   });
-  const live: Partial<Record<string, LiveLine>> = {
-    "/tiem-chung": {
-      text: vaccineCardText(next),
-      warn: next?.state === "overdue",
-    },
+  // Spec 2026-12-24 R44–R47: what each tile says.
+  const tiles: Record<GrowTileKey, TileContent> = {
+    vaccine: vaccineTile(schedule),
+    milestones: milestoneTile(
+      MILESTONES.groups,
+      ageInMonths(ageDays(baby.dob, now)),
+      new Set((marks.data ?? []).map((mark) => mark.milestone_code)),
+      marks.data !== undefined,
+    ),
+    memories: memoryTile(photos.data),
+    stats: STATS_TILE,
   };
@@ -262,3 +277,6 @@ export function HealthScreen({ baby }: { baby: Baby }) {
     <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
-      <PageHeader title="Lớn lên" />
+      <PageHeader
+        title="Lớn lên"
+        subtitle={`${baby.name} · ${formatAgeVi(baby.dob, now)}`}
+      />
 
@@ -266,4 +284,3 @@ export function HealthScreen({ baby }: { baby: Baby }) {
 
-      <section className="flex flex-col gap-2.5">
-        <SectionTitle>Theo dõi</SectionTitle>
+      <div className="flex flex-col gap-2.5">
         <GrowthCard
@@ -274,16 +291,7 @@ export function HealthScreen({ baby }: { baby: Baby }) {
         <div className="grid grid-cols-2 gap-2.5">
-          {HEALTH_CARDS.map((item) => (
-            <NavCard key={item.href} item={item} live={live[item.href]} short />
+          {HEALTH_TILES.map((item) => (
+            <GrowTile key={item.key} item={item} content={tiles[item.key]} />
           ))}
         </div>
-        <ListGroup>
-          <ListRow
-            label={HEALTH_STATS.label}
-            detail={HEALTH_STATS.detail}
-            icon={HEALTH_STATS.icon}
-            iconColor={HEALTH_STATS.color}
-            href={HEALTH_STATS.href}
-          />
-        </ListGroup>
-      </section>
+      </div>
 
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/health/health.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  1 passed (1)`, `Tests  60 passed (60)`, `tsc --noEmit` không in lỗi.

```bash
git add components/health/HealthScreen.tsx
git commit -m "feat(health): Lớn lên with the tinted growth card and four tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Tiện ích còn ba thẻ có icon màu; trang Ảnh thuộc tab Lớn lên (spec R33, R34, nhãn của R62)

**Files:**

- Modify: `lib/nav.ts`, `components/ui/NavCard.tsx`, `components/photos/PhotosScreen.tsx`
- Test: `lib/nav.test.ts`, `components/ui/navcard.test.tsx`, `components/tools/tools.test.tsx`, `components/nav/backlinks.test.tsx`, `components/photos/photos.test.tsx`

**Interfaces:**

- Consumes: `NavItem.art`, `HEALTH_TILES` (plan D1); `ArtIcon`.
- Produces: `TOOLS` (ba mục có `art`); `NavCard({ item })`; `lib/nav.ts` không còn `HEALTH_CARDS`, `HEALTH_STATS`.

- [x] **Step 1: Kiểm không còn nơi nào dùng hai mục cũ và hai prop cũ**

Run: `grep -rnE "HEALTH_CARDS|HEALTH_STATS|LiveLine|<NavCard[^>]*(live|short)" --include="*.ts" --include="*.tsx" app components lib | grep -vE "^lib/nav\.(test\.)?ts|^components/ui/(NavCard|navcard\.test)\.tsx|^components/tools/tools\.test\.tsx"`
Expected: không in dòng nào (sau Task 1, `HealthScreen` không còn dùng chúng).

- [x] **Step 2: Sửa test (patch 3)**

```diff
diff --git a/components/nav/backlinks.test.tsx b/components/nav/backlinks.test.tsx
index 76c3d76..bcc20a9 100644
--- a/components/nav/backlinks.test.tsx
+++ b/components/nav/backlinks.test.tsx
@@ -16,2 +16,4 @@ const HEALTH = [
   "components/report/ReportScreen.tsx",
+  // Spec 2026-12-24 R33, R62: the photos belong to Lớn lên.
+  "components/photos/PhotosScreen.tsx",
 ];
@@ -20,3 +22,2 @@ const TOOLS = [
   "components/music/MusicScreen.tsx",
-  "components/photos/PhotosScreen.tsx",
   "components/holding/HoldingScreen.tsx",
diff --git a/components/photos/photos.test.tsx b/components/photos/photos.test.tsx
index 29b9c09..dc4de07 100644
--- a/components/photos/photos.test.tsx
+++ b/components/photos/photos.test.tsx
@@ -23,3 +23,5 @@ describe("PhotosScreen", () => {
     const html = wrap(<PhotosScreen baby={baby} userId="u1" isOwner />);
-    expect(html).toContain('href="/tien-ich"');
+    // Spec 2026-12-24 R33, R62: the photos belong to Lớn lên.
+    expect(html).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
+    expect(html).not.toContain('href="/tien-ich"');
     expect(html).toContain(">Ảnh của bé</h1>");
diff --git a/components/tools/tools.test.tsx b/components/tools/tools.test.tsx
index 82f1dfb..53ed366 100644
--- a/components/tools/tools.test.tsx
+++ b/components/tools/tools.test.tsx
@@ -2,3 +2,4 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it } from "vitest";
-import { HEALTH_CARDS, HEALTH_SICK, TOOLS } from "@/lib/nav";
+import { artMark } from "@/components/ui/testTree";
+import { HEALTH_SICK, HEALTH_TILES, TOOLS } from "@/lib/nav";
 import { ICON_PATHS } from "@/lib/ui/icons";
@@ -6,3 +7,3 @@ import { ToolsScreen } from "./ToolsScreen";
 
-// Spec 2026-11-25 §3.5.
+// Spec 2026-11-25 §3.5 and 2026-12-24 R33, R34.
 describe("ToolsScreen", () => {
@@ -15,5 +16,5 @@ describe("ToolsScreen", () => {
 
-  it("is one two-column grid of four tall cards, in spec order", () => {
+  it("is one two-column grid of three tall cards, in spec order", () => {
     expect(html.match(/grid grid-cols-2 gap-2\.5/g)).toHaveLength(1);
-    expect(html.match(/min-h-32/g)).toHaveLength(4);
+    expect(html.match(/min-h-32/g)).toHaveLength(3);
     const order = TOOLS.map((item) => html.indexOf(`href="${item.href}"`));
@@ -23,5 +24,6 @@ describe("ToolsScreen", () => {
 
-  it("each card has its icon, name and description", () => {
+  it("each card has its art icon, name and description, and no line icon", () => {
     for (const item of TOOLS) {
-      expect(html).toContain(`d="${ICON_PATHS[item.icon]}"`);
+      expect(html).toContain(artMark(item.art!));
+      expect(html).not.toContain(`d="${ICON_PATHS[item.icon]}"`);
       expect(html).toContain(`>${item.label}</span>`);
@@ -29,7 +31,12 @@ describe("ToolsScreen", () => {
     }
+    expect(
+      html.match(/viewBox="0 0 64 64" width="44" height="44"/g),
+    ).toHaveLength(3);
   });
 
-  it("links none of the Sức khỏe pages", () => {
-    for (const item of [...HEALTH_CARDS, ...HEALTH_SICK])
+  it("links none of the Lớn lên pages, the photos among them", () => {
+    for (const item of [...HEALTH_TILES, ...HEALTH_SICK])
       expect(html).not.toContain(`href="${item.href}"`);
+    expect(html).not.toContain('href="/anh"');
+    expect(html).not.toContain(">Ảnh<");
   });
diff --git a/components/ui/navcard.test.tsx b/components/ui/navcard.test.tsx
index 247599c..e594432 100644
--- a/components/ui/navcard.test.tsx
+++ b/components/ui/navcard.test.tsx
@@ -2,20 +2,25 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it } from "vitest";
-import { HEALTH_CARDS, TOOLS } from "@/lib/nav";
+import { type NavItem, TOOLS } from "@/lib/nav";
 import { ICON_PATHS } from "@/lib/ui/icons";
 import { NavCard } from "./NavCard";
+import { artMark } from "./testTree";
 
-const [VACCINE] = HEALTH_CARDS;
 const LINE = "line-clamp-2 text-[13px] leading-[18px]";
+const ROUND = "flex size-9 items-center justify-center rounded-full";
+// A card with a line icon: none of the app's own cards is one any more.
+const PLAIN: NavItem = {
+  label: "Ghi chú",
+  href: "/ghi-chu",
+  icon: "doc",
+  color: "cat-med",
+  detail: "Một dòng mô tả",
+};
 
-// Spec 2026-11-25 §3.4 and §3.5.
+// Spec 2026-11-25 §3.5 and 2026-12-24 R34.
 describe("NavCard", () => {
-  it("is a glass link with a tinted round icon, the name and the description", () => {
+  it("is a glass link, 128 px tall at least, with the name and the description", () => {
     const html = renderToStaticMarkup(<NavCard item={TOOLS[0]} />);
     expect(html).toContain(
-      '<a class="glass flex flex-col gap-1.5 rounded-[26px] p-4 text-ink min-h-32" href="/on-trang">',
+      '<a class="glass flex min-h-32 flex-col gap-1.5 rounded-[26px] p-4 text-ink" href="/on-trang">',
     );
-    expect(html).toContain(
-      "flex size-9 items-center justify-center rounded-full bg-cat-sleep/15 text-cat-sleep",
-    );
-    expect(html).toContain(`d="${ICON_PATHS.wave}"`);
     expect(html).toContain('<span class="text-base font-bold">Ồn trắng</span>');
@@ -26,33 +31,29 @@ describe("NavCard", () => {
 
-  it("short cards are 112 px tall at least", () => {
-    const html = renderToStaticMarkup(<NavCard item={VACCINE} short />);
-    expect(html).toContain("p-4 text-ink min-h-28");
-    expect(html).not.toContain("min-h-32");
-  });
-
-  it("a live line replaces the description", () => {
-    const html = renderToStaticMarkup(
-      <NavCard item={VACCINE} live={{ text: "10/12 · Sởi", warn: false }} />,
-    );
+  it("an item with an art icon draws it at 44 px, with no tinted round icon", () => {
+    const html = renderToStaticMarkup(<NavCard item={TOOLS[0]} />);
     expect(html).toContain(
-      `<span class="${LINE} text-muted">10/12 · Sởi</span>`,
+      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">',
     );
-    expect(html).not.toContain(VACCINE.detail);
+    expect(html).toContain(artMark("noise"));
+    expect(html).not.toContain(ROUND);
+    expect(html).not.toContain("size-9");
+    expect(html).not.toContain(`d="${ICON_PATHS.wave}"`);
   });
 
-  it("a warning live line is semibold in the warn colour", () => {
-    const html = renderToStaticMarkup(
-      <NavCard item={VACCINE} live={{ text: "Quá hạn: Sởi", warn: true }} />,
-    );
-    expect(html).toContain(
-      `<span class="${LINE} font-semibold text-warn">Quá hạn: Sởi</span>`,
-    );
+  it("each card of Tiện ích draws its own art icon", () => {
+    for (const item of TOOLS) {
+      const html = renderToStaticMarkup(<NavCard item={item} />);
+      expect(html.match(/<svg /g), item.label).toHaveLength(1);
+      expect(html, item.label).toContain(artMark(item.art!));
+    }
   });
 
-  it("a live line with no text yet keeps the description", () => {
-    const html = renderToStaticMarkup(
-      <NavCard item={VACCINE} live={{ text: null, warn: false }} />,
-    );
+  it("an item without an art icon keeps the tinted round line icon", () => {
+    const html = renderToStaticMarkup(<NavCard item={PLAIN} />);
+    expect(html).toContain(`${ROUND} bg-cat-med/15 text-cat-med`);
+    expect(html).toContain(`d="${ICON_PATHS.doc}"`);
+    expect(html).not.toContain('viewBox="0 0 64 64"');
+    expect(html).toContain('<span class="text-base font-bold">Ghi chú</span>');
     expect(html).toContain(
-      `<span class="${LINE} text-muted">${VACCINE.detail}</span>`,
+      `<span class="${LINE} text-muted">Một dòng mô tả</span>`,
     );
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index 7f5b201..ee2cd83 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -7,4 +7,3 @@ const HEALTH_PAGES = [
   nav.HEALTH_GROWTH,
-  ...nav.HEALTH_CARDS,
-  nav.HEALTH_STATS,
+  ...nav.HEALTH_TILES,
   ...nav.HEALTH_SICK,
@@ -31,3 +30,3 @@ describe("nav", () => {
 
-  it("Sức khỏe lights up on its page, its sub-pages and the two old addresses", () => {
+  it("Lớn lên lights up on its page, its sub-pages and the two old addresses", () => {
     for (const path of [
@@ -48,2 +47,3 @@ describe("nav", () => {
       "/phat-trien",
+      "/anh",
       "/thong-ke",
@@ -56,3 +56,10 @@ describe("nav", () => {
 
-  it("Tiện ích lights up on its page and its four sub-pages", () => {
+  // Spec 2026-12-24 R33: the photos moved from Tiện ích to Lớn lên.
+  it("the photos page lights up Lớn lên, with its sub-paths", () => {
+    expect(activeTab("/anh")).toBe("health");
+    expect(activeTab("/anh/x")).toBe("health");
+    expect(activeTab("/anh-cu")).toBeNull();
+  });
+
+  it("Tiện ích lights up on its page and its three sub-pages", () => {
     for (const path of ["/tien-ich", ...nav.TOOLS.map((item) => item.href)])
@@ -62,3 +69,2 @@ describe("nav", () => {
       "/nhac",
-      "/anh",
       "/bong-be",
@@ -98,3 +104,3 @@ describe("showsTabTimer (spec 2026-11-19 §4)", () => {
 // Spec 2026-11-25 §3.4 and §3.5.
-describe("Sức khỏe and Tiện ích items", () => {
+describe("Lớn lên and Tiện ích items", () => {
   const brief = (i: nav.NavItem) => [
@@ -107,3 +113,3 @@ describe("Sức khỏe and Tiện ích items", () => {
 
-  it("Sức khỏe: the growth card, two cards, the stats row and three sick-day rows", () => {
+  it("Lớn lên: the emergency card, the growth card and four sick-day rows", () => {
     expect(nav.HEALTH_EMERGENCY).toEqual({
@@ -120,24 +126,11 @@ describe("Sức khỏe and Tiện ích items", () => {
     ]);
-    expect(nav.HEALTH_CARDS.map(brief)).toEqual([
-      [
-        "Tiêm chủng",
-        "/tiem-chung",
-        "syringe",
-        "cat-temp",
-        "Mũi tiếp theo và lịch đã tiêm",
-      ],
-      [
-        "Phát triển",
-        "/phat-trien",
-        "star",
-        "cat-diaper",
-        "Các mốc theo tháng tuổi",
-      ],
-    ]);
-    expect(brief(nav.HEALTH_STATS)).toEqual([
-      "Thống kê",
-      "/thong-ke",
-      "chart",
-      "cat-sleep",
-      "Biểu đồ ngủ, bú, tã 7 và 14 ngày",
+    // The two cards and the stats row they replace are gone.
+    expect(Object.keys(nav)).not.toContain("HEALTH_CARDS");
+    expect(Object.keys(nav)).not.toContain("HEALTH_STATS");
+    // No sick-day row has an art icon (spec 2026-12-24 Non-Goals: list rows).
+    expect(nav.HEALTH_SICK.map((item) => item.art)).toEqual([
+      undefined,
+      undefined,
+      undefined,
+      undefined,
     ]);
@@ -210,3 +203,4 @@ describe("Sức khỏe and Tiện ích items", () => {
 
-  it("Tiện ích: four cards with a one-line description each", () => {
+  // Spec 2026-12-24 R33, R34: no photos card; every card has its art icon.
+  it("Tiện ích: three cards with a one-line description and an art icon each", () => {
     expect(nav.TOOLS.map(brief)).toEqual([
@@ -220,5 +214,9 @@ describe("Sức khỏe and Tiện ích items", () => {
       ["Nhạc", "/nhac", "music", "cat-feed", "Danh sách nhạc cho bé"],
-      ["Ảnh", "/anh", "image", "cat-diaper", "Ảnh của bé"],
       ["Bồng bế", "/bong-be", "hands", "cat-tummy", "Tư thế bế, ợ hơi, cho bú"],
     ]);
+    expect(nav.TOOLS.map((item) => item.art)).toEqual([
+      "noise",
+      "music",
+      "holding",
+    ]);
   });
```

- [x] **Step 3: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/nav.test.ts components/ui/navcard.test.tsx components/tools/tools.test.tsx components/nav/backlinks.test.tsx components/photos/photos.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 13 dòng `×`, `Test Files  5 failed (5)`, `Tests  13 failed | 24 passed (37)`.

```bash
git add lib/nav.test.ts components/ui/navcard.test.tsx components/tools/tools.test.tsx components/nav/backlinks.test.tsx components/photos/photos.test.tsx
git commit -m "test(tools): three cards with art icons; the photos belong to Lớn lên" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Sửa `lib/nav.ts`, `NavCard.tsx` và nút quay lại của trang Ảnh (patch 4)**

`/anh` vào nhóm tiền tố của tab Lớn lên qua `HEALTH_TILES` (ô Sổ kỷ niệm), và rời nhóm của Tiện ích khi mục Ảnh bị bỏ khỏi `TOOLS`. Mục không có `art` vẫn vẽ ô tròn 36 px như cũ; không mục nào của app còn như thế, nên test dùng một mục mẫu. Trang Ảnh chỉ đổi nút quay lại; tiêu đề và nội dung của nó là việc của plan E.

```diff
diff --git a/components/photos/PhotosScreen.tsx b/components/photos/PhotosScreen.tsx
index 676e322..229303e 100644
--- a/components/photos/PhotosScreen.tsx
+++ b/components/photos/PhotosScreen.tsx
@@ -63,3 +63,3 @@ export function PhotosScreen({
         title="Ảnh của bé"
-        back={{ href: "/tien-ich", label: "Tiện ích" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
       />
diff --git a/components/ui/NavCard.tsx b/components/ui/NavCard.tsx
index 1eb1b46..bee12a4 100644
--- a/components/ui/NavCard.tsx
+++ b/components/ui/NavCard.tsx
@@ -4,18 +4,8 @@ import { CATEGORY_CHIP } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
+import { ArtIcon } from "./ArtIcon";
 import { Icon } from "./Icon";
 
-// The line a card shows from live data. `text: null` means there is nothing
-// to show yet, so the card keeps its description.
-export type LiveLine = { text: string | null; warn: boolean };
-
-// Spec 2026-11-25 §3.4 and §3.5: a card of the Sức khỏe and Tiện ích pages.
-export function NavCard({
-  item,
-  live,
-  short = false,
-}: {
-  item: NavItem;
-  live?: LiveLine;
-  short?: boolean;
-}) {
+// Spec 2026-11-25 §3.5: a card of the Tiện ích page. Spec 2026-12-24 R34: an
+// item with an art icon draws it, at 44 px, in place of the tinted round icon.
+export function NavCard({ item }: { item: NavItem }) {
   return (
@@ -23,23 +13,19 @@ export function NavCard({
       href={item.href}
-      className={cx(
-        "glass flex flex-col gap-1.5 rounded-[26px] p-4 text-ink",
-        short ? "min-h-28" : "min-h-32",
-      )}
+      className="glass flex min-h-32 flex-col gap-1.5 rounded-[26px] p-4 text-ink"
     >
-      <span
-        className={cx(
-          "flex size-9 items-center justify-center rounded-full",
-          CATEGORY_CHIP[item.color],
-        )}
-      >
-        <Icon name={item.icon} size={18} strokeWidth={2.2} />
-      </span>
+      {item.art ? (
+        <ArtIcon name={item.art} size={44} />
+      ) : (
+        <span
+          className={cx(
+            "flex size-9 items-center justify-center rounded-full",
+            CATEGORY_CHIP[item.color],
+          )}
+        >
+          <Icon name={item.icon} size={18} strokeWidth={2.2} />
+        </span>
+      )}
       <span className="text-base font-bold">{item.label}</span>
-      <span
-        className={cx(
-          "line-clamp-2 text-[13px] leading-[18px]",
-          live?.warn ? "font-semibold text-warn" : "text-muted",
-        )}
-      >
-        {live?.text ?? item.detail}
+      <span className="line-clamp-2 text-[13px] leading-[18px] text-muted">
+        {item.detail}
       </span>
diff --git a/lib/nav.ts b/lib/nav.ts
index 82bcb38..14b1e09 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -42,27 +42,2 @@ export const HEALTH_GROWTH: NavItem = {
 
-export const HEALTH_CARDS: NavItem[] = [
-  {
-    label: "Tiêm chủng",
-    href: "/tiem-chung",
-    icon: "syringe",
-    color: "cat-temp",
-    detail: "Mũi tiếp theo và lịch đã tiêm",
-  },
-  {
-    label: "Phát triển",
-    href: "/phat-trien",
-    icon: "star",
-    color: "cat-diaper",
-    detail: "Các mốc theo tháng tuổi",
-  },
-];
-
-export const HEALTH_STATS: NavItem = {
-  label: "Thống kê",
-  href: "/thong-ke",
-  icon: "chart",
-  color: "cat-sleep",
-  detail: "Biểu đồ ngủ, bú, tã 7 và 14 ngày",
-};
-
 // Spec 2026-12-24 R44–R47: the four tiles under the growth card, in order.
@@ -149,2 +124,3 @@ export const TOOLS: NavItem[] = [
     detail: "Tiếng ồn đều giúp bé dễ ngủ",
+    art: "noise",
   },
@@ -156,9 +132,3 @@ export const TOOLS: NavItem[] = [
     detail: "Danh sách nhạc cho bé",
-  },
-  {
-    label: "Ảnh",
-    href: "/anh",
-    icon: "image",
-    color: "cat-diaper",
-    detail: "Ảnh của bé",
+    art: "music",
   },
@@ -170,2 +140,3 @@ export const TOOLS: NavItem[] = [
     detail: "Tư thế bế, ợ hơi, cho bú",
+    art: "holding",
   },
@@ -174,3 +145,4 @@ export const TOOLS: NavItem[] = [
 // Spec 2026-11-25 §3.1: the pages that light up the Lớn lên tab. /kham-pha
-// and /cam-nang redirect to it.
+// and /cam-nang redirect to it. Spec 2026-12-24 R33: /anh is one of them now,
+// as the address of the Sổ kỷ niệm tile.
 const HEALTH_PREFIXES = [
@@ -181,4 +153,3 @@ const HEALTH_PREFIXES = [
   HEALTH_GROWTH.href,
-  HEALTH_STATS.href,
-  ...[...HEALTH_CARDS, ...HEALTH_SICK].map((item) => item.href),
+  ...[...HEALTH_TILES, ...HEALTH_SICK].map((item) => item.href),
 ];
```

- [x] **Step 5: Chạy để thấy test xanh**

Run: `bunx vitest run lib/nav.test.ts components/ui/navcard.test.tsx components/tools/tools.test.tsx components/nav/backlinks.test.tsx components/photos/photos.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  5 passed (5)`, `Tests  37 passed (37)`.

```bash
git add lib/nav.ts components/ui/NavCard.tsx components/photos/PhotosScreen.tsx
git commit -m "feat(tools): three cards with art icons; the photos belong to Lớn lên" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Kiểm cuối của mốc D

**Files:**

- Create rồi xóa: `app/fixture-grow/page.tsx` (không commit)

**Interfaces:**

- Consumes: mọi thứ của plan D1 và Task 1–2.
- Produces: không có.

- [x] **Step 1: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2488 passed (2488)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

- [x] **Step 2: Nhìn trang Lớn lên và Tiện ích bằng một trang fixture tạm**

Trang thật cần đăng nhập và dữ liệu của gia đình, nên dùng trang fixture: nó dùng đúng `PageHeader`, `AttentionList`, `GrowthCard`, `GrowTile`, `NavCard`, `TabBarView` của app với dữ liệu giả, và có ba nút đổi trạng thái của các ô ở cuối trang. Tạo `app/fixture-grow/page.tsx` (không commit):

```tsx
"use client";

import { useState } from "react";
import { GrowTile } from "@/components/health/GrowTile";
import { AttentionList, GrowthCard } from "@/components/health/HealthScreen";
import { TabBarView } from "@/components/nav/TabBar";
import { NavCard } from "@/components/ui/NavCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { type GrowTileKey, HEALTH_TILES, TOOLS } from "@/lib/nav";
import { STATS_TILE, type TileContent } from "@/lib/rules/exploreCards";

// Temporary page of plan D's last check. Never committed.
const STATES: Record<string, Record<GrowTileKey, TileContent>> = {
  "Có số": {
    vaccine: {
      value: "12/18",
      unit: "mũi",
      note: "16/02 · Viêm não Nhật Bản mũi 2",
      warn: false,
    },
    milestones: { value: "5/8", note: "Mốc 12 tháng" },
    memories: { value: "128", note: "Mới nhất 20/12" },
    stats: STATS_TILE,
  },
  "Quá hạn": {
    vaccine: {
      value: "11/18",
      unit: "mũi",
      note: "Quá hạn: 6 trong 1 mũi 3 (Hexaxim hoặc Infanrix Hexa)",
      warn: true,
    },
    milestones: { value: "0/8", note: "Mốc 12 tháng" },
    memories: { value: "0", note: "Chạm để thêm" },
    stats: STATS_TILE,
  },
  "Chưa tải": {
    vaccine: { value: "—", note: "Mũi tiếp theo và lịch đã tiêm" },
    milestones: { value: "—", note: "Các mốc theo tháng tuổi" },
    memories: { value: "—", note: "Ảnh và kỷ niệm của bé" },
    stats: STATS_TILE,
  },
};

export default function Page() {
  const [name, setName] = useState("Có số");
  const tiles = STATES[name];
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2 pb-40">
      <PageHeader title="Lớn lên" subtitle="Bun · 11 tháng 30 ngày" />
      <AttentionList
        items={[
          {
            key: "measure",
            icon: "ruler",
            color: "cat-tummy",
            title: "Đến kỳ đo",
            detail: "Lần đo gần nhất 20/11",
            tone: "normal",
            href: "/tang-truong",
          },
        ]}
      />
      <div data-track className="flex flex-col gap-2.5">
        <GrowthCard
          latest={{
            measuredOn: "2026-12-20",
            weightG: 9400,
            lengthCm: 74.5,
            headCm: 45.5,
          }}
          status={{ text: "Gần ranh chuẩn", tone: "warn" }}
          goal="Mục tiêu 180 cm: đang theo kịp đường mục tiêu"
        />
        <div className="grid grid-cols-2 gap-2.5">
          {HEALTH_TILES.map((item) => (
            <GrowTile key={item.key} item={item} content={tiles[item.key]} />
          ))}
        </div>
      </div>
      <div data-tools className="grid grid-cols-2 gap-2.5">
        {TOOLS.map((item) => (
          <NavCard key={item.href} item={item} />
        ))}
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
      <TabBarView current="health" />
    </main>
  );
}
```

Bật máy chủ dev với khóa Supabase giả:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3917 > /tmp/kb-art-dev.log 2>&1 &
```

Mở `http://localhost:3917/fixture-grow` trong một tab nền của Chrome (Claude in Chrome). Trước khi nhìn, gỡ service worker và cache cũ của cổng này, rồi tải lại trang:

```js
for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
for (const k of await caches.keys()) await caches.delete(k);
```

Đo bố cục (trạng thái "Có số", là trạng thái lúc mở trang):

```js
document.documentElement.dataset.theme = "lavender";
const box = (el) => {
  const b = el.getBoundingClientRect();
  return `${Math.round(b.width)}x${Math.round(b.height)}`;
};
const card = document.querySelector("[data-track] > a");
const grid = document.querySelector("[data-track] > .grid");
const tiles = [...grid.children];
({
  subtitle: document.querySelector("header p").textContent,
  tabs: [...document.querySelectorAll("nav a")].map((a) => a.textContent + (a.getAttribute("aria-current") ? "*" : "")),
  cardToGrid: Math.round(grid.getBoundingClientRect().top - card.getBoundingClientRect().bottom),
  tiles: tiles.map(box),
  gaps: [
    Math.round(tiles[1].getBoundingClientRect().left - tiles[0].getBoundingClientRect().right),
    Math.round(tiles[2].getBoundingClientRect().top - tiles[0].getBoundingClientRect().bottom),
  ],
  art: [...document.querySelectorAll('svg[viewBox="0 0 64 64"]')].map((s) => s.getAttribute("width")).join(","),
  nameIsInk: getComputedStyle(tiles[0].children[1]).color === getComputedStyle(document.body).color,
  base: [card, ...tiles].map((el) => getComputedStyle(el).backgroundColor),
  tint: [card, ...tiles].every((el) => getComputedStyle(el).backgroundImage.startsWith("linear-gradient")),
  tools: document.querySelectorAll("[data-tools] > a").length,
  overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
});
```

Expected (đo trên Chrome, cột rộng 448 px): `subtitle` là `Bun · 11 tháng 30 ngày`; `tabs` là `["Hôm nay", "Nhật ký", "Lớn lên*", "Tiện ích"]`; `cardToGrid` là `10`; `tiles` là `["203x175", "203x175", "203x157", "203x157"]`; `gaps` là `[10, 10]`; `art` là tám lần `44` (thẻ Tăng trưởng, bốn ô, ba thẻ Tiện ích); `nameIsInk` là `true`; `base` là năm lần `rgb(227, 221, 233)` (màu nền đặc của theme `lavender`, không trong suốt); `tint` là `true`; `tools` là `3`; `overflowX` là `0`.

Bấm "Quá hạn", rồi đọc dòng phụ của ô Tiêm chủng:

```js
const note = document.querySelector("[data-track] > .grid > a").lastElementChild;
[note.textContent, getComputedStyle(note).color, getComputedStyle(note).fontWeight, Math.round(note.getBoundingClientRect().height)];
```

Expected (đo trên Chrome, theme `lavender`): `["Quá hạn: 6 trong 1 mũi 3 (Hexaxim hoặc Infanrix Hexa)", "rgb(127, 74, 0)", "600", 36]` (hai dòng, phần thừa bị cắt bằng dấu ba chấm).

Thu cột nội dung về 375 px để xem các ô ở bề rộng hẹp nhất (đây là thu cột, không phải cửa sổ 375 px thật), ở trạng thái "Quá hạn" rồi "Có số":

```js
const main = document.querySelector("main");
main.style.maxWidth = "375px";
await new Promise((r) => setTimeout(r, 400));
const lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
const narrow = [...document.querySelectorAll("[data-track] > .grid > a")];
({
  width: narrow.map((t) => Math.round(t.getBoundingClientRect().width)),
  name: narrow.map((t) => lines(t.children[1])),
  value: narrow.map((t) => lines(t.children[2])),
  note: narrow.map((t) => lines(t.children[3])),
  overflow: narrow.map((t) => t.scrollWidth - t.clientWidth),
});
```

Expected (đo trên Chrome), ở cả hai trạng thái: `width` là `[167, 167, 167, 167]`; `name` và `value` đều là `[1, 1, 1, 1]`; `note` là `[2, 1, 1, 1]`; `overflow` là `[0, 0, 0, 0]`. Xong thì đặt lại `document.querySelector("main").style.maxWidth = ""`.

Nhìn bằng mắt (trên Chrome) ở theme `lavender`, `dark` và `night` (đặt `document.documentElement.dataset.theme`; app ghi lại theme theo cài đặt mỗi 60 giây, nên đặt lại ngay trước khi nhìn): dưới tiêu đề "Lớn lên" là dòng tên và tuổi; "Cần chú ý" ở trên cùng; thẻ Tăng trưởng trên nền màu có icon cái cân, nhãn tình trạng, ba số và dòng mục tiêu; bốn ô mỗi ô một màu và một icon màu, mũi tên nhỏ ở góc phải; ba thẻ Tiện ích có icon màu; trên thanh tab, "Lớn lên" đang sáng với icon mầm cây. Ở `night` mọi icon là một màu hổ phách.

Chưa đo ở đây: trang Lớn lên thật với dữ liệu của gia đình (số trên ô khớp với từng màn là bước thủ công M7), cửa sổ rộng 375 px và 390 px thật, Safari và iOS 16.3. Chúng thuộc plan F.

- [x] **Step 3: Dọn trang fixture và kiểm kiểu lần cuối**

```bash
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
rm -rf app/fixture-grow
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
```

Đóng tab.

Run: `bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status` chỉ còn các dòng `??` của `docs/blueprint/`, không có `app/fixture-grow`.
