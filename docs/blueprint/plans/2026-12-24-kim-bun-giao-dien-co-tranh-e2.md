# Kim Bun — Giao diện có tranh, plan E2: ba khối mới của Sổ kỷ niệm Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Có sẵn ba khối mà trang Sổ kỷ niệm cần, đều có test: nút "Thêm" dạng viên thuốc (`AddPill`), thẻ kỷ niệm (ảnh lớn, tên, ngày và tuổi, ghi chú), và sheet "Thêm kỷ niệm" chứa biểu mẫu thêm ảnh có ô Tên. Chúng chưa được trang nào dùng; plan E3 ráp vào.

**Architecture:** Ba tệp mới, mỗi tệp một việc. `MemoryCard` chỉ hiển thị một ảnh; `MemoryBatch` xin đường dẫn ký sẵn cho một lô ảnh rồi vẽ các thẻ. `MemoryFormView` là phần hiển thị của biểu mẫu, nhận mọi thứ qua props nên test được không cần chọn tệp; `AddMemorySheet` giữ trạng thái, gọi `usePhotoActions` và đóng khi lưu xong.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh`, ngay sau plan E1 (6 commit sau `da36029`). Baseline: `Test Files  241 passed (241)`, `Tests  2502 passed (2502)`.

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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-e2.md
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
| Task 1 | R63 |
| Task 2 | Thẻ của R65 (component); phần thẻ của T22 |
| Task 3 | Biểu mẫu và sheet của R64 (component); R110 của biểu mẫu thêm; phần biểu mẫu của T23; lượt chạy của T26 cho plan này |
| Đã xong ở plan A–E1 | R1–R48, R60, R61, R70, R100–R109, phần cơ sở dữ liệu của R112 và R113; T1–T21, T28 |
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

Hàng 4 (sheet "Thêm kỷ niệm") và hàng 5 (khoảng cách trong thân thẻ) được làm ở plan này; hàng 1 và 2 đã xong; các hàng còn lại thuộc plan E3. Chúng được ghi ở cả ba plan để người duyệt thấy trọn mốc E một lần.

## Contracts with Other Plans

**Consumes** (từ plan E1): `PhotoRow.title`; `memoryLine`, `memoryLabel`, `parsePhotoForm` có `title`; `usePhotoActions(…).upload` nhận `title`; `usePhotoUrls` (đã có). Đã có trên nhánh: `Sheet`, `OnlineOnly`, `Skeleton`, `Icon`, `Button`, `buttonClass`, `FIELD_INPUT`, `FIELD_LABEL`, `defaultTakenOn`, `exifDate`, `readHead`, `PhotoReadError`.

**Produces** (cho plan E3, và `AddPill` cho plan F):

- `components/ui/AddPill.tsx`: `AddPill({ label: string, "aria-label": string, onClick: () => void })`.
- `components/photos/MemoryCard.tsx`: `MemoryCard({ photo: PhotoRow, url: string | undefined, dob: string, onOpen: () => void })`; `MemoryBatch({ photos: PhotoRow[], dob: string, onOpen: (photo: PhotoRow, url: string | undefined) => void })`.
- `components/photos/AddMemorySheet.tsx`: `MemoryFormView({ fileName, title, takenOn, caption, dob, today, message, busy, inputKey?, onPick, onTitle, onTakenOn, onCaption, onSubmit })`; `memoryUpload(file, value)`, thứ được gửi đi cho một biểu mẫu đã kiểm; `AddMemorySheet({ baby: Baby, onClose: () => void })`.

---

### Task 1: Nút "Thêm" dạng viên thuốc (spec R63)

**Files:**

- Create: `components/ui/AddPill.tsx`
- Test: `components/ui/addpill.test.tsx` (mới)

**Interfaces:**

- Consumes: `Icon`, icon `plus`.
- Produces: `AddPill({ label, "aria-label", onClick })`.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && git log --oneline da36029..HEAD | wc -l`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `tsc --noEmit` không in lỗi, `Test Files  241 passed (241)`, `Tests  2502 passed (2502)`, và `6` (sáu commit của plan E1).

- [x] **Step 1: Viết test (patch 1)**

```diff
diff --git a/components/ui/addpill.test.tsx b/components/ui/addpill.test.tsx
new file mode 100644
index 0000000..3884ed5
--- /dev/null
+++ b/components/ui/addpill.test.tsx
@@ -0,0 +1,39 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { AddPill } from "./AddPill";
+import { hostElements } from "./testTree";
+
+// Spec 2026-12-24 R63.
+describe("AddPill", () => {
+  const pill = (
+    <AddPill label="Thêm" aria-label="Thêm kỷ niệm" onClick={() => {}} />
+  );
+
+  it("is an accent pill, 44 px tall at least, with a plus before its word", () => {
+    const html = renderToStaticMarkup(pill);
+    expect(html).toMatch(
+      /^<button type="button" aria-label="Thêm kỷ niệm" class="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-accent px-4 text-\[15px\] font-semibold text-on-accent">/,
+    );
+    expect(html).toMatch(
+      new RegExp(
+        `<svg[^>]*width="18" height="18"[^>]*><path d="${ICON_PATHS.plus}"[^>]*></path></svg>Thêm</button>$`,
+      ),
+    );
+  });
+
+  it("calls onClick without the event", () => {
+    let calls = 0;
+    const element = AddPill({
+      label: "Thêm",
+      "aria-label": "Thêm lần đo",
+      onClick: () => {
+        calls += 1;
+      },
+    });
+    const [button] = hostElements(element, "button");
+    (button.props.onClick as () => void)();
+    expect(calls).toBe(1);
+    expect(button.props["aria-label"]).toBe("Thêm lần đo");
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/ui/addpill.test.tsx 2>&1 | grep -E "Error: Cannot|Test Files|^ +Tests "`
Expected: `Error: Cannot find module './AddPill' imported from …/components/ui/addpill.test.tsx`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/ui/addpill.test.tsx
git commit -m "test(ui): AddPill" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `AddPill.tsx` (patch 2)**

```diff
diff --git a/components/ui/AddPill.tsx b/components/ui/AddPill.tsx
new file mode 100644
index 0000000..f4dafb9
--- /dev/null
+++ b/components/ui/AddPill.tsx
@@ -0,0 +1,24 @@
+import { Icon } from "./Icon";
+
+// Spec 2026-12-24 R63: the "add" button of a page header, with its word.
+export function AddPill({
+  label,
+  "aria-label": ariaLabel,
+  onClick,
+}: {
+  label: string;
+  "aria-label": string;
+  onClick: () => void;
+}) {
+  return (
+    <button
+      type="button"
+      aria-label={ariaLabel}
+      onClick={onClick}
+      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full bg-accent px-4 text-[15px] font-semibold text-on-accent"
+    >
+      <Icon name="plus" size={18} strokeWidth={2.4} />
+      {label}
+    </button>
+  );
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/ui/addpill.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  2 passed (2)`.

```bash
git add components/ui/AddPill.tsx
git commit -m "feat(ui): AddPill, the add button of a page header" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Thẻ kỷ niệm (spec R65)

**Files:**

- Create: `components/photos/MemoryCard.tsx`
- Test: `components/photos/memorycard.test.tsx` (mới)

**Interfaces:**

- Consumes: `memoryLine`, `memoryLabel` (plan E1); `usePhotoUrls`; `Skeleton`.
- Produces: `MemoryCard({ photo, url, dob, onOpen })`; `MemoryBatch({ photos, dob, onOpen })`.

- [x] **Step 1: Viết test (patch 3)**

```diff
diff --git a/components/photos/memorycard.test.tsx b/components/photos/memorycard.test.tsx
new file mode 100644
index 0000000..56389ca
--- /dev/null
+++ b/components/photos/memorycard.test.tsx
@@ -0,0 +1,78 @@
+import type { ReactNode } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import type { Baby, PhotoRow } from "@/lib/supabase/rows";
+import { MemoryCard } from "./MemoryCard";
+
+const baby = {
+  id: "b1",
+  family_id: "f1",
+  name: "Bun",
+  dob: "2026-09-10",
+} as Baby;
+const photo = (id: string, extra: Partial<PhotoRow> = {}) =>
+  ({
+    id,
+    baby_id: "b1",
+    storage_path: `f1/b1/${id}.jpg`,
+    taken_on: "2026-11-01",
+    title: null,
+    caption: null,
+    created_by: "u1",
+    ...extra,
+  }) as PhotoRow;
+const html = (node: ReactNode) => renderToStaticMarkup(node);
+const CARD =
+  '<button type="button" aria-label="LABEL" class="glass flex flex-col overflow-hidden rounded-[28px] text-left text-ink">';
+const LINE =
+  '<span class="text-[13px] leading-[18px] text-muted tabular-nums">';
+
+// Spec 2026-12-24 R65.
+describe("MemoryCard", () => {
+  const card = (row: PhotoRow, url?: string) =>
+    html(<MemoryCard photo={row} url={url} dob={baby.dob} onOpen={() => {}} />);
+
+  it("with a name and a note: the photo, the name, the day and age, the note", () => {
+    const out = card(
+      photo("p1", { title: "Biết lẫy", caption: "Ở nhà bà" }),
+      "https://example.test/p1.jpg",
+    );
+    expect(out).toBe(
+      `${CARD.replace("LABEL", "Biết lẫy")}<img src="https://example.test/p1.jpg" alt="" loading="lazy" class="aspect-[5/3] w-full object-cover"/>` +
+        '<span class="flex w-full flex-col gap-1 px-4 pt-3.5 pb-4">' +
+        '<span class="text-[17px] leading-[22px] font-bold">Biết lẫy</span>' +
+        `${LINE}01/11/2026 · 1 tháng 22 ngày</span>` +
+        '<span class="line-clamp-3 text-[15px] leading-[21px]">Ở nhà bà</span>' +
+        "</span></button>",
+    );
+  });
+
+  it("without a name: no title line; the note names it for a screen reader", () => {
+    const out = card(photo("p1", { caption: "Ở nhà bà" }));
+    expect(out).toContain('aria-label="Ở nhà bà"');
+    expect(out).not.toContain("text-[17px]");
+    expect(out).toContain(">Ở nhà bà</span>");
+  });
+
+  it("with neither: only the day and age; the day names it", () => {
+    const out = card(photo("p1"));
+    expect(out).toContain('aria-label="Ảnh ngày 2026-11-01"');
+    expect(out).not.toContain("text-[17px]");
+    expect(out).not.toContain("line-clamp-3");
+    expect(out).toContain(`${LINE}01/11/2026 · 1 tháng 22 ngày</span></span>`);
+  });
+
+  it("is a button that opens the memory", () => {
+    let opened = 0;
+    const element = MemoryCard({
+      photo: photo("p1"),
+      url: undefined,
+      dob: baby.dob,
+      onOpen: () => {
+        opened += 1;
+      },
+    });
+    (element.props.onClick as () => void)();
+    expect(opened).toBe(1);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/photos/memorycard.test.tsx 2>&1 | grep -E "Error: Cannot|Test Files|^ +Tests "`
Expected: `Error: Cannot find module './MemoryCard' imported from …/components/photos/memorycard.test.tsx`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/photos/memorycard.test.tsx
git commit -m "test(photos): the memory card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `MemoryCard.tsx` (patch 4)**

Ảnh là trang trí (`alt=""`); tên cho trình đọc màn hình là `aria-label` của nút. Khi chưa có đường dẫn ảnh, một khối xám cùng tỉ lệ 5:3 đứng thay, nên thẻ không đổi chiều cao khi ảnh tới. `MemoryBatch` được test ở plan E3, khi trang dùng nó.

```diff
diff --git a/components/photos/MemoryCard.tsx b/components/photos/MemoryCard.tsx
new file mode 100644
index 0000000..15ffb4d
--- /dev/null
+++ b/components/photos/MemoryCard.tsx
@@ -0,0 +1,81 @@
+"use client";
+
+import { Skeleton } from "@/components/ui/Skeleton";
+import { usePhotoUrls } from "@/lib/data/photos";
+import { memoryLabel, memoryLine } from "@/lib/rules/photos";
+import type { PhotoRow } from "@/lib/supabase/rows";
+
+// Spec 2026-12-24 R65: one memory, a large photo with its name, day and note.
+export function MemoryCard({
+  photo,
+  url,
+  dob,
+  onOpen,
+}: {
+  photo: PhotoRow;
+  // Not known yet (still being signed, or offline): a grey block of the same
+  // shape stands in for the picture.
+  url: string | undefined;
+  dob: string;
+  onOpen: () => void;
+}) {
+  return (
+    <button
+      type="button"
+      onClick={onOpen}
+      aria-label={memoryLabel(photo)}
+      className="glass flex flex-col overflow-hidden rounded-[28px] text-left text-ink"
+    >
+      {url ? (
+        <img
+          src={url}
+          alt=""
+          loading="lazy"
+          className="aspect-[5/3] w-full object-cover"
+        />
+      ) : (
+        <Skeleton className="aspect-[5/3] w-full rounded-none" />
+      )}
+      <span className="flex w-full flex-col gap-1 px-4 pt-3.5 pb-4">
+        {photo.title && (
+          <span className="text-[17px] leading-[22px] font-bold">
+            {photo.title}
+          </span>
+        )}
+        <span className="text-[13px] leading-[18px] text-muted tabular-nums">
+          {memoryLine(dob, photo.taken_on)}
+        </span>
+        {photo.caption && (
+          <span className="line-clamp-3 text-[15px] leading-[21px]">
+            {photo.caption}
+          </span>
+        )}
+      </span>
+    </button>
+  );
+}
+
+// One run of the list: its photos are signed together (spec R65).
+export function MemoryBatch({
+  photos,
+  dob,
+  onOpen,
+}: {
+  photos: PhotoRow[];
+  dob: string;
+  onOpen: (photo: PhotoRow, url: string | undefined) => void;
+}) {
+  const urls = usePhotoUrls(photos.map((photo) => photo.storage_path));
+  return photos.map((photo) => {
+    const url = urls.data?.[photo.storage_path];
+    return (
+      <MemoryCard
+        key={photo.id}
+        photo={photo}
+        url={url}
+        dob={dob}
+        onOpen={() => onOpen(photo, url)}
+      />
+    );
+  });
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/photos/memorycard.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  4 passed (4)`.

```bash
git add components/photos/MemoryCard.tsx
git commit -m "feat(photos): the memory card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Sheet "Thêm kỷ niệm" (spec R64)

**Files:**

- Create: `components/photos/AddMemorySheet.tsx`
- Test: `components/photos/addmemory.test.tsx` (mới)

**Interfaces:**

- Consumes: `parsePhotoForm` có `title`, `usePhotoActions(…).upload` nhận `title` (plan E1); `Sheet`, `OnlineOnly`.
- Produces: `MemoryFormView({ … })`; `memoryUpload(file, value)`; `AddMemorySheet({ baby, onClose })`.

- [x] **Step 1: Viết test (patch 5)**

```diff
diff --git a/components/photos/addmemory.test.tsx b/components/photos/addmemory.test.tsx
new file mode 100644
index 0000000..768fb71
--- /dev/null
+++ b/components/photos/addmemory.test.tsx
@@ -0,0 +1,131 @@
+import type { ReactNode } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { hostElements } from "@/components/ui/testTree";
+import type { Baby } from "@/lib/supabase/rows";
+import { AddMemorySheet, MemoryFormView, memoryUpload } from "./AddMemorySheet";
+
+const idle = { isPending: false, mutate: () => {} };
+vi.mock("@/lib/data/photos", () => ({
+  usePhotoActions: () => ({ upload: idle, edit: idle, remove: idle }),
+}));
+vi.mock("@/lib/hooks/useOnline", () => ({ useOnline: () => true }));
+
+const baby = {
+  id: "b1",
+  family_id: "f1",
+  name: "Bun",
+  dob: "2026-09-10",
+} as Baby;
+const html = (node: ReactNode) => renderToStaticMarkup(node);
+
+// Spec 2026-12-24 R64.
+describe("the Thêm kỷ niệm form", () => {
+  const form = (fileName: string | null, busy = false) =>
+    html(
+      <MemoryFormView
+        fileName={fileName}
+        title="Biết lẫy"
+        takenOn="2026-11-01"
+        caption="Ở nhà bà"
+        dob={baby.dob}
+        today="2026-12-24"
+        message={null}
+        busy={busy}
+        onPick={() => {}}
+        onTitle={() => {}}
+        onTakenOn={() => {}}
+        onCaption={() => {}}
+        onSubmit={() => {}}
+      />,
+    );
+
+  it("before a photo is chosen: only the picker, and a submit button that is off", () => {
+    const out = form(null);
+    expect(out).toMatch(
+      /<label class="[^"]*rounded-full[^"]*">.*Chọn ảnh<input type="file" accept="image\/\*" class="sr-only"\/><\/label>/,
+    );
+    expect(out.match(/<input /g)).toHaveLength(1);
+    expect(out).not.toContain("Tên (không bắt buộc)");
+    expect(out).not.toContain("Ngày chụp");
+    expect(out).not.toContain("Ghi chú");
+    expect(out).toMatch(
+      /<button type="submit" disabled=""[^>]*>Tải ảnh lên<\/button>/,
+    );
+  });
+
+  it("once a photo is chosen: Tên, Ngày chụp, Ghi chú, in that order, then the button", () => {
+    const out = form("lay.jpg");
+    expect(out).toContain("Chọn ảnh khác");
+    expect(out).toContain(">lay.jpg</p>");
+    const order = [
+      ">Tên (không bắt buộc)</span>",
+      ">Ngày chụp</span>",
+      ">Ghi chú (không bắt buộc)</span>",
+      ">Tải ảnh lên</button>",
+    ].map((t) => out.indexOf(t));
+    expect(order.every((i) => i >= 0)).toBe(true);
+    expect([...order].sort((a, b) => a - b)).toEqual(order);
+    expect(out).toMatch(
+      /Tên \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="60" value="Biết lẫy"\/>/,
+    );
+    expect(out).toMatch(
+      /Ngày chụp<\/span><input type="date" class="[^"]*" min="2026-09-10" max="2026-12-24" value="2026-11-01"\/>/,
+    );
+    expect(out).toMatch(
+      /Ghi chú \(không bắt buộc\)<\/span><input class="[^"]*" maxLength="200" value="Ở nhà bà"\/>/,
+    );
+    expect(out).not.toMatch(/<button type="submit" disabled=""/);
+  });
+
+  it("while it uploads the button says so", () => {
+    expect(form("lay.jpg", true)).toContain("Đang tải lên…");
+  });
+
+  it("a message is a status line above the button", () => {
+    const element = MemoryFormView({
+      fileName: "lay.jpg",
+      title: "x",
+      takenOn: "",
+      caption: "",
+      dob: baby.dob,
+      today: "2026-12-24",
+      message: "Tên tối đa 60 ký tự.",
+      busy: false,
+      onPick: () => {},
+      onTitle: () => {},
+      onTakenOn: () => {},
+      onCaption: () => {},
+      onSubmit: () => {},
+    });
+    const [status] = hostElements(element, "p").filter(
+      (node) => node.props.role === "status",
+    );
+    expect(status.props.children).toBe("Tên tối đa 60 ký tự.");
+  });
+
+  it("lives in a sheet titled Thêm kỷ niệm, inside the needs-network fieldset", () => {
+    const out = html(<AddMemorySheet baby={baby} onClose={() => {}} />);
+    expect(out).toContain("<dialog");
+    expect(out).toContain(">Thêm kỷ niệm</h2>");
+    expect(out).toMatch(/<fieldset[^>]*><form /);
+    expect(out).toContain('type="file"');
+    expect(out).not.toContain("Tên (không bắt buộc)");
+  });
+
+  it("sends the file with the day, the name and the note of the checked form", () => {
+    const file = { name: "lay.jpg" } as File;
+    expect(
+      memoryUpload(file, {
+        taken_on: "2026-11-01",
+        title: "Biết lẫy",
+        caption: null,
+      }),
+    ).toEqual({
+      file,
+      takenOn: "2026-11-01",
+      title: "Biết lẫy",
+      caption: null,
+    });
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/photos/addmemory.test.tsx 2>&1 | grep -E "Error: Cannot|Test Files|^ +Tests "`
Expected: một dòng `Error: Cannot find module` gọi tên `AddMemorySheet`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add components/photos/addmemory.test.tsx
git commit -m "test(photos): the Thêm kỷ niệm sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `AddMemorySheet.tsx` (patch 6)**

Nhãn, cách chọn ngày mặc định, nén ảnh, thông báo lỗi và nút gửi chép từ `UploadForm` hiện có trong `PhotosScreen.tsx` (plan E3 xóa nó ở đó). Khác: có ô "Tên (không bắt buộc)" đứng trước "Ngày chụp"; lưu xong thì gọi `onClose` thay vì hiện "Đã tải ảnh lên."; biểu mẫu nằm trong `Sheet`, và sheet hỏi lại trước khi đóng nếu đã chọn ảnh (Spec Deviations). Thứ gửi đi được dựng bằng hàm thuần `memoryUpload`, để có test canh việc tên đi cùng ảnh; phần còn lại của `AddMemorySheet` (chọn tệp, gửi, đóng) chỉ kiểm được bằng tay ở bước M8.

```diff
diff --git a/components/photos/AddMemorySheet.tsx b/components/photos/AddMemorySheet.tsx
new file mode 100644
index 0000000..506bb29
--- /dev/null
+++ b/components/photos/AddMemorySheet.tsx
@@ -0,0 +1,200 @@
+"use client";
+
+import { useState, type FormEvent } from "react";
+import { OnlineOnly } from "@/components/OnlineOnly";
+import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
+import { Button, buttonClass } from "@/components/ui/Button";
+import { Icon } from "@/components/ui/Icon";
+import { Sheet } from "@/components/ui/Sheet";
+import { toVietnameseError } from "@/lib/data/errors";
+import { usePhotoActions } from "@/lib/data/photos";
+import { PhotoReadError, readHead } from "@/lib/photoCompress";
+import { exifDate } from "@/lib/rules/exifDate";
+import { defaultTakenOn, parsePhotoForm } from "@/lib/rules/photos";
+import { vnDateString } from "@/lib/rules/time";
+import type { Baby } from "@/lib/supabase/rows";
+import { cx } from "@/lib/ui/cx";
+
+// Spec 2026-12-24 R64: what the form shows. The three fields after the
+// picker appear once a photo is chosen.
+export function MemoryFormView({
+  fileName,
+  title,
+  takenOn,
+  caption,
+  dob,
+  today,
+  message,
+  busy,
+  inputKey = 0,
+  onPick,
+  onTitle,
+  onTakenOn,
+  onCaption,
+  onSubmit,
+}: {
+  // The chosen photo's file name; null before one is chosen.
+  fileName: string | null;
+  title: string;
+  takenOn: string;
+  caption: string;
+  dob: string;
+  today: string;
+  message: string | null;
+  busy: boolean;
+  // Changing it clears the file input.
+  inputKey?: number;
+  onPick: (file: File | null) => void;
+  onTitle: (value: string) => void;
+  onTakenOn: (value: string) => void;
+  onCaption: (value: string) => void;
+  onSubmit: (event: FormEvent) => void;
+}) {
+  return (
+    <form onSubmit={onSubmit} className="flex flex-col gap-3 pt-1">
+      {/* The native file input shows English ("Choose File"), so it hides behind a Vietnamese button. */}
+      <label
+        className={cx(
+          buttonClass({ variant: "secondary", block: true }),
+          "cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-text",
+        )}
+      >
+        <Icon name="image" size={20} />
+        {fileName ? "Chọn ảnh khác" : "Chọn ảnh"}
+        <input
+          key={inputKey}
+          type="file"
+          accept="image/*"
+          className="sr-only"
+          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
+        />
+      </label>
+      {fileName && (
+        <>
+          <p className="truncate px-1 text-[13px] text-muted">{fileName}</p>
+          <label className="flex flex-col gap-1.5">
+            <span className={FIELD_LABEL}>Tên (không bắt buộc)</span>
+            <input
+              className={FIELD_INPUT}
+              maxLength={60}
+              value={title}
+              onChange={(e) => onTitle(e.target.value)}
+            />
+          </label>
+          <label className="flex flex-col gap-1.5">
+            <span className={FIELD_LABEL}>Ngày chụp</span>
+            <input
+              type="date"
+              className={FIELD_INPUT}
+              min={dob}
+              max={today}
+              value={takenOn}
+              onChange={(e) => onTakenOn(e.target.value)}
+            />
+          </label>
+          <label className="flex flex-col gap-1.5">
+            <span className={FIELD_LABEL}>Ghi chú (không bắt buộc)</span>
+            <input
+              className={FIELD_INPUT}
+              maxLength={200}
+              value={caption}
+              onChange={(e) => onCaption(e.target.value)}
+            />
+          </label>
+        </>
+      )}
+      {message && (
+        <p role="status" className="text-[15px] text-ink">
+          {message}
+        </p>
+      )}
+      <Button type="submit" block disabled={!fileName} busy={busy}>
+        {busy ? "Đang tải lên…" : "Tải ảnh lên"}
+      </Button>
+    </form>
+  );
+}
+
+// Spec 2026-12-24 R61, R64: what is sent for a checked form.
+export function memoryUpload(
+  file: File,
+  value: { taken_on: string; title: string | null; caption: string | null },
+) {
+  return {
+    file,
+    takenOn: value.taken_on,
+    title: value.title,
+    caption: value.caption,
+  };
+}
+
+// Spec 2026-12-24 R64: the sheet behind the "Thêm" button. It closes once the
+// photo is saved.
+export function AddMemorySheet({
+  baby,
+  onClose,
+}: {
+  baby: Baby;
+  onClose: () => void;
+}) {
+  const actions = usePhotoActions(baby.id, baby.family_id);
+  const [file, setFile] = useState<File | null>(null);
+  const [title, setTitle] = useState("");
+  const [takenOn, setTakenOn] = useState("");
+  const [caption, setCaption] = useState("");
+  const [message, setMessage] = useState<string | null>(null);
+  const today = vnDateString(new Date());
+
+  async function pick(next: File | null) {
+    setFile(next);
+    setMessage(null);
+    if (!next) return;
+    const day = exifDate(await readHead(next).catch(() => new Uint8Array()));
+    setTakenOn(defaultTakenOn(day, next.lastModified, baby.dob, new Date()));
+  }
+
+  function submit(event: FormEvent) {
+    event.preventDefault();
+    if (!file) {
+      setMessage("Chọn một ảnh trước.");
+      return;
+    }
+    const parsed = parsePhotoForm(
+      { takenOn, title, caption },
+      { dob: baby.dob, today },
+    );
+    if (!parsed.ok) {
+      setMessage(parsed.message);
+      return;
+    }
+    actions.upload.mutate(memoryUpload(file, parsed.value), {
+      onSuccess: onClose,
+      onError: (e) =>
+        setMessage(
+          e instanceof PhotoReadError ? e.message : toVietnameseError(e),
+        ),
+    });
+  }
+
+  return (
+    <Sheet open onClose={onClose} title="Thêm kỷ niệm" dirty={file !== null}>
+      <OnlineOnly>
+        <MemoryFormView
+          fileName={file?.name ?? null}
+          title={title}
+          takenOn={takenOn}
+          caption={caption}
+          dob={baby.dob}
+          today={today}
+          message={message}
+          busy={actions.upload.isPending}
+          onPick={(next) => void pick(next)}
+          onTitle={setTitle}
+          onTakenOn={setTakenOn}
+          onCaption={setCaption}
+          onSubmit={submit}
+        />
+      </OnlineOnly>
+    </Sheet>
+  );
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/photos/addmemory.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  6 passed (6)`.

```bash
git add components/photos/AddMemorySheet.tsx
git commit -m "feat(photos): the Thêm kỷ niệm sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm kiểu, toàn bộ test và build**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests " && bun run build 2>&1 | tail -3`
Expected: `tsc --noEmit` không in lỗi, `Test Files  244 passed (244)`, `Tests  2514 passed (2514)`; ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Build đo trên bản sao với khóa Supabase giả.)

Ba khối mới chưa nằm trên trang nào, nên không có gì để nhìn trong trình duyệt ở plan này; plan E3 nhìn cả trang.

Run: `git status --short`
Expected: chỉ còn các dòng `??` của `docs/blueprint/`.
