# Kim Bun — UX lần 2, plan C4: kiểm cuối của mốc C (đo màn đầu, ảnh ghép 24 cảnh, hỏi trước khi lên main) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Chứng minh mốc C đạt trước khi gộp: kiểu, test, build; trên trang fixture, nhãn hàng "Ghi nhanh" cách thanh tab đủ xa ở bốn cỡ màn (R31), không chữ nào bị cắt, viên chờ đồng bộ không đẩy trang, chữ trên tranh đủ tương phản; rồi người dùng xem ảnh ghép 24 cảnh (M2) và quyết định việc gộp.

**Architecture:** Plan này không sửa mã. Một trang fixture tạm `app/fixture-c/page.tsx` (không commit) dựng màn Hôm nay từ chính các component của plan C1–C3 với dữ liệu giả, trong các khung `iframe` có đúng cỡ màn cần đo, và vẽ các kiểu phần đầu trang có viên chờ đồng bộ; bốn đoạn script đo chạy trong trang. Ảnh ghép 24 cảnh là tệp `_sheet.svg` mà bộ sinh tranh ghi ra.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào. Trình duyệt để đo; `rsvg-convert` để xuất ảnh ghép.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan C1, C2, C3 (14 commit trên `main` @ `549e215`). Baseline: `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`.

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

- **Không có patch.** Plan này chỉ có lệnh kiểm, một trang fixture tạm và bốn đoạn script đo. Lấy một khối mã ra khỏi file này bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell): `kb_block tsx 1` là trang fixture; trong tám khối `js`, khối 1 định nghĩa `kbHome`, khối 2 tới 5 là bốn lệnh gọi nó, khối 6 đo phần đầu trang, khối 7 đo đầu và tay em bé, khối 8 đo tương phản.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c4.md
}
mkdir -p app/fixture-c && kb_block tsx 1 > app/fixture-c/page.tsx
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo đã áp đủ 14 patch của plan C1–C3 (lấy lại từ chính các tệp plan). Các số đo trình duyệt lấy trong khung Browser của app Claude (Claude in Chrome không nối được; người dùng chọn khung đó trên thẻ câu hỏi ngày 2026-12-24), với trang fixture và bốn đoạn script lấy lại từ chính file này. Bước chưa chạy được thì ghi `Expected (not run here)`. Số lẻ có thể lệch vài phần mười nếu máy dùng phông khác; mỗi bước nói rõ điều gì phải đúng.
- **Next.js.** Trang fixture là một `page.tsx` có `"use client"` và một default export; nó đọc `window.location.search` trong `useEffect` thay cho `useSearchParams`, nên không cần ranh giới `Suspense`. Hướng dẫn liên quan (đã đọc khi viết plan): `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`.
- **Trình duyệt.** Mặc định dùng Claude in Chrome; nếu không nối được thì hỏi người dùng một câu trước khi dùng khung Browser của app (nên hỏi ngay đầu Task 1, Step 3). Trang fixture không cần đăng nhập, không đọc và không ghi dữ liệu nào: nó chỉ vẽ các component hiển thị với dữ liệu giả. Không bấm "Lưu", không bấm giờ, không dừng đồng hồ trên các trang thật: dev server nói chuyện với cơ sở dữ liệu thật của gia đình. Các khung `iframe` có cỡ màn riêng, nên cửa sổ trình duyệt chỉ cần rộng từ 860 px (Chrome không thu hẹp được dưới 455 px cũng đo được). Cổng dev đã dùng trước đó có thể còn service worker giữ CSS cũ: gỡ đăng ký service worker và xóa cache của trang trước khi đo.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng các khối mã. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại). Trang fixture cũng lấy bằng `kb_block`, không gõ lại.
- Bốn file plan C1–C4 chưa commit, và file spec đang có phần sửa chưa commit (dòng Status; mục 3.2; D34, D37, D41, D42; câu về số R nhảy cách; R25, R27, R31, R33; T8, T20, M3; hai dòng mới ở mục 9). Chỉ commit chúng khi người dùng đồng ý (Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở Task 2. `main` được triển khai tự động khi có push. Theo R20, mã của mốc C chỉ được gộp sau khi người dùng xem ảnh ghép 24 cảnh và đồng ý (M2).

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R31; kiểm cuối của mốc C (kiểu, toàn bộ test, build; những chỗ không được đổi: R17 phần precache, R19, R26, R32, 42 icon); phần của T20 cho mốc C: R31 (a) và (b), R18 (c) đo bằng trình duyệt, không chữ bị cắt ở Hôm nay (7 theme) và ở phần đầu trang có viên, chữ trên tranh đạt 4,5:1 (7 theme); nhìn lại R86, R87, R88 trên trình duyệt |
| Task 2 | R20; M2; chuẩn bị M3, M5 và hỏi người dùng trước khi lên `main` |
| Plan C1 | R17, R18, R19, R21, R22, R27, R32, R33, R86; test T7, T8 |
| Plan C2 | R23, R24, R25, R26, R87; test T9 |
| Plan C3 | R28, R29, R30, R88; test T10 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B) |
| Không ở mốc C | R34–R78, R81–R85, R89, R90; T11–T19, T21; phần còn lại của T20; M6–M9: các plan D–F. M1 (mốc A) và M4 (mốc B) do người dùng làm trên iPhone, và cùng M3, M5 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R31: đo "trên trang fixture" | Trang fixture dựng màn Hôm nay bằng các component thật (`HomeFrame`, `HomeScene`, `HomeHeaderView`, `StatusCardView`, `MainActions`, `TimerButtons`, `QuickLogGrid`, `StatsSection`, `RecentCard`, `TabBarView`, `SyncPillView`, `SyncNoticeView`) theo đúng thứ tự khối của `HomeScreen`, nhưng thứ tự đó và hai chuỗi "Quên dừng?", "Quên bấm?" được chép tay vào fixture; `HomeScreen` thật cần dữ liệu và đăng nhập nên không dựng được ở đây | Việc nối dây của `HomeScreen` đã có test (`homescreen.test.tsx`); trang thật với dữ liệu thật là M3, M5 của người dùng | gap filled — assistant |
| R31 (b): "thanh tab cách đáy 44 px (app cài ra màn hình chính …)" | Trình duyệt không đặt được `env(safe-area-inset-bottom)`, nên fixture đẩy thanh tab lên bằng một dòng CSS (`&safe=34`: `bottom: 44px`), trong khung 390×797 và 393×793 | Đúng công thức của `TabBar` (`max(safe + 10px, 26px)`) với vạch Home 34 px. Chiều cao khung (844 − 47 và 852 − 59) là số tính từ kích thước máy, chưa đo trên iPhone thật: M3 | gap filled — assistant |
| T20: "7 theme" | Màn đầu của Hôm nay được đo ở cả 7 theme (R31 (a), chữ bị cắt, cuộn ngang) và chữ trên tranh ở cả 7 theme. Các kiểu phần đầu trang có viên và hai khung của R31 (b) chỉ đo ở theme Oải hương | Viên dùng màu sẵn có (kính, `ink`, `muted`); kích thước không phụ thuộc theme | gap filled — assistant |
| T20 và §3.2: chữ đạt 4,5:1 | Hai chỗ không nằm trong các bước đo của plan này vì cần lấy màu từ ảnh chụp: nút chữ "Quên dừng?" trên đốm màu của nền trang (số đo khi viết plan ở Spec Deviations của plan C2; người dùng chọn giữ màu, spec D42), và chữ của viên chờ đồng bộ trên tranh ở theme Tối và Ban đêm (số đo khi viết plan ở Spec Deviations của plan C3: 14,2:1 và 7,0:1 nhờ lớp nền màu trang) | Script trong trang không đọc được điểm ảnh của nền trang hay của lớp kính | gap filled — assistant |
| R31 chỉ đặt đích cho trạng thái đang ngủ | Ở trạng thái "Trễ cữ bú" (hai nút bú và dòng "Lần trước") nhãn hàng "Ghi nhanh" vẫn bị thanh tab che trên máy 390/393 px cài ra màn hình chính (−7,2 và −12,6 px), và khi có hai đồng hồ cùng chạy thì hàng "Ghi nhanh" nằm dưới màn đầu | Trường hợp "Trễ cữ bú": người dùng đã được báo khi chọn mức siết (2026-12-24) và M3 của spec ghi rõ không tính. Trường hợp hai đồng hồ: báo ở Task 2 | không sửa — assistant; báo người dùng |
| R17: 24 tệp cảnh "cùng tên tệp"; danh sách precache không đổi | Không đổi gì ở service worker. Hệ quả, đọc từ mã chứ chưa thấy trên máy: `sw/sw.template.js` trả `/art/` từ cache trước (tên cache theo phiên bản), còn trang thì lấy từ mạng trước. Nên trong lần mở đầu tiên sau khi triển khai, service worker của bản cũ còn trả 24 tệp tranh cũ (390×340) cho trang mới; ảnh cũ nằm co lại giữa khung 390:244, hai bên trống, cho tới khi app được đóng rồi mở lại | Sửa hẳn thì phải đổi địa chỉ của tệp tranh (trái R17) hoặc cách service worker cập nhật (ngoài mốc C). Người soát plan phát hiện | không sửa — assistant; báo người dùng ở Task 2, và nhắc trong M3 |

## Contracts with Other Plans

**Consumes:** mọi thứ plan C1, C2, C3 tạo ra (xem mục Produces của từng plan), đặc biệt: `HomeFrame({ scene, header, pill, children })`, `SyncPillView({ count, short })`, `SyncNoticeView({ dropped })`, `PageHeaderView({ …, pill })`, `TimerButtons({ …, forgot })`, `StatsSection({ …, vitaminD })`, `MainActions` không còn `onForgot`/`onLate`, `StatusCardView` không còn `vitaminD`; bộ sinh tranh ghi `_sheet.svg`.

**Produces:**

- Không có mã. Nhánh `feat/kim-bun-ux-lan-2` sẵn sàng gộp sau khi người dùng trả lời ở Task 2; `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`, build thoát 0.
- Cho plan cuối (R90, Bước 45): M3 và M5 chờ người dùng trên iPhone; ghi kèm hai điều đã biết ở hai dòng cuối của Spec Deviations (nhãn hàng "Ghi nhanh" bị che ở trạng thái "Trễ cữ bú" và khi hai đồng hồ cùng chạy; lần mở đầu sau khi triển khai còn hiện tranh cũ). Vài bước cũ của `docs/device-checklist.md` còn tả viên "nằm ngay dưới header Trang chủ" và các nút "Quên dừng? Chọn số phút", "Bé bú xong rồi, ghi sau"; plan này không sửa tài liệu đó.
- Cho plan D: xem mục Produces của plan C3 (nhãn quay lại "Bệnh thường gặp").

---

### Task 1: Kiểm tự động và đo trên trang fixture (spec R31; phần của T20)

**Files:**

- Create rồi xóa, không commit: `app/fixture-c/page.tsx`

**Interfaces:**

- Consumes: mọi thứ plan C1–C3 tạo ra.
- Produces: các số đo của R31 và của phần T20 thuộc mốc C.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `14`; tsc sạch; không dòng × nào; Test Files 246 passed (246), Tests 2615 passed (2615).

Run: `git branch --show-current && git log --oneline 549e215..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `14`; `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Build, và những chỗ không được đổi**

Kết quả khi thực thi: `exit 0`, ba dòng cuối là phần chú giải của build (build chạy trong repo thật, với các biến môi trường sẵn có; log nằm ở thư mục tạm của phiên thực thi). Lệnh thứ hai: dòng đầu không in gì; ` 25 files changed, 875 insertions(+), 326 deletions(-)`; ` 74 files changed, 969 insertions(+), 396 deletions(-)`; hai mã băm đều là `2c15be984ea34886a91827281d04c69d90fffaabbbe3ee37bb25f20980fee5ec`.

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; tail -3 "${TMPDIR:-/tmp}/kb-build.log"`
Expected: `exit 0`, rồi ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống). (Trên bản sao, build được chạy với hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả đặt ngay trên dòng lệnh; trong repo thật các biến đó đã có sẵn.)

Run: `git diff --stat 549e215..HEAD -- sw lib/rules/art.ts lib/rules/art.test.ts lib/hooks lib/art lib/ui/tokens.ts app/globals.css components/actions components/home/TimerRow.tsx components/home/LongTimerBanner.tsx docs/blueprint/art-src/app/icons docs/blueprint/art-src/art_base.py package.json bun.lock supabase | tail -1; git diff --stat 549e215..HEAD -- app components lib scripts | tail -1; git diff --stat 549e215..HEAD | tail -1; cat docs/blueprint/art-src/app/scenes/*.svg | shasum -a 256; cat public/art/scenes/*.svg | shasum -a 256`
Expected: lệnh đầu không in gì (danh sách precache của service worker, `SKY_TOP` và luật màu thanh trạng thái, hook theme, icon màu trong `lib/art` và trong thư mục nguồn, token màu, CSS chung, bảng nút cộng, `TimerRow`, `LongTimerBanner`, `art_base.py`, gói và cơ sở dữ liệu không đổi: R17, R19, R26, R32, §3.1, §3.3); rồi ` 25 files changed, 875 insertions(+), 326 deletions(-)`; ` 74 files changed, 969 insertions(+), 396 deletions(-)`; và hai dòng mã băm giống nhau `2c15be984ea34886a91827281d04c69d90fffaabbbe3ee37bb25f20980fee5ec  -` (tranh vẫn là bộ người dùng đã xem).

- [x] **Step 2: Dựng trang fixture tạm**

Kết quả khi thực thi: `334`; tsc sạch. Tệp lấy ra giống từng byte với trang fixture đã đo khi viết plan.

Trang có năm kiểu xem, chọn bằng tham số `v` trên địa chỉ: `home` (màn Hôm nay cỡ điện thoại; `s` chọn trạng thái, `p` chọn buổi của tranh, `n` là số mục chờ đồng bộ, `drop=1` hiện câu đỏ, `d=1` coi như đã uống Vitamin D, `theme` giữ một theme, `safe=34` đặt thanh tab ở chỗ của app cài ra màn hình chính); `frames` (hai khung `iframe` chứa kiểu `home`, mặc định 390×844 và 375×812, đổi bằng `sizes`); `headers` (tám kiểu phần đầu trang, mỗi kiểu ở 375 và 390 px với 0, 3 và 120 mục chờ); `scenes` (tám cảnh của theme đang chọn dưới header thật và thẻ thật); `themes` (bảy khung, mỗi khung là kiểu `scenes` của một theme). Thứ tự khối của kiểu `home` chép theo `HomeScreen`. Trang không đọc và không ghi dữ liệu nào.

`app/fixture-c/page.tsx` (lấy bằng `kb_block tsx 1`, xem Ghi chú khi thực thi):

```tsx
"use client";

// Temporary page for the visual check of milestone C. Never committed.
// ?v=home (default) | frames | headers | scenes | themes
// home: &s=sleep|awake|overdue|breast|two|loading &p=sang|trua|chieu|toi
//       &n=<mục chờ đồng bộ> &drop=1 &d=1 (Vitamin D đã uống) &theme=<tên theme>
//       &safe=34 (thanh tab ở chỗ của app cài ra màn hình chính)
// frames: &sizes=390x844,375x812 (mặc định), rồi mọi tham số của home
import { useEffect, useState, type CSSProperties } from "react";
import { BackfillButton } from "@/components/history/HistoryScreen";
import { HomeFrame } from "@/components/home/HomeFrame";
import { HomeHeaderView } from "@/components/home/HomeHeader";
import { HomeScene } from "@/components/home/HomeScene";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { MainActions } from "@/components/home/MainActions";
import { QuickLogGrid } from "@/components/home/QuickLogGrid";
import { RecentCard } from "@/components/home/RecentCard";
import { StatsSection } from "@/components/home/StatsSection";
import { StatusCardView } from "@/components/home/StatusCard";
import { TimerButtons } from "@/components/home/TimerButtons";
import { TimerRow } from "@/components/home/TimerRow";
import { VitaminDButton } from "@/components/home/VitaminDButton";
import { TabBarView } from "@/components/nav/TabBar";
import { SyncNoticeView, SyncPillView } from "@/components/sync/SyncBar";
import { AddPill } from "@/components/ui/AddPill";
import { PageHeaderView } from "@/components/ui/PageHeader";
import { DAY_PERIODS, greeting, type DayPeriod } from "@/lib/rules/art";
import type { HeroState } from "@/lib/rules/hero";
import type { StatusTile } from "@/lib/rules/status";
import type { HomeStatTile } from "@/lib/rules/summaryText";
import type { RunningLog } from "@/lib/rules/timer";
import type { LogRow } from "@/lib/supabase/rows";
import { THEME_NAMES } from "@/lib/ui/tokens";

const noop = () => {};
// 21:15:30 in Vietnam. Fixed, so the server and the browser draw the same.
const NOW = new Date("2026-12-24T14:15:30.000Z");
const M = 60_000;

const row = (id: string, type: string, details: unknown, minutesAgo: number, minutes: number | null): LogRow => {
  const start = NOW.getTime() - minutesAgo * M;
  return {
    id,
    baby_id: "b",
    type,
    started_at: new Date(start).toISOString(),
    ended_at: minutes === null ? null : new Date(start + minutes * M).toISOString(),
    details,
    note: null,
    created_by: "u",
    created_at: new Date(start).toISOString(),
    updated_at: new Date(start).toISOString(),
  } as LogRow;
};

const SLEEP = row("s1", "sleep", {}, 21.5, null);
const BREAST = row("f1", "breast", { side: "left" }, 5.1, null);
const TUMMY = row("t1", "tummy", {}, 12, null);
const HERO: Record<string, HeroState<LogRow>> = {
  sleep: { kind: "running", log: SLEEP },
  two: { kind: "running", log: SLEEP },
  breast: { kind: "running", log: BREAST },
  awake: { kind: "awake", since: new Date(NOW.getTime() - 119 * M) },
  overdue: {
    kind: "overdue",
    due: new Date(NOW.getTime() - 30 * M),
    lateMinutes: 30,
  },
};
const TILES: StatusTile[] = [
  { label: "Cữ bú tiếp", value: "21:36", note: "còn 21p", tone: "good" },
  { label: "Bú gần nhất", value: "18:36", note: "trái · 14p", tone: "muted" },
  { label: "Tã gần nhất", value: "17:26", note: "ướt + bẩn", tone: "muted" },
];
const STATS: HomeStatTile[] = [
  {
    label: "Giấc ngủ",
    value: "13g 5p",
    note: "Bình thường",
    tone: "good",
    explain: null,
  },
  {
    label: "Cữ bú",
    value: "8",
    note: "Bình thường",
    tone: "good",
    explain: null,
  },
  {
    label: "Tã ướt",
    value: "6",
    note: "Bình thường",
    tone: "good",
    explain: null,
  },
];
const RECENT: LogRow[] = [
  row("r1", "bottle", { ml: 90, milk: "formula" }, 160, 0),
  row("r2", "diaper", { wet: true, dirty: true }, 230, 0),
  row("r3", "sleep", {}, 400, 95),
];

function Home({ q }: { q: URLSearchParams }) {
  const state = q.get("s") ?? "sleep";
  const period = (q.get("p") ?? "toi") as DayPeriod;
  const pending = Number(q.get("n") ?? 0);
  const vitamin = q.get("d") === "1";
  const hero = HERO[state] ?? HERO.sleep;
  const heroLog = hero.kind === "running" ? hero.log : null;
  // What useQuickActions hands to the timer buttons: the running timers.
  const running = [heroLog, state === "two" ? TUMMY : null].filter((log) => log !== null) as RunningLog[];
  return (
    <>
      <div className="pb-[120px]">
        <HomeFrame
          scene={<HomeScene pose={state === "sleep" || state === "two" ? "sleep" : "awake"} period={period} show={state !== "loading"} />}
          header={<HomeHeaderView name="Bun" greeting={greeting(period)} night={false} onToggleNight={noop} />}
          pill={<SyncPillView count={pending} />}
        >
          <SyncNoticeView dropped={q.get("drop") === "1" ? "không còn quyền ghi" : null} />
          {state === "loading" ? (
            <HomeSkeleton />
          ) : (
            <>
              <StatusCardView state={hero} now={NOW} who="Mẹ" pending={false} age="3 tháng 14 ngày" tiles={TILES} />
              <MainActions
                state={hero}
                busy={false}
                onTimer={noop}
                onStop={noop}
                nextSide={
                  state === "overdue"
                    ? {
                        suggest: "right",
                        last: "left",
                        lastAt: RECENT[0].started_at,
                      }
                    : null
                }
              />
              {state === "two" && <TimerRow log={TUMMY} who="Ba" now={NOW} busy={false} pending={false} onStop={noop} onForgot={noop} />}
              <TimerButtons
                running={running}
                busy={false}
                onTimer={noop}
                suggestSide={state === "overdue" ? "right" : null}
                forgot={heroLog ? { label: "Quên dừng?", onClick: noop, disabled: false } : { label: "Quên bấm?", onClick: noop }}
              />
              <QuickLogGrid onInstant={noop} onMore={noop} />
              {!vitamin && <VitaminDButton onRecord={noop} />}
              <StatsSection tiles={STATS} totals="Bình 180 ml · Tã bẩn 2" vitaminD={vitamin ? "08:10" : null} />
              <RecentCard logs={RECENT} now={NOW} nameOf={() => "Mẹ"} pending={new Set()} onOpen={noop} />
            </>
          )}
        </HomeFrame>
      </div>
      <TabBarView current="home" onPlus={noop} timer={null} />
    </>
  );
}

// Two phone screens side by side, each a real viewport of its own.
function Frames({ q }: { q: URLSearchParams }) {
  const inner = new URLSearchParams(q);
  inner.set("v", "home");
  return (
    <main className="flex flex-wrap items-start gap-6 p-4">
      {(q.get("sizes") ?? "390x844,375x812").split(",").map((size) => {
        const [width, height] = size.split("x").map(Number);
        return (
          <iframe
            key={size}
            id={`f${width}`}
            title={`${width}×${height}`}
            src={`/fixture-c?${inner}`}
            width={width}
            height={height}
            className="shrink-0 outline outline-line"
          />
        );
      })}
    </main>
  );
}

// The transform makes each box the containing block of the header's fixed bar.
const BOX: CSSProperties = { transform: "translateZ(0)" };
const HEADERS: [string, Parameters<typeof PageHeaderView>[0]][] = [
  ["h1", { title: "Cài đặt", compact: false, back: { href: "/", label: "Hôm nay" } }],
  [
    "h2",
    {
      title: "Kiểm tra triệu chứng",
      compact: false,
      back: { href: "/", label: "Bệnh thường gặp" },
    },
  ],
  [
    "h3",
    {
      title: "Kiểm tra triệu chứng",
      compact: false,
      back: { href: "/", label: "Sửa câu trả lời" },
    },
  ],
  [
    "h4",
    {
      title: "Sổ kỷ niệm",
      compact: false,
      back: { href: "/", label: "Lớn lên" },
      action: <AddPill label="Thêm" aria-label="Thêm kỷ niệm" onClick={noop} />,
    },
  ],
  ["h5", { title: "Tiện ích", compact: false }],
  ["h8", { title: "Chăm sóc", compact: false }],
  ["h6", { title: "Lớn lên", compact: false, subtitle: "Bun · 3 tháng 14 ngày" }],
  [
    "h7",
    {
      title: "Nhật ký",
      compact: false,
      action: <BackfillButton onClick={noop} />,
    },
  ],
];
const COUNTS = [0, 3, 120];

function Headers() {
  return (
    <main className="flex flex-col gap-6 p-4">
      {HEADERS.map(([id, props]) => (
        <section key={id} className="flex flex-wrap items-start gap-4">
          {[375, 390].flatMap((width) =>
            COUNTS.map((count) => (
              <div
                key={`${width}-${count}`}
                id={`${id}-${width}-${count}`}
                className="flex shrink-0 flex-col px-4 outline outline-line"
                style={{ ...BOX, width }}
              >
                <PageHeaderView {...props} pill={({ short }) => <SyncPillView count={count} short={short} />} />
              </div>
            )),
          )}
        </section>
      ))}
    </main>
  );
}

// The eight scenes of the theme's family, each under the real header.
function Scenes() {
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {(["awake", "sleep"] as const).flatMap((pose) =>
        DAY_PERIODS.map((period) => (
          <div
            key={`${pose}-${period}`}
            id={`${pose}-${period}`}
            className="shrink-0 overflow-hidden outline outline-line"
            style={{ ...BOX, width: 390, height: 300 }}
          >
            <HomeFrame
              scene={<HomeScene pose={pose} period={period} show />}
              header={<HomeHeaderView name="Bun" greeting={greeting(period)} night={false} onToggleNight={noop} />}
              pill={<SyncPillView count={0} />}
            >
              <StatusCardView
                state={pose === "sleep" ? HERO.sleep : HERO.awake}
                now={NOW}
                who="Mẹ"
                pending={false}
                age="3 tháng 14 ngày"
                tiles={TILES}
              />
            </HomeFrame>
          </div>
        )),
      )}
    </main>
  );
}

// The scenes view once per theme, each in a frame that keeps its own theme.
function Themes() {
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {THEME_NAMES.map((theme) => (
        <iframe key={theme} id={`t-${theme}`} title={theme} src={`/fixture-c?v=scenes&theme=${theme}`} width={860} height={660} className="shrink-0 outline outline-line" />
      ))}
    </main>
  );
}

export default function Page() {
  // Read in the browser only: no Suspense boundary needed for this page.
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const theme = params.get("theme");
    setQ(params);
    if (!theme) return;
    // The app puts Ban đêm back after 21:00; keep the asked theme on this page.
    const html = document.documentElement;
    const hold = () => {
      if (html.dataset.theme !== theme) html.dataset.theme = theme;
    };
    hold();
    const observer = new MutationObserver(hold);
    observer.observe(html, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  if (!q) return null;
  const view = q.get("v") ?? "home";
  // &safe=34: the tab bar where an installed iPhone app has it (the page
  // cannot set env(safe-area-inset-bottom) itself).
  const safe = Number(q.get("safe") ?? 0);
  const css = safe > 0 ? `nav[aria-label="Điều hướng chính"]{bottom:${safe + 10}px!important}` : "";
  if (view === "frames") return <Frames q={q} />;
  if (view === "headers") return <Headers />;
  if (view === "scenes") return <Scenes />;
  if (view === "themes") return <Themes />;
  return (
    <>
      {css && <style>{css}</style>}
      <Home q={q} />
    </>
  );
}
```

Run: `mkdir -p app/fixture-c && kb_block tsx 1 > app/fixture-c/page.tsx && wc -l < app/fixture-c/page.tsx && bun run typecheck`
Expected: `334` (số dòng của tệp vừa lấy ra), rồi `tsc --noEmit` không in lỗi.

- [x] **Step 3: Đo màn đầu ở 390×844 và 375×812 (R31 (a), R21, R22, R25, R27, R28, R86–R88)**

Kết quả khi thực thi: Claude in Chrome không nối được (`list_connected_browsers` trả danh sách rỗng, rồi `tabs_context_mcp` báo "not connected"), nên dùng khung Browser của app: người dùng đã chọn khung đó trong phiên này và được báo trước khi bảo chạy plan C4. `bun run dev` ở cổng 3000; trang không có service worker và không có cache; cửa sổ 1680×1000. Cả ba lần chạy cho kết quả giống từng ký tự với `Expected` (so bằng script ngay trong trang: 0 chỗ khác). `room` của dòng `s=sleep`: 79,8 và 54,9, R31 (a) đạt. Ba số `titles at` của dòng `n=3` và `n=120` bằng đúng dòng không có viên (458.2 572.2 759.2 ở 390; 451.1 565.1 752.1 ở 375). Bảy theme: 14 dòng giống dòng Oải hương, `room` 79,8 và 54,9, `cut none`, `sideways false`. Cách nạp script: các khối `js` lấy bằng `kb_block`, đặt tạm ở `public/kb-c4-tmp/` (xóa ở Step 8) rồi nạp bằng `fetch` và `eval`; ba khối bắt đầu bằng `await (async () => {` thì bỏ chữ `await` đầu và `await` kết quả trả về, vì `eval` không nhận `await` ở ngoài cùng.

Chạy `bun run dev`. Mở `http://localhost:3000/fixture-c?v=frames` trong một cửa sổ rộng từ 860 px. Dán đoạn sau vào trang (nó chỉ định nghĩa hàm `kbHome`):

```js
// Run on /fixture-c?v=frames (add &sizes=… for other viewports). kbHome(cases)
// loads the fixture's home page into every frame once per case and measures it.
window.kbHome = async (cases) => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const load = async (frame, query) => {
    await new Promise((done) => {
      frame.onload = done;
      frame.src = `/fixture-c?v=home&${query}`;
    });
    const doc = frame.contentDocument;
    for (let i = 0; i < 100; i += 1) {
      const img = doc.querySelector("[data-scene] img");
      const drawn = query.includes("s=loading") || (img && img.complete && img.naturalWidth > 0);
      if (doc.querySelector("nav") && drawn) break;
      await sleep(50);
    }
    await sleep(250);
    return doc;
  };
  const measure = (doc) => {
    const win = doc.defaultView;
    const main = doc.querySelector("main").getBoundingClientRect();
    const scene = doc.querySelector("[data-scene]").getBoundingClientRect();
    const column = doc.querySelector("main > div:last-child");
    // The status card, or the block that stands for it while the page loads.
    const card = (doc.querySelector("[aria-busy] > div") ?? doc.querySelector("main section")).getBoundingClientRect();
    const first = column.firstElementChild.getBoundingClientRect();
    // Where the column starts, as a share of the scene's height (R22: 0.75).
    const start = Math.round(((first.top - scene.top) / scene.height) * 1000) / 1000;
    const out = [`scene ${r1(scene.width)}x${r1(scene.height)} from ${r1(scene.top)}`, `column from ${start}`, `card ${r1(card.width)}x${r1(card.height)}`];
    const section = (title) => [...doc.querySelectorAll("main section")].find((s) => s.querySelector("h2")?.textContent === title);
    const quick = section("Ghi nhanh");
    const timers = section("Bấm giờ");
    if (quick && timers) {
      const nav = doc.querySelector("nav").getBoundingClientRect();
      const labels = [...quick.querySelectorAll("button > span:last-child")].map((l) => l.getBoundingClientRect().bottom);
      // R31: from the bottom of the "Ghi nhanh" labels to the top of the tab bar.
      out.push(`room ${r1(nav.top - Math.max(...labels))}`);
      const row = timers.firstElementChild.getBoundingClientRect();
      const link = timers.querySelector("h2 + button");
      const box = link.getBoundingClientRect();
      // R25: the text button's hit area (its ::after), and how far it stays
      // from the block above it (the main button, or a timer's row).
      const hit = win.getComputedStyle(link, "::after");
      const above = timers.previousElementSibling.getBoundingClientRect().bottom;
      // Where the hit area lies over the last tile of the row, the text
      // button answers the touch; below it the tile does.
      const tile = timers.querySelector("div.grid > button:last-child span").getBoundingClientRect();
      const at = (dy) => doc.elementFromPoint(tile.left + tile.width / 2, tile.top + dy).closest("button").textContent;
      const reach = r1(box.bottom - parseFloat(hit.bottom) - tile.top);
      out.push(`"${link.textContent}" ${r1(box.width)}x${r1(box.height)} in a row of ${r1(row.height)}, hit area ${r1(box.height - parseFloat(hit.top) - parseFloat(hit.bottom))} high, ${r1(box.top + parseFloat(hit.top) - above)} under the block above and ${reach} over the tiles ("${at(reach - 2)}" then "${at(reach + 2)}")`);
      out.push(`titles at ${[...doc.querySelectorAll("main h2")].slice(0, 3).map((h) => r1(h.getBoundingClientRect().top)).join(" ")}`);
    }
    const pill = doc.querySelector('p[role="status"]');
    if (pill) {
      const box = pill.getBoundingClientRect();
      const header = doc.querySelector("header").getBoundingClientRect();
      out.push(`pill "${pill.textContent}" ${r1(box.width)}x${r1(box.height)} ${win.getComputedStyle(pill.parentElement).position}, top ${r1(box.top - main.top)}, ${r1(box.top - header.bottom)} under the buttons, right ${r1(main.right - 16 - box.right)}`);
    }
    const notice = doc.querySelector('p[role="alert"]');
    if (notice) out.push(`notice ${r1(notice.getBoundingClientRect().height)} high, first in the column ${notice === column.firstElementChild}`);
    // Text that does not fit its own box, and a page wider than its screen.
    const cut = [...doc.querySelectorAll("main *, nav *")].filter((el) => el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent);
    out.push(`cut ${cut.length ? cut.join("|") : "none"}`, `sideways ${doc.documentElement.scrollWidth > win.innerWidth}`);
    return out.join(", ");
  };
  const result = {};
  for (const query of cases) {
    result[query] = {};
    for (const frame of document.querySelectorAll("iframe")) {
      const doc = await load(frame, query);
      result[query][`${doc.defaultView.innerWidth}x${doc.defaultView.innerHeight}`] = measure(doc);
    }
  }
  return JSON.stringify(result, null, 1);
};
```

Rồi chạy:

```js
await kbHome(["s=sleep&p=toi&theme=lavender", "s=breast&p=toi&theme=lavender", "s=awake&p=trua&theme=lavender", "s=overdue&p=sang&theme=lavender", "s=two&p=toi&theme=lavender", "s=loading&p=chieu&theme=lavender"]);
```

Expected:

```json
{
 "s=sleep&p=toi&theme=lavender": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room 79.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 759.2, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room 54.9, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 451.1 565.1 752.1, cut none, sideways false"
 },
 "s=breast&p=toi&theme=lavender": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room 79.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 759.2, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room 54.9, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 451.1 565.1 752.1, cut none, sideways false"
 },
 "s=awake&p=trua&theme=lavender": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x193, room 85.8, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 452.2 566.2 753.2, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x193, room 60.9, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 445.1 559.1 746.1, cut none, sideways false"
 },
 "s=overdue&p=sang&theme=lavender": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x193, room 57.8, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 480.2 594.2 781.2, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x193, room 32.9, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 473.1 587.1 774.1, cut none, sideways false"
 },
 "s=two&p=toi&theme=lavender": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room -36.2, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 574.2 688.2 875.2, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room -61.1, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 567.1 681.1 868.1, cut none, sideways false"
 },
 "s=loading&p=chieu&theme=lavender": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, cut none, sideways false"
 }
}
```

Cách đọc. `scene … from 0`: khối tranh rộng bằng màn, cao 244/390 bề rộng, bắt đầu từ đỉnh màn (R21). `column from 0.751`: cột bắt đầu ở 75% chiều cao tranh (R22). `card`: thẻ trạng thái; cao 199 px khi có đồng hồ chạy, 193 px khi đang thức hoặc trễ cữ bú, và khối chờ của `HomeSkeleton` cũng 199 px (R27, R33; dòng `s=loading` còn cho thấy khối tranh giữ nguyên hình khi chưa có ảnh: R86). `room`: từ mép dưới của nhãn hàng "Ghi nhanh" tới mép trên của thanh tab. **R31 (a) đạt khi `room` của dòng `s=sleep` từ 20 trở lên ở cả hai cỡ** (đo được 79,8 và 54,9). Dòng `s=two` (hai đồng hồ cùng chạy: R87) có `room` âm: hàng "Ghi nhanh" nằm dưới màn đầu khi có thêm một `TimerRow`, đã ghi ở Spec Deviations. Nút chữ: cao 18 px trong hàng 18 px, vùng bấm 44 px; `0 under the block above` nghĩa là vùng bấm dừng đúng ở mép dưới của khối phía trên, không lấn lên nó; `8 over the tiles ("Quên dừng?" then "Nằm sấp")` nghĩa là 8 px cuối của vùng bấm nằm trên mép trên của hàng ô, ở đó nút chữ nhận lần chạm, và ngay dưới đó là ô (R25; xem Spec Deviations của plan C2). `cut none`, `sideways false`: không chữ nào tràn ô của nó, trang không cuộn ngang (§3.2).

Chạy tiếp, cho viên chờ đồng bộ và dòng Vitamin D:

```js
await kbHome(["s=sleep&p=toi&theme=lavender&n=3", "s=sleep&p=trua&theme=lavender&n=120", "s=sleep&p=toi&theme=lavender&n=3&drop=1", "s=sleep&p=toi&theme=lavender&d=1"]);
```

Expected:

```json
{
 "s=sleep&p=toi&theme=lavender&n=3": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room 79.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 759.2, pill \"3 mục chờ đồng bộ\" 165.2x32 absolute, top 68, 8 under the buttons, right 0, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room 54.9, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 451.1 565.1 752.1, pill \"3 mục chờ đồng bộ\" 165.2x32 absolute, top 68, 8 under the buttons, right 0, cut none, sideways false"
 },
 "s=sleep&p=trua&theme=lavender&n=120": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room 79.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 759.2, pill \"120 mục chờ đồng bộ\" 181.8x32 absolute, top 68, 8 under the buttons, right 0, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room 54.9, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 451.1 565.1 752.1, pill \"120 mục chờ đồng bộ\" 181.8x32 absolute, top 68, 8 under the buttons, right 0, cut none, sideways false"
 },
 "s=sleep&p=toi&theme=lavender&n=3&drop=1": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room 23.3, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 514.7 628.7 815.7, pill \"3 mục chờ đồng bộ\" 165.2x32 absolute, top 68, 8 under the buttons, right 0, notice 46.5 high, first in the column true, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room -1.6, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 507.6 621.6 808.6, pill \"3 mục chờ đồng bộ\" 165.2x32 absolute, top 68, 8 under the buttons, right 0, notice 46.5 high, first in the column true, cut none, sideways false"
 },
 "s=sleep&p=toi&theme=lavender&d=1": {
  "390x844": "scene 390x244 from 0, column from 0.751, card 358x199, room 79.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 699.2, cut none, sideways false",
  "375x812": "scene 375x234.6 from 0, column from 0.751, card 343x199, room 54.9, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 451.1 565.1 692.1, cut none, sideways false"
 }
}
```

Cách đọc. Viên là `absolute`, đỉnh cách đỉnh trang 68 px, cách ba nút tròn 8 px, sát mép phải của cột (`right 0`); "120 mục chờ đồng bộ" in đủ (R88). **Điều phải đúng (R28, M5): ba số sau `titles at` (đỉnh của ba tiêu đề "Bấm giờ", "Ghi nhanh", "24 giờ qua") của dòng `n=3` và `n=120` bằng đúng ba số của dòng `s=sleep` không có viên ở bước trên**: viên không đẩy khối nào. Dòng `drop=1`: câu đỏ nằm đầu cột và đẩy mọi thứ xuống đúng bằng chiều cao của nó cộng 10 px, như R28 cho phép. Dòng `d=1`: tiêu đề thứ ba lên 60 px vì nút "Ghi Vitamin D hôm nay" không còn; dòng "Vitamin D đã uống 08:10" nằm cuối mục "24 giờ qua" (nhìn ở Step 7).

Chạy tiếp, cho 7 theme:

```js
await kbHome(["light", "rose", "peach", "lavender", "sea", "dark", "night"].map((theme) => `s=sleep&p=toi&theme=${theme}`));
```

Expected: bảy khối, một khối cho mỗi theme (khóa `s=sleep&p=toi&theme=light`, rồi `rose`, `peach`, `lavender`, `sea`, `dark`, `night`); trong mỗi khối, hai dòng `390x844` và `375x812` giống từng ký tự hai dòng của khối `s=sleep&p=toi&theme=lavender` ở lần chạy đầu của bước này. Điều phải đúng: cả 14 dòng có `room` từ 20 trở lên, `cut none`, `sideways false`.

- [x] **Step 4: Đo ở cỡ của app cài ra màn hình chính (R31 (b))**

Kết quả khi thực thi: giống từng ký tự với `Expected` (0 chỗ khác). `room` của dòng `s=sleep`: 14,8 ở 390×797 và 9,4 ở 393×793, R31 (b) đạt; dòng `s=overdue`: −7,2 và −12,6.

Mở `http://localhost:3000/fixture-c?v=frames&sizes=390x797,393x793`, dán lại đoạn định nghĩa `kbHome` của Step 3 (`kb_block js 1`), rồi chạy:

```js
await kbHome(["s=sleep&p=toi&theme=lavender&safe=34", "s=breast&p=toi&theme=lavender&safe=34", "s=awake&p=trua&theme=lavender&safe=34", "s=overdue&p=sang&theme=lavender&safe=34"]);
```

Expected:

```json
{
 "s=sleep&p=toi&theme=lavender&safe=34": {
  "390x797": "scene 390x244 from 0, column from 0.751, card 358x199, room 14.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 759.2, cut none, sideways false",
  "393x793": "scene 393x245.9 from 0, column from 0.751, card 361x199, room 9.4, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 459.6 573.6 760.6, cut none, sideways false"
 },
 "s=breast&p=toi&theme=lavender&safe=34": {
  "390x797": "scene 390x244 from 0, column from 0.751, card 358x199, room 14.8, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 458.2 572.2 759.2, cut none, sideways false",
  "393x793": "scene 393x245.9 from 0, column from 0.751, card 361x199, room 9.4, \"Quên dừng?\" 103.5x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên dừng?\" then \"Nằm sấp\"), titles at 459.6 573.6 760.6, cut none, sideways false"
 },
 "s=awake&p=trua&theme=lavender&safe=34": {
  "390x797": "scene 390x244 from 0, column from 0.751, card 358x193, room 20.8, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 452.2 566.2 753.2, cut none, sideways false",
  "393x793": "scene 393x245.9 from 0, column from 0.751, card 361x193, room 15.4, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 453.6 567.6 754.6, cut none, sideways false"
 },
 "s=overdue&p=sang&theme=lavender&safe=34": {
  "390x797": "scene 390x244 from 0, column from 0.751, card 358x193, room -7.2, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 480.2 594.2 781.2, cut none, sideways false",
  "393x793": "scene 393x245.9 from 0, column from 0.751, card 361x193, room -12.6, \"Quên bấm?\" 98.3x18 in a row of 18, hit area 44 high, 0 under the block above and 8 over the tiles (\"Quên bấm?\" then \"Nằm sấp\"), titles at 481.6 595.6 782.6, cut none, sideways false"
 }
}
```

**R31 (b) đạt khi `room` của dòng `s=sleep` từ 8 trở lên ở cả hai cỡ** (đo được 14,8 ở 390×797, tức iPhone 12–14, và 9,4 ở 393×793, tức iPhone 15–16). Dòng `s=overdue` âm (−7,2 và −12,6): ở trạng thái "Trễ cữ bú" chữ nhãn vẫn bị thanh tab che, đã ghi ở Spec Deviations và trong M3 của spec.

- [x] **Step 5: Đo các kiểu phần đầu trang có viên (R29, R30, R88), và đầu, tay em bé trên 24 cảnh (R18 (c))**

Kết quả khi thực thi: phần đầu trang: 17 khóa giống từng ký tự với `Expected`; `sideways` false; không dòng nào có `CUT OR OVERFLOW`; ba chiều cao bằng nhau ở mọi dòng trừ `h2` (99/105/105 ở 375, 99/99/105 ở 390) và `h8` (49/49/90). Đầu và tay em bé: `{"head 72.1 to 174.4, hands down to 138.4, drawn at 0.9":12,"head 80.2 to 178, drawn at 1":12}`, đúng như `Expected`.

Mở `http://localhost:3000/fixture-c?v=headers&theme=lavender` (cửa sổ rộng từ 860 px) và chạy:

```js
// Run on /fixture-c?v=headers. Each header is drawn at 375 and 390 px with
// 0, 3 and 120 writes waiting; the pill must not make the header taller.
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const out = { sideways: document.documentElement.scrollWidth > innerWidth };
  for (const id of ["h1", "h2", "h3", "h4", "h5", "h6", "h7", "h8"])
    for (const width of [375, 390]) {
      const cells = [0, 3, 120].map((count) => {
        const box = document.getElementById(`${id}-${width}-${count}`);
        const header = box.querySelector("header");
        const pill = header.querySelector('p[role="status"]');
        const parts = [`${r1(header.getBoundingClientRect().height)} high`];
        if (pill) {
          const p = pill.getBoundingClientRect();
          const mid = (rect) => (rect.top + rect.bottom) / 2;
          parts.push(`"${pill.textContent}" ${r1(p.width)}x${r1(p.height)}`, `right ${r1(box.getBoundingClientRect().right - 16 - p.right)}`);
          const back = header.querySelector("a");
          const action = header.querySelector("h1 + div button");
          if (back) parts.push(`${r1(p.left - back.getBoundingClientRect().right)} from the back button, centres ${r1(mid(p) - mid(back.getBoundingClientRect()))} apart`);
          if (action) parts.push(`${r1(action.getBoundingClientRect().left - p.right)} left of the button, centres ${r1(mid(p) - mid(action.getBoundingClientRect()))} apart`);
        }
        const cut = [...header.querySelectorAll("*")].filter((el) => el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 1);
        if (cut.length || box.scrollWidth > box.clientWidth) parts.push("CUT OR OVERFLOW");
        return parts.join(", ");
      });
      out[`${id} ${width}`] = cells.join(" | ");
    }
  return JSON.stringify(out, null, 1);
})();
```

Expected:

```json
{
 "sideways": false,
 "h1 375": "99 high | 99 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 68.4 from the back button, centres 0 apart | 99 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 51.8 from the back button, centres 0 apart",
 "h1 390": "99 high | 99 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 83.4 from the back button, centres 0 apart | 99 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 66.8 from the back button, centres 0 apart",
 "h2 375": "99 high | 105 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 12 from the back button, centres 0 apart | 105 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 12 from the back button, centres 0 apart",
 "h2 390": "99 high | 99 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 21.8 from the back button, centres 0 apart | 105 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 12 from the back button, centres 0 apart",
 "h3 375": "99 high | 99 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 28.9 from the back button, centres 0 apart | 99 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 12.3 from the back button, centres 0 apart",
 "h3 390": "99 high | 99 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 43.9 from the back button, centres 0 apart | 99 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 27.3 from the back button, centres 0 apart",
 "h4 375": "102 high | 102 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 80.5 from the back button, centres 0 apart | 102 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 63.9 from the back button, centres 0 apart",
 "h4 390": "102 high | 102 high, \"3 mục chờ đồng bộ\" 165.2x32, right 0, 95.5 from the back button, centres 0 apart | 102 high, \"120 mục chờ đồng bộ\" 181.8x32, right 0, 78.9 from the back button, centres 0 apart",
 "h5 375": "49 high | 49 high, \"3 mục chờ đồng bộ\" 165.2x32, right 4 | 49 high, \"120 mục chờ đồng bộ\" 181.8x32, right 4",
 "h5 390": "49 high | 49 high, \"3 mục chờ đồng bộ\" 165.2x32, right 4 | 49 high, \"120 mục chờ đồng bộ\" 181.8x32, right 4",
 "h6 375": "75 high | 75 high, \"3 mục chờ đồng bộ\" 165.2x32, right 4 | 75 high, \"120 mục chờ đồng bộ\" 181.8x32, right 4",
 "h6 390": "75 high | 75 high, \"3 mục chờ đồng bộ\" 165.2x32, right 4 | 75 high, \"120 mục chờ đồng bộ\" 181.8x32, right 4",
 "h7 375": "52 high | 52 high, \"3\" 54.3x32, right 92.1, 8 left of the button, centres 0 apart | 52 high, \"120\" 70.9x32, right 92.1, 8 left of the button, centres 0 apart",
 "h7 390": "52 high | 52 high, \"3\" 54.3x32, right 92.1, 8 left of the button, centres 0 apart | 52 high, \"120\" 70.9x32, right 92.1, 8 left of the button, centres 0 apart",
 "h8 375": "49 high | 49 high, \"3 mục chờ đồng bộ\" 165.2x32, right 4 | 90 high, \"120 mục chờ đồng bộ\" 181.8x32, right 4",
 "h8 390": "49 high | 49 high, \"3 mục chờ đồng bộ\" 165.2x32, right 4 | 90 high, \"120 mục chờ đồng bộ\" 181.8x32, right 4"
}
```

Cách đọc. Mỗi dòng là một kiểu phần đầu trang ở một bề rộng, với 0, 3 rồi 120 mục chờ (cách nhau bằng `|`). `h1` nút quay lại "Hôm nay"; `h2` nhãn "Bệnh thường gặp" (nhãn của mốc D, chưa có trong mã); `h3` nhãn "Sửa câu trả lời" (mốc E); `h4` nút quay lại và nút "Thêm"; `h5` chỉ tiêu đề; `h6` tiêu đề và dòng phụ; `h7` tiêu đề và nút "Ghi bù"; `h8` tiêu đề "Chăm sóc" (tiêu đề của mốc D, chưa có trong mã). **Điều phải đúng: ở mỗi dòng, ba chiều cao (`… high`) bằng nhau, trừ hai dòng `h2` và hai dòng `h8`**: viên không làm phần đầu trang cao lên (R29, R30). Viên đầy đủ nằm sát phải (`right 0` cạnh nút quay lại, `right 4` trong hàng tiêu đề), tâm ngang tâm nút quay lại (`centres 0 apart`); cạnh nút "Ghi bù" nó ở dạng ngắn ("3", "120"), cách nút 8 px (R30, R88). Không dòng nào có chữ `CUT OR OVERFLOW`. Hai dòng `h2` cao 105 thay vì 99 khi có viên: nhãn "Bệnh thường gặp" xuống hai dòng. Hai dòng `h8` cao 90 thay vì 49 khi viên có ba chữ số: tiêu đề "Chăm sóc" xuống hai dòng. Cả hai là chữ của mốc D, chưa có trong mã; giới hạn này đã ghi ở Spec Deviations và Contracts của plan C3, để plan D quyết định.

Vẫn ở trang đó, chạy:

```js
// Run on any page of the fixture. Draws each of the 24 scene files at 390 px
// wide and measures the baby with the browser's own geometry: R18 (c).
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;left:0;top:0;width:390px;visibility:hidden";
  document.body.append(host);
  const out = {};
  for (const pose of ["awake", "sleep"])
    for (const period of ["sang", "trua", "chieu", "toi"])
      for (const family of ["light", "dark", "night"]) {
        const name = `${pose}-${period}-${family}`;
        host.innerHTML = await (await fetch(`/art/scenes/${name}.svg`)).text();
        const svg = host.querySelector("svg");
        svg.style.cssText = "display:block;width:390px;height:244px";
        const top = svg.getBoundingClientRect().top;
        const figure = svg.querySelector("#figure");
        // The head: the one group of the figure that is turned. Its face is
        // the circle around the group's own origin; its curl of hair is the
        // stroked path that starts left of that origin.
        const head = [...figure.querySelectorAll("g")].find((g) => (g.getAttribute("transform") ?? "").includes("rotate("));
        const face = head.querySelector('circle[cx="0"][cy="0"]');
        const matrix = face.getScreenCTM();
        const scale = Math.hypot(matrix.a, matrix.b);
        const y = (el, point) => point.matrixTransform(el.getScreenCTM()).y - top;
        const half = (el) => (Number(el.getAttribute("stroke-width")) / 2) * scale;
        const along = (path) => Array.from({ length: 21 }, (_, i) => y(path, path.getPointAtLength((path.getTotalLength() * i) / 20)));
        const curl = [...head.querySelectorAll('path[fill="none"]')].find((p) => p.getAttribute("d").startsWith("M-"));
        const headTop = Math.min(...along(curl)) - half(curl);
        const headBottom = y(face, new DOMPoint(0, 0)) + Number(face.getAttribute("r")) * scale;
        const hands = [...figure.querySelectorAll(':scope > path[fill="none"]')].map((arm) => along(arm)[20] + half(arm));
        const line = `head ${r1(headTop)} to ${r1(headBottom)}${hands.length ? `, hands down to ${r1(Math.max(...hands))}` : ""}, drawn at ${r1(scale)}`;
        (out[line] ??= []).push(name);
      }
  host.remove();
  return JSON.stringify(Object.fromEntries(Object.entries(out).map(([line, names]) => [line, names.length])));
})();
```

Expected: `{"head 72.1 to 174.4, hands down to 138.4, drawn at 0.9":12,"head 80.2 to 178, drawn at 1":12}`

Cách đọc: 12 cảnh thức có đầu em bé (kể cả lọn tóc) từ y = 72,1 tới 174,4 trên khung cao 244, hai bàn tay xuống tới 138,4, vẽ ở cỡ 0,9; 12 cảnh ngủ có đầu từ 80,2 tới 178,0, cỡ 1. Điều phải đúng (R18 (c), (e)): đầu nằm trong khoảng 64 tới 183, tay của bé thức không quá 183, cỡ của bé thức từ 0,8 tới 1 và của bé ngủ là 1.

- [x] **Step 6: Đo tương phản của lời chào và tên bé trên tranh, 7 theme (§3.2, T20)**

Kết quả khi thực thi: bảy dòng giống từng ký tự với `Expected` (0 chỗ khác); thấp nhất là lời chào 4,87 ở theme Ban đêm.

Mở `http://localhost:3000/fixture-c?v=themes`, chờ bảy khung vẽ xong, rồi chạy:

```js
// Run on /fixture-c?v=themes. In each theme's frame, reads the pixels of every
// scene under the greeting and under the baby's name, and gives the worst
// contrast of each with the scene it was found on.
await (async () => {
  const lum = ([r, g, b]) => {
    const f = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const out = {};
  for (const frame of document.querySelectorAll("iframe")) {
    const doc = frame.contentDocument;
    const win = doc.defaultView;
    // Any CSS colour as [r, g, b, alpha], by painting one pixel with it.
    const rgba = (css) => {
      const c = doc.createElement("canvas").getContext("2d");
      c.fillStyle = css;
      c.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = c.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const worst = { greeting: [99, ""], name: [99, ""] };
    let family = "";
    for (const box of doc.querySelectorAll('[id^="awake-"], [id^="sleep-"]')) {
      const img = box.querySelector("[data-scene] img");
      for (let i = 0; i < 100 && !(img && img.complete && img.naturalWidth > 0); i += 1) await new Promise((r) => setTimeout(r, 50));
      family = img.getAttribute("src").split("-").pop().replace(".svg", "");
      const at = img.getBoundingClientRect();
      const canvas = doc.createElement("canvas");
      canvas.width = Math.round(at.width);
      canvas.height = Math.round(at.height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const [greeting, name] = box.querySelectorAll("header a > span > span");
      for (const [key, el] of [["greeting", greeting], ["name", name]]) {
        const range = doc.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const [r, g, b, a] = rgba(win.getComputedStyle(el).color);
        const data = ctx.getImageData(Math.floor(text.left - at.left), Math.floor(text.top - at.top), Math.ceil(text.width), Math.ceil(text.height)).data;
        for (let i = 0; i < data.length; i += 4) {
          const under = [data[i], data[i + 1], data[i + 2]];
          const ink = [r * a + under[0] * (1 - a), g * a + under[1] * (1 - a), b * a + under[2] * (1 - a)];
          const found = Math.round(ratio(ink, under) * 100) / 100;
          if (found < worst[key][0]) worst[key] = [found, box.id];
        }
      }
    }
    out[doc.documentElement.dataset.theme] = `${family} scenes: greeting ${worst.greeting.join(" on ")}, name ${worst.name.join(" on ")}`;
  }
  return JSON.stringify(out, null, 1);
})();
```

Expected:

```json
{
 "light": "light scenes: greeting 5.53 on awake-toi, name 8.81 on awake-toi",
 "rose": "light scenes: greeting 5.53 on awake-toi, name 8.81 on awake-toi",
 "peach": "light scenes: greeting 5.48 on awake-toi, name 8.66 on awake-toi",
 "lavender": "light scenes: greeting 5.4 on awake-toi, name 8.6 on awake-toi",
 "sea": "light scenes: greeting 5.19 on awake-toi, name 8.24 on awake-toi",
 "dark": "dark scenes: greeting 6.52 on awake-chieu, name 7.61 on awake-sang",
 "night": "night scenes: greeting 4.87 on awake-sang, name 6.1 on awake-sang"
}
```

Cách đọc: với mỗi theme, tương phản thấp nhất của lời chào (chữ `ink` 80%) và của tên bé (`ink`) trên từng điểm ảnh của tranh nằm dưới chữ, qua tám cảnh của theme đó, kèm tên cảnh thấp nhất. Điều phải đúng: mọi con số từ 4,5 trở lên (thấp nhất đo được: lời chào 4,87 ở theme Ban đêm).

- [x] **Step 7: Nhìn ở cỡ điện thoại**

Kết quả khi thực thi: đã nhìn trên trang fixture của repo thật (khung Browser của app, cửa sổ 1680×1000, đã xóa `nextjs-portal`): cả tám dòng của bảng ở theme Oải hương, đúng như cột "Phải thấy"; dòng thứ hai thêm ở theme Ban đêm và Tối (chữ của viên đọc rõ trên lớp nền màu trang, không lẫn vào mặt trời); tám cảnh dưới header và thẻ thật ở theme Trắng, Tối và Ban đêm (xem bằng kiểu `v=scenes` của từng theme; ở `v=themes` chỉ nhìn phần đầu của khung Trắng và Hồng dịu); `v=headers&theme=lavender` đủ tám kiểu. Lần này không nhìn lại dòng đầu ở theme Trắng, Hồng dịu, Đào, Biển (đã có số đo bảy theme ở Step 3). Danh sách "Chưa nhìn được" ở dưới giữ nguyên. Bảy ảnh chụp giữ ở thư mục ghi chú của nhóm phiên (`moc-c4-…`).

Trong cửa sổ đang mở, vào `http://localhost:3000/fixture-c?v=frames&theme=lavender` (hai khung 390×844 và 375×812) và đổi tham số trên địa chỉ để xem từng dòng của bảng. Xóa phần tử `nextjs-portal` (huy hiệu của Next dev) khỏi trang và khỏi hai khung trước khi chụp, vì nó che góc trái của thanh tab.

| Địa chỉ thêm | Phải thấy |
| --- | --- |
| `&s=sleep&p=toi` | Tranh thấp, bé ngủ trên mây, trăng tròn đủ, không gì chạm lời chào "Chào buổi tối" và tên bé; thẻ "ĐANG NGỦ", "21p 30s", "Mẹ bấm lúc 20:54" đè lên một phần tư đáy tranh; nút "Bé dậy"; hàng "BẤM GIỜ" với nút chữ "Quên dừng?" có icon đồng hồ ở bên phải; hàng "GHI NHANH" đủ năm ô và năm nhãn, nằm trên thanh tab. Không còn nút "Quên dừng? Chọn số phút", không còn dòng Vitamin D trong thẻ |
| `&s=sleep&p=trua&n=3` | Viên "3 mục chờ đồng bộ" ngay dưới ba nút tròn, sát phải, đè lên tranh (che một phần mặt trời) trên một lớp nền màu trang; mọi thứ bên dưới đứng yên so với dòng trên. Xem thêm dòng này với `&theme=night` và `&theme=dark`: chữ của viên phải đọc rõ trên nền tối, không lẫn vào mặt trời |
| `&s=overdue&p=sang&n=120` | Thẻ viền vàng "TRỄ CỮ BÚ"; hai nút "Bú trái", "Bú phải" (có nhãn "Nên bú"); dòng "Lần trước: trái lúc 18:35"; không còn nút "Bé bú xong rồi, ghi sau"; nút chữ ghi "Quên bấm?"; viên "120 mục chờ đồng bộ" in đủ |
| `&s=two&p=toi` | Dưới nút "Bé dậy" có hàng "Nằm sấp · 12 phút · Ba" với nút "Quên dừng?" và "Dừng" của riêng nó; nút chữ bên "BẤM GIỜ" vẫn ghi "Quên dừng?" (R87) |
| `&s=loading&p=chieu` | Khối tranh trống giữ chỗ, các khối chờ xám; không nhảy bố cục so với trang đã tải (R86) |
| `&s=sleep&p=toi&n=3&drop=1` | Câu đỏ "Không lưu được: không còn quyền ghi." nằm đầu cột, dưới tranh; viên vẫn ở chỗ cũ |
| `&s=sleep&p=toi&d=1`, cuộn tới "24 GIỜ QUA" | Dòng "Vitamin D đã uống 08:10" là dòng cuối của mục, dưới dòng "Bình 180 ml · Tã bẩn 2", cùng kiểu chữ; không còn nút "Ghi Vitamin D hôm nay" |
| `v=frames&sizes=390x797,393x793&s=sleep&p=toi&safe=34` | Như dòng đầu, với thanh tab cao hơn; nhãn hàng "GHI NHANH" vẫn nằm trên thanh tab, sát hơn (khoảng 9 px ở khung 393) |

Rồi xem `http://localhost:3000/fixture-c?v=themes` (tám cảnh mỗi theme, dưới header và thẻ thật) và `http://localhost:3000/fixture-c?v=headers&theme=lavender`.

Đã thấy khi viết plan (khung Browser của app, trang fixture trên bản sao, cổng 3917, với trang fixture và các đoạn script lấy lại từ chính file này): mọi dòng của bảng ở theme Oải hương (dòng cuối chỉ xem nửa dưới của khung 393×793); dòng đầu thêm ở theme Trắng, Hồng dịu, Đào, Biển và Tối; dòng thứ hai thêm ở theme Tối và Ban đêm; trạng thái đang thức của cảnh buổi sáng ở theme Ban đêm; tám cảnh dưới header và thẻ ở theme Trắng, Tối và Ban đêm; các kiểu phần đầu trang ở Oải hương.

Chưa nhìn được trên trình duyệt, chỉ có test hoặc chỉ có fixture: trang Hôm nay thật với dữ liệu thật (M3, M5 của người dùng); lần mở đầu tiên sau khi triển khai, khi service worker cũ còn giữ tranh cũ (xem Spec Deviations); viên hiện rồi mất thật sự khi ghi một việc lúc mất mạng (fixture vẽ viên với con số cố định; hook đếm outbox chỉ có test); câu đỏ tự tắt sau 6 giây; nhánh tệp tranh lỗi của `HomeScene` (chỉ có test); bấm nút chữ để mở phiếu "Quên dừng?" và "Ghi sau" (fixture gắn hàm rỗng; nối dây có test ở `homescreen.test.tsx`); các trang thật có `PageHeader`; bản in; iPhone thật, Safari, iOS 16.3; máy rộng từ 414 px; trình đọc màn hình đọc viên.

- [x] **Step 8: Dọn trang fixture**

Kết quả khi thực thi: dev server đã dừng (cổng 3000 trống); ngoài lệnh của plan còn xóa `public/kb-c4-tmp` (thư mục tạm của cách nạp script ở Step 3); tsc sạch; `git status --short` chỉ còn file spec (` M`) và bốn file plan (`??`).

Dừng dev server, rồi:

Run: `rm -rf app/fixture-c .next/dev/types && bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status --short` chỉ còn file spec đang sửa (` M docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`) và bốn file plan (`??`), nếu chúng chưa được commit. (Phải xóa `.next/dev/types`: sau khi dev server đã phục vụ trang fixture, thư mục sinh tự động đó còn trỏ tới trang vừa xóa và làm `tsc` lẫn `bun run build` báo lỗi.)

---

### Task 2: M2 và câu hỏi trước khi lên `main` (spec R20)

**Files:**

- Không sửa mã. Ghi kết quả vào bốn file plan bằng script.

**Interfaces:**

- Consumes: nhánh đã qua Task 1; `_sheet.svg` của bộ sinh tranh.
- Produces: câu trả lời của người dùng về M2 và về việc gộp.

- [x] **Step 1: Cho người dùng xem ảnh ghép 24 cảnh (M2)**

Kết quả khi thực thi: lệnh in `49 files`, `app: 24 scenes, 42 icon files`, lệnh `diff` không in gì, rồi đường dẫn của ảnh; ảnh 1600 × 2564 px, giống từng byte ảnh đã xuất ở plan C1. Ngày 2026-12-25 đã gửi người dùng ảnh ghép cùng ba ảnh chụp trang fixture (tám cảnh theme Trắng dưới lời chào và thẻ thật; Hôm nay lúc bé ngủ ở 390 và 375 px; viên chờ đồng bộ ở theme Ban đêm) và hỏi về M2. Người dùng trả lời cùng ngày: "Đồng ý, gộp và push, commit luôn tài liệu". M2 đạt: họ đồng ý bộ 24 cảnh.

```bash
OUT="${TMPDIR:-/tmp}/kb-art-c1" && mkdir -p "$OUT" && (cd docs/blueprint/art-src && python3 -B build2.py "$OUT") \
  && diff -rq "$OUT/app/scenes" public/art/scenes && rsvg-convert -w 1600 -o "$OUT/24-canh.png" "$OUT/_sheet.svg" && echo "$OUT/24-canh.png"
```
Expected: `49 files`, `app: 24 scenes, 42 icon files`, lệnh `diff` không in gì (24 tệp bộ sinh vừa ghi ra giống hệt 24 tệp trong `public/art/scenes/`), rồi đường dẫn của ảnh `24-canh.png` (1600 × 2564 px; nửa trên là 24 cảnh: bốn cột sáng, trưa, chiều, tối; sáu hàng thức rồi ngủ cho 5 theme sáng, theme Tối, theme Ban đêm; nửa dưới là icon, không đổi).

Gửi ảnh đó cho người dùng, kèm ít nhất một ảnh chụp kiểu `v=themes` của Task 1 (cảnh nằm dưới lời chào và thẻ thật), và hỏi họ có đồng ý bộ tranh không. Đây là M2 của spec: không gộp mã của mốc C khi chưa có lời đồng ý này. Người dùng đã xem đúng bộ tranh này (cùng mã băm) ngày 2026-12-24 khi plan được viết và đã trả lời "Duyệt bộ tranh này" để viết plan; lần này là lời đồng ý trước khi gộp. Nếu họ muốn sửa tranh: dừng, không sửa tay tệp SVG; việc sửa bộ sinh cần một plan bổ sung.

Expected: câu trả lời về M2 được ghi lại vào file plan này (bằng script).

- [x] **Step 2: Dừng lại, hỏi người dùng**

Kết quả khi thực thi: ngày 2026-12-25 đã hỏi người dùng (gộp và push; commit bốn file plan và phần sửa spec), kèm lời nhắc M3, M5 và các điều đã biết. Người dùng trả lời cùng ngày: "Đồng ý, gộp và push, commit luôn tài liệu". Làm đúng ba việc đó: commit bốn file plan C1–C4 và phần sửa của spec vào nhánh `feat/kim-bun-ux-lan-2`; đưa `main` lên đầu nhánh (fast-forward, không đổi nhánh đang mở); push `main`. M3 và M5 chờ người dùng trên iPhone sau khi triển khai.

Không gộp, không push trước khi hỏi. Hỏi người dùng, một lần: (1) gộp nhánh `feat/kim-bun-ux-lan-2` vào `main` và push (push là triển khai) ngay sau mốc C, hay đợi các plan sau; (2) có commit bốn file plan C1–C4 và phần sửa của spec cùng lúc không. (3) Nhắc hai bước kiểm tay họ sẽ làm trên iPhone sau khi triển khai. M3: sau khi triển khai, mở app đã cài ra màn hình chính, để yên chừng nửa phút cho app tải bản mới ở nền (đọc từ `sw/sw.template.js`: bản mới chỉ thay bản cũ sau khi tải xong các trang và tranh; chưa đo mất bao lâu trên máy thật), đóng hẳn rồi mở lại một lần (lần mở đầu có thể còn hiện tranh cũ co nhỏ giữa khung mới, vì app còn giữ tệp tranh cũ cùng tên; nếu mở lại vẫn thấy tranh cũ thì đóng mở thêm một lần); rồi, lúc bé đang ngủ: không cuộn mà thấy đủ hàng "Bấm giờ" và hàng "Ghi nhanh" cùng nhãn; thanh giờ và pin vẫn lấy màu trời của tranh. M5: ghi một việc bất kỳ trên Hôm nay (ví dụ "Thay tã") rồi nhìn các nút: chúng không nhảy chỗ khi viên "1 mục chờ đồng bộ" hiện dưới ba nút tròn rồi mất; nếu ghi thử thì xóa bản ghi đó sau. (4) Báo các điều đã biết: ở trạng thái "Trễ cữ bú" chữ nhãn hàng "Ghi nhanh" vẫn bị thanh tab che khoảng 7–13 px trên máy rộng 390/393 px, và khi hai đồng hồ cùng chạy thì hàng "Ghi nhanh" nằm dưới màn đầu; chiều cao 797 và 793 px của màn hình app đã cài là số tính, chưa đo trên máy thật; nút chữ "Quên dừng?" ở theme Trắng và Hồng dịu có tương phản 4,3–4,6:1 trên đốm màu của nền (họ đã chọn giữ màu); vùng bấm 44 px của nút chữ đó lấy 8 px trên cùng của hai ô "Hút sữa" và "Nằm sấp" (chạm vào mép trên của hai ô này sẽ mở phiếu của nút chữ); trên Hôm nay viên chờ đồng bộ có nền màu trang, không trong suốt như ba nút tròn, để chữ đọc được trên tranh ở theme Tối và Ban đêm; nhãn quay lại "Bệnh thường gặp" và tiêu đề "Chăm sóc" của mốc D sẽ xuống hai dòng khi có viên (xem Contracts của plan C3), plan D sẽ xử lý.

Expected: câu trả lời của người dùng được ghi lại vào file plan này (bằng script), và chỉ làm đúng những việc họ đồng ý.
