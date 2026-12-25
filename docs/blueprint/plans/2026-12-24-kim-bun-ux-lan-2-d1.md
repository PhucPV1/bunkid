# Kim Bun — UX lần 2, plan D1: tab "Chăm sóc", trang Chăm sóc, Lớn lên bỏ mục "Khi bé ốm" Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Tab thứ tư của thanh tab ghi "Chăm sóc" (icon trái tim), và trang của nó gom mọi thứ ba mẹ cần khi bé ốm hoặc khó ngủ: mục "Khi bé ốm" (thẻ đỏ Khẩn cấp, rồi bốn ô Kiểm tra triệu chứng, Đợt ốm, Bệnh thường gặp, Báo cáo cho bác sĩ) và mục "Dỗ bé" (Ồn trắng, Nhạc, Bồng bế). Trang Lớn lên không còn mục "Khi bé ốm". Năm trang ốm sáng tab Chăm sóc.

**Architecture:** `lib/nav.ts` đổi nhãn và icon của tab thứ tư (khóa `tools` và địa chỉ `/tien-ich` giữ nguyên), có hai danh sách ô mới `CARE_SICK` và `CARE_SOOTHE` (kiểu `CareItem`: icon màu hoặc icon nét), và `activeTab` chuyển năm trang ốm sang tab `tools`. Tên của các tab thường trên thanh tab không còn được xuống dòng (`whitespace-nowrap` trong `TabBar.tsx`), vì "Chăm sóc" dài hơn "Tiện ích". `components/tools/CareTile.tsx` là ô mới (kính bo 24 px, cao từ 112 px); `ToolsScreen` vẽ hai mục, với thẻ Khẩn cấp chép nguyên từ `HealthScreen`. `HealthScreen` bỏ mục "Khi bé ốm". Ba thứ hết người dùng bị xóa: `HEALTH_SICK`, `TOOLS`, `NavCard` (cùng test của nó). Mỗi commit `feat` để lại cả bộ test xanh và app dùng được.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, đang bằng `main` @ `a6c3354` (mốc A, B, C đã ở đó). Baseline: `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`.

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; một khối có thể sửa, thêm hoặc xóa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d1.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `a6c3354`), đã áp đúng các patch của plan này theo thứ tự, lấy lại từ chính tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** Sáu patch không đụng API nào của Next ngoài `next/link`, thứ các component này đã dùng.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan D1–D4 chưa commit (`git status` thấy chúng là untracked). Chỉ commit chúng khi người dùng đồng ý (plan D4, Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan D4, Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R34, R37; phần `TABS` và `activeTab` của test T11 |
| Task 2 | R35; phần `ToolsScreen` của test T12 |
| Task 3 | R36; phần `HealthScreen` của test T12 |
| Plan D2 | R38, R40, R41, R89; test T11 (phần `backFor`) |
| Plan D3 | R39, R42, R43, R45, R46; test T12 (mười liên kết), T13 |
| Plan D4 | phần của T20 cho mốc D (trang Chăm sóc ở 375 và 390 px); chuẩn bị M6 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4) |
| Không ở mốc D | R47–R78, R81–R85, R90; T14–T19, T21; phần còn lại của T20; M7–M9: plan E, F. M1, M3, M4, M5 do người dùng làm trên iPhone, và cùng M6 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R35: dòng phụ của ô "Bệnh thường gặp" là `{n} bài` với `n` là số bài trong `content/conditions.vi.json` | Con số viết sẵn trong `lib/nav.ts` (`CONDITION_ARTICLES = 19`), và một test so nó với số bài của nội dung. Người dùng thấy đúng chữ "19 bài" | `lib/nav.ts` được thanh tab nạp ở mọi trang; đếm lúc chạy sẽ kéo 35 KB bài đọc vào trang Chăm sóc chỉ để in một con số. Thêm bài mà quên sửa số thì test đỏ (dòng "10 bài theo NHS" cũ sai chính vì không có test nào canh) | cách làm — assistant |
| R35: ô "Bệnh thường gặp" và "Báo cáo cho bác sĩ" mang "icon nét"; "icon 40 px" | Icon nét 20 px nằm trong một ô tròn 40 px nền `accent-tint`, nét màu `accent-text` (cùng kiểu ô cờ của thẻ mục tiêu chiều cao). Bản vẽ 3A vẽ ô vuông 36 px bo 12 px | R35 ghi icon 40 px mà không nói icon nét vẽ thế nào. Ô 40 px làm tên của hai ô cùng hàng bắt đầu cùng một độ cao với ô có icon màu; ô tròn là kiểu ô icon sẵn có của app | gap filled — assistant |
| R35: "tên 16 px đậm, dòng phụ 13 px" | Tên 16 px / 21 px đậm 700; dòng phụ 13 px / 18 px; đệm trong ô 14 px, các phần cách nhau 6 px: các số của bản vẽ 3A. Tên và dòng phụ dài thì xuống dòng, không cắt, và được cân dòng (`text-balance`: "Kiểm tra / triệu chứng" thay cho "Kiểm tra triệu / chứng"). Safari trước 17.5, trong đó có iOS 16.3, không cân mà chỉ xuống dòng: số dòng và chiều cao ô vẫn vậy (đã đo cả hai kiểu) | R35 không ghi chiều cao dòng, đệm, khoảng cách và cách xuống dòng | gap filled — assistant |
| R35 không nói khoảng cách giữa hai mục và giữa các ô | Hai mục cách nhau 22 px, tiêu đề mục tới nội dung và các ô với nhau 10 px, như trang Lớn lên. Bản vẽ 3A để hai mục cách nhau 14 px | Giữ nhịp sẵn có của các trang tab | gap filled — assistant |
| R30 (mốc C): viên "n mục chờ đồng bộ" nằm trong hàng tiêu đề, không chiếm chỗ | Không đổi gì. Đo trên trang fixture (plan D4, Step 5): ở 390 px tiêu đề "Chăm sóc" và viên vừa một dòng tới 99 mục chờ; từ 100 mục thì tiêu đề xuống hai dòng (phần đầu trang 49 → 90 px). Ở 375 px việc đó xảy ra từ 10 mục chờ. Không chữ nào bị cắt | Plan C3 để lại cho plan D quyết. Máy của nhà rộng 390/393 px (spec D41), nơi phải có từ 100 mục chờ mới gặp. Cách sửa đã cân nhắc: cho trang này dùng dạng ngắn của viên (chỉ đồng hồ và con số); làm vậy viên mất chữ "mục chờ đồng bộ" ở mọi lúc, trên mọi máy, để đổi lấy một trường hợp hiếm | giữ nguyên — assistant; báo người dùng ở plan D4 |
| R34: tab thứ tư chỉ đổi nhãn và icon | Liên kết của các tab thường có thêm `whitespace-nowrap`. Đo trên trang fixture (plan D4, Step 4): tên "Chăm sóc" rộng 49,4 px ("Hôm nay" 43,9; "Nhật ký" 38,6; "Lớn lên" 36,2). Khi ô đồng hồ của tab Hôm nay hiện ở máy 375 px và đồng hồ có hai chữ số phút ("21p 30s", tức phút 10 tới 59 của mọi lần bấm giờ), mỗi tab thường chỉ còn 47,8 px: không có lớp này, tên "Chăm sóc" rớt thành hai dòng (đã đo). Có lớp này, tab Chăm sóc rộng đúng bằng tên nó (49,4 px), hai tab kia 47 px (46,3 px khi đồng hồ quá 10 giờ), mọi tên ở một dòng và thanh không tràn. Ở 390 px các tab rộng từ 52,3 px. Hai trạng thái ngoài phạm vi đo, do người soát plan tính chứ chưa đo: đồng hồ bị quên quá 100 giờ ở 375 px (plan B đã ghi các tab thường còn 43,7 px ở đó; với lớp này hai tab kia còn khoảng 40,8 px), và máy hẹp hơn 375 px, nơi thanh có thể tràn thay cho việc tên rớt dòng | Người soát plan chỉ ra. Ô đồng hồ giữ `flex-[2.2]`, điều người dùng đã chọn ở mốc B. Khi tab Chăm sóc đang sáng ở trạng thái hẹp đó, tên nó chạm hai mép của nền sáng; không chữ nào bị cắt | gap filled — assistant; báo người dùng ở plan D4 |

## Contracts with Other Plans

**Consumes:** plan C3: `PageHeader` đặt viên chờ đồng bộ vào hàng tiêu đề khi không có nút quay lại. Đã có sẵn: `HEALTH_EMERGENCY`, `ArtIcon` với các tên `symptom`, `temp`, `noise`, `music`, `holding`; icon nét `hands`, `book`, `doc`, `phone`; lớp `glass`.

**Produces:**

- `lib/nav.ts`: `TABS[3]` là `{ key: "tools", href: "/tien-ich", label: "Chăm sóc", icon: "hands" }`. `CareItem = { label: string; href: string; detail: string; icon: { art: ArtIconName } | { line: IconName } }`; `CARE_SICK: CareItem[]` (4 ô), `CARE_SOOTHE: CareItem[]` (3 ô); `CONDITION_ARTICLES = 19`. `HEALTH_EMERGENCY` giữ tên và chữ. `HEALTH_SICK` và `TOOLS` không còn.
- `components/nav/TabBar.tsx`: liên kết của tab thường có `whitespace-nowrap`; ô đồng hồ không đổi.
- `activeTab`: `/khan-cap`, `/dot-om` (cả `/dot-om/chi-tiet`), `/trieu-chung`, `/benh-thuong-gap`, `/bao-cao`, `/on-trang`, `/nhac`, `/bong-be`, `/tien-ich` → `"tools"`; `/suc-khoe`, `/tang-truong` (cả `/tang-truong/chieu-cao`), `/tiem-chung`, `/phat-trien`, `/anh`, `/thong-ke` → `"health"`.
- `components/tools/CareTile.tsx`: `CareTile({ item }: { item: CareItem })`. `components/ui/NavCard.tsx` không còn.
- `ToolsScreen()` (không prop): tiêu đề "Chăm sóc", hai mục. `HealthScreen`: kết thúc bằng lưới bốn ô.
- Cho plan D2: nút quay lại của các màn chưa đổi (năm trang ốm vẫn ghi "Lớn lên", ba trang dỗ bé vẫn ghi "Tiện ích"); plan D2 đổi.
- Nhánh sau plan này: 6 commit trên `a6c3354`; `Test Files  246 passed (246)`, `Tests  2622 passed (2622)`.

---

### Task 1: Tab "Chăm sóc" và các trang sáng tab đó (spec R34, R37)

**Files:**

- Modify: `lib/nav.ts`, `components/nav/TabBar.tsx`
- Test: `lib/nav.test.ts`, `components/nav/tabbar.test.tsx`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `TABS` mới; `CareItem`, `CARE_SICK`, `CARE_SOOTHE`, `CONDITION_ARTICLES` (Task 2 dùng); `activeTab` mới. `HEALTH_SICK` và `TOOLS` vẫn còn sau task này (trang Lớn lên và trang của tab thứ tư còn dùng), Task 2 và Task 3 xóa.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `0`; tsc sạch; Test Files 246 passed (246), Tests 2615 passed (2615). Trước khi áp patch đã đọc `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md` (yêu cầu của `AGENTS.md`).

Run: `git branch --show-current && git log --oneline a6c3354..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `0`; `tsc --noEmit` không in lỗi; `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 2 tệp "Applied … cleanly").

`lib/nav.test.ts`: tab thứ tư là `{ key: "tools", href: "/tien-ich", label: "Chăm sóc", icon: "hands" }`; danh sách trang sáng tab Lớn lên chỉ còn năm trang (Tăng trưởng và bốn ô); test "Tiện ích lights up…" thành "Chăm sóc lights up…": trang `/tien-ich`, `/dot-om/chi-tiet`, thẻ Khẩn cấp, bốn ô "Khi bé ốm" và ba ô "Dỗ bé" đều sáng tab `tools`, theo đúng thứ tự địa chỉ của R35; `/khan-cap-cu` không sáng tab nào. Một khối mới "Chăm sóc tiles" ghi đủ chữ của bảy ô (R35) và canh con số bài: `CONDITION_ARTICLES` phải bằng số bài của `content/conditions.vi.json`. `tabbar.test.tsx`: icon thứ tư là `hands`, nhãn "Chăm sóc" (hai chỗ); và một khối mới: liên kết của mọi tab thường mang `whitespace-nowrap`, có hay không có ô đồng hồ, còn ô đồng hồ giữ hai dòng chữ không xuống dòng của riêng nó.

```diff
diff --git a/components/nav/tabbar.test.tsx b/components/nav/tabbar.test.tsx
index 07408b9..3aa9f9b 100644
--- a/components/nav/tabbar.test.tsx
+++ b/components/nav/tabbar.test.tsx
@@ -44,3 +44,3 @@ describe("TabBarView", () => {
     expect(html.match(/<a /g)).toHaveLength(4);
-    for (const name of ["home", "list", "sprout", "grid"] as const)
+    for (const name of ["home", "list", "sprout", "hands"] as const)
       expect(html).toContain(`d="${ICON_PATHS[name]}"`);
@@ -48,3 +48,3 @@ describe("TabBarView", () => {
     expect(html).toContain(">Lớn lên</a>");
-    expect(html).toContain(">Tiện ích</a>");
+    expect(html).toContain(">Chăm sóc</a>");
     expect(html).not.toContain("Sức khỏe");
@@ -184,3 +184,3 @@ describe("TabBarView timer tile", () => {
     expect(html).toContain(">Lớn lên</a>");
-    expect(html).toContain(">Tiện ích</a>");
+    expect(html).toContain(">Chăm sóc</a>");
     // Nothing stops the timer from here: the only button is "+".
@@ -315,2 +315,29 @@ describe("TabBarView timer tile", () => {
 
+// Spec 2026-12-24 (lần 2) R34: "Chăm sóc" is 10 px wider than "Tiện ích" was.
+// Beside the timer tile on a 375 px phone a tab is narrower than that name; a
+// name that may wrap then takes two lines, and one that may not keeps its tab
+// as wide as itself.
+describe("TabBarView tab names", () => {
+  const open = (anchor: string) => anchor.slice(0, anchor.indexOf(">"));
+
+  it("never wrap, with or without the timer tile", () => {
+    const plain = anchorsOf(
+      renderToStaticMarkup(<TabBarView current="tools" />),
+    );
+    expect(plain).toHaveLength(4);
+    for (const tab of plain) expect(open(tab)).toContain("whitespace-nowrap");
+    const [tile, ...rest] = anchorsOf(
+      renderToStaticMarkup(
+        <TabBarView current="tools" timer={{ log: row({}), more: 0 }} />,
+      ),
+    );
+    expect(rest).toHaveLength(3);
+    for (const tab of rest) expect(open(tab)).toContain("whitespace-nowrap");
+    expect(rest[2]).toContain(">Chăm sóc</a>");
+    // The tile's own two lines were already kept on one line each.
+    expect(open(tile)).not.toContain("whitespace-nowrap");
+    expect(tile.match(/whitespace-nowrap/g)).toHaveLength(2);
+  });
+});
+
 // Spec 2026-11-19 §4: the floating pill is gone, and so is the room it took.
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index ee2cd83..4976b57 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -1,2 +1,3 @@
 import { describe, expect, it } from "vitest";
+import { CONDITIONS } from "@/lib/content/conditions";
 import * as nav from "./nav";
@@ -4,8 +5,3 @@ import { activeTab, showsTabTimer, TABS } from "./nav";
 
-const HEALTH_PAGES = [
-  nav.HEALTH_EMERGENCY,
-  nav.HEALTH_GROWTH,
-  ...nav.HEALTH_TILES,
-  ...nav.HEALTH_SICK,
-];
+const HEALTH_PAGES = [nav.HEALTH_GROWTH, ...nav.HEALTH_TILES];
 
@@ -19,3 +15,4 @@ describe("nav", () => {
       { key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" },
-      { key: "tools", href: "/tien-ich", label: "Tiện ích", icon: "grid" },
+      // Spec 2026-12-24 (lần 2) R34: again a new name and icon only.
+      { key: "tools", href: "/tien-ich", label: "Chăm sóc", icon: "hands" },
     ]);
@@ -36,5 +33,2 @@ describe("nav", () => {
       "/tang-truong/chieu-cao",
-      // Spec 2026-11-26 §6.1: the list of illness episodes and one episode.
-      "/dot-om",
-      "/dot-om/chi-tiet",
       ...HEALTH_PAGES.map((item) => item.href),
@@ -43,3 +37,2 @@ describe("nav", () => {
     expect(HEALTH_PAGES.map((item) => item.href)).toEqual([
-      "/khan-cap",
       "/tang-truong",
@@ -49,6 +42,2 @@ describe("nav", () => {
       "/thong-ke",
-      "/dot-om",
-      "/trieu-chung",
-      "/benh-thuong-gap",
-      "/bao-cao",
     ]);
@@ -63,6 +52,19 @@ describe("nav", () => {
 
-  it("Tiện ích lights up on its page and its three sub-pages", () => {
-    for (const path of ["/tien-ich", ...nav.TOOLS.map((item) => item.href)])
+  // Spec 2026-12-24 (lần 2) R37: the five sick-day pages moved here from
+  // Lớn lên; the three soothing pages were here before.
+  it("Chăm sóc lights up on its page, the sick-day pages and the soothing pages", () => {
+    // What the Chăm sóc page links to (R35).
+    const pages = [
+      nav.HEALTH_EMERGENCY,
+      ...nav.CARE_SICK,
+      ...nav.CARE_SOOTHE,
+    ].map((item) => item.href);
+    for (const path of ["/tien-ich", "/dot-om/chi-tiet", ...pages])
       expect(activeTab(path), path).toBe("tools");
-    expect(nav.TOOLS.map((item) => item.href)).toEqual([
+    expect(pages).toEqual([
+      "/khan-cap",
+      "/trieu-chung",
+      "/dot-om",
+      "/benh-thuong-gap",
+      "/bao-cao",
       "/on-trang",
@@ -77,2 +79,3 @@ describe("nav", () => {
     expect(activeTab("/dot-om-cu")).toBeNull();
+    expect(activeTab("/khan-cap-cu")).toBeNull();
     expect(activeTab("/dang-nhap")).toBeNull();
@@ -223 +226,63 @@ describe("Lớn lên and Tiện ích items", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R35.
+describe("Chăm sóc tiles", () => {
+  it("Khi bé ốm: four tiles in order, two with an art icon and two with a line icon", () => {
+    expect(nav.CARE_SICK).toEqual([
+      {
+        label: "Kiểm tra triệu chứng",
+        href: "/trieu-chung",
+        detail: "Biết khi nào cần đi khám",
+        icon: { art: "symptom" },
+      },
+      {
+        label: "Đợt ốm",
+        href: "/dot-om",
+        detail: "Sốt, thuốc, triệu chứng theo ngày",
+        icon: { art: "temp" },
+      },
+      {
+        label: "Bệnh thường gặp",
+        href: "/benh-thuong-gap",
+        detail: `${nav.CONDITION_ARTICLES} bài`,
+        icon: { line: "book" },
+      },
+      {
+        label: "Báo cáo cho bác sĩ",
+        href: "/bao-cao",
+        detail: "In A4, 7 hoặc 14 ngày",
+        icon: { line: "doc" },
+      },
+    ]);
+  });
+
+  // The number is written in nav.ts, so the tab bar does not load the
+  // articles; this is what keeps it true.
+  it("the number of articles is the number the content holds", () => {
+    expect(nav.CONDITION_ARTICLES).toBe(CONDITIONS.articles.length);
+    expect(nav.CARE_SICK[2].detail).toBe("19 bài");
+  });
+
+  it("Dỗ bé: three tiles in order, each with its art icon", () => {
+    expect(nav.CARE_SOOTHE).toEqual([
+      {
+        label: "Ồn trắng",
+        href: "/on-trang",
+        detail: "Dễ ngủ",
+        icon: { art: "noise" },
+      },
+      {
+        label: "Nhạc",
+        href: "/nhac",
+        detail: "Ru ngủ",
+        icon: { art: "music" },
+      },
+      {
+        label: "Bồng bế",
+        href: "/bong-be",
+        detail: "Tư thế",
+        icon: { art: "holding" },
+      },
+    ]);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: tám dòng × đúng tám tên ở dưới, Test Files 2 failed (2), Tests 8 failed | 25 passed (33). Commit edfccdd.

Run: `bunx vitest run lib/nav.test.ts components/nav/tabbar.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: tám dòng `×` ("has four tabs with SVG icons", "Chăm sóc lights up on its page, the sick-day pages and the soothing pages", "Khi bé ốm: four tiles in order, two with an art icon and two with a line icon", "the number of articles is the number the content holds", "Dỗ bé: three tiles in order, each with its art icon", "is a floating glass pill with four icon tabs", "draws the Hôm nay tab as a wider tile with the timer's circle and clock", "never wrap, with or without the timer tile"), `Test Files  2 failed (2)`, `Tests  8 failed | 25 passed (33)`. Test "Lớn lên lights up…" đã xanh từ trước khi sửa mã: danh sách của nó giờ chỉ gồm các trang vẫn thuộc Lớn lên.

```bash
git add lib/nav.test.ts components/nav/tabbar.test.tsx
git commit -m "test(nav): the fourth tab is Chăm sóc; the sick-day pages light it up; its tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi tab, thêm hai danh sách ô, chuyển năm trang ốm sang tab `tools`, giữ tên tab trên một dòng (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (2 tệp).

`TABS`: nhãn "Chăm sóc", icon `hands` (R34; khóa và địa chỉ giữ nguyên theo D15). Thêm kiểu `CareItem`, hằng `CONDITION_ARTICLES`, hai danh sách `CARE_SICK` và `CARE_SOOTHE` với đúng chữ của R35. `HEALTH_PREFIXES` chỉ còn `/suc-khoe`, `/kham-pha`, `/cam-nang`, Tăng trưởng và bốn ô; `TOOLS_PREFIXES` gồm `/tien-ich`, thẻ Khẩn cấp và bảy ô (R37; `/dot-om/chi-tiet` đi theo tiền tố `/dot-om`). `HEALTH_SICK` và `TOOLS` chưa bị xóa. `TabBar.tsx`: lớp của liên kết tab thường có thêm `whitespace-nowrap` (xem Spec Deviations); ô đồng hồ không đổi.

```diff
diff --git a/components/nav/TabBar.tsx b/components/nav/TabBar.tsx
index 74fe320..6078b11 100644
--- a/components/nav/TabBar.tsx
+++ b/components/nav/TabBar.tsx
@@ -115,3 +115,5 @@ export function TabBarView({
                   className={cx(
-                    "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] leading-3 font-semibold",
+                    // whitespace-nowrap: the name keeps its tab as wide as
+                    // itself beside the timer tile ("Chăm sóc" at 375 px).
+                    "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] leading-3 font-semibold whitespace-nowrap",
                     active ? "bg-accent-tint text-accent-text" : "text-ink/80",
diff --git a/lib/nav.ts b/lib/nav.ts
index 14b1e09..8838f03 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -12,3 +12,4 @@ export const TABS: Tab[] = [
   { key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" },
-  { key: "tools", href: "/tien-ich", label: "Tiện ích", icon: "grid" },
+  // Spec 2026-12-24 (lần 2) R34: again only the name and the icon change.
+  { key: "tools", href: "/tien-ich", label: "Chăm sóc", icon: "hands" },
 ];
@@ -26,3 +27,4 @@ export type NavItem = {
 
-// Spec 2026-11-25 §3.4 and 2026-12-24 §5.4: the Lớn lên page.
+// Spec 2026-12-24 (lần 2) R35: the red card that opens "Khi bé ốm" on the
+// Chăm sóc page. It keeps the name and the words it had on the Lớn lên page.
 export const HEALTH_EMERGENCY = {
@@ -33,2 +35,3 @@ export const HEALTH_EMERGENCY = {
 
+// Spec 2026-11-25 §3.4 and 2026-12-24 §5.4: the Lớn lên page.
 export const HEALTH_GROWTH: NavItem = {
@@ -144,2 +147,59 @@ export const TOOLS: NavItem[] = [
 
+// Spec 2026-12-24 (lần 2) R35: a tile of the Chăm sóc page, with an art icon
+// or a line icon.
+export type CareItem = {
+  label: string;
+  href: string;
+  detail: string;
+  icon: { art: ArtIconName } | { line: IconName };
+};
+
+// The number of articles in content/conditions.vi.json. Written here so this
+// module, which the tab bar loads on every page, does not load the articles;
+// nav.test.ts fails when the two differ.
+export const CONDITION_ARTICLES = 19;
+
+export const CARE_SICK: CareItem[] = [
+  {
+    label: "Kiểm tra triệu chứng",
+    href: "/trieu-chung",
+    detail: "Biết khi nào cần đi khám",
+    icon: { art: "symptom" },
+  },
+  {
+    label: "Đợt ốm",
+    href: "/dot-om",
+    detail: "Sốt, thuốc, triệu chứng theo ngày",
+    icon: { art: "temp" },
+  },
+  {
+    label: "Bệnh thường gặp",
+    href: "/benh-thuong-gap",
+    detail: `${CONDITION_ARTICLES} bài`,
+    icon: { line: "book" },
+  },
+  {
+    label: "Báo cáo cho bác sĩ",
+    href: "/bao-cao",
+    detail: "In A4, 7 hoặc 14 ngày",
+    icon: { line: "doc" },
+  },
+];
+
+export const CARE_SOOTHE: CareItem[] = [
+  {
+    label: "Ồn trắng",
+    href: "/on-trang",
+    detail: "Dễ ngủ",
+    icon: { art: "noise" },
+  },
+  { label: "Nhạc", href: "/nhac", detail: "Ru ngủ", icon: { art: "music" } },
+  {
+    label: "Bồng bế",
+    href: "/bong-be",
+    detail: "Tư thế",
+    icon: { art: "holding" },
+  },
+];
+
 // Spec 2026-11-25 §3.1: the pages that light up the Lớn lên tab. /kham-pha
@@ -151,8 +211,13 @@ const HEALTH_PREFIXES = [
   "/cam-nang",
-  HEALTH_EMERGENCY.href,
   HEALTH_GROWTH.href,
-  ...[...HEALTH_TILES, ...HEALTH_SICK].map((item) => item.href),
+  ...HEALTH_TILES.map((item) => item.href),
 ];
 
-const TOOLS_PREFIXES = ["/tien-ich", ...TOOLS.map((item) => item.href)];
+// Spec 2026-12-24 (lần 2) R37: the sick-day pages light up Chăm sóc now;
+// /dot-om/chi-tiet does so through the /dot-om prefix.
+const TOOLS_PREFIXES = [
+  "/tien-ich",
+  HEALTH_EMERGENCY.href,
+  ...[...CARE_SICK, ...CARE_SOOTHE].map((item) => item.href),
+];
 
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2619 passed (2619); tsc sạch. Commit f72eaa0.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2619 passed (2619)`; `tsc --noEmit` không in lỗi.

```bash
git add lib/nav.ts components/nav/TabBar.tsx
git commit -m "feat(nav): the fourth tab is Chăm sóc; the sick-day pages light it up; its tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Sau commit này thanh tab đã ghi "Chăm sóc" và năm trang ốm đã sáng tab đó, nhưng trang của tab vẫn chỉ có ba thẻ cũ: Task 2 dựng trang.

---

### Task 2: Trang Chăm sóc (spec R35)

**Files:**

- Create: `components/tools/CareTile.tsx`, `components/tools/caretile.test.tsx`
- Modify: `components/tools/ToolsScreen.tsx`, `lib/nav.ts`
- Delete: `components/ui/NavCard.tsx`, `components/ui/navcard.test.tsx`
- Test: `components/tools/tools.test.tsx`, `components/tools/caretile.test.tsx`, `lib/nav.test.ts`

**Interfaces:**

- Consumes: `CareItem`, `CARE_SICK`, `CARE_SOOTHE` (Task 1); `HEALTH_EMERGENCY`.
- Produces: `CareTile({ item })`; `ToolsScreen()` với hai mục. `TOOLS` và `NavCard` không còn.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (4 tệp: một tệp mới, hai tệp sửa, một tệp xóa).

`caretile.test.tsx` (mới): ô là một liên kết kính `rounded-3xl` (24 px), `min-h-28` (112 px), đệm 14 px, tên 16/21 đậm rồi một dòng phụ 13/18 màu `muted`, cả hai có `text-balance`; icon màu vẽ ở 40 px, không có ô tròn; icon nét 20 px trong ô tròn 40 px `bg-accent-tint text-accent-text`; mỗi ô trong bảy ô vẽ đúng một icon, của chính nó. `tools.test.tsx` (viết lại): tiêu đề "Chăm sóc", không nút quay lại, không còn chữ "Tiện ích"; hai mục dưới hai tiêu đề 20/26, "Khi bé ốm" trước "Dỗ bé"; mục đầu mở bằng thẻ đỏ Khẩn cấp với đúng các lớp và chữ mà trang Lớn lên đang vẽ, rồi lưới hai cột bốn ô đúng thứ tự và chữ của R35, với `{n} bài` bằng số bài của nội dung; mục sau là lưới ba cột ba ô; năm icon màu ở 40 px; không liên kết nào tới trang của Lớn lên. `navcard.test.tsx` bị xóa cùng component của nó. `lib/nav.test.ts`: test về ba thẻ cũ thành test "danh sách `TOOLS` không còn".

```diff
diff --git a/components/tools/caretile.test.tsx b/components/tools/caretile.test.tsx
new file mode 100644
index 0000000..1865aca
--- /dev/null
+++ b/components/tools/caretile.test.tsx
@@ -0,0 +1,59 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import { artMark } from "@/components/ui/testTree";
+import { CARE_SICK, CARE_SOOTHE } from "@/lib/nav";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { CareTile } from "./CareTile";
+
+// text-balance: a name or a line that wraps does not leave one word alone.
+const NAME = "text-base leading-[21px] font-bold text-balance";
+const DETAIL = "text-[13px] leading-[18px] text-balance text-muted";
+const CHIP =
+  "flex size-10 items-center justify-center rounded-full bg-accent-tint text-accent-text";
+
+// Spec 2026-12-24 (lần 2) R35.
+describe("CareTile", () => {
+  it("is a glass link with 24 px corners, 112 px tall at least, the name over one muted line", () => {
+    const html = renderToStaticMarkup(<CareTile item={CARE_SICK[0]} />);
+    expect(html).toContain(
+      '<a class="glass flex min-h-28 flex-col items-start gap-1.5 rounded-3xl p-3.5 text-ink" href="/trieu-chung">',
+    );
+    expect(
+      html.endsWith(
+        `<span class="${NAME}">Kiểm tra triệu chứng</span><span class="${DETAIL}">Biết khi nào cần đi khám</span></a>`,
+      ),
+    ).toBe(true);
+  });
+
+  it("an art icon is drawn at 40 px, with no round chip", () => {
+    const html = renderToStaticMarkup(<CareTile item={CARE_SOOTHE[0]} />);
+    expect(html).toContain(
+      '<svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">',
+    );
+    expect(html).toContain(artMark("noise"));
+    expect(html).not.toContain("size-10");
+    expect(html.match(/<svg /g)).toHaveLength(1);
+  });
+
+  it("a line icon is 20 px in a 40 px round chip of the accent tint", () => {
+    const html = renderToStaticMarkup(<CareTile item={CARE_SICK[3]} />);
+    expect(html).toContain(
+      `<span class="${CHIP}"><svg width="20" height="20" viewBox="0 0 24 24"`,
+    );
+    expect(html).toContain(`d="${ICON_PATHS.doc}"`);
+    expect(html).not.toContain('viewBox="0 0 64 64"');
+    expect(html.match(/<svg /g)).toHaveLength(1);
+  });
+
+  it("each of the seven tiles draws one icon, its own", () => {
+    for (const item of [...CARE_SICK, ...CARE_SOOTHE]) {
+      const html = renderToStaticMarkup(<CareTile item={item} />);
+      expect(html.match(/<svg /g), item.label).toHaveLength(1);
+      expect(html, item.label).toContain(
+        "art" in item.icon
+          ? artMark(item.icon.art)
+          : `d="${ICON_PATHS[item.icon.line]}"`,
+      );
+    }
+  });
+});
diff --git a/components/tools/tools.test.tsx b/components/tools/tools.test.tsx
index 53ed366..2b7240f 100644
--- a/components/tools/tools.test.tsx
+++ b/components/tools/tools.test.tsx
@@ -3,3 +3,10 @@ import { describe, expect, it } from "vitest";
 import { artMark } from "@/components/ui/testTree";
-import { HEALTH_SICK, HEALTH_TILES, TOOLS } from "@/lib/nav";
+import { CONDITIONS } from "@/lib/content/conditions";
+import {
+  CARE_SICK,
+  CARE_SOOTHE,
+  HEALTH_EMERGENCY,
+  HEALTH_GROWTH,
+  HEALTH_TILES,
+} from "@/lib/nav";
 import { ICON_PATHS } from "@/lib/ui/icons";
@@ -7,8 +14,18 @@ import { ToolsScreen } from "./ToolsScreen";
 
-// Spec 2026-11-25 §3.5 and 2026-12-24 R33, R34.
+const TITLE = '<h2 class="mx-1 text-xl leading-[26px] font-bold text-ink">';
+
+// Spec 2026-12-24 (lần 2) R35: the Chăm sóc tab.
 describe("ToolsScreen", () => {
   const html = renderToStaticMarkup(<ToolsScreen />);
+  const sick = html.slice(html.indexOf(">Khi bé ốm<"), html.indexOf(">Dỗ bé<"));
+  const soothe = html.slice(html.indexOf(">Dỗ bé<"));
+  const inOrder = (part: string, hrefs: string[]) => {
+    const at = hrefs.map((href) => part.indexOf(`href="${href}"`));
+    expect(at.every((i) => i >= 0)).toBe(true);
+    expect([...at].sort((a, b) => a - b)).toEqual(at);
+  };
 
-  it("has the large title and no back link", () => {
-    expect(html).toContain(">Tiện ích</h1>");
+  it("has the large title Chăm sóc and no back link", () => {
+    expect(html).toContain(">Chăm sóc</h1>");
+    expect(html).not.toContain("Tiện ích");
     expect(html).not.toContain(ICON_PATHS.chevronLeft);
@@ -16,27 +33,74 @@ describe("ToolsScreen", () => {
 
-  it("is one two-column grid of three tall cards, in spec order", () => {
-    expect(html.match(/grid grid-cols-2 gap-2\.5/g)).toHaveLength(1);
-    expect(html.match(/min-h-32/g)).toHaveLength(3);
-    const order = TOOLS.map((item) => html.indexOf(`href="${item.href}"`));
-    expect(order.every((i) => i >= 0)).toBe(true);
-    expect([...order].sort((a, b) => a - b)).toEqual(order);
+  it("has two sections under 20 px titles: Khi bé ốm, then Dỗ bé", () => {
+    expect(html.match(/<h2 /g)).toHaveLength(2);
+    expect(html).toContain(`${TITLE}Khi bé ốm</h2>`);
+    expect(html).toContain(`${TITLE}Dỗ bé</h2>`);
+    expect(html.indexOf(">Khi bé ốm<")).toBeLessThan(html.indexOf(">Dỗ bé<"));
+    expect(
+      html.match(/<section class="flex flex-col gap-2\.5">/g),
+    ).toHaveLength(2);
   });
 
-  it("each card has its art icon, name and description, and no line icon", () => {
-    for (const item of TOOLS) {
-      expect(html).toContain(artMark(item.art!));
-      expect(html).not.toContain(`d="${ICON_PATHS[item.icon]}"`);
-      expect(html).toContain(`>${item.label}</span>`);
-      expect(html).toContain(`>${item.detail}</span>`);
+  it("Khi bé ốm opens with the red emergency card, as the Lớn lên page drew it", () => {
+    expect(sick).toContain(
+      '</h2><a class="flex items-center gap-3.5 rounded-[26px] border border-danger/30 bg-danger-soft/75 p-4 text-danger-ink backdrop-blur-xl" href="/khan-cap">',
+    );
+    expect(sick).toContain(
+      '<span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger">',
+    );
+    expect(sick).toContain(`d="${ICON_PATHS.phone}"`);
+    expect(sick).toContain(
+      `<span class="text-[17px] font-bold">${HEALTH_EMERGENCY.label}</span><span class="text-[13px]">${HEALTH_EMERGENCY.detail}</span>`,
+    );
+    expect(soothe).not.toContain('href="/khan-cap"');
+  });
+
+  it("Khi bé ốm: then a two-column grid of four tiles, in spec order", () => {
+    expect(sick).toContain('</a><div class="grid grid-cols-2 gap-2.5"><a ');
+    expect(sick.match(/min-h-28/g)).toHaveLength(4);
+    inOrder(sick, ["/khan-cap", ...CARE_SICK.map((item) => item.href)]);
+    for (const [label, detail] of [
+      ["Kiểm tra triệu chứng", "Biết khi nào cần đi khám"],
+      ["Đợt ốm", "Sốt, thuốc, triệu chứng theo ngày"],
+      ["Bệnh thường gặp", `${CONDITIONS.articles.length} bài`],
+      ["Báo cáo cho bác sĩ", "In A4, 7 hoặc 14 ngày"],
+    ]) {
+      expect(sick).toContain(`>${label}</span>`);
+      expect(sick).toContain(`>${detail}</span>`);
     }
+  });
+
+  it("Dỗ bé: a three-column grid of three tiles, in spec order", () => {
+    expect(soothe).toContain('</h2><div class="grid grid-cols-3 gap-2.5"><a ');
+    expect(soothe.match(/min-h-28/g)).toHaveLength(3);
+    inOrder(
+      soothe,
+      CARE_SOOTHE.map((item) => item.href),
+    );
+    for (const [label, detail] of [
+      ["Ồn trắng", "Dễ ngủ"],
+      ["Nhạc", "Ru ngủ"],
+      ["Bồng bế", "Tư thế"],
+    ]) {
+      expect(soothe).toContain(`>${label}</span>`);
+      expect(soothe).toContain(`>${detail}</span>`);
+    }
+  });
+
+  it("the icons: symptom and temp art, book and doc lines, then noise, music and holding art", () => {
+    for (const name of ["symptom", "temp"] as const)
+      expect(sick).toContain(artMark(name));
+    for (const name of ["book", "doc"] as const)
+      expect(sick).toContain(`d="${ICON_PATHS[name]}"`);
+    for (const name of ["noise", "music", "holding"] as const)
+      expect(soothe).toContain(artMark(name));
     expect(
-      html.match(/viewBox="0 0 64 64" width="44" height="44"/g),
-    ).toHaveLength(3);
+      html.match(/viewBox="0 0 64 64" width="40" height="40"/g),
+    ).toHaveLength(5);
   });
 
-  it("links none of the Lớn lên pages, the photos among them", () => {
-    for (const item of [...HEALTH_TILES, ...HEALTH_SICK])
+  it("links none of the Lớn lên pages", () => {
+    for (const item of [HEALTH_GROWTH, ...HEALTH_TILES])
       expect(html).not.toContain(`href="${item.href}"`);
-    expect(html).not.toContain('href="/anh"');
-    expect(html).not.toContain(">Ảnh<");
+    expect(html).not.toContain('href="/suc-khoe"');
   });
diff --git a/components/ui/navcard.test.tsx b/components/ui/navcard.test.tsx
deleted file mode 100644
index e594432..0000000
--- a/components/ui/navcard.test.tsx
+++ /dev/null
@@ -1,61 +0,0 @@
-import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
-import { type NavItem, TOOLS } from "@/lib/nav";
-import { ICON_PATHS } from "@/lib/ui/icons";
-import { NavCard } from "./NavCard";
-import { artMark } from "./testTree";
-
-const LINE = "line-clamp-2 text-[13px] leading-[18px]";
-const ROUND = "flex size-9 items-center justify-center rounded-full";
-// A card with a line icon: none of the app's own cards is one any more.
-const PLAIN: NavItem = {
-  label: "Ghi chú",
-  href: "/ghi-chu",
-  icon: "doc",
-  color: "cat-med",
-  detail: "Một dòng mô tả",
-};
-
-// Spec 2026-11-25 §3.5 and 2026-12-24 R34.
-describe("NavCard", () => {
-  it("is a glass link, 128 px tall at least, with the name and the description", () => {
-    const html = renderToStaticMarkup(<NavCard item={TOOLS[0]} />);
-    expect(html).toContain(
-      '<a class="glass flex min-h-32 flex-col gap-1.5 rounded-[26px] p-4 text-ink" href="/on-trang">',
-    );
-    expect(html).toContain('<span class="text-base font-bold">Ồn trắng</span>');
-    expect(html).toContain(
-      `<span class="${LINE} text-muted">Tiếng ồn đều giúp bé dễ ngủ</span>`,
-    );
-  });
-
-  it("an item with an art icon draws it at 44 px, with no tinted round icon", () => {
-    const html = renderToStaticMarkup(<NavCard item={TOOLS[0]} />);
-    expect(html).toContain(
-      '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">',
-    );
-    expect(html).toContain(artMark("noise"));
-    expect(html).not.toContain(ROUND);
-    expect(html).not.toContain("size-9");
-    expect(html).not.toContain(`d="${ICON_PATHS.wave}"`);
-  });
-
-  it("each card of Tiện ích draws its own art icon", () => {
-    for (const item of TOOLS) {
-      const html = renderToStaticMarkup(<NavCard item={item} />);
-      expect(html.match(/<svg /g), item.label).toHaveLength(1);
-      expect(html, item.label).toContain(artMark(item.art!));
-    }
-  });
-
-  it("an item without an art icon keeps the tinted round line icon", () => {
-    const html = renderToStaticMarkup(<NavCard item={PLAIN} />);
-    expect(html).toContain(`${ROUND} bg-cat-med/15 text-cat-med`);
-    expect(html).toContain(`d="${ICON_PATHS.doc}"`);
-    expect(html).not.toContain('viewBox="0 0 64 64"');
-    expect(html).toContain('<span class="text-base font-bold">Ghi chú</span>');
-    expect(html).toContain(
-      `<span class="${LINE} text-muted">Một dòng mô tả</span>`,
-    );
-  });
-});
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index 4976b57..9b1832c 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -206,20 +206,5 @@ describe("Lớn lên and Tiện ích items", () => {
 
-  // Spec 2026-12-24 R33, R34: no photos card; every card has its art icon.
-  it("Tiện ích: three cards with a one-line description and an art icon each", () => {
-    expect(nav.TOOLS.map(brief)).toEqual([
-      [
-        "Ồn trắng",
-        "/on-trang",
-        "wave",
-        "cat-sleep",
-        "Tiếng ồn đều giúp bé dễ ngủ",
-      ],
-      ["Nhạc", "/nhac", "music", "cat-feed", "Danh sách nhạc cho bé"],
-      ["Bồng bế", "/bong-be", "hands", "cat-tummy", "Tư thế bế, ợ hơi, cho bú"],
-    ]);
-    expect(nav.TOOLS.map((item) => item.art)).toEqual([
-      "noise",
-      "music",
-      "holding",
-    ]);
+  // Spec 2026-12-24 (lần 2) R35: the three cards became the Dỗ bé tiles.
+  it("the list of the old Tiện ích cards is gone", () => {
+    expect(Object.keys(nav)).not.toContain("TOOLS");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: bảy dòng × đúng bảy tên ở dưới, một dòng FAIL của `components/tools/caretile.test.tsx`, Test Files 3 failed (3), Tests 7 failed | 15 passed (22). Commit b61bc43.

Run: `bunx vitest run components/tools lib/nav.test.ts 2>&1 | grep -E "^ +×|FAIL .*\[|Test Files|^ +Tests "`
Expected: bảy dòng `×` ("the list of the old Tiện ích cards is gone", "has the large title Chăm sóc and no back link", "has two sections under 20 px titles: Khi bé ốm, then Dỗ bé", "Khi bé ốm opens with the red emergency card, as the Lớn lên page drew it", "Khi bé ốm: then a two-column grid of four tiles, in spec order", "Dỗ bé: a three-column grid of three tiles, in spec order", "the icons: symptom and temp art, book and doc lines, then noise, music and holding art"), một dòng `FAIL  components/tools/caretile.test.tsx [ components/tools/caretile.test.tsx ]` (tệp `CareTile.tsx` chưa có), `Test Files  3 failed (3)`, `Tests  7 failed | 15 passed (22)`.

```bash
git add -A components/tools components/ui/navcard.test.tsx lib/nav.test.ts
git commit -m "test(care): the Chăm sóc page has Khi bé ốm and Dỗ bé; its tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Dựng ô và trang (patch 4)**

Kết quả khi thực thi: patch 4 áp sạch (4 tệp: một tệp mới, hai tệp sửa, một tệp xóa).

`CareTile.tsx` (mới): một `Link` kính; icon màu qua `ArtIcon` cỡ 40, hoặc icon nét 20 px trong ô tròn 40 px. `ToolsScreen.tsx`: tiêu đề "Chăm sóc"; mục "Khi bé ốm" gồm thẻ Khẩn cấp (chép nguyên khối `Link` của `HealthScreen`, chữ lấy từ `HEALTH_EMERGENCY`) và lưới hai cột của `CARE_SICK`; mục "Dỗ bé" là lưới ba cột của `CARE_SOOTHE`. `NavCard.tsx` bị xóa; `TOOLS` bị xóa khỏi `lib/nav.ts`. Cho tới Task 3, thẻ Khẩn cấp có ở cả hai trang.

```diff
diff --git a/components/tools/CareTile.tsx b/components/tools/CareTile.tsx
new file mode 100644
index 0000000..b09380b
--- /dev/null
+++ b/components/tools/CareTile.tsx
@@ -0,0 +1,31 @@
+import Link from "next/link";
+import { ArtIcon } from "@/components/ui/ArtIcon";
+import { Icon } from "@/components/ui/Icon";
+import type { CareItem } from "@/lib/nav";
+
+// Spec 2026-12-24 (lần 2) R35: one tile of the Chăm sóc page. A line icon
+// sits in a round chip as large as an art icon, so the names of a row start
+// at the same height. A name or a line that wraps is balanced, so no word
+// stands alone (browsers without text-wrap: balance just wrap).
+export function CareTile({ item }: { item: CareItem }) {
+  return (
+    <Link
+      href={item.href}
+      className="glass flex min-h-28 flex-col items-start gap-1.5 rounded-3xl p-3.5 text-ink"
+    >
+      {"art" in item.icon ? (
+        <ArtIcon name={item.icon.art} size={40} />
+      ) : (
+        <span className="flex size-10 items-center justify-center rounded-full bg-accent-tint text-accent-text">
+          <Icon name={item.icon.line} size={20} strokeWidth={2.2} />
+        </span>
+      )}
+      <span className="text-base leading-[21px] font-bold text-balance">
+        {item.label}
+      </span>
+      <span className="text-[13px] leading-[18px] text-balance text-muted">
+        {item.detail}
+      </span>
+    </Link>
+  );
+}
diff --git a/components/tools/ToolsScreen.tsx b/components/tools/ToolsScreen.tsx
index 83ead8c..feef801 100644
--- a/components/tools/ToolsScreen.tsx
+++ b/components/tools/ToolsScreen.tsx
@@ -1,6 +1,17 @@
-import { NavCard } from "@/components/ui/NavCard";
+import Link from "next/link";
+import { Icon } from "@/components/ui/Icon";
 import { PageHeader } from "@/components/ui/PageHeader";
-import { TOOLS } from "@/lib/nav";
+import { CARE_SICK, CARE_SOOTHE, HEALTH_EMERGENCY } from "@/lib/nav";
+import { CareTile } from "./CareTile";
 
-// Spec 2026-11-25 §3.5: the Tiện ích tab.
+function SectionTitle({ children }: { children: string }) {
+  return (
+    <h2 className="mx-1 text-xl leading-[26px] font-bold text-ink">
+      {children}
+    </h2>
+  );
+}
+
+// Spec 2026-12-24 (lần 2) R35: the Chăm sóc tab. "Khi bé ốm" came from the
+// Lớn lên page, its red card unchanged; "Dỗ bé" is what the Tiện ích page had.
 export function ToolsScreen() {
@@ -8,8 +19,34 @@ export function ToolsScreen() {
     <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2">
-      <PageHeader title="Tiện ích" />
-      <div className="grid grid-cols-2 gap-2.5">
-        {TOOLS.map((item) => (
-          <NavCard key={item.href} item={item} />
-        ))}
-      </div>
+      <PageHeader title="Chăm sóc" />
+      <section className="flex flex-col gap-2.5">
+        <SectionTitle>Khi bé ốm</SectionTitle>
+        <Link
+          href={HEALTH_EMERGENCY.href}
+          className="flex items-center gap-3.5 rounded-[26px] border border-danger/30 bg-danger-soft/75 p-4 text-danger-ink backdrop-blur-xl"
+        >
+          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger">
+            <Icon name="phone" size={22} />
+          </span>
+          <span className="flex flex-1 flex-col gap-0.5">
+            <span className="text-[17px] font-bold">
+              {HEALTH_EMERGENCY.label}
+            </span>
+            <span className="text-[13px]">{HEALTH_EMERGENCY.detail}</span>
+          </span>
+          <Icon name="chevronRight" size={18} />
+        </Link>
+        <div className="grid grid-cols-2 gap-2.5">
+          {CARE_SICK.map((item) => (
+            <CareTile key={item.href} item={item} />
+          ))}
+        </div>
+      </section>
+      <section className="flex flex-col gap-2.5">
+        <SectionTitle>Dỗ bé</SectionTitle>
+        <div className="grid grid-cols-3 gap-2.5">
+          {CARE_SOOTHE.map((item) => (
+            <CareTile key={item.href} item={item} />
+          ))}
+        </div>
+      </section>
     </main>
diff --git a/components/ui/NavCard.tsx b/components/ui/NavCard.tsx
deleted file mode 100644
index bee12a4..0000000
--- a/components/ui/NavCard.tsx
+++ /dev/null
@@ -1,34 +0,0 @@
-import Link from "next/link";
-import type { NavItem } from "@/lib/nav";
-import { CATEGORY_CHIP } from "@/lib/ui/categories";
-import { cx } from "@/lib/ui/cx";
-import { ArtIcon } from "./ArtIcon";
-import { Icon } from "./Icon";
-
-// Spec 2026-11-25 §3.5: a card of the Tiện ích page. Spec 2026-12-24 R34: an
-// item with an art icon draws it, at 44 px, in place of the tinted round icon.
-export function NavCard({ item }: { item: NavItem }) {
-  return (
-    <Link
-      href={item.href}
-      className="glass flex min-h-32 flex-col gap-1.5 rounded-[26px] p-4 text-ink"
-    >
-      {item.art ? (
-        <ArtIcon name={item.art} size={44} />
-      ) : (
-        <span
-          className={cx(
-            "flex size-9 items-center justify-center rounded-full",
-            CATEGORY_CHIP[item.color],
-          )}
-        >
-          <Icon name={item.icon} size={18} strokeWidth={2.2} />
-        </span>
-      )}
-      <span className="text-base font-bold">{item.label}</span>
-      <span className="line-clamp-2 text-[13px] leading-[18px] text-muted">
-        {item.detail}
-      </span>
-    </Link>
-  );
-}
diff --git a/lib/nav.ts b/lib/nav.ts
index 8838f03..3f99a7a 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -119,30 +119,2 @@ export const HEALTH_SICK: NavItem[] = [
 
-// Spec 2026-11-25 §3.5: the Tiện ích page.
-export const TOOLS: NavItem[] = [
-  {
-    label: "Ồn trắng",
-    href: "/on-trang",
-    icon: "wave",
-    color: "cat-sleep",
-    detail: "Tiếng ồn đều giúp bé dễ ngủ",
-    art: "noise",
-  },
-  {
-    label: "Nhạc",
-    href: "/nhac",
-    icon: "music",
-    color: "cat-feed",
-    detail: "Danh sách nhạc cho bé",
-    art: "music",
-  },
-  {
-    label: "Bồng bế",
-    href: "/bong-be",
-    icon: "hands",
-    color: "cat-tummy",
-    detail: "Tư thế bế, ợ hơi, cho bú",
-    art: "holding",
-  },
-];
-
 // Spec 2026-12-24 (lần 2) R35: a tile of the Chăm sóc page, with an art icon
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2622 passed (2622); tsc sạch. Commit c52352e.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2622 passed (2622)` (một tệp test bị xóa, một tệp mới); `tsc --noEmit` không in lỗi.

```bash
git add -A components/tools components/ui/NavCard.tsx lib/nav.ts
git commit -m "feat(care): the Chăm sóc page has Khi bé ốm and Dỗ bé; its tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: Lớn lên bỏ mục "Khi bé ốm" (spec R36)

**Files:**

- Modify: `components/health/HealthScreen.tsx`, `lib/nav.ts`
- Test: `components/health/health.test.tsx`, `lib/nav.test.ts`

**Interfaces:**

- Consumes: trang Chăm sóc đã có thẻ Khẩn cấp và bốn ô (Task 2).
- Produces: `HealthScreen` kết thúc bằng lưới bốn ô; `HEALTH_SICK` không còn.

- [x] **Step 1: Viết test (patch 5)**

Kết quả khi thực thi: patch 5 áp sạch (2 tệp).

`health.test.tsx`: thứ tự khối của trang dừng ở "Thống kê"; một test mới: trang không có chữ "Khi bé ốm", không có `<h2>` nào khi không có mục "Cần chú ý", không liên kết tới chín trang của Chăm sóc, không còn thẻ đỏ và năm icon nét của mục cũ, và kết thúc ngay sau lưới bốn ô. Test "keeps the red emergency card" bị bỏ (thẻ đã sang trang Chăm sóc, Task 2 kiểm ở đó). `lib/nav.test.ts`: `HEALTH_SICK` không còn được xuất.

```diff
diff --git a/components/health/health.test.tsx b/components/health/health.test.tsx
index 0214ef6..2c35bb2 100644
--- a/components/health/health.test.tsx
+++ b/components/health/health.test.tsx
@@ -4,8 +4,3 @@ import { artMark } from "@/components/ui/testTree";
 import { MILESTONES as MILESTONE_CONTENT } from "@/lib/content/milestones";
-import {
-  HEALTH_EMERGENCY,
-  HEALTH_GROWTH,
-  HEALTH_SICK,
-  HEALTH_TILES,
-} from "@/lib/nav";
+import { HEALTH_GROWTH, HEALTH_TILES } from "@/lib/nav";
 import { statsFetchSince } from "@/lib/rules/dailyStats";
@@ -235,3 +230,3 @@ describe("HealthScreen", () => {
 
-  it("has no Theo dõi title: the growth card, the four tiles, then Khi bé ốm with its four rows", () => {
+  it("has no Theo dõi title: the growth card, then the four tiles", () => {
     const page = render();
@@ -244,8 +239,2 @@ describe("HealthScreen", () => {
       "Thống kê",
-      "Khi bé ốm",
-      "Khẩn cấp",
-      "Đợt ốm",
-      "Triệu chứng",
-      "Bệnh thường gặp",
-      "Báo cáo cho bác sĩ",
     ].map((t) => page.indexOf(`>${t}<`));
@@ -262,3 +251,3 @@ describe("HealthScreen", () => {
 
-  it("links every item, with art icons on the card and the tiles and line icons on the rows; none of the Tiện ích pages", () => {
+  it("links the card and the tiles, each with its art icon", () => {
     const page = render();
@@ -271,8 +260,26 @@ describe("HealthScreen", () => {
     ).toHaveLength(5);
-    for (const item of HEALTH_SICK) {
-      expect(page).toContain(`href="${item.href}"`);
-      expect(page).toContain(`d="${ICON_PATHS[item.icon]}"`);
-    }
-    for (const href of ["/tien-ich", "/on-trang", "/nhac", "/bong-be"])
-      expect(page).not.toContain(`href="${href}"`);
+  });
+
+  // Spec 2026-12-24 (lần 2) R36: "Khi bé ốm" moved to the Chăm sóc tab, the
+  // red emergency card with it. The page ends with the grid of tiles.
+  it("has no Khi bé ốm section and links none of the Chăm sóc pages", () => {
+    const page = render();
+    expect(page).not.toContain("Khi bé ốm");
+    expect(page).not.toContain("<h2");
+    for (const href of [
+      "/tien-ich",
+      "/khan-cap",
+      "/trieu-chung",
+      "/dot-om",
+      "/benh-thuong-gap",
+      "/bao-cao",
+      "/on-trang",
+      "/nhac",
+      "/bong-be",
+    ])
+      expect(page, href).not.toContain(`href="${href}"`);
+    expect(page).not.toContain("bg-danger-solid");
+    for (const name of ["phone", "calendar", "thermo", "book", "doc"] as const)
+      expect(page, name).not.toContain(`d="${ICON_PATHS[name]}"`);
+    expect(page.endsWith("</a></div></div></main>")).toBe(true);
   });
@@ -290,11 +297,2 @@ describe("HealthScreen", () => {
 
-  it("keeps the red emergency card", () => {
-    const page = render();
-    expect(link(page, HEALTH_EMERGENCY.href)).toContain(
-      HEALTH_EMERGENCY.detail,
-    );
-    expect(page).toContain("bg-danger-solid text-on-danger");
-    expect(page).toContain(`d="${ICON_PATHS.phone}"`);
-  });
-
   it("reads the growth, the vaccine doses, the milestone marks and the photos of this baby", () => {
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index 9b1832c..ddd3924 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -116,3 +116,3 @@ describe("Lớn lên and Tiện ích items", () => {
 
-  it("Lớn lên: the emergency card, the growth card and four sick-day rows", () => {
+  it("the emergency card and the growth card; the sick-day rows are gone", () => {
     expect(nav.HEALTH_EMERGENCY).toEqual({
@@ -132,39 +132,5 @@ describe("Lớn lên and Tiện ích items", () => {
     expect(Object.keys(nav)).not.toContain("HEALTH_STATS");
-    // No sick-day row has an art icon (spec 2026-12-24 Non-Goals: list rows).
-    expect(nav.HEALTH_SICK.map((item) => item.art)).toEqual([
-      undefined,
-      undefined,
-      undefined,
-      undefined,
-    ]);
-    expect(nav.HEALTH_SICK.map(brief)).toEqual([
-      [
-        "Đợt ốm",
-        "/dot-om",
-        "calendar",
-        "cat-temp",
-        "Gom sốt, thuốc, triệu chứng theo từng đợt",
-      ],
-      [
-        "Triệu chứng",
-        "/trieu-chung",
-        "thermo",
-        "cat-med",
-        "Hỏi từng bước, biết khi nào đi khám",
-      ],
-      [
-        "Bệnh thường gặp",
-        "/benh-thuong-gap",
-        "book",
-        "cat-feed",
-        "10 bài theo NHS",
-      ],
-      [
-        "Báo cáo cho bác sĩ",
-        "/bao-cao",
-        "doc",
-        "cat-temp",
-        "In A4 tóm tắt 14 ngày gần nhất",
-      ],
-    ]);
+    // Spec 2026-12-24 (lần 2) R36: the list of sick-day rows is deleted, and
+    // its three stale lines with it.
+    expect(Object.keys(nav)).not.toContain("HEALTH_SICK");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: hai dòng × đúng hai tên ở dưới, Test Files 2 failed (2), Tests 2 failed | 73 passed (75). Commit 68b122f.

Run: `bunx vitest run components/health/health.test.tsx lib/nav.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: hai dòng `×` ("the emergency card and the growth card; the sick-day rows are gone", "has no Khi bé ốm section and links none of the Chăm sóc pages"), `Test Files  2 failed (2)`, `Tests  2 failed | 73 passed (75)`.

```bash
git add components/health/health.test.tsx lib/nav.test.ts
git commit -m "test(health): Lớn lên has no Khi bé ốm section; the list of sick-day rows is gone" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Gỡ mục khỏi `HealthScreen`, xóa `HEALTH_SICK` (patch 6)**

Kết quả khi thực thi: patch 6 áp sạch (2 tệp).

`HealthScreen.tsx`: bỏ cả `<section>` "Khi bé ốm" (thẻ Khẩn cấp và danh sách bốn dòng) và hai tên không còn dùng trong `import`; phần còn lại của trang không đổi một dòng nào. `lib/nav.ts`: xóa `HEALTH_SICK`, và cùng nó ba chuỗi sai "10 bài theo NHS", "In A4 tóm tắt 14 ngày gần nhất", "Hỏi từng bước, biết khi nào đi khám".

```diff
diff --git a/components/health/HealthScreen.tsx b/components/health/HealthScreen.tsx
index 0729bd0..f5d8814 100644
--- a/components/health/HealthScreen.tsx
+++ b/components/health/HealthScreen.tsx
@@ -16,9 +16,3 @@ import { usePhotos } from "@/lib/data/photos";
 import { useVaccineDoses } from "@/lib/data/vaccines";
-import {
-  type GrowTileKey,
-  HEALTH_EMERGENCY,
-  HEALTH_GROWTH,
-  HEALTH_SICK,
-  HEALTH_TILES,
-} from "@/lib/nav";
+import { type GrowTileKey, HEALTH_GROWTH, HEALTH_TILES } from "@/lib/nav";
 import { type AttentionItem, attentionItems } from "@/lib/rules/attention";
@@ -296,33 +290,2 @@ export function HealthScreen({ baby }: { baby: Baby }) {
       </div>
-
-      <section className="flex flex-col gap-2.5">
-        <SectionTitle>Khi bé ốm</SectionTitle>
-        <Link
-          href={HEALTH_EMERGENCY.href}
-          className="flex items-center gap-3.5 rounded-[26px] border border-danger/30 bg-danger-soft/75 p-4 text-danger-ink backdrop-blur-xl"
-        >
-          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger">
-            <Icon name="phone" size={22} />
-          </span>
-          <span className="flex flex-1 flex-col gap-0.5">
-            <span className="text-[17px] font-bold">
-              {HEALTH_EMERGENCY.label}
-            </span>
-            <span className="text-[13px]">{HEALTH_EMERGENCY.detail}</span>
-          </span>
-          <Icon name="chevronRight" size={18} />
-        </Link>
-        <ListGroup>
-          {HEALTH_SICK.map((item) => (
-            <ListRow
-              key={item.href}
-              label={item.label}
-              detail={item.detail}
-              icon={item.icon}
-              iconColor={item.color}
-              href={item.href}
-            />
-          ))}
-        </ListGroup>
-      </section>
     </main>
diff --git a/lib/nav.ts b/lib/nav.ts
index 3f99a7a..221aa6a 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -86,35 +86,2 @@ export const HEALTH_TILES: GrowTileItem[] = [
 
-export const HEALTH_SICK: NavItem[] = [
-  // Spec 2026-11-26 §6.1: first of "Khi bé ốm". /dot-om/chi-tiet lights the
-  // Lớn lên tab through this prefix.
-  {
-    label: "Đợt ốm",
-    href: "/dot-om",
-    icon: "calendar",
-    color: "cat-temp",
-    detail: "Gom sốt, thuốc, triệu chứng theo từng đợt",
-  },
-  {
-    label: "Triệu chứng",
-    href: "/trieu-chung",
-    icon: "thermo",
-    color: "cat-med",
-    detail: "Hỏi từng bước, biết khi nào đi khám",
-  },
-  {
-    label: "Bệnh thường gặp",
-    href: "/benh-thuong-gap",
-    icon: "book",
-    color: "cat-feed",
-    detail: "10 bài theo NHS",
-  },
-  {
-    label: "Báo cáo cho bác sĩ",
-    href: "/bao-cao",
-    icon: "doc",
-    color: "cat-temp",
-    detail: "In A4 tóm tắt 14 ngày gần nhất",
-  },
-];
-
 // Spec 2026-12-24 (lần 2) R35: a tile of the Chăm sóc page, with an art icon
```

- [x] **Step 4: Chạy để thấy test xanh, và kiểm cuối plan D1**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2622 passed (2622); tsc sạch; `5`; `0`. Commit 6ef9012 (commit thứ sáu trên `a6c3354`). Thực thi ngày 2026-12-25 theo lời giao "Thực thi plan D1"; chưa push, chưa đụng `main`; bốn file plan D1–D4 vẫn untracked.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck; git log --oneline a6c3354..HEAD | wc -l; grep -rnE "HEALTH_SICK|NavCard|10 bài theo NHS|In A4 tóm tắt 14 ngày|Hỏi từng bước, biết khi nào" app components lib content | grep -v "lib/nav.test.ts" | wc -l`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2622 passed (2622)`; `tsc --noEmit` không in lỗi; `5` (commit `feat` của task này chưa tạo); `0` (không còn chỗ nào nhắc tới các tên và chuỗi đã xóa, ngoài chính test canh việc đó).

```bash
git add components/health/HealthScreen.tsx lib/nav.ts
git commit -m "feat(health): Lớn lên has no Khi bé ốm section; the list of sick-day rows is gone" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Sau plan này tab và trang Chăm sóc đã đủ. Nút quay lại của tám trang dưới Chăm sóc vẫn ghi tên cũ ("Lớn lên", "Tiện ích"): plan D2 sửa. Không push (xem Ghi chú khi thực thi).
