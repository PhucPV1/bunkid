# Kim Bun — Giao diện có tranh, plan E1: cột tên ảnh, luật và dữ liệu của Sổ kỷ niệm Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Bảng `photos` có cột `title` (tên của một kỷ niệm, không bắt buộc, 1–60 ký tự). Có sẵn, đều có test: luật kiểm tên và ghi chú, dòng "ngày · tuổi", nhãn cho trình đọc màn hình, cách chia danh sách thành lô 24 ảnh; `uploadPhoto` nhận tên; hàm sửa tên và ghi chú của một ảnh. Giao diện chưa đổi; plan E2 và E3 dùng những thứ này.

**Architecture:** Một migration chỉ thêm cột (không đổi RLS, trigger, RPC, bucket); `lib/supabase/types.ts` sinh lại từ cơ sở dữ liệu cục bộ. Luật thuần ở `lib/rules/photos.ts`: `parsePhotoText` là luật chung của tên và ghi chú, `parsePhotoForm` dùng lại nó. Phần dữ liệu ở `lib/data/photos.ts`: `updatePhotoText` cập nhật bằng một lệnh có `.select("id")` và coi "không dòng nào trả về" là bị từ chối, như `deletePhoto` đang làm.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Vitest 5.0.5 (môi trường `node`), Bun, Supabase CLI 2.122.0 (`bunx supabase`) với pgTAP trong Docker. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh` @ `da36029`. Baseline: `Test Files  241 passed (241)`, `Tests  2488 passed (2488)`; pgTAP `Files=18, Tests=234`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; mốc E dài nên cắt làm ba ở những chỗ app vẫn chạy được như cũ; chạy lần lượt trên cùng nhánh):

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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-e1.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, các file plan và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Plan F commit chúng khi người dùng đồng ý. Không push trước đó.
- **Không chạy `supabase db push`.** Migration của mốc E chỉ được áp lên cơ sở dữ liệu thật bởi người dùng (bước thủ công M1 của spec), trước khi nhánh này lên `main`. Các lệnh `db:` trong plan chỉ đụng Supabase cục bộ trong Docker.
- **pgTAP cần Docker.** Trên máy này Docker là OrbStack: nếu `docker info` không trả lời thì `open -a OrbStack` và chờ. Volume của Supabase cục bộ dùng chung cho mọi bản sao của repo (project id `bun-kid`), và `bun run db:reset` xóa sạch dữ liệu cục bộ rồi áp lại mọi migration có trong thư mục đang đứng.
- **Không chạy prettier lên `lib/supabase/types.ts`.** Tệp đó là đầu ra nguyên dạng của `bun run db:types`.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R60; phần cơ sở dữ liệu của R112 (cột cho phép `null`) và R113 (RLS từ chối); test T20 |
| Task 2 | R61 (luật), luật của R110; ba hàm của R65 (dòng ngày và tuổi, nhãn, lô 24 ảnh); test T21 |
| Task 3 | Phần ghi của R61 và R64 (`uploadPhoto` nhận `title`); hàm cập nhật của R67; test T28; lượt chạy của T26 cho plan này |
| Đã xong ở plan A–D2 | R1–R48, R70, R100–R109; T1–T19, phần đã làm của T27; nhãn nút quay lại của R62 |
| Not in this plan | R63, component của R64 và R65; phần component của T22, T23 — plan E2 |
| Not in this plan | R62, R64–R68 trên trang, R69, R110, R111, R113 trên giao diện; T22, T23 — plan E3 |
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

Hàng 2 được làm ở Task 3 của plan này; hàng 1 đã xong; các hàng còn lại thuộc plan E2 và E3. Chúng được ghi ở cả ba plan để người duyệt thấy trọn mốc E một lần.

## Contracts with Other Plans

**Consumes** (đã có trên nhánh): bảng `photos`, policy `photos_update` và trigger `photos_immutable` (không đổi); `PermissionDeniedError` (`lib/data/errors.ts`); `formatDayFull` (`lib/rules/days.ts`), `formatAgeVi` (`lib/rules/time.ts`).

**Produces** (cho plan E2 và E3):

- `supabase/migrations/20261224000100_photo_title.sql`: cột `photos.title text`, `null` hoặc 1–60 ký tự sau khi bỏ khoảng trắng hai đầu. `PhotoRow` (`lib/supabase/rows.ts`) có `title: string | null`.
- `lib/rules/photos.ts`: `parsePhotoText(raw: { title: string; caption: string })` trả `{ ok: true; value: { title: string | null; caption: string | null } }` hoặc `{ ok: false; message: string }`; `parsePhotoForm(raw: { takenOn: string; title?: string; caption: string }, ctx)` có thêm `title` trong `value`; `memoryLine(dob: string, takenOn: string): string`; `memoryLabel(photo: { title: string | null; caption: string | null; taken_on: string }): string`; `PHOTO_BATCH = 24`; `photoBatches<T>(photos: T[], size?: number): T[][]`. `groupByAgeMonth`, `monthLabel`, `ageMonthsOn` vẫn còn; plan E3 xóa.
- `lib/data/photos.ts`: `uploadPhoto` nhận thêm `title?: string | null`; `updatePhotoText(input: { id: string; title: string | null; caption: string | null }): Promise<void>`; `usePhotoActions(babyId, familyId)` trả thêm `edit` (mutation của `updatePhotoText`), và `upload` nhận thêm `title?: string | null`.

---

### Task 1: Cột `title` của bảng ảnh (spec R60)

**Files:**

- Create: `supabase/migrations/20261224000100_photo_title.sql`, `supabase/tests/019_photo_title.test.sql`
- Modify: `lib/supabase/types.ts` (sinh lại)

**Interfaces:**

- Consumes: bảng `photos` và các policy của nó.
- Produces: cột `photos.title`; `PhotoRow.title`.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `da36029`, `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2488 passed (2488)`. Nếu nhánh đã đi quá `da36029`: ghi lại số baseline thật và cộng phần chênh vào con số toàn bộ ở Task 3 Step 5 (plan này thêm 14 test, không thêm file test vitest nào).

- [x] **Step 1: Viết test pgTAP (patch 1)**

Ba tài khoản trong một gia đình: chủ gia đình, người thêm ảnh, và một thành viên khác. Ba ảnh được thêm bằng tài khoản thành viên, đi qua các policy như app làm; ảnh đầu không có `title`, như bản app cũ gửi (R112). Policy `photos_update` không đổi; test chỉ xác nhận nó che cả cột mới: thành viên khác thấy ảnh nhưng không sửa được.

```diff
diff --git a/supabase/tests/019_photo_title.test.sql b/supabase/tests/019_photo_title.test.sql
new file mode 100644
index 0000000..b6d8254
--- /dev/null
+++ b/supabase/tests/019_photo_title.test.sql
@@ -0,0 +1,98 @@
+begin;
+create extension if not exists pgtap with schema extensions;
+select plan(18);
+
+insert into auth.users (id, email) values
+  ('aaaaaaaa-0000-0000-0000-000000000019', 'ta@example.com'),
+  ('bbbbbbbb-0000-0000-0000-000000000019', 'tb@example.com'),
+  ('cccccccc-0000-0000-0000-000000000019', 'tc@example.com');
+insert into public.families (id, name) values ('f0000000-0000-0000-0000-000000000019', 'Nhà T');
+insert into public.family_members (family_id, email, user_id, role, display_name) values
+  ('f0000000-0000-0000-0000-000000000019', 'ta@example.com', 'aaaaaaaa-0000-0000-0000-000000000019', 'owner', 'Mẹ'),
+  ('f0000000-0000-0000-0000-000000000019', 'tb@example.com', 'bbbbbbbb-0000-0000-0000-000000000019', 'member', 'Bố'),
+  ('f0000000-0000-0000-0000-000000000019', 'tc@example.com', 'cccccccc-0000-0000-0000-000000000019', 'member', 'Bà');
+insert into public.babies (id, family_id, name, dob, sex) values
+  ('ba000000-0000-0000-0000-000000000019', 'f0000000-0000-0000-0000-000000000019', 'Bé', '2026-05-01', 'female');
+
+-- Spec 2026-12-24 R60: the column and its check.
+select has_column('public', 'photos', 'title', 'photos.title exists');
+select col_type_is('public', 'photos', 'title', 'text', 'photos.title is text');
+select col_is_null('public', 'photos', 'title', 'photos.title may be null');
+-- The member adds three photos the way the app does, through the policies:
+-- one the old way, with no title (spec R112), and two with one.
+select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000019","email":"tb@example.com","role":"authenticated"}', true);
+set local role authenticated;
+select lives_ok(
+  $$ insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes) values
+       ('a0000000-0000-0000-0000-000000000019', 'ba000000-0000-0000-0000-000000000019',
+        'f0000000-0000-0000-0000-000000000019/ba000000-0000-0000-0000-000000000019/a0000000-0000-0000-0000-000000000019.jpg',
+        '2026-11-01', 250000) $$,
+  'a photo without a title is accepted');
+select lives_ok(
+  $$ insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes, title) values
+       ('a0000000-0000-0000-0000-000000000119', 'ba000000-0000-0000-0000-000000000019',
+        'f0000000-0000-0000-0000-000000000019/ba000000-0000-0000-0000-000000000019/a0000000-0000-0000-0000-000000000119.jpg',
+        '2026-11-02', 250000, 'a') $$,
+  'a title of 1 character is accepted');
+select lives_ok(
+  $$ insert into public.photos (id, baby_id, storage_path, taken_on, size_bytes, title) values
+       ('a0000000-0000-0000-0000-000000000219', 'ba000000-0000-0000-0000-000000000019',
+        'f0000000-0000-0000-0000-000000000019/ba000000-0000-0000-0000-000000000019/a0000000-0000-0000-0000-000000000219.jpg',
+        '2026-11-03', 250000, repeat('a', 60)) $$,
+  'a title of 60 characters is accepted');
+reset role;
+select is(
+  (select title from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
+  null, 'the photo without a title has a null title');
+select throws_ok(
+  $$ update public.photos set title = '' where id = 'a0000000-0000-0000-0000-000000000019' $$,
+  '23514', null, 'an empty title is refused');
+select throws_ok(
+  $$ update public.photos set title = '   ' where id = 'a0000000-0000-0000-0000-000000000019' $$,
+  '23514', null, 'a blank title is refused');
+select throws_ok(
+  $$ update public.photos set title = repeat('a', 61) where id = 'a0000000-0000-0000-0000-000000000019' $$,
+  '23514', null, 'a title of 61 characters is refused');
+
+-- Spec 2026-12-24 R67, R113: who may name a photo. The policy photos_update
+-- is unchanged: the one who added it, and the owner of the family.
+select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-0000-0000-000000000019","email":"tc@example.com","role":"authenticated"}', true);
+set local role authenticated;
+select isnt_empty(
+  $$ select id from public.photos where id = 'a0000000-0000-0000-0000-000000000019' $$,
+  'another member sees the photo');
+select is_empty(
+  $$ update public.photos set title = 'Của Bà', caption = 'Bà sửa'
+     where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
+  'but cannot name it');
+reset role;
+select is(
+  (select title from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
+  null, 'and the photo is unchanged');
+
+select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-0000-0000-0000-000000000019","email":"tb@example.com","role":"authenticated"}', true);
+set local role authenticated;
+select isnt_empty(
+  $$ update public.photos set title = 'Lần đầu biết lẫy', caption = 'Ở nhà bà'
+     where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
+  'the member who added the photo names it');
+reset role;
+select is(
+  (select title || ' / ' || caption from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
+  'Lần đầu biết lẫy / Ở nhà bà', 'the title and the caption are stored');
+
+select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-0000-0000-0000-000000000019","email":"ta@example.com","role":"authenticated"}', true);
+set local role authenticated;
+select isnt_empty(
+  $$ update public.photos set title = 'Bé lẫy' where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
+  'the owner renames the member''s photo');
+select isnt_empty(
+  $$ update public.photos set title = null where id = 'a0000000-0000-0000-0000-000000000019' returning id $$,
+  'the owner clears the name');
+reset role;
+select is(
+  (select title from public.photos where id = 'a0000000-0000-0000-0000-000000000019'),
+  null, 'a cleared name is null again');
+
+select * from finish();
+rollback;
```

- [x] **Step 2: Chạy để thấy đỏ**

```bash
docker info >/dev/null 2>&1 || { open -a OrbStack; until docker info >/dev/null 2>&1; do sleep 2; done; }
bun run db:start
bun run db:reset
bun run db:test
```

Expected: tệp `019_photo_title.test.sql` báo `Failed 17/18 subtests` và `Parse errors: Bad plan.  You planned 18 tests but ran 6.` (ba kiểm về cột và hai lần thêm ảnh có tên hỏng vì cột chưa có; câu lệnh đọc cột ngay sau đó ném lỗi và tệp dừng ở đó); dòng cuối `Files=19, Tests=240` và `Result: FAIL`. Mười tám tệp kia xanh.

```bash
git add supabase/tests/019_photo_title.test.sql
git commit -m "test(db): photos.title" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết migration và sinh lại kiểu (patch 2)**

Phần `lib/supabase/types.ts` của patch là đúng thứ `bun run db:types` sinh ra sau khi cơ sở dữ liệu cục bộ có migration mới (ba dòng đổi). `git apply` áp cả patch hoặc không áp gì: nếu nó từ chối vì `types.ts`, chạy `kb_patch 2 | git apply --verbose --exclude=lib/supabase/types.ts` rồi để `bun run db:types` ở bước sau ghi tệp đó.

```diff
diff --git a/lib/supabase/types.ts b/lib/supabase/types.ts
index 076ea08..58840a0 100644
--- a/lib/supabase/types.ts
+++ b/lib/supabase/types.ts
@@ -263,3 +263,3 @@ isOneToOne: false
                   Row: {
-                    "baby_id": string,"caption": string | null,"created_at": string,"created_by": string,"id": string,"size_bytes": number,"storage_path": string,"taken_on": string,"visit_id": string | null
+                    "baby_id": string,"caption": string | null,"created_at": string,"created_by": string,"id": string,"size_bytes": number,"storage_path": string,"taken_on": string,"title": string | null,"visit_id": string | null
                   }
@@ -267,6 +267,6 @@ isOneToOne: false
                   Insert: {
-                    "baby_id": string,"caption"?: string | null,"created_at"?: string,"created_by"?: string,"id": string,"size_bytes": number,"storage_path": string,"taken_on": string,"visit_id"?: string | null
+                    "baby_id": string,"caption"?: string | null,"created_at"?: string,"created_by"?: string,"id": string,"size_bytes": number,"storage_path": string,"taken_on": string,"title"?: string | null,"visit_id"?: string | null
                   }
                   Update: {
-                    "baby_id"?: string,"caption"?: string | null,"created_at"?: string,"created_by"?: string,"id"?: string,"size_bytes"?: number,"storage_path"?: string,"taken_on"?: string,"visit_id"?: string | null
+                    "baby_id"?: string,"caption"?: string | null,"created_at"?: string,"created_by"?: string,"id"?: string,"size_bytes"?: number,"storage_path"?: string,"taken_on"?: string,"title"?: string | null,"visit_id"?: string | null
                   }
diff --git a/supabase/migrations/20261224000100_photo_title.sql b/supabase/migrations/20261224000100_photo_title.sql
new file mode 100644
index 0000000..b9d7337
--- /dev/null
+++ b/supabase/migrations/20261224000100_photo_title.sql
@@ -0,0 +1,3 @@
+-- Spec 2026-12-24 R60: the name of a memory. Photos added before this, and the
+-- photos of a doctor's visit, have none.
+alter table public.photos add column title text check (title is null or length(btrim(title)) between 1 and 60);
```

- [x] **Step 4: Chạy để thấy xanh**

```bash
bun run db:reset
bun run db:test
bun run db:types
git diff --stat lib/supabase/types.ts
bun run typecheck
```

Expected: `bun run db:reset` in `Applying migration 20261224000100_photo_title.sql...` và không báo lỗi; `bun run db:test` in `All tests successful.`, `Files=19, Tests=252`, `Result: PASS`; sau `bun run db:types` tệp `lib/supabase/types.ts` vẫn đúng như patch (`git diff --stat` in `1 file changed, 3 insertions(+), 3 deletions(-)`); `tsc --noEmit` không in lỗi.

```bash
git add supabase/migrations/20261224000100_photo_title.sql lib/supabase/types.ts
git commit -m "feat(db): photos.title, the name of a memory" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Supabase cục bộ không cần nữa cho tới bước kiểm cuối của plan E3: tắt bằng `bunx supabase stop`, hoặc để nó chạy.

### Task 2: Luật của tên, ghi chú và danh sách kỷ niệm (spec R61, R65)

**Files:**

- Modify: `lib/rules/photos.ts`
- Test: `lib/rules/photos.test.ts`

**Interfaces:**

- Consumes: `formatDayFull`, `formatAgeVi`.
- Produces: `parsePhotoText`, `parsePhotoForm` có `title`, `memoryLine`, `memoryLabel`, `PHOTO_BATCH`, `photoBatches`.

- [x] **Step 1: Sửa test (patch 3)**

```diff
diff --git a/lib/rules/photos.test.ts b/lib/rules/photos.test.ts
index 724df24..4d8365c 100644
--- a/lib/rules/photos.test.ts
+++ b/lib/rules/photos.test.ts
@@ -6,3 +6,8 @@ import {
   groupByAgeMonth,
+  memoryLabel,
+  memoryLine,
   parsePhotoForm,
+  parsePhotoText,
+  PHOTO_BATCH,
+  photoBatches,
   photoPath,
@@ -79,2 +84,37 @@ describe("months of age", () => {
 
+// Spec 2026-12-24 R65.
+describe("the list of memories", () => {
+  it("memoryLine is the day in full and the age on that day", () => {
+    expect(memoryLine("2026-09-14", "2026-11-14")).toBe("14/11/2026 · 2 tháng");
+    expect(memoryLine("2026-09-14", "2026-09-20")).toBe("20/09/2026 · 6 ngày");
+    expect(memoryLine("2026-09-14", "2027-10-01")).toBe(
+      "01/10/2027 · 12 tháng 17 ngày",
+    );
+  });
+
+  it("memoryLabel is the name, else the note, else the day", () => {
+    const photo = {
+      title: "Biết lẫy",
+      caption: "Ở nhà bà",
+      taken_on: "2026-11-14",
+    };
+    expect(memoryLabel(photo)).toBe("Biết lẫy");
+    expect(memoryLabel({ ...photo, title: null })).toBe("Ở nhà bà");
+    expect(memoryLabel({ ...photo, title: null, caption: null })).toBe(
+      "Ảnh ngày 2026-11-14",
+    );
+  });
+
+  it("photoBatches cuts the list into runs of 24, in order", () => {
+    expect(PHOTO_BATCH).toBe(24);
+    expect(photoBatches([])).toEqual([]);
+    const list = Array.from({ length: 50 }, (_, i) => i);
+    const batches = photoBatches(list);
+    expect(batches.map((batch) => batch.length)).toEqual([24, 24, 2]);
+    expect(batches.flat()).toEqual(list);
+    expect(photoBatches(list.slice(0, 24))).toHaveLength(1);
+    expect(photoBatches([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
+  });
+});
+
 describe("photo form", () => {
@@ -87,3 +127,8 @@ describe("photo form", () => {
     expect(
-      defaultTakenOn(null, Date.parse("2026-11-10T20:00:00Z"), "2026-09-14", now),
+      defaultTakenOn(
+        null,
+        Date.parse("2026-11-10T20:00:00Z"),
+        "2026-09-14",
+        now,
+      ),
     ).toBe("2026-11-11");
@@ -93,3 +138,8 @@ describe("photo form", () => {
     expect(
-      defaultTakenOn(null, Date.parse("2027-01-01T00:00:00Z"), "2026-09-14", now),
+      defaultTakenOn(
+        null,
+        Date.parse("2027-01-01T00:00:00Z"),
+        "2026-09-14",
+        now,
+      ),
     ).toBe("2026-11-14");
@@ -97,7 +147,8 @@ describe("photo form", () => {
 
+  const ctx = { dob: "2026-09-14", today: "2026-11-14" };
+
   it("checks the day and the caption", () => {
-    const ctx = { dob: "2026-09-14", today: "2026-11-14" };
     expect(
       parsePhotoForm(
-        { takenOn: "2026-11-14", caption: "  Lần đầu cười " },
+        { takenOn: "2026-11-14", title: "", caption: "  Lần đầu cười " },
         ctx,
@@ -106,13 +157,74 @@ describe("photo form", () => {
       ok: true,
-      value: { taken_on: "2026-11-14", caption: "Lần đầu cười" },
+      value: { taken_on: "2026-11-14", title: null, caption: "Lần đầu cười" },
     });
-    expect(parsePhotoForm({ takenOn: "2026-11-15", caption: "" }, ctx)).toEqual(
-      {
-        ok: false,
-        message: "Ngày chụp phải từ ngày sinh đến hôm nay.",
-      },
-    );
     expect(
-      parsePhotoForm({ takenOn: "2026-11-14", caption: "x".repeat(201) }, ctx),
+      parsePhotoForm({ takenOn: "2026-11-15", title: "", caption: "" }, ctx),
+    ).toEqual({
+      ok: false,
+      message: "Ngày chụp phải từ ngày sinh đến hôm nay.",
+    });
+    expect(
+      parsePhotoForm(
+        { takenOn: "2026-11-14", title: "", caption: "x".repeat(201) },
+        ctx,
+      ),
+    ).toEqual({
+      ok: false,
+      message: "Ghi chú tối đa 200 ký tự.",
+    });
+  });
+
+  // Spec 2026-12-24 R61, R110.
+  it("takes an optional name: trimmed, blank is none, 60 characters at most", () => {
+    const form = (title: string) =>
+      parsePhotoForm({ takenOn: "2026-11-14", title, caption: "" }, ctx);
+    const named = (title: string | null) => ({
+      ok: true,
+      value: { taken_on: "2026-11-14", title, caption: null },
+    });
+    expect(form("")).toEqual(named(null));
+    expect(form("   ")).toEqual(named(null));
+    expect(form("  Biết lẫy ")).toEqual(named("Biết lẫy"));
+    expect(form("x".repeat(60))).toEqual(named("x".repeat(60)));
+    // The spaces around a name do not count towards its length.
+    expect(form(` ${"x".repeat(60)} `)).toEqual(named("x".repeat(60)));
+    expect(form("x".repeat(61))).toEqual({
+      ok: false,
+      message: "Tên tối đa 60 ký tự.",
+    });
+  });
+
+  it("a form with no name field has no name", () => {
+    expect(
+      parsePhotoForm({ takenOn: "2026-11-14", caption: "Tắm" }, ctx),
     ).toEqual({
+      ok: true,
+      value: { taken_on: "2026-11-14", title: null, caption: "Tắm" },
+    });
+  });
+
+  it("says the day first, then the name, then the note", () => {
+    const long = { title: "x".repeat(61), caption: "x".repeat(201) };
+    expect(parsePhotoForm({ takenOn: "", ...long }, ctx)).toMatchObject({
+      message: "Ngày chụp phải từ ngày sinh đến hôm nay.",
+    });
+    expect(
+      parsePhotoForm({ takenOn: "2026-11-14", ...long }, ctx),
+    ).toMatchObject({ message: "Tên tối đa 60 ký tự." });
+  });
+
+  // Spec 2026-12-24 R67: the same rules when a saved photo is renamed.
+  it("parsePhotoText checks the name and the note without a day", () => {
+    expect(
+      parsePhotoText({ title: " Biết lẫy ", caption: " Ở nhà bà " }),
+    ).toEqual({ ok: true, value: { title: "Biết lẫy", caption: "Ở nhà bà" } });
+    expect(parsePhotoText({ title: "", caption: " " })).toEqual({
+      ok: true,
+      value: { title: null, caption: null },
+    });
+    expect(parsePhotoText({ title: "x".repeat(61), caption: "" })).toEqual({
+      ok: false,
+      message: "Tên tối đa 60 ký tự.",
+    });
+    expect(parsePhotoText({ title: "", caption: "x".repeat(201) })).toEqual({
       ok: false,
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/rules/photos.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: tám dòng `×`, `Test Files  1 failed (1)`, `Tests  8 failed | 6 passed (14)`.

```bash
git add lib/rules/photos.test.ts
git commit -m "test(photos): the name of a memory, its line and its label" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết các luật (patch 4)**

Thứ tự báo lỗi của biểu mẫu: ngày chụp, rồi tên, rồi ghi chú. `title` của `parsePhotoForm` là tùy chọn để biểu mẫu hiện tại (chưa có ô Tên) vẫn biên dịch được cho tới plan E3. Độ dài đo bằng `length` của JavaScript sau khi bỏ khoảng trắng hai đầu; với một ký tự ngoài mặt phẳng cơ bản (emoji) nó đếm 2, nên luật này không bao giờ lỏng hơn ràng buộc của cơ sở dữ liệu.

```diff
diff --git a/lib/rules/photos.ts b/lib/rules/photos.ts
index ce5cb99..c0588b5 100644
--- a/lib/rules/photos.ts
+++ b/lib/rules/photos.ts
@@ -1,2 +1,3 @@
-import { vnDateString } from "./time";
+import { formatDayFull } from "./days";
+import { formatAgeVi, vnDateString } from "./time";
 
@@ -93,2 +94,28 @@ export function groupByAgeMonth<
 
+// Spec 2026-12-24 R65: the line under a memory's name, its day and the baby's
+// age on that day. The day becomes a moment the way GrowthScreen does it.
+export function memoryLine(dob: string, takenOn: string): string {
+  return `${formatDayFull(takenOn)} · ${formatAgeVi(dob, new Date(`${takenOn}T05:00:00Z`))}`;
+}
+
+// Spec 2026-12-24 R65: what a screen reader calls a memory.
+export function memoryLabel(photo: {
+  title: string | null;
+  caption: string | null;
+  taken_on: string;
+}): string {
+  return photo.title ?? photo.caption ?? `Ảnh ngày ${photo.taken_on}`;
+}
+
+// Spec 2026-12-24 R65: the photos are signed in runs of 24, in list order,
+// so adding one does not blank every card.
+export const PHOTO_BATCH = 24;
+
+export function photoBatches<T>(photos: T[], size = PHOTO_BATCH): T[][] {
+  const batches: T[][] = [];
+  for (let from = 0; from < photos.length; from += size)
+    batches.push(photos.slice(from, from + size));
+  return batches;
+}
+
 // Default "Ngày chụp": the EXIF capture day if the photo has one, otherwise the
@@ -107,7 +134,30 @@ export function defaultTakenOn(
 
+// Spec 2026-12-24 R61, R67 (decision D24): the name and the note of a
+// memory. Both are optional; blank becomes null.
+export function parsePhotoText(raw: {
+  title: string;
+  caption: string;
+}):
+  | { ok: true; value: { title: string | null; caption: string | null } }
+  | { ok: false; message: string } {
+  const title = raw.title.trim();
+  if (title.length > 60) return { ok: false, message: "Tên tối đa 60 ký tự." };
+  const caption = raw.caption.trim();
+  if (caption.length > 200)
+    return { ok: false, message: "Ghi chú tối đa 200 ký tự." };
+  return {
+    ok: true,
+    value: { title: title || null, caption: caption || null },
+  };
+}
+
 export function parsePhotoForm(
-  raw: { takenOn: string; caption: string },
+  // `title` may be left out: a form with no name field has no name.
+  raw: { takenOn: string; title?: string; caption: string },
   ctx: { dob: string; today: string },
 ):
-  | { ok: true; value: { taken_on: string; caption: string | null } }
+  | {
+      ok: true;
+      value: { taken_on: string; title: string | null; caption: string | null };
+    }
   | {
@@ -122,9 +172,8 @@ export function parsePhotoForm(
     return { ok: false, message: "Ngày chụp phải từ ngày sinh đến hôm nay." };
-  const caption = raw.caption.trim();
-  if (caption.length > 200)
-    return { ok: false, message: "Ghi chú tối đa 200 ký tự." };
-  return {
-    ok: true,
-    value: { taken_on: raw.takenOn, caption: caption || null },
-  };
+  const text = parsePhotoText({
+    title: raw.title ?? "",
+    caption: raw.caption,
+  });
+  if (!text.ok) return text;
+  return { ok: true, value: { taken_on: raw.takenOn, ...text.value } };
 }
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/rules/photos.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  14 passed (14)`.

```bash
git add lib/rules/photos.ts
git commit -m "feat(photos): the name of a memory, its line and its label" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Lưu tên khi thêm ảnh, và sửa tên, ghi chú của ảnh đã lưu (spec R61, R64, R67)

**Files:**

- Modify: `lib/data/photos.ts`
- Test: `lib/data/photos.test.ts`

**Interfaces:**

- Consumes: `PhotoRow.title` (Task 1); `PermissionDeniedError`.
- Produces: `uploadPhoto({ …, title? })`; `updatePhotoText({ id, title, caption })`; `usePhotoActions(…).edit`.

- [x] **Step 1: Sửa test (patch 5)**

Vật thế của `supabase()` trong tệp test có thêm phương thức `update`.

```diff
diff --git a/lib/data/photos.test.ts b/lib/data/photos.test.ts
index 6745c09..ab090e5 100644
--- a/lib/data/photos.test.ts
+++ b/lib/data/photos.test.ts
@@ -2,3 +2,9 @@ import { beforeEach, describe, expect, it, vi } from "vitest";
 import type { PhotoRow } from "@/lib/supabase/rows";
-import { deletePhoto, uploadPhoto, usePhotos } from "./photos";
+import {
+  deletePhoto,
+  updatePhotoText,
+  uploadPhoto,
+  usePhotoActions,
+  usePhotos,
+} from "./photos";
 
@@ -24,2 +30,3 @@ vi.mock("@/lib/supabase/client", () => ({
         "insert",
+        "update",
         "delete",
@@ -115,2 +122,31 @@ describe("uploadPhoto", () => {
 
+  // Spec 2026-12-24 R64, R112: the name goes with the row; a photo without
+  // one sends no title at all, as before the column existed.
+  it("stores the name of a memory with its row", async () => {
+    await uploadPhoto({
+      babyId: "b1",
+      familyId: "f1",
+      file: {} as File,
+      takenOn: "2026-11-25",
+      caption: null,
+      title: "Biết lẫy",
+    });
+    expect(db.calls[1][2]).toMatchObject({ title: "Biết lẫy", visit_id: null });
+  });
+
+  it.each([
+    ["no title given", {}],
+    ["a null title", { title: null }],
+  ])("%s: the row carries no title key", async (_, extra) => {
+    await uploadPhoto({
+      babyId: "b1",
+      familyId: "f1",
+      file: {} as File,
+      takenOn: "2026-11-25",
+      caption: null,
+      ...extra,
+    });
+    expect(Object.keys(db.calls[1][2] as object)).not.toContain("title");
+  });
+
   it("removes the object again when the row is refused", async () => {
@@ -161 +197,39 @@ describe("deletePhoto", () => {
 });
+
+// Spec 2026-12-24 R67, R111, R113 (test T28).
+describe("updatePhotoText", () => {
+  const input = { id: "p1", title: "Biết lẫy", caption: null };
+
+  it("updates the name and the note of that row, and asks for the row back", async () => {
+    db.results = [{ data: [{ id: "p1" }], error: null }];
+    await expect(updatePhotoText(input)).resolves.toBeUndefined();
+    expect(db.calls).toEqual([
+      ["photos", "update", { title: "Biết lẫy", caption: null }],
+      ["photos", "eq", "id", "p1"],
+      ["photos", "select", "id"],
+    ]);
+  });
+
+  it("no row updated means not allowed: the policy refuses without an error", async () => {
+    db.results = [{ data: [], error: null }];
+    await expect(updatePhotoText(input)).rejects.toThrow("permission_denied");
+  });
+
+  it("an error of the server is thrown as it is", async () => {
+    const error = { code: "23514", message: "check" };
+    db.results = [{ data: null, error }];
+    await expect(updatePhotoText(input)).rejects.toBe(error);
+  });
+});
+
+describe("usePhotoActions", () => {
+  it("edit is updatePhotoText, and refreshes the list like the other two", () => {
+    const actions = usePhotoActions("b1", "f1") as unknown as Record<
+      "upload" | "edit" | "remove",
+      { mutationFn: unknown; onSettled: unknown }
+    >;
+    expect(actions.edit.mutationFn).toBe(updatePhotoText);
+    expect(actions.edit.onSettled).toBe(actions.remove.onSettled);
+    expect(actions.edit.onSettled).toBe(actions.upload.onSettled);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/data/photos.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` ("stores the name of a memory with its row", ba test của `updatePhotoText`, một test của `usePhotoActions`), `Test Files  1 failed (1)`, `Tests  5 failed | 8 passed (13)`. Hai test "the row carries no title key" xanh ngay: chúng canh giữ cách gửi hiện tại.

```bash
git add lib/data/photos.test.ts
git commit -m "test(photos): a name with the upload, and renaming a saved photo" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `lib/data/photos.ts` (patch 6)**

RLS từ chối một lệnh `update` bằng cách không cập nhật dòng nào và không báo lỗi; vì vậy lệnh xin lại `id` và coi danh sách rỗng là bị từ chối. Mutation `edit` dùng chung `onSettled` với hai mutation kia: danh sách ảnh được làm mới xong rồi nơi gọi mới được báo.

```diff
diff --git a/lib/data/photos.ts b/lib/data/photos.ts
index 99a8067..5e20ab2 100644
--- a/lib/data/photos.ts
+++ b/lib/data/photos.ts
@@ -100,2 +100,3 @@ export function usePhotoActions(babyId: string, familyId: string) {
         caption: string | null;
+        title?: string | null;
       }) => uploadPhoto({ babyId, familyId, ...input }),
@@ -103,2 +104,4 @@ export function usePhotoActions(babyId: string, familyId: string) {
     }),
+    // Spec 2026-12-24 R67: the list is fresh before the caller hears of it.
+    edit: useMutation({ mutationFn: updatePhotoText, onSettled }),
     remove: useMutation({ mutationFn: deletePhoto, onSettled }),
@@ -109,3 +112,6 @@ export function usePhotoActions(babyId: string, familyId: string) {
 // object away again. `visitId` is the doctor's visit a prescription belongs
-// to (spec 2026-11-26 §8.2); a photo of the Photos page has none.
+// to (spec 2026-11-26 §8.2); a photo of the Photos page has none. `title` is
+// the name of a memory (spec 2026-12-24 R64); a visit's photo has none. The
+// column is only sent with a name, so a photo without one is stored the same
+// way as before the column existed.
 export async function uploadPhoto(input: {
@@ -116,2 +122,3 @@ export async function uploadPhoto(input: {
   caption: string | null;
+  title?: string | null;
   visitId?: string | null;
@@ -137,2 +144,3 @@ export async function uploadPhoto(input: {
       visit_id: input.visitId ?? null,
+      ...(input.title ? { title: input.title } : {}),
     });
@@ -145,2 +153,18 @@ export async function uploadPhoto(input: {
 
+// Spec 2026-12-24 R67: the name and the note of a photo. A refusal by the
+// row-level policy raises no error: it updates no row.
+export async function updatePhotoText(input: {
+  id: string;
+  title: string | null;
+  caption: string | null;
+}): Promise<void> {
+  const { data, error } = await supabase()
+    .from("photos")
+    .update({ title: input.title, caption: input.caption })
+    .eq("id", input.id)
+    .select("id");
+  if (error) throw error;
+  if (data.length === 0) throw new PermissionDeniedError();
+}
+
 // Spec §5.2: delete the Storage object first, then the row.
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/data/photos.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  13 passed (13)`.

```bash
git add lib/data/photos.ts
git commit -m "feat(photos): a name with the upload, and renaming a saved photo" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2502 passed (2502)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

Run: `git status --short`
Expected: chỉ còn các dòng `??` của `docs/blueprint/`.
