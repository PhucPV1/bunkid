# Kim Bun — Giao diện có tranh, plan C2: ráp trang Hôm nay Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Trang Hôm nay mở đầu bằng tranh đổi theo bé ngủ hay thức và theo buổi, lời chào theo buổi nằm trên tên bé, thẻ trạng thái mới gộp ba ô trạng thái và nhãn tuổi, và một khối nút chính ngay dưới thẻ. Khi tranh đang hiện, thanh trạng thái của máy lấy màu trời của tranh. Thẻ cũ, ba ô trạng thái rời và ba bảng màu nền đặc bị xóa.

**Architecture:** `HomeFrame` giữ hình học của trang (tranh, đầu trang đè lên tranh, cột nội dung bắt đầu ở 82% chiều cao tranh); `HomeScreen` chỉ còn lo dữ liệu và xếp các khối của plan C1 vào khung đó. `HomeSkeleton` đổi theo hình các khối mới. Màu thanh trạng thái vẫn do `lib/hooks/useTheme.ts` ghi; `HomeScene` chỉ báo màu nó muốn, và trả lại khi ẩn hoặc khi bị cuộn qua. Không đổi dữ liệu hay đường ghi nào.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh`, ngay sau plan C1 (10 commit sau `e592109`). Baseline: `Test Files  241 passed (241)`, `Tests  2417 passed (2417)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; mốc C cắt làm hai; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A | A | Bộ tranh. Đã xong (đầu nhánh `d8abf03`). | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md` |
| B | B | Icon màu ở mọi chỗ có icon loại ghi. Đã xong (đầu nhánh `e592109`). | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-b.md` |
| C1 | C, nửa đầu | Vẽ lại tranh cảnh (mây rời vùng tên bé); các khối mới của trang Hôm nay: tranh, thẻ trạng thái, khối nút chính. Chưa đổi trang. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-c1.md` |
| C2 | C, nửa sau | Ráp các khối vào trang Hôm nay, thanh trạng thái lấy màu trời, xóa thẻ cũ, dọn bảng màu, kiểm cuối. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-c2.md` |
| D | D | Thanh tab, Lớn lên, Tiện ích. | chưa viết |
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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-c2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, các file plan và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Plan F commit chúng khi người dùng đồng ý. Không push trước đó.
- **Markup của icon màu và của `<img>`.** Icon màu chứa `<linearGradient`, `opacity`, `stroke-width`; tìm icon bằng `artMark(...)` (plan B). React đặt một thẻ `<link rel="preload">` cho mỗi `<img>` ở đầu chuỗi HTML, nên test không neo biểu thức ở `^<div`.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R17–R26, R100–R103, R105–R108, phần thẻ của R104; tests T9, T12 |
| Task 2 | Thanh trạng thái lấy màu trời: phần "không có dải màu nền" của R17 trong app cài ra màn hình chính (theo Spec Deviations) |
| Task 3 | Câu dọn bảng màu của R16 |
| Task 4 | Lượt chạy của T26 cho mốc C; nhìn trang trong trình duyệt |
| Đã xong ở plan A, B, C1 | R1–R16 (trừ câu dọn bảng màu), phần còn lại của R104; T1–T8, T10, T11, T27 |
| Not in this plan | R30–R35, R40–R48, R70, R109; T13–T19; M7 — plan D |
| Not in this plan | R60–R69, R110–R113; T20–T23, T28; M1, M8 — plan E |
| Not in this plan | R80–R82, R90–R92; T24, T25; M2–M6, M9–M11; T26 lần cuối — plan F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| T27: chữ màu `cat-sleep`, `cat-tummy`, `cat-temp`, `cat-diaper`, `cat-feed` trên nền chính màu đó ở 10% và 12% phủ lên `bg` đạt 4,5:1 ở 7 theme | Chỉ test nhãn tuổi (`cat-sleep` trên nền 12% của nó, phủ lên `glass-strong` rồi lên `bg`: nền của thẻ, không tính phần đáy tranh mờ sau lớp kính), và lời chào trên nền trời. Các nhãn ô của Lớn lên và nhãn thẻ tóm tắt Tiêm chủng (R43, R44, R90) sẽ dùng màu `ink` ở plan D và F, nên không còn chữ màu loại trên nền nhạt nào khác | Đo thật: trên `bg`, `cat-tummy` chỉ đạt 4,08–4,41 và `cat-sleep` 4,23–4,38 ở bốn theme, dưới ngưỡng. Trên nền của thẻ tính như vậy, nhãn tuổi đạt 4,52–5,97 ở cả 7 theme. Người soát plan ước lượng thêm khi tính cả đáy tranh mờ sau lớp kính: điểm thấp nhất 4,43 (`peach`), 4,46 (`lavender`), 4,47 (`rose`), ở cảnh `awake-toi-light` | user, 2026-12-24 (hỏi khi viết plan) |
| R24: mọi nút `disabled` khi `actions.busy` | Nút "Bé bú xong rồi, ghi sau" không `disabled` khi `busy` | Cùng yêu cầu đó nói khối này "như khối `feedButtons` hiện tại", và ở đó nút Ghi sau không bị khóa; nó chỉ mở một sheet | gap filled — assistant |
| §3.4: "Không sửa nét vẽ, màu hay bố cục của tranh trong spec này", và từ khi chép vào app thì "bản trong app là bản gốc". R1: chép nguyên 24 tệp của `docs/blueprint/art-src/app/scenes/` (bản vẽ đã duyệt, có một đám mây nằm sau chỗ tên bé) | `docs/blueprint/art-src/` được vẽ lại: mây và sao rời khỏi 66 đơn vị trên cùng của tranh ở bên trái x = 240. Plan C1 chép lại 24 tệp và thêm test canh vùng đó; bản trong `art-src/` và bản trong app vẫn giống nhau. Icon không đổi | R19, R20 đặt lời chào và tên bé đè lên phần trên của tranh. Đo trên bản vẽ cũ: tên bé trên mây chỉ đạt 3,18:1 ở theme Tối và 2,28:1 ở Ban đêm. Đo trên bản vẽ mới: lời chào thấp nhất 4,97:1, tên bé thấp nhất 7,10:1 trên cả 24 cảnh | user, 2026-12-24 (người soát plan phát hiện; người dùng chọn "Dời mây xuống") |
| R21–R23 không nói gì khi thẻ không có ba cột (`tiles` là `null`); R24 không nói nhãn nút dừng của một loại ghi không có trong bảng loại | Không có ba cột thì không vẽ đường kẻ ngang phía trên chúng. Loại ghi lạ: nút ghi "Dừng " cộng nhãn mặc định của `categoryOf`, viết thường | Đường kẻ chỉ để tách hàng trạng thái với ba cột; `categoryOf` đã có nhãn mặc định cho loại lạ | gap filled — assistant |
| R18, R26: không nói gì về màn chờ của cổng đăng nhập (`GateLoading`) | `GateLoading` giữ nguyên, không có khối tranh. Khi cổng đăng nhập xong và trang Hôm nay hiện ra, các khối chờ tụt xuống một lần bằng chiều cao tranh | `GateLoading` dùng chung cho mọi trang; thêm khối tranh vào đó là đổi màn chờ của cả app | gap filled — assistant |
| R17: tranh kéo lên sát mép trên màn hình kể cả vùng tai thỏ, không có dải màu nền giữa mép trên và tranh | Trên trình duyệt: đúng như spec. Trong app cài ra màn hình chính của iPhone, trang nằm dưới thanh trạng thái (`statusBarStyle: "default"`, giữ nguyên), nên tranh bắt đầu ngay dưới thanh; khi tranh đang hiện và còn ít nhất nửa tranh trên màn hình, thanh lấy màu trên cùng của nền trời (`SKY_TOP`); khi không có tranh hoặc đã cuộn quá nửa tranh, thanh giữ màu nền của theme | Cho tranh chui dưới thanh (`black-translucent`) làm chữ giờ và pin thành trắng ở mọi trang, và đầu trang tụt xuống đè lên mây và tóc em bé | user, 2026-12-24 (xem hình so ba kiểu, chọn "Thanh lấy màu trời"). Việc trả màu khi cuộn quá nửa tranh: gap filled — assistant (không thì thanh màu trời nằm trên phần trang màu nền) |
| §7.2: M2–M6, M10, M11 chứng minh các yêu cầu của mốc C | Các bước thủ công này dời sang plan F, cùng một bước mới: xem thanh trạng thái trên iPhone (hàng 6) | Chúng cần bản đã triển khai trên điện thoại; plan F là nơi hỏi người dùng trước khi đưa nhánh lên `main` và ghi checklist Bước 44 | gap filled — assistant |

Hàng 1 đến 4 đã được làm ở plan C1; chúng được ghi ở cả hai plan để người duyệt thấy trọn mốc C một lần.

## Contracts with Other Plans

**Consumes** (từ plan C1): `HomeScene({ pose, period, show })`; `StatusCardView({ state, now, who, pending, age, tiles, vitaminD })`; `MainActions({ state, busy, onTimer, onStop, onForgot, nextSide?, onLate? })`. `SKY_TOP` (`lib/rules/art.ts`). Từ plan A: `dayPeriod`, `greeting`, `scenePose`.

**Produces** (cho plan D–F):

- `components/home/HomeFrame.tsx`: `HomeFrame({ scene, header, children })`.
- `HomeHeader({ name, greeting })` và `HomeHeaderView({ name, greeting, night, onToggleNight })`: không còn prop `age`.
- `lib/rules/art.ts`: `sceneBarColor(family: ArtFamily, period: DayPeriod, shown: boolean, inView: boolean): string | null`.
- `lib/theme.ts`: `statusBarColor(theme: ThemeName, override: string | null): string`. `lib/hooks/useTheme.ts`: `setStatusBarOverride(color: string | null): void`; trang nào muốn thanh trạng thái có màu riêng thì gọi nó và trả lại bằng `null`.
- `lib/ui/categories.ts` không còn `CATEGORY_RUNNING`, `CATEGORY_SOLID`, `CATEGORY_TEXT`; `components/home/HeroCard.tsx` và `components/home/StatusTiles.tsx` không còn.
- Việc để lại cho plan D và F: nhãn các ô của Lớn lên và nhãn thẻ tóm tắt Tiêm chủng dùng màu `ink` (quyết định ở Spec Deviations). Việc để lại cho plan F: các bước thủ công M2–M6, M10, M11, và một bước mới trên iPhone (app cài ra màn hình chính): ở Hôm nay thanh giờ, pin có màu trời của tranh; cuộn xuống quá nửa tranh hoặc sang tab khác thì về màu nền.

---

### Task 1: Trang Hôm nay mới (spec R17–R26)

**Files:**

- Create: `components/home/HomeFrame.tsx`
- Modify: `components/home/HomeHeader.tsx`, `components/home/HomeScreen.tsx`, `components/home/HomeSkeleton.tsx`
- Delete: `components/home/HeroCard.tsx`, `components/home/StatusTiles.tsx`, `components/home/herocard.test.tsx`, `components/home/statustiles.test.tsx`
- Test: `components/home/homeheader.test.tsx`, `components/home/homescreen.test.tsx`, `components/auth/gate.test.tsx`

**Interfaces:**

- Consumes: các khối của plan C1; `dayPeriod`, `greeting`, `scenePose` (plan A).
- Produces: `HomeFrame({ scene: ReactNode, header: ReactNode, children: ReactNode })`; `HomeHeader({ name: string, greeting: string })`.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && ls components/home/HomeScene.tsx components/home/StatusCard.tsx components/home/MainActions.tsx`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2417 passed (2417)`, và ba tệp của plan C1 có mặt.

- [x] **Step 1: Sửa test, và xóa test của hai component sắp bỏ (patch 1)**

`herocard.test.tsx` và `statustiles.test.tsx` thử hai component bị thay hẳn; mọi điều chúng canh giữ đã có trong `statuscard.test.tsx` và `mainactions.test.tsx` của plan C1 (kể cả test của `PendingMark`).

```diff
diff --git a/components/auth/gate.test.tsx b/components/auth/gate.test.tsx
index 01c7b50..e50c3f1 100644
--- a/components/auth/gate.test.tsx
+++ b/components/auth/gate.test.tsx
@@ -14,7 +14,8 @@ describe("AuthGate states", () => {
     expect(html.indexOf("h-11 w-48 rounded-full")).toBeLessThan(
-      html.indexOf("h-[104px] rounded-[32px]"),
+      html.indexOf("h-[180px] rounded-[32px]"),
     );
+    expect(html.match(/h-14 rounded-full/g)).toHaveLength(1);
     expect(html).not.toContain("h-[300px]");
-    expect(html.match(/size-\[58px\] rounded-full/g)).toHaveLength(10);
-    expect(html.match(/kb-pulse/g)).toHaveLength(26);
+    expect(html.match(/size-\[58px\] rounded-\[20px\]/g)).toHaveLength(10);
+    expect(html.match(/kb-pulse/g)).toHaveLength(24);
     expect(html).not.toContain("Đang tải…");
diff --git a/components/home/homeheader.test.tsx b/components/home/homeheader.test.tsx
index e2ab4c7..c0ddc24 100644
--- a/components/home/homeheader.test.tsx
+++ b/components/home/homeheader.test.tsx
@@ -29,3 +29,3 @@ const day = renderToStaticMarkup(
     name="bun"
-    age="2 tháng 4 ngày"
+    greeting="Chào buổi trưa"
     night={false}
@@ -36,3 +36,4 @@ const day = renderToStaticMarkup(
 describe("HomeHeaderView", () => {
-  it("links the app icon, name and age to Cài đặt", () => {
+  // Spec 2026-12-24 R20.
+  it("links the app icon, the greeting and the name to Cài đặt; the age is not here", () => {
     expect(day).toContain('href="/cai-dat"');
@@ -42,4 +43,6 @@ describe("HomeHeaderView", () => {
     expect(day).not.toContain(">B</span>");
-    expect(day).toContain(">bun</span>");
-    expect(day).toContain(">2 tháng 4 ngày</span>");
+    expect(day).toContain(
+      '<span class="text-[13px] leading-[18px] font-semibold whitespace-nowrap text-ink/80">Chào buổi trưa</span><span class="truncate text-xl leading-6 font-bold">bun</span>',
+    );
+    expect(day).not.toContain("tháng");
     expect(day).not.toContain("Xin chào");
@@ -58,3 +61,3 @@ describe("HomeHeaderView", () => {
       name: "Bun",
-      age: "x",
+      greeting: "x",
       night: false,
@@ -87,3 +90,3 @@ describe("HomeHeaderView", () => {
     const night = renderToStaticMarkup(
-      <HomeHeaderView name="Bun" age="x" night onToggleNight={() => {}} />,
+      <HomeHeaderView name="Bun" greeting="x" night onToggleNight={() => {}} />,
     );
@@ -99,3 +102,3 @@ describe("HomeHeaderView", () => {
       name: "Bun",
-      age: "x",
+      greeting: "x",
       night: false,
@@ -111,3 +114,5 @@ describe("HomeHeader", () => {
   it("renders the day state on the server", () => {
-    const html = renderToStaticMarkup(<HomeHeader name="Bun" age="2 tháng" />);
+    const html = renderToStaticMarkup(
+      <HomeHeader name="Bun" greeting="Chào buổi tối" />,
+    );
     expect(html).toContain('aria-label="Bật chế độ ban đêm"');
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index ff486f7..5343ac7 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -108,10 +108,10 @@ vi.mock("./LongTimerBanner", async (importOriginal) => {
 });
-vi.mock("./HeroCard", async (importOriginal) => {
-  const actual = await importOriginal<typeof import("./HeroCard")>();
-  type Props = Parameters<typeof actual.HeroCardView>[0];
+vi.mock("./MainActions", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./MainActions")>();
+  type Props = Parameters<typeof actual.MainActions>[0];
   return {
-    HeroCardView: (props: Props) => {
+    MainActions: (props: Props) => {
       const log = props.state.kind === "running" ? props.state.log : null;
-      if (log) state.forgot.push(["hero", () => props.onForgot(log)]);
-      return actual.HeroCardView(props);
+      if (log) state.forgot.push(["main", () => props.onForgot(log)]);
+      return actual.MainActions(props);
     },
@@ -240,6 +240,6 @@ beforeEach(() => {
 
-// The loading shapes follow the page of spec 2026-11-19 §3: hero 104, three
-// 80 px tiles, two rows of five 58 px circles under a label, then two sections
-// with a 44 px title row each: three 96 px stat tiles, and four list rows.
-// 25 pulsing blocks in all.
+// The loading shapes follow the page of spec 2026-12-24 R26: the status card
+// 180, the main button 56, two rows of five 58 px tiles under a label, then
+// two sections with a 44 px title row each: three 96 px stat tiles, and four
+// list rows. 23 pulsing blocks in all.
 function expectHomeShapes(html: string) {
@@ -249,7 +249,7 @@ function expectHomeShapes(html: string) {
   expect(html).not.toContain("h-[300px]");
-  expect(html.match(/h-\[104px\] rounded-\[32px\]/g)).toHaveLength(1);
-  expect(html.match(/h-20 rounded-\[24px\]/g)).toHaveLength(3);
-  expect(html).toContain("grid grid-cols-3 gap-2");
+  expect(html.match(/h-\[180px\] rounded-\[32px\]/g)).toHaveLength(1);
+  expect(html.match(/h-14 rounded-full/g)).toHaveLength(1);
+  expect(html).not.toContain("h-20 rounded-[24px]");
   expect(html.match(/h-\[18px\]/g)).toHaveLength(2);
-  expect(html.match(/size-\[58px\] rounded-full/g)).toHaveLength(10);
+  expect(html.match(/size-\[58px\] rounded-\[20px\]/g)).toHaveLength(10);
   expect(html.match(/grid grid-cols-5 gap-1/g)).toHaveLength(2);
@@ -266,6 +266,6 @@ function expectHomeShapes(html: string) {
   expect(html.lastIndexOf(title)).toBeLessThan(html.indexOf("h-[60px]"));
-  expect(html.match(/kb-pulse/g)).toHaveLength(25);
+  expect(html.match(/kb-pulse/g)).toHaveLength(23);
   expectInOrder(html, [
-    "h-[104px]",
-    "h-20 rounded-[24px]",
+    "h-[180px]",
+    "h-14 rounded-full",
     "size-[58px]",
@@ -277,3 +277,3 @@ function expectHomeShapes(html: string) {
 describe("HomeScreen", () => {
-  it("while logs load: header, sync line, then the home shapes and nothing else", () => {
+  it("while logs load: the scene's block without a picture, header, sync line, then the home shapes", () => {
     const html = render({
@@ -289,2 +289,5 @@ describe("HomeScreen", () => {
     expect(html).not.toContain("Thay tã");
+    // Spec 2026-12-24 R18: the pose is not known yet.
+    expect(html).toContain('data-scene="true"');
+    expect(html).not.toContain("/art/scenes/");
     expectHomeShapes(html);
@@ -306,2 +309,5 @@ describe("HomeScreen", () => {
     expect(html).not.toContain("Cữ bú tiếp");
+    // Spec 2026-12-24 R23: no status card, so no main button either.
+    expect(html).not.toContain("min-h-14");
+    expect(html).not.toContain("Bé ngủ");
   });
@@ -320,2 +326,5 @@ describe("HomeScreen", () => {
     expect(html).not.toContain(">24 giờ qua<");
+    // With no logs known the card says so and the picture is the awake one.
+    expect(html).toContain(">Chưa có cữ bú nào gần đây</span>");
+    expect(html).toContain('src="/art/scenes/awake-trua-light.svg"');
   });
@@ -328,5 +337,14 @@ describe("HomeScreen with logs", () => {
     const html = loaded(DAY);
-    // React hoists a preload <link> for the header's app icon ahead of <main>.
-    expect(html).toMatch(
-      /^(?:<link rel="preload"[^>]*\/>)?<main class="[^"]*\bgap-3\.5\b[^"]*">/,
+    // Spec 2026-12-24 R19: the scene, the header over it, then the column,
+    // which carries the 14 px gap and starts over the bottom of the scene.
+    expect(html).toContain(
+      '<main class="relative mx-auto flex max-w-md flex-col p-4">',
+    );
+    // On paper the scene is hidden, so the column and the header drop the
+    // offsets that lay them over it (spec R108).
+    expect(html).toContain(
+      '<div class="relative -mt-[calc((100%+32px)*0.157)] flex flex-col gap-3.5 print:mt-0">',
+    );
+    expect(html).toContain(
+      '<div class="absolute inset-x-4 top-4 z-10 print:static">',
     );
@@ -334,2 +352,3 @@ describe("HomeScreen with logs", () => {
     expectInOrder(html, [
+      'data-scene="true"',
       "</header>",
@@ -338,5 +357,7 @@ describe("HomeScreen with logs", () => {
       ">Đang ngủ<",
-      "Nằm sấp · 1 giờ 00 phút · Ai đó",
       ">Cữ bú tiếp<",
       "Vitamin D đã uống 08:10",
+      "Bé dậy",
+      "Quên dừng? Chọn số phút",
+      "Nằm sấp · 1 giờ 00 phút · Ai đó",
       ">Bấm giờ<",
@@ -350,3 +371,3 @@ describe("HomeScreen with logs", () => {
   // Spec 2026-12-16 R10, R20–R22 (T10).
-  it("Quên dừng? on the banner, the hero card and the timer row opens the sheet for that timer", () => {
+  it("Quên dừng? on the banner, under the main button and on the timer row opens the sheet for that timer", () => {
     loaded(DAY);
@@ -359,3 +380,3 @@ describe("HomeScreen with logs", () => {
       ["banner", "t1"],
-      ["hero", "s1"],
+      ["main", "s1"],
       ["row", "t1"],
@@ -396,8 +417,44 @@ describe("HomeScreen with logs", () => {
 
-  it("draws no hero card when there is nothing to say: the tiles follow the header", () => {
+  // Spec 2026-12-24 R21 and R24, hero state "none".
+  it("with nothing to say the card keeps the age and the three columns, and the main button is Bé ngủ", () => {
     const html = loaded([bottle("f1", "04:00")]);
-    expect(html).not.toContain("rounded-[32px]");
+    expect(html.match(/rounded-\[32px\]/g)).toHaveLength(1);
+    expect(html).not.toContain("h-px bg-line");
     expect(html).toContain(">14:00</span>");
     expect(html).toContain(">còn 2g</span>");
-    expectInOrder(html, ["</header>", ">Cữ bú tiếp<", ">Bấm giờ<"]);
+    expectInOrder(html, [
+      "</header>",
+      ">2 tháng 4 ngày</span>",
+      ">Cữ bú tiếp<",
+      "Bé ngủ</button>",
+      ">Bấm giờ<",
+    ]);
+  });
+
+  // Spec 2026-12-24 R17, R20 and R22. NOW is 12:00 in Vietnam.
+  it("draws the scene of the pose and the hour, greets by the hour, and shows the age in the card only", () => {
+    const asleep = loaded(DAY);
+    expect(asleep).toContain('src="/art/scenes/sleep-trua-light.svg"');
+    expect(asleep).toContain(">Chào buổi trưa</span>");
+    const header = asleep.slice(0, asleep.indexOf("</header>"));
+    expect(header).toContain(">Bun</span>");
+    expect(header).not.toContain("tháng");
+    expect(asleep.match(/>2 tháng 4 ngày<\/span>/g)).toHaveLength(1);
+    // A sleep that has ended: the awake scene.
+    const awake = loaded([
+      row("s0", "sleep", "02:00", "03:00"),
+      bottle("f1", "04:00"),
+    ]);
+    expect(awake).toContain('src="/art/scenes/awake-trua-light.svg"');
+    expect(awake).toContain(">Đang thức</span>");
+    expect(awake).toContain("Bé ngủ</button>");
+  });
+
+  // Spec 2026-12-24 R103: the scene follows the sleep, whatever else runs.
+  it("a feed running beside a sleep still shows the sleeping scene", () => {
+    const html = loaded([
+      row("s1", "sleep", "04:30", null),
+      row("b1", "breast", "04:40", null, { side: "left" }),
+    ]);
+    expect(html).toContain('src="/art/scenes/sleep-trua-light.svg"');
   });
```

```bash
git rm -q components/home/herocard.test.tsx components/home/statustiles.test.tsx
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/home/homeheader.test.tsx components/home/homescreen.test.tsx components/auth/gate.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: chín dòng `×`, `Test Files  3 failed (3)`, `Tests  9 failed | 22 passed (31)`.

```bash
git add components/home/homeheader.test.tsx components/home/homescreen.test.tsx components/auth/gate.test.tsx
git commit -m "test(home): the home page with the scene, the status card and the main buttons" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Ráp trang (patch 2), rồi xóa hai component cũ**

Hình học nằm trọn trong `HomeFrame`: tranh rộng hơn cột 32 px và cao bằng 340/390 bề rộng, nên 18% chiều cao tranh là 15,7% bề rộng tranh; cột lùi lên đúng khoảng đó bằng lề trên âm tính theo phần trăm bề rộng. Cột là phần tử `relative` đứng sau tranh nên vẽ đè lên đáy tranh. Băng cảnh báo là những phần tử đầu của cột, nên nằm ngay dưới tranh và trên thẻ. Khi `failed`, chỗ của thẻ là `ErrorCard` và không có khối nút chính. Khi in, tranh ẩn (R108), nên đầu trang và cột bỏ phần đè lên tranh (`print:static`, `print:mt-0`); test của `HomeScreen` canh hai lớp này.

```diff
diff --git a/components/home/HomeFrame.tsx b/components/home/HomeFrame.tsx
new file mode 100644
index 0000000..260eb2d
--- /dev/null
+++ b/components/home/HomeFrame.tsx
@@ -0,0 +1,28 @@
+import type { ReactNode } from "react";
+
+// Spec 2026-12-24 R17–R19: the geometry of the home page. The scene comes
+// first and reaches the top of the screen; the header lies over its top; the
+// column carries the 14 px gap and its first block starts at 82% of the
+// scene's height (the scene is 32 px wider than the column and 340/390 as
+// tall as wide, so 18% of its height is 15.7% of its width). On paper the
+// scene is not there (spec R108), so the header and the column go back into
+// the normal flow.
+export function HomeFrame({
+  scene,
+  header,
+  children,
+}: {
+  scene: ReactNode;
+  header: ReactNode;
+  children: ReactNode;
+}) {
+  return (
+    <main className="relative mx-auto flex max-w-md flex-col p-4">
+      {scene}
+      <div className="absolute inset-x-4 top-4 z-10 print:static">{header}</div>
+      <div className="relative -mt-[calc((100%+32px)*0.157)] flex flex-col gap-3.5 print:mt-0">
+        {children}
+      </div>
+    </main>
+  );
+}
diff --git a/components/home/HomeHeader.tsx b/components/home/HomeHeader.tsx
index 20b7b75..a2588e7 100644
--- a/components/home/HomeHeader.tsx
+++ b/components/home/HomeHeader.tsx
@@ -8,5 +8,7 @@ import { useNightMode } from "@/lib/hooks/useTheme";
 
+// Spec 2026-12-24 R20: the greeting of the time of day over the baby's name.
+// The age moved into the status card.
 export function HomeHeaderView({
   name,
-  age,
+  greeting,
   night,
@@ -15,3 +17,3 @@ export function HomeHeaderView({
   name: string;
-  age: string;
+  greeting: string;
   night: boolean;
@@ -27,4 +29,6 @@ export function HomeHeaderView({
         <span className="flex min-w-0 flex-col">
+          <span className="text-[13px] leading-[18px] font-semibold whitespace-nowrap text-ink/80">
+            {greeting}
+          </span>
           <span className="truncate text-xl leading-6 font-bold">{name}</span>
-          <span className="text-[13px] text-muted">{age}</span>
         </span>
@@ -59,3 +63,9 @@ export function HomeHeaderView({
 
-export function HomeHeader({ name, age }: { name: string; age: string }) {
+export function HomeHeader({
+  name,
+  greeting,
+}: {
+  name: string;
+  greeting: string;
+}) {
   const { night, toggle } = useNightMode();
@@ -64,3 +74,3 @@ export function HomeHeader({ name, age }: { name: string; age: string }) {
       name={name}
-      age={age}
+      greeting={greeting}
       night={night}
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index 68f3171..a182998 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -16,2 +16,3 @@ import { useOutboxEntries } from "@/lib/hooks/useOutboxEntries";
 import { homeAlerts, vitaminDToday } from "@/lib/rules/alerts";
+import { dayPeriod, greeting, scenePose } from "@/lib/rules/art";
 import { heroState } from "@/lib/rules/hero";
@@ -27,6 +28,8 @@ import { AlertBanners } from "./AlertBanners";
 import { CloseReminder, EpisodeCard } from "./EpisodeHomeCards";
-import { HeroCardView } from "./HeroCard";
+import { HomeFrame } from "./HomeFrame";
 import { HomeHeader } from "./HomeHeader";
+import { HomeScene } from "./HomeScene";
 import { HomeSkeleton } from "./HomeSkeleton";
 import { LongTimerBanner } from "./LongTimerBanner";
+import { MainActions } from "./MainActions";
 import { QuickLogGrid } from "./QuickLogGrid";
@@ -34,3 +37,3 @@ import { RecentCard } from "./RecentCard";
 import { StatsSection } from "./StatsSection";
-import { StatusTiles } from "./StatusTiles";
+import { StatusCardView } from "./StatusCard";
 import { TimerButtons } from "./TimerButtons";
@@ -98,6 +101,11 @@ export function HomeScreen({
     members.data?.find((m) => m.user_id === userId)?.display_name ?? "Ai đó";
+  const period = dayPeriod(now);
 
   return (
-    <main className="mx-auto flex max-w-md flex-col gap-3.5 p-4">
-      <HomeHeader name={baby.name} age={formatAgeVi(baby.dob, now)} />
+    <HomeFrame
+      scene={
+        <HomeScene pose={scenePose(rows)} period={period} show={!loading} />
+      }
+      header={<HomeHeader name={baby.name} greeting={greeting(period)} />}
+    >
       <SyncBarSlot />
@@ -138,14 +146,30 @@ export function HomeScreen({
           ) : (
-            <HeroCardView
-              state={hero}
-              now={now}
-              who={heroLog ? nameOf(heroLog.created_by) : ""}
-              pending={heroLog ? pending.has(heroLog.id) : false}
-              busy={actions.busy}
-              onTimer={actions.pressTimer}
-              onStop={actions.stopTimer}
-              onForgot={actions.openStopAt}
-              nextSide={nextSide}
-              onLate={actions.openLate}
-            />
+            <>
+              <StatusCardView
+                state={hero}
+                now={now}
+                who={heroLog ? nameOf(heroLog.created_by) : ""}
+                pending={heroLog ? pending.has(heroLog.id) : false}
+                age={formatAgeVi(baby.dob, now)}
+                tiles={
+                  logs.data
+                    ? statusTiles({
+                        logs: rows,
+                        feedIntervalMin: baby.feed_interval_min,
+                        now,
+                      })
+                    : null
+                }
+                vitaminD={vitaminD}
+              />
+              <MainActions
+                state={hero}
+                busy={actions.busy}
+                onTimer={actions.pressTimer}
+                onStop={actions.stopTimer}
+                onForgot={actions.openStopAt}
+                nextSide={nextSide}
+                onLate={actions.openLate}
+              />
+            </>
           )}
@@ -165,13 +189,2 @@ export function HomeScreen({
 
-          {logs.data && (
-            <StatusTiles
-              tiles={statusTiles({
-                logs: rows,
-                feedIntervalMin: baby.feed_interval_min,
-                now,
-              })}
-              vitaminD={vitaminD}
-            />
-          )}
-
           <TimerButtons
@@ -235,3 +248,3 @@ export function HomeScreen({
       />
-    </main>
+    </HomeFrame>
   );
diff --git a/components/home/HomeSkeleton.tsx b/components/home/HomeSkeleton.tsx
index 7ddd25d..a4af245 100644
--- a/components/home/HomeSkeleton.tsx
+++ b/components/home/HomeSkeleton.tsx
@@ -2,7 +2,7 @@ import { Skeleton } from "@/components/ui/Skeleton";
 
-// The loading shapes of the home page (spec 2026-11-19 §3), at its sizes so
-// little moves when the data lands: the hero at its shortest (a late feed makes
-// the real one taller), three status tiles, the Bấm giờ and Ghi nhanh rows of
-// five 58 px circles under their labels, then "24 giờ qua" and "Gần đây", each
-// a 44 px title row over its stat tiles or list rows.
+// The loading shapes of the home page (spec 2026-12-24 R26), at its sizes so
+// little moves when the data lands: the status card, the main button, the
+// Bấm giờ and Ghi nhanh rows of five 58 px tiles under their labels, then
+// "24 giờ qua" and "Gần đây", each a 44 px title row over its stat tiles or
+// list rows.
 export function HomeSkeleton() {
@@ -10,8 +10,4 @@ export function HomeSkeleton() {
     <div aria-busy="true" className="flex flex-col gap-3.5">
-      <Skeleton className="h-[104px] rounded-[32px]" />
-      <div className="grid grid-cols-3 gap-2">
-        {[0, 1, 2].map((i) => (
-          <Skeleton key={i} className="h-20 rounded-[24px]" />
-        ))}
-      </div>
+      <Skeleton className="h-[180px] rounded-[32px]" />
+      <Skeleton className="h-14 rounded-full" />
       {[0, 1].map((row) => (
@@ -20,6 +16,6 @@ export function HomeSkeleton() {
           <div className="grid grid-cols-5 gap-1">
-            {/* 80 px: the circle, its gap and the one-line label under it. */}
+            {/* 80 px: the tile, its gap and the one-line label under it. */}
             {[0, 1, 2, 3, 4].map((i) => (
               <div key={i} className="flex h-20 justify-center">
-                <Skeleton className="size-[58px] rounded-full" />
+                <Skeleton className="size-[58px] rounded-[20px]" />
               </div>
```

```bash
git rm -q components/home/HeroCard.tsx components/home/StatusTiles.tsx
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/home/homeheader.test.tsx components/home/homescreen.test.tsx components/auth/gate.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  3 passed (3)`, `Tests  31 passed (31)`.

```bash
git add components/home/HomeFrame.tsx components/home/HomeHeader.tsx components/home/HomeScreen.tsx components/home/HomeSkeleton.tsx
git commit -m "feat(home): the home page opens with the scene; one status card, one row of main buttons" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Thanh trạng thái lấy màu trời của tranh (spec R17, theo Spec Deviations)

**Files:**

- Modify: `lib/theme.ts`, `lib/hooks/useTheme.ts`, `lib/rules/art.ts`, `components/home/HomeScene.tsx`
- Create: `lib/hooks/useTheme.test.ts`
- Test: `lib/theme.test.ts`, `lib/hooks/useTheme.test.ts`, `lib/rules/art.test.ts`

**Interfaces:**

- Consumes: `SKY_TOP` (plan C1); `THEME_COLORS` (`lib/theme.ts`); `applyTheme` (`lib/hooks/useTheme.ts`).
- Produces: `statusBarColor(theme, override)`; `setStatusBarOverride(color)`; `sceneBarColor(family, period, shown, inView)`; `HomeSceneView` nhận thêm prop tùy chọn `frameRef`.

App cài ra màn hình chính của iPhone được xếp dưới thanh trạng thái (`appleWebApp.statusBarStyle: "default"` trong `app/layout.tsx`, giữ nguyên), nên tranh không thể chạm mép trên thật. Màu của thanh là `meta[name=theme-color]`, do `applyTheme()` ghi bằng màu nền của theme và ghi lại mỗi phút. Task này cho một trang báo màu nó muốn: màu đó được giữ trong module, `applyTheme()` tôn trọng nó, và `null` trả thanh về theme. `HomeScene` báo `SKY_TOP` của cảnh khi ảnh đang hiện và còn ít nhất nửa tranh trên màn hình, và trả lại khi ảnh ẩn (đang tải, tệp lỗi, rời trang Hôm nay) hoặc khi trang được cuộn quá nửa tranh; không thì thanh màu trời sẽ nằm trên phần trang màu nền. Việc chọn màu là hàm thuần `sceneBarColor`.

- [x] **Step 1: Viết test (patch 3)**

Test của repo không có DOM, nên `document` và `window` trong `useTheme.test.ts` là vật thế (`vi.stubGlobal`): một `<html>` giả, hai thẻ meta giả, và bộ nhớ không có gì ngoài lịch Ban đêm đang tắt (để theme là `rose` ở mọi giờ).

```diff
diff --git a/lib/hooks/useTheme.test.ts b/lib/hooks/useTheme.test.ts
new file mode 100644
index 0000000..b76a516
--- /dev/null
+++ b/lib/hooks/useTheme.test.ts
@@ -0,0 +1,72 @@
+import { afterEach, describe, expect, it, vi } from "vitest";
+import { THEMES } from "@/lib/ui/tokens";
+import { applyTheme, setStatusBarOverride } from "./useTheme";
+
+// No DOM here: <html>, the two theme-color metas, the device setting and the
+// storage are stand-ins.
+function page(theme: string) {
+  const metas = [0, 1].map(() => {
+    const meta = { content: "" };
+    return {
+      meta,
+      setAttribute: (name: string, value: string) => {
+        if (name === "content") meta.content = value;
+      },
+    };
+  });
+  const html = { dataset: { theme } as { theme?: string } };
+  vi.stubGlobal("document", {
+    documentElement: html,
+    querySelectorAll: (selector: string) =>
+      selector === 'meta[name="theme-color"]' ? metas : [],
+  });
+  vi.stubGlobal("window", {
+    matchMedia: () => ({ matches: false }),
+    // Hồng dịu by day, and no night schedule: the theme is "rose" at any hour.
+    localStorage: {
+      getItem: (key: string) =>
+        key === "be-yeu-night-schedule"
+          ? JSON.stringify({ enabled: false, start: "21:00", end: "06:00" })
+          : null,
+      setItem: () => {},
+      removeItem: () => {},
+    },
+  });
+  return { html, colors: () => metas.map(({ meta }) => meta.content) };
+}
+
+afterEach(() => {
+  setStatusBarOverride(null);
+  vi.unstubAllGlobals();
+});
+
+// Spec 2026-12-24 R17, as decided on 2026-12-24.
+describe("the status bar colour", () => {
+  it("is the theme's page colour until a page asks for another", () => {
+    const { html, colors } = page("lavender");
+    expect(applyTheme()).toBe("rose");
+    expect(html.dataset.theme).toBe("rose");
+    expect(colors()).toEqual([THEMES.rose.bg, THEMES.rose.bg]);
+  });
+
+  it("takes the colour a page asks for, on both metas, at once", () => {
+    const { colors } = page("rose");
+    setStatusBarOverride("#A9D6F8");
+    expect(colors()).toEqual(["#A9D6F8", "#A9D6F8"]);
+  });
+
+  it("keeps that colour when the theme is applied again, as it is every minute", () => {
+    const { colors } = page("rose");
+    setStatusBarOverride("#A9D6F8");
+    applyTheme();
+    expect(colors()).toEqual(["#A9D6F8", "#A9D6F8"]);
+  });
+
+  it("goes back to the page colour of the theme in force when the page lets go", () => {
+    const { colors } = page("night");
+    setStatusBarOverride("#A9D6F8");
+    expect(colors()).toEqual(["#A9D6F8", "#A9D6F8"]);
+    setStatusBarOverride(null);
+    expect(colors()).toEqual([THEMES.night.bg, THEMES.night.bg]);
+  });
+});
diff --git a/lib/rules/art.test.ts b/lib/rules/art.test.ts
index 776d396..4954727 100644
--- a/lib/rules/art.test.ts
+++ b/lib/rules/art.test.ts
@@ -9,2 +9,3 @@ import {
   SCENE_POSES,
+  sceneBarColor,
   scenePose,
@@ -124 +125,16 @@ describe("sceneVisible", () => {
 });
+
+// Spec 2026-12-24 R17, as decided on 2026-12-24.
+describe("sceneBarColor", () => {
+  it("is the top of the scene's sky while the picture shows on screen", () => {
+    expect(sceneBarColor("light", "trua", true, true)).toBe("#A9D6F8");
+    expect(sceneBarColor("dark", "toi", true, true)).toBe("#1B1638");
+    expect(sceneBarColor("night", "sang", true, true)).toBe("#0A0705");
+  });
+
+  it("is null without a picture, and when the page is scrolled past it", () => {
+    expect(sceneBarColor("light", "trua", false, true)).toBeNull();
+    expect(sceneBarColor("light", "trua", true, false)).toBeNull();
+    expect(sceneBarColor("light", "trua", false, false)).toBeNull();
+  });
+});
diff --git a/lib/theme.test.ts b/lib/theme.test.ts
index a4761c4..bb853e9 100644
--- a/lib/theme.test.ts
+++ b/lib/theme.test.ts
@@ -16,2 +16,3 @@ import {
   resolveTheme,
+  statusBarColor,
   THEME_COLORS,
@@ -21,2 +22,3 @@ import {
 } from "./theme";
+import { THEMES } from "./ui/tokens";
 
@@ -66,2 +68,9 @@ describe("theme storage", () => {
 
+  // Spec 2026-12-24 R17, as decided on 2026-12-24.
+  it("statusBarColor is the theme's page colour unless a page overrides it", () => {
+    expect(statusBarColor("lavender", null)).toBe(THEMES.lavender.bg);
+    expect(statusBarColor("night", null)).toBe(THEMES.night.bg);
+    expect(statusBarColor("lavender", "#A9D6F8")).toBe("#A9D6F8");
+  });
+
   it("status bar colours match each theme's page colour", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/theme.test.ts lib/hooks/useTheme.test.ts lib/rules/art.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bảy dòng `×`, `Test Files  3 failed (3)`, `Tests  7 failed | 44 passed (51)`.

```bash
git add lib/theme.test.ts lib/hooks/useTheme.test.ts lib/rules/art.test.ts
git commit -m "test(theme): a page can give the status bar its own colour" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Thêm màu riêng của thanh trạng thái, và cho `HomeScene` dùng nó (patch 4)**

Hai hiệu ứng trong `HomeScene` (theo dõi tranh còn trên màn hình bằng `IntersectionObserver`, và báo màu cho thanh) không có unit test: không có DOM thì `useEffect` không chạy. Chúng được đo trên trình duyệt ở Task 4 Step 2. Ngưỡng là nửa tranh: quá đó thì phần trời đã trôi khỏi mép trên.

```diff
diff --git a/components/home/HomeScene.tsx b/components/home/HomeScene.tsx
index d656031..e6bc464 100644
--- a/components/home/HomeScene.tsx
+++ b/components/home/HomeScene.tsx
@@ -2,4 +2,5 @@
 
-import { useState } from "react";
+import { type Ref, useEffect, useRef, useState } from "react";
 import { useArtFamily } from "@/lib/hooks/useArtFamily";
+import { setStatusBarOverride } from "@/lib/hooks/useTheme";
 import {
@@ -7,2 +8,3 @@ import {
   type ScenePose,
+  sceneBarColor,
   sceneSrc,
@@ -20,2 +22,3 @@ export function HomeSceneView({
   onError,
+  frameRef,
 }: {
@@ -23,2 +26,3 @@ export function HomeSceneView({
   onError: (src: string) => void;
+  frameRef?: Ref<HTMLDivElement>;
 }) {
@@ -26,2 +30,3 @@ export function HomeSceneView({
     <div
+      ref={frameRef}
       data-scene
@@ -62,3 +67,31 @@ export function HomeScene({
   const shown = show && sceneVisible(src, failedSrc);
-  return <HomeSceneView src={shown ? src : null} onError={setFailedSrc} />;
+  // The installed app is laid out under the status bar, so the picture
+  // cannot reach the top of the screen. While it shows at the top of the
+  // page, the bar takes the colour of its sky and the two read as one; once
+  // more than half of it is scrolled away, the bar goes back to the theme.
+  const frame = useRef<HTMLDivElement>(null);
+  const [inView, setInView] = useState(true);
+  useEffect(() => {
+    const node = frame.current;
+    if (!node || typeof IntersectionObserver === "undefined") return;
+    const observer = new IntersectionObserver(
+      ([entry]) => setInView(entry.intersectionRatio >= 0.5),
+      { threshold: 0.5 },
+    );
+    observer.observe(node);
+    return () => observer.disconnect();
+  }, []);
+  const barColor = sceneBarColor(family, period, shown, inView);
+  useEffect(() => {
+    if (barColor === null) return;
+    setStatusBarOverride(barColor);
+    return () => setStatusBarOverride(null);
+  }, [barColor]);
+  return (
+    <HomeSceneView
+      frameRef={frame}
+      src={shown ? src : null}
+      onError={setFailedSrc}
+    />
+  );
 }
diff --git a/lib/hooks/useTheme.ts b/lib/hooks/useTheme.ts
index 750fec5..c971dc5 100644
--- a/lib/hooks/useTheme.ts
+++ b/lib/hooks/useTheme.ts
@@ -14,3 +14,3 @@ import {
   readThemeState,
-  THEME_COLORS,
+  statusBarColor,
   THEME_STORAGE_KEY,
@@ -47,2 +47,12 @@ function storageRemove(key: string): void {
 
+// The colour a page asked the status bar to take; applyTheme() runs every
+// minute and must not take it back.
+let statusBarOverride: string | null = null;
+
+function writeStatusBar(theme: ThemeName): void {
+  const color = statusBarColor(theme, statusBarOverride);
+  for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
+    meta.setAttribute("content", color);
+}
+
 export function applyTheme(): ThemeName {
@@ -63,4 +73,3 @@ export function applyTheme(): ThemeName {
   document.documentElement.dataset.theme = theme;
-  for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
-    meta.setAttribute("content", THEME_COLORS[theme]);
+  writeStatusBar(theme);
   return theme;
@@ -68,2 +77,8 @@ export function applyTheme(): ThemeName {
 
+// Spec 2026-12-24 R17: null gives the status bar back to the theme.
+export function setStatusBarOverride(color: string | null): void {
+  statusBarOverride = color;
+  writeStatusBar(currentTheme());
+}
+
 export function useSystemThemeSync(): void {
diff --git a/lib/rules/art.ts b/lib/rules/art.ts
index 07ac5bd..36b5080 100644
--- a/lib/rules/art.ts
+++ b/lib/rules/art.ts
@@ -68,2 +68,14 @@ export const SKY_TOP: Record<ArtFamily, Record<DayPeriod, string>> = {
 
+// The colour the scene asks the status bar to take: the top of its sky while
+// the picture shows and at least half of it is on screen. null leaves the bar
+// to the theme (no picture, or the page is scrolled past it).
+export function sceneBarColor(
+  family: ArtFamily,
+  period: DayPeriod,
+  shown: boolean,
+  inView: boolean,
+): string | null {
+  return shown && inView ? SKY_TOP[family][period] : null;
+}
+
 const GREETING: Record<DayPeriod, string> = {
diff --git a/lib/theme.ts b/lib/theme.ts
index 5a8700b..d1f226c 100644
--- a/lib/theme.ts
+++ b/lib/theme.ts
@@ -26,2 +26,12 @@ export const THEME_COLORS = Object.fromEntries(
 
+// Spec 2026-12-24 R17, as decided on 2026-12-24: the home page gives the
+// status bar the colour of its scene's sky. `override` null hands the bar
+// back to the theme.
+export function statusBarColor(
+  theme: ThemeName,
+  override: string | null,
+): string {
+  return override ?? THEME_COLORS[theme];
+}
+
 export const THEME_OPTIONS: { value: ThemePref; label: string }[] = [
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/theme.test.ts lib/hooks/useTheme.test.ts lib/rules/art.test.ts components/home/homescene.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  4 passed (4)`, `Tests  57 passed (57)`.

```bash
git add lib/theme.ts lib/hooks/useTheme.ts lib/rules/art.ts components/home/HomeScene.tsx
git commit -m "feat(home): the status bar takes the colour of the scene's sky" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Expected (not run here), trên iPhone với app cài ra màn hình chính: ở Hôm nay thanh giờ, pin có màu trời của tranh; cuộn xuống quá nửa tranh hoặc sang tab khác thì về màu nền của theme. Nếu iOS không đổi màu thanh khi `theme-color` đổi lúc app đang chạy, thanh giữ màu nền như hiện nay và không có gì hỏng. Bước kiểm trên máy thật thuộc plan F.

### Task 3: Xóa ba bảng màu nền đặc (câu cuối của spec R16)

**Files:**

- Modify: `lib/ui/categories.ts`
- Test: `lib/ui/categories.test.ts`

**Interfaces:**

- Consumes: không có.
- Produces: `lib/ui/categories.ts` còn `CATEGORIES`, `ART_FOR_LOG`, `categoryOf`, `CATEGORY_CHIP`, `CATEGORY_RING`.

- [x] **Step 1: Kiểm không còn nơi nào dùng ba bảng này**

Run: `grep -rnE "CATEGORY_RUNNING|CATEGORY_SOLID|CATEGORY_TEXT" --include="*.ts" --include="*.tsx" app components lib | grep -v "lib/ui/categories"`
Expected: không in dòng nào (sau Task 1, nơi dùng cuối cùng là `HeroCard.tsx` đã bị xóa).

- [x] **Step 2: Sửa test (patch 5)**

```diff
diff --git a/lib/ui/categories.test.ts b/lib/ui/categories.test.ts
index 7434793..7c7b220 100644
--- a/lib/ui/categories.test.ts
+++ b/lib/ui/categories.test.ts
@@ -8,5 +8,2 @@ import {
   CATEGORY_RING,
-  CATEGORY_RUNNING,
-  CATEGORY_SOLID,
-  CATEGORY_TEXT,
   categoryOf,
@@ -102,21 +99,7 @@ describe("category class maps", () => {
 
-  it("CATEGORY_RUNNING fills every category with its colour inside a halo", () => {
-    expect(CATEGORY_RUNNING["cat-sleep"]).toBe(
-      "bg-cat-sleep ring-4 ring-cat-sleep/30",
-    );
-    expect(Object.keys(CATEGORY_RUNNING)).toHaveLength(9);
-  });
-
-  // Spec 2026-11-19 §4: the 36 px circle of the tab bar's timer tile.
-  it("CATEGORY_SOLID fills every category with its colour, without a halo", () => {
-    expect(CATEGORY_SOLID["cat-sleep"]).toBe("bg-cat-sleep text-bg");
-    expect(Object.keys(CATEGORY_SOLID)).toHaveLength(9);
-    for (const classes of Object.values(CATEGORY_SOLID))
-      expect(classes).not.toContain("ring");
-  });
-
-  // The idle circle of a round timer button: only the icon takes the colour.
-  it("CATEGORY_TEXT colours every category's icon", () => {
-    expect(CATEGORY_TEXT["cat-pump"]).toBe("text-cat-pump");
-    expect(Object.keys(CATEGORY_TEXT)).toHaveLength(9);
+  // Spec 2026-12-24 R16: the solid fills of the line-icon circles are gone.
+  it("has no solid-fill maps left", async () => {
+    const all: Record<string, unknown> = await import("./categories");
+    for (const name of ["CATEGORY_RUNNING", "CATEGORY_SOLID", "CATEGORY_TEXT"])
+      expect(all[name], name).toBeUndefined();
   });
```

- [x] **Step 3: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/ui/categories.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: một dòng `×` ("has no solid-fill maps left"), `Test Files  1 failed (1)`, `Tests  1 failed | 10 passed (11)`.

```bash
git add lib/ui/categories.test.ts
git commit -m "test(ui): no solid-fill category maps left" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Xóa ba bảng (patch 6)**

```diff
diff --git a/lib/ui/categories.ts b/lib/ui/categories.ts
index 0aeba09..770f4ca 100644
--- a/lib/ui/categories.ts
+++ b/lib/ui/categories.ts
@@ -84,15 +84,2 @@ export const CATEGORY_CHIP: Record<CategoryToken, string> = {
 
-// Circle of a running timer: the category colour, solid, inside a 30% halo.
-export const CATEGORY_RUNNING: Record<CategoryToken, string> = {
-  "cat-feed": "bg-cat-feed ring-4 ring-cat-feed/30",
-  "cat-bottle": "bg-cat-bottle ring-4 ring-cat-bottle/30",
-  "cat-sleep": "bg-cat-sleep ring-4 ring-cat-sleep/30",
-  "cat-diaper": "bg-cat-diaper ring-4 ring-cat-diaper/30",
-  "cat-pump": "bg-cat-pump ring-4 ring-cat-pump/30",
-  "cat-tummy": "bg-cat-tummy ring-4 ring-cat-tummy/30",
-  "cat-med": "bg-cat-med ring-4 ring-cat-med/30",
-  "cat-temp": "bg-cat-temp ring-4 ring-cat-temp/30",
-  "cat-bath": "bg-cat-bath ring-4 ring-cat-bath/30",
-};
-
 // Spec 2026-12-24 R9: a running art-icon tile keeps its tint and gains a ring
@@ -110,27 +97 @@ export const CATEGORY_RING: Record<CategoryToken, string> = {
 };
-
-// The same solid circle without the halo, under an icon in the page colour.
-export const CATEGORY_SOLID: Record<CategoryToken, string> = {
-  "cat-feed": "bg-cat-feed text-bg",
-  "cat-bottle": "bg-cat-bottle text-bg",
-  "cat-sleep": "bg-cat-sleep text-bg",
-  "cat-diaper": "bg-cat-diaper text-bg",
-  "cat-pump": "bg-cat-pump text-bg",
-  "cat-tummy": "bg-cat-tummy text-bg",
-  "cat-med": "bg-cat-med text-bg",
-  "cat-temp": "bg-cat-temp text-bg",
-  "cat-bath": "bg-cat-bath text-bg",
-};
-
-// Only the icon takes the category colour, e.g. on a glass circle.
-export const CATEGORY_TEXT: Record<CategoryToken, string> = {
-  "cat-feed": "text-cat-feed",
-  "cat-bottle": "text-cat-bottle",
-  "cat-sleep": "text-cat-sleep",
-  "cat-diaper": "text-cat-diaper",
-  "cat-pump": "text-cat-pump",
-  "cat-tummy": "text-cat-tummy",
-  "cat-med": "text-cat-med",
-  "cat-temp": "text-cat-temp",
-  "cat-bath": "text-cat-bath",
-};
```

- [x] **Step 5: Chạy để thấy test xanh**

Run: `bunx vitest run lib/ui/categories.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  11 passed (11)`.

```bash
git add lib/ui/categories.ts
git commit -m "refactor(ui): drop the solid-fill category maps" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 4: Kiểm cuối của mốc C

**Files:**

- Create rồi xóa: `app/fixture-home/page.tsx` (không commit)

**Interfaces:**

- Consumes: mọi thứ của plan C1 và Task 1–3.
- Produces: không có.

- [x] **Step 1: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  240 passed (240)`, `Tests  2398 passed (2398)` (ít hơn đầu plan: hai file test cũ bị xóa, một file test mới); ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

- [x] **Step 2: Nhìn trang Hôm nay mới bằng một trang fixture tạm**

Trang thật cần đăng nhập và dữ liệu của gia đình, nên dùng trang fixture: nó dùng đúng `HomeFrame`, `HomeScene`, `HomeHeader`, `StatusCardView`, `MainActions`, `TimerButtons`, `QuickLogGrid` của app với dữ liệu giả, và có các nút đổi trạng thái, đổi buổi và ẩn tranh ở cuối trang. Tạo `app/fixture-home/page.tsx` (không commit):

```tsx
"use client";

import { useState } from "react";
import { HomeFrame } from "@/components/home/HomeFrame";
import { HomeHeader } from "@/components/home/HomeHeader";
import { HomeScene } from "@/components/home/HomeScene";
import { MainActions } from "@/components/home/MainActions";
import { QuickLogGrid } from "@/components/home/QuickLogGrid";
import { StatusCardView } from "@/components/home/StatusCard";
import { TimerButtons } from "@/components/home/TimerButtons";
import { DAY_PERIODS, type DayPeriod, greeting } from "@/lib/rules/art";
import type { HeroState } from "@/lib/rules/hero";
import type { StatusTile } from "@/lib/rules/status";
import type { LogRow } from "@/lib/supabase/rows";

// Temporary page of plan C's last check. Never committed.
const NOW = new Date("2026-12-24T05:00:00.000Z");
const log = (type: string, details: unknown): LogRow =>
  ({
    id: "l1",
    baby_id: "b1",
    type,
    started_at: "2026-12-24T04:18:00.000Z",
    ended_at: null,
    details,
    note: null,
    created_by: "u1",
    created_at: "2026-12-24T04:18:00.000Z",
    updated_at: "2026-12-24T04:18:00.000Z",
  }) as LogRow;
const STATES: Record<string, HeroState<LogRow>> = {
  Ngủ: { kind: "running", log: log("sleep", {}) },
  Thức: { kind: "awake", since: new Date("2026-12-24T03:01:00.000Z") },
  Bú: { kind: "running", log: log("breast", { side: "left" }) },
  "Trễ cữ": {
    kind: "overdue",
    due: new Date("2026-12-24T04:30:00.000Z"),
    lateMinutes: 30,
  },
  "Chưa có gì": { kind: "none" },
};
const TILES: StatusTile[] = [
  { label: "Cữ bú tiếp", value: "14:07", note: "còn 2g 7p", tone: "good" },
  { label: "Bú gần nhất", value: "11:07", note: "trái · 12p", tone: "muted" },
  { label: "Tã gần nhất", value: "10:20", note: "ướt", tone: "muted" },
];

export default function Page() {
  const [name, setName] = useState("Ngủ");
  const [period, setPeriod] = useState<DayPeriod>("trua");
  const [show, setShow] = useState(true);
  const state = STATES[name];
  const asleep = state.kind === "running" && state.log.type === "sleep";
  return (
    <HomeFrame
      scene={
        <HomeScene
          pose={asleep ? "sleep" : "awake"}
          period={period}
          show={show}
        />
      }
      header={<HomeHeader name="Bun" greeting={greeting(period)} />}
    >
      <StatusCardView
        state={state}
        now={NOW}
        who="Mẹ"
        pending={false}
        age="11 tháng 30 ngày"
        tiles={TILES}
        vitaminD="08:10"
      />
      <MainActions
        state={state}
        busy={false}
        onTimer={() => {}}
        onStop={() => {}}
        onForgot={() => {}}
        onLate={() => {}}
      />
      <TimerButtons
        running={asleep ? [{ id: "l1", type: "sleep", details: {} }] : []}
        busy={false}
        onTimer={() => {}}
        onLate={() => {}}
      />
      <QuickLogGrid onInstant={() => {}} onMore={() => {}} />
      <div className="flex flex-wrap gap-2 pb-[100vh]">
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
        {DAY_PERIODS.map((key) => (
          <button
            key={key}
            type="button"
            data-period={key}
            onClick={() => setPeriod(key)}
            className="glass min-h-11 rounded-full px-3 text-ink"
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          data-show
          onClick={() => setShow((on) => !on)}
          className="glass min-h-11 rounded-full px-3 text-ink"
        >
          {show ? "Ẩn tranh" : "Hiện tranh"}
        </button>
      </div>
    </HomeFrame>
  );
}
```

Bật máy chủ dev với khóa Supabase giả:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3917 > /tmp/kb-art-dev.log 2>&1 &
```

Mở `http://localhost:3917/fixture-home` trong một tab nền của Chrome (Claude in Chrome). Trước khi nhìn, gỡ service worker và cache cũ của cổng này (lần chạy trước có thể để lại bản CSS cũ), rồi tải lại trang:

```js
for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
for (const k of await caches.keys()) await caches.delete(k);
```

Đặt theme sáng và đo hình học:

```js
document.documentElement.dataset.theme = "lavender";
const s = document.querySelector("[data-scene]").getBoundingClientRect();
const c = document.querySelector("section.glass-strong").getBoundingClientRect();
const h = document.querySelector("header").getBoundingClientRect();
({
  sceneTop: Math.round(s.top),
  sceneRatio: +(s.width / s.height).toFixed(3),
  cardTop: +((c.top - s.top) / s.height).toFixed(3),
  headerTop: Math.round(h.top - s.top),
  overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
});
```

Expected (đo trên Chrome): `sceneTop` là `0`, `sceneRatio` là `1.147` (cột rộng 448 px: tranh 448 × 390,56; bề rộng khác có thể làm tròn thành `1.146`), `cardTop` là `0.82`, `headerTop` là `16`, `overflowX` là `0`.

Bấm các nút ở cuối trang để đổi trạng thái và buổi. Sau mỗi bước, đọc tệp cảnh và màu thanh trạng thái bằng `look`. App ghi lại theme theo cài đặt mỗi 60 giây, nên `look` đặt lại theme ngay trước khi đọc:

```js
const look = async (theme) => {
  document.documentElement.dataset.theme = theme;
  await new Promise((r) => setTimeout(r, 500));
  return [
    document.querySelector("[data-scene] img")?.getAttribute("src") ?? null,
    ...[...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content),
  ];
};
```

| Làm, rồi gọi | Expected (đo trên Chrome): tệp cảnh; màu của cả hai thẻ `theme-color`; trên trang |
| --- | --- |
| "Ngủ", "toi"; `look("lavender")` | `/art/scenes/sleep-toi-light.svg`; `#BFB2EE`; "Chào buổi tối" trên "Bun"; thẻ "ĐANG NGỦ", "42:00", nhãn tuổi "11 tháng 30 ngày" ở cuối dòng nhãn, ba cột, dòng Vitamin D; dưới thẻ: nút to "Bé dậy" rồi "Quên dừng? Chọn số phút" |
| "Thức", "sang"; `look("lavender")` | `/art/scenes/awake-sang-light.svg`; `#BFE0F7`; "Chào buổi sáng"; thẻ "ĐANG THỨC", "1 giờ 59 phút"; một nút to "Bé ngủ" |
| "trua"; `look("lavender")` | `/art/scenes/awake-trua-light.svg`; `#A9D6F8` |
| `window.scrollTo(0, 100)`; `look("lavender")` | cùng tệp; `#A9D6F8` (còn hơn nửa tranh trên màn hình) |
| `window.scrollTo(0, 300)`; `look("lavender")` | cùng tệp; `#E3DDE9`, màu nền của theme `lavender` (tranh cao 391 px, còn chưa tới nửa) |
| `window.scrollTo(0, 0)`; `look("lavender")` | cùng tệp; `#A9D6F8` |
| "chieu"; `look("lavender")` | `/art/scenes/awake-chieu-light.svg`; `#FFD3A6` |
| "Ẩn tranh"; `look("lavender")` | không có ảnh (`null`); `#E3DDE9`; nút đổi thành "Hiện tranh" |
| "Hiện tranh"; `look("lavender")` | `/art/scenes/awake-chieu-light.svg`; `#FFD3A6` |
| `look("dark")` | `/art/scenes/awake-chieu-dark.svg`; `#4A3350`; không tải lại trang |
| "Trễ cữ"; `look("night")` | `/art/scenes/awake-chieu-night.svg`; `#0A0705`; viền thẻ có màu cảnh báo (`getComputedStyle(document.querySelector("section.glass-strong")).borderColor` là `rgb(217, 137, 92)`); dưới thẻ: "Bú trái", "Bú phải", "Bé bú xong rồi, ghi sau" |
| "Bú" | dưới thẻ: hai nút nửa hàng "Đổi bên" và "Dừng", rồi "Quên dừng? Chọn số phút" |
| "Chưa có gì" | thẻ chỉ có nhãn tuổi ở góc phải, ba cột và dòng Vitamin D; một nút "Bé ngủ" |

Nhìn bằng mắt (trên Chrome) ở theme `lavender` ("Ngủ" với "toi", "Thức" với "trua"), `dark` ("Thức" với "trua" và với "toi") và `night` ("Thức" với "sang"): tranh chạm mép trên của trang; mây, trăng và sao nằm dưới dải đầu trang, lời chào và tên bé đọc rõ; ba nút tròn ở bên phải; thẻ che phần đáy tranh, em bé không bị che.

Chưa đo ở đây: việc rời trang Hôm nay sang trang khác (cùng đường trả màu với "Ẩn tranh"), bề rộng 375 px và 390 px, Safari và iOS 16.3 (mask ở đáy tranh, lề trên âm theo vùng tai thỏ), chế độ cài ra màn hình chính (kể cả màu thanh trạng thái thật trên iPhone), in. Chúng là các bước thủ công M2–M6, M10, M11 của spec và bước mới về thanh trạng thái, dời sang plan F.

- [x] **Step 3: Dọn trang fixture và kiểm kiểu lần cuối**

```bash
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
rm -rf app/fixture-home
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
```

Đóng tab.

Run: `bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status` chỉ còn các dòng `??` của `docs/blueprint/`, không có `app/fixture-home`.
