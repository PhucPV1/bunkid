# Kim Bun — Giao diện có tranh, plan C1: các khối mới của trang Hôm nay Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Tranh cảnh được vẽ lại để mây và sao không nằm sau lời chào và tên bé, và có sẵn ba khối mà trang Hôm nay mới cần, đều có test: khối tranh đầu trang, thẻ trạng thái (gộp ba ô trạng thái và nhãn tuổi), và khối nút chính ("Bé dậy", "Bé ngủ", "Đổi bên", "Dừng"…). Trang Hôm nay chưa đổi; plan C2 ráp chúng vào.

**Architecture:** Ba component mới trong `components/home/`, mỗi cái một việc: `HomeScene` chọn và vẽ tệp cảnh, `StatusCardView` chỉ hiển thị, `MainActions` chỉ chứa nút. Chúng chưa được nơi nào dùng, nên app chạy y như cuối plan B. `Button` thêm cỡ `xl`. Test tương phản thêm hai trường hợp của trang Hôm nay. `lib/rules/art.ts` thêm bảng `SKY_TOP` (màu trên cùng của nền trời mỗi cảnh), dùng cho test tương phản ở đây và cho thanh trạng thái ở plan C2.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh` @ `e592109` (đầu nhánh sau plan B). Baseline: `Test Files  238 passed (238)`, `Tests  2372 passed (2372)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; mốc C dài nên cắt làm hai ở chỗ app vẫn chạy được như cũ; chạy lần lượt trên cùng nhánh):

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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (10 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-c1.md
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
| Task 1 | Tranh cảnh vẽ lại để chữ của R20 đọc được trên tranh (theo Spec Deviations); bảng `SKY_TOP` |
| Task 2 | test T27 (theo Spec Deviations); cỡ nút `xl` của R24 |
| Task 3 | Khối tranh của R17, R18, R100, R107, R108 (chưa nằm trên trang) |
| Task 4 | Thẻ trạng thái của R21, R22, R23, phần thẻ của R104 và R106; test T10 |
| Task 5 | Khối nút của R24; test T11; lượt chạy của T26 cho plan này |
| Đã xong ở plan A, B | R1–R16 (trừ câu dọn bảng màu của R16), phần còn lại của R104; T1–T8 |
| Not in this plan | R17–R26, R100–R108 được tính trọn khi các khối lên trang, cùng câu dọn bảng màu của R16; T9, T12 — plan C2 |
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

Hàng 5, 6 và 7 thuộc về plan C2; chúng được ghi ở cả hai plan để người duyệt thấy trọn mốc C một lần.

## Contracts with Other Plans

**Consumes** (đã có trên nhánh): `sceneSrc`, `sceneVisible`, `artFamily`, kiểu `ScenePose`, `DayPeriod` (`lib/rules/art.ts`); `useArtFamily`; `ArtIcon`; trường `art` của `categoryOf`; `CATEGORY_RING`; `artMark` (`components/ui/testTree.ts`).

**Produces** (cho plan C2):

- `lib/rules/art.ts`: `SKY_TOP: Record<ArtFamily, Record<DayPeriod, string>>`, màu trên cùng của nền trời mỗi cảnh. 24 tệp `public/art/scenes/*.svg` không có mây hay sao sau đầu trang.
- `components/ui/Button.tsx`: cỡ `"xl"` (`min-h-14 px-5 text-[17px]`).
- `components/home/HomeScene.tsx`: `HomeScene({ pose: ScenePose, period: DayPeriod, show: boolean })`, `HomeSceneView({ src: string | null, onError: (src: string) => void })`. Khối ngoài cùng có `data-scene`, luôn giữ tỉ lệ 390:340.
- `components/home/StatusCard.tsx`: `StatusCardView({ state: HeroState<LogRow>, now: Date, who: string, pending: boolean, age: string, tiles: StatusTile[] | null, vitaminD: string | null })`.
- `components/home/MainActions.tsx`: `MainActions({ state: HeroState<LogRow>, busy: boolean, onTimer: (button: TimerButton) => void, onStop: (log: LogRow) => void, onForgot: (log: LogRow) => void, nextSide?: NextSide | null, onLate?: () => void })`.

---

### Task 1: Vẽ lại tranh cảnh, mây và sao rời khỏi vùng đầu trang (spec R19, R20)

**Files:**

- Modify: 24 tệp `public/art/scenes/*.svg` (chép lại từ `docs/blueprint/art-src/app/scenes/`), `lib/rules/art.ts`
- Test: `scripts/art-scenes.test.ts`

**Interfaces:**

- Consumes: `SCENE_PATHS`, `SCENE_POSES`, `DAY_PERIODS`, `ART_FAMILIES` (plan A).
- Produces: `SKY_TOP: Record<ArtFamily, Record<DayPeriod, string>>`; 24 tệp cảnh mới.

Lời chào và tên bé nằm đè lên phần trên của tranh. Ở bản vẽ của plan A, một đám mây nằm ngay sau tên bé và chữ không đủ rõ ở theme Tối và Ban đêm (số đo ở Spec Deviations). `docs/blueprint/art-src/` đã chứa bản vẽ mới (`build2.py` và 24 tệp `app/scenes/`); task này chỉ chép lại, không chạy bộ vẽ. Vùng phải trống là 66 đơn vị trên cùng của khung 390 × 340, ở bên trái x = 240 (bên phải là ba nút tròn, không có chữ).

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `e592109`, `tsc --noEmit` không in lỗi, `Test Files  238 passed (238)`, `Tests  2372 passed (2372)`. Nếu nhánh đã đi quá `e592109`: ghi lại số baseline thật và cộng phần chênh vào con số toàn bộ ở Task 5 Step 5 (plan này thêm 3 file test và 45 test).

- [x] **Step 1: Sửa test (patch 1)**

Hai test mới: không đám mây hay ngôi sao nào nằm trong vùng sau đầu trang, và `SKY_TOP` đúng là màu đầu tiên của nền trời trong từng tệp.

```diff
diff --git a/scripts/art-scenes.test.ts b/scripts/art-scenes.test.ts
index fdf33ac..f5d0ac0 100644
--- a/scripts/art-scenes.test.ts
+++ b/scripts/art-scenes.test.ts
@@ -2,3 +2,9 @@ import { readdirSync, readFileSync } from "node:fs";
 import { describe, expect, it } from "vitest";
-import { SCENE_PATHS } from "@/lib/rules/art";
+import {
+  ART_FAMILIES,
+  DAY_PERIODS,
+  SCENE_PATHS,
+  SCENE_POSES,
+  SKY_TOP,
+} from "@/lib/rules/art";
 
@@ -25,2 +31,46 @@ describe("scene files", () => {
 
+  // The greeting and the baby's name lie over the top of the scene (spec
+  // 2026-12-24 R20), so no cloud and no star may sit there: the top 66 of the
+  // 340, left of the three round buttons (x < 240).
+  it("keeps clouds and stars out of the band behind the header", () => {
+    for (const name of readdirSync(DIR)) {
+      const svg = readFileSync(`${DIR}/${name}`, "utf8");
+      // A cloud: a group at (x, y) scaled by s, 42·s tall above its centre.
+      const clouds = [
+        ...svg.matchAll(
+          /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"[^>]*><ellipse cx="0" cy="0" rx="46" ry="20"\/>/g,
+        ),
+      ].map((m) => ({ x: +m[1], top: +m[2] - 42 * +m[3], half: 46 * +m[3] }));
+      expect(clouds.length, name).toBeGreaterThanOrEqual(2);
+      for (const cloud of clouds)
+        expect(
+          cloud.top >= 66 || cloud.x - cloud.half >= 240,
+          `${name}: cloud at x ${cloud.x}, top ${cloud.top}`,
+        ).toBe(true);
+      // A four-point star: its path starts at its top point.
+      const stars = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)Q/g)].map(
+        (m) => ({ x: +m[1], top: +m[2] }),
+      );
+      for (const star of stars)
+        expect(
+          star.top >= 66 || star.x >= 240,
+          `${name}: star at x ${star.x}, top ${star.top}`,
+        ).toBe(true);
+    }
+  });
+
+  it("SKY_TOP is the first colour of each scene's sky", () => {
+    for (const pose of SCENE_POSES)
+      for (const period of DAY_PERIODS)
+        for (const family of ART_FAMILIES) {
+          const name = `${pose}-${period}-${family}.svg`;
+          const svg = readFileSync(`${DIR}/${name}`, "utf8");
+          const top =
+            /id="sky"[^>]*><stop offset="0" stop-color="(#[0-9A-F]{6})"/.exec(
+              svg,
+            )?.[1];
+          expect(top, name).toBe(SKY_TOP[family][period]);
+        }
+  });
+
   it("the service worker lists the same 24 paths", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run scripts/art-scenes.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: hai dòng `×` ("keeps clouds and stars out of the band behind the header", "SKY_TOP is the first colour of each scene's sky"), `Test Files  1 failed (1)`, `Tests  2 failed | 3 passed (5)`.

```bash
git add scripts/art-scenes.test.ts
git commit -m "test(art): a clear sky behind the header, and the sky top of each scene" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Chép 24 tệp cảnh mới, và thêm `SKY_TOP` (patch 2)**

```bash
cp docs/blueprint/art-src/app/scenes/*.svg public/art/scenes/
git status --short public/art/scenes | wc -l
```

Expected: `24` (cả 24 tệp đều đổi).

```diff
diff --git a/lib/rules/art.ts b/lib/rules/art.ts
index eb0226d..07ac5bd 100644
--- a/lib/rules/art.ts
+++ b/lib/rules/art.ts
@@ -59,2 +59,11 @@ export const SCENE_PATHS: string[] = SCENE_POSES.flatMap((pose) =>
 
+// The colour at the top of each scene's sky (the first stop of its "sky"
+// gradient in public/art/scenes/). The status bar takes it on the home page,
+// and the greeting is read on it.
+export const SKY_TOP: Record<ArtFamily, Record<DayPeriod, string>> = {
+  light: { sang: "#BFE0F7", trua: "#A9D6F8", chieu: "#FFD3A6", toi: "#BFB2EE" },
+  dark: { sang: "#2A3552", trua: "#243A5C", chieu: "#4A3350", toi: "#1B1638" },
+  night: { sang: "#0A0705", trua: "#0A0705", chieu: "#0A0705", toi: "#0A0705" },
+};
+
 const GREETING: Record<DayPeriod, string> = {
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run scripts/art-scenes.test.ts lib/rules/art.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  20 passed (20)`.

```bash
git add public/art/scenes lib/rules/art.ts
git commit -m "feat(art): scenes redrawn with a clear sky behind the header" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Cỡ nút `xl` và hai phép đo tương phản của trang Hôm nay (spec T27, R24)

**Files:**

- Modify: `components/ui/Button.tsx`
- Test: `components/ui/basics.test.tsx`, `lib/ui/contrast.test.ts`

**Interfaces:**

- Consumes: `artFamily` (plan A); `SKY_TOP` (Task 1); `contrastRatio`, `mixOver`, `parseColor` (`lib/rules/contrast.ts`).
- Produces: `ButtonSize` có thêm `"xl"`.

- [x] **Step 1: Sửa test (patch 3)**

Hai phép đo tương phản là test canh giữ: chúng xanh ngay vì chỉ tính trên token màu sẵn có. Nhãn tuổi được đo trên nền nhạt 12% phủ lên `glass-strong` rồi lên `bg`, theo quyết định ghi ở Spec Deviations (phần đáy tranh mờ dưới lớp kính không nằm trong phép đo). Lời chào được đo trên `SKY_TOP` của Task 1.

```diff
diff --git a/components/ui/basics.test.tsx b/components/ui/basics.test.tsx
index ef7198c..d74d7e2 100644
--- a/components/ui/basics.test.tsx
+++ b/components/ui/basics.test.tsx
@@ -49,2 +49,5 @@ describe("Button", () => {
     expect(buttonClass({ size: "md" })).toContain("min-h-11");
+    // Spec 2026-12-24 R24: the main buttons of the home page.
+    expect(buttonClass({ size: "xl" })).toContain("min-h-14 px-5 text-[17px]");
+    expect(buttonClass({ size: "xl" })).not.toContain("min-h-[50px]");
     expect(buttonClass({ block: true })).toContain("w-full");
diff --git a/lib/ui/contrast.test.ts b/lib/ui/contrast.test.ts
index 1c5f3cb..9bfa2d6 100644
--- a/lib/ui/contrast.test.ts
+++ b/lib/ui/contrast.test.ts
@@ -1,3 +1,4 @@
 import { describe, expect, it } from "vitest";
-import { contrastRatio, hue, mixOver } from "@/lib/rules/contrast";
+import { artFamily, SKY_TOP } from "@/lib/rules/art";
+import { contrastRatio, hue, mixOver, parseColor } from "@/lib/rules/contrast";
 import { THEME_NAMES, THEMES, TOKEN_NAMES, type TokenName } from "./tokens";
@@ -29,2 +30,8 @@ const PAIRS: [TokenName, TokenName][] = [
 
+// Spec 2026-12-24 T27, for what the home page draws.
+const withAlpha = (color: string, alpha: number) => {
+  const { r, g, b } = parseColor(color);
+  return `rgb(${r} ${g} ${b} / ${alpha})`;
+};
+
 describe.each(THEME_NAMES)("theme %s", (name) => {
@@ -42,2 +49,19 @@ describe.each(THEME_NAMES)("theme %s", (name) => {
 
+  // The chip sits in the status card, so its tint is measured over the strong
+  // glass on the page colour. The faded foot of the scene behind the glass is
+  // not part of this figure.
+  it("the age chip (cat-sleep on its own 12% tint, in the strong glass card) reads at ≥ 4.5:1", () => {
+    const card = mixOver(t["glass-strong"], t.bg);
+    const chip = mixOver(withAlpha(t["cat-sleep"], 0.12), card);
+    expect(contrastRatio(t["cat-sleep"], chip)).toBeGreaterThanOrEqual(4.5);
+  });
+
+  it("the greeting (ink at 80%) reads at ≥ 4.5:1 on the top of every sky of its art family", () => {
+    for (const sky of Object.values(SKY_TOP[artFamily(name)]))
+      expect(
+        contrastRatio(withAlpha(t.ink, 0.8), sky),
+        sky,
+      ).toBeGreaterThanOrEqual(4.5);
+  });
+
   it("the switch's on colour stands out from the page at ≥ 3:1", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/ui/basics.test.tsx lib/ui/contrast.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: một dòng `×` ("supports every variant and the medium size"), `Test Files  1 failed | 1 passed (2)`, `Tests  1 failed | 173 passed (174)`.

```bash
git add components/ui/basics.test.tsx lib/ui/contrast.test.ts
git commit -m "test(home): the xl button, and contrast of the age chip and the greeting" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Thêm cỡ `xl` (patch 4)**

```diff
diff --git a/components/ui/Button.tsx b/components/ui/Button.tsx
index 0545c48..b455ea5 100644
--- a/components/ui/Button.tsx
+++ b/components/ui/Button.tsx
@@ -4,3 +4,3 @@ import { cx } from "@/lib/ui/cx";
 export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
-export type ButtonSize = "md" | "lg";
+export type ButtonSize = "md" | "lg" | "xl";
 
@@ -16,2 +16,4 @@ const SIZE: Record<ButtonSize, string> = {
   lg: "min-h-[50px] px-5 text-base",
+  // Spec 2026-12-24 R24: the main buttons of the home page.
+  xl: "min-h-14 px-5 text-[17px]",
 };
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/ui/basics.test.tsx lib/ui/contrast.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  174 passed (174)`.

```bash
git add components/ui/Button.tsx
git commit -m "feat(ui): the xl button size" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Khối tranh đầu trang (spec R17, R18, R100, R107, R108)

**Files:**

- Create: `components/home/HomeScene.tsx`
- Test: `components/home/homescene.test.tsx`

**Interfaces:**

- Consumes: `sceneSrc`, `sceneVisible`, `ScenePose`, `DayPeriod` (plan A); `useArtFamily` (plan A).
- Produces: `HomeScene({ pose, period, show })`; `HomeSceneView({ src, onError })`.

- [x] **Step 1: Viết test (patch 5)**

```diff
diff --git a/components/home/homescene.test.tsx b/components/home/homescene.test.tsx
new file mode 100644
index 0000000..ebd39bf
--- /dev/null
+++ b/components/home/homescene.test.tsx
@@ -0,0 +1,79 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { findElements } from "@/components/ui/testTree";
+import { HomeScene, HomeSceneView } from "./HomeScene";
+
+const SRC = "/art/scenes/sleep-toi-light.svg";
+const FADE = "linear-gradient(to bottom, black 82%, transparent 100%)";
+
+// Spec 2026-12-24 R17, R18, R100, R107, R108.
+describe("HomeSceneView", () => {
+  it("is a decorative block of the scene's shape that reaches the top of the screen and is not printed", () => {
+    const html = renderToStaticMarkup(
+      <HomeSceneView src={SRC} onError={() => {}} />,
+    );
+    // React hoists a preload <link> for the picture ahead of the block.
+    expect(html).toContain('<div data-scene="true" aria-hidden="true" class="');
+    const block =
+      /<div data-scene="true"[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";
+    expect(block).toContain("aspect-[390/340]");
+    expect(block).toContain("-mx-4");
+    expect(block).toContain("-mt-[calc(env(safe-area-inset-top)+16px)]");
+    expect(block).toContain("print:hidden");
+    expect(block).toContain("pointer-events-none");
+    // Reduced transparency hides [data-backdrop] only; the scene stays.
+    expect(html).not.toContain("data-backdrop");
+  });
+
+  it("draws the picture with an empty alt, its size, and a bottom that fades out", () => {
+    const html = renderToStaticMarkup(
+      <HomeSceneView src={SRC} onError={() => {}} />,
+    );
+    expect(html.match(/<img /g)).toHaveLength(1);
+    expect(html).toContain(`src="${SRC}"`);
+    expect(html).toContain('alt=""');
+    expect(html).toContain('width="390"');
+    expect(html).toContain('height="340"');
+    expect(html).toContain(`-webkit-mask-image:${FADE}`);
+    expect(html).toContain(`mask-image:${FADE}`);
+    expect(html).toContain("animate-[kb-fade-in_200ms_ease-out]");
+  });
+
+  it("keeps the block, without a picture, when there is no source", () => {
+    const html = renderToStaticMarkup(
+      <HomeSceneView src={null} onError={() => {}} />,
+    );
+    expect(html).toContain("aspect-[390/340]");
+    expect(html).not.toContain("<img");
+  });
+
+  it("reports the source that failed to load", () => {
+    const onError = vi.fn();
+    const [img] = findElements(
+      HomeSceneView({ src: SRC, onError }),
+      (el) => el.type === "img",
+    );
+    (img.props.onError as () => void)();
+    expect(onError).toHaveBeenCalledWith(SRC);
+  });
+});
+
+describe("HomeScene", () => {
+  it("draws the scene of the pose and the period, in the light family on the server", () => {
+    const html = renderToStaticMarkup(
+      <HomeScene pose="sleep" period="toi" show />,
+    );
+    expect(html).toContain(`src="${SRC}"`);
+    expect(
+      renderToStaticMarkup(<HomeScene pose="awake" period="trua" show />),
+    ).toContain('src="/art/scenes/awake-trua-light.svg"');
+  });
+
+  it("draws no picture while the logs load", () => {
+    const html = renderToStaticMarkup(
+      <HomeScene pose="awake" period="trua" show={false} />,
+    );
+    expect(html).toContain("aspect-[390/340]");
+    expect(html).not.toContain("<img");
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/home/homescene.test.tsx 2>&1 | grep -E "Error: Cannot|Test Files|^ +Tests "`
Expected: `Error: Cannot find module './HomeScene' imported from …/components/home/homescene.test.tsx`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/home/homescene.test.tsx
git commit -m "test(home): the scene at the top of the home page" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `HomeScene.tsx` (patch 6)**

Khối ngoài luôn giữ tỉ lệ 390:340 dù có ảnh hay không, nên phần bên dưới không xê dịch khi ảnh tới, lỗi hay đổi. Lề trên âm bằng đệm 16 px của `<main>` cộng vùng tai thỏ, để tranh chạm mép trên màn hình. Thẻ `<img>` không có `key`: khi `src` đổi nó được dùng lại, nên chỉ lần xuất hiện đầu có hiện dần. Màu trong mask viết `black`, không viết mã hex.

```diff
diff --git a/components/home/HomeScene.tsx b/components/home/HomeScene.tsx
new file mode 100644
index 0000000..d656031
--- /dev/null
+++ b/components/home/HomeScene.tsx
@@ -0,0 +1,64 @@
+"use client";
+
+import { useState } from "react";
+import { useArtFamily } from "@/lib/hooks/useArtFamily";
+import {
+  type DayPeriod,
+  type ScenePose,
+  sceneSrc,
+  sceneVisible,
+} from "@/lib/rules/art";
+
+// Spec 2026-12-24 R17: the bottom of the scene melts into the page, whatever
+// the theme's page colour.
+const FADE = "linear-gradient(to bottom, black 82%, transparent 100%)";
+
+// The block always keeps the scene's 390:340 shape, so nothing under it moves
+// when the picture arrives, fails or changes. `src` null draws no picture.
+export function HomeSceneView({
+  src,
+  onError,
+}: {
+  src: string | null;
+  onError: (src: string) => void;
+}) {
+  return (
+    <div
+      data-scene
+      aria-hidden="true"
+      className="pointer-events-none -mx-4 -mt-[calc(env(safe-area-inset-top)+16px)] aspect-[390/340] print:hidden"
+    >
+      {src && (
+        <img
+          src={src}
+          alt=""
+          width={390}
+          height={340}
+          decoding="async"
+          onError={() => onError(src)}
+          className="block size-full animate-[kb-fade-in_200ms_ease-out]"
+          style={{ WebkitMaskImage: FADE, maskImage: FADE }}
+        />
+      )}
+    </div>
+  );
+}
+
+// Spec R17, R18 and R100. `show` is false while the logs load: the pose is
+// not known yet, and a picture that flips from awake to asleep is worse than
+// a short wait.
+export function HomeScene({
+  pose,
+  period,
+  show,
+}: {
+  pose: ScenePose;
+  period: DayPeriod;
+  show: boolean;
+}) {
+  const family = useArtFamily();
+  const [failedSrc, setFailedSrc] = useState<string | null>(null);
+  const src = sceneSrc(pose, period, family);
+  const shown = show && sceneVisible(src, failedSrc);
+  return <HomeSceneView src={shown ? src : null} onError={setFailedSrc} />;
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/home/homescene.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  6 passed (6)`.

```bash
git add components/home/HomeScene.tsx
git commit -m "feat(home): the scene at the top of the home page" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 4: Thẻ trạng thái (spec R21, R22, R23)

**Files:**

- Create: `components/home/StatusCard.tsx`
- Test: `components/home/statuscard.test.tsx`

**Interfaces:**

- Consumes: `HeroState`, `formatClock`, `formatMinutes`, `runningLabel` (`lib/rules/hero.ts`); `StatusTile` (`lib/rules/status.ts`); `ArtIcon`, `categoryOf`, `CATEGORY_CHIP`, `CATEGORY_RING`; `artMark` trong test.
- Produces: `StatusCardView({ state, now, who, pending, age, tiles, vitaminD })`.

- [x] **Step 1: Viết test (patch 7)**

Test của `PendingMark` được chép sang đây vì plan C2 xóa `herocard.test.tsx`, nơi nó đang nằm.

```diff
diff --git a/components/home/statuscard.test.tsx b/components/home/statuscard.test.tsx
new file mode 100644
index 0000000..2c90a6f
--- /dev/null
+++ b/components/home/statuscard.test.tsx
@@ -0,0 +1,228 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import { PendingMark } from "@/components/sync/PendingMark";
+import { artMark } from "@/components/ui/testTree";
+import type { HeroState } from "@/lib/rules/hero";
+import type { StatusTile } from "@/lib/rules/status";
+import type { LogRow } from "@/lib/supabase/rows";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { StatusCardView } from "./StatusCard";
+
+const NOW = new Date("2026-11-14T05:00:00Z"); // 12:00 giờ VN
+const row = (over: Partial<LogRow>): LogRow =>
+  ({
+    id: "l1",
+    baby_id: "b1",
+    type: "breast",
+    started_at: "2026-11-14T04:30:00.000Z",
+    ended_at: null,
+    details: { side: "left" },
+    note: null,
+    created_by: "u1",
+    created_at: "2026-11-14T04:30:00.000Z",
+    updated_at: "2026-11-14T04:30:00.000Z",
+    ...over,
+  }) as LogRow;
+const TILES: StatusTile[] = [
+  { label: "Cữ bú tiếp", value: "14:00", note: "còn 2g", tone: "good" },
+  { label: "Bú gần nhất", value: "11:00", note: "trái · 15p", tone: "muted" },
+  { label: "Tã gần nhất", value: "—", note: "chưa ghi", tone: "muted" },
+];
+const AGE = "2 tháng 4 ngày";
+const AGE_CHIP =
+  '<span class="shrink-0 rounded-full bg-cat-sleep/12 px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-cat-sleep">2 tháng 4 ngày</span>';
+
+type Props = Parameters<typeof StatusCardView>[0];
+const props = (state: HeroState<LogRow>, over: Partial<Props> = {}): Props => ({
+  state,
+  now: NOW,
+  who: "Mẹ",
+  pending: false,
+  age: AGE,
+  tiles: TILES,
+  vitaminD: null,
+  ...over,
+});
+const html = (p: Props) => renderToStaticMarkup(<StatusCardView {...p} />);
+const running = (over: Partial<LogRow>): HeroState<LogRow> => ({
+  kind: "running",
+  log: row(over),
+});
+const OVERDUE: HeroState<LogRow> = {
+  kind: "overdue",
+  due: new Date("2026-11-14T04:30:00Z"),
+  lateMinutes: 30,
+};
+const AWAKE: HeroState<LogRow> = {
+  kind: "awake",
+  since: new Date("2026-11-14T03:01:00Z"),
+};
+// The class of the element whose whole content is `text`.
+const classOf = (out: string, text: string) =>
+  out.match(new RegExp(`class="([^"]*)">${text}</`))?.[1] ?? "";
+
+// Spec 2026-12-24 R21–R23.
+describe("StatusCardView", () => {
+  it("is a strong glass card with 32 px corners, 16 px padding and parts 12 px apart; no button in it", () => {
+    const out = html(props(running({})));
+    expect(out).toMatch(
+      /^<section class="glass-strong rounded-\[32px\] flex flex-col gap-3 p-4 /,
+    );
+    expect(out).not.toContain("border-warn!");
+    for (const state of [
+      running({}),
+      OVERDUE,
+      AWAKE,
+      { kind: "empty" },
+      { kind: "none" },
+    ] as HeroState<LogRow>[])
+      expect(html(props(state))).not.toContain("<button");
+  });
+
+  it("running: the art icon on its tint with a ring, the label, the clock and who started it", () => {
+    const out = html(props(running({ type: "sleep", details: {} })));
+    expect(out).toContain(
+      "size-14 shrink-0 items-center justify-center rounded-full bg-cat-sleep/15 text-cat-sleep ring-[3px] ring-cat-sleep/45",
+    );
+    expect(out).toContain(artMark("sleep"));
+    expect(out).toContain('width="36" height="36"');
+    expect(out).not.toContain(`d="${ICON_PATHS.moon}"`);
+    expect(out).toContain(">Đang ngủ</span>");
+    expect(out).toContain(">30:00</span>");
+    expect(classOf(out, "30:00")).toContain("text-[40px] leading-[44px]");
+    expect(out).toContain(">Mẹ</span>");
+    expect(out).toContain("· từ 11:30");
+  });
+
+  it("the clock is 40/44 up to five characters, 32/38 beyond", () => {
+    const long = html(
+      props(running({ started_at: "2026-11-14T03:57:55.000Z" })),
+    );
+    expect(classOf(long, "1:02:05")).toContain("text-[32px] leading-[38px]");
+  });
+
+  it("names every timer, and marks one that still waits to sync", () => {
+    expect(html(props(running({})))).toContain(">Đang bú trái</span>");
+    expect(html(props(running({ type: "pump", details: {} })))).toContain(
+      artMark("pump"),
+    );
+    expect(html(props(running({})))).not.toContain("Chờ đồng bộ");
+    expect(html(props(running({}), { pending: true }))).toContain(
+      'aria-label="Chờ đồng bộ"',
+    );
+  });
+
+  // Spec R104: a type from a newer release of the app.
+  it("running a type it does not know: the note icon on the neutral colour", () => {
+    const out = html(props(running({ type: "teeth", details: {} })));
+    expect(out).toContain(
+      "bg-cat-med/15 text-cat-med ring-[3px] ring-cat-med/45",
+    );
+    expect(out).toContain(artMark("note"));
+  });
+
+  it("overdue: warn border, a clock on the warn tint, minutes late and the expected time", () => {
+    const out = html(props(OVERDUE));
+    expect(out).toContain("border-warn!");
+    expect(out).toContain("rounded-full bg-warn-soft text-warn-ink");
+    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
+    expect(classOf(out, "Trễ cữ bú")).toContain("text-warn");
+    expect(out).toContain(">30 phút</span>");
+    expect(out).toContain(">Dự kiến lúc 11:30</span>");
+    expect(out).not.toContain('viewBox="0 0 64 64"');
+  });
+
+  it("awake: a line sun on the sleep tint, whole minutes awake and since when", () => {
+    const out = html(props(AWAKE));
+    expect(out).toContain("rounded-full bg-cat-sleep/15 text-cat-sleep");
+    expect(out).not.toContain("ring-");
+    expect(out).toContain(`d="${ICON_PATHS.sun}"`);
+    expect(out).toContain(">Đang thức</span>");
+    expect(out).toContain(">1 giờ 59 phút</span>");
+    expect(out).toContain(">từ 10:01</span>");
+  });
+
+  // Spec R22.
+  it("the age chip ends the label line, and the label is cut before the chip is", () => {
+    for (const [state, label] of [
+      [running({}), "Đang bú trái"],
+      [OVERDUE, "Trễ cữ bú"],
+      [AWAKE, "Đang thức"],
+    ] as [HeroState<LogRow>, string][]) {
+      const out = html(props(state));
+      expect(out.split(AGE_CHIP)).toHaveLength(2);
+      expect(out).toContain(`${label}</span>${AGE_CHIP}</span>`);
+      expect(classOf(out, label)).toContain("min-w-0 flex-1 truncate");
+      expect(out).not.toContain("justify-end");
+    }
+  });
+
+  it("empty and none: the age chip on a line of its own, at the right", () => {
+    const empty = html(props({ kind: "empty" }));
+    expect(empty).toContain(`<div class="flex justify-end">${AGE_CHIP}</div>`);
+    expect(empty).toContain(">Chưa có cữ bú nào gần đây</span>");
+    const none = html(props({ kind: "none" }));
+    expect(none).toContain(`<div class="flex justify-end">${AGE_CHIP}</div>`);
+    expect(none).not.toContain("size-14");
+    expect(none).not.toContain("Chưa có cữ bú");
+  });
+
+  // Spec R21, part 2 and 3.
+  it("draws the three columns under a hairline: label 12/16, value 20/26 bold, note by tone", () => {
+    const out = html(props(AWAKE));
+    expect(out.match(/<div class="h-px bg-line"><\/div>/g)).toHaveLength(1);
+    expect(out).toContain('<div class="grid grid-cols-3 gap-2">');
+    expect(classOf(out, "Cữ bú tiếp")).toBe(
+      "text-xs leading-4 whitespace-nowrap text-muted",
+    );
+    expect(classOf(out, "14:00")).toBe(
+      "text-xl leading-[26px] font-bold whitespace-nowrap text-ink tabular-nums",
+    );
+    expect(classOf(out, "còn 2g")).toBe(
+      "text-xs leading-4 font-semibold whitespace-nowrap text-good",
+    );
+    expect(classOf(out, "trái · 15p")).toContain("text-muted");
+    expect(out.indexOf("h-px bg-line")).toBeLessThan(out.indexOf("Cữ bú tiếp"));
+    expect(out.indexOf("Cữ bú tiếp")).toBeLessThan(out.indexOf("Bú gần nhất"));
+    expect(out.indexOf("Bú gần nhất")).toBeLessThan(out.indexOf("Tã gần nhất"));
+  });
+
+  it("a late feed gets a warn note and no border of its own", () => {
+    const late: StatusTile[] = [
+      { label: "Cữ bú tiếp", value: "11:30", note: "trễ 30p", tone: "warn" },
+      TILES[1],
+      TILES[2],
+    ];
+    const out = html(props(AWAKE, { tiles: late }));
+    expect(classOf(out, "trễ 30p")).toContain("text-warn");
+    expect(out).not.toContain("border-warn!");
+  });
+
+  it("none: the columns without a hairline; no columns at all until the logs are known", () => {
+    const none = html(props({ kind: "none" }));
+    expect(none).toContain(">Cữ bú tiếp</span>");
+    expect(none).not.toContain("h-px bg-line");
+    const unknown = html(props(AWAKE, { tiles: null, vitaminD: "08:10" }));
+    expect(unknown).toContain(">Đang thức</span>");
+    expect(unknown).not.toContain("grid-cols-3");
+    expect(unknown).not.toContain("h-px bg-line");
+    expect(unknown).not.toContain("Vitamin D");
+  });
+
+  it("adds the Vitamin D line under the columns once today's dose is logged", () => {
+    expect(html(props(AWAKE, { vitaminD: "08:10" }))).toContain(
+      '</div><p class="text-[13px] leading-[18px] text-muted">Vitamin D đã uống 08:10</p></section>',
+    );
+    expect(html(props(AWAKE))).not.toContain("Vitamin D");
+  });
+});
+
+describe("PendingMark", () => {
+  it("is a clock icon, not an emoji", () => {
+    const out = renderToStaticMarkup(<PendingMark pending />);
+    expect(out).toContain('aria-label="Chờ đồng bộ"');
+    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
+    expect(out).not.toContain("⏳");
+    expect(renderToStaticMarkup(<PendingMark pending={false} />)).toBe("");
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/home/statuscard.test.tsx 2>&1 | grep -E "Error: Cannot|Test Files|^ +Tests "`
Expected: `Error: Cannot find module './StatusCard' imported from …/components/home/statuscard.test.tsx`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/home/statuscard.test.tsx
git commit -m "test(home): the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `StatusCard.tsx` (patch 8)**

Nội dung chữ của hàng trạng thái chép từ `HeroCard.tsx` hiện có (nhãn, số lớn, dòng phụ, dấu chờ đồng bộ). Khác: vòng của timer đang chạy là icon màu trên nền nhạt có viền; nhãn tuổi nằm cuối dòng nhãn và nhãn bị cắt trước; ba cột trạng thái nằm trong thẻ; không có nút.

```diff
diff --git a/components/home/StatusCard.tsx b/components/home/StatusCard.tsx
new file mode 100644
index 0000000..9141e68
--- /dev/null
+++ b/components/home/StatusCard.tsx
@@ -0,0 +1,196 @@
+import type { ReactNode } from "react";
+import { PendingMark } from "@/components/sync/PendingMark";
+import { ArtIcon } from "@/components/ui/ArtIcon";
+import { Glass } from "@/components/ui/Glass";
+import { Icon } from "@/components/ui/Icon";
+import {
+  formatClock,
+  formatMinutes,
+  runningLabel,
+  type HeroState,
+} from "@/lib/rules/hero";
+import type { StatusTile } from "@/lib/rules/status";
+import { formatVnTime } from "@/lib/rules/time";
+import type { LogRow } from "@/lib/supabase/rows";
+import { CATEGORY_CHIP, CATEGORY_RING, categoryOf } from "@/lib/ui/categories";
+import { cx } from "@/lib/ui/cx";
+
+// The label gives way to the age chip beside it: it is cut, never the chip.
+const LABEL =
+  "min-w-0 flex-1 truncate text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";
+const BIG =
+  "font-semibold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
+const BIG_40 = "text-[40px] leading-[44px]";
+const BIG_32 = "text-[32px] leading-[38px]";
+const SUB =
+  "text-[13px] leading-[18px] whitespace-nowrap text-muted tabular-nums";
+// Spec 2026-12-24 R22.
+const AGE =
+  "shrink-0 rounded-full bg-cat-sleep/12 px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap text-cat-sleep";
+const TONE: Record<StatusTile["tone"], string> = {
+  good: "text-good",
+  warn: "text-warn",
+  muted: "text-muted",
+};
+const MINUTE_MS = 60_000;
+
+// A 56 px circle, then three lines of text; the age chip ends the first line.
+function stateRow(parts: {
+  circle: string;
+  icon: ReactNode;
+  label: string;
+  labelTone: string;
+  big: string;
+  bigSize: string;
+  sub: ReactNode;
+  age: string;
+}) {
+  return (
+    <div className="flex items-center gap-3">
+      <span
+        className={cx(
+          "flex size-14 shrink-0 items-center justify-center rounded-full",
+          parts.circle,
+        )}
+      >
+        {parts.icon}
+      </span>
+      <div className="flex min-w-0 flex-1 flex-col">
+        <span className="flex items-center gap-2">
+          <span className={cx(LABEL, parts.labelTone)}>{parts.label}</span>
+          <span className={AGE}>{parts.age}</span>
+        </span>
+        <span className={cx(parts.bigSize, BIG)}>{parts.big}</span>
+        {parts.sub}
+      </div>
+    </div>
+  );
+}
+
+// Spec 2026-12-24 R21–R23: what the baby is doing now, then the next feed,
+// the last feed and the last diaper. No button lives in this card; the main
+// buttons sit under it (MainActions).
+export function StatusCardView({
+  state,
+  now,
+  who,
+  pending,
+  age,
+  tiles,
+  vitaminD,
+}: {
+  state: HeroState<LogRow>;
+  now: Date;
+  // Who started the running timer; unused in the other states.
+  who: string;
+  pending: boolean;
+  // formatAgeVi of the baby.
+  age: string;
+  // null until the logs are known: the three columns are not drawn.
+  tiles: StatusTile[] | null;
+  // The time of today's Vitamin D, once logged.
+  vitaminD: string | null;
+}) {
+  let row: ReactNode = null;
+  if (state.kind === "running") {
+    const log = state.log;
+    const category = categoryOf(log.type);
+    const clock = formatClock(now.getTime() - Date.parse(log.started_at));
+    row = stateRow({
+      circle: cx(CATEGORY_CHIP[category.token], CATEGORY_RING[category.token]),
+      icon: <ArtIcon name={category.art} size={36} />,
+      label: runningLabel(log),
+      labelTone: "text-muted",
+      big: clock,
+      bigSize: clock.length > 5 ? BIG_32 : BIG_40,
+      sub: (
+        <span className={cx("flex items-center gap-1", SUB)}>
+          <span className="truncate">{who}</span>
+          <span className="shrink-0">
+            · từ {formatVnTime(new Date(log.started_at))}
+          </span>
+          <PendingMark pending={pending} />
+        </span>
+      ),
+      age,
+    });
+  } else if (state.kind === "overdue") {
+    row = stateRow({
+      circle: "bg-warn-soft text-warn-ink",
+      icon: <Icon name="clock" size={24} strokeWidth={2.2} />,
+      label: "Trễ cữ bú",
+      labelTone: "text-warn",
+      big: formatMinutes(state.lateMinutes),
+      bigSize: BIG_32,
+      sub: <span className={SUB}>Dự kiến lúc {formatVnTime(state.due)}</span>,
+      age,
+    });
+  } else if (state.kind === "awake") {
+    const awake = now.getTime() - state.since.getTime();
+    row = stateRow({
+      circle: CATEGORY_CHIP["cat-sleep"],
+      icon: <Icon name="sun" size={24} strokeWidth={2.2} />,
+      label: "Đang thức",
+      labelTone: "text-muted",
+      big: formatMinutes(Math.max(0, Math.floor(awake / MINUTE_MS))),
+      bigSize: BIG_32,
+      sub: <span className={SUB}>từ {formatVnTime(state.since)}</span>,
+      age,
+    });
+  } else if (state.kind === "empty") {
+    row = (
+      <span className="text-[17px] leading-[22px] font-semibold text-ink">
+        Chưa có cữ bú nào gần đây
+      </span>
+    );
+  }
+  // "empty" and "none" have no label line for the chip to end.
+  const lone = state.kind === "empty" || state.kind === "none";
+
+  return (
+    <Glass
+      strong
+      as="section"
+      radius="hero"
+      className={cx(
+        "flex flex-col gap-3 p-4 shadow-[0_10px_40px_rgb(0_0_0/0.10)] in-data-[theme=dark]:shadow-[0_10px_40px_rgb(0_0_0/0.40)] in-data-[theme=night]:shadow-none",
+        state.kind === "overdue" && "border-warn!",
+      )}
+    >
+      {lone && (
+        <div className="flex justify-end">
+          <span className={AGE}>{age}</span>
+        </div>
+      )}
+      {row}
+      {row && tiles && <div className="h-px bg-line" />}
+      {tiles && (
+        <div className="grid grid-cols-3 gap-2">
+          {tiles.map((tile) => (
+            <div key={tile.label} className="flex min-w-0 flex-col">
+              <span className="text-xs leading-4 whitespace-nowrap text-muted">
+                {tile.label}
+              </span>
+              <span className="text-xl leading-[26px] font-bold whitespace-nowrap text-ink tabular-nums">
+                {tile.value}
+              </span>
+              <span
+                className={cx(
+                  "text-xs leading-4 font-semibold whitespace-nowrap",
+                  TONE[tile.tone],
+                )}
+              >
+                {tile.note}
+              </span>
+            </div>
+          ))}
+        </div>
+      )}
+      {tiles && vitaminD && (
+        <p className="text-[13px] leading-[18px] text-muted">
+          Vitamin D đã uống {vitaminD}
+        </p>
+      )}
+    </Glass>
+  );
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/home/statuscard.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  14 passed (14)`.

```bash
git add components/home/StatusCard.tsx
git commit -m "feat(home): the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 5: Khối nút chính (spec R24)

**Files:**

- Create: `components/home/MainActions.tsx`
- Test: `components/home/mainactions.test.tsx`

**Interfaces:**

- Consumes: `Button` cỡ `xl` (Task 2); `HeroState`; `TimerButton`, `NextSide`, `BreastSide` (`lib/rules/timer.ts`); `NEXT_SIDE_LABEL` (`lib/rules/quickActions.ts`); `categoryOf`.
- Produces: `MainActions({ state, busy, onTimer, onStop, onForgot, nextSide?, onLate? })`.

- [x] **Step 1: Viết test (patch 9)**

```diff
diff --git a/components/home/mainactions.test.tsx b/components/home/mainactions.test.tsx
new file mode 100644
index 0000000..ac70c00
--- /dev/null
+++ b/components/home/mainactions.test.tsx
@@ -0,0 +1,193 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { Button } from "@/components/ui/Button";
+import { findElements } from "@/components/ui/testTree";
+import type { HeroState } from "@/lib/rules/hero";
+import type { NextSide } from "@/lib/rules/timer";
+import type { LogRow } from "@/lib/supabase/rows";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { MainActions } from "./MainActions";
+
+const row = (over: Partial<LogRow>): LogRow =>
+  ({
+    id: "l1",
+    baby_id: "b1",
+    type: "breast",
+    started_at: "2026-11-14T04:30:00.000Z",
+    ended_at: null,
+    details: { side: "left" },
+    note: null,
+    created_by: "u1",
+    created_at: "2026-11-14T04:30:00.000Z",
+    updated_at: "2026-11-14T04:30:00.000Z",
+    ...over,
+  }) as LogRow;
+const breast = row({});
+const sleep = row({ type: "sleep", details: {} });
+const running = (log: LogRow): HeroState<LogRow> => ({ kind: "running", log });
+const OVERDUE: HeroState<LogRow> = {
+  kind: "overdue",
+  due: new Date("2026-11-14T04:30:00Z"),
+  lateMinutes: 30,
+};
+const AWAKE: HeroState<LogRow> = {
+  kind: "awake",
+  since: new Date("2026-11-14T03:00:00Z"),
+};
+
+type Props = Parameters<typeof MainActions>[0];
+const props = (state: HeroState<LogRow>, over: Partial<Props> = {}): Props => ({
+  state,
+  busy: false,
+  onTimer: () => {},
+  onStop: () => {},
+  onForgot: () => {},
+  ...over,
+});
+const html = (p: Props) => renderToStaticMarkup(<MainActions {...p} />);
+const buttons = (p: Props) =>
+  findElements(MainActions(p), (el) => el.type === Button);
+// The text of every button, in order.
+const labels = (out: string) =>
+  [...out.matchAll(/<button[^>]*>(?:<svg.*?<\/svg>)?([^<]+)/g)].map(
+    (m) => m[1],
+  );
+
+// Spec 2026-12-24 R24.
+describe("MainActions", () => {
+  it("asleep: one 56 px primary Bé dậy with a sun, then Quên dừng?", () => {
+    const out = html(props(running(sleep)));
+    expect(labels(out)).toEqual(["Bé dậy", "Quên dừng? Chọn số phút"]);
+    const [wake, forgot] = out.match(/<button[^>]*>/g) ?? [];
+    expect(wake).toContain("min-h-14");
+    expect(wake).toContain("text-[17px]");
+    expect(wake).toContain("w-full");
+    expect(wake).toContain("bg-accent text-on-accent");
+    expect(forgot).toContain("glass");
+    expect(forgot).toContain("min-h-11");
+    expect(out).toContain(`d="${ICON_PATHS.sun}"`);
+    expect(out).toContain(`d="${ICON_PATHS.clock}"`);
+  });
+
+  it("Bé dậy stops the sleep; Quên dừng? opens the sheet for it", () => {
+    const onStop = vi.fn();
+    const onForgot = vi.fn();
+    const [wake, forgot] = buttons(props(running(sleep), { onStop, onForgot }));
+    (wake.props.onClick as () => void)();
+    (forgot.props.onClick as () => void)();
+    expect(onStop).toHaveBeenCalledWith(sleep);
+    expect(onForgot).toHaveBeenCalledWith(sleep);
+  });
+
+  it("breast: Đổi bên secondary and Dừng primary, half a row each, both 56 px", () => {
+    const out = html(props(running(breast)));
+    expect(labels(out)).toEqual(["Đổi bên", "Dừng", "Quên dừng? Chọn số phút"]);
+    expect(out).toContain('<div class="grid grid-cols-2 gap-2.5">');
+    const [swap, stop] = out.match(/<button[^>]*>/g) ?? [];
+    expect(swap).toContain("glass");
+    expect(stop).toContain("bg-accent text-on-accent");
+    for (const tag of [swap, stop]) expect(tag).toContain("min-h-14");
+  });
+
+  it("Đổi bên presses the other side, Dừng stops this log", () => {
+    const onTimer = vi.fn();
+    const onStop = vi.fn();
+    const [swap, stop] = buttons(props(running(breast), { onTimer, onStop }));
+    (swap.props.onClick as () => void)();
+    (stop.props.onClick as () => void)();
+    expect(onTimer).toHaveBeenCalledWith({ type: "breast", side: "right" });
+    expect(onStop).toHaveBeenCalledWith(breast);
+  });
+
+  it("another timer: one primary button that names it", () => {
+    expect(
+      labels(html(props(running(row({ type: "pump", details: {} }))))),
+    ).toEqual(["Dừng hút sữa", "Quên dừng? Chọn số phút"]);
+    expect(
+      labels(html(props(running(row({ type: "tummy", details: {} }))))),
+    ).toEqual(["Dừng nằm sấp", "Quên dừng? Chọn số phút"]);
+    // Spec R104: a type from a newer release of the app.
+    expect(
+      labels(html(props(running(row({ type: "teeth", details: {} }))))),
+    ).toEqual(["Dừng bản ghi", "Quên dừng? Chọn số phút"]);
+  });
+
+  it("awake, or nothing to say: one 56 px primary Bé ngủ with a moon, which starts the sleep timer", () => {
+    for (const state of [AWAKE, { kind: "none" } as HeroState<LogRow>]) {
+      const out = html(props(state));
+      expect(labels(out)).toEqual(["Bé ngủ"]);
+      expect(out).toContain("min-h-14");
+      expect(out).toContain("w-full");
+      expect(out).toContain(`d="${ICON_PATHS.moon}"`);
+      const onTimer = vi.fn();
+      const [nap] = buttons(props(state, { onTimer }));
+      (nap.props.onClick as () => void)();
+      expect(onTimer).toHaveBeenCalledWith({ type: "sleep" });
+    }
+  });
+
+  it("overdue or empty: Bú trái and Bú phải, both primary and 56 px", () => {
+    for (const state of [OVERDUE, { kind: "empty" } as HeroState<LogRow>]) {
+      const out = html(props(state));
+      expect(labels(out)).toEqual(["Bú trái", "Bú phải"]);
+      const tags = out.match(/<button[^>]*>/g) ?? [];
+      for (const tag of tags) {
+        expect(tag).toContain("min-h-14");
+        expect(tag).toContain("bg-accent text-on-accent");
+      }
+      const onTimer = vi.fn();
+      const [left, right] = buttons(props(state, { onTimer }));
+      (left.props.onClick as () => void)();
+      (right.props.onClick as () => void)();
+      expect(onTimer.mock.calls).toEqual([
+        [{ type: "breast", side: "left" }],
+        [{ type: "breast", side: "right" }],
+      ]);
+    }
+  });
+
+  // Spec 2026-11-17 §5.3 and 2026-12-13 R33, as on the old hero card.
+  it("labels the suggested side, offers Ghi sau, and says which side was last", () => {
+    const nextSide: NextSide = {
+      suggest: "right",
+      last: "left",
+      lastAt: "2026-11-14T02:00:00.000Z",
+    };
+    const onLate = vi.fn();
+    const out = html(props(OVERDUE, { nextSide, onLate }));
+    expect(out.match(/Nên bú/g)).toHaveLength(1);
+    expect(out).toMatch(/Bú phải<span[^>]*>Nên bú<\/span>/);
+    expect(out).toContain("Bé bú xong rồi, ghi sau</button>");
+    expect(out).toContain(">Lần trước: trái lúc 09:00</span>");
+    expect(out.indexOf("Bú phải")).toBeLessThan(out.indexOf("ghi sau"));
+    expect(out.indexOf("ghi sau")).toBeLessThan(out.indexOf("Lần trước"));
+    const lateTag =
+      /<button[^>]*>(?:<svg.*?<\/svg>)?Bé bú xong rồi, ghi sau/.exec(
+        out,
+      )?.[0] ?? "";
+    expect(lateTag).toContain("glass");
+    expect(lateTag).toContain("min-h-11");
+    expect(lateTag).toContain("w-full");
+    const late = buttons(props(OVERDUE, { nextSide, onLate }))[2];
+    // The click event is not passed on.
+    (late.props.onClick as (event: unknown) => void)({ type: "click" });
+    expect(onLate).toHaveBeenCalledWith();
+    // It only opens a sheet, so it stays pressable while a timer call runs.
+    expect(html(props(OVERDUE, { nextSide, onLate, busy: true }))).toMatch(
+      /<button(?![^>]*disabled="")[^>]*>(?:<svg.*?<\/svg>)?Bé bú xong rồi/,
+    );
+    // Not on the other rows, nor without onLate.
+    expect(html(props(OVERDUE))).not.toContain("ghi sau");
+    expect(html(props(AWAKE, { nextSide, onLate }))).not.toContain("ghi sau");
+    expect(html(props(AWAKE, { nextSide, onLate }))).not.toContain("Nên bú");
+  });
+
+  it("busy disables every timer button", () => {
+    for (const state of [running(breast), running(sleep), AWAKE, OVERDUE]) {
+      const out = html(props(state, { busy: true }));
+      const tags = out.match(/<button[^>]*>/g) ?? [];
+      expect(tags.length).toBeGreaterThan(0);
+      for (const tag of tags) expect(tag).toContain('disabled=""');
+    }
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/home/mainactions.test.tsx 2>&1 | grep -E "Error: Cannot|Test Files|^ +Tests "`
Expected: `Error: Cannot find module './MainActions' imported from …/components/home/mainactions.test.tsx`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/home/mainactions.test.tsx
git commit -m "test(home): the main buttons under the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `MainActions.tsx` (patch 10)**

"Bé ngủ" gọi `onTimer({ type: "sleep" })`, đúng lời gọi của nút "Ngủ" trong `TimerButtons`; "Bé dậy" gọi `onStop(log)` như nút "Dừng" cũ. Không có đường ghi mới.

```diff
diff --git a/components/home/MainActions.tsx b/components/home/MainActions.tsx
new file mode 100644
index 0000000..b3f086a
--- /dev/null
+++ b/components/home/MainActions.tsx
@@ -0,0 +1,126 @@
+import { Button } from "@/components/ui/Button";
+import { HintBadge } from "@/components/ui/HintBadge";
+import { Icon } from "@/components/ui/Icon";
+import type { HeroState } from "@/lib/rules/hero";
+import { NEXT_SIDE_LABEL } from "@/lib/rules/quickActions";
+import type { BreastSide, NextSide, TimerButton } from "@/lib/rules/timer";
+import { formatVnTime } from "@/lib/rules/time";
+import type { LogRow } from "@/lib/supabase/rows";
+import { categoryOf } from "@/lib/ui/categories";
+
+const LEFT: TimerButton = { type: "breast", side: "left" };
+const RIGHT: TimerButton = { type: "breast", side: "right" };
+const SLEEP: TimerButton = { type: "sleep" };
+
+// Spec 2026-12-24 R24: the main buttons, right under the status card. One
+// row of 56 px buttons that fits what the baby is doing now.
+export function MainActions({
+  state,
+  busy,
+  onTimer,
+  onStop,
+  onForgot,
+  nextSide = null,
+  onLate,
+}: {
+  state: HeroState<LogRow>;
+  busy: boolean;
+  onTimer: (button: TimerButton) => void;
+  onStop: (log: LogRow) => void;
+  // Spec 2026-12-16 R20: opens "Quên dừng?" for the running timer.
+  onForgot: (log: LogRow) => void;
+  // Spec 2026-11-17 §5.3: which side to offer first; null shows no hint.
+  nextSide?: NextSide | null;
+  // Spec 2026-12-13 R33: opens "Ghi sau"; shown under the two feed buttons.
+  onLate?: () => void;
+}) {
+  if (state.kind === "running") {
+    const log = state.log;
+    const side = (log.details as { side?: unknown } | null)?.side;
+    return (
+      <div className="flex flex-col gap-2.5">
+        {log.type === "sleep" ? (
+          <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
+            <Icon name="sun" size={22} strokeWidth={2.2} />
+            Bé dậy
+          </Button>
+        ) : log.type === "breast" ? (
+          <div className="grid grid-cols-2 gap-2.5">
+            <Button
+              variant="secondary"
+              size="xl"
+              disabled={busy}
+              onClick={() => onTimer(side === "left" ? RIGHT : LEFT)}
+            >
+              Đổi bên
+            </Button>
+            <Button size="xl" disabled={busy} onClick={() => onStop(log)}>
+              Dừng
+            </Button>
+          </div>
+        ) : (
+          <Button size="xl" block disabled={busy} onClick={() => onStop(log)}>
+            Dừng {categoryOf(log.type).label.toLowerCase()}
+          </Button>
+        )}
+        <Button
+          variant="secondary"
+          size="md"
+          block
+          disabled={busy}
+          onClick={() => onForgot(log)}
+        >
+          <Icon name="clock" size={18} strokeWidth={2.2} />
+          Quên dừng? Chọn số phút
+        </Button>
+      </div>
+    );
+  }
+
+  if (state.kind === "awake" || state.kind === "none")
+    return (
+      <Button size="xl" block disabled={busy} onClick={() => onTimer(SLEEP)}>
+        <Icon name="moon" size={22} strokeWidth={2.2} />
+        Bé ngủ
+      </Button>
+    );
+
+  // "overdue" and "empty": a feed is what comes next.
+  const feedButton = (button: TimerButton, side: BreastSide, text: string) => (
+    <Button
+      size="xl"
+      disabled={busy}
+      className="relative"
+      onClick={() => onTimer(button)}
+    >
+      {nextSide?.suggest === side ? (
+        <>
+          {text}
+          <HintBadge className="-top-2 right-2">{NEXT_SIDE_LABEL}</HintBadge>
+        </>
+      ) : (
+        text
+      )}
+    </Button>
+  );
+  return (
+    <div className="flex flex-col gap-2.5">
+      <div className="grid grid-cols-2 gap-2.5">
+        {feedButton(LEFT, "left", "Bú trái")}
+        {feedButton(RIGHT, "right", "Bú phải")}
+      </div>
+      {onLate && (
+        <Button variant="secondary" size="md" block onClick={() => onLate()}>
+          <Icon name="clock" size={18} strokeWidth={2.2} />
+          Bé bú xong rồi, ghi sau
+        </Button>
+      )}
+      {nextSide && (
+        <span className="text-center text-[13px] leading-[18px] text-muted tabular-nums">
+          Lần trước: {nextSide.last === "left" ? "trái" : "phải"} lúc{" "}
+          {formatVnTime(new Date(nextSide.lastAt))}
+        </span>
+      )}
+    </div>
+  );
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/home/mainactions.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  9 passed (9)`.

```bash
git add components/home/MainActions.tsx
git commit -m "feat(home): the main buttons under the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2417 passed (2417)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

Ba khối mới chưa nằm trên trang nào, nên không có gì để nhìn trong trình duyệt ở plan này; plan C2 nhìn cả trang.

Run: `git status --short`
Expected: chỉ còn các dòng `??` của `docs/blueprint/`.
