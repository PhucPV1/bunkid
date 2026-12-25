# Kim Bun — UX lần 2, plan D2: nút quay lại theo nơi vừa đến (`backFor` và các trang đọc `tu`) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Tám trang dưới tab Chăm sóc (Khẩn cấp, Đợt ốm, Kiểm tra triệu chứng, Bệnh thường gặp, Báo cáo cho bác sĩ, Ồn trắng, Nhạc, Bồng bế) có nút quay lại "Chăm sóc". Bảy trang mà một liên kết có tham số `tu` mở tới (Khẩn cấp, Kiểm tra triệu chứng, Thống kê, trang một đợt ốm, Báo cáo, Chiều cao, Cài Kim Bun) đọc `tu` trên địa chỉ và ghi nút quay lại theo đúng nơi người dùng vừa rời; địa chỉ không có `tu`, hoặc có `tu` lạ, thì dùng nút mặc định. Tab đang sáng không đổi theo `tu`. (Mười liên kết gắn `tu` là việc của plan D3; cho tới lúc đó mọi trang hiện nút mặc định.)

**Architecture:** Một hàm thuần `backFor(page, params)` trong `lib/nav.ts` với hai bảng: nút mặc định của 12 trang, và các giá trị `tu` mà từng trang nhận. `tu` chỉ dùng để chọn một dòng của bảng, không bao giờ thành địa chỉ; `dot` chỉ được mã hóa rồi đặt làm giá trị `id`. `components/nav/BackFromAddress.tsx` đọc địa chỉ bằng `useSearchParams` trong một ranh giới `Suspense` và đưa nút quay lại cho trang; bốn trang sau cổng đăng nhập chưa đọc địa chỉ (`/khan-cap`, `/trieu-chung`, `/thong-ke`, `/tang-truong/chieu-cao`) dùng nó, `InstallGuide` tự bọc mình, còn `EpisodeDetailPage` và `ReportPage` (đã đọc địa chỉ sẵn) gọi thẳng `backFor`. Bảy màn nhận prop `back?: Back` với giá trị mặc định `backFor(<trang>)`; năm màn có nút cố định gọi `backFor(<trang>)` ngay trong màn.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan D1 (6 commit trên `main` @ `a6c3354`). Baseline: `Test Files  246 passed (246)`, `Tests  2622 passed (2622)`.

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; một khối có thể sửa hoặc thêm nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `a6c3354`), đã áp đúng các patch của plan D1 rồi plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** Patch 4 gọi `useSearchParams` (`next/navigation`) trong một ranh giới `Suspense`. Hướng dẫn phải đọc trước khi áp (đã đọc khi viết plan): `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`, mục "Prerendering". Điều rút ra: một trang prerender gọi `useSearchParams` ngoài `Suspense` thì `next build` hỏng (lỗi "Missing Suspense boundary with useSearchParams"), còn `next dev` không báo gì; HTML tĩnh của trang chứa phần `fallback`, phần còn lại vẽ trong trình duyệt. `EpisodeDetailPage.tsx` và `ReportPage.tsx` đã làm đúng kiểu này. Vì không test nào thấy được việc thiếu `Suspense`, Task 2 kết thúc bằng `bun run build`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan D1–D4 chưa commit (`git status` thấy chúng là untracked). Chỉ commit chúng khi người dùng đồng ý (plan D4, Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan D4, Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R41, R89; phần `backFor` của test T11 (mọi dòng của R38 và R39, `tu` lạ, thiếu `dot`) |
| Task 2 | R38, R40 |
| Plan D1 | R34, R35, R36, R37; phần `TABS`, `activeTab` của T11; phần `ToolsScreen`, `HealthScreen` của T12 |
| Plan D3 | R39, R42, R43, R45, R46; test T12 (mười liên kết), T13 |
| Plan D4 | phần của T20 cho mốc D; chuẩn bị M6 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4) |
| Không ở mốc D | R47–R78, R81–R85, R90; T14–T19, T21; phần còn lại của T20; M7–M9: plan E, F. M1, M3, M4, M5 do người dùng làm trên iPhone, và cùng M6 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R40: `backFor(pathname, params)` trả nút quay lại; "với các trang khác là nút quay lại đang có trong mã" | `backFor(page, params?)`: `page` là một trong 12 trang có tên (kiểu `BackPage`: tám trang của R38, `/dot-om/chi-tiet`, và ba trang ngoài R38 mà một liên kết của R39 mở tới: `/thong-ke`, `/tang-truong/chieu-cao`, `/cai-app`). Các trang khác của app không gọi `backFor`; nút quay lại của chúng vẫn viết ngay trong màn như hiện tại | Chỉ 12 trang đó cần bảng; gom nút quay lại của mọi trang còn lại về một chỗ là việc spec không yêu cầu | cách làm — assistant |
| R40: "`tu=dot-om` mà thiếu `dot`" | `dot` có mặt nhưng rỗng (`tu=dot-om&dot=`) cũng coi là thiếu: "Đợt ốm" → `/dot-om` | Một `id` rỗng chỉ dẫn tới trang "Không tìm thấy đợt ốm này" | gap filled — assistant |
| R39, dòng cuối: `/cai-app?tu=cai-dat` | Trang `/cai-app` không có cổng đăng nhập, nên phần `fallback` của `Suspense` là chính trang hướng dẫn với nút quay lại mặc định ("Quay lại" → `/`): HTML tĩnh của trang vẫn có đủ nội dung như hiện tại. Bốn trang sau cổng dùng `GateLoading` làm `fallback`, đúng thứ cổng đăng nhập đang vẽ trong lúc chờ | Spec không nói HTML tĩnh chứa gì | gap filled — assistant |
| R29 (mốc C): viên "n mục chờ đồng bộ" nằm cùng hàng với nút quay lại, không chiếm chỗ | Không đổi gì. Với nhãn "Bệnh thường gặp" (171 px; chỉ có ở trang Kiểm tra triệu chứng mở từ trang Bệnh thường gặp), plan C4 đã đo: ở 375 px, khi có mục chờ, nhãn xuống hai dòng và phần đầu trang cao thêm 6 px (99 → 105); ở 390 px chỉ khi con số có ba chữ số. Không chữ nào bị cắt | Plan C3 để lại cho plan D quyết. Máy của nhà rộng 390/393 px (spec D41), nơi việc này chỉ xảy ra từ 100 mục chờ; đổi cách vẽ viên vì một nhãn ở một bề rộng không phải của nhà là không đáng | giữ nguyên — assistant; báo người dùng ở plan D4 |

## Contracts with Other Plans

**Consumes:** plan D1: `activeTab` đã chuyển năm trang ốm sang tab `tools`; trang Chăm sóc đã có. Plan C3: `PageHeaderView` vẽ nút quay lại trong hàng `flex items-center justify-between gap-3`. Đã có sẵn: `GateLoading`, `AuthGate`, `EpisodeDetailPage`, `ReportPage`.

**Produces:**

- `lib/nav.ts`: `Back = { href: string; label: string }`; `BackPage` (12 địa chỉ: `/khan-cap`, `/dot-om`, `/trieu-chung`, `/benh-thuong-gap`, `/bao-cao`, `/on-trang`, `/nhac`, `/bong-be`, `/dot-om/chi-tiet`, `/thong-ke`, `/tang-truong/chieu-cao`, `/cai-app`); `backFor(page: BackPage, params?: { get(name: string): string | null } | null): Back`.
- Các giá trị `tu` mà `backFor` nhận, đúng bảng R39 (plan D3 gắn chúng vào liên kết): `/khan-cap`: `hom-nay`; `/trieu-chung`: `hom-nay`, `dot-om` (kèm `dot`), `benh`; `/thong-ke`: `hom-nay`; `/dot-om/chi-tiet`: `hom-nay`; `/bao-cao`: `dot-om` (kèm `dot`), `tang-truong`; `/tang-truong/chieu-cao`: `lon-len`; `/cai-app`: `cai-dat`.
- `components/nav/BackFromAddress.tsx`: `BackFromAddress({ page, fallback?, children })` với `children: (back: Back) => ReactNode`.
- Prop `back?: Back` trên `EmergencyScreen`, `TriageScreen`, `StatsScreen`, `HeightScreen`, `EpisodeScreen`, `ReportScreen`, `InstallGuideView`; không truyền thì là `backFor(<trang của màn>)`.
- Cho plan E: `TriageScreen({ baby, back })`; trang `/trieu-chung` lấy `back` từ `BackFromAddress page="/trieu-chung"`. Dạng nút quay lại có `onClick` (R62) chưa có: plan E thêm.
- Nhánh sau plan này: 10 commit trên `a6c3354`; `Test Files  248 passed (248)`, `Tests  2655 passed (2655)`; `bun run build` thoát 0.

---

### Task 1: Hàm `backFor` (spec R41, R89; bảng của R38, R39; luật của R40)

**Files:**

- Modify: `lib/nav.ts`
- Test: `lib/nav.test.ts`

**Interfaces:**

- Consumes: `activeTab` (plan D1).
- Produces: `Back`, `BackPage`, `backFor(page, params?)`. Chưa nơi nào gọi: app chạy y như cuối plan D1 cho tới Task 2.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `6`; tsc sạch; Test Files 246 passed (246), Tests 2622 passed (2622).

Run: `git branch --show-current && git log --oneline a6c3354..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `6` (sáu commit của plan D1); `tsc --noEmit` không in lỗi; `Test Files  246 passed (246)`, `Tests  2622 passed (2622)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 1 tệp "Applied … cleanly").

Một khối `describe("backFor")` mới ở cuối `lib/nav.test.ts`, bảy test: tám trang dưới Chăm sóc mặc định quay về "Chăm sóc" → `/tien-ich`, dù không có tham số, tham số `null` hay địa chỉ không có gì (R38); bốn trang còn lại giữ nút đang có (`/dot-om/chi-tiet` "Đợt ốm", `/thong-ke` "Lớn lên", `/tang-truong/chieu-cao` "Tăng trưởng", `/cai-app` "Quay lại"); đủ mười dòng của bảng R39; `tu` đúng ở trang khác, trang không có dòng nào, `tu` rỗng, sai hoa thường, thừa khoảng trắng, mang tên sẵn có của mọi object (`constructor`, `__proto__`, `toString`) hay là một địa chỉ thì đều ra nút mặc định (R40, R89); `tu=dot-om` thiếu `dot` hoặc `dot` rỗng → `/dot-om`; `dot` có ký tự lạ được mã hóa nguyên vẹn vào `id`, và dù địa chỉ ghi gì thì `href` trả về luôn bắt đầu bằng đúng một dấu `/`; tab sáng của 12 trang không đổi theo `tu` (R41).

```diff
diff --git a/lib/nav.test.ts b/lib/nav.test.ts
index ddd3924..aefba4f 100644
--- a/lib/nav.test.ts
+++ b/lib/nav.test.ts
@@ -3,3 +3,10 @@ import { CONDITIONS } from "@/lib/content/conditions";
 import * as nav from "./nav";
-import { activeTab, showsTabTimer, TABS } from "./nav";
+import {
+  activeTab,
+  type Back,
+  type BackPage,
+  backFor,
+  showsTabTimer,
+  TABS,
+} from "./nav";
 
@@ -239 +246,143 @@ describe("Chăm sóc tiles", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R38–R41, R89.
+describe("backFor", () => {
+  const q = (query: string) => new URLSearchParams(query);
+  const HOME: Back = { href: "/", label: "Hôm nay" };
+  const GROW: Back = { href: "/suc-khoe", label: "Lớn lên" };
+  const CARE: Back = { href: "/tien-ich", label: "Chăm sóc" };
+  const EPISODES: Back = { href: "/dot-om", label: "Đợt ốm" };
+  const GROWTH: Back = { href: "/tang-truong", label: "Tăng trưởng" };
+  const episode = (id: string): Back => ({
+    href: `/dot-om/chi-tiet?id=${id}`,
+    label: "Đợt ốm",
+  });
+  // The ten links of R39: the page each opens, its query, the back button.
+  const ROWS: [BackPage, string, Back][] = [
+    ["/khan-cap", "tu=hom-nay", HOME],
+    ["/trieu-chung", "tu=hom-nay", HOME],
+    ["/thong-ke", "tu=hom-nay", HOME],
+    ["/dot-om/chi-tiet", "id=e1&tu=hom-nay", HOME],
+    ["/trieu-chung", "tu=dot-om&dot=e1", episode("e1")],
+    ["/bao-cao", "dot=e1&tu=dot-om", episode("e1")],
+    ["/bao-cao", "tu=tang-truong", GROWTH],
+    [
+      "/trieu-chung",
+      "tu=benh",
+      { href: "/benh-thuong-gap", label: "Bệnh thường gặp" },
+    ],
+    ["/tang-truong/chieu-cao", "tu=lon-len", GROW],
+    ["/cai-app", "tu=cai-dat", { href: "/cai-dat", label: "Cài đặt" }],
+  ];
+
+  // R38.
+  it("the eight pages under Chăm sóc go back to it by default", () => {
+    for (const page of [
+      "/khan-cap",
+      "/dot-om",
+      "/trieu-chung",
+      "/benh-thuong-gap",
+      "/bao-cao",
+      "/on-trang",
+      "/nhac",
+      "/bong-be",
+    ] as const) {
+      expect(backFor(page), page).toEqual(CARE);
+      expect(backFor(page, null), page).toEqual(CARE);
+      expect(backFor(page, q("")), page).toEqual(CARE);
+    }
+  });
+
+  // R38 and R40: "the back button the code already has".
+  it("the four other pages keep the back button they had", () => {
+    expect(backFor("/dot-om/chi-tiet", q("id=e1"))).toEqual(EPISODES);
+    expect(backFor("/thong-ke")).toEqual(GROW);
+    expect(backFor("/tang-truong/chieu-cao")).toEqual(GROWTH);
+    expect(backFor("/cai-app")).toEqual({ href: "/", label: "Quay lại" });
+  });
+
+  // R39.
+  it("each of the ten links names the place it came from", () => {
+    expect(ROWS).toHaveLength(10);
+    for (const [page, query, back] of ROWS)
+      expect(backFor(page, q(query)), `${page}?${query}`).toEqual(back);
+  });
+
+  // R40 and R89.
+  it("a tu the page has no row for gives the page's default", () => {
+    // A value that is right on another page.
+    expect(backFor("/khan-cap", q("tu=benh"))).toEqual(CARE);
+    expect(backFor("/bao-cao", q("tu=hom-nay"))).toEqual(CARE);
+    expect(backFor("/thong-ke", q("tu=lon-len"))).toEqual(GROW);
+    expect(backFor("/dot-om/chi-tiet", q("tu=dot-om&dot=e1"))).toEqual(
+      EPISODES,
+    );
+    // A page with no row at all.
+    expect(backFor("/on-trang", q("tu=hom-nay"))).toEqual(CARE);
+    expect(backFor("/dot-om", q("tu=hom-nay"))).toEqual(CARE);
+    // Not a value of the table, the names every object has among them.
+    for (const tu of [
+      "",
+      "x",
+      "HOM-NAY",
+      "hom-nay ",
+      "constructor",
+      "__proto__",
+      "toString",
+      "/cai-dat",
+      "https://example.org",
+    ])
+      expect(
+        backFor("/trieu-chung", q(`tu=${encodeURIComponent(tu)}`)),
+        tu,
+      ).toEqual(CARE);
+  });
+
+  // R40.
+  it("tu=dot-om without dot goes back to the list of episodes", () => {
+    for (const page of ["/trieu-chung", "/bao-cao"] as const)
+      for (const query of ["tu=dot-om", "tu=dot-om&dot="])
+        expect(backFor(page, q(query)), `${page}?${query}`).toEqual(EPISODES);
+  });
+
+  // R40.
+  it("dot is only ever the encoded value of id, and tu is never an address", () => {
+    const dot = "a b&tu=x/../?#";
+    expect(
+      backFor("/trieu-chung", q(`tu=dot-om&dot=${encodeURIComponent(dot)}`)),
+    ).toEqual(episode("a%20b%26tu%3Dx%2F..%2F%3F%23"));
+    // Whatever the address says, the way back is a page of the app.
+    for (const [page] of ROWS)
+      for (const query of [
+        "tu=//example.org",
+        "tu=dot-om&dot=//example.org",
+        "tu=javascript:alert(1)",
+      ])
+        expect(backFor(page, q(query)).href, `${page}?${query}`).toMatch(
+          /^\/(?!\/)/,
+        );
+  });
+
+  // R41: the tab bar reads the path alone.
+  it("the lit tab is that of the page, whatever the back button says", () => {
+    const tab: Record<BackPage, ReturnType<typeof activeTab>> = {
+      "/khan-cap": "tools",
+      "/dot-om": "tools",
+      "/dot-om/chi-tiet": "tools",
+      "/trieu-chung": "tools",
+      "/benh-thuong-gap": "tools",
+      "/bao-cao": "tools",
+      "/on-trang": "tools",
+      "/nhac": "tools",
+      "/bong-be": "tools",
+      "/thong-ke": "health",
+      "/tang-truong/chieu-cao": "health",
+      "/cai-app": null,
+    };
+    for (const [page, query, back] of ROWS) {
+      expect(activeTab(page), page).toBe(tab[page]);
+      expect(backFor(page, q(query))).toEqual(back);
+    }
+    expect(Object.keys(tab)).toHaveLength(12);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: bảy dòng × đúng bảy tên ở dưới, Test Files 1 failed (1), Tests 7 failed | 15 passed (22). Commit 6575ce3.

Run: `bunx vitest run lib/nav.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bảy dòng `×` ("the eight pages under Chăm sóc go back to it by default", "the four other pages keep the back button they had", "each of the ten links names the place it came from", "a tu the page has no row for gives the page's default", "tu=dot-om without dot goes back to the list of episodes", "dot is only ever the encoded value of id, and tu is never an address", "the lit tab is that of the page, whatever the back button says"), `Test Files  1 failed (1)`, `Tests  7 failed | 15 passed (22)`. Cả bảy đỏ vì `backFor` chưa có ("backFor is not a function").

```bash
git add lib/nav.test.ts
git commit -m "test(nav): backFor gives each page its back button, by the tu of the address" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `backFor` (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (1 tệp).

Thêm vào cuối `lib/nav.ts`: kiểu `Back`; bảng `BACK_DEFAULT` (12 trang) và kiểu `BackPage` lấy từ khóa của nó; bảng `BACK_FROM` (các giá trị `tu` của từng trang; `"episode"` nghĩa là đợt ốm mà `dot` nêu); hàm `backFor`. Hàm tra `tu` bằng `Object.hasOwn`, nên `tu=constructor` không trúng dòng nào. Tab đang sáng do `activeTab(pathname)` quyết, hàm này không đụng tới (R41).

```diff
diff --git a/lib/nav.ts b/lib/nav.ts
index 221aa6a..dafb9fa 100644
--- a/lib/nav.ts
+++ b/lib/nav.ts
@@ -180 +180,68 @@ export function showsTabTimer(pathname: string): boolean {
 }
+
+// Spec 2026-12-24 (lần 2) R38–R40: the back button of a page.
+export type Back = { href: string; label: string };
+
+const BACK_HOME: Back = { href: "/", label: "Hôm nay" };
+const BACK_GROW: Back = { href: "/suc-khoe", label: "Lớn lên" };
+const BACK_CARE: Back = { href: "/tien-ich", label: "Chăm sóc" };
+const BACK_EPISODES: Back = { href: "/dot-om", label: "Đợt ốm" };
+const BACK_GROWTH: Back = { href: "/tang-truong", label: "Tăng trưởng" };
+
+// R38: where a page goes back to when the address does not say where the
+// user came from. The last three pages keep the button they had.
+const BACK_DEFAULT = {
+  "/khan-cap": BACK_CARE,
+  "/dot-om": BACK_CARE,
+  "/trieu-chung": BACK_CARE,
+  "/benh-thuong-gap": BACK_CARE,
+  "/bao-cao": BACK_CARE,
+  "/on-trang": BACK_CARE,
+  "/nhac": BACK_CARE,
+  "/bong-be": BACK_CARE,
+  "/dot-om/chi-tiet": BACK_EPISODES,
+  "/thong-ke": BACK_GROW,
+  "/tang-truong/chieu-cao": BACK_GROWTH,
+  "/cai-app": { href: "/", label: "Quay lại" },
+} satisfies Record<string, Back>;
+
+export type BackPage = keyof typeof BACK_DEFAULT;
+
+// R39: the values of `tu` each page knows. "episode" is the episode the
+// address names in `dot`.
+const BACK_FROM: Partial<Record<BackPage, Record<string, Back | "episode">>> = {
+  "/khan-cap": { "hom-nay": BACK_HOME },
+  "/trieu-chung": {
+    "hom-nay": BACK_HOME,
+    "dot-om": "episode",
+    benh: { href: "/benh-thuong-gap", label: "Bệnh thường gặp" },
+  },
+  "/thong-ke": { "hom-nay": BACK_HOME },
+  "/dot-om/chi-tiet": { "hom-nay": BACK_HOME },
+  "/bao-cao": { "dot-om": "episode", "tang-truong": BACK_GROWTH },
+  "/tang-truong/chieu-cao": { "lon-len": BACK_GROW },
+  "/cai-app": { "cai-dat": { href: "/cai-dat", label: "Cài đặt" } },
+};
+
+// R40. `params` is the query of the address (useSearchParams); without it,
+// or with a `tu` the page has no row for, the page's default comes back.
+// `tu` only picks a row of the table and is never used as an address; `dot`
+// is only ever the encoded value of `id`.
+export function backFor(
+  page: BackPage,
+  params?: { get(name: string): string | null } | null,
+): Back {
+  const rows = BACK_FROM[page];
+  const from = params?.get("tu");
+  // hasOwn: "constructor" and the like are not rows.
+  if (!rows || !from || !Object.hasOwn(rows, from)) return BACK_DEFAULT[page];
+  const back = rows[from];
+  if (back !== "episode") return back;
+  const dot = params?.get("dot");
+  return dot
+    ? {
+        href: `/dot-om/chi-tiet?id=${encodeURIComponent(dot)}`,
+        label: BACK_EPISODES.label,
+      }
+    : BACK_EPISODES;
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2629 passed (2629); tsc sạch. Commit 457aa66.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2629 passed (2629)`; `tsc --noEmit` không in lỗi.

```bash
git add lib/nav.ts
git commit -m "feat(nav): backFor gives each page its back button, by the tu of the address" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Các trang lấy nút quay lại từ `backFor` (spec R38, R40)

**Files:**

- Create: `components/nav/BackFromAddress.tsx`, `components/nav/backpages.test.tsx`, `components/emergency/emergencyscreen.test.tsx`
- Modify (trang): `app/khan-cap/page.tsx`, `app/trieu-chung/page.tsx`, `app/thong-ke/page.tsx`, `app/tang-truong/chieu-cao/page.tsx`, `components/illness/EpisodeDetailPage.tsx`, `components/report/ReportPage.tsx`, `components/install/InstallGuide.tsx`
- Modify (màn): `components/emergency/EmergencyScreen.tsx`, `components/triage/TriageScreen.tsx`, `components/stats/StatsScreen.tsx`, `components/height/HeightScreen.tsx`, `components/illness/EpisodeScreen.tsx`, `components/report/ReportScreen.tsx`, `components/illness/EpisodeListScreen.tsx`, `components/conditions/ConditionsScreen.tsx`, `components/noise/NoiseScreen.tsx`, `components/music/MusicScreen.tsx`, `components/holding/HoldingScreen.tsx`
- Test: `components/nav/backpages.test.tsx`, `components/nav/backlinks.test.tsx`, `components/emergency/emergencyscreen.test.tsx`, `components/triage/triage.test.tsx`, `components/stats/statsscreen.test.tsx`, `components/height/heightscreen.test.tsx`, `components/illness/episodescreen.test.tsx`, `components/illness/episodelist.test.tsx`, `components/report/report.test.tsx`, `components/report/reportscreen.test.tsx`, `components/install/install.test.tsx`, `components/conditions/conditions.test.tsx`, `components/music/music.test.tsx`, `components/noise/noise.test.tsx`, `components/holding/holding.test.tsx`

**Interfaces:**

- Consumes: `Back`, `BackPage`, `backFor` (Task 1).
- Produces: `BackFromAddress`; prop `back?: Back` trên bảy màn (xem Contracts).

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (15 tệp: hai tệp mới, mười ba tệp sửa).

Ba loại test. (a) Trang đọc địa chỉ: `backpages.test.tsx` (mới) giả `useSearchParams` bằng một chuỗi đặt được, thay cổng đăng nhập bằng một cổng luôn mở và thay bốn màn bằng một dòng in ra nút quay lại chúng nhận; nó kiểm `BackFromAddress`, mười cặp (trang, địa chỉ) của bốn trang sau cổng, và trang `/cai-app` thật (từ Cài đặt thì về "Cài đặt", còn lại giữ "Quay lại"). `episodescreen.test.tsx` và `reportscreen.test.tsx` thêm mỗi tệp một test cho `EpisodeDetailPage` và `ReportPage` với `tu` trên địa chỉ. (b) Màn vẽ nút nó nhận: `emergencyscreen.test.tsx` (mới; hai hook đọc dữ liệu được giả), và một test thêm trong test của `TriageScreen`, `StatsScreen`, `HeightScreen`, `InstallGuideView`: không truyền `back` thì ra nút mặc định, truyền thì ra đúng nút đó. (c) Nút mặc định mới: các test sẵn có của Đợt ốm, Bệnh thường gặp, Báo cáo, Kiểm tra triệu chứng, Nhạc, Ồn trắng, Bồng bế đổi sang "Chăm sóc" → `/tien-ich`. `backlinks.test.tsx`: danh sách màn quay về "Lớn lên" chỉ còn bốn; mười hai màn phải lấy nút từ `backFor("<trang>")` và không còn viết nút ngay trong màn; không trang hay component nào còn vẽ chữ "Tiện ích".

```diff
diff --git a/components/conditions/conditions.test.tsx b/components/conditions/conditions.test.tsx
index e346e6e..b53292e 100644
--- a/components/conditions/conditions.test.tsx
+++ b/components/conditions/conditions.test.tsx
@@ -7,5 +7,6 @@ import { ConditionsScreen } from "./ConditionsScreen";
 describe("ConditionsScreen", () => {
-  it("a header back to Sức khỏe, triage and 115 buttons, and one glass article per condition", () => {
+  it("a header back to Chăm sóc, triage and 115 buttons, and one glass article per condition", () => {
     const html = renderToStaticMarkup(<ConditionsScreen />);
-    expect(html).toContain('href="/suc-khoe"');
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
+    expect(html).not.toContain('href="/suc-khoe"');
     expect(html).toContain(`>${CONDITIONS.title}</h1>`);
diff --git a/components/emergency/emergencyscreen.test.tsx b/components/emergency/emergencyscreen.test.tsx
new file mode 100644
index 0000000..7b338b6
--- /dev/null
+++ b/components/emergency/emergencyscreen.test.tsx
@@ -0,0 +1,45 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import type { Baby } from "@/lib/supabase/rows";
+import { EmergencyScreen } from "./EmergencyScreen";
+
+vi.mock("@/lib/data/emergency", () => ({
+  useEmergencyContacts: () => ({ data: [], isError: false }),
+}));
+vi.mock("@/lib/data/growth", () => ({ useGrowth: () => ({ data: [] }) }));
+
+const baby = {
+  id: "b1",
+  family_id: "f1",
+  name: "Bun",
+  dob: "2026-09-10",
+  blood_type: null,
+  allergies: null,
+  birth_weight_g: null,
+} as unknown as Baby;
+const back = (html: string) =>
+  html.match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/);
+
+// Spec 2026-12-24 (lần 2) R38, R39.
+describe("EmergencyScreen", () => {
+  it("is titled Khẩn cấp and goes back to Chăm sóc by default", () => {
+    const html = renderToStaticMarkup(
+      <EmergencyScreen baby={baby} isOwner={false} />,
+    );
+    expect(html).toContain(">Khẩn cấp</h1>");
+    expect(back(html)?.slice(1)).toEqual(["/tien-ich", "Chăm sóc"]);
+    expect(html).not.toContain('href="/suc-khoe"');
+  });
+
+  it("draws the back button it is given", () => {
+    const html = renderToStaticMarkup(
+      <EmergencyScreen
+        baby={baby}
+        isOwner={false}
+        back={{ href: "/", label: "Hôm nay" }}
+      />,
+    );
+    expect(back(html)?.slice(1)).toEqual(["/", "Hôm nay"]);
+    expect(html).not.toContain('href="/tien-ich"');
+  });
+});
diff --git a/components/height/heightscreen.test.tsx b/components/height/heightscreen.test.tsx
index b5c04c1..60b3e3d 100644
--- a/components/height/heightscreen.test.tsx
+++ b/components/height/heightscreen.test.tsx
@@ -134,2 +134,17 @@ describe("HeightScreen", () => {
 
+  // Spec 2026-12-24 (lần 2) R39: opened from the Lớn lên page.
+  it("draws the back button it is given", () => {
+    render();
+    const html = renderToStaticMarkup(
+      <HeightScreen
+        baby={baby()}
+        isOwner
+        userId="u1"
+        back={{ href: "/suc-khoe", label: "Lớn lên" }}
+      />,
+    );
+    expect(html).toMatch(/href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
+    expect(html).not.toMatch(/href="\/tang-truong"[^>]*>.*Tăng trưởng<\/a>/);
+  });
+
   it("reads the measurements of this baby and the length table of the baby's sex", () => {
diff --git a/components/holding/holding.test.tsx b/components/holding/holding.test.tsx
index c5478b8..aeeb1fd 100644
--- a/components/holding/holding.test.tsx
+++ b/components/holding/holding.test.tsx
@@ -10,3 +10,3 @@ describe("HoldingScreen", () => {
     const stage = HOLDING.stages.find((s) => s.code === "0_3")!;
-    expect(html).toContain('href="/tien-ich"');
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
     expect(html).toContain('aria-label="Giai đoạn"');
diff --git a/components/illness/episodelist.test.tsx b/components/illness/episodelist.test.tsx
index 2707004..6e972ca 100644
--- a/components/illness/episodelist.test.tsx
+++ b/components/illness/episodelist.test.tsx
@@ -88,3 +88,3 @@ beforeEach(() => {
 describe("EpisodeListScreen", () => {
-  it("is titled Đợt ốm, goes back to Lớn lên and follows realtime", () => {
+  it("is titled Đợt ốm, goes back to Chăm sóc and follows realtime", () => {
     useLogsRealtime.mockClear();
@@ -93,3 +93,4 @@ describe("EpisodeListScreen", () => {
     expect(html).toContain(">Đợt ốm</h1>");
-    expect(html).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
+    expect(html).not.toContain('href="/suc-khoe"');
   });
diff --git a/components/illness/episodescreen.test.tsx b/components/illness/episodescreen.test.tsx
index 2cb3461..8eb0406 100644
--- a/components/illness/episodescreen.test.tsx
+++ b/components/illness/episodescreen.test.tsx
@@ -447,2 +447,17 @@ describe("EpisodeDetailPage", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R38, R39.
+  it("takes the back button from the tu of the address", () => {
+    state.episodes = loaded([open, past]);
+    state.logs = loaded(LOGS);
+    const back = (search: string) => {
+      state.search = search;
+      return renderToStaticMarkup(<EpisodeDetailPage />)
+        .match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/)
+        ?.slice(1);
+    };
+    expect(back("id=open&tu=hom-nay")).toEqual(["/", "Hôm nay"]);
+    expect(back("id=open")).toEqual(["/dot-om", "Đợt ốm"]);
+    expect(back("id=open&tu=benh")).toEqual(["/dot-om", "Đợt ốm"]);
+  });
 });
diff --git a/components/install/install.test.tsx b/components/install/install.test.tsx
index 5a5d4a0..c659331 100644
--- a/components/install/install.test.tsx
+++ b/components/install/install.test.tsx
@@ -20,2 +20,14 @@ describe("InstallGuideView", () => {
 
+  // Spec 2026-12-24 (lần 2) R39.
+  it("draws the back button it is given", () => {
+    const html = renderToStaticMarkup(
+      <InstallGuideView
+        standalone={false}
+        back={{ href: "/cai-dat", label: "Cài đặt" }}
+      />,
+    );
+    expect(html).toMatch(/<a[^>]*href="\/cai-dat"[^>]*>.*Cài đặt<\/a>/);
+    expect(html).not.toContain("Quay lại</a>");
+  });
+
   it("before the check runs: only the header and the brand", () => {
diff --git a/components/music/music.test.tsx b/components/music/music.test.tsx
index 59c84e7..56c8bb5 100644
--- a/components/music/music.test.tsx
+++ b/components/music/music.test.tsx
@@ -9,3 +9,3 @@ import { YouTubeModePicker } from "./YouTubeModePicker";
 describe("MusicScreen", () => {
-  it("a header back to Tiện ích, two segmented pickers, a glass list with play icons and the add form", () => {
+  it("a header back to Chăm sóc, two segmented pickers, a glass list with play icons and the add form", () => {
     const html = renderToStaticMarkup(
@@ -15,3 +15,3 @@ describe("MusicScreen", () => {
     );
-    expect(html).toContain('href="/tien-ich"');
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
     expect(html).toContain(">Nhạc cho bé</h1>");
diff --git a/components/nav/backlinks.test.tsx b/components/nav/backlinks.test.tsx
index bcc20a9..fe94e32 100644
--- a/components/nav/backlinks.test.tsx
+++ b/components/nav/backlinks.test.tsx
@@ -7,5 +7,2 @@ const read = (path: string) => readFileSync(path, "utf8");
 const HEALTH = [
-  "components/illness/EpisodeListScreen.tsx",
-  "components/emergency/EmergencyScreen.tsx",
-  "components/stats/StatsScreen.tsx",
   "components/growth/GrowthScreen.tsx",
@@ -13,5 +10,2 @@ const HEALTH = [
   "components/milestones/MilestonesScreen.tsx",
-  "components/triage/TriageScreen.tsx",
-  "components/conditions/ConditionsScreen.tsx",
-  "components/report/ReportScreen.tsx",
   // Spec 2026-12-24 R33, R62: the photos belong to Lớn lên.
@@ -19,8 +13,28 @@ const HEALTH = [
 ];
-const TOOLS = [
-  "components/noise/NoiseScreen.tsx",
-  "components/music/MusicScreen.tsx",
-  "components/holding/HoldingScreen.tsx",
+// Spec 2026-12-24 (lần 2) R38, R39: the screens whose back button is a row of
+// backFor, and the page each one is.
+const BACK_FOR = [
+  ["components/emergency/EmergencyScreen.tsx", "/khan-cap"],
+  ["components/illness/EpisodeListScreen.tsx", "/dot-om"],
+  ["components/illness/EpisodeScreen.tsx", "/dot-om/chi-tiet"],
+  ["components/triage/TriageScreen.tsx", "/trieu-chung"],
+  ["components/conditions/ConditionsScreen.tsx", "/benh-thuong-gap"],
+  ["components/report/ReportScreen.tsx", "/bao-cao"],
+  ["components/noise/NoiseScreen.tsx", "/on-trang"],
+  ["components/music/MusicScreen.tsx", "/nhac"],
+  ["components/holding/HoldingScreen.tsx", "/bong-be"],
+  ["components/stats/StatsScreen.tsx", "/thong-ke"],
+  ["components/height/HeightScreen.tsx", "/tang-truong/chieu-cao"],
+  ["components/install/InstallGuide.tsx", "/cai-app"],
 ];
 
+// Comments may still tell the history; nothing that is drawn may. Only
+// whole-line comments are dropped: a "/*" inside a line of code, as in
+// accept="image/*", is not the start of one.
+const code = (path: string) =>
+  read(path)
+    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
+    .replace(/^\s*\/\*[\s\S]*?\*\//gm, "")
+    .replace(/^\s*\/\/.*$/gm, "");
+
 function sources(dir: string): string[] {
@@ -42,11 +56,3 @@ describe("back links after the Khám phá tab was split", () => {
 
-  // Comments may still tell the history; nothing that is drawn may. Only
-  // whole-line comments are dropped: a "/*" inside a line of code, as in
-  // accept="image/*", is not the start of one.
   it("no page or component draws the old name Sức khỏe any more", () => {
-    const code = (path: string) =>
-      read(path)
-        .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
-        .replace(/^\s*\/\*[\s\S]*?\*\//gm, "")
-        .replace(/^\s*\/\/.*$/gm, "");
     const stale = [...sources("app"), ...sources("components")].filter((path) =>
@@ -57,6 +63,17 @@ describe("back links after the Khám phá tab was split", () => {
 
-  it.each(TOOLS)("%s goes back to Tiện ích", (path) => {
-    expect(read(path)).toContain(
-      'back={{ href: "/tien-ich", label: "Tiện ích" }}',
+  it.each(BACK_FOR)(
+    "%s takes its back button from backFor(%s)",
+    (path, page) => {
+      const source = read(path);
+      expect(source).toContain(`backFor("${page}")`);
+      // No back button is written out in these screens any more.
+      expect(source).not.toMatch(/back=\{\{/);
+    },
+  );
+
+  it("no page or component draws the old name Tiện ích any more", () => {
+    const stale = [...sources("app"), ...sources("components")].filter((path) =>
+      code(path).includes("Tiện ích"),
     );
+    expect(stale).toEqual([]);
   });
diff --git a/components/nav/backpages.test.tsx b/components/nav/backpages.test.tsx
new file mode 100644
index 0000000..e663ffc
--- /dev/null
+++ b/components/nav/backpages.test.tsx
@@ -0,0 +1,174 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { beforeEach, describe, expect, it, vi } from "vitest";
+import CaiApp from "@/app/cai-app/page";
+import KhanCap from "@/app/khan-cap/page";
+import ChieuCao from "@/app/tang-truong/chieu-cao/page";
+import ThongKe from "@/app/thong-ke/page";
+import TrieuChung from "@/app/trieu-chung/page";
+import type { Back } from "@/lib/nav";
+import { BackFromAddress } from "./BackFromAddress";
+
+const state = vi.hoisted(() => ({ search: "" }));
+
+vi.mock("next/navigation", () => ({
+  useSearchParams: () => new URLSearchParams(state.search),
+}));
+// The gate is stood in for: it hands the page a signed-in owner with a baby.
+vi.mock("@/components/AuthGate", () => ({
+  GateLoading: () => <div data-gate-loading />,
+  AuthGate: ({ children }: { children: (gate: unknown) => unknown }) => (
+    <div data-gate>
+      {
+        children({
+          session: { user: { id: "u1" } },
+          ctx: { baby: { id: "b1" }, member: { role: "owner" } },
+        }) as never
+      }
+    </div>
+  ),
+}));
+// Each screen is stood in for by one line: the back button the page gave it.
+vi.mock("@/components/emergency/EmergencyScreen", () => ({
+  EmergencyScreen: ({ back }: { back: Back }) => (
+    <p>
+      emergency: {back.label} | {back.href}
+    </p>
+  ),
+}));
+vi.mock("@/components/triage/TriageScreen", () => ({
+  TriageScreen: ({ back }: { back: Back }) => (
+    <p>
+      triage: {back.label} | {back.href}
+    </p>
+  ),
+}));
+vi.mock("@/components/stats/StatsScreen", () => ({
+  StatsScreen: ({ back }: { back: Back }) => (
+    <p>
+      stats: {back.label} | {back.href}
+    </p>
+  ),
+}));
+vi.mock("@/components/height/HeightScreen", () => ({
+  HeightScreen: ({ back }: { back: Back }) => (
+    <p>
+      height: {back.label} | {back.href}
+    </p>
+  ),
+}));
+
+const at = (search: string, page: React.ReactNode) => {
+  state.search = search;
+  // React writes "<!-- -->" between the pieces of a text; drop them.
+  return renderToStaticMarkup(page).replaceAll("<!-- -->", "");
+};
+
+beforeEach(() => {
+  state.search = "";
+});
+
+// Spec 2026-12-24 (lần 2) R40.
+describe("BackFromAddress", () => {
+  it("reads tu from the address and hands the page's back button to its children", () => {
+    const page = (
+      <BackFromAddress page="/khan-cap">
+        {(back) => <p>{`${back.label} | ${back.href}`}</p>}
+      </BackFromAddress>
+    );
+    expect(at("tu=hom-nay", page)).toBe("<p>Hôm nay | /</p>");
+    expect(at("", page)).toBe("<p>Chăm sóc | /tien-ich</p>");
+    expect(at("tu=khong-co", page)).toBe("<p>Chăm sóc | /tien-ich</p>");
+  });
+
+  it("hands dot over with tu=dot-om", () => {
+    expect(
+      at(
+        "tu=dot-om&dot=e1",
+        <BackFromAddress page="/trieu-chung">
+          {(back) => <p>{`${back.label} | ${back.href}`}</p>}
+        </BackFromAddress>,
+      ),
+    ).toBe("<p>Đợt ốm | /dot-om/chi-tiet?id=e1</p>");
+  });
+});
+
+// R38 and R39: the four pages behind the gate that had no query before.
+describe("pages that read tu", () => {
+  it.each([
+    [
+      "/khan-cap",
+      <KhanCap key="1" />,
+      "emergency",
+      "tu=hom-nay",
+      "Hôm nay | /",
+    ],
+    ["/khan-cap", <KhanCap key="2" />, "emergency", "", "Chăm sóc | /tien-ich"],
+    [
+      "/trieu-chung",
+      <TrieuChung key="3" />,
+      "triage",
+      "tu=hom-nay",
+      "Hôm nay | /",
+    ],
+    [
+      "/trieu-chung",
+      <TrieuChung key="4" />,
+      "triage",
+      "tu=dot-om&dot=e1",
+      "Đợt ốm | /dot-om/chi-tiet?id=e1",
+    ],
+    [
+      "/trieu-chung",
+      <TrieuChung key="5" />,
+      "triage",
+      "tu=benh",
+      "Bệnh thường gặp | /benh-thuong-gap",
+    ],
+    [
+      "/trieu-chung",
+      <TrieuChung key="6" />,
+      "triage",
+      "",
+      "Chăm sóc | /tien-ich",
+    ],
+    ["/thong-ke", <ThongKe key="7" />, "stats", "tu=hom-nay", "Hôm nay | /"],
+    ["/thong-ke", <ThongKe key="8" />, "stats", "", "Lớn lên | /suc-khoe"],
+    [
+      "/tang-truong/chieu-cao",
+      <ChieuCao key="9" />,
+      "height",
+      "tu=lon-len",
+      "Lớn lên | /suc-khoe",
+    ],
+    [
+      "/tang-truong/chieu-cao",
+      <ChieuCao key="10" />,
+      "height",
+      "",
+      "Tăng trưởng | /tang-truong",
+    ],
+  ])("%s with the query of row %#", (_, page, screen, search, back) => {
+    const html = at(search, page);
+    expect(html).toContain("<div data-gate");
+    expect(html).toContain(`<p>${screen}: ${back}</p>`);
+    expect(html).not.toContain("data-gate-loading");
+  });
+});
+
+// R39, last row: the install guide has no gate.
+describe("/cai-app", () => {
+  const link = (html: string) =>
+    html.match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/);
+
+  it("opened from Cài đặt, goes back to Cài đặt", () => {
+    const back = link(at("tu=cai-dat", <CaiApp />));
+    expect(back?.slice(1)).toEqual(["/cai-dat", "Cài đặt"]);
+  });
+
+  it("opened any other way, keeps Quay lại to Hôm nay", () => {
+    for (const search of ["", "tu=hom-nay"]) {
+      const back = link(at(search, <CaiApp />));
+      expect(back?.slice(1), search).toEqual(["/", "Quay lại"]);
+    }
+  });
+});
diff --git a/components/noise/noise.test.tsx b/components/noise/noise.test.tsx
index 3f5700b..aec5b78 100644
--- a/components/noise/noise.test.tsx
+++ b/components/noise/noise.test.tsx
@@ -8,3 +8,3 @@ describe("NoiseScreen", () => {
     const html = renderToStaticMarkup(<NoiseScreen />);
-    expect(html).toContain('href="/tien-ich"');
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
     expect(html).toContain('aria-label="Loại âm"');
diff --git a/components/report/report.test.tsx b/components/report/report.test.tsx
index 28f29aa..71b181f 100644
--- a/components/report/report.test.tsx
+++ b/components/report/report.test.tsx
@@ -24,3 +24,5 @@ describe("ReportScreen", () => {
     expect(html).toContain("print:hidden");
-    expect(html).toContain('href="/suc-khoe"');
+    // Spec 2026-12-24 (lần 2) R38.
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
+    expect(html).not.toContain('href="/suc-khoe"');
     expect(html).toContain(">Báo cáo cho bác sĩ</h1>");
diff --git a/components/report/reportscreen.test.tsx b/components/report/reportscreen.test.tsx
index 18880ff..3e176e1 100644
--- a/components/report/reportscreen.test.tsx
+++ b/components/report/reportscreen.test.tsx
@@ -468,2 +468,22 @@ describe("ReportPage", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R38, R39.
+  it("takes the back button from the tu of the address", () => {
+    state.stats = loaded([]);
+    state.range = loaded([]);
+    state.episodes = loaded([OPEN, PAST]);
+    const back = (search: string) => {
+      state.search = search;
+      return renderToStaticMarkup(<ReportPage />)
+        .match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/)
+        ?.slice(1);
+    };
+    expect(back("dot=past&tu=dot-om")).toEqual([
+      "/dot-om/chi-tiet?id=past",
+      "Đợt ốm",
+    ]);
+    expect(back("tu=tang-truong")).toEqual(["/tang-truong", "Tăng trưởng"]);
+    expect(back("dot=past")).toEqual(["/tien-ich", "Chăm sóc"]);
+    expect(back("")).toEqual(["/tien-ich", "Chăm sóc"]);
+  });
 });
diff --git a/components/stats/statsscreen.test.tsx b/components/stats/statsscreen.test.tsx
index ebb7764..28c348b 100644
--- a/components/stats/statsscreen.test.tsx
+++ b/components/stats/statsscreen.test.tsx
@@ -65,2 +65,22 @@ beforeEach(() => {
 describe("StatsScreen", () => {
+  // Spec 2026-12-24 (lần 2) R38, R39.
+  it("goes back to Lớn lên by default, and draws the back button it is given", () => {
+    const back = (html: string) =>
+      html
+        .match(/<a[^>]*href="([^"]*)"[^>]*>(?:<svg.*?<\/svg>)?([^<]*)<\/a>/)
+        ?.slice(1);
+    expect(back(render("2026-08-16", []))).toEqual(["/suc-khoe", "Lớn lên"]);
+    state.logs = { data: [], isPending: false, isError: false, error: null };
+    expect(
+      back(
+        renderToStaticMarkup(
+          <StatsScreen
+            baby={baby("2026-08-16")}
+            back={{ href: "/", label: "Hôm nay" }}
+          />,
+        ),
+      ),
+    ).toEqual(["/", "Hôm nay"]);
+  });
+
   it("gives the chart the tab's unit and the norm for the baby's age at now", () => {
diff --git a/components/triage/triage.test.tsx b/components/triage/triage.test.tsx
index dd7e81e..84533d4 100644
--- a/components/triage/triage.test.tsx
+++ b/components/triage/triage.test.tsx
@@ -156,2 +156,19 @@ function loggedTemperature(celsius: number): LogRow {
 describe("TriageScreen", () => {
+  // Spec 2026-12-24 (lần 2) R39.
+  it("draws the back button it is given", () => {
+    keptState.rewind();
+    const html = renderToStaticMarkup(
+      <QueryClientProvider client={new QueryClient()}>
+        <TriageScreen
+          baby={baby}
+          back={{ href: "/dot-om/chi-tiet?id=e1", label: "Đợt ốm" }}
+        />
+      </QueryClientProvider>,
+    );
+    expect(html).toMatch(
+      /<a[^>]*href="\/dot-om\/chi-tiet\?id=e1"[^>]*>.*Đợt ốm<\/a>/,
+    );
+    expect(html).not.toContain('href="/tien-ich"');
+  });
+
   it("a glass temperature card, one switch per visible question and the 115 pill", () => {
@@ -162,3 +179,5 @@ describe("TriageScreen", () => {
     );
-    expect(html).toContain('href="/suc-khoe"');
+    // Spec 2026-12-24 (lần 2) R38.
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
+    expect(html).not.toContain('href="/suc-khoe"');
     expect(html.match(/role="switch"/g)).toHaveLength(visible.length);
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: 28 dòng × (12 dòng "… takes its back button from backFor(…)", dòng "no page or component draws the old name Tiện ích any more", bốn dòng "draws the back button it is given", hai dòng "takes the back button from the tu of the address", và đúng chín tên của nút mặc định mới ở dưới), một dòng FAIL của `components/nav/backpages.test.tsx`, Test Files 15 failed | 3 passed (18), Tests 28 failed | 137 passed (165). Commit dcc35e4.

Run: `bunx vitest run components/nav components/emergency components/illness/episodelist.test.tsx components/illness/episodescreen.test.tsx components/conditions/conditions.test.tsx components/music components/noise components/holding components/triage/triage.test.tsx components/report components/stats/statsscreen.test.tsx components/height/heightscreen.test.tsx components/install 2>&1 | grep -E "^ +×|FAIL .*\[|Test Files|^ +Tests "`
Expected: 28 dòng `×`, một dòng `FAIL  components/nav/backpages.test.tsx [ components/nav/backpages.test.tsx ]` (tệp `BackFromAddress.tsx` chưa có), `Test Files  15 failed | 3 passed (18)`, `Tests  28 failed | 137 passed (165)`. Trong 28 dòng: 12 dòng "… takes its back button from backFor(…)" (mỗi màn một dòng), "no page or component draws the old name Tiện ích any more", bốn dòng "draws the back button it is given", hai dòng "takes the back button from the tu of the address", và chín dòng của nút mặc định mới ("is titled Khẩn cấp and goes back to Chăm sóc by default", "is titled Đợt ốm, goes back to Chăm sóc and follows realtime", "a header back to Chăm sóc, triage and 115 buttons, and one glass article per condition", "a header back to Chăm sóc, two segmented pickers, a glass list with play icons and the add form", "segmented sound and timer pickers, a glass volume card and a 64 px play button", "a stage picker, one glass card per position, Xem video with a play icon", "a glass temperature card, one switch per visible question and the 115 pill", "screen controls stay off paper: header, 7/14 days, a print button and skeletons while loading", "goes back to Lớn lên by default, and draws the back button it is given").

```bash
git add components
git commit -m "test(nav): the pages a link with tu opens take their back button from the address" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đọc hướng dẫn `useSearchParams`, rồi nối các trang với `backFor` (patch 4)**

Kết quả khi thực thi: đã đọc mục "Prerendering" của `use-search-params.md` trước khi áp (đúng điều plan rút ra: `useSearchParams` phải nằm trong `Suspense`, thiếu thì chỉ `next build` hỏng); patch 4 áp sạch (19 tệp: một tệp mới, mười tám tệp sửa).

Đọc mục "Prerendering" của `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md` trước (xem Ghi chú khi thực thi).

`BackFromAddress.tsx` (mới): một component con gọi `backFor(page, useSearchParams())` và đưa kết quả cho `children`, bọc trong `Suspense` với `fallback` mặc định là `GateLoading`. Bốn tệp `page.tsx` bọc cổng đăng nhập của mình trong `BackFromAddress` và truyền `back` xuống màn. `EpisodeDetailPage` và `ReportPage` giữ một lần gọi `useSearchParams` và lấy thêm `back` từ đó. `InstallGuide` bọc `InstallGuideView` trong `BackFromAddress`, với `fallback` là chính trang hướng dẫn. Bảy màn nhận `back = backFor(<trang>)`; năm màn còn lại (`EpisodeListScreen`, `ConditionsScreen`, `NoiseScreen`, `MusicScreen`, `HoldingScreen`) gọi `backFor(<trang>)` thay cho nút viết sẵn. Hằng `LIST` của `EpisodeScreen` vẫn dùng cho hai chỗ khác trong tệp.

```diff
diff --git a/app/khan-cap/page.tsx b/app/khan-cap/page.tsx
index 399d64e..2ce0673 100644
--- a/app/khan-cap/page.tsx
+++ b/app/khan-cap/page.tsx
@@ -4,2 +4,3 @@ import { AuthGate } from "@/components/AuthGate";
 import { EmergencyScreen } from "@/components/emergency/EmergencyScreen";
+import { BackFromAddress } from "@/components/nav/BackFromAddress";
 
@@ -7,12 +8,17 @@ export default function Page() {
   return (
-    <AuthGate need="baby">
-      {({ ctx }) =>
-        ctx?.baby ? (
-          <EmergencyScreen
-            baby={ctx.baby}
-            isOwner={ctx.member.role === "owner"}
-          />
-        ) : null
-      }
-    </AuthGate>
+    <BackFromAddress page="/khan-cap">
+      {(back) => (
+        <AuthGate need="baby">
+          {({ ctx }) =>
+            ctx?.baby ? (
+              <EmergencyScreen
+                baby={ctx.baby}
+                isOwner={ctx.member.role === "owner"}
+                back={back}
+              />
+            ) : null
+          }
+        </AuthGate>
+      )}
+    </BackFromAddress>
   );
diff --git a/app/tang-truong/chieu-cao/page.tsx b/app/tang-truong/chieu-cao/page.tsx
index 969a40f..4f56828 100644
--- a/app/tang-truong/chieu-cao/page.tsx
+++ b/app/tang-truong/chieu-cao/page.tsx
@@ -4,2 +4,3 @@ import { AuthGate } from "@/components/AuthGate";
 import { HeightScreen } from "@/components/height/HeightScreen";
+import { BackFromAddress } from "@/components/nav/BackFromAddress";
 
@@ -7,13 +8,18 @@ export default function Page() {
   return (
-    <AuthGate need="baby">
-      {({ session, ctx }) =>
-        ctx?.baby && session ? (
-          <HeightScreen
-            baby={ctx.baby}
-            isOwner={ctx.member.role === "owner"}
-            userId={session.user.id}
-          />
-        ) : null
-      }
-    </AuthGate>
+    <BackFromAddress page="/tang-truong/chieu-cao">
+      {(back) => (
+        <AuthGate need="baby">
+          {({ session, ctx }) =>
+            ctx?.baby && session ? (
+              <HeightScreen
+                baby={ctx.baby}
+                isOwner={ctx.member.role === "owner"}
+                userId={session.user.id}
+                back={back}
+              />
+            ) : null
+          }
+        </AuthGate>
+      )}
+    </BackFromAddress>
   );
diff --git a/app/thong-ke/page.tsx b/app/thong-ke/page.tsx
index fd23576..61a7f0d 100644
--- a/app/thong-ke/page.tsx
+++ b/app/thong-ke/page.tsx
@@ -3,2 +3,3 @@
 import { AuthGate } from "@/components/AuthGate";
+import { BackFromAddress } from "@/components/nav/BackFromAddress";
 import { StatsScreen } from "@/components/stats/StatsScreen";
@@ -7,5 +8,11 @@ export default function Page() {
   return (
-    <AuthGate need="baby">
-      {({ ctx }) => (ctx?.baby ? <StatsScreen baby={ctx.baby} /> : null)}
-    </AuthGate>
+    <BackFromAddress page="/thong-ke">
+      {(back) => (
+        <AuthGate need="baby">
+          {({ ctx }) =>
+            ctx?.baby ? <StatsScreen baby={ctx.baby} back={back} /> : null
+          }
+        </AuthGate>
+      )}
+    </BackFromAddress>
   );
diff --git a/app/trieu-chung/page.tsx b/app/trieu-chung/page.tsx
index 25d8d40..ccaf971 100644
--- a/app/trieu-chung/page.tsx
+++ b/app/trieu-chung/page.tsx
@@ -3,2 +3,3 @@
 import { AuthGate } from "@/components/AuthGate";
+import { BackFromAddress } from "@/components/nav/BackFromAddress";
 import { TriageScreen } from "@/components/triage/TriageScreen";
@@ -7,5 +8,11 @@ export default function Page() {
   return (
-    <AuthGate need="baby">
-      {({ ctx }) => (ctx?.baby ? <TriageScreen baby={ctx.baby} /> : null)}
-    </AuthGate>
+    <BackFromAddress page="/trieu-chung">
+      {(back) => (
+        <AuthGate need="baby">
+          {({ ctx }) =>
+            ctx?.baby ? <TriageScreen baby={ctx.baby} back={back} /> : null
+          }
+        </AuthGate>
+      )}
+    </BackFromAddress>
   );
diff --git a/components/conditions/ConditionsScreen.tsx b/components/conditions/ConditionsScreen.tsx
index 9eb173b..5b51828 100644
--- a/components/conditions/ConditionsScreen.tsx
+++ b/components/conditions/ConditionsScreen.tsx
@@ -5,2 +5,3 @@ import { PageHeader } from "@/components/ui/PageHeader";
 import { CONDITIONS, type ConditionArticle } from "@/lib/content/conditions";
+import { backFor } from "@/lib/nav";
 
@@ -15,6 +16,3 @@ export function ConditionsScreen() {
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader
-        title={CONDITIONS.title}
-        back={{ href: "/suc-khoe", label: "Lớn lên" }}
-      />
+      <PageHeader title={CONDITIONS.title} back={backFor("/benh-thuong-gap")} />
       <p className="px-1 text-base text-ink">{CONDITIONS.intro}</p>
diff --git a/components/emergency/EmergencyScreen.tsx b/components/emergency/EmergencyScreen.tsx
index aad3011..4baca0c 100644
--- a/components/emergency/EmergencyScreen.tsx
+++ b/components/emergency/EmergencyScreen.tsx
@@ -9,2 +9,3 @@ import { toVietnameseError } from "@/lib/data/errors";
 import { useGrowth } from "@/lib/data/growth";
+import { type Back, backFor } from "@/lib/nav";
 import { latestWeightG } from "@/lib/rules/growthForm";
@@ -18,2 +19,3 @@ export function EmergencyScreen({
   isOwner,
+  back = backFor("/khan-cap"),
 }: {
@@ -21,2 +23,4 @@ export function EmergencyScreen({
   isOwner: boolean;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
 }) {
@@ -29,6 +33,3 @@ export function EmergencyScreen({
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader
-        title="Khẩn cấp"
-        back={{ href: "/suc-khoe", label: "Lớn lên" }}
-      />
+      <PageHeader title="Khẩn cấp" back={back} />
       <CallList contacts={rows} />
diff --git a/components/height/HeightScreen.tsx b/components/height/HeightScreen.tsx
index 2221de0..d881317 100644
--- a/components/height/HeightScreen.tsx
+++ b/components/height/HeightScreen.tsx
@@ -13,2 +13,3 @@ import { useGrowth, useWhoTable } from "@/lib/data/growth";
 import { useStatsLogs } from "@/lib/data/logs";
+import { type Back, backFor } from "@/lib/nav";
 import { statsFetchSince } from "@/lib/rules/dailyStats";
@@ -51,2 +52,3 @@ export function HeightScreen({
   userId,
+  back = backFor("/tang-truong/chieu-cao"),
 }: {
@@ -56,2 +58,4 @@ export function HeightScreen({
   userId: string;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
 }) {
@@ -97,3 +101,3 @@ export function HeightScreen({
         title="Chiều cao"
-        back={{ href: "/tang-truong", label: "Tăng trưởng" }}
+        back={back}
         action={
diff --git a/components/holding/HoldingScreen.tsx b/components/holding/HoldingScreen.tsx
index 423a5f7..6907156 100644
--- a/components/holding/HoldingScreen.tsx
+++ b/components/holding/HoldingScreen.tsx
@@ -10,2 +10,3 @@ import { HOLDING } from "@/lib/content/holding";
 import { useYouTubeOpener } from "@/lib/hooks/useYouTubeOpener";
+import { backFor } from "@/lib/nav";
 import { youtubePath } from "@/lib/rules/youtube";
@@ -23,6 +24,3 @@ export function HoldingScreen({ ageDays }: { ageDays: number }) {
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader
-        title={HOLDING.title}
-        back={{ href: "/tien-ich", label: "Tiện ích" }}
-      />
+      <PageHeader title={HOLDING.title} back={backFor("/bong-be")} />
       <p className="px-1 text-base text-ink">{HOLDING.intro}</p>
diff --git a/components/illness/EpisodeDetailPage.tsx b/components/illness/EpisodeDetailPage.tsx
index 216dd6a..c48c9b1 100644
--- a/components/illness/EpisodeDetailPage.tsx
+++ b/components/illness/EpisodeDetailPage.tsx
@@ -5,2 +5,3 @@ import { Suspense } from "react";
 import { AuthGate, GateLoading } from "@/components/AuthGate";
+import { backFor } from "@/lib/nav";
 import { EpisodeScreen } from "./EpisodeScreen";
@@ -8,3 +9,6 @@ import { EpisodeScreen } from "./EpisodeScreen";
 function Detail() {
-  const id = useSearchParams().get("id");
+  const params = useSearchParams();
+  const id = params.get("id");
+  // Spec 2026-12-24 (lần 2) R39: opened from the card on Hôm nay.
+  const back = backFor("/dot-om/chi-tiet", params);
   return (
@@ -18,2 +22,3 @@ function Detail() {
             id={id}
+            back={back}
           />
diff --git a/components/illness/EpisodeListScreen.tsx b/components/illness/EpisodeListScreen.tsx
index 6b887e9..284c3e8 100644
--- a/components/illness/EpisodeListScreen.tsx
+++ b/components/illness/EpisodeListScreen.tsx
@@ -19,2 +19,3 @@ import { useLogsRealtime } from "@/lib/data/realtime";
 import { useNow } from "@/lib/hooks/useNow";
+import { backFor } from "@/lib/nav";
 import { planStart } from "@/lib/rules/illnessForm";
@@ -155,6 +156,3 @@ export function EpisodeListScreen({
     <main className="mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2 pb-4">
-      <PageHeader
-        title="Đợt ốm"
-        back={{ href: "/suc-khoe", label: "Lớn lên" }}
-      />
+      <PageHeader title="Đợt ốm" back={backFor("/dot-om")} />
       {waitingForNetwork(episodes) ? (
diff --git a/components/illness/EpisodeScreen.tsx b/components/illness/EpisodeScreen.tsx
index d990611..846ae02 100644
--- a/components/illness/EpisodeScreen.tsx
+++ b/components/illness/EpisodeScreen.tsx
@@ -21,2 +21,3 @@ import { useLogsRealtime } from "@/lib/data/realtime";
 import { useNow } from "@/lib/hooks/useNow";
+import { type Back, backFor } from "@/lib/nav";
 import type { LogLike } from "@/lib/rules/describeLog";
@@ -117,2 +118,3 @@ export function EpisodeScreen({
   id,
+  back = backFor("/dot-om/chi-tiet"),
 }: {
@@ -122,2 +124,4 @@ export function EpisodeScreen({
   id: string | null;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
 }) {
@@ -166,3 +170,3 @@ export function EpisodeScreen({
         title="Đợt ốm"
-        back={{ href: LIST, label: "Đợt ốm" }}
+        back={back}
         action={
diff --git a/components/install/InstallGuide.tsx b/components/install/InstallGuide.tsx
index e378f75..a741cec 100644
--- a/components/install/InstallGuide.tsx
+++ b/components/install/InstallGuide.tsx
@@ -5,2 +5,3 @@ import { BrandMark } from "@/components/brand/BrandMark";
 import { OnlineOnly } from "@/components/OnlineOnly";
+import { BackFromAddress } from "@/components/nav/BackFromAddress";
 import { DevicePushControl } from "@/components/push/DevicePushControl";
@@ -10,2 +11,3 @@ import { ListGroup } from "@/components/ui/ListGroup";
 import { PageHeader } from "@/components/ui/PageHeader";
+import { type Back, backFor } from "@/lib/nav";
 
@@ -31,4 +33,7 @@ export function InstallGuideView({
   standalone,
+  back = backFor("/cai-app"),
 }: {
   standalone: boolean | null;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
 }) {
@@ -36,3 +41,3 @@ export function InstallGuideView({
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader title="Cài Kim Bun" back={{ href: "/", label: "Quay lại" }} />
+      <PageHeader title="Cài Kim Bun" back={back} />
       <BrandMark size="md" heading={false} />
@@ -86,3 +91,12 @@ export function InstallGuide() {
   useEffect(() => setStandalone(isStandalone()), []);
-  return <InstallGuideView standalone={standalone} />;
+  // Spec 2026-12-24 (lần 2) R39, R40. The page has no gate, so the static
+  // HTML holds the guide itself with its default back button.
+  return (
+    <BackFromAddress
+      page="/cai-app"
+      fallback={<InstallGuideView standalone={standalone} />}
+    >
+      {(back) => <InstallGuideView standalone={standalone} back={back} />}
+    </BackFromAddress>
+  );
 }
diff --git a/components/music/MusicScreen.tsx b/components/music/MusicScreen.tsx
index 7cfaba0..1736601 100644
--- a/components/music/MusicScreen.tsx
+++ b/components/music/MusicScreen.tsx
@@ -16,2 +16,3 @@ import { useOnline } from "@/lib/hooks/useOnline";
 import { useYouTubeOpener } from "@/lib/hooks/useYouTubeOpener";
+import { backFor } from "@/lib/nav";
 import {
@@ -77,6 +78,3 @@ export function MusicScreen({
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader
-        title="Nhạc cho bé"
-        back={{ href: "/tien-ich", label: "Tiện ích" }}
-      />
+      <PageHeader title="Nhạc cho bé" back={backFor("/nhac")} />
       <Segmented
diff --git a/components/nav/BackFromAddress.tsx b/components/nav/BackFromAddress.tsx
new file mode 100644
index 0000000..022187e
--- /dev/null
+++ b/components/nav/BackFromAddress.tsx
@@ -0,0 +1,38 @@
+"use client";
+
+import { useSearchParams } from "next/navigation";
+import { type ReactNode, Suspense } from "react";
+import { GateLoading } from "@/components/AuthGate";
+import { type Back, type BackPage, backFor } from "@/lib/nav";
+
+function FromAddress({
+  page,
+  children,
+}: {
+  page: BackPage;
+  children: (back: Back) => ReactNode;
+}) {
+  return <>{children(backFor(page, useSearchParams()))}</>;
+}
+
+// Spec 2026-12-24 (lần 2) R40: hands a page its back button, read from the
+// `tu` of the address. Reading the address in a prerendered page needs a
+// Suspense boundary
+// (node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md):
+// the static HTML holds the fallback, and the page itself renders in the
+// browser.
+export function BackFromAddress({
+  page,
+  fallback = <GateLoading />,
+  children,
+}: {
+  page: BackPage;
+  fallback?: ReactNode;
+  children: (back: Back) => ReactNode;
+}) {
+  return (
+    <Suspense fallback={fallback}>
+      <FromAddress page={page}>{children}</FromAddress>
+    </Suspense>
+  );
+}
diff --git a/components/noise/NoiseScreen.tsx b/components/noise/NoiseScreen.tsx
index 615e0f0..09f21f1 100644
--- a/components/noise/NoiseScreen.tsx
+++ b/components/noise/NoiseScreen.tsx
@@ -7,2 +7,3 @@ import { PageHeader } from "@/components/ui/PageHeader";
 import { Segmented } from "@/components/ui/Segmented";
+import { backFor } from "@/lib/nav";
 import {
@@ -131,6 +132,3 @@ export function NoiseScreen() {
     <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
-      <PageHeader
-        title="Tiếng ồn trắng"
-        back={{ href: "/tien-ich", label: "Tiện ích" }}
-      />
+      <PageHeader title="Tiếng ồn trắng" back={backFor("/on-trang")} />
       <Glass as="section" className="flex flex-col gap-4 p-4">
diff --git a/components/report/ReportPage.tsx b/components/report/ReportPage.tsx
index 3b178c9..e06a78a 100644
--- a/components/report/ReportPage.tsx
+++ b/components/report/ReportPage.tsx
@@ -5,2 +5,3 @@ import { Suspense } from "react";
 import { AuthGate, GateLoading } from "@/components/AuthGate";
+import { backFor } from "@/lib/nav";
 import { ReportScreen } from "./ReportScreen";
@@ -8,3 +9,6 @@ import { ReportScreen } from "./ReportScreen";
 function Report() {
-  const dot = useSearchParams().get("dot");
+  const params = useSearchParams();
+  const dot = params.get("dot");
+  // Spec 2026-12-24 (lần 2) R39: opened from an episode or from Tăng trưởng.
+  const back = backFor("/bao-cao", params);
   return (
@@ -12,3 +16,5 @@ function Report() {
       {({ ctx }) =>
-        ctx?.baby ? <ReportScreen baby={ctx.baby} dot={dot} /> : null
+        ctx?.baby ? (
+          <ReportScreen baby={ctx.baby} dot={dot} back={back} />
+        ) : null
       }
diff --git a/components/report/ReportScreen.tsx b/components/report/ReportScreen.tsx
index 31e3509..ead2df8 100644
--- a/components/report/ReportScreen.tsx
+++ b/components/report/ReportScreen.tsx
@@ -19,2 +19,3 @@ import { useNow } from "@/lib/hooks/useNow";
 import { useVaccineDoses } from "@/lib/data/vaccines";
+import { type Back, backFor } from "@/lib/nav";
 import {
@@ -58,2 +59,3 @@ export function ReportScreen({
   dot = null,
+  back = backFor("/bao-cao"),
 }: {
@@ -61,2 +63,4 @@ export function ReportScreen({
   dot?: string | null;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
 }) {
@@ -156,6 +160,3 @@ export function ReportScreen({
       <div className="flex flex-col gap-[18px] print:hidden">
-        <PageHeader
-          title="Báo cáo cho bác sĩ"
-          back={{ href: "/suc-khoe", label: "Lớn lên" }}
-        />
+        <PageHeader title="Báo cáo cho bác sĩ" back={back} />
         <Segmented
diff --git a/components/stats/StatsScreen.tsx b/components/stats/StatsScreen.tsx
index c621136..0200855 100644
--- a/components/stats/StatsScreen.tsx
+++ b/components/stats/StatsScreen.tsx
@@ -25,2 +25,3 @@ import {
 } from "@/lib/rules/dailyStats";
+import { type Back, backFor } from "@/lib/nav";
 import { vnDayRange } from "@/lib/rules/days";
@@ -104,3 +105,10 @@ const RANGES = [
 
-export function StatsScreen({ baby }: { baby: Baby }) {
+export function StatsScreen({
+  baby,
+  back = backFor("/thong-ke"),
+}: {
+  baby: Baby;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
+}) {
   const now = useNow(60_000);
@@ -121,3 +129,3 @@ export function StatsScreen({ baby }: { baby: Baby }) {
         title="Thống kê"
-        back={{ href: "/suc-khoe", label: "Lớn lên" }}
+        back={back}
         action={
diff --git a/components/triage/TriageScreen.tsx b/components/triage/TriageScreen.tsx
index d738450..9b7c64d 100644
--- a/components/triage/TriageScreen.tsx
+++ b/components/triage/TriageScreen.tsx
@@ -14,2 +14,3 @@ import { useEmergencyContacts } from "@/lib/data/emergency";
 import { useRecentLogs } from "@/lib/data/logs";
+import { type Back, backFor } from "@/lib/nav";
 import { wetDiapersInWindow } from "@/lib/rules/ratings";
@@ -47,3 +48,10 @@ type Outcome = {
 
-export function TriageScreen({ baby }: { baby: Baby }) {
+export function TriageScreen({
+  baby,
+  back = backFor("/trieu-chung"),
+}: {
+  baby: Baby;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
+}) {
   const now = new Date();
@@ -162,6 +170,3 @@ export function TriageScreen({ baby }: { baby: Baby }) {
     >
-      <PageHeader
-        title={TRIAGE.title}
-        back={{ href: "/suc-khoe", label: "Lớn lên" }}
-      />
+      <PageHeader title={TRIAGE.title} back={back} />
       <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
```

- [x] **Step 4: Chạy để thấy test xanh, build, và kiểm cuối plan D2**

Kết quả khi thực thi: lệnh đầu: không dòng × nào; Test Files 248 passed (248), Tests 2655 passed (2655); tsc sạch; `9`. Lệnh thứ hai: `exit 0`; `7`; `1` (log build không có dòng error hay warn nào). Commit c4d45b0 (commit thứ mười trên `a6c3354`). Thực thi ngày 2026-12-25, người dùng bảo "Chạy plan D2"; chưa push, chưa đụng `main`; bốn file plan D1–D4 vẫn untracked.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck; git log --oneline a6c3354..HEAD | wc -l`
Expected: không dòng `×` nào; `Test Files  248 passed (248)`, `Tests  2655 passed (2655)` (hai tệp test mới); `tsc --noEmit` không in lỗi; `9` (commit `feat` của task này chưa tạo).

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; grep -cE "○ /(khan-cap|trieu-chung|thong-ke|tang-truong/chieu-cao|cai-app|dot-om/chi-tiet|bao-cao)$" "${TMPDIR:-/tmp}/kb-build.log"; grep -o "Quay lại</a>" .next/server/app/cai-app.html | wc -l`
Expected: `exit 0`; `7` (bảy trang đọc địa chỉ vẫn là trang tĩnh, `○`); `1` (HTML tĩnh của `/cai-app` vẫn có trang hướng dẫn với nút "Quay lại": phần `fallback` của `InstallGuide`). Đây là phép kiểm duy nhất của các ranh giới `Suspense`: người soát plan đã thử bỏ `Suspense` khỏi `BackFromAddress`, mọi test và `tsc` vẫn xanh, chỉ build hỏng (thoát 1, "useSearchParams() should be wrapped in a suspense boundary at page "/khan-cap""). Build hỏng thì không commit; sửa rồi chạy lại. (Trên bản sao, build được chạy với hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả đặt ngay trên dòng lệnh; trong repo thật các biến đó đã có sẵn.)

```bash
git add app components
git commit -m "feat(nav): the pages a link with tu opens take their back button from the address" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Sau plan này tám trang dưới Chăm sóc đã quay về "Chăm sóc", và bảy trang đích đã đọc được `tu`. Chưa liên kết nào gắn `tu`: plan D3 làm. Không push (xem Ghi chú khi thực thi).
