# Kim Bun — Giao diện có tranh, plan D1: tên "Lớn lên" và các viên gạch của trang Lớn lên Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Tab thứ ba của thanh tab tên là "Lớn lên" với icon mầm cây, mọi nút quay lại và tiêu đề đang ghi "Sức khỏe" đổi theo. Có sẵn, đều có test, những thứ trang Lớn lên mới cần: dòng phụ của đầu trang, luật đếm mũi tiêm, chữ của bốn ô, nền nhạt của ô, và component ô `GrowTile`. Trang Lớn lên chưa đổi bố cục; plan D2 làm việc đó.

**Architecture:** Luật thuần nằm trong `lib/rules/` (`doseProgress`, `milestoneTile`, `vaccineTile`, `memoryTile`); mỗi ô nhận sẵn chữ của nó dưới dạng `TileContent`, nên `GrowTile` chỉ hiển thị. Dữ liệu cố định của bốn ô (`HEALTH_TILES`) nằm cạnh các mục khác của trang trong `lib/nav.ts`. Cuối plan này app chạy như cũ, chỉ khác tên tab, icon tab, tiêu đề trang và nhãn nút quay lại.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh` @ `63e1ff9`. Baseline: `Test Files  240 passed (240)`, `Tests  2398 passed (2398)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; mốc D dài nên cắt làm hai ở chỗ app vẫn chạy được; chạy lần lượt trên cùng nhánh):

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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (12 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-d1.md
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
| Task 1 | R30, R31, R32; test T14; phần `TABS` của T13 |
| Task 2 | R35, câu về `subtitle` của R105 (dòng phụ xuống dòng bình thường); phần `PageHeader` của T15 |
| Task 3 | R70, luật của R109; test T17 |
| Task 4 | Luật của R45; chữ của các ô R44, R46, R47; test T18 |
| Task 5 | Nền ô theo D20; phần của mốc D trong T27 (theo Spec Deviations) |
| Task 6 | Component của R44; dữ liệu bốn ô của R44–R47; phần component của T19; lượt chạy của T26 cho plan này |
| Đã xong ở plan A–C2 | R1–R26, R100–R108 (trừ câu về `subtitle` của R105); T1–T12, phần của mốc C trong T27 |
| Not in this plan | R33, R34, R40–R48 trên trang, R109 trên trang; phần còn lại của T13, T15, T19; T16 — plan D2 |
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

Hàng 2 và 3 được làm ở Task 5 của plan này; hàng 1 và 4 ở Task 6 và ở plan D2; hàng 5 thuộc plan D2. Chúng được ghi ở cả hai plan để người duyệt thấy trọn mốc D một lần.

## Contracts with Other Plans

**Consumes** (đã có trên nhánh): `ArtIcon`, kiểu `ArtIconName` (`lib/art/iconMarkup.ts`); `artMark` (`components/ui/testTree.ts`); `ScheduleItem`, `nextDose` (`lib/rules/vaccines.ts`); `vaccineCardText` (`lib/rules/exploreCards.ts`); `MilestoneGroup` (`lib/content/milestones.ts`); `contrastRatio`, `mixOver`, `parseColor` (`lib/rules/contrast.ts`).

**Produces** (cho plan D2, và `doseProgress` cho plan F):

- `lib/ui/icons.ts`: icon `sprout`. `lib/nav.ts`: `TABS[2]` là `{ key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" }`.
- `components/ui/PageHeader.tsx`: prop tùy chọn `subtitle?: string` của `PageHeader` và `PageHeaderView`.
- `lib/rules/vaccines.ts`: `doseProgress(items: ScheduleItem[]): { done: number; total: number }`.
- `lib/rules/exploreCards.ts`: kiểu `TileContent = { value: string; unit?: string; note: string; warn?: boolean }`; `vaccineTile(items: ScheduleItem[] | null): TileContent`; `memoryTile(photos: readonly { taken_on: string }[] | undefined): TileContent`; `STATS_TILE: TileContent`.
- `lib/rules/milestones.ts`: `milestoneTile(groups: MilestoneGroup[], ageMonths: number, achieved: ReadonlySet<string>, loaded: boolean): TileContent`.
- `lib/ui/categories.ts`: `CATEGORY_TINT: Record<CategoryToken, string>` (`bg-bg bg-linear-to-b from-cat-…/10 to-cat-…/10`: màu loại ở 10% trên nền đặc màu trang).
- `lib/nav.ts`: trường tùy chọn `art?: ArtIconName` của `NavItem`; `HEALTH_GROWTH.art === "growth"`; kiểu `GrowTileKey`, `GrowTileItem`; `HEALTH_TILES: GrowTileItem[]` (bốn ô theo thứ tự Tiêm chủng, Mốc phát triển, Sổ kỷ niệm, Thống kê). `HEALTH_CARDS` và `HEALTH_STATS` vẫn còn; plan D2 xóa.
- `components/health/GrowTile.tsx`: `GrowTile({ item: GrowTileItem, content: TileContent })`.

---

### Task 1: Tab thứ ba tên "Lớn lên" (spec R30, R31, R32)

**Files:**

- Modify: `lib/ui/icons.ts`, `lib/nav.ts`, `components/health/HealthScreen.tsx`, chín màn có nút quay lại về tab này (`components/illness/EpisodeListScreen.tsx`, `components/emergency/EmergencyScreen.tsx`, `components/triage/TriageScreen.tsx`, `components/conditions/ConditionsScreen.tsx`, `components/growth/GrowthScreen.tsx`, `components/milestones/MilestonesScreen.tsx`, `components/report/ReportScreen.tsx`, `components/vaccines/VaccineScreen.tsx`, `components/stats/StatsScreen.tsx`)
- Test: `lib/ui/icons.test.ts`, `lib/ui/categories.test.ts`, `lib/nav.test.ts`, `components/nav/tabbar.test.tsx`, `components/nav/backlinks.test.tsx`, `components/illness/episodelist.test.tsx`, `components/health/health.test.tsx`

**Interfaces:**

- Consumes: không có.
- Produces: `ICON_PATHS.sprout`; `TABS[2]` mới.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `63e1ff9`, `tsc --noEmit` không in lỗi, `Test Files  240 passed (240)`, `Tests  2398 passed (2398)`. Nếu nhánh đã đi quá `63e1ff9`: ghi lại số baseline thật và cộng phần chênh vào con số toàn bộ ở Task 6 Step 5 (plan này thêm 1 file test và 80 test).

- [x] **Step 1: Sửa test (patch 1)**

Test mới trong `backlinks.test.tsx` đọc mã nguồn của `app/` và `components/`, bỏ các chú thích đứng trọn dòng (`//`, `/* … */` ở đầu dòng, `{/* … */}`), rồi đòi không còn chuỗi "Sức khỏe" nào: chú thích được kể lại chuyện cũ, thứ được vẽ ra thì không. Chú thích nằm cuối một dòng code không được bỏ, nên một chú thích như thế có chữ "Sức khỏe" sẽ làm test đỏ; khi đó hãy đưa nó lên dòng riêng. `EpisodeListScreen` được thêm vào danh sách chín màn. Trang Lớn lên ở plan này chỉ đổi tiêu đề.

```diff
diff --git a/components/health/health.test.tsx b/components/health/health.test.tsx
index 0aa0482..58a29b0 100644
--- a/components/health/health.test.tsx
+++ b/components/health/health.test.tsx
@@ -211,3 +211,4 @@ describe("HealthScreen", () => {
     const page = render();
-    expect(page).toContain(">Sức khỏe</h1>");
+    expect(page).toContain(">Lớn lên</h1>");
+    expect(page).not.toContain("Sức khỏe");
     expect(page).not.toContain(ICON_PATHS.chevronLeft);
diff --git a/components/illness/episodelist.test.tsx b/components/illness/episodelist.test.tsx
index 9368d32..2707004 100644
--- a/components/illness/episodelist.test.tsx
+++ b/components/illness/episodelist.test.tsx
@@ -88,3 +88,3 @@ beforeEach(() => {
 describe("EpisodeListScreen", () => {
-  it("is titled Đợt ốm, goes back to Sức khỏe and follows realtime", () => {
+  it("is titled Đợt ốm, goes back to Lớn lên and follows realtime", () => {
     useLogsRealtime.mockClear();
@@ -93,3 +93,3 @@ describe("EpisodeListScreen", () => {
     expect(html).toContain(">Đợt ốm</h1>");
-    expect(html).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Sức khỏe<\/a>/);
+    expect(html).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
   });
diff --git a/components/nav/backlinks.test.tsx b/components/nav/backlinks.test.tsx
index 59b03c6..76c3d76 100644
--- a/components/nav/backlinks.test.tsx
+++ b/components/nav/backlinks.test.tsx
@@ -7,2 +7,3 @@ const read = (path: string) => readFileSync(path, "utf8");
 const HEALTH = [
+  "components/illness/EpisodeListScreen.tsx",
   "components/emergency/EmergencyScreen.tsx",
@@ -33,5 +34,6 @@ function sources(dir: string): string[] {
 describe("back links after the Khám phá tab was split", () => {
-  it.each(HEALTH)("%s goes back to Sức khỏe", (path) => {
+  // Spec 2026-12-24 R32: the tab is called Lớn lên; its address is the same.
+  it.each(HEALTH)("%s goes back to Lớn lên", (path) => {
     expect(read(path)).toContain(
-      'back={{ href: "/suc-khoe", label: "Sức khỏe" }}',
+      'back={{ href: "/suc-khoe", label: "Lớn lên" }}',
     );
@@ -39,2 +41,17 @@ describe("back links after the Khám phá tab was split", () => {
 
+  // Comments may still tell the history; nothing that is drawn may. Only
+  // whole-line comments are dropped: a "/*" inside a line of code, as in
+  // accept="image/*", is not the start of one.
+  it("no page or component draws the old name Sức khỏe any more", () => {
+    const code = (path: string) =>
+      read(path)
+        .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
+        .replace(/^\s*\/\*[\s\S]*?\*\//gm, "")
+        .replace(/^\s*\/\/.*$/gm, "");
+    const stale = [...sources("app"), ...sources("components")].filter((path) =>
+      code(path).includes("Sức khỏe"),
+    );
+    expect(stale).toEqual([]);
+  });
+
   it.each(TOOLS)("%s goes back to Tiện ích", (path) => {
diff --git a/components/nav/tabbar.test.tsx b/components/nav/tabbar.test.tsx
index 7b021cf..3a4ed6a 100644
--- a/components/nav/tabbar.test.tsx
+++ b/components/nav/tabbar.test.tsx
@@ -44,7 +44,9 @@ describe("TabBarView", () => {
     expect(html.match(/<a /g)).toHaveLength(4);
-    for (const name of ["home", "list", "pulse", "grid"] as const)
+    for (const name of ["home", "list", "sprout", "grid"] as const)
       expect(html).toContain(`d="${ICON_PATHS[name]}"`);
     expect(html).toContain(">Hôm nay</a>");
-    expect(html).toContain(">Sức khỏe</a>");
+    expect(html).toContain(">Lớn lên</a>");
     expect(html).toContain(">Tiện ích</a>");
+    expect(html).not.toContain("Sức khỏe");
+    expect(html).not.toContain(`d="${ICON_PATHS.pulse}"`);
     expect(html).not.toContain("Khám phá");
@@ -175,3 +177,3 @@ describe("TabBarView timer tile", () => {
     expect(history).toContain(">Nhật ký</a>");
-    expect(html).toContain(">Sức khỏe</a>");
+    expect(html).toContain(">Lớn lên</a>");
     expect(html).toContain(">Tiện ích</a>");
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index daf04da..99e7b61 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -18,3 +18,4 @@ describe("nav", () => {
       { key: "history", href: "/nhat-ky", label: "Nhật ký", icon: "list" },
-      { key: "health", href: "/suc-khoe", label: "Sức khỏe", icon: "pulse" },
+      // Spec 2026-12-24 R31: a new name and icon, the same key and address.
+      { key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" },
       { key: "tools", href: "/tien-ich", label: "Tiện ích", icon: "grid" },
diff --git a/lib/ui/categories.test.ts b/lib/ui/categories.test.ts
index 7c7b220..a535938 100644
--- a/lib/ui/categories.test.ts
+++ b/lib/ui/categories.test.ts
@@ -108,4 +108,4 @@ describe("category class maps", () => {
 describe("icon paths", () => {
-  it("has the 47 icons the app uses, each a non-empty path", () => {
-    expect(Object.keys(ICON_PATHS)).toHaveLength(47);
+  it("has the 48 icons the app uses, each a non-empty path", () => {
+    expect(Object.keys(ICON_PATHS)).toHaveLength(48);
     for (const d of Object.values(ICON_PATHS)) expect(d).toMatch(/^[Mm]/);
diff --git a/lib/ui/icons.test.ts b/lib/ui/icons.test.ts
index 99b07b2..623bece 100644
--- a/lib/ui/icons.test.ts
+++ b/lib/ui/icons.test.ts
@@ -13,2 +13,9 @@ describe("icons of the Sức khỏe and Tiện ích work", () => {
 
+  // Spec 2026-12-24 R30: the icon of the Lớn lên tab.
+  it("sprout is a stem with two leaves", () => {
+    expect(ICON_PATHS.sprout).toBe(
+      "M12 21v-9M12 12c0-4 2.5-7 8-7c0 5-3 8-8 7zM12 15c0-3-2-5.5-7-5.5c0 4 2.5 6.5 7 5.5z",
+    );
+  });
+
   it("keeps every path unique", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/ui/icons.test.ts lib/ui/categories.test.ts lib/nav.test.ts components/nav/tabbar.test.tsx components/nav/backlinks.test.tsx components/illness/episodelist.test.tsx components/health/health.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 17 dòng `×`, `Test Files  7 failed (7)`, `Tests  17 failed | 101 passed (118)`.

```bash
git add lib/ui/icons.test.ts lib/ui/categories.test.ts lib/nav.test.ts components/nav/tabbar.test.tsx components/nav/backlinks.test.tsx components/illness/episodelist.test.tsx components/health/health.test.tsx
git commit -m "test(nav): the third tab is Lớn lên, and no page draws the old name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi tên, icon và nhãn (patch 2)**

Tab giữ `key: "health"` và địa chỉ `/suc-khoe` (quyết định D19). Icon `pulse` vẫn ở trong `ICON_PATHS`.

```diff
diff --git a/components/conditions/ConditionsScreen.tsx b/components/conditions/ConditionsScreen.tsx
index ead343c..9eb173b 100644
--- a/components/conditions/ConditionsScreen.tsx
+++ b/components/conditions/ConditionsScreen.tsx
@@ -17,3 +17,3 @@ export function ConditionsScreen() {
         title={CONDITIONS.title}
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
       />
diff --git a/components/emergency/EmergencyScreen.tsx b/components/emergency/EmergencyScreen.tsx
index 7503b42..aad3011 100644
--- a/components/emergency/EmergencyScreen.tsx
+++ b/components/emergency/EmergencyScreen.tsx
@@ -31,3 +31,3 @@ export function EmergencyScreen({
         title="Khẩn cấp"
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
       />
diff --git a/components/growth/GrowthScreen.tsx b/components/growth/GrowthScreen.tsx
index 64dd390..d5a1794 100644
--- a/components/growth/GrowthScreen.tsx
+++ b/components/growth/GrowthScreen.tsx
@@ -110,3 +110,3 @@ export function GrowthScreen({
         title="Tăng trưởng"
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
         action={
diff --git a/components/health/HealthScreen.tsx b/components/health/HealthScreen.tsx
index f2b3c25..05b29c0 100644
--- a/components/health/HealthScreen.tsx
+++ b/components/health/HealthScreen.tsx
@@ -262,3 +262,3 @@ export function HealthScreen({ baby }: { baby: Baby }) {
     <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
-      <PageHeader title="Sức khỏe" />
+      <PageHeader title="Lớn lên" />
 
diff --git a/components/illness/EpisodeListScreen.tsx b/components/illness/EpisodeListScreen.tsx
index 0eec29a..6b887e9 100644
--- a/components/illness/EpisodeListScreen.tsx
+++ b/components/illness/EpisodeListScreen.tsx
@@ -157,3 +157,3 @@ export function EpisodeListScreen({
         title="Đợt ốm"
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
       />
diff --git a/components/milestones/MilestonesScreen.tsx b/components/milestones/MilestonesScreen.tsx
index 92404f3..d25e161 100644
--- a/components/milestones/MilestonesScreen.tsx
+++ b/components/milestones/MilestonesScreen.tsx
@@ -71,3 +71,3 @@ export function MilestonesScreen({
         title={MILESTONES.title}
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
       />
diff --git a/components/report/ReportScreen.tsx b/components/report/ReportScreen.tsx
index 152f407..31e3509 100644
--- a/components/report/ReportScreen.tsx
+++ b/components/report/ReportScreen.tsx
@@ -158,3 +158,3 @@ export function ReportScreen({
           title="Báo cáo cho bác sĩ"
-          back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+          back={{ href: "/suc-khoe", label: "Lớn lên" }}
         />
diff --git a/components/stats/StatsScreen.tsx b/components/stats/StatsScreen.tsx
index cadf887..c621136 100644
--- a/components/stats/StatsScreen.tsx
+++ b/components/stats/StatsScreen.tsx
@@ -121,3 +121,3 @@ export function StatsScreen({ baby }: { baby: Baby }) {
         title="Thống kê"
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
         action={
diff --git a/components/triage/TriageScreen.tsx b/components/triage/TriageScreen.tsx
index 9094bb8..2414023 100644
--- a/components/triage/TriageScreen.tsx
+++ b/components/triage/TriageScreen.tsx
@@ -144,3 +144,3 @@ export function TriageScreen({ baby }: { baby: Baby }) {
         title={TRIAGE.title}
-        back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
       />
diff --git a/components/vaccines/VaccineScreen.tsx b/components/vaccines/VaccineScreen.tsx
index 0386456..c0c7dc7 100644
--- a/components/vaccines/VaccineScreen.tsx
+++ b/components/vaccines/VaccineScreen.tsx
@@ -56,3 +56,3 @@ export function VaccineScreen({
       title="Tiêm chủng"
-      back={{ href: "/suc-khoe", label: "Sức khỏe" }}
+      back={{ href: "/suc-khoe", label: "Lớn lên" }}
     />
diff --git a/lib/nav.ts b/lib/nav.ts
index 177ff7f..7a8f79c 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -9,3 +9,4 @@ export const TABS: Tab[] = [
   { key: "history", href: "/nhat-ky", label: "Nhật ký", icon: "list" },
-  { key: "health", href: "/suc-khoe", label: "Sức khỏe", icon: "pulse" },
+  // Spec 2026-12-24 R31: the tab keeps its key and its address.
+  { key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" },
   { key: "tools", href: "/tien-ich", label: "Tiện ích", icon: "grid" },
@@ -21,3 +22,3 @@ export type NavItem = {
 
-// Spec 2026-11-25 §3.4: the Sức khỏe page.
+// Spec 2026-11-25 §3.4 and 2026-12-24 §5.4: the Lớn lên page.
 export const HEALTH_EMERGENCY = {
@@ -63,3 +64,3 @@ export const HEALTH_SICK: NavItem[] = [
   // Spec 2026-11-26 §6.1: first of "Khi bé ốm". /dot-om/chi-tiet lights the
-  // Sức khỏe tab through this prefix.
+  // Lớn lên tab through this prefix.
   {
@@ -126,3 +127,3 @@ export const TOOLS: NavItem[] = [
 
-// Spec 2026-11-25 §3.1: the pages that light up the Sức khỏe tab. /kham-pha
+// Spec 2026-11-25 §3.1: the pages that light up the Lớn lên tab. /kham-pha
 // and /cam-nang redirect to it.
diff --git a/lib/ui/icons.ts b/lib/ui/icons.ts
index 2deadaa..dd55115 100644
--- a/lib/ui/icons.ts
+++ b/lib/ui/icons.ts
@@ -57,2 +57,4 @@ export const ICON_PATHS = {
   pulse: "M3 12h4l2.5-6 4 12 2.5-6h5",
+  sprout:
+    "M12 21v-9M12 12c0-4 2.5-7 8-7c0 5-3 8-8 7zM12 15c0-3-2-5.5-7-5.5c0 4 2.5 6.5 7 5.5z",
   grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/ui/icons.test.ts lib/ui/categories.test.ts lib/nav.test.ts components/nav/tabbar.test.tsx components/nav/backlinks.test.tsx components/illness/episodelist.test.tsx components/health/health.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  7 passed (7)`, `Tests  118 passed (118)`.

```bash
git add lib/ui/icons.ts lib/nav.ts components/illness/EpisodeListScreen.tsx components/emergency/EmergencyScreen.tsx components/triage/TriageScreen.tsx components/conditions/ConditionsScreen.tsx components/growth/GrowthScreen.tsx components/milestones/MilestonesScreen.tsx components/report/ReportScreen.tsx components/vaccines/VaccineScreen.tsx components/stats/StatsScreen.tsx components/health/HealthScreen.tsx
git commit -m "feat(nav): the third tab is Lớn lên, with a sprout icon" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Dòng phụ dưới tiêu đề lớn (spec R35)

**Files:**

- Modify: `components/ui/PageHeader.tsx`
- Test: `components/ui/pageheader.test.tsx`

**Interfaces:**

- Consumes: không có.
- Produces: prop `subtitle?: string` của `PageHeader` và `PageHeaderView`.

- [x] **Step 1: Viết test (patch 3)**

```diff
diff --git a/components/ui/pageheader.test.tsx b/components/ui/pageheader.test.tsx
index bec0138..ca38290 100644
--- a/components/ui/pageheader.test.tsx
+++ b/components/ui/pageheader.test.tsx
@@ -44,2 +44,35 @@ describe("PageHeaderView", () => {
   });
+  // Spec 2026-12-24 R35.
+  it("a subtitle is a muted line under the large title, with the title's left margin", () => {
+    const html = renderToStaticMarkup(
+      <PageHeaderView
+        title="Lớn lên"
+        subtitle="Bun · 3 tháng"
+        compact={false}
+      />,
+    );
+    expect(html).toContain(
+      '</div><p class="px-1 text-[15px] leading-5 text-muted">Bun · 3 tháng</p></header>',
+    );
+    expect(html.indexOf(">Lớn lên</h1>")).toBeLessThan(
+      html.indexOf(">Bun · 3 tháng</p>"),
+    );
+  });
+
+  it("the compact bar shows the title only, never the subtitle", () => {
+    const html = renderToStaticMarkup(
+      <PageHeaderView title="Lớn lên" subtitle="Bun · 3 tháng" compact />,
+    );
+    const bar = html.slice(0, html.indexOf("<header"));
+    expect(bar).toContain(">Lớn lên</span>");
+    expect(bar).not.toContain("Bun · 3 tháng");
+    expect(html.match(/Bun · 3 tháng/g)).toHaveLength(1);
+  });
+
+  it("no subtitle, no line", () => {
+    expect(
+      renderToStaticMarkup(<PageHeaderView title="Lớn lên" compact={false} />),
+    ).not.toContain("<p");
+  });
+
   it("keeps the compact bar below the old z-20 sheets", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/ui/pageheader.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: hai dòng `×` ("a subtitle is a muted line under the large title, with the title's left margin", "the compact bar shows the title only, never the subtitle"), `Test Files  1 failed (1)`, `Tests  2 failed | 6 passed (8)`. Test thứ ba ("no subtitle, no line") xanh ngay: nó canh giữ cách vẽ hiện tại.

```bash
git add components/ui/pageheader.test.tsx
git commit -m "test(ui): a subtitle under the large title" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Thêm `subtitle` (patch 4)**

```diff
diff --git a/components/ui/PageHeader.tsx b/components/ui/PageHeader.tsx
index 8aac926..5dd4ef7 100644
--- a/components/ui/PageHeader.tsx
+++ b/components/ui/PageHeader.tsx
@@ -13,2 +13,5 @@ type HeaderProps = {
   title: string;
+  // Spec 2026-12-24 R35: a line under the large title. The compact bar never
+  // shows it.
+  subtitle?: string;
   back?: { href: string; label: string };
@@ -19,2 +22,3 @@ export function PageHeaderView({
   title,
+  subtitle,
   back,
@@ -50,2 +54,5 @@ export function PageHeaderView({
         </div>
+        {subtitle && (
+          <p className="px-1 text-[15px] leading-5 text-muted">{subtitle}</p>
+        )}
       </header>
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/ui/pageheader.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  8 passed (8)`.

```bash
git add components/ui/PageHeader.tsx
git commit -m "feat(ui): a subtitle under the large title" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Đếm mũi tiêm (spec R70, R109)

**Files:**

- Modify: `lib/rules/vaccines.ts`
- Test: `lib/rules/vaccines.test.ts`

**Interfaces:**

- Consumes: `ScheduleItem` (cùng tệp).
- Produces: `doseProgress(items)`.

- [x] **Step 1: Viết test (patch 5)**

```diff
diff --git a/lib/rules/vaccines.test.ts b/lib/rules/vaccines.test.ts
index f09aa30..4dfe948 100644
--- a/lib/rules/vaccines.test.ts
+++ b/lib/rules/vaccines.test.ts
@@ -5,2 +5,3 @@ import {
   buildSchedule,
+  doseProgress,
   dueDates,
@@ -247,2 +248,72 @@ describe("nextDose", () => {
 
+// Spec 2026-12-24 R70, R109.
+describe("doseProgress", () => {
+  it("an empty schedule has nothing to count", () => {
+    expect(doseProgress([])).toEqual({ done: 0, total: 0 });
+  });
+
+  it("counts every dose of a chosen series, given or not", () => {
+    expect(
+      doseProgress([
+        item("bcg", "done", "2026-09-14"),
+        item("pcv", "overdue", "2026-11-14"),
+        item("mmr", "upcoming", "2026-12-01"),
+        item("je", "later", "2027-09-14"),
+      ]),
+    ).toEqual({ done: 1, total: 4 });
+  });
+
+  it("leaves out a skipped dose", () => {
+    expect(
+      doseProgress([
+        item("bcg", "done", "2026-09-14"),
+        item("left", "skipped", "2026-09-24"),
+      ]),
+    ).toEqual({ done: 1, total: 1 });
+  });
+
+  it("leaves out a group with no chosen series, whatever its state", () => {
+    expect(
+      doseProgress([
+        item("bcg", "done", "2026-09-14"),
+        item("combo", "overdue", "2026-10-14", { unchosen: true }),
+        item("combo", "done", "2026-10-14", { unchosen: true }),
+      ]),
+    ).toEqual({ done: 1, total: 1 });
+  });
+
+  it("leaves out a dose left open past the age limit, and keeps one that was given", () => {
+    expect(
+      doseProgress([
+        item("rota", "overdue", "2026-10-20", { pastMaxAge: true }),
+        item("rota", "done", "2026-10-20", { pastMaxAge: true }),
+        item("pcv", "later", "2027-01-14"),
+      ]),
+    ).toEqual({ done: 1, total: 2 });
+  });
+
+  it("is complete when every counted dose is given", () => {
+    expect(
+      doseProgress([
+        item("bcg", "done", "2026-09-14"),
+        item("pcv", "done", "2026-11-14"),
+        item("left", "skipped", "2026-09-24"),
+      ]),
+    ).toEqual({ done: 2, total: 2 });
+  });
+
+  it("reads a real schedule: only the doses outside the unchosen group", () => {
+    const items = buildSchedule({
+      doses: [...doses, dose("pcv", 1, 60)],
+      choices: {},
+      dob: "2026-09-14",
+      records: [record("bcg", 1, { given_on: "2026-09-14" })],
+      today: "2026-11-20",
+    });
+    const open = items.filter((i) => !i.unchosen);
+    expect(items.length).toBeGreaterThan(open.length);
+    expect(doseProgress(items)).toEqual({ done: 1, total: open.length });
+  });
+});
+
 describe("nextDoseLabel", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/rules/vaccines.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bảy dòng `×` (bảy test của `doseProgress`), `Test Files  1 failed (1)`, `Tests  7 failed | 17 passed (24)`.

```bash
git add lib/rules/vaccines.test.ts
git commit -m "test(vaccines): doseProgress" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `doseProgress` (patch 6)**

`buildSchedule` chỉ đặt `pastMaxAge` cho mũi còn bỏ ngỏ; điều kiện `state !== "done"` vẫn được viết ra đúng như R70.

```diff
diff --git a/lib/rules/vaccines.ts b/lib/rules/vaccines.ts
index 9864b52..1d6d971 100644
--- a/lib/rules/vaccines.ts
+++ b/lib/rules/vaccines.ts
@@ -160,2 +160,21 @@ export function nextDose(items: ScheduleItem[]): ScheduleItem | null {
 
+// Spec 2026-12-24 R70: how far the family is through the schedule. A group
+// with no chosen series, a skipped dose and a dose left open past the
+// product's age limit are no longer things to do, so they are not counted.
+export function doseProgress(items: ScheduleItem[]): {
+  done: number;
+  total: number;
+} {
+  const counted = items.filter(
+    (item) =>
+      !item.unchosen &&
+      item.state !== "skipped" &&
+      !(item.pastMaxAge && item.state !== "done"),
+  );
+  return {
+    done: counted.filter((item) => item.state === "done").length,
+    total: counted.length,
+  };
+}
+
 const DAY_MS = 86_400_000;
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/rules/vaccines.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  24 passed (24)`.

```bash
git add lib/rules/vaccines.ts
git commit -m "feat(vaccines): doseProgress counts the doses still to deal with" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 4: Chữ của bốn ô (spec R44–R47)

**Files:**

- Modify: `lib/rules/exploreCards.ts`, `lib/rules/milestones.ts`
- Test: `lib/rules/exploreCards.test.ts`, `lib/rules/milestones.test.ts`

**Interfaces:**

- Consumes: `doseProgress` (Task 3); `nextDose`, `vaccineCardText`, `formatDayShort`; hàm nội bộ `currentIndex` của `lib/rules/milestones.ts`.
- Produces: `TileContent`, `vaccineTile`, `memoryTile`, `STATS_TILE`; `milestoneTile`.

- [x] **Step 1: Viết test (patch 7)**

```diff
diff --git a/lib/rules/exploreCards.test.ts b/lib/rules/exploreCards.test.ts
index ea63f9a..3489b37 100644
--- a/lib/rules/exploreCards.test.ts
+++ b/lib/rules/exploreCards.test.ts
@@ -2,3 +2,8 @@ import { describe, expect, it } from "vitest";
 import * as cards from "./exploreCards";
-import { vaccineCardText } from "./exploreCards";
+import {
+  memoryTile,
+  STATS_TILE,
+  vaccineCardText,
+  vaccineTile,
+} from "./exploreCards";
 import type { DoseState, ScheduleItem } from "./vaccines";
@@ -8,3 +13,3 @@ describe("growthCardText", () => {
   it("is gone", () => {
-    expect(Object.keys(cards)).toEqual(["vaccineCardText"]);
+    expect(Object.keys(cards)).not.toContain("growthCardText");
   });
@@ -12,3 +17,7 @@ describe("growthCardText", () => {
 
-const next = (state: DoseState, due: string) =>
+const next = (
+  state: DoseState,
+  due: string,
+  extra: Partial<ScheduleItem> = {},
+) =>
   ({
@@ -20,2 +29,3 @@ const next = (state: DoseState, due: string) =>
     pastMaxAge: false,
+    ...extra,
   }) as ScheduleItem;
@@ -42 +52,92 @@ describe("vaccineCardText", () => {
 });
+
+// Spec 2026-12-24 R44, R109.
+describe("vaccineTile", () => {
+  const NOTE = "Mũi tiếp theo và lịch đã tiêm";
+
+  it("doses not known yet: a dash, no unit, the description", () => {
+    expect(vaccineTile(null)).toEqual({ value: "—", note: NOTE });
+  });
+
+  it("counts given over counted doses, in mũi, with the next dose under it", () => {
+    expect(
+      vaccineTile([
+        next("done", "2026-09-14"),
+        next("upcoming", "2026-12-10"),
+        next("later", "2027-06-05"),
+      ]),
+    ).toEqual({
+      value: "1/3",
+      unit: "mũi",
+      note: "10/12 · Bexsero mũi 2",
+      warn: false,
+    });
+  });
+
+  it("an overdue next dose is a warning", () => {
+    expect(
+      vaccineTile([next("overdue", "2026-11-10"), next("later", "2027-06-05")]),
+    ).toEqual({
+      value: "0/2",
+      unit: "mũi",
+      note: "Quá hạn: Bexsero mũi 2",
+      warn: true,
+    });
+  });
+
+  it("nothing left to give: the description again", () => {
+    expect(
+      vaccineTile([next("done", "2026-09-14"), next("skipped", "2026-10-14")]),
+    ).toEqual({ value: "1/1", unit: "mũi", note: NOTE, warn: false });
+  });
+
+  it("no series chosen yet: only the doses outside the groups are counted", () => {
+    expect(
+      vaccineTile([
+        next("done", "2026-09-14"),
+        next("overdue", "2026-10-14", { unchosen: true }),
+        next("later", "2027-06-05"),
+      ]),
+    ).toEqual({
+      value: "1/2",
+      unit: "mũi",
+      note: "05/06 · Bexsero mũi 2",
+      warn: false,
+    });
+  });
+});
+
+// Spec 2026-12-24 R46.
+describe("memoryTile", () => {
+  it("photos not known yet: a dash and the description", () => {
+    expect(memoryTile(undefined)).toEqual({
+      value: "—",
+      note: "Ảnh và kỷ niệm của bé",
+    });
+  });
+
+  it("no photo: zero and an invitation", () => {
+    expect(memoryTile([])).toEqual({ value: "0", note: "Chạm để thêm" });
+  });
+
+  it("counts the photos and names the newest day, whatever the order", () => {
+    expect(
+      memoryTile([
+        { taken_on: "2026-11-02" },
+        { taken_on: "2026-12-20" },
+        { taken_on: "2026-10-30" },
+      ]),
+    ).toEqual({ value: "3", note: "Mới nhất 20/12" });
+  });
+});
+
+// Spec 2026-12-24 R47.
+describe("STATS_TILE", () => {
+  it("is fixed words", () => {
+    expect(STATS_TILE).toEqual({
+      value: "14",
+      unit: "ngày",
+      note: "Ngủ, bú, tã",
+    });
+  });
+});
diff --git a/lib/rules/milestones.test.ts b/lib/rules/milestones.test.ts
index 49ab2ca..c9b33fe 100644
--- a/lib/rules/milestones.test.ts
+++ b/lib/rules/milestones.test.ts
@@ -5,2 +5,3 @@ import {
   defaultOpenMonths,
+  milestoneTile,
   MOTOR_AXIS_MONTHS,
@@ -204,2 +205,47 @@ describe("timelineSteps (spec 2026-11-27 §3.1–§3.2)", () => {
 
+// Spec 2026-12-24 R45.
+describe("milestoneTile", () => {
+  const groups = MILESTONES.groups;
+  const four = groups.find((g) => g.months === 4)!;
+  const EMPTY = { value: "—", note: "Các mốc theo tháng tuổi" };
+
+  it("says nothing until the marks have loaded", () => {
+    expect(milestoneTile(groups, 5, codes(), false)).toEqual(EMPTY);
+  });
+
+  it("says nothing for a baby younger than the first group", () => {
+    expect(milestoneTile(groups, 0.5, codes(), true)).toEqual(EMPTY);
+    expect(milestoneTile(groups, 1.9, codes(), true)).toEqual(EMPTY);
+  });
+
+  it("counts the marks of the group the baby is in: none, some, all", () => {
+    const total = four.items.length;
+    expect(milestoneTile(groups, 5, codes(), true)).toEqual({
+      value: `0/${total}`,
+      note: "Mốc 4 tháng",
+    });
+    expect(milestoneTile(groups, 5, codes(four.items[0].code), true)).toEqual({
+      value: `1/${total}`,
+      note: "Mốc 4 tháng",
+    });
+    expect(
+      milestoneTile(groups, 5, codes(...four.items.map((i) => i.code)), true),
+    ).toEqual({ value: `${total}/${total}`, note: "Mốc 4 tháng" });
+  });
+
+  it("ignores the marks of other groups", () => {
+    const two = groups.find((g) => g.months === 2)!;
+    expect(
+      milestoneTile(groups, 5, codes(...two.items.map((i) => i.code)), true)
+        .value,
+    ).toBe(`0/${four.items.length}`);
+  });
+
+  it("uses the same group as the timeline: it changes on the month, and stays on the last group", () => {
+    expect(milestoneTile(groups, 3.9, codes(), true).note).toBe("Mốc 2 tháng");
+    expect(milestoneTile(groups, 4, codes(), true).note).toBe("Mốc 4 tháng");
+    expect(milestoneTile(groups, 30, codes(), true).note).toBe("Mốc 24 tháng");
+  });
+});
+
 describe("defaultOpenMonths (spec 2026-11-27 §3.3)", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/rules/exploreCards.test.ts lib/rules/milestones.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 14 dòng `×`, `Test Files  2 failed (2)`, `Tests  14 failed | 19 passed (33)`.

```bash
git add lib/rules/exploreCards.test.ts lib/rules/milestones.test.ts
git commit -m "test(health): what the tiles of Lớn lên say" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết các hàm (patch 8)**

`milestoneTile` dùng `currentIndex`, hàm mà `timelineSteps` đang dùng để chọn nhóm "current"; bé nhỏ hơn nhóm đầu thì chỉ số là −1 và ô hiện "—". `memoryTile` tự tìm ngày lớn nhất, không dựa vào thứ tự của danh sách.

```diff
diff --git a/lib/rules/exploreCards.ts b/lib/rules/exploreCards.ts
index bac9963..845534b 100644
--- a/lib/rules/exploreCards.ts
+++ b/lib/rules/exploreCards.ts
@@ -1,5 +1,5 @@
 import { formatDayShort } from "./days";
-import type { ScheduleItem } from "./vaccines";
+import { doseProgress, nextDose, type ScheduleItem } from "./vaccines";
 
-// Spec 2026-11-19 §9: the line on the Tiêm chủng card of Sức khỏe, for the dose nextDose
+// Spec 2026-11-19 §9: the line on the Tiêm chủng card of Lớn lên, for the dose nextDose
 // returned. The day comes first so a long dose name cannot cut it off.
@@ -11 +11,51 @@ export function vaccineCardText(next: ScheduleItem | null): string | null {
 }
+
+// Spec 2026-12-24 R44: what a tile of the Lớn lên page says. `warn` draws the
+// note as a warning.
+export type TileContent = {
+  value: string;
+  unit?: string;
+  note: string;
+  warn?: boolean;
+};
+
+const VACCINE_NOTE = "Mũi tiếp theo và lịch đã tiêm";
+
+// Spec 2026-12-24 R44. `items` null: the doses are not known yet (loading,
+// offline, error).
+export function vaccineTile(items: ScheduleItem[] | null): TileContent {
+  if (items === null) return { value: "—", note: VACCINE_NOTE };
+  const next = nextDose(items);
+  const { done, total } = doseProgress(items);
+  return {
+    value: `${done}/${total}`,
+    unit: "mũi",
+    note: vaccineCardText(next) ?? VACCINE_NOTE,
+    warn: next?.state === "overdue",
+  };
+}
+
+// Spec 2026-12-24 R46. `photos` undefined: not known yet.
+export function memoryTile(
+  photos: readonly { taken_on: string }[] | undefined,
+): TileContent {
+  if (photos === undefined)
+    return { value: "—", note: "Ảnh và kỷ niệm của bé" };
+  if (photos.length === 0) return { value: "0", note: "Chạm để thêm" };
+  const newest = photos.reduce(
+    (latest, photo) => (photo.taken_on > latest ? photo.taken_on : latest),
+    photos[0].taken_on,
+  );
+  return {
+    value: String(photos.length),
+    note: `Mới nhất ${formatDayShort(newest)}`,
+  };
+}
+
+// Spec 2026-12-24 R47 (decision D18): fixed words, the Thống kê page has the
+// numbers.
+export const STATS_TILE: TileContent = {
+  value: "14",
+  unit: "ngày",
+  note: "Ngủ, bú, tã",
+};
diff --git a/lib/rules/milestones.ts b/lib/rules/milestones.ts
index 3283460..9ab045b 100644
--- a/lib/rules/milestones.ts
+++ b/lib/rules/milestones.ts
@@ -1,2 +1,3 @@
 import type { MilestoneGroup, MotorMilestone } from "@/lib/content/milestones";
+import type { TileContent } from "./exploreCards";
 
@@ -144,2 +145,20 @@ export function timelineSteps(
 
+// Spec 2026-12-24 R45: the tile on the Lớn lên page counts the milestones
+// of the group the baby is in, the same group timelineSteps calls "current".
+export function milestoneTile(
+  groups: MilestoneGroup[],
+  ageMonths: number,
+  achieved: ReadonlySet<string>,
+  loaded: boolean,
+): TileContent {
+  const group = groups[currentIndex(groups, ageMonths)];
+  if (!loaded || group === undefined)
+    return { value: "—", note: "Các mốc theo tháng tuổi" };
+  const done = group.items.filter((item) => achieved.has(item.code)).length;
+  return {
+    value: `${done}/${group.items.length}`,
+    note: `Mốc ${group.months} tháng`,
+  };
+}
+
 // Spec 2026-11-27 §3.3: the group open when the screen opens.
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/rules/exploreCards.test.ts lib/rules/milestones.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  33 passed (33)`.

```bash
git add lib/rules/exploreCards.ts lib/rules/milestones.ts
git commit -m "feat(health): what the tiles of Lớn lên say" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 5: Nền nhạt của ô và độ rõ của chữ trên đó (spec D20, T27)

**Files:**

- Modify: `lib/ui/categories.ts`
- Test: `lib/ui/categories.test.ts`, `lib/ui/contrast.test.ts`

**Interfaces:**

- Consumes: `contrastRatio`, `mixOver`, `parseColor`; hàm `withAlpha` đã có trong `contrast.test.ts`.
- Produces: `CATEGORY_TINT`.

- [x] **Step 1: Viết test (patch 9)**

Các phép đo tương phản là test canh giữ: chúng xanh ngay vì chỉ tính trên token màu sẵn có (số đo ở Spec Deviations). Chúng tính màu loại ở 10% phủ lên `bg`, và đó đúng là thứ được vẽ, vì `CATEGORY_TINT` đặt lớp màu đó lên một nền đặc màu trang. Test của `CATEGORY_TINT` thì đỏ.

```diff
diff --git a/lib/ui/categories.test.ts b/lib/ui/categories.test.ts
index a535938..61501dc 100644
--- a/lib/ui/categories.test.ts
+++ b/lib/ui/categories.test.ts
@@ -8,2 +8,3 @@ import {
   CATEGORY_RING,
+  CATEGORY_TINT,
   categoryOf,
@@ -99,2 +100,14 @@ describe("category class maps", () => {
 
+  // Spec 2026-12-24 D20: the fill of a tile of the Lớn lên page.
+  it("CATEGORY_TINT lays every category at 10% over the opaque page colour, with no text colour", () => {
+    expect(CATEGORY_TINT["cat-temp"]).toBe(
+      "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10",
+    );
+    expect(Object.keys(CATEGORY_TINT)).toHaveLength(9);
+    for (const [token, classes] of Object.entries(CATEGORY_TINT))
+      expect(classes).toBe(
+        `bg-bg bg-linear-to-b from-${token}/10 to-${token}/10`,
+      );
+  });
+
   // Spec 2026-12-24 R16: the solid fills of the line-icon circles are gone.
diff --git a/lib/ui/contrast.test.ts b/lib/ui/contrast.test.ts
index 9bfa2d6..7b3b7bb 100644
--- a/lib/ui/contrast.test.ts
+++ b/lib/ui/contrast.test.ts
@@ -66,2 +66,26 @@ describe.each(THEME_NAMES)("theme %s", (name) => {
 
+  // Spec 2026-12-24 §3.3, R43, R44: what is written on the tinted tiles of
+  // the Lớn lên page. The names are in ink, not in the category colour. A
+  // tile is the tint over the opaque page colour (CATEGORY_TINT), so nothing
+  // of the backdrop shows through and this is the colour that is drawn.
+  it.each([
+    "cat-tummy",
+    "cat-temp",
+    "cat-diaper",
+    "cat-feed",
+    "cat-sleep",
+  ] as const)(
+    "ink and muted read at ≥ 4.5:1 on the 10% tint of %s",
+    (token) => {
+      const tile = mixOver(withAlpha(t[token], 0.1), t.bg);
+      expect(contrastRatio(t.ink, tile)).toBeGreaterThanOrEqual(4.5);
+      expect(contrastRatio(t.muted, tile)).toBeGreaterThanOrEqual(4.5);
+    },
+  );
+
+  it("the overdue line (warn) reads at ≥ 4.5:1 on the Tiêm chủng tile", () => {
+    const tile = mixOver(withAlpha(t["cat-temp"], 0.1), t.bg);
+    expect(contrastRatio(t.warn, tile)).toBeGreaterThanOrEqual(4.5);
+  });
+
   it("the switch's on colour stands out from the page at ≥ 3:1", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/ui/categories.test.ts lib/ui/contrast.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: một dòng `×` ("CATEGORY_TINT lays every category at 10% over the opaque page colour, with no text colour"), `Test Files  1 failed | 1 passed (2)`, `Tests  1 failed | 219 passed (220)`.

```bash
git add lib/ui/categories.test.ts lib/ui/contrast.test.ts
git commit -m "test(ui): the 10% tint of a tile, and the contrast of its text" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Thêm `CATEGORY_TINT` (patch 10)**

Tailwind chỉ sinh lớp CSS có mặt nguyên văn trong mã nguồn, nên mỗi lớp được viết đủ, như `CATEGORY_CHIP` và `CATEGORY_RING`. `bg-bg` là nền đặc màu trang; `bg-linear-to-b` với hai đầu cùng một màu là lớp màu loại ở 10% phủ lên nó (cách viết dải màu bằng token đã có ở `ChipGroup.tsx`). Không có nền đặc thì các đốm màu của `Backdrop` hiện qua ô và chữ phụ không đủ rõ.

```diff
diff --git a/lib/ui/categories.ts b/lib/ui/categories.ts
index 770f4ca..57aa585 100644
--- a/lib/ui/categories.ts
+++ b/lib/ui/categories.ts
@@ -84,2 +84,18 @@ export const CATEGORY_CHIP: Record<CategoryToken, string> = {
 
+// Spec 2026-12-24 D20: the fill of a tile of the Lớn lên page, the category
+// colour at 10% over the page colour. The page colour makes the tile opaque:
+// the blobs of the backdrop must not show through, or the muted text on the
+// tile would fall under 4.5:1 where a blob lies behind it.
+export const CATEGORY_TINT: Record<CategoryToken, string> = {
+  "cat-feed": "bg-bg bg-linear-to-b from-cat-feed/10 to-cat-feed/10",
+  "cat-bottle": "bg-bg bg-linear-to-b from-cat-bottle/10 to-cat-bottle/10",
+  "cat-sleep": "bg-bg bg-linear-to-b from-cat-sleep/10 to-cat-sleep/10",
+  "cat-diaper": "bg-bg bg-linear-to-b from-cat-diaper/10 to-cat-diaper/10",
+  "cat-pump": "bg-bg bg-linear-to-b from-cat-pump/10 to-cat-pump/10",
+  "cat-tummy": "bg-bg bg-linear-to-b from-cat-tummy/10 to-cat-tummy/10",
+  "cat-med": "bg-bg bg-linear-to-b from-cat-med/10 to-cat-med/10",
+  "cat-temp": "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10",
+  "cat-bath": "bg-bg bg-linear-to-b from-cat-bath/10 to-cat-bath/10",
+};
+
 // Spec 2026-12-24 R9: a running art-icon tile keeps its tint and gains a ring
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/ui/categories.test.ts lib/ui/contrast.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  220 passed (220)`.

```bash
git add lib/ui/categories.ts
git commit -m "feat(ui): CATEGORY_TINT, a category at 10% over the page colour" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 6: Ô `GrowTile` và dữ liệu của bốn ô (spec R44–R47)

**Files:**

- Create: `components/health/GrowTile.tsx`
- Modify: `lib/nav.ts`
- Test: `components/health/growtile.test.tsx` (mới), `lib/nav.test.ts`

**Interfaces:**

- Consumes: `TileContent` (Task 4); `CATEGORY_TINT` (Task 5); `ArtIcon`, `Icon`.
- Produces: `NavItem.art`, `HEALTH_GROWTH.art`, `GrowTileKey`, `GrowTileItem`, `HEALTH_TILES`; `GrowTile({ item, content })`.

- [x] **Step 1: Viết test (patch 11)**

```diff
diff --git a/components/health/growtile.test.tsx b/components/health/growtile.test.tsx
new file mode 100644
index 0000000..080b644
--- /dev/null
+++ b/components/health/growtile.test.tsx
@@ -0,0 +1,120 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import { artMark } from "@/components/ui/testTree";
+import { HEALTH_TILES } from "@/lib/nav";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { GrowTile } from "./GrowTile";
+
+const [VACCINE, MILESTONES, MEMORIES, STATS] = HEALTH_TILES;
+const NOTE = "line-clamp-2 text-[13px] leading-[18px]";
+const tile = (
+  item = VACCINE,
+  content: Parameters<typeof GrowTile>[0]["content"] = {
+    value: "3/12",
+    unit: "mũi",
+    note: "10/12 · Sởi",
+  },
+) => renderToStaticMarkup(<GrowTile item={item} content={content} />);
+
+// Spec 2026-12-24 R44.
+describe("GrowTile", () => {
+  it("is one link: 140 px tall at least, 26 px corners, its category at 10% over the page colour, and an edge", () => {
+    const html = tile();
+    expect(html).toMatch(
+      /^<a class="flex min-h-\[140px\] flex-col rounded-\[26px\] border border-edge px-4 py-3\.5 text-ink bg-bg bg-linear-to-b from-cat-temp\/10 to-cat-temp\/10" href="\/tiem-chung">/,
+    );
+    expect(html.match(/<a /g)).toHaveLength(1);
+    expect(html).not.toContain("glass");
+    expect(html).not.toContain("<button");
+  });
+
+  it("the first row is the art icon at 44 px and a muted arrow", () => {
+    const html = tile();
+    expect(html).toContain(
+      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">',
+    );
+    expect(html).toContain(artMark("vaccine"));
+    expect(html).toMatch(
+      new RegExp(
+        `<svg[^>]*width="18" height="18"[^>]*class="text-muted"[^>]*><path d="${ICON_PATHS.chevronRight}"`,
+      ),
+    );
+    expect(html.indexOf(artMark("vaccine"))).toBeLessThan(
+      html.indexOf(ICON_PATHS.chevronRight),
+    );
+  });
+
+  it("then the name in ink, the value with its unit, and the note", () => {
+    const html = tile();
+    // The name has no colour class of its own: it takes the tile's text-ink.
+    expect(html).toContain(
+      '<span class="mt-2 text-[15px] leading-5 font-bold">Tiêm chủng</span>',
+    );
+    expect(html).not.toContain("text-cat-");
+    expect(html).toContain(
+      '<span class="text-[28px] leading-8 font-bold tabular-nums">3/12<span class="ml-1 text-[15px] font-semibold text-muted">mũi</span></span>',
+    );
+    expect(html).toContain(
+      `<span class="${NOTE} text-muted">10/12 · Sởi</span>`,
+    );
+    const order = [">Tiêm chủng<", ">3/12<", ">10/12 · Sởi<"].map((t) =>
+      html.indexOf(t),
+    );
+    expect(order.every((i) => i >= 0)).toBe(true);
+    expect([...order].sort((a, b) => a - b)).toEqual(order);
+  });
+
+  it("no unit, no unit span", () => {
+    const html = tile(VACCINE, { value: "—", note: "Mũi tiếp theo" });
+    expect(html).toContain(
+      '<span class="text-[28px] leading-8 font-bold tabular-nums">—</span>',
+    );
+  });
+
+  it("a warning note is semibold in the warn colour", () => {
+    const html = tile(VACCINE, {
+      value: "0/12",
+      unit: "mũi",
+      note: "Quá hạn: Lao (BCG)",
+      warn: true,
+    });
+    expect(html).toContain(
+      `<span class="${NOTE} font-semibold text-warn">Quá hạn: Lao (BCG)</span>`,
+    );
+  });
+
+  it.each([
+    [
+      VACCINE,
+      "bg-bg bg-linear-to-b from-cat-temp/10 to-cat-temp/10",
+      "vaccine",
+      "/tiem-chung",
+    ],
+    [
+      MILESTONES,
+      "bg-bg bg-linear-to-b from-cat-diaper/10 to-cat-diaper/10",
+      "milestone",
+      "/phat-trien",
+    ],
+    [
+      MEMORIES,
+      "bg-bg bg-linear-to-b from-cat-feed/10 to-cat-feed/10",
+      "memory",
+      "/anh",
+    ],
+    [
+      STATS,
+      "bg-bg bg-linear-to-b from-cat-sleep/10 to-cat-sleep/10",
+      "stats",
+      "/thong-ke",
+    ],
+  ] as const)(
+    "%o has its own tint, art icon and address",
+    (item, tint, art, href) => {
+      const html = tile(item, { value: "1", note: "x" });
+      expect(html).toContain(`text-ink ${tint}" href="${href}"`);
+      expect(html).toContain(artMark(art));
+      expect(html).toContain(`>${item.label}</span>`);
+    },
+  );
+});
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index 99e7b61..7f5b201 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -175,2 +175,37 @@ describe("Sức khỏe and Tiện ích items", () => {
 
+  // Spec 2026-12-24 R43–R47.
+  it("Lớn lên: the art icon of the growth card, and the four tiles under it", () => {
+    expect(nav.HEALTH_GROWTH.art).toBe("growth");
+    expect(nav.HEALTH_TILES).toEqual([
+      {
+        key: "vaccine",
+        label: "Tiêm chủng",
+        href: "/tiem-chung",
+        color: "cat-temp",
+        art: "vaccine",
+      },
+      {
+        key: "milestones",
+        label: "Mốc phát triển",
+        href: "/phat-trien",
+        color: "cat-diaper",
+        art: "milestone",
+      },
+      {
+        key: "memories",
+        label: "Sổ kỷ niệm",
+        href: "/anh",
+        color: "cat-feed",
+        art: "memory",
+      },
+      {
+        key: "stats",
+        label: "Thống kê",
+        href: "/thong-ke",
+        color: "cat-sleep",
+        art: "stats",
+      },
+    ]);
+  });
+
   it("Tiện ích: four cards with a one-line description each", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/health/growtile.test.tsx lib/nav.test.ts 2>&1 | grep -E "^ +×|Error: Cannot|Test Files|^ +Tests "`
Expected: một dòng `×` ("Lớn lên: the art icon of the growth card, and the four tiles under it"), `Error: Cannot find module './GrowTile' imported from …/components/health/growtile.test.tsx`, `Test Files  2 failed (2)`, `Tests  1 failed | 10 passed (11)`.

```bash
git add components/health/growtile.test.tsx lib/nav.test.ts
git commit -m "test(health): GrowTile and the four tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `GrowTile.tsx` và thêm `HEALTH_TILES` (patch 12)**

Nhãn của ô không có lớp màu riêng: nó nhận `text-ink` của cả ô (Spec Deviations). `HEALTH_TILES` được thêm bên cạnh `HEALTH_CARDS` và `HEALTH_STATS`, là hai thứ trang Lớn lên hiện tại còn dùng; plan D2 xóa chúng khi trang đổi sang ô mới.

```diff
diff --git a/components/health/GrowTile.tsx b/components/health/GrowTile.tsx
new file mode 100644
index 0000000..d918ddc
--- /dev/null
+++ b/components/health/GrowTile.tsx
@@ -0,0 +1,49 @@
+import Link from "next/link";
+import { ArtIcon } from "@/components/ui/ArtIcon";
+import { Icon } from "@/components/ui/Icon";
+import type { GrowTileItem } from "@/lib/nav";
+import type { TileContent } from "@/lib/rules/exploreCards";
+import { CATEGORY_TINT } from "@/lib/ui/categories";
+import { cx } from "@/lib/ui/cx";
+
+// Spec 2026-12-24 R44: one tile of the Lớn lên page. The name is drawn in the
+// ink colour: a category colour on its own tint is too faint in some themes.
+export function GrowTile({
+  item,
+  content,
+}: {
+  item: GrowTileItem;
+  content: TileContent;
+}) {
+  return (
+    <Link
+      href={item.href}
+      className={cx(
+        "flex min-h-[140px] flex-col rounded-[26px] border border-edge px-4 py-3.5 text-ink",
+        CATEGORY_TINT[item.color],
+      )}
+    >
+      <span className="flex items-start justify-between">
+        <ArtIcon name={item.art} size={44} />
+        <Icon name="chevronRight" size={18} className="text-muted" />
+      </span>
+      <span className="mt-2 text-[15px] leading-5 font-bold">{item.label}</span>
+      <span className="text-[28px] leading-8 font-bold tabular-nums">
+        {content.value}
+        {content.unit && (
+          <span className="ml-1 text-[15px] font-semibold text-muted">
+            {content.unit}
+          </span>
+        )}
+      </span>
+      <span
+        className={cx(
+          "line-clamp-2 text-[13px] leading-[18px]",
+          content.warn ? "font-semibold text-warn" : "text-muted",
+        )}
+      >
+        {content.note}
+      </span>
+    </Link>
+  );
+}
diff --git a/lib/nav.ts b/lib/nav.ts
index 7a8f79c..82bcb38 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -1 +1,2 @@
+import type { ArtIconName } from "@/lib/art/iconMarkup";
 import type { CategoryToken } from "@/lib/ui/categories";
@@ -20,2 +21,5 @@ export type NavItem = {
   detail?: string;
+  // Spec 2026-12-24 R34: a card with an art icon draws it in place of the
+  // tinted round line icon.
+  art?: ArtIconName;
 };
@@ -35,2 +39,3 @@ export const HEALTH_GROWTH: NavItem = {
   detail: "Cân nặng, chiều dài theo chuẩn WHO",
+  art: "growth",
 };
@@ -62,2 +67,43 @@ export const HEALTH_STATS: NavItem = {
 
+// Spec 2026-12-24 R44–R47: the four tiles under the growth card, in order.
+export type GrowTileKey = "vaccine" | "milestones" | "memories" | "stats";
+export type GrowTileItem = {
+  key: GrowTileKey;
+  label: string;
+  href: string;
+  color: CategoryToken;
+  art: ArtIconName;
+};
+
+export const HEALTH_TILES: GrowTileItem[] = [
+  {
+    key: "vaccine",
+    label: "Tiêm chủng",
+    href: "/tiem-chung",
+    color: "cat-temp",
+    art: "vaccine",
+  },
+  {
+    key: "milestones",
+    label: "Mốc phát triển",
+    href: "/phat-trien",
+    color: "cat-diaper",
+    art: "milestone",
+  },
+  {
+    key: "memories",
+    label: "Sổ kỷ niệm",
+    href: "/anh",
+    color: "cat-feed",
+    art: "memory",
+  },
+  {
+    key: "stats",
+    label: "Thống kê",
+    href: "/thong-ke",
+    color: "cat-sleep",
+    art: "stats",
+  },
+];
+
 export const HEALTH_SICK: NavItem[] = [
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/health/growtile.test.tsx lib/nav.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  20 passed (20)`.

```bash
git add lib/nav.ts components/health/GrowTile.tsx
git commit -m "feat(health): GrowTile and the four tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2478 passed (2478)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

Thứ nhìn thấy được của plan này (tên và icon của tab, tiêu đề "Lớn lên", nhãn nút quay lại) được nhìn trong trình duyệt ở plan D2, cùng trang Lớn lên mới.

Run: `git status --short`
Expected: chỉ còn các dòng `??` của `docs/blueprint/`.
