# Kim Bun — UX lần 2, plan D3: mười liên kết mang `tu`; tên "Kiểm tra triệu chứng"; "đồng hồ" và "mất mạng"; cân nặng tính bằng kg Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Bấm quay lại là về đúng nơi vừa rời: mười liên kết (nút điện thoại và băng cảnh báo của Hôm nay, "Thống kê", thẻ đợt ốm, hai liên kết trong trang đợt ốm, thẻ cảnh báo tăng trưởng, nút của trang Bệnh thường gặp, dòng "Nằm sấp còn ít" của Lớn lên, dòng cài app của Cài đặt) gắn tham số `tu`. Màn kiểm tra triệu chứng mang một tên duy nhất, "Kiểm tra triệu chứng". Chữ "timer" thành "đồng hồ", "offline" thành "mất mạng" trong các câu người dùng đọc. Cân nặng của bé hiện bằng kg ở Khẩn cấp và ở thẻ của Cài đặt, như ở Tăng trưởng.

**Architecture:** Task 1 chỉ đổi địa chỉ của mười liên kết; `EpisodeUsual` nhận thêm `episodeId` để ghi `dot`, và địa chỉ của thẻ đợt ốm trên Hôm nay được ghép trong `homeEpisodeCard` (`lib/rules/illnessView.ts`). Task 2 và Task 3 chỉ đổi chuỗi; khóa và mã (`"offline"`, `timer_alert`, `timer:{id}`) giữ nguyên; câu của `lib/push/browser.ts` chuyển thành hằng `NOT_READY_TEXT` trong `lib/push/support.ts` để có test. Task 4 cho `profileLines` và `babySubtitle` dùng `formatGrowthValue("wfa", kg)`, hàm mà trang Tăng trưởng đang dùng.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan D1 và D2 (10 commit trên `main` @ `a6c3354`). Baseline: `Test Files  248 passed (248)`, `Tests  2655 passed (2655)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1, A2 | A (§5.1) | Thuốc hạ sốt nhận theo tên; hai lỗi của trang triệu chứng. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md`, `…-a2.md` |
| B | B (§5.2) | Đồng hồ đang chạy có chữ. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md` |
| C1–C4 | C (§5.3) | Hôm nay gọn: tranh 390×244, nút chữ "Quên…", viên chờ đồng bộ vẽ nổi. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c1.md` tới `…-c4.md` |
| D1 | D (§5.4), tab và trang | Tab thứ tư thành "Chăm sóc"; trang Chăm sóc có "Khi bé ốm" và "Dỗ bé"; Lớn lên bỏ mục "Khi bé ốm". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d1.md` |
| D2 | D, nút quay lại | Hàm `backFor`; bảy trang đích đọc `tu`; tám trang dưới Chăm sóc quay về "Chăm sóc". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d2.md` |
| D3 | D, liên kết và chữ | Mười liên kết mang `tu`; tên "Kiểm tra triệu chứng"; "đồng hồ", "mất mạng"; cân nặng bằng kg. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d3.md` |
| D4 | D, kiểm cuối | Kiểu, test, build; trang fixture; phần của T20; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d4.md` |
| E, F | E, F | Kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (8 khối; một khối có thể sửa hoặc thêm nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d3.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `a6c3354`), đã áp đúng các patch của plan D1, D2 rồi plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** Tám patch không đụng API nào của Next: liên kết vẫn là `next/link` với một chuỗi địa chỉ.
- **`&` trong test.** `renderToStaticMarkup` viết `&` trong thuộc tính thành `&amp;`, nên test của liên kết có hai tham số tìm `?tu=dot-om&amp;dot=…`; trên trang thật địa chỉ vẫn là `&`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan D1–D4 chưa commit (`git status` thấy chúng là untracked). Chỉ commit chúng khi người dùng đồng ý (plan D4, Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan D4, Task 2. `main` được triển khai tự động khi có push. Câu tiêu đề thông báo đẩy của Task 3 chỉ tới máy người dùng sau khi lên `main`.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R39; phần "mười liên kết mang đúng `tu`" của test T12 |
| Task 2 | R42; phần "Kiểm tra triệu chứng" của test T13 |
| Task 3 | R43, R45; phần "đồng hồ", "mất mạng" của test T13 |
| Task 4 | R46; phần kg của test T13 |
| Plan D1 | R34, R35, R36, R37; phần `TABS`, `activeTab` của T11; phần `ToolsScreen`, `HealthScreen` của T12 |
| Plan D2 | R38, R40, R41, R89; phần `backFor` của T11 |
| Plan D4 | phần của T20 cho mốc D; chuẩn bị M6 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4) |
| Không ở mốc D | R47–R78, R81–R85, R90; T14–T19, T21; phần còn lại của T20; M7–M9: plan E, F. M1, M3, M4, M5 do người dùng làm trên iPhone, và cùng M6 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R46: `babySubtitle` thành `… · lúc sinh {x} kg` (không nói `{x}` viết thế nào) | `{x} kg` viết bằng `formatGrowthValue("wfa", kg)`, như `profileLines`: tối đa hai chữ số thập phân, bỏ số 0 thừa ("3 kg", "3,2 kg", "3,25 kg"). Trước đây luôn một chữ số ("3,3 kg" cho 3250 g) | Spec D21: một con số đọc giống nhau ở Tăng trưởng, Khẩn cấp và Cài đặt | gap filled — assistant |
| R45: `lib/push/browser.ts`: "App chưa sẵn sàng nhận thông báo. Mở lại app." | Câu đó nằm trong `lib/push/support.ts` (hằng `NOT_READY_TEXT`); `browser.ts` dùng hằng. Người dùng thấy đúng câu của R45 | `browser.ts` chỉ chạy được trong trình duyệt; `support.ts` là tệp thuần đã có test | cách làm — assistant |
| R39: thẻ đợt ốm của `EpisodeHomeCards` mở `/dot-om/chi-tiet?id={id}&tu=hom-nay` | Địa chỉ được ghép trong `homeEpisodeCard` (`lib/rules/illnessView.ts`), hàm cho thẻ đó chữ và địa chỉ. Danh sách đợt ốm (`/dot-om`) vẫn mở trang đợt ốm không có `tu` | Thẻ chỉ vẽ `view.href`; đổi ở nơi địa chỉ sinh ra | cách làm — assistant |
| R39 liệt kê mười liên kết | Chỉ mười liên kết đó được gắn `tu`. Các liên kết khác tới cùng những trang ấy giữ nguyên, trong đó có dòng "Cách cài Kim Bun lên màn hình chính" của `DevicePushControl` (hiện trong mục Thông báo của Cài đặt khi máy chưa cài app): nó vẫn mở `/cai-app` với nút "Quay lại" → Hôm nay | Spec ghi đúng mười dòng; thấy khi viết plan, báo người dùng ở plan D4 | không làm — assistant; báo người dùng |
| R42 liệt kê bảy chỗ; T13: "không còn chữ Phân loại triệu chứng" | Bảy chỗ đó là mọi chỗ trong `app`, `components`, `lib` và `content` còn hai cụm chữ này; một test quét cả bốn thư mục (bỏ chú thích) để giữ như vậy. Các bước cũ của `docs/device-checklist.md` còn ghi tên cũ: R90 để cho plan cuối chú thích | T13 | theo spec |
| R45: "chỉ đổi câu chữ người dùng nhìn thấy" | Dòng `console.warn("Không lưu được dữ liệu để xem offline", …)` trong `lib/data/persister.ts` không đổi | Chỉ hiện trong console của người phát triển, và R45 không liệt kê | theo spec |

## Contracts with Other Plans

**Consumes:** plan D2: `backFor` nhận đúng các giá trị `tu` mà plan này gắn (`hom-nay`, `dot-om` kèm `dot`, `tang-truong`, `benh`, `lon-len`, `cai-dat`), và bảy trang đích đã đọc `tu`. Plan D1: tab và trang Chăm sóc. Đã có sẵn: `formatGrowthValue` (`lib/rules/growthForm.ts`), `episodeHref`.

**Produces:**

- Mười địa chỉ của R39, viết đúng từng ký tự như bảng của spec.
- `EpisodeUsual({ view, episodeId })`: `episodeId: string` bắt buộc.
- `TRIAGE.title` là "Kiểm tra triệu chứng" (plan E dùng làm tiêu đề các bước, R48).
- `lib/push/support.ts`: `NOT_READY_TEXT`. `GUIDES` của `OfflineView` mang năm tên mới.
- `profileLines` và `babySubtitle` in kg.
- Nhánh sau plan này: 18 commit trên `a6c3354`; `Test Files  249 passed (249)`, `Tests  2667 passed (2667)`; `git diff --shortstat a6c3354..HEAD` in `91 files changed, 1475 insertions(+), 506 deletions(-)`.

---

### Task 1: Mười liên kết mang `tu` (spec R39)

**Files:**

- Create: `components/settings/settingsscreen.test.tsx`
- Modify: `components/home/HomeHeader.tsx`, `components/home/AlertBanners.tsx`, `components/home/StatsSection.tsx`, `lib/rules/illnessView.ts`, `components/illness/EpisodeUsual.tsx`, `components/illness/EpisodeScreen.tsx`, `components/growth/GrowthAlertCard.tsx`, `components/conditions/ConditionsScreen.tsx`, `lib/rules/attention.ts`, `components/settings/SettingsScreen.tsx`
- Test: `components/home/homeheader.test.tsx`, `components/home/alerts.test.tsx`, `components/home/stats.test.tsx`, `components/home/homescreen.test.tsx`, `lib/rules/illnessView.test.ts`, `components/illness/episodeusual.test.tsx`, `components/illness/episodescreen.test.tsx`, `components/growth/growthparts.test.tsx`, `components/conditions/buttons.test.tsx`, `components/conditions/conditions.test.tsx`, `lib/rules/attention.test.ts`, `components/health/health.test.tsx`, `components/settings/settingsscreen.test.tsx`

**Interfaces:**

- Consumes: các giá trị `tu` của `backFor` (plan D2).
- Produces: `EpisodeUsual({ view, episodeId })`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `10`; tsc sạch; Test Files 248 passed (248), Tests 2655 passed (2655).

Run: `git branch --show-current && git log --oneline a6c3354..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `10` (sáu commit của plan D1 và bốn của plan D2); `tsc --noEmit` không in lỗi; `Test Files  248 passed (248)`, `Tests  2655 passed (2655)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 13 tệp "Applied … cleanly", trong đó một tệp mới).

Mỗi liên kết của bảng R39 có một chỗ kiểm địa chỉ mới, trong test sẵn có của nơi vẽ nó: nút điện thoại (`/khan-cap?tu=hom-nay`); băng đỏ và băng vàng `fever` (`/trieu-chung?tu=hom-nay`, và không còn địa chỉ trần); "Thống kê" (`/thong-ke?tu=hom-nay`); thẻ đợt ốm (`homeEpisodeCard` trả `…?id={id}&tu=hom-nay`, và trang Hôm nay vẽ đúng địa chỉ đó); "Kiểm tra triệu chứng" của `EpisodeUsual` (`/trieu-chung?tu=dot-om&dot={id}`, kiểm cả khi vẽ qua `EpisodeBody`); "Báo cáo cho bác sĩ" của trang đợt ốm (`/bao-cao?dot={id}&tu=dot-om`); thẻ cảnh báo tăng trưởng (`/bao-cao?tu=tang-truong`); nút của trang Bệnh thường gặp (`/trieu-chung?tu=benh`); dòng "Nằm sấp còn ít" (`/tang-truong/chieu-cao?tu=lon-len`, ở luật và ở trang Lớn lên). `settingsscreen.test.tsx` (mới; hai nhóm đọc máy và máy chủ được thay bằng component rỗng): trang Cài đặt quay về Hôm nay, và dòng cài app mở `/cai-app?tu=cai-dat`.

```diff
diff --git a/components/conditions/buttons.test.tsx b/components/conditions/buttons.test.tsx
index 9060f48..4837f71 100644
--- a/components/conditions/buttons.test.tsx
+++ b/components/conditions/buttons.test.tsx
@@ -8,6 +8,6 @@ describe("ConditionsScreen buttons", () => {
     expect(html).toMatch(
-      /<div class="flex flex-col gap-2\.5"><a [^>]*href="\/trieu-chung"/,
+      /<div class="flex flex-col gap-2\.5"><a [^>]*href="\/trieu-chung\?tu=benh"/,
     );
     expect(html).toMatch(
-      /class="[^"]*w-full[^"]*" href="\/trieu-chung"|href="\/trieu-chung" class="[^"]*w-full/,
+      /class="[^"]*w-full[^"]*" href="\/trieu-chung\?tu=benh"|href="\/trieu-chung\?tu=benh" class="[^"]*w-full/,
     );
diff --git a/components/conditions/conditions.test.tsx b/components/conditions/conditions.test.tsx
index b53292e..f413e58 100644
--- a/components/conditions/conditions.test.tsx
+++ b/components/conditions/conditions.test.tsx
@@ -12,3 +12,4 @@ describe("ConditionsScreen", () => {
     expect(html).toContain(`>${CONDITIONS.title}</h1>`);
-    expect(html).toContain('href="/trieu-chung"');
+    // Spec 2026-12-24 (lần 2) R39: triage comes back to this page.
+    expect(html).toContain('href="/trieu-chung?tu=benh"');
     expect(html).toContain('href="tel:115"');
diff --git a/components/growth/growthparts.test.tsx b/components/growth/growthparts.test.tsx
index ef27a69..42decb7 100644
--- a/components/growth/growthparts.test.tsx
+++ b/components/growth/growthparts.test.tsx
@@ -382,3 +382,4 @@ describe("GrowthAlertCard", () => {
     const html = renderToStaticMarkup(card);
-    expect(html).toContain('href="/bao-cao"');
+    // Spec 2026-12-24 (lần 2) R39: the report comes back to Tăng trưởng.
+    expect(html).toContain('href="/bao-cao?tu=tang-truong"');
     expect(html).toContain(">Báo cáo cho bác sĩ</a>");
diff --git a/components/health/health.test.tsx b/components/health/health.test.tsx
index 2c35bb2..fba519e 100644
--- a/components/health/health.test.tsx
+++ b/components/health/health.test.tsx
@@ -400,3 +400,3 @@ describe("HealthScreen: habits in Cần chú ý", () => {
     const page = render({ logs: loaded(everyDay("tummy", 15)) });
-    const row = link(page, "/tang-truong/chieu-cao");
+    const row = link(page, "/tang-truong/chieu-cao?tu=lon-len");
     expect(row).toContain(">Nằm sấp còn ít</span>");
diff --git a/components/home/alerts.test.tsx b/components/home/alerts.test.tsx
index e93ac02..5c65120 100644
--- a/components/home/alerts.test.tsx
+++ b/components/home/alerts.test.tsx
@@ -41,3 +41,4 @@ describe("AlertBanners", () => {
     expect(html).toContain("border-on-danger");
-    expect(html).toContain('href="/trieu-chung"');
+    // Spec 2026-12-24 (lần 2) R39: the page comes back to Hôm nay.
+    expect(html).toContain('href="/trieu-chung?tu=hom-nay"');
   });
@@ -49,3 +50,4 @@ describe("AlertBanners", () => {
     expect(html).toContain(">Bé sốt nhẹ</p>");
-    expect(html.match(/href="\/trieu-chung"/g)).toHaveLength(1);
+    expect(html.match(/href="\/trieu-chung\?tu=hom-nay"/g)).toHaveLength(1);
+    expect(html).not.toContain('href="/trieu-chung"');
     expect(html).not.toContain("tel:115");
diff --git a/components/home/homeheader.test.tsx b/components/home/homeheader.test.tsx
index c0ddc24..fb1048c 100644
--- a/components/home/homeheader.test.tsx
+++ b/components/home/homeheader.test.tsx
@@ -50,4 +50,5 @@ describe("HomeHeaderView", () => {
 
-  it("has an emergency button that opens /khan-cap", () => {
-    expect(day).toContain('href="/khan-cap"');
+  // Spec 2026-12-24 (lần 2) R39: the page comes back to Hôm nay.
+  it("has an emergency button that opens /khan-cap, saying it came from Hôm nay", () => {
+    expect(day).toContain('href="/khan-cap?tu=hom-nay"');
     expect(day).toContain('aria-label="Khẩn cấp"');
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 2da6e80..3d480a5 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -638,3 +638,3 @@ describe("HomeScreen with an open illness episode", () => {
     ]);
-    expect(html).toContain('href="/dot-om/chi-tiet?id=ep1"');
+    expect(html).toContain('href="/dot-om/chi-tiet?id=ep1&amp;tu=hom-nay"');
     expect(html).not.toContain(QUESTION);
diff --git a/components/home/stats.test.tsx b/components/home/stats.test.tsx
index ca5cefb..10a75ed 100644
--- a/components/home/stats.test.tsx
+++ b/components/home/stats.test.tsx
@@ -68,3 +68,5 @@ describe("StatsSection", () => {
     );
-    const link = html.match(/<a [^>]*href="\/thong-ke"[^>]*>/)?.[0] ?? "";
+    // Spec 2026-12-24 (lần 2) R39: the page comes back to Hôm nay.
+    const link =
+      html.match(/<a [^>]*href="\/thong-ke\?tu=hom-nay"[^>]*>/)?.[0] ?? "";
     expect(link).toContain("min-h-11");
diff --git a/components/illness/episodescreen.test.tsx b/components/illness/episodescreen.test.tsx
index 8eb0406..a695a8c 100644
--- a/components/illness/episodescreen.test.tsx
+++ b/components/illness/episodescreen.test.tsx
@@ -296,3 +296,3 @@ describe("EpisodeScreen", () => {
     expect(html).toMatch(
-      /<a[^>]*href="\/bao-cao\?dot=past"[^>]*>.*Báo cáo cho bác sĩ<\/a>/,
+      /<a[^>]*href="\/bao-cao\?dot=past&amp;tu=dot-om"[^>]*>.*Báo cáo cho bác sĩ<\/a>/,
     );
@@ -378,2 +378,3 @@ describe("EpisodeBody", () => {
   // as the main button, with the document icon, above "Bé đã khỏi".
+  // Spec 2026-12-24 (lần 2) R39: both links say which episode they left.
   it("Báo cáo cho bác sĩ opens the report on this episode", () => {
@@ -381,4 +382,5 @@ describe("EpisodeBody", () => {
     expect(html).toMatch(
-      /<a class="[^"]*bg-accent[^"]*min-h-\[50px\][^"]*w-full[^"]*" href="\/bao-cao\?dot=open">/,
+      /<a class="[^"]*bg-accent[^"]*min-h-\[50px\][^"]*w-full[^"]*" href="\/bao-cao\?dot=open&amp;tu=dot-om">/,
     );
+    expect(html).toContain('href="/trieu-chung?tu=dot-om&amp;dot=open"');
     expect(html).toMatch(
diff --git a/components/illness/episodeusual.test.tsx b/components/illness/episodeusual.test.tsx
index 5669246..134f759 100644
--- a/components/illness/episodeusual.test.tsx
+++ b/components/illness/episodeusual.test.tsx
@@ -28,3 +28,3 @@ const ROWS: UsualView = {
 const card = (view: UsualView) =>
-  renderToStaticMarkup(<EpisodeUsual view={view} />);
+  renderToStaticMarkup(<EpisodeUsual view={view} episodeId="ep-1" />);
 
@@ -56,2 +56,3 @@ describe("EpisodeUsual", () => {
 
+  // Spec 2026-12-24 (lần 2) R39: the link names the episode it was on.
   it("ends with the way to symptom triage, a touch target of 44 px", () => {
@@ -59,3 +60,3 @@ describe("EpisodeUsual", () => {
     expect(html).toMatch(
-      /<a class="[^"]*min-h-11[^"]*" href="\/trieu-chung">.*Phân loại triệu chứng.*<\/a><\/section>$/,
+      /<a class="[^"]*min-h-11[^"]*" href="\/trieu-chung\?tu=dot-om&amp;dot=ep-1">.*Phân loại triệu chứng.*<\/a><\/section>$/,
     );
@@ -73,3 +74,3 @@ describe("EpisodeUsual", () => {
     expect(html).not.toContain("rounded-full");
-    expect(html).toContain('href="/trieu-chung"');
+    expect(html).toContain('href="/trieu-chung?tu=dot-om&amp;dot=ep-1"');
   });
diff --git a/components/settings/settingsscreen.test.tsx b/components/settings/settingsscreen.test.tsx
new file mode 100644
index 0000000..c923287
--- /dev/null
+++ b/components/settings/settingsscreen.test.tsx
@@ -0,0 +1,47 @@
+import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import type { Baby, FamilyMember } from "@/lib/supabase/rows";
+import { SettingsScreen } from "./SettingsScreen";
+
+vi.mock("@/lib/data/family", () => ({ useMembers: () => ({ data: [] }) }));
+vi.mock("@/lib/push/browser", () => ({ forgetPushOnThisDevice: () => {} }));
+vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
+// The two groups read the device and the server; the page is tested without.
+vi.mock("./NotificationsGroup", () => ({ NotificationsGroup: () => null }));
+vi.mock("./AppearanceGroup", () => ({ AppearanceGroup: () => null }));
+
+const baby = {
+  id: "b1",
+  family_id: "f1",
+  name: "Bun",
+  sex: "male",
+  dob: "2026-09-10",
+  birth_weight_g: 3200,
+  feed_interval_min: 180,
+} as unknown as Baby;
+const member = { display_name: "Mẹ", role: "owner" } as FamilyMember;
+
+const page = () =>
+  renderToStaticMarkup(
+    <QueryClientProvider client={new QueryClient()}>
+      <SettingsScreen member={member} baby={baby} userId="u1" />
+    </QueryClientProvider>,
+  );
+
+describe("SettingsScreen", () => {
+  it("is titled Cài đặt and goes back to Hôm nay", () => {
+    const html = page();
+    expect(html).toContain(">Cài đặt</h1>");
+    expect(html).toMatch(/<a[^>]*href="\/"[^>]*>.*Hôm nay<\/a>/);
+  });
+
+  // Spec 2026-12-24 (lần 2) R39: the install guide comes back here.
+  it("the install row says it was opened from Cài đặt", () => {
+    const html = page();
+    expect(html).toMatch(
+      /<a [^>]*href="\/cai-app\?tu=cai-dat"[^>]*>.*Cài Kim Bun lên màn hình chính/,
+    );
+    expect(html).not.toContain('href="/cai-app"');
+  });
+});
diff --git a/lib/rules/attention.test.ts b/lib/rules/attention.test.ts
index 14ac41f..f8080ab 100644
--- a/lib/rules/attention.test.ts
+++ b/lib/rules/attention.test.ts
@@ -215,3 +215,4 @@ describe("habitAttention", () => {
         tone: "warn",
-        href: "/tang-truong/chieu-cao",
+        // Spec 2026-12-24 (lần 2) R39: the page comes back to Lớn lên.
+        href: "/tang-truong/chieu-cao?tu=lon-len",
       },
diff --git a/lib/rules/illnessView.test.ts b/lib/rules/illnessView.test.ts
index 21d9f45..c95c362 100644
--- a/lib/rules/illnessView.test.ts
+++ b/lib/rules/illnessView.test.ts
@@ -282,5 +282,6 @@ describe("homeEpisodeCard", () => {
 
+  // Spec 2026-12-24 (lần 2) R39: the episode's page comes back to Hôm nay.
   it("leads to the episode's page and names the day it is on", () => {
     expect(card([])).toEqual({
-      href: "/dot-om/chi-tiet?id=ab-12",
+      href: "/dot-om/chi-tiet?id=ab-12&tu=hom-nay",
       title: "Đang ốm · ngày 3",
@@ -317,3 +318,3 @@ describe("homeEpisodeCard", () => {
     expect(card(undefined)).toEqual({
-      href: "/dot-om/chi-tiet?id=ab-12",
+      href: "/dot-om/chi-tiet?id=ab-12&tu=hom-nay",
       title: "Đang ốm · ngày 3",
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: 17 dòng × đúng mười bảy tên ở dưới, Test Files 13 failed | 18 passed (31), Tests 17 failed | 383 passed (400). Commit f368b4c.

Run: `bunx vitest run components/settings/settingsscreen.test.tsx components/home lib/rules/illnessView.test.ts lib/rules/attention.test.ts components/illness components/growth/growthparts.test.tsx components/conditions components/health/health.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 17 dòng `×`, `Test Files  13 failed | 18 passed (31)`, `Tests  17 failed | 383 passed (400)`. Mười bảy dòng: "has an emergency button that opens /khan-cap, saying it came from Hôm nay"; "red: solid danger card with Gọi 115 and triage"; "yellow: glass card with a warn border; triage only for fever"; "links to Thống kê from the title row, with a 44 px tall touch target"; "the card sits under the banners and the long timer, above the hero; no invite"; "leads to the episode's page and names the day it is on"; "has no line under the title until the episode's logs have loaded"; "ends with the way to symptom triage, a touch target of 44 px"; "with nothing to compare: one sentence, no rows, the link stays"; "a closed episode: Đã khỏi, no quick logs and no Bé đã khỏi; its logs stop after its last day"; "Báo cáo cho bác sĩ opens the report on this episode"; "links to the doctor report and asks why, both 44 px tall"; "triage and 115 stack as two full-width buttons"; "a header back to Chăm sóc, triage and 115 buttons, and one glass article per condition"; "tummy time short: Nằm sấp còn ít, in warn, opens the Chiều cao page"; "tummy time short: a warn row that opens the Chiều cao page"; "the install row says it was opened from Cài đặt".

```bash
git add components lib
git commit -m "test(nav): ten links say where they came from, with tu" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Gắn `tu` vào mười liên kết (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (10 tệp).

Mười địa chỉ đổi đúng như bảng R39. `EpisodeUsual` nhận `episodeId` và `EpisodeBody` truyền `episode.id` cho nó. `homeEpisodeCard` nối `&tu=hom-nay` sau `episodeHref(id)`; `episodeHref` và danh sách đợt ốm không đổi. Không liên kết nào khác bị đụng tới (xem Spec Deviations).

```diff
diff --git a/components/conditions/ConditionsScreen.tsx b/components/conditions/ConditionsScreen.tsx
index 5b51828..a95f9c2 100644
--- a/components/conditions/ConditionsScreen.tsx
+++ b/components/conditions/ConditionsScreen.tsx
@@ -20,3 +20,3 @@ export function ConditionsScreen() {
         <Link
-          href="/trieu-chung"
+          href="/trieu-chung?tu=benh"
           className={buttonClass({
diff --git a/components/growth/GrowthAlertCard.tsx b/components/growth/GrowthAlertCard.tsx
index c0e6aa3..2cb09fd 100644
--- a/components/growth/GrowthAlertCard.tsx
+++ b/components/growth/GrowthAlertCard.tsx
@@ -16,3 +16,4 @@ const TONE: Record<GrowthAlertLevel, { card: string; solid: string }> = {
 
-// Spec 2026-11-25 §5.3: one growth alert at the top of the page.
+// Spec 2026-11-25 §5.3: one growth alert at the top of the page. Spec
+// 2026-12-24 (lần 2) R39: the report it opens comes back to Tăng trưởng.
 export function GrowthAlertCard({
@@ -47,3 +48,3 @@ export function GrowthAlertCard({
         <Link
-          href="/bao-cao"
+          href="/bao-cao?tu=tang-truong"
           className={cx(
diff --git a/components/home/AlertBanners.tsx b/components/home/AlertBanners.tsx
index cac328d..0480cd4 100644
--- a/components/home/AlertBanners.tsx
+++ b/components/home/AlertBanners.tsx
@@ -71,5 +71,6 @@ export function AlertBanners({
               </a>
-              {/* Spec §7.4 (spec gốc): red banners also open symptom triage. */}
+              {/* Spec §7.4 (spec gốc): red banners also open symptom triage.
+                  Spec 2026-12-24 (lần 2) R39: tu makes it come back here. */}
               <Link
-                href="/trieu-chung"
+                href="/trieu-chung?tu=hom-nay"
                 className={`${PILL} border border-on-danger`}
@@ -92,3 +93,3 @@ export function AlertBanners({
               <Link
-                href="/trieu-chung"
+                href="/trieu-chung?tu=hom-nay"
                 className={`${PILL} mt-3 border border-warn`}
diff --git a/components/home/HomeHeader.tsx b/components/home/HomeHeader.tsx
index a2588e7..833cab1 100644
--- a/components/home/HomeHeader.tsx
+++ b/components/home/HomeHeader.tsx
@@ -51,4 +51,5 @@ export function HomeHeaderView({
         </Link>
+        {/* Spec 2026-12-24 (lần 2) R39: tu makes the page come back here. */}
         <Link
-          href="/khan-cap"
+          href="/khan-cap?tu=hom-nay"
           aria-label="Khẩn cấp"
diff --git a/components/home/StatsSection.tsx b/components/home/StatsSection.tsx
index f1b8d3f..6ddeff7 100644
--- a/components/home/StatsSection.tsx
+++ b/components/home/StatsSection.tsx
@@ -12,2 +12,3 @@ const LINE = "px-1 text-[13px] leading-[18px] text-muted tabular-nums";
 // Spec 2026-12-24 (lần 2) R23: the time of today's Vitamin D comes last.
+// R39: the link to Thống kê says it came from Hôm nay.
 export function StatsSection({
@@ -27,3 +28,3 @@ export function StatsSection({
         <Link
-          href="/thong-ke"
+          href="/thong-ke?tu=hom-nay"
           className="inline-flex min-h-11 items-center gap-0.5 px-1 text-[13px] font-semibold text-accent-text"
diff --git a/components/illness/EpisodeScreen.tsx b/components/illness/EpisodeScreen.tsx
index 846ae02..ffe1017 100644
--- a/components/illness/EpisodeScreen.tsx
+++ b/components/illness/EpisodeScreen.tsx
@@ -89,9 +89,13 @@ export function EpisodeBody({
       <EpisodeDayList rows={dayRows(logs, episode, now)} onEdit={onEditDay} />
-      <EpisodeUsual view={usualView(logs, episode, now)} />
+      <EpisodeUsual
+        view={usualView(logs, episode, now)}
+        episodeId={episode.id}
+      />
       {visits}
       {/* Spec §6.3 item 7: the report of this episode (§9), then, while it
-          is open, "Bé đã khỏi". */}
+          is open, "Bé đã khỏi". Spec 2026-12-24 (lần 2) R39: tu makes the
+          report come back to this episode. */}
       <div className="flex flex-col gap-2.5">
         <Link
-          href={`/bao-cao?dot=${episode.id}`}
+          href={`/bao-cao?dot=${episode.id}&tu=dot-om`}
           className={buttonClass({ block: true })}
diff --git a/components/illness/EpisodeUsual.tsx b/components/illness/EpisodeUsual.tsx
index 502dd56..c464f52 100644
--- a/components/illness/EpisodeUsual.tsx
+++ b/components/illness/EpisodeUsual.tsx
@@ -8,4 +8,11 @@ import type { UsualView } from "@/lib/rules/illnessView";
 // rows differ in theme night too. No advice; the card ends with the way to
-// symptom triage.
-export function EpisodeUsual({ view }: { view: UsualView }) {
+// symptom triage. Spec 2026-12-24 (lần 2) R39: that link names the episode,
+// so the triage page comes back to it.
+export function EpisodeUsual({
+  view,
+  episodeId,
+}: {
+  view: UsualView;
+  episodeId: string;
+}) {
   return (
@@ -40,3 +47,3 @@ export function EpisodeUsual({ view }: { view: UsualView }) {
       <Link
-        href="/trieu-chung"
+        href={`/trieu-chung?tu=dot-om&dot=${episodeId}`}
         className="flex min-h-11 items-center gap-2 border-t border-line text-[15px] font-semibold text-accent-text"
diff --git a/components/settings/SettingsScreen.tsx b/components/settings/SettingsScreen.tsx
index eeb1937..7d3a6a6 100644
--- a/components/settings/SettingsScreen.tsx
+++ b/components/settings/SettingsScreen.tsx
@@ -102,3 +102,3 @@ export function SettingsScreen({
           iconColor="cat-temp"
-          href="/cai-app"
+          href="/cai-app?tu=cai-dat"
         />
diff --git a/lib/rules/attention.ts b/lib/rules/attention.ts
index 2926f6e..7a853cd 100644
--- a/lib/rules/attention.ts
+++ b/lib/rules/attention.ts
@@ -119,3 +119,4 @@ export function habitAttention(
       tone: "warn",
-      href: "/tang-truong/chieu-cao",
+      // Spec 2026-12-24 (lần 2) R39: the page comes back to Lớn lên.
+      href: "/tang-truong/chieu-cao?tu=lon-len",
     });
diff --git a/lib/rules/illnessView.ts b/lib/rules/illnessView.ts
index e88f214..6b39a3b 100644
--- a/lib/rules/illnessView.ts
+++ b/lib/rules/illnessView.ts
@@ -289,3 +289,4 @@ export function homeEpisodeCard(input: {
   return {
-    href: episodeHref(episode.id),
+    // Spec 2026-12-24 (lần 2) R39: the episode's page comes back to Hôm nay.
+    href: `${episodeHref(episode.id)}&tu=hom-nay`,
     title: `Đang ốm · ngày ${episodeDayCount(episode, now)}`,
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: không dòng × nào; Test Files 249 passed (249), Tests 2657 passed (2657); tsc sạch. Commit c5e0840.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: không dòng `×` nào; `Test Files  249 passed (249)`, `Tests  2657 passed (2657)` (một tệp test mới); `tsc --noEmit` không in lỗi.

```bash
git add components lib
git commit -m "feat(nav): ten links say where they came from, with tu" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Một tên cho màn: "Kiểm tra triệu chứng" (spec R42)

**Files:**

- Modify: `components/home/AlertBanners.tsx`, `components/illness/EpisodeUsual.tsx`, `components/conditions/ConditionsScreen.tsx`, `lib/rules/alerts.ts`, `content/triage.vi.json`, `content/conditions.vi.json`
- Test: `components/home/alerts.test.tsx`, `components/illness/episodeusual.test.tsx`, `components/conditions/conditions.test.tsx`, `lib/rules/alerts.test.ts`, `lib/content/triage.test.ts`, `components/nav/backlinks.test.tsx`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `TRIAGE.title` là "Kiểm tra triệu chứng".

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (6 tệp).

Các test sẵn có của hai băng cảnh báo, của `EpisodeUsual` và của luật cảnh báo sốt đổi sang chữ mới; test của trang Bệnh thường gặp kiểm thêm chữ trên nút và câu giới thiệu; `triage.test.ts` kiểm tiêu đề và câu cuối của "Chăm bé tại nhà". `backlinks.test.tsx` có thêm một test quét mọi tệp mã của `app`, `components`, `lib` (bỏ chú thích) và hai tệp nội dung: không còn chữ "phân loại" nào, viết hoa hay thường.

```diff
diff --git a/components/conditions/conditions.test.tsx b/components/conditions/conditions.test.tsx
index f413e58..c24e6f1 100644
--- a/components/conditions/conditions.test.tsx
+++ b/components/conditions/conditions.test.tsx
@@ -14,2 +14,9 @@ describe("ConditionsScreen", () => {
     expect(html).toContain('href="/trieu-chung?tu=benh"');
+    // Spec 2026-12-24 (lần 2) R42: the button and the sentence above it.
+    expect(html).toMatch(
+      /<a [^>]*href="\/trieu-chung\?tu=benh"[^>]*>Kiểm tra triệu chứng<\/a>/,
+    );
+    expect(html).toContain(
+      "Khi bé có dấu hiệu lạ, dùng Kiểm tra triệu chứng hoặc hỏi bác sĩ.</p>",
+    );
     expect(html).toContain('href="tel:115"');
diff --git a/components/home/alerts.test.tsx b/components/home/alerts.test.tsx
index 5c65120..efe983c 100644
--- a/components/home/alerts.test.tsx
+++ b/components/home/alerts.test.tsx
@@ -86,3 +86,4 @@ describe("AlertBanners with the invite", () => {
 
-  it("yellow: the question and two buttons after Phân loại triệu chứng", () => {
+  // Spec 2026-12-24 (lần 2) R42: the screen is called Kiểm tra triệu chứng.
+  it("yellow: the question and two buttons after Kiểm tra triệu chứng", () => {
     const html = render([fever, pale], invite("fever"));
@@ -91,3 +92,3 @@ describe("AlertBanners with the invite", () => {
       ">Bé sốt nhẹ</p>",
-      ">Phân loại triệu chứng</a>",
+      ">Kiểm tra triệu chứng</a>",
       `>${QUESTION}</p>`,
@@ -104,3 +105,3 @@ describe("AlertBanners with the invite", () => {
 
-  it("red: after Gọi 115 and Phân loại triệu chứng, in the banner's own colours", () => {
+  it("red: after Gọi 115 and Kiểm tra triệu chứng, in the banner's own colours", () => {
     const html = render([feverHigh, red], invite("fever-high"));
@@ -110,5 +111,5 @@ describe("AlertBanners with the invite", () => {
     );
-    expect(banner.indexOf(">Phân loại triệu chứng</a>")).toBeLessThan(
-      banner.indexOf(QUESTION),
-    );
+    const triage = banner.indexOf(">Kiểm tra triệu chứng</a>");
+    expect(triage).toBeGreaterThan(-1);
+    expect(triage).toBeLessThan(banner.indexOf(QUESTION));
     expect(banner).toMatch(
diff --git a/components/illness/episodeusual.test.tsx b/components/illness/episodeusual.test.tsx
index 134f759..76f2b14 100644
--- a/components/illness/episodeusual.test.tsx
+++ b/components/illness/episodeusual.test.tsx
@@ -60,3 +60,3 @@ describe("EpisodeUsual", () => {
     expect(html).toMatch(
-      /<a class="[^"]*min-h-11[^"]*" href="\/trieu-chung\?tu=dot-om&amp;dot=ep-1">.*Phân loại triệu chứng.*<\/a><\/section>$/,
+      /<a class="[^"]*min-h-11[^"]*" href="\/trieu-chung\?tu=dot-om&amp;dot=ep-1">.*>Kiểm tra triệu chứng<.*<\/a><\/section>$/,
     );
diff --git a/components/nav/backlinks.test.tsx b/components/nav/backlinks.test.tsx
index fe94e32..ce383d5 100644
--- a/components/nav/backlinks.test.tsx
+++ b/components/nav/backlinks.test.tsx
@@ -80,2 +80,14 @@ describe("back links after the Khám phá tab was split", () => {
 
+  // Spec 2026-12-24 (lần 2) R42: one name for the screen, everywhere.
+  it("nothing that is drawn says Phân loại triệu chứng or phân loại này any more", () => {
+    const drawn = [
+      ...["app", "components", "lib"].flatMap(sources).map(code),
+      ...["triage", "conditions"].map((name) =>
+        read(`content/${name}.vi.json`),
+      ),
+    ];
+    expect(drawn.length).toBeGreaterThan(300);
+    expect(drawn.filter((text) => /phân loại/i.test(text))).toEqual([]);
+  });
+
   it("no component links to Khám phá or names it any more", () => {
diff --git a/lib/content/triage.test.ts b/lib/content/triage.test.ts
index b690ff7..0e254b8 100644
--- a/lib/content/triage.test.ts
+++ b/lib/content/triage.test.ts
@@ -5,2 +5,10 @@ import { TRIAGE } from "./triage";
 describe("content/triage.vi.json (spec §6.6, §10.2)", () => {
+  // Spec 2026-12-24 (lần 2) R42.
+  it("is called Kiểm tra triệu chứng, also in its last home-care line", () => {
+    expect(TRIAGE.title).toBe("Kiểm tra triệu chứng");
+    expect(TRIAGE.homeCare.at(-1)).toBe(
+      "Làm lại kiểm tra này khi bé có thêm dấu hiệu mới.",
+    );
+  });
+
   it("every question has a source, a review date, a known group and a unique code", () => {
diff --git a/lib/rules/alerts.test.ts b/lib/rules/alerts.test.ts
index cf1a2ba..95e5127 100644
--- a/lib/rules/alerts.test.ts
+++ b/lib/rules/alerts.test.ts
@@ -90,3 +90,3 @@ describe("homeAlerts — temperature", () => {
     expect(alerts([temp(2, 38.5)], 100, NO_DATA, true)[0].message).toBe(
-      "Bé đang sốt — xem Phân loại triệu chứng.",
+      "Bé đang sốt — xem Kiểm tra triệu chứng.",
     );
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: bảy dòng × đúng bảy tên ở dưới, Test Files 6 failed (6), Tests 7 failed | 59 passed (66). Commit e61aaae.

Run: `bunx vitest run components/home/alerts.test.tsx components/illness/episodeusual.test.tsx lib/rules/alerts.test.ts components/conditions/conditions.test.tsx lib/content/triage.test.ts components/nav/backlinks.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bảy dòng `×` ("yellow: the question and two buttons after Kiểm tra triệu chứng", "red: after Gọi 115 and Kiểm tra triệu chứng, in the banner's own colours", "ends with the way to symptom triage, a touch target of 44 px", "flags fever from 3 months as yellow, with the release-1 wording until triage exists", "a header back to Chăm sóc, triage and 115 buttons, and one glass article per condition", "is called Kiểm tra triệu chứng, also in its last home-care line", "nothing that is drawn says Phân loại triệu chứng or phân loại này any more"), `Test Files  6 failed (6)`, `Tests  7 failed | 59 passed (66)`.

```bash
git add components lib
git commit -m "test(copy): the symptom screen is called Kiểm tra triệu chứng everywhere" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi tên ở bảy chỗ (patch 4)**

Kết quả khi thực thi: patch 4 áp sạch (6 tệp).

"Phân loại triệu chứng" thành "Kiểm tra triệu chứng" ở hai băng của `AlertBanners`, liên kết của `EpisodeUsual`, nút của `ConditionsScreen`, câu "Bé đang sốt — xem Kiểm tra triệu chứng." của `lib/rules/alerts.ts`, `title` của `content/triage.vi.json`, câu giới thiệu của `content/conditions.vi.json`; và "Làm lại phân loại này…" thành "Làm lại kiểm tra này khi bé có thêm dấu hiệu mới." Chỉ chữ đổi. (`public/content/` là bản chép sinh ra lúc build, không nằm trong git.)

```diff
diff --git a/components/conditions/ConditionsScreen.tsx b/components/conditions/ConditionsScreen.tsx
index a95f9c2..e66b1ae 100644
--- a/components/conditions/ConditionsScreen.tsx
+++ b/components/conditions/ConditionsScreen.tsx
@@ -27,3 +27,3 @@ export function ConditionsScreen() {
         >
-          Phân loại triệu chứng
+          Kiểm tra triệu chứng
         </Link>
diff --git a/components/home/AlertBanners.tsx b/components/home/AlertBanners.tsx
index 0480cd4..cb6d7f5 100644
--- a/components/home/AlertBanners.tsx
+++ b/components/home/AlertBanners.tsx
@@ -77,3 +77,3 @@ export function AlertBanners({
               >
-                Phân loại triệu chứng
+                Kiểm tra triệu chứng
               </Link>
@@ -96,3 +96,3 @@ export function AlertBanners({
               >
-                Phân loại triệu chứng
+                Kiểm tra triệu chứng
               </Link>
diff --git a/components/illness/EpisodeUsual.tsx b/components/illness/EpisodeUsual.tsx
index c464f52..626b2f0 100644
--- a/components/illness/EpisodeUsual.tsx
+++ b/components/illness/EpisodeUsual.tsx
@@ -50,3 +50,3 @@ export function EpisodeUsual({
       >
-        <span className="flex-1">Phân loại triệu chứng</span>
+        <span className="flex-1">Kiểm tra triệu chứng</span>
         <Icon name="chevronRight" size={18} />
diff --git a/content/conditions.vi.json b/content/conditions.vi.json
index 4b726a8..805876c 100644
--- a/content/conditions.vi.json
+++ b/content/conditions.vi.json
@@ -2,3 +2,3 @@
   "title": "Bệnh thường gặp",
-  "intro": "Bài đọc tham khảo về các bệnh nhẹ hay gặp ở trẻ nhỏ. Khi bé có dấu hiệu lạ, dùng Phân loại triệu chứng hoặc hỏi bác sĩ.",
+  "intro": "Bài đọc tham khảo về các bệnh nhẹ hay gặp ở trẻ nhỏ. Khi bé có dấu hiệu lạ, dùng Kiểm tra triệu chứng hoặc hỏi bác sĩ.",
   "disclaimer": "Thông tin tham khảo, không thay thế bác sĩ.",
diff --git a/content/triage.vi.json b/content/triage.vi.json
index 623d7a4..71f5f81 100644
--- a/content/triage.vi.json
+++ b/content/triage.vi.json
@@ -1,3 +1,3 @@
 {
-  "title": "Phân loại triệu chứng",
+  "title": "Kiểm tra triệu chứng",
   "disclaimer": "Thông tin tham khảo, không thay thế bác sĩ.",
@@ -17,3 +17,3 @@
     "Không tự cho bé uống thuốc khi chưa hỏi bác sĩ hoặc dược sĩ về loại thuốc và liều theo cân nặng.",
-    "Làm lại phân loại này khi bé có thêm dấu hiệu mới."
+    "Làm lại kiểm tra này khi bé có thêm dấu hiệu mới."
   ],
diff --git a/lib/rules/alerts.ts b/lib/rules/alerts.ts
index ac3e249..0b15ca8 100644
--- a/lib/rules/alerts.ts
+++ b/lib/rules/alerts.ts
@@ -78,3 +78,3 @@ function temperatureAlert(
       message: triageAvailable
-        ? "Bé đang sốt — xem Phân loại triệu chứng."
+        ? "Bé đang sốt — xem Kiểm tra triệu chứng."
         : "Bé đang sốt — theo dõi sát, hỏi bác sĩ nếu sốt kéo dài.",
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: không dòng × nào; Test Files 249 passed (249), Tests 2659 passed (2659); tsc sạch. Commit 7dec4ad.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: không dòng `×` nào; `Test Files  249 passed (249)`, `Tests  2659 passed (2659)`; `tsc --noEmit` không in lỗi.

```bash
git add components lib content
git commit -m "feat(copy): the symptom screen is called Kiểm tra triệu chứng everywhere" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: "đồng hồ" và "mất mạng" (spec R43, R45)

**Files:**

- Modify: `components/offline/OfflineView.tsx`, `components/settings/NotificationsGroup.tsx`, `lib/rules/notifications.ts`, `lib/rules/undo.ts`, `lib/rules/lateEntry.ts`, `lib/rules/pushSelection.ts`, `lib/data/loadError.ts`, `lib/push/support.ts`, `lib/push/browser.ts`
- Test: `components/offline/offline.test.tsx`, `components/settings/notifications.test.tsx`, `lib/rules/notifications.test.ts`, `lib/rules/undo.test.ts`, `lib/rules/lateEntry.test.ts`, `components/home/lateentry.test.tsx`, `lib/rules/pushSelection.test.ts`, `lib/data/loadError.test.ts`, `lib/push/support.test.ts`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `NOT_READY_TEXT` (`lib/push/support.ts`).

- [x] **Step 1: Viết test (patch 5)**

Kết quả khi thực thi: patch 5 áp sạch (9 tệp).

Mỗi câu của R43 và R45 được kiểm đúng từng chữ ở test sẵn có của nó: tiêu đề "Bạn đang mất mạng" và nhóm "Xem được khi mất mạng" của `OfflineView`, năm tên của `GUIDES`, và HTML của trang không còn chữ "offline"; công tắc "Nhắc đồng hồ chạy quá lâu" (khóa `timer_alert` giữ nguyên); câu tạm tắt và câu của phiếu Giờ yên lặng (HTML của phiếu không còn chữ "timer"); `RESUME_BLOCKED`; hai tiêu đề "Đang có đồng hồ bú chạy", "Đang có đồng hồ ngủ chạy" (ở luật và ở phiếu Ghi sau); bốn tiêu đề thông báo đẩy `Đồng hồ … đã chạy quá …` với `kind`, `refKey` và `tag` không đổi; `LOAD_ERROR_TEXT.offline` với ba khóa không đổi; `NOT_READY_TEXT`, và (đọc mã nguồn, vì `browser.ts` chỉ chạy được trong trình duyệt) `lib/push/browser.ts` ném lỗi bằng đúng hằng đó và không còn câu "Service worker chưa sẵn sàng".

```diff
diff --git a/components/home/lateentry.test.tsx b/components/home/lateentry.test.tsx
index 1990210..ce6be51 100644
--- a/components/home/lateentry.test.tsx
+++ b/components/home/lateentry.test.tsx
@@ -444,3 +444,3 @@ describe("LateEntrySheetView: still going", () => {
     expect(markup).toContain(">Bé bắt đầu bú từ lúc nào?</span>");
-    expect(markup).toContain(">Đang có timer bú chạy</span>");
+    expect(markup).toContain(">Đang có đồng hồ bú chạy</span>");
     expect(markup).toContain(">Bấm Dừng ở Hôm nay khi bé bú xong</span>");
diff --git a/components/offline/offline.test.tsx b/components/offline/offline.test.tsx
index 0253bcb..4547769 100644
--- a/components/offline/offline.test.tsx
+++ b/components/offline/offline.test.tsx
@@ -9,8 +9,8 @@ describe("OfflineView", () => {
     );
-    expect(html).toContain(">Bạn đang offline</h1>");
+    expect(html).toContain(">Bạn đang mất mạng</h1>");
     expect(html).toContain("Những trang đã mở trước đó vẫn xem được.");
     expect(html).toMatch(/min-h-\[50px\][^>]*>Thử lại<\/button>/);
-    expect(html).toContain(">Xem được khi offline</h2>");
+    expect(html).toContain(">Xem được khi mất mạng</h2>");
     expect(html).toContain('<a href="/khan-cap"');
-    expect(html).toContain("Thông tin khẩn cấp");
+    expect(html).toContain(">Khẩn cấp<");
     expect(html).not.toContain('href="/trieu-chung"');
@@ -23,3 +23,23 @@ describe("OfflineView", () => {
     );
-    expect(html).not.toContain("Xem được khi offline");
+    expect(html).not.toContain("Xem được khi");
+  });
+
+  // Spec 2026-12-24 (lần 2) R43: the five pages carry the names they have in
+  // the app, and the page says "mất mạng".
+  it("names the five guides as the app names them", () => {
+    expect(GUIDES).toEqual([
+      { href: "/khan-cap", label: "Khẩn cấp" },
+      { href: "/tiem-chung", label: "Tiêm chủng" },
+      { href: "/trieu-chung", label: "Kiểm tra triệu chứng" },
+      { href: "/bong-be", label: "Bồng bế" },
+      { href: "/phat-trien", label: "Mốc phát triển" },
+    ]);
+  });
+
+  it("never says offline", () => {
+    const html = renderToStaticMarkup(
+      <OfflineView cached={GUIDES} onRetry={() => {}} />,
+    );
+    expect(html).not.toMatch(/offline/i);
+    expect(html).not.toContain("Thông tin khẩn cấp");
   });
diff --git a/components/settings/notifications.test.tsx b/components/settings/notifications.test.tsx
index 91dcd67..84fff13 100644
--- a/components/settings/notifications.test.tsx
+++ b/components/settings/notifications.test.tsx
@@ -58,3 +58,3 @@ describe("NotificationsGroupView", () => {
       "Nhắc thuốc",
-      "Nhắc timer chạy quá lâu",
+      "Nhắc đồng hồ chạy quá lâu",
       "Cảnh báo tăng trưởng",
@@ -112,3 +112,3 @@ describe("NotificationsGroupView — spec 2026-11-17 §4.4", () => {
       "Nhắc thuốc",
-      "Nhắc timer chạy quá lâu",
+      "Nhắc đồng hồ chạy quá lâu",
       "Cảnh báo tăng trưởng",
@@ -181,5 +181,6 @@ describe("NotificationsGroupView — spec 2026-11-17 §4.4", () => {
 
+  // Spec 2026-12-24 (lần 2) R45: "đồng hồ", not "timer".
   it("the snooze hint names the four reminders it pauses", () => {
     expect(SNOOZE_HINT).toBe(
-      "Tạm tắt nhắc bú, nhắc thức, nhắc thuốc và nhắc timer trên mọi máy của bạn. Nhắc tiêm vẫn gửi.",
+      "Tạm tắt nhắc bú, nhắc thức, nhắc thuốc và nhắc đồng hồ trên mọi máy của bạn. Nhắc tiêm vẫn gửi.",
     );
@@ -210,5 +211,7 @@ describe("QuietHoursSheet", () => {
     expect(html).toContain(">Đến</label>");
+    // Spec 2026-12-24 (lần 2) R45.
     expect(html).toContain(
-      "nhắc bú, nhắc thức, nhắc thuốc hằng ngày, nhắc timer.",
+      "nhắc bú, nhắc thức, nhắc thuốc hằng ngày, nhắc đồng hồ.",
     );
+    expect(html).not.toMatch(/timer/i);
     expect(html).toContain("nhắc tiêm và nhắc sau liều hạ sốt.");
diff --git a/lib/data/loadError.test.ts b/lib/data/loadError.test.ts
index 44dc3ea..388a15c 100644
--- a/lib/data/loadError.test.ts
+++ b/lib/data/loadError.test.ts
@@ -25,2 +25,14 @@ describe("classifyLoadError", () => {
   });
+  // Spec 2026-12-24 (lần 2) R45: the sentence says "mất mạng"; the kind
+  // keeps the word of the code.
+  it("says the phone has lost the network", () => {
+    expect(LOAD_ERROR_TEXT.offline).toBe(
+      "Bạn đang mất mạng. Kết nối mạng rồi thử lại.",
+    );
+    expect(Object.keys(LOAD_ERROR_TEXT)).toEqual([
+      "offline",
+      "server-down",
+      "other",
+    ]);
+  });
   it("explains how to wake a paused Supabase project", () => {
diff --git a/lib/push/support.test.ts b/lib/push/support.test.ts
index d04379a..efcc59e 100644
--- a/lib/push/support.test.ts
+++ b/lib/push/support.test.ts
@@ -1,3 +1,5 @@
+import { readFileSync } from "node:fs";
 import { describe, expect, it } from "vitest";
 import {
+  NOT_READY_TEXT,
   pushSupport,
@@ -51 +53,19 @@ describe("push support", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R45: what the settings page shows when the app
+// cannot take notifications yet, in words a parent knows.
+describe("NOT_READY_TEXT", () => {
+  it("does not name the service worker", () => {
+    expect(NOT_READY_TEXT).toBe(
+      "App chưa sẵn sàng nhận thông báo. Mở lại app.",
+    );
+  });
+
+  // browser.ts runs in a browser only, so its source is read: the error it
+  // throws while the service worker is not ready carries this sentence.
+  it("is the sentence the browser code throws", () => {
+    const source = readFileSync("lib/push/browser.ts", "utf8");
+    expect(source).toContain("new Error(NOT_READY_TEXT)");
+    expect(source).not.toContain("Service worker chưa sẵn sàng");
+  });
+});
diff --git a/lib/rules/lateEntry.test.ts b/lib/rules/lateEntry.test.ts
index 89b71aa..f8fa9d3 100644
--- a/lib/rules/lateEntry.test.ts
+++ b/lib/rules/lateEntry.test.ts
@@ -535,3 +535,4 @@ describe("lateSummary and lateCta (R11, R26)", () => {
     expect(summary(going, none, true)).toEqual({
-      title: "Đang có timer bú chạy",
+      // Spec 2026-12-24 (lần 2) R45.
+      title: "Đang có đồng hồ bú chạy",
       sub: "Bấm Dừng ở Hôm nay khi bé bú xong",
@@ -541,3 +542,3 @@ describe("lateSummary and lateCta (R11, R26)", () => {
     ).toEqual({
-      title: "Đang có timer ngủ chạy",
+      title: "Đang có đồng hồ ngủ chạy",
       sub: "Bấm Dừng ở Hôm nay khi bé dậy",
diff --git a/lib/rules/notifications.test.ts b/lib/rules/notifications.test.ts
index ad18401..378b501 100644
--- a/lib/rules/notifications.test.ts
+++ b/lib/rules/notifications.test.ts
@@ -128,3 +128,4 @@ describe("PREF_OPTIONS (spec 2026-11-17 §4.4, spec 2026-11-25 §8.1)", () => {
       ["medicine", "Nhắc thuốc"],
-      ["timer_alert", "Nhắc timer chạy quá lâu"],
+      // Spec 2026-12-24 (lần 2) R45: the words change, the key does not.
+      ["timer_alert", "Nhắc đồng hồ chạy quá lâu"],
       ["growth_alert", "Cảnh báo tăng trưởng"],
diff --git a/lib/rules/pushSelection.test.ts b/lib/rules/pushSelection.test.ts
index 54e913e..ba44568 100644
--- a/lib/rules/pushSelection.test.ts
+++ b/lib/rules/pushSelection.test.ts
@@ -903,6 +903,8 @@ describe("selectDueNotifications — a timer left running (spec 2026-11-17 §4.3
     expect(due.map((d) => [d.kind, d.refKey, d.title])).toEqual([
-      ["timer", "timer:T-breast", "Timer Bú phải đã chạy quá 60 phút"],
-      ["timer", "timer:T-pump", "Timer Hút sữa đã chạy quá 60 phút"],
-      ["timer", "timer:T-tummy", "Timer Nằm sấp đã chạy quá 30 phút"],
-      ["timer", "timer:T-sleep", "Timer Ngủ đã chạy quá 14 giờ"],
+      // Spec 2026-12-24 (lần 2) R45: the title says "Đồng hồ"; the kind, the
+      // refKey and the tag keep the word of the code.
+      ["timer", "timer:T-breast", "Đồng hồ Bú phải đã chạy quá 60 phút"],
+      ["timer", "timer:T-pump", "Đồng hồ Hút sữa đã chạy quá 60 phút"],
+      ["timer", "timer:T-tummy", "Đồng hồ Nằm sấp đã chạy quá 30 phút"],
+      ["timer", "timer:T-sleep", "Đồng hồ Ngủ đã chạy quá 14 giờ"],
     ]);
diff --git a/lib/rules/undo.test.ts b/lib/rules/undo.test.ts
index b5978fb..020d2c1 100644
--- a/lib/rules/undo.test.ts
+++ b/lib/rules/undo.test.ts
@@ -155,3 +155,4 @@ describe("undo toasts", () => {
     expect(resumeBlocked([], breastLog)).toBe(false);
-    expect(RESUME_BLOCKED).toBe("đang có timer cùng loại chạy");
+    // Spec 2026-12-24 (lần 2) R45.
+    expect(RESUME_BLOCKED).toBe("đang có đồng hồ cùng loại chạy");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: 15 dòng × đúng mười lăm tên ở dưới, Test Files 9 failed (9), Tests 15 failed | 152 passed (167). Commit 176ab2f.

Run: `bunx vitest run components/settings/notifications.test.tsx lib/rules/notifications.test.ts lib/rules/undo.test.ts lib/rules/lateEntry.test.ts components/home/lateentry.test.tsx lib/rules/pushSelection.test.ts lib/data/loadError.test.ts lib/push components/offline 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 15 dòng `×` ("a large title, a glass retry card and the cached guides as plain links", "names the five guides as the app names them", "never says offline", "lists the device control, eight switches, quiet hours and the snooze row", "keeps the rows in the spec's order", "the snooze hint names the four reminders it pauses", "shows the switch, both times, the three notes and Lưu", "lists seven switches, the two growth ones last", "cannot resume while a timer of the same type runs", "says a running timer blocks 'still going', before anything else", "is blocked while a timer of that type runs", "reminds at each type's limit, not before", "says the phone has lost the network", "does not name the service worker", "is the sentence the browser code throws"), `Test Files  9 failed (9)`, `Tests  15 failed | 152 passed (167)`.

```bash
git add components lib
git commit -m "test(copy): đồng hồ and mất mạng in the sentences people read" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi chữ (patch 6)**

Kết quả khi thực thi: patch 6 áp sạch (9 tệp).

Đổi đúng các câu của R43 và R45, phần còn lại của mỗi câu giữ nguyên. Không đổi: giá trị `"offline"` của `LoadErrorKind`, khóa `timer_alert`, `kind: "timer"`, `refKey` và `tag` dạng `timer:{id}`, tên hàm và tên tệp. `lib/push/support.ts` có thêm hằng `NOT_READY_TEXT`, và `lib/push/browser.ts` ném lỗi với hằng đó thay cho câu "Service worker chưa sẵn sàng. Mở lại app."

```diff
diff --git a/components/offline/OfflineView.tsx b/components/offline/OfflineView.tsx
index b5bb420..f18a423 100644
--- a/components/offline/OfflineView.tsx
+++ b/components/offline/OfflineView.tsx
@@ -10,8 +10,9 @@ export type Guide = { href: string; label: string };
 
+// Spec 2026-12-24 (lần 2) R43: each page under the name it has in the app.
 export const GUIDES: Guide[] = [
-  { href: "/khan-cap", label: "Thông tin khẩn cấp" },
+  { href: "/khan-cap", label: "Khẩn cấp" },
   { href: "/tiem-chung", label: "Tiêm chủng" },
-  { href: "/trieu-chung", label: "Triệu chứng" },
+  { href: "/trieu-chung", label: "Kiểm tra triệu chứng" },
   { href: "/bong-be", label: "Bồng bế" },
-  { href: "/phat-trien", label: "Phát triển" },
+  { href: "/phat-trien", label: "Mốc phát triển" },
 ];
@@ -27,3 +28,3 @@ export function OfflineView({
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader title="Bạn đang offline" />
+      <PageHeader title="Bạn đang mất mạng" />
       <Glass className="flex flex-col gap-4 p-4">
@@ -37,3 +38,3 @@ export function OfflineView({
       {cached.length > 0 && (
-        <ListGroup title="Xem được khi offline">
+        <ListGroup title="Xem được khi mất mạng">
           {cached.map((guide) => (
diff --git a/components/settings/NotificationsGroup.tsx b/components/settings/NotificationsGroup.tsx
index 5ff5c57..85d5248 100644
--- a/components/settings/NotificationsGroup.tsx
+++ b/components/settings/NotificationsGroup.tsx
@@ -43,3 +43,3 @@ const PREF_ICON: Record<PrefKey, IconName> = {
 export const SNOOZE_HINT =
-  "Tạm tắt nhắc bú, nhắc thức, nhắc thuốc và nhắc timer trên mọi máy của bạn. Nhắc tiêm vẫn gửi.";
+  "Tạm tắt nhắc bú, nhắc thức, nhắc thuốc và nhắc đồng hồ trên mọi máy của bạn. Nhắc tiêm vẫn gửi.";
 
@@ -222,3 +222,3 @@ export function QuietHoursSheet({
             <strong className="text-ink">Không gửi:</strong> nhắc bú, nhắc thức,
-            nhắc thuốc hằng ngày, nhắc timer.
+            nhắc thuốc hằng ngày, nhắc đồng hồ.
           </p>
diff --git a/lib/data/loadError.ts b/lib/data/loadError.ts
index c4c44db..32293f3 100644
--- a/lib/data/loadError.ts
+++ b/lib/data/loadError.ts
@@ -3,3 +3,3 @@ export type LoadErrorKind = "offline" | "server-down" | "other";
 export const LOAD_ERROR_TEXT: Record<LoadErrorKind, string> = {
-  offline: "Bạn đang offline. Kết nối mạng rồi thử lại.",
+  offline: "Bạn đang mất mạng. Kết nối mạng rồi thử lại.",
   "server-down":
diff --git a/lib/push/browser.ts b/lib/push/browser.ts
index a3d6bdd..61f78a6 100644
--- a/lib/push/browser.ts
+++ b/lib/push/browser.ts
@@ -4,2 +4,3 @@ import { supabase } from "@/lib/supabase/client";
 import {
+  NOT_READY_TEXT,
   pushSupport,
@@ -57,6 +58,3 @@ function registration(): Promise<ServiceWorkerRegistration> {
     new Promise<never>((_, reject) =>
-      setTimeout(
-        () => reject(new Error("Service worker chưa sẵn sàng. Mở lại app.")),
-        5000,
-      ),
+      setTimeout(() => reject(new Error(NOT_READY_TEXT)), 5000),
     ),
diff --git a/lib/push/support.ts b/lib/push/support.ts
index 0d028c9..127fb08 100644
--- a/lib/push/support.ts
+++ b/lib/push/support.ts
@@ -2,2 +2,5 @@ export type PushSupport = "ok" | "needs-install" | "unsupported";
 
+// Spec 2026-12-24 (lần 2) R45: shown when the service worker is not ready.
+export const NOT_READY_TEXT = "App chưa sẵn sàng nhận thông báo. Mở lại app.";
+
 export type PushEnvironment = {
diff --git a/lib/rules/lateEntry.ts b/lib/rules/lateEntry.ts
index 773dacc..c920060 100644
--- a/lib/rules/lateEntry.ts
+++ b/lib/rules/lateEntry.ts
@@ -345,3 +345,3 @@ export function lateSummary(input: {
       ? {
-          title: "Đang có timer bú chạy",
+          title: "Đang có đồng hồ bú chạy",
           sub: "Bấm Dừng ở Hôm nay khi bé bú xong",
@@ -349,3 +349,3 @@ export function lateSummary(input: {
       : {
-          title: "Đang có timer ngủ chạy",
+          title: "Đang có đồng hồ ngủ chạy",
           sub: "Bấm Dừng ở Hôm nay khi bé dậy",
diff --git a/lib/rules/notifications.ts b/lib/rules/notifications.ts
index de761de..e31997b 100644
--- a/lib/rules/notifications.ts
+++ b/lib/rules/notifications.ts
@@ -24,3 +24,3 @@ export const PREF_OPTIONS: {
   { key: "medicine", label: "Nhắc thuốc", note: null },
-  { key: "timer_alert", label: "Nhắc timer chạy quá lâu", note: null },
+  { key: "timer_alert", label: "Nhắc đồng hồ chạy quá lâu", note: null },
   // Spec 2026-11-25 §8.1.
diff --git a/lib/rules/pushSelection.ts b/lib/rules/pushSelection.ts
index 53a4f29..f605d01 100644
--- a/lib/rules/pushSelection.ts
+++ b/lib/rules/pushSelection.ts
@@ -462,3 +462,3 @@ function timerReminders(baby: BabyDispatchState, now: Date): DueNotification[] {
           // "quá": still true when quiet hours or snooze delayed it.
-          title: `Timer ${timerName(timer)} đã chạy quá ${limitText(TIMER_LIMIT_MIN[timer.type])}`,
+          title: `Đồng hồ ${timerName(timer)} đã chạy quá ${limitText(TIMER_LIMIT_MIN[timer.type])}`,
           body: "Nếu đã xong, mở Kim Bun để dừng.",
diff --git a/lib/rules/undo.ts b/lib/rules/undo.ts
index b3a27df..0bec03b 100644
--- a/lib/rules/undo.ts
+++ b/lib/rules/undo.ts
@@ -109,3 +109,3 @@ export function canResume(
 
-export const RESUME_BLOCKED = "đang có timer cùng loại chạy";
+export const RESUME_BLOCKED = "đang có đồng hồ cùng loại chạy";
 
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: không dòng × nào; Test Files 249 passed (249), Tests 2664 passed (2664); tsc sạch. Commit 4a89066.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: không dòng `×` nào; `Test Files  249 passed (249)`, `Tests  2664 passed (2664)`; `tsc --noEmit` không in lỗi.

```bash
git add components lib
git commit -m "feat(copy): đồng hồ and mất mạng in the sentences people read" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 4: Cân nặng tính bằng kg ở Khẩn cấp và Cài đặt (spec R46)

**Files:**

- Modify: `lib/rules/emergency.ts`, `lib/rules/settingsText.ts`
- Test: `lib/rules/emergency.test.ts`, `lib/rules/settingsText.test.ts`, `components/settings/settingsscreen.test.tsx`

**Interfaces:**

- Consumes: `formatGrowthValue("wfa", kg)` (`lib/rules/growthForm.ts`): tối đa hai chữ số thập phân, dấu phẩy, đuôi " kg". `settingsscreen.test.tsx` (Task 1).
- Produces: `profileLines` và `babySubtitle` in kg; chữ ký của hai hàm không đổi.

- [x] **Step 1: Viết test (patch 7)**

Kết quả khi thực thi: patch 7 áp sạch (3 tệp).

`emergency.test.ts`: dòng "Cân nặng gần nhất" là "3,2 kg (lúc sinh)" và "5,15 kg"; một test mới với 6000 g → "6 kg", 7250 g → "7,25 kg", 6004 g → "6 kg", 12345 g → "12,35 kg", cân lúc sinh 3180 g → "3,18 kg (lúc sinh)", và số đo mới nhất thắng cân lúc sinh; "Chưa ghi" giữ nguyên. `settingsText.test.ts`: `Bé trai · sinh 10/09/2026 · lúc sinh 3,2 kg`; 3000 g → "lúc sinh 3 kg", 3250 g → "lúc sinh 3,25 kg"; không có cân lúc sinh thì không có phần đó, như cũ. `settingsscreen.test.tsx`: thẻ của bé trên trang Cài đặt in đúng dòng đó.

```diff
diff --git a/components/settings/settingsscreen.test.tsx b/components/settings/settingsscreen.test.tsx
index c923287..7330cf0 100644
--- a/components/settings/settingsscreen.test.tsx
+++ b/components/settings/settingsscreen.test.tsx
@@ -38,2 +38,9 @@ describe("SettingsScreen", () => {
 
+  // Spec 2026-12-24 (lần 2) R46.
+  it("the baby's card says the weight is the one at birth", () => {
+    expect(page()).toContain(
+      ">Bé trai · sinh 10/09/2026 · lúc sinh 3,2 kg</span>",
+    );
+  });
+
   // Spec 2026-12-24 (lần 2) R39: the install guide comes back here.
diff --git a/lib/rules/emergency.test.ts b/lib/rules/emergency.test.ts
index a46236a..950cd9f 100644
--- a/lib/rules/emergency.test.ts
+++ b/lib/rules/emergency.test.ts
@@ -97,3 +97,3 @@ describe("profileLines (spec §6.7)", () => {
       { label: "Dị ứng", value: "Chưa ghi" },
-      { label: "Cân nặng gần nhất", value: "3.200 g (lúc sinh)" },
+      { label: "Cân nặng gần nhất", value: "3,2 kg (lúc sinh)" },
     ]);
@@ -101,2 +101,15 @@ describe("profileLines (spec §6.7)", () => {
 
+  // Spec 2026-12-24 (lần 2) R46: in kg, written as the Tăng trưởng page
+  // writes a weight.
+  it("writes the weight in kg, with up to two decimals", () => {
+    const weight = (latest: number | null, birth: number | null = null) =>
+      profileLines({ ...baby, birth_weight_g: birth }, latest, now)[4].value;
+    expect(weight(6000)).toBe("6 kg");
+    expect(weight(7250)).toBe("7,25 kg");
+    expect(weight(6004)).toBe("6 kg");
+    expect(weight(12345)).toBe("12,35 kg");
+    expect(weight(null, 3180)).toBe("3,18 kg (lúc sinh)");
+    expect(weight(6000, 3180)).toBe("6 kg");
+  });
+
   it("prefers the latest measured weight", () => {
@@ -115,3 +128,3 @@ describe("profileLines (spec §6.7)", () => {
       { label: "Dị ứng", value: "Đạm sữa bò" },
-      { label: "Cân nặng gần nhất", value: "5.150 g" },
+      { label: "Cân nặng gần nhất", value: "5,15 kg" },
     ]);
diff --git a/lib/rules/settingsText.test.ts b/lib/rules/settingsText.test.ts
index ab02419..3e674a2 100644
--- a/lib/rules/settingsText.test.ts
+++ b/lib/rules/settingsText.test.ts
@@ -9,9 +9,21 @@ import {
 describe("settings text", () => {
-  it("babySubtitle shows sex, birth date and birth weight in kg", () => {
+  // Spec 2026-12-24 (lần 2) R46: the weight is the one at birth, and says so.
+  it("babySubtitle shows sex, birth date and the weight at birth in kg", () => {
     expect(
       babySubtitle({ sex: "male", dob: "2026-09-10", birth_weight_g: 3200 }),
-    ).toBe("Bé trai · sinh 10/09/2026 · 3,2 kg");
+    ).toBe("Bé trai · sinh 10/09/2026 · lúc sinh 3,2 kg");
     expect(
       babySubtitle({ sex: "female", dob: "2026-01-01", birth_weight_g: 3400 }),
-    ).toBe("Bé gái · sinh 01/01/2026 · 3,4 kg");
+    ).toBe("Bé gái · sinh 01/01/2026 · lúc sinh 3,4 kg");
+  });
+
+  // The same weight reads the same on Khẩn cấp and on Tăng trưởng.
+  it("babySubtitle writes the weight as the Tăng trưởng page does", () => {
+    const weight = (g: number) =>
+      babySubtitle({ sex: "male", dob: "2026-09-10", birth_weight_g: g })
+        .split(" · ")
+        .at(-1);
+    expect(weight(3000)).toBe("lúc sinh 3 kg");
+    expect(weight(3250)).toBe("lúc sinh 3,25 kg");
+    expect(weight(3180)).toBe("lúc sinh 3,18 kg");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: sáu dòng × đúng sáu tên ở dưới, Test Files 3 failed (3), Tests 6 failed | 10 passed (16). Commit 79f1e09.

Run: `bunx vitest run lib/rules/emergency.test.ts lib/rules/settingsText.test.ts components/settings/settingsscreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: sáu dòng `×` ("falls back to the birth weight and 'Chưa ghi'", "writes the weight in kg, with up to two decimals", "prefers the latest measured weight", "babySubtitle shows sex, birth date and the weight at birth in kg", "babySubtitle writes the weight as the Tăng trưởng page does", "the baby's card says the weight is the one at birth"), `Test Files  3 failed (3)`, `Tests  6 failed | 10 passed (16)`.

```bash
git add components lib
git commit -m "test(weight): the baby's weight reads in kg on Khẩn cấp and in Cài đặt" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: In kg (patch 8)**

Kết quả khi thực thi: patch 8 áp sạch (2 tệp).

`profileLines`: số đo mới nhất, hoặc cân lúc sinh kèm " (lúc sinh)", viết bằng `formatGrowthValue("wfa", gam / 1000)`; bộ định dạng gam cũ bị bỏ. `babySubtitle`: phần cân thành `lúc sinh {x} kg`, cùng hàm đó. Ô nhập "Cân nặng lúc sinh (g, không bắt buộc)" và các câu về gam của `lib/rules/growthAlerts.ts` không đổi (spec D21).

```diff
diff --git a/lib/rules/emergency.ts b/lib/rules/emergency.ts
index 7c5a5c7..6c95544 100644
--- a/lib/rules/emergency.ts
+++ b/lib/rules/emergency.ts
@@ -1 +1,2 @@
+import { formatGrowthValue } from "./growthForm";
 import { formatAgeVi } from "./time";
@@ -64,3 +65,5 @@ export function moveContact(
 
-const grams = new Intl.NumberFormat("vi-VN");
+// Spec 2026-12-24 (lần 2) R46: a weight in kg, as the Tăng trưởng page
+// writes it ("6 kg", "7,25 kg").
+const kg = (grams: number) => formatGrowthValue("wfa", grams / 1000);
 
@@ -79,5 +82,5 @@ export function profileLines(
     latestWeightG !== null
-      ? `${grams.format(latestWeightG)} g`
+      ? kg(latestWeightG)
       : baby.birth_weight_g !== null
-        ? `${grams.format(baby.birth_weight_g)} g (lúc sinh)`
+        ? `${kg(baby.birth_weight_g)} (lúc sinh)`
         : "Chưa ghi";
diff --git a/lib/rules/settingsText.ts b/lib/rules/settingsText.ts
index 2b16866..f37ad9a 100644
--- a/lib/rules/settingsText.ts
+++ b/lib/rules/settingsText.ts
@@ -1 +1,2 @@
+import { formatGrowthValue } from "./growthForm";
 import type { NightSchedule } from "./theme";
@@ -3,2 +4,4 @@ import { formatVnTime } from "./time";
 
+// Spec 2026-12-24 (lần 2) R46: the weight is written as the Tăng trưởng page
+// writes it, and named as the one at birth.
 export function babySubtitle(baby: {
@@ -15,3 +18,3 @@ export function babySubtitle(baby: {
     parts.push(
-      `${(baby.birth_weight_g / 1000).toFixed(1).replace(".", ",")} kg`,
+      `lúc sinh ${formatGrowthValue("wfa", baby.birth_weight_g / 1000)}`,
     );
```

- [x] **Step 4: Chạy để thấy test xanh, và kiểm cuối plan D3**

Kết quả khi thực thi: không dòng × nào; Test Files 249 passed (249), Tests 2667 passed (2667); tsc sạch; `17`; `2`. Commit f978397 (commit thứ mười tám trên `a6c3354`). Thêm ngoài plan: `git diff --shortstat a6c3354..HEAD` in `91 files changed, 1475 insertions(+), 506 deletions(-)`. Thực thi ngày 2026-12-25, người dùng bảo "Chạy plan D3"; chưa build, chưa nhìn trên trình duyệt (plan D4 làm); chưa push, chưa đụng `main`; bốn file plan D1–D4 vẫn untracked.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck; git log --oneline a6c3354..HEAD | wc -l; git status --short | grep -v "^??" | wc -l`
Expected: không dòng `×` nào; `Test Files  249 passed (249)`, `Tests  2667 passed (2667)`; `tsc --noEmit` không in lỗi; `17` (commit `feat` của task này chưa tạo); `2` (hai tệp của patch 8 đang chờ commit).

```bash
git add lib
git commit -m "feat(weight): the baby's weight reads in kg on Khẩn cấp and in Cài đặt" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Sau plan này mã của mốc D đã đủ: 18 commit trên `a6c3354`. Chưa build và chưa nhìn trên trình duyệt: plan D4 làm, rồi hỏi người dùng. Không push (xem Ghi chú khi thực thi).
