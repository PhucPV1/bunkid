# Kim Bun — Giao diện có tranh, plan E3: trang Sổ kỷ niệm Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Trang `/anh` là "Sổ kỷ niệm": một cột thẻ ảnh lớn có tên, ngày và tuổi, ghi chú, mới nhất ở trên; nút "Thêm" ở đầu trang mở sheet "Thêm kỷ niệm"; màn xem ảnh hiện tên, và người thêm ảnh hoặc chủ gia đình sửa được tên và ghi chú ngay tại đó. Cách gom ảnh theo tháng tuổi bị bỏ.

**Architecture:** `PhotosScreen` chỉ còn lo dữ liệu, các trạng thái và việc mở hai sheet; nó chia danh sách thành lô bằng `photoBatches` và giao mỗi lô cho `MemoryBatch`. Màn xem ảnh (`PhotoViewer`) nhận dòng ảnh mà trang tìm lại theo `id` trong danh sách đang có, nên sau khi lưu nó hiện ngay tên mới. Biểu mẫu sửa là `PhotoEditForm`, một component riêng để test được.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun, Supabase CLI 2.122.0 cho bước kiểm cuối. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh`, ngay sau plan E2 (12 commit sau `da36029`). Baseline: `Test Files  244 passed (244)`, `Tests  2514 passed (2514)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; mốc E cắt làm ba; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A–D2 | A, B, C, D | Bộ tranh; icon màu; trang Hôm nay; tab và trang Lớn lên. Đã xong (đầu nhánh `da36029`). | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md` … `-d2.md` |
| E1 | E, phần một | Cột `title` của bảng ảnh; luật và phần dữ liệu của Sổ kỷ niệm. Giao diện chưa đổi. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-e1.md` |
| E2 | E, phần hai | Ba khối mới: nút "Thêm", thẻ kỷ niệm, sheet "Thêm kỷ niệm". Chưa nằm trên trang. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-e2.md` |
| E3 | E, phần ba | Trang Sổ kỷ niệm, màn xem ảnh có chỗ sửa tên; dọn luật cũ; kiểm cuối. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-e3.md` |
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
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-e3.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, các file plan và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Plan F commit chúng khi người dùng đồng ý. Không push trước đó.
- **Không chạy `supabase db push`.** Migration của mốc E chỉ được áp lên cơ sở dữ liệu thật bởi người dùng (bước thủ công M1 của spec), trước khi nhánh này lên `main`. Các lệnh `db:` trong plan chỉ đụng Supabase cục bộ trong Docker.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R62 (trừ nhãn nút quay lại, đã xong), R64–R68 trên trang, R110 của biểu mẫu sửa, R111, phần giao diện của R113; tests T22, T23 |
| Task 2 | R69 |
| Task 3 | Lượt chạy của T26 cho mốc E, cùng pgTAP; nhìn trang trong trình duyệt |
| Đã xong ở plan A–E2 | R1–R48, R60, R61, R63, R70, R100–R109, R112, R110 của biểu mẫu thêm; T1–T21, T28 |
| Not in this plan | R80–R82, R90–R92; T24, T25; M1–M11; T26 lần cuối — plan F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R62: nút quay lại của trang `/anh` là `{ href: "/suc-khoe", label: "Lớn lên" }` | Đã làm ở plan D2; mốc E không đụng lại | Ghi ở Spec Deviations của plan D2 | gap filled — assistant (đã duyệt cùng plan D2) |
| R61: lời gọi thêm ảnh ghi cả `title` | `uploadPhoto` chỉ gửi cột `title` khi có tên; ảnh không tên được gửi y như trước khi có cột | Kết quả trong cơ sở dữ liệu giống nhau (`title` là `null`). Nếu code chạy trước khi bước M1 xong, ảnh không tên, kể cả ảnh đơn thuốc của lần khám, vẫn lưu được | gap filled — assistant |
| R111: khi mất mạng, thông báo cần mạng hiện thay cho nút "Lưu" | Hai ô và nút "Lưu" nằm trong `OnlineOnly` như spec nói; `OnlineOnly` hiện dòng thông báo và khóa chúng (nút "Lưu" vẫn hiện, mờ). Nút "Hủy" nằm ngoài khối đó nên mất mạng vẫn bấm được | Đó là cách `OnlineOnly` làm ở mọi nơi trong app. "Hủy" phải bấm được vì nút "Sửa tên và ghi chú" vẫn mở được biểu mẫu khi mất mạng | gap filled — assistant |
| R64, R67 không nói gì khi đóng sheet lúc đang làm dở, và về chân sheet ở dạng sửa | Sheet "Thêm kỷ niệm" hỏi lại trước khi đóng nếu đã chọn ảnh; màn xem ảnh hỏi lại nếu đang ở dạng sửa. Dùng câu hỏi sẵn có của `Sheet` (`dirty`). Ở dạng sửa, hai nút "Sửa tên và ghi chú" và "Xóa ảnh" ở chân sheet tạm ẩn. Câu "Đã tải ảnh lên." của biểu mẫu cũ không còn, vì sheet đóng khi lưu xong (R64) | Một cú vuốt xuống nhầm không làm mất ảnh đã chọn hay chữ đã gõ; các sheet ghi khác của app đã làm vậy | gap filled — assistant |
| R61, R65, R68 không nói thứ tự báo lỗi của biểu mẫu, khoảng cách các dòng trong thân thẻ, và hình của khối chờ | Biểu mẫu báo lỗi ngày chụp trước, rồi tên, rồi ghi chú. Tên, dòng ngày, ghi chú cách nhau 4 px. Khối chờ lúc đang tải có tỉ lệ 5:4, bo 28 px, hai khối cách nhau 16 px. Ảnh bị xóa ở máy khác trong lúc đang xem: màn xem tự đóng khi dòng ảnh rời danh sách | Tỉ lệ 5:4 gần với một thẻ có ảnh 5:3 và hai dòng chữ; màn xem đọc dòng ảnh từ danh sách (R66) nên không còn gì để hiện | gap filled — assistant |
| R69: xóa `groupByAgeMonth` và test của nó | Xóa thêm `monthLabel` và `ageMonthsOn`, hai hàm chỉ `groupByAgeMonth` dùng | Không còn nơi nào gọi | gap filled — assistant |
| §7.2: M1 (người dùng đẩy migration), M8 (thêm kỷ niệm thật, đặt tên ảnh cũ, thử tài khoản khác) | Không làm trong các plan này. Plan F nhắc M1 trước khi hỏi đưa nhánh lên `main`, và ghi M8 vào checklist | Cả hai cần cơ sở dữ liệu thật và điện thoại; `supabase db push` do người dùng tự chạy (§3.1) | gap filled — assistant |

Hàng 3, hàng 4 (màn xem ảnh), hàng 5 (khối chờ, màn xem tự đóng) và hàng 6 được làm ở plan này; các hàng khác đã xong ở plan D2, E1, E2, hoặc thuộc plan F. Chúng được ghi ở cả ba plan để người duyệt thấy trọn mốc E một lần.

## Contracts with Other Plans

**Consumes** (từ plan E1 và E2): `PhotoRow.title`; `memoryLine`, `parsePhotoText`, `photoBatches`; `usePhotoActions(…).edit`; `AddPill`; `MemoryBatch`; `AddMemorySheet`. Đã có trên nhánh: `usePhotos`, `usePhotosUsage`, `usage`, `Sheet`, `OnlineOnly`, `EmptyState`, `ErrorCard`, `Skeleton`, `formatDayFull`.

**Produces** (cho plan F):

- `components/photos/PhotosScreen.tsx`: `PhotosScreen({ baby, userId, isOwner })` (props không đổi); `PhotoViewer({ photo, url, baby, canDelete, onClose })` (props không đổi; `components/illness/VisitsCard.tsx` vẫn dùng nó với `canDelete={false}`); `PhotoEditForm({ photo, baby, onDone, onCancel })`; `viewedPhoto(rows: PhotoRow[], id: string | null): PhotoRow | undefined`.
- `lib/rules/photos.ts` không còn `groupByAgeMonth`, `monthLabel`, `ageMonthsOn`.
- Việc để lại cho plan F: `docs/device-checklist.md` còn ba chỗ cũ (dòng mong đợi "Đã tải ảnh lên." và nhóm "N tháng tuổi", và lối vào "Tiện ích → Ảnh"); Sổ kỷ niệm vào bước kiểm 375 px và 390 px (M6).
- Việc để lại cho plan F: bước M1 (người dùng chạy `bunx supabase db push --linked` cho migration `20261224000100_photo_title.sql`) phải xong trước khi nhánh lên `main`; bước M8 vào checklist Bước 44.

---

### Task 1: Trang Sổ kỷ niệm và màn xem ảnh (spec R62, R64–R68)

**Files:**

- Modify: `components/photos/PhotosScreen.tsx`, `components/illness/VisitSheet.tsx`, `lib/data/photos.ts` (một chú thích)
- Test: `components/photos/photos.test.tsx`, `components/illness/visitsheet.test.tsx`

**Interfaces:**

- Consumes: mọi thứ của plan E1 và E2.
- Produces: `PhotosScreen`, `PhotoViewer` với giao diện mới; `PhotoEditForm({ photo, baby, onDone, onCancel })`; `viewedPhoto(rows, id)`.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && ls components/ui/AddPill.tsx components/photos/MemoryCard.tsx components/photos/AddMemorySheet.tsx`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `tsc --noEmit` không in lỗi, `Test Files  244 passed (244)`, `Tests  2514 passed (2514)`, và ba tệp của plan E2 có mặt.

- [x] **Step 1: Sửa test (patch 1)**

Bốn hook của `lib/data/photos.ts` và `useOnline` được thay bằng vật thế, để test vẽ được danh sách đã tải, kho đầy, và lúc mất mạng. Test của thẻ và của biểu mẫu thêm đã có ở plan E2.

```diff
diff --git a/components/illness/visitsheet.test.tsx b/components/illness/visitsheet.test.tsx
index 9f6e3f6..4b598ee 100644
--- a/components/illness/visitsheet.test.tsx
+++ b/components/illness/visitsheet.test.tsx
@@ -177,3 +177,3 @@ describe("VisitSheetView", () => {
     expect(html).toContain(
-      "Kho ảnh đã đầy. Xóa bớt ảnh ở trang Ảnh để thêm ảnh mới.",
+      "Kho ảnh đã đầy. Xóa bớt ảnh ở Sổ kỷ niệm để thêm ảnh mới.",
     );
diff --git a/components/photos/photos.test.tsx b/components/photos/photos.test.tsx
index dc4de07..5d1f2f5 100644
--- a/components/photos/photos.test.tsx
+++ b/components/photos/photos.test.tsx
@@ -1,8 +1,31 @@
-import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
 import type { ReactNode } from "react";
 import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
+import { beforeEach, describe, expect, it, vi } from "vitest";
 import type { Baby, PhotoRow } from "@/lib/supabase/rows";
-import { PhotosScreen, PhotoViewer } from "./PhotosScreen";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import {
+  PhotoEditForm,
+  PhotosScreen,
+  PhotoViewer,
+  viewedPhoto,
+} from "./PhotosScreen";
 
+const state = vi.hoisted(() => ({
+  photos: {} as Record<string, unknown>,
+  usage: 0,
+  urls: undefined as Record<string, string> | undefined,
+  online: true,
+}));
+const usePhotoUrls = vi.hoisted(() => vi.fn());
+const idle = { isPending: false, mutate: () => {} };
+
+vi.mock("@/lib/data/photos", () => ({
+  usePhotos: () => state.photos,
+  usePhotosUsage: () => ({ data: state.usage }),
+  usePhotoUrls,
+  usePhotoActions: () => ({ upload: idle, edit: idle, remove: idle }),
+}));
+vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => state.online }));
+
+const MB = 1024 ** 2;
 const baby = {
@@ -13,25 +36,149 @@ const baby = {
 } as Baby;
-const wrap = (node: ReactNode) =>
+const photo = (id: string, extra: Partial<PhotoRow> = {}) =>
+  ({
+    id,
+    baby_id: "b1",
+    storage_path: `f1/b1/${id}.jpg`,
+    taken_on: "2026-11-01",
+    title: null,
+    caption: null,
+    visit_id: null,
+    created_by: "u1",
+    ...extra,
+  }) as PhotoRow;
+const LOADING = { data: undefined, isPending: true, fetchStatus: "fetching" };
+const loaded = (data: PhotoRow[]) => ({
+  data,
+  isPending: false,
+  isError: false,
+  fetchStatus: "idle",
+});
+const screen = (userId = "u1", isOwner = false) =>
   renderToStaticMarkup(
-    <QueryClientProvider client={new QueryClient()}>
-      {node}
-    </QueryClientProvider>,
+    <PhotosScreen baby={baby} userId={userId} isOwner={isOwner} />,
   );
+const html = (node: ReactNode) => renderToStaticMarkup(node);
+const CARD =
+  '<button type="button" aria-label="LABEL" class="glass flex flex-col overflow-hidden rounded-[28px] text-left text-ink">';
+
+beforeEach(() => {
+  state.photos = LOADING;
+  state.usage = 0;
+  state.urls = undefined;
+  state.online = true;
+  usePhotoUrls.mockReset();
+  usePhotoUrls.mockImplementation(() => ({ data: state.urls }));
+});
 
+// Spec 2026-12-24 R62, R65, R68.
 describe("PhotosScreen", () => {
-  it("a header, a usage bar on the line colour, a glass upload card and skeletons while loading", () => {
-    const html = wrap(<PhotosScreen baby={baby} userId="u1" isOwner />);
-    // Spec 2026-12-24 R33, R62: the photos belong to Lớn lên.
-    expect(html).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
-    expect(html).not.toContain('href="/tien-ich"');
-    expect(html).toContain(">Ảnh của bé</h1>");
-    expect(html).toContain("bg-line");
-    expect(html).not.toContain("bg-soft");
-    expect(html).toMatch(
-      /<label class="[^"]*rounded-full[^"]*">.*Chọn ảnh<input type="file" accept="image\/\*" class="sr-only"/,
+  it("is titled Sổ kỷ niệm, goes back to Lớn lên, and has the Thêm pill in its header", () => {
+    const page = screen();
+    expect(page).toContain(">Sổ kỷ niệm</h1>");
+    expect(page).not.toContain("Ảnh của bé");
+    expect(page).toMatch(/<a[^>]*href="\/suc-khoe"[^>]*>.*Lớn lên<\/a>/);
+    expect(page).not.toContain('href="/tien-ich"');
+    expect(page).toMatch(
+      /<h1[^>]*>Sổ kỷ niệm<\/h1><button type="button" aria-label="Thêm kỷ niệm" class="[^"]*bg-accent[^"]*">.*?Thêm<\/button><\/div>/,
     );
-    expect(html).not.toContain(">Chọn ảnh</span>");
-    expect(html).toContain("bg-accent-text");
-    expect(html).toContain(">Tải ảnh lên</button>");
-    expect(html.match(/aspect-square/g)?.length).toBeGreaterThanOrEqual(6);
+  });
+
+  it("keeps the usage bar and its line right under the header", () => {
+    const page = screen();
+    expect(page).toContain("h-2 overflow-hidden rounded-full bg-line");
+    expect(page).toContain("bg-accent-text");
+    expect(page.indexOf("</header>")).toBeLessThan(page.indexOf("bg-line"));
+    expect(page.indexOf("bg-line")).toBeLessThan(page.indexOf("aspect-[5/4]"));
+  });
+
+  it("has no form on the page any more: nothing is open until Thêm is pressed", () => {
+    state.photos = loaded([photo("p1")]);
+    const page = screen();
+    expect(page).not.toContain('type="file"');
+    expect(page).not.toContain("Tải ảnh lên");
+    expect(page).not.toContain("<dialog");
+    expect(page).not.toContain("<form");
+  });
+
+  it("a full store has no Thêm pill, and says so in its line", () => {
+    state.usage = 1000 * MB;
+    const page = screen();
+    expect(page).not.toContain("Thêm kỷ niệm");
+    expect(page).not.toContain("bg-accent px-4");
+    expect(page).toContain('role="status"');
+    expect(page).toContain("bg-danger");
+  });
+
+  it("loading: two card-sized blocks, no grid of squares", () => {
+    const page = screen();
+    expect(page.match(/aspect-\[5\/4\] rounded-\[28px\]/g)).toHaveLength(2);
+    expect(page).not.toContain("aspect-square");
+    expect(page).not.toContain("grid-cols-3");
+    expect(usePhotoUrls).not.toHaveBeenCalled();
+  });
+
+  it("offline at start and after an error: the words they had before", () => {
+    state.photos = { ...LOADING, fetchStatus: "paused" };
+    expect(screen()).toContain(">Cần mạng để tải ảnh.</p>");
+    state.photos = {
+      data: undefined,
+      isPending: false,
+      isError: true,
+      error: new Error("boom"),
+      fetchStatus: "idle",
+    };
+    const failed = screen();
+    expect(failed).toContain(">Thử lại</button>");
+    expect(failed).not.toContain("aspect-[5/4]");
+  });
+
+  it("no photo: the image icon and Chưa có kỷ niệm nào.", () => {
+    state.photos = loaded([]);
+    const page = screen();
+    expect(page).toContain(">Chưa có kỷ niệm nào.</p>");
+    expect(page).toContain(`d="${ICON_PATHS.image}"`);
+    expect(page).not.toContain("Chưa có ảnh nào");
+  });
+
+  it("the memories are one column of cards, 16 px apart, in the order of the list", () => {
+    state.photos = loaded([
+      photo("p3", { title: "Ba", taken_on: "2026-12-01" }),
+      photo("p2", { title: "Hai", taken_on: "2026-10-05" }),
+      photo("p1", { title: "Một", taken_on: "2026-11-20" }),
+    ]);
+    const page = screen();
+    expect(page).toContain(
+      `<div class="flex flex-col gap-4">${CARD.replace("LABEL", "Ba")}`,
+    );
+    const order = [">Ba<", ">Hai<", ">Một<"].map((t) => page.indexOf(t));
+    expect(order.every((i) => i >= 0)).toBe(true);
+    expect([...order].sort((a, b) => a - b)).toEqual(order);
+    expect(page.match(/rounded-\[28px\] text-left/g)).toHaveLength(3);
+    // No headings by month of age any more.
+    expect(page).not.toContain("<h2");
+    expect(page).not.toContain("tháng tuổi");
+    expect(page).not.toContain("grid-cols-3");
+  });
+
+  it("signs the photos in runs of 24, in list order", () => {
+    const rows = Array.from({ length: 30 }, (_, i) => photo(`p${i}`));
+    state.photos = loaded(rows);
+    screen();
+    expect(usePhotoUrls.mock.calls.map(([paths]) => paths.length)).toEqual([
+      24, 6,
+    ]);
+    expect(usePhotoUrls.mock.calls.flatMap(([paths]) => paths)).toEqual(
+      rows.map((row) => row.storage_path),
+    );
+  });
+
+  it("a card shows its photo once the link is known, a grey block until then", () => {
+    state.photos = loaded([photo("p1"), photo("p2")]);
+    state.urls = { "f1/b1/p1.jpg": "https://example.test/p1.jpg" };
+    const page = screen();
+    expect(page).toContain(
+      '<img src="https://example.test/p1.jpg" alt="" loading="lazy" class="aspect-[5/3] w-full object-cover"/>',
+    );
+    expect(page.match(/<img /g)).toHaveLength(1);
+    expect(page.match(/aspect-\[5\/3\] w-full rounded-none/g)).toHaveLength(1);
   });
@@ -39,18 +186,11 @@ describe("PhotosScreen", () => {
 
+// Spec 2026-12-24 R66, R113.
 describe("PhotoViewer", () => {
-  it("a sheet titled with the date, the photo, and a red Xóa ảnh", () => {
-    const photo = {
-      id: "p1",
-      baby_id: "b1",
-      storage_path: "f1/p1.jpg",
-      taken_on: "2026-11-01",
-      caption: "Bun cười",
-      created_by: "u1",
-    } as PhotoRow;
-    const html = wrap(
+  const viewer = (row: PhotoRow, canDelete: boolean) =>
+    html(
       <PhotoViewer
-        photo={photo}
+        photo={row}
         url="https://example.test/p1.jpg"
         baby={baby}
-        canDelete
+        canDelete={canDelete}
         onClose={() => {}}
@@ -58,9 +198,134 @@ describe("PhotoViewer", () => {
     );
-    expect(html).toContain("<dialog");
-    expect(html).toContain(">01/11/2026</h2>");
-    expect(html).toContain('src="https://example.test/p1.jpg"');
-    expect(html).toContain(">Bun cười</p>");
-    expect(html).toContain(">Xóa ảnh</button>");
-    expect(html).toContain("text-danger!");
-    expect(html).not.toContain(">Đóng</button>");
+
+  it("is titled with the name; under the photo, the day and age, then the note", () => {
+    const out = viewer(
+      photo("p1", { title: "Biết lẫy", caption: "Ở nhà bà" }),
+      true,
+    );
+    expect(out).toContain("<dialog");
+    expect(out).toContain(">Biết lẫy</h2>");
+    expect(out).not.toContain(">01/11/2026</h2>");
+    const order = [
+      'src="https://example.test/p1.jpg"',
+      ">01/11/2026 · 1 tháng 22 ngày</p>",
+      ">Ở nhà bà</p>",
+    ].map((t) => out.indexOf(t));
+    expect(order.every((i) => i >= 0)).toBe(true);
+    expect([...order].sort((a, b) => a - b)).toEqual(order);
+  });
+
+  it("without a name it is titled with the day, as before", () => {
+    const out = viewer(photo("p1"), true);
+    expect(out).toContain(">01/11/2026</h2>");
+    expect(out).toContain(">01/11/2026 · 1 tháng 22 ngày</p>");
+  });
+
+  it("with the right to change it: Sửa tên và ghi chú above a red Xóa ảnh", () => {
+    const out = viewer(photo("p1"), true);
+    const edit = out.indexOf(">Sửa tên và ghi chú</button>");
+    const remove = out.indexOf(">Xóa ảnh</button>");
+    expect(edit).toBeGreaterThan(-1);
+    expect(remove).toBeGreaterThan(edit);
+    expect(out).toContain("text-danger!");
+    expect(out).not.toContain(">Đóng</button>");
+    // It opens as a view: no form yet.
+    expect(out).not.toContain("<form");
+  });
+
+  // Spec 2026-12-24 Non-Goals: "Khi bé ốm" is unchanged. VisitsCard shows a
+  // prescription with this viewer.
+  it("a photo of a doctor's visit is shown as before: the day as title, no day-and-age line", () => {
+    const out = viewer(
+      photo("p1", { visit_id: "v1", caption: "Đơn thuốc" }),
+      false,
+    );
+    expect(out).toContain(">01/11/2026</h2>");
+    expect(out).not.toContain("tabular-nums");
+    expect(out).not.toContain("1 tháng 22 ngày");
+    expect(out).toContain(">Đơn thuốc</p>");
+    expect(out).not.toContain("Sửa tên và ghi chú");
+  });
+
+  it("a row that has no visit field at all is a memory: it keeps the line", () => {
+    const { visit_id: _, ...old } = photo("p1");
+    expect(viewer(old as PhotoRow, false)).toContain(
+      ">01/11/2026 · 1 tháng 22 ngày</p>",
+    );
+  });
+
+  it("without that right: neither button", () => {
+    const out = viewer(photo("p1", { title: "Biết lẫy" }), false);
+    expect(out).not.toContain("Sửa tên và ghi chú");
+    expect(out).not.toContain("Xóa ảnh");
+    expect(out).toContain(">Biết lẫy</h2>");
+  });
+});
+
+// Spec 2026-12-24 R67, R111.
+describe("PhotoEditForm", () => {
+  const edit = (row: PhotoRow) =>
+    html(
+      <PhotoEditForm
+        photo={row}
+        baby={baby}
+        onDone={() => {}}
+        onCancel={() => {}}
+      />,
+    );
+
+  it("has the name and the note filled in, then Lưu and Hủy", () => {
+    const out = edit(photo("p1", { title: "Biết lẫy", caption: "Ở nhà bà" }));
+    expect(out).toMatch(
+      /Tên \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="60" value="Biết lẫy"\/>/,
+    );
+    expect(out).toMatch(
+      /Ghi chú \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="200" value="Ở nhà bà"\/>/,
+    );
+    expect(out.match(/<input /g)).toHaveLength(2);
+    expect(out).not.toContain('type="date"');
+    const save = out.indexOf(">Lưu</button>");
+    const cancel = out.indexOf(">Hủy</button>");
+    expect(save).toBeGreaterThan(-1);
+    expect(cancel).toBeGreaterThan(save);
+    expect(out).toMatch(/<button type="submit"[^>]*>Lưu<\/button>/);
+    expect(out).toMatch(/<button type="button"[^>]*>Hủy<\/button>/);
+  });
+
+  it("a photo with neither starts with two empty fields", () => {
+    const out = edit(photo("p1"));
+    expect(out.match(/value=""/g)).toHaveLength(2);
+  });
+
+  it("offline: the fields and Lưu are off under the needs-network note; Hủy still works", () => {
+    state.online = false;
+    const out = edit(photo("p1"));
+    expect(out).toMatch(
+      /^<div class="flex flex-col gap-3"><fieldset disabled=""/,
+    );
+    expect(out).toContain("Cần kết nối mạng để thay đổi các mục dưới đây.");
+    // Lưu is inside the disabled block, Hủy after it.
+    expect(out).toMatch(
+      />Lưu<\/button><\/form><\/fieldset><button type="button"[^>]*>Hủy<\/button><\/div>$/,
+    );
+    state.online = true;
+    const online = edit(photo("p1"));
+    expect(online).not.toMatch(/<fieldset disabled/);
+    expect(online).not.toContain("Cần kết nối mạng");
+  });
+});
+
+// Spec 2026-12-24 R66.
+describe("viewedPhoto", () => {
+  const rows = [photo("p1"), photo("p2", { title: "Hai" })];
+
+  it("is the row the list has now for that id", () => {
+    expect(viewedPhoto(rows, "p2")).toBe(rows[1]);
+    const renamed = [rows[0], { ...rows[1], title: "Hai, tên mới" }];
+    expect(viewedPhoto(renamed, "p2")?.title).toBe("Hai, tên mới");
+  });
+
+  it("is nothing when no photo is open, or when the photo left the list", () => {
+    expect(viewedPhoto(rows, null)).toBeUndefined();
+    expect(viewedPhoto(rows, "p9")).toBeUndefined();
+    expect(viewedPhoto([], "p1")).toBeUndefined();
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/photos/photos.test.tsx components/illness/visitsheet.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: 19 dòng `×`, `Test Files  2 failed (2)`, `Tests  19 failed | 20 passed (39)`.

```bash
git add components/photos/photos.test.tsx components/illness/visitsheet.test.tsx
git commit -m "test(photos): the Sổ kỷ niệm page, and renaming in the viewer" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết lại `PhotosScreen.tsx`, và đổi một câu trong `VisitSheet.tsx` (patch 2)**

- Thanh dung lượng và dòng chữ của nó giữ nguyên. Nút "Thêm" không vẽ khi kho đầy (`used.level === "full"`).
- Các lô ảnh được gắn `key` theo vị trí: thêm một ảnh làm các lô dịch đi một chỗ, và mỗi lô giữ các đường dẫn đang có trong lúc xin đường dẫn mới. Với hơn 24 ảnh, thẻ vừa bước sang lô kế tiếp xám lại một lúc; các thẻ khác giữ ảnh của mình.
- Trang giữ `id` của ảnh đang xem và tìm dòng ảnh trong danh sách mỗi lần vẽ (`viewedPhoto`, có test). Quyền sửa và xóa vẫn là điều kiện cũ: chủ gia đình, hoặc người thêm ảnh.
- Ảnh của một lần khám (`visit_id` khác `null`, do `VisitsCard` đưa vào `PhotoViewer` với `canDelete={false}`) được hiện như trước: tiêu đề là ngày, không có dòng ngày và tuổi, không có nút. Một dòng ảnh không có trường `visit_id` (dữ liệu đọc từ bộ nhớ đệm cũ) được coi là kỷ niệm. Mục "Khi bé ốm" không đổi (Non-Goal của spec).
- Ở dạng sửa, phần dưới ảnh là `PhotoEditForm` và chân sheet không còn nút. Hai ô và nút "Lưu" nằm trong `OnlineOnly`; nút "Hủy" nằm ngoài, để mất mạng vẫn về lại được dạng xem. "Lưu" gọi `usePhotoActions(…).edit`; thành công thì về dạng xem (danh sách đã mới), lỗi thì hiện dòng `role="alert"` và giữ nguyên chữ đã gõ. Ngày chụp của ảnh đã lưu không sửa được (Non-Goal của spec).
- `UploadForm` và `PhotoGroup` bị xóa khỏi tệp. Chú thích của `usePhotoUrls` trong `lib/data/photos.ts` được sửa cho đúng cách chia lô mới.

```diff
diff --git a/components/illness/VisitSheet.tsx b/components/illness/VisitSheet.tsx
index 080209f..fce450d 100644
--- a/components/illness/VisitSheet.tsx
+++ b/components/illness/VisitSheet.tsx
@@ -257,3 +257,3 @@ export function VisitSheetView({
             <p className="px-1 text-[13px] text-muted">
-              Kho ảnh đã đầy. Xóa bớt ảnh ở trang Ảnh để thêm ảnh mới.
+              Kho ảnh đã đầy. Xóa bớt ảnh ở Sổ kỷ niệm để thêm ảnh mới.
             </p>
diff --git a/components/photos/PhotosScreen.tsx b/components/photos/PhotosScreen.tsx
index 229303e..36f0cc0 100644
--- a/components/photos/PhotosScreen.tsx
+++ b/components/photos/PhotosScreen.tsx
@@ -5,7 +5,6 @@ import { OnlineOnly } from "@/components/OnlineOnly";
 import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
-import { Button, buttonClass } from "@/components/ui/Button";
+import { AddPill } from "@/components/ui/AddPill";
+import { Button } from "@/components/ui/Button";
 import { EmptyState } from "@/components/ui/EmptyState";
 import { ErrorCard } from "@/components/ui/ErrorCard";
-import { Glass } from "@/components/ui/Glass";
-import { Icon } from "@/components/ui/Icon";
 import { PageHeader } from "@/components/ui/PageHeader";
@@ -14,19 +13,13 @@ import { Skeleton } from "@/components/ui/Skeleton";
 import { toVietnameseError } from "@/lib/data/errors";
+import { usePhotoActions, usePhotos, usePhotosUsage } from "@/lib/data/photos";
+import { formatDayFull } from "@/lib/rules/days";
 import {
-  usePhotoActions,
-  usePhotos,
-  usePhotosUsage,
-  usePhotoUrls,
-} from "@/lib/data/photos";
-import { PhotoReadError, readHead } from "@/lib/photoCompress";
-import { exifDate } from "@/lib/rules/exifDate";
-import {
-  defaultTakenOn,
-  groupByAgeMonth,
-  parsePhotoForm,
+  memoryLine,
+  parsePhotoText,
+  photoBatches,
   usage,
 } from "@/lib/rules/photos";
-import { vnDateString } from "@/lib/rules/time";
 import type { Baby, PhotoRow } from "@/lib/supabase/rows";
-import { cx } from "@/lib/ui/cx";
+import { AddMemorySheet } from "./AddMemorySheet";
+import { MemoryBatch } from "./MemoryCard";
 
@@ -39,4 +32,3 @@ const BAR = {
 
-const dmy = (day: string) => day.split("-").reverse().join("/");
-
+// Spec 2026-12-24 §5.5: the Sổ kỷ niệm page.
 export function PhotosScreen({
@@ -53,7 +45,8 @@ export function PhotosScreen({
   const total = usePhotosUsage(baby.family_id);
-  const [open, setOpen] = useState<{ photo: PhotoRow; url?: string } | null>(
-    null,
-  );
+  const [adding, setAdding] = useState(false);
+  // The viewer reads its row from the list by id, so a saved name or note
+  // shows at once (spec R66).
+  const [open, setOpen] = useState<{ id: string; url?: string } | null>(null);
+  const viewed = viewedPhoto(rows, open?.id ?? null);
   const used = usage(total.data ?? 0);
-  const groups = groupByAgeMonth(rows, baby.dob);
 
@@ -62,4 +55,13 @@ export function PhotosScreen({
       <PageHeader
-        title="Ảnh của bé"
+        title="Sổ kỷ niệm"
         back={{ href: "/suc-khoe", label: "Lớn lên" }}
+        action={
+          used.level === "full" ? undefined : (
+            <AddPill
+              label="Thêm"
+              aria-label="Thêm kỷ niệm"
+              onClick={() => setAdding(true)}
+            />
+          )
+        }
       />
@@ -79,3 +81,2 @@ export function PhotosScreen({
       </section>
-      {used.level !== "full" && <UploadForm baby={baby} />}
       {photos.isPending && photos.fetchStatus === "paused" ? (
@@ -83,5 +84,5 @@ export function PhotosScreen({
       ) : photos.isPending ? (
-        <div className="grid grid-cols-3 gap-1.5">
-          {[0, 1, 2, 3, 4, 5].map((i) => (
-            <Skeleton key={i} className="aspect-square rounded-[12px]" />
+        <div className="flex flex-col gap-4">
+          {[0, 1].map((i) => (
+            <Skeleton key={i} className="aspect-[5/4] rounded-[28px]" />
           ))}
@@ -94,19 +95,26 @@ export function PhotosScreen({
       ) : rows.length === 0 ? (
-        <EmptyState icon="image" text="Chưa có ảnh nào." />
+        <EmptyState icon="image" text="Chưa có kỷ niệm nào." />
       ) : (
-        groups.map((group) => (
-          <PhotoGroup
-            key={group.months}
-            label={group.label}
-            photos={group.photos}
-            onOpen={(photo, url) => setOpen({ photo, url })}
-          />
-        ))
+        <div className="flex flex-col gap-4">
+          {/* Keyed by position: a new photo shifts the runs, and each keeps
+              the links it already has while the new ones are signed. */}
+          {photoBatches(rows).map((batch, index) => (
+            <MemoryBatch
+              key={index}
+              photos={batch}
+              dob={baby.dob}
+              onOpen={(photo, url) => setOpen({ id: photo.id, url })}
+            />
+          ))}
+        </div>
+      )}
+      {adding && (
+        <AddMemorySheet baby={baby} onClose={() => setAdding(false)} />
       )}
-      {open && (
+      {viewed && (
         <PhotoViewer
-          photo={open.photo}
-          url={open.url}
+          photo={viewed}
+          url={open?.url}
           baby={baby}
-          canDelete={isOwner || open.photo.created_by === userId}
+          canDelete={isOwner || viewed.created_by === userId}
           onClose={() => setOpen(null)}
@@ -118,19 +126,30 @@ export function PhotosScreen({
 
-function UploadForm({ baby }: { baby: Baby }) {
+// Spec 2026-12-24 R66: the viewer shows the row the list has now, so a saved
+// name shows at once; a photo that left the list has no viewer.
+export function viewedPhoto(
+  rows: PhotoRow[],
+  id: string | null,
+): PhotoRow | undefined {
+  return id === null ? undefined : rows.find((row) => row.id === id);
+}
+
+// Spec 2026-12-24 R67: the name and the note of a saved photo. The day of a
+// saved photo cannot be changed. "Hủy" stays outside the needs-network block:
+// offline, it is the way back to the view.
+export function PhotoEditForm({
+  photo,
+  baby,
+  onDone,
+  onCancel,
+}: {
+  photo: PhotoRow;
+  baby: Baby;
+  // Saved: the list is fresh by now.
+  onDone: () => void;
+  onCancel: () => void;
+}) {
   const actions = usePhotoActions(baby.id, baby.family_id);
-  const [file, setFile] = useState<File | null>(null);
-  const [takenOn, setTakenOn] = useState("");
-  const [caption, setCaption] = useState("");
+  const [title, setTitle] = useState(photo.title ?? "");
+  const [caption, setCaption] = useState(photo.caption ?? "");
   const [message, setMessage] = useState<string | null>(null);
-  // Changing the key clears the file input after an upload.
-  const [inputKey, setInputKey] = useState(0);
-  const today = vnDateString(new Date());
-
-  async function pick(next: File | null) {
-    setFile(next);
-    setMessage(null);
-    if (!next) return;
-    const day = exifDate(await readHead(next).catch(() => new Uint8Array()));
-    setTakenOn(defaultTakenOn(day, next.lastModified, baby.dob, new Date()));
-  }
 
@@ -138,10 +157,3 @@ function UploadForm({ baby }: { baby: Baby }) {
     event.preventDefault();
-    if (!file) {
-      setMessage("Chọn một ảnh trước.");
-      return;
-    }
-    const parsed = parsePhotoForm(
-      { takenOn, caption },
-      { dob: baby.dob, today },
-    );
+    const parsed = parsePhotoText({ title, caption });
     if (!parsed.ok) {
@@ -150,15 +162,7 @@ function UploadForm({ baby }: { baby: Baby }) {
     }
-    actions.upload.mutate(
-      { file, takenOn: parsed.value.taken_on, caption: parsed.value.caption },
+    actions.edit.mutate(
+      { id: photo.id, ...parsed.value },
       {
-        onSuccess: () => {
-          setFile(null);
-          setCaption("");
-          setInputKey((k) => k + 1);
-          setMessage("Đã tải ảnh lên.");
-        },
-        onError: (e) =>
-          setMessage(
-            e instanceof PhotoReadError ? e.message : toVietnameseError(e),
-          ),
+        onSuccess: onDone,
+        onError: (e) => setMessage(toVietnameseError(e)),
       },
@@ -168,63 +172,37 @@ function UploadForm({ baby }: { baby: Baby }) {
   return (
-    <OnlineOnly>
-      <Glass as="form" onSubmit={submit} className="flex flex-col gap-3 p-4">
-        {/* The native file input shows English ("Choose File"), so it hides behind a Vietnamese button. */}
-        <label
-          className={cx(
-            buttonClass({ variant: "secondary", block: true }),
-            "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text",
+    <div className="flex flex-col gap-3">
+      <OnlineOnly>
+        <form onSubmit={submit} className="flex flex-col gap-3">
+          <label className="flex flex-col gap-1.5">
+            <span className={FIELD_LABEL}>Tên (không bắt buộc)</span>
+            <input
+              className={FIELD_INPUT}
+              maxLength={60}
+              value={title}
+              onChange={(e) => setTitle(e.target.value)}
+            />
+          </label>
+          <label className="flex flex-col gap-1.5">
+            <span className={FIELD_LABEL}>Ghi chú (không bắt buộc)</span>
+            <input
+              className={FIELD_INPUT}
+              maxLength={200}
+              value={caption}
+              onChange={(e) => setCaption(e.target.value)}
+            />
+          </label>
+          {message && (
+            <p role="alert" className="text-[15px] text-danger">
+              {message}
+            </p>
           )}
-        >
-          <Icon name="image" size={20} />
-          {file ? "Chọn ảnh khác" : "Chọn ảnh"}
-          <input
-            key={inputKey}
-            type="file"
-            accept="image/*"
-            className="sr-only"
-            onChange={(e) => void pick(e.target.files?.[0] ?? null)}
-          />
-        </label>
-        {file && (
-          <p className="truncate px-1 text-[13px] text-muted">{file.name}</p>
-        )}
-        {file && (
-          <>
-            <label className="flex flex-col gap-1.5">
-              <span className={FIELD_LABEL}>Ngày chụp</span>
-              <input
-                type="date"
-                className={FIELD_INPUT}
-                min={baby.dob}
-                max={today}
-                value={takenOn}
-                onChange={(e) => setTakenOn(e.target.value)}
-              />
-            </label>
-            <label className="flex flex-col gap-1.5">
-              <span className={FIELD_LABEL}>Ghi chú (không bắt buộc)</span>
-              <input
-                className={FIELD_INPUT}
-                maxLength={200}
-                value={caption}
-                onChange={(e) => setCaption(e.target.value)}
-              />
-            </label>
-          </>
-        )}
-        {message && (
-          <p role="status" className="text-[15px] text-ink">
-            {message}
-          </p>
-        )}
-        <Button
-          type="submit"
-          block
-          disabled={!file}
-          busy={actions.upload.isPending}
-        >
-          {actions.upload.isPending ? "Đang tải lên…" : "Tải ảnh lên"}
-        </Button>
-      </Glass>
-    </OnlineOnly>
+          <Button type="submit" block busy={actions.edit.isPending}>
+            Lưu
+          </Button>
+        </form>
+      </OnlineOnly>
+      <Button variant="secondary" block onClick={onCancel}>
+        Hủy
+      </Button>
+    </div>
   );
@@ -232,2 +210,6 @@ function UploadForm({ baby }: { baby: Baby }) {
 
+// Spec 2026-12-24 R66. `canDelete` is the right to change the photo: the one
+// who added it, or the owner of the family. The photos of a doctor's visit
+// are shown with it too, never with that right (spec 2026-11-26 §8.4), and
+// as before: no line with the day and the age under them.
 export function PhotoViewer({
@@ -247,2 +229,3 @@ export function PhotoViewer({
   const [message, setMessage] = useState<string | null>(null);
+  const [editing, setEditing] = useState(false);
   return (
@@ -251,22 +234,35 @@ export function PhotoViewer({
       onClose={onClose}
-      title={dmy(photo.taken_on)}
+      title={photo.title ?? formatDayFull(photo.taken_on)}
+      dirty={editing}
       footer={
-        canDelete ? (
-          <OnlineOnly>
+        canDelete && !editing ? (
+          <div className="flex flex-col gap-2">
             <Button
-              variant="ghost"
+              variant="secondary"
               block
-              busy={actions.remove.isPending}
-              className="text-danger!"
               onClick={() => {
-                if (window.confirm("Xóa ảnh này? Không khôi phục được."))
-                  actions.remove.mutate(photo, {
-                    onSuccess: onClose,
-                    onError: (e) => setMessage(toVietnameseError(e)),
-                  });
+                setMessage(null);
+                setEditing(true);
               }}
             >
-              Xóa ảnh
+              Sửa tên và ghi chú
             </Button>
-          </OnlineOnly>
+            <OnlineOnly>
+              <Button
+                variant="ghost"
+                block
+                busy={actions.remove.isPending}
+                className="text-danger!"
+                onClick={() => {
+                  if (window.confirm("Xóa ảnh này? Không khôi phục được."))
+                    actions.remove.mutate(photo, {
+                      onSuccess: onClose,
+                      onError: (e) => setMessage(toVietnameseError(e)),
+                    });
+                }}
+              >
+                Xóa ảnh
+              </Button>
+            </OnlineOnly>
+          </div>
         ) : undefined
@@ -284,7 +280,26 @@ export function PhotoViewer({
         )}
-        {photo.caption && <p className="text-base text-ink">{photo.caption}</p>}
-        {message && (
-          <p role="alert" className="text-[15px] text-danger">
-            {message}
-          </p>
+        {editing ? (
+          <PhotoEditForm
+            photo={photo}
+            baby={baby}
+            onDone={() => setEditing(false)}
+            onCancel={() => setEditing(false)}
+          />
+        ) : (
+          <>
+            {/* A row read before visits existed may lack the field. */}
+            {!photo.visit_id && (
+              <p className="text-[13px] leading-[18px] text-muted tabular-nums">
+                {memoryLine(baby.dob, photo.taken_on)}
+              </p>
+            )}
+            {photo.caption && (
+              <p className="text-base text-ink">{photo.caption}</p>
+            )}
+            {message && (
+              <p role="alert" className="text-[15px] text-danger">
+                {message}
+              </p>
+            )}
+          </>
         )}
@@ -294,43 +309 @@ export function PhotoViewer({
 }
-
-function PhotoGroup({
-  label,
-  photos,
-  onOpen,
-}: {
-  label: string;
-  photos: PhotoRow[];
-  onOpen: (photo: PhotoRow, url: string | undefined) => void;
-}) {
-  const urls = usePhotoUrls(photos.map((p) => p.storage_path));
-  return (
-    <section className="flex flex-col gap-2.5">
-      <h2 className="px-1 text-xl leading-[26px] font-bold text-ink">
-        {label}
-      </h2>
-      <div className="grid grid-cols-3 gap-1.5">
-        {photos.map((photo) => {
-          const url = urls.data?.[photo.storage_path];
-          return (
-            <button
-              key={photo.id}
-              type="button"
-              onClick={() => onOpen(photo, url)}
-              className="aspect-square overflow-hidden rounded-[12px] bg-line"
-              aria-label={photo.caption ?? `Ảnh ngày ${photo.taken_on}`}
-            >
-              {url && (
-                <img
-                  src={url}
-                  alt={photo.caption ?? ""}
-                  className="h-full w-full object-cover"
-                  loading="lazy"
-                />
-              )}
-            </button>
-          );
-        })}
-      </div>
-    </section>
-  );
-}
diff --git a/lib/data/photos.ts b/lib/data/photos.ts
index 5e20ab2..65d9ee9 100644
--- a/lib/data/photos.ts
+++ b/lib/data/photos.ts
@@ -62,3 +62,4 @@ export function usePhotosUsage(familyId: string) {
 // Spec §6.14: signed URLs valid for 1 hour, refreshed before they expire.
-// One query per month group, so an upload does not blank every thumbnail.
+// One query per run of the list (photoBatches), so an upload does not blank
+// every card.
 export function usePhotoUrls(paths: string[]) {
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/photos/photos.test.tsx components/illness/visitsheet.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  2 passed (2)`, `Tests  39 passed (39)`, `tsc --noEmit` không in lỗi.

```bash
git add components/photos/PhotosScreen.tsx components/illness/VisitSheet.tsx lib/data/photos.ts
git commit -m "feat(photos): the Sổ kỷ niệm page, and renaming in the viewer" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Bỏ cách gom ảnh theo tháng tuổi (spec R69)

**Files:**

- Modify: `lib/rules/photos.ts`
- Test: `lib/rules/photos.test.ts`

**Interfaces:**

- Consumes: không có.
- Produces: `lib/rules/photos.ts` không còn `groupByAgeMonth`, `monthLabel`, `ageMonthsOn`.

- [x] **Step 1: Kiểm không còn nơi nào dùng ba hàm này**

Run: `grep -rnE "groupByAgeMonth|monthLabel|ageMonthsOn" --include="*.ts" --include="*.tsx" app components lib | grep -v "^lib/rules/photos"`
Expected: không in dòng nào (sau Task 1, nơi dùng cuối cùng là `PhotosScreen.tsx` đã thôi dùng).

- [x] **Step 2: Sửa test (patch 3)**

```diff
diff --git a/lib/rules/photos.test.ts b/lib/rules/photos.test.ts
index 4d8365c..c438003 100644
--- a/lib/rules/photos.test.ts
+++ b/lib/rules/photos.test.ts
@@ -1,7 +1,6 @@
 import { describe, expect, it } from "vitest";
+import * as photos from "./photos";
 import {
-  ageMonthsOn,
   defaultTakenOn,
   fitWithin,
-  groupByAgeMonth,
   memoryLabel,
@@ -49,39 +48,9 @@ describe("usage (spec §6.14)", () => {
 
-describe("months of age", () => {
-  it("counts whole months between dob and the day", () => {
-    expect(ageMonthsOn("2026-09-14", "2026-10-13")).toBe(0);
-    expect(ageMonthsOn("2026-09-14", "2026-10-14")).toBe(1);
-    expect(ageMonthsOn("2026-01-31", "2026-03-01")).toBe(1);
-    expect(ageMonthsOn("2026-09-14", "2026-09-01")).toBe(0);
-  });
-
-  it("groups photos by month of age, newest group and photo first", () => {
-    const p = (
-      id: string,
-      taken_on: string,
-      created_at = "2026-11-14T00:00:00Z",
-    ) => ({
-      id,
-      taken_on,
-      created_at,
-    });
-    const groups = groupByAgeMonth(
-      [
-        p("a", "2026-09-20"),
-        p("b", "2026-11-14"),
-        p("c", "2026-10-20"),
-        p("d", "2026-11-14", "2026-11-14T05:00:00Z"),
-      ],
-      "2026-09-14",
-    );
-    expect(groups.map((g) => [g.label, g.photos.map((x) => x.id)])).toEqual([
-      ["2 tháng tuổi", ["d", "b"]],
-      ["1 tháng tuổi", ["c"]],
-      ["Dưới 1 tháng tuổi", ["a"]],
-    ]);
+// Spec 2026-12-24 R65, R69.
+describe("the list of memories", () => {
+  it("is no longer grouped by month of age", () => {
+    for (const name of ["groupByAgeMonth", "monthLabel", "ageMonthsOn"])
+      expect(Object.keys(photos), name).not.toContain(name);
   });
-});
 
-// Spec 2026-12-24 R65.
-describe("the list of memories", () => {
   it("memoryLine is the day in full and the age on that day", () => {
```

- [x] **Step 3: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/rules/photos.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: một dòng `×` ("is no longer grouped by month of age"), `Test Files  1 failed (1)`, `Tests  1 failed | 12 passed (13)`.

```bash
git add lib/rules/photos.test.ts
git commit -m "test(photos): no grouping by month of age left" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Xóa ba hàm (patch 4)**

```diff
diff --git a/lib/rules/photos.ts b/lib/rules/photos.ts
index c0588b5..c7a0154 100644
--- a/lib/rules/photos.ts
+++ b/lib/rules/photos.ts
@@ -58,38 +58,2 @@ export function usage(totalBytes: number): Usage {
 
-// Whole months of age on a given day (VN dates), never below 0.
-export function ageMonthsOn(dob: string, day: string): number {
-  const [y1, m1, d1] = dob.split("-").map(Number);
-  const [y2, m2, d2] = day.split("-").map(Number);
-  let months = (y2 - y1) * 12 + (m2 - m1);
-  if (d2 < d1) months -= 1;
-  return Math.max(0, months);
-}
-
-export function monthLabel(months: number): string {
-  if (months === 0) return "Dưới 1 tháng tuổi";
-  return `${months} tháng tuổi`;
-}
-
-// Spec §6.14: grid grouped by month of age, newest first.
-export function groupByAgeMonth<
-  T extends { taken_on: string; created_at: string },
->(photos: T[], dob: string): { months: number; label: string; photos: T[] }[] {
-  const groups = new Map<number, T[]>();
-  for (const photo of photos) {
-    const months = ageMonthsOn(dob, photo.taken_on);
-    groups.set(months, [...(groups.get(months) ?? []), photo]);
-  }
-  return [...groups.entries()]
-    .sort((a, b) => b[0] - a[0])
-    .map(([months, list]) => ({
-      months,
-      label: monthLabel(months),
-      photos: list.sort(
-        (a, b) =>
-          b.taken_on.localeCompare(a.taken_on) ||
-          b.created_at.localeCompare(a.created_at),
-      ),
-    }));
-}
-
 // Spec 2026-12-24 R65: the line under a memory's name, its day and the baby's
```

- [x] **Step 5: Chạy để thấy test xanh**

Run: `bunx vitest run lib/rules/photos.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  13 passed (13)`.

```bash
git add lib/rules/photos.ts
git commit -m "refactor(photos): drop the grouping by month of age" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Kiểm cuối của mốc E

**Files:**

- Create rồi xóa: `app/fixture-memories/page.tsx` (không commit)

**Interfaces:**

- Consumes: mọi thứ của plan E1, E2 và Task 1–2.
- Produces: không có.

- [x] **Step 1: Kiểm kiểu, toàn bộ test, build và pgTAP**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  244 passed (244)`, `Tests  2532 passed (2532)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

```bash
docker info >/dev/null 2>&1 || { open -a OrbStack; until docker info >/dev/null 2>&1; do sleep 2; done; }
bun run db:start
bun run db:reset
bun run db:test
```

Expected: `All tests successful.`, `Files=19, Tests=252`, `Result: PASS`. Xong thì tắt Supabase cục bộ: `bunx supabase stop`.

- [x] **Step 2: Nhìn Sổ kỷ niệm bằng một trang fixture tạm**

Trang thật cần đăng nhập, ảnh thật và cột `title` trên cơ sở dữ liệu thật, nên dùng trang fixture: nó dùng đúng `PageHeader`, `AddPill`, `MemoryCard`, `MemoryFormView`, `AddMemorySheet`, `PhotoViewer` của app với dữ liệu giả; ba tệp cảnh của trang Hôm nay đứng thay cho ảnh, và ảnh thứ tư không có đường dẫn. Tạo `app/fixture-memories/page.tsx` (không commit):

```tsx
"use client";

import { useState } from "react";
import {
  AddMemorySheet,
  MemoryFormView,
} from "@/components/photos/AddMemorySheet";
import { MemoryCard } from "@/components/photos/MemoryCard";
import { PhotoViewer } from "@/components/photos/PhotosScreen";
import { AddPill } from "@/components/ui/AddPill";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Baby, PhotoRow } from "@/lib/supabase/rows";

// Temporary page of plan E's last check. Never committed. The scenes of the
// home page stand in for photos.
const baby = {
  id: "b1",
  family_id: "f1",
  name: "Bun",
  dob: "2025-12-25",
} as Baby;
const photo = (id: string, taken_on: string, extra: Partial<PhotoRow>) =>
  ({
    id,
    baby_id: "b1",
    storage_path: `f1/b1/${id}.jpg`,
    taken_on,
    title: null,
    caption: null,
    visit_id: null,
    created_by: "u1",
    ...extra,
  }) as PhotoRow;
const PHOTOS = [
  photo("p1", "2026-04-02", {
    title: "Lần đầu biết lẫy",
    caption:
      "Ở nhà bà ngoại, cả nhà vỗ tay. Bun cười suốt buổi chiều, đòi lẫy thêm ba lần nữa trước khi đi ngủ, rồi lăn ra ngủ một mạch tới sáng hôm sau mà không dậy lần nào.",
  }),
  photo("p2", "2026-03-01", {
    title: "Một cái tên dài đúng sáu mươi ký tự, xem tiêu đề xuống dòng.",
  }),
  photo("p3", "2026-02-14", { caption: "Ảnh cũ chưa có tên" }),
  photo("p4", "2026-01-05", {}),
];
const URLS: Record<string, string | undefined> = {
  p1: "/art/scenes/awake-trua-light.svg",
  p2: "/art/scenes/sleep-toi-light.svg",
  p3: "/art/scenes/awake-sang-light.svg",
};

export default function Page() {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<PhotoRow | null>(null);
  return (
    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-40">
      <PageHeader
        title="Sổ kỷ niệm"
        back={{ href: "/suc-khoe", label: "Lớn lên" }}
        action={
          <AddPill
            label="Thêm"
            aria-label="Thêm kỷ niệm"
            onClick={() => setAdding(true)}
          />
        }
      />
      <div data-list className="flex flex-col gap-4">
        {PHOTOS.map((row) => (
          <MemoryCard
            key={row.id}
            photo={row}
            url={URLS[row.id]}
            dob={baby.dob}
            onOpen={() => setOpen(row)}
          />
        ))}
      </div>
      <section data-form className="glass rounded-[28px] p-4">
        <MemoryFormView
          fileName="IMG_2041.jpeg"
          title="Lần đầu biết lẫy"
          takenOn="2026-04-02"
          caption=""
          dob={baby.dob}
          today="2026-12-24"
          message={null}
          busy={false}
          onPick={() => {}}
          onTitle={() => {}}
          onTakenOn={() => {}}
          onCaption={() => {}}
          onSubmit={(event) => event.preventDefault()}
        />
      </section>
      {adding && (
        <AddMemorySheet baby={baby} onClose={() => setAdding(false)} />
      )}
      {open && (
        <PhotoViewer
          photo={open}
          url={URLS[open.id]}
          baby={baby}
          canDelete
          onClose={() => setOpen(null)}
        />
      )}
    </main>
  );
}
```

Bật máy chủ dev với khóa Supabase giả (ghi log vào thư mục tạm của phiên):

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3917 > "${TMPDIR:-/tmp}/kb-art-dev.log" 2>&1 &
```

Mở `http://localhost:3917/fixture-memories` trong một tab nền của Chrome (Claude in Chrome). Trước khi nhìn, gỡ service worker và cache cũ của cổng này, rồi tải lại trang:

```js
for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
for (const k of await caches.keys()) await caches.delete(k);
```

Đo danh sách:

```js
document.documentElement.dataset.theme = "lavender";
const b = (el) => el.getBoundingClientRect();
const lines = (el) => Math.round(b(el).height / parseFloat(getComputedStyle(el).lineHeight));
const cards = [...document.querySelectorAll("[data-list] > button")];
const pill = document.querySelector("header button");
({
  pill: [pill.textContent, pill.getAttribute("aria-label"), `${Math.round(b(pill).width)}x${Math.round(b(pill).height)}`],
  gap: Math.round(b(cards[1]).top - b(cards[0]).bottom),
  radius: getComputedStyle(cards[0]).borderRadius,
  pictures: cards.map((c) => `${c.firstElementChild.tagName} ${Math.round(b(c.firstElementChild).width)}x${Math.round(b(c.firstElementChild).height)}`),
  labels: cards.map((c) => c.getAttribute("aria-label").slice(0, 20)),
  lines: cards.map((c) => [...c.lastElementChild.children].map(lines)),
  days: cards.map((c) => c.querySelector(".tabular-nums").textContent),
  form: [...document.querySelectorAll("[data-form] label span")].map((s) => s.textContent),
  overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
});
```

Expected (đo trên Chrome, cột rộng 448 px):

- `pill` là `["Thêm", "Thêm kỷ niệm", "95x44"]`; `gap` là `16`; `radius` là `28px`; `overflowX` là `0`.
- `pictures` là ba lần `IMG 414x248` rồi `DIV 414x248` (ảnh 5:3; ảnh chưa có đường dẫn là một khối xám cùng cỡ).
- `labels` là `["Lần đầu biết lẫy", "Một cái tên dài đúng", "Ảnh cũ chưa có tên", "Ảnh ngày 2026-01-05"]`.
- `lines` là `[[1, 1, 3], [2, 1], [1, 1], [1]]`: tên dài xuống hai dòng, ghi chú dài bị cắt ở ba dòng, thẻ không tên không có dòng tên.
- `days` là `["02/04/2026 · 3 tháng 8 ngày", "01/03/2026 · 2 tháng 4 ngày", "14/02/2026 · 1 tháng 20 ngày", "05/01/2026 · 11 ngày"]`.
- `form` là `["Tên (không bắt buộc)", "Ngày chụp", "Ghi chú (không bắt buộc)"]`.

Mở thẻ đầu, rồi vào dạng sửa, gõ tên mới và bấm "Lưu". Máy chủ Supabase giả không trả lời, nên đây là đường lỗi của R111:

```js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const press = (root, text) => [...root.querySelectorAll("button")].find((x) => x.textContent.trim() === text).click();
document.querySelector("[data-list] > button").click();
await wait(600);
const sheet = document.querySelector("dialog[open]");
const view = {
  title: sheet.querySelector("h2").textContent,
  under: [...sheet.querySelectorAll("p")].map((p) => p.textContent.slice(0, 30)),
  buttons: [...sheet.querySelectorAll("button")].map((x) => x.textContent.trim()).filter(Boolean),
};
press(sheet, "Sửa tên và ghi chú");
await wait(500);
const inputs = [...sheet.querySelectorAll("form input")];
const edit = {
  values: inputs.map((i) => i.value.slice(0, 30)),
  max: inputs.map((i) => i.maxLength),
  buttons: [...sheet.querySelectorAll("button")].map((x) => x.textContent.trim()).filter(Boolean),
};
Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(inputs[0], "Bé lẫy lần hai");
inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
await wait(200);
press(sheet, "Lưu");
await wait(3000);
const failed = {
  alert: sheet.querySelector('[role="alert"]')?.textContent,
  kept: [...sheet.querySelectorAll("form input")].map((i) => i.value.slice(0, 30)),
};
press(sheet, "Hủy");
await wait(500);
({ view, edit, failed, back: [!!sheet.querySelector("form"), sheet.querySelector("h2").textContent] });
```

Expected (đo trên Chrome):

- `view.title` là `Lần đầu biết lẫy`; `view.under` là `["02/04/2026 · 3 tháng 8 ngày", "Ở nhà bà ngoại, cả nhà vỗ tay."]`; `view.buttons` là `["Sửa tên và ghi chú", "Xóa ảnh"]`.
- `edit.values` là `["Lần đầu biết lẫy", "Ở nhà bà ngoại, cả nhà vỗ tay."]`; `edit.max` là `[60, 200]`; `edit.buttons` là `["Lưu", "Hủy"]`.
- `failed.alert` là `Mất kết nối mạng, thử lại sau.`; `failed.kept` là `["Bé lẫy lần hai", "Ở nhà bà ngoại, cả nhà vỗ tay."]`.
- `back` là `[false, "Lần đầu biết lẫy"]`: "Hủy" về dạng xem, không ghi gì.

Vẫn trong sheet đó, giả lập mất mạng rồi vào lại dạng sửa:

```js
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sheet = document.querySelector("dialog[open]");
const press = (root, text) => [...root.querySelectorAll("button")].find((x) => x.textContent.trim() === text).click();
window.dispatchEvent(new Event("offline"));
await wait(300);
press(sheet, "Sửa tên và ghi chú");
await wait(500);
const off = (text) => [...sheet.querySelectorAll("button")].find((x) => x.textContent.trim() === text).matches(":disabled");
const offline = { note: sheet.querySelector('[role="status"]')?.textContent, save: off("Lưu"), cancel: off("Hủy") };
press(sheet, "Hủy");
await wait(500);
window.dispatchEvent(new Event("online"));
({ offline, back: !sheet.querySelector("form") });
```

Expected (đo trên Chrome): `offline.note` là `Cần kết nối mạng để thay đổi các mục dưới đây.`; `offline.save` là `true` (nút "Lưu" bị khóa); `offline.cancel` là `false`; `back` là `true`: mất mạng vẫn bấm "Hủy" về được dạng xem.

Đóng sheet (nút "Đóng" ở góc phải), bấm "Thêm" ở đầu trang.

Expected (đo trên Chrome): một sheet có tiêu đề "Thêm kỷ niệm", chỉ có nút "Chọn ảnh" và nút "Tải ảnh lên" đang mờ; chưa có ô Tên, Ngày chụp, Ghi chú. Đóng sheet lại, không chọn tệp nào.

Nhìn bằng mắt (trên Chrome) ở theme `lavender`, `dark` và `night` (đặt `document.documentElement.dataset.theme`; app ghi lại theme theo cài đặt mỗi 60 giây, nên đặt lại ngay trước khi nhìn): tiêu đề "Sổ kỷ niệm" với nút "Thêm" màu nhấn ở bên phải; một cột thẻ bo tròn, ảnh rộng hết thẻ, dưới ảnh là tên đậm, dòng ngày và tuổi màu phụ, ghi chú; thẻ thứ tư là khối xám; trong màn xem ảnh, ảnh ở trên, rồi dòng ngày, ghi chú, nút "Sửa tên và ghi chú" nằm trên nút "Xóa ảnh" màu đỏ.

Chưa đo ở đây: màn xem ảnh của một lần khám trong mục "Khi bé ốm" (chỉ có test); chọn một tệp ảnh thật trong sheet "Thêm kỷ niệm" và tải lên; lưu tên thành công và thấy tên mới hiện ngay; tài khoản không có quyền; ảnh thật ở tỉ lệ khác 5:3; cửa sổ 375 px và 390 px thật, Safari, iOS 16.3. Chúng cần cơ sở dữ liệu thật có cột `title` (bước M1) và là bước thủ công M8, thuộc plan F.

- [x] **Step 3: Dọn trang fixture và kiểm kiểu lần cuối**

```bash
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
rm -rf app/fixture-memories
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
```

Đóng tab.

Run: `bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status` chỉ còn các dòng `??` của `docs/blueprint/`, không có `app/fixture-memories`.
