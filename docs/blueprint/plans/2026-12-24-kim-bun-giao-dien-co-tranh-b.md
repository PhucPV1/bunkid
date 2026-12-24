# Kim Bun — Giao diện có tranh, plan B: icon màu ở mọi chỗ có icon loại ghi Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** Mọi chỗ trong app đang vẽ icon nét của một loại ghi (bú, ngủ, tã, thuốc…) chuyển sang icon màu: hai hàng nút trên Hôm nay, bảng nút cộng, Gần đây, hàng đồng hồ, Nhật ký, ô đồng hồ trên thanh tab và đầu sáu sheet ghi. Nút đang chạy được đánh dấu bằng viền sáng thay cho nền đặc.

**Architecture:** Chỉ đổi phần vẽ. Mỗi nơi thay `<Icon name={category.icon}>` bằng `<ArtIcon name={category.art}>` của plan A, giữ kích thước ô. `lib/ui/categories.ts` thêm bảng `CATEGORY_RING` cho viền của nút đang chạy. `Sheet` nhận thêm prop `art`. Test tìm icon bằng một hàm chung `artMark` trong `components/ui/testTree.ts`.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Làm tiếp trên nhánh `feat/kim-bun-giao-dien-co-tranh` @ `d8abf03` (đầu nhánh sau plan A). Baseline: `Test Files  238 passed (238)`, `Tests  2365 passed (2365)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A | A | Bộ tranh. Đã xong (10 commit, đầu nhánh `d8abf03`). | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md` |
| B | B | Icon màu ở mọi chỗ có icon loại ghi. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-b.md` |
| C | C | Trang Hôm nay. | chưa viết |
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

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này (10 khối; một khối có thể sửa nhiều tệp). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-b.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo ở `d8abf03`, đã áp đúng các patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác; số dòng và tên test thì đúng như ghi.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, các file plan và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Plan F commit chúng khi người dùng đồng ý. Không push trước đó.
- **Markup của icon màu làm nhiễu ba kiểu khẳng định cũ**, các patch test đã sửa: `<linearGradient` khớp với `/<li/` (đếm `<li ` có dấu cách); markup có thuộc tính `opacity` và `stroke-width` (tìm lớp CSS hoặc `stroke="currentColor"` của icon nét thay cho chuỗi trần). Gặp test khác đỏ vì lý do này ở plan sau thì sửa theo cùng cách.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Nền của R9: `CATEGORY_RING` và hàm test `artMark` (chưa yêu cầu nào trọn vẹn) |
| Task 2 | R10, R11 |
| Task 3 | R12 |
| Task 4 | R13, R14, R104 |
| Task 5 | R9, R15; test T8 |
| Task 6 | R16; lượt chạy của T26 cho mốc B |
| Đã xong ở plan A | R1–R8; T1–T7 |
| Not in this plan | R17–R26, R100–R103, R105–R108; T9–T12, T27; M2–M6, M10, M11 — plan C |
| Not in this plan | R30–R35, R40–R48, R70, R109; T13–T19; M7 — plan D |
| Not in this plan | R60–R69, R110–R113; T20–T23, T28; M1, M8 — plan E |
| Not in this plan | R80–R82, R90–R92; T24, T25; M9; T26 lần cuối — plan F |

Ba điểm về ranh giới với plan C:

- R9 nói cả cỡ 56→36; ô 56 px duy nhất là vòng tròn của thẻ trạng thái trên Hôm nay, thuộc R21 của plan C. Plan này làm trọn R9 cho mọi ô còn lại.
- R104 có ba phần. Plan này làm phần `TimerRow`, ô đồng hồ của thanh tab và các sheet (qua `categoryOf`), và giữ nguyên `RecentCard`, `HistoryList`. Phần "thẻ trạng thái" chỉ làm được cùng R21, nên plan C phải làm nốt và thêm test cho nó.
- R16 có câu "sau mốc B và C, các bảng `CATEGORY_RUNNING`, `CATEGORY_SOLID`, `CATEGORY_TEXT` bị xóa nếu không nơi nào còn dùng". Sau plan này `CATEGORY_SOLID` và `CATEGORY_TEXT` không còn nơi dùng, nhưng `HeroCard` vẫn dùng `CATEGORY_RUNNING` cho tới plan C, nên việc xóa cả ba (cùng test của chúng) để plan C làm một lần. Phần còn lại của R16 (mọi icon nét khác giữ nguyên) được Task 6 chứng minh.

## Spec Deviations

Plan không trái spec ở điểm nào. Một chỗ spec không nói mà plan tự chọn:

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R15: `Sheet` nhận `art`; khi có thì ô 36 px vẽ icon màu | Ô chỉ được vẽ khi có `iconColor`, như trước; có `art` mà không có `iconColor` thì không có ô | Giữ đúng điều kiện đang có của ô; cả sáu sheet đều truyền `iconColor` | gap filled — assistant |

## Contracts with Other Plans

**Consumes** (từ plan A, đã có trên nhánh): `ArtIcon({ name, size, className? })` trong `components/ui/ArtIcon.tsx`; `ArtIconName`, `ART_ICON_MARKUP` trong `lib/art/iconMarkup.ts`; trường `art: ArtIconName` trên mọi phần tử của `CATEGORIES` và trên kết quả của `categoryOf`.

**Produces** (cho plan C–F):

- `lib/ui/categories.ts`: `CATEGORY_RING: Record<CategoryToken, string>`, mỗi giá trị là `ring-[3px] ring-<token>/45`.
- `components/ui/testTree.ts`: `artMark(name: ArtIconName): string`, đoạn dài nhất của hình vẽ icon không chứa tham chiếu gradient; test nào cần biết một icon màu có mặt thì tìm chuỗi này.
- `components/ui/Sheet.tsx`: prop tùy chọn `art?: ArtIconName`.
- Việc để lại cho plan C: xóa `CATEGORY_RUNNING`, `CATEGORY_SOLID`, `CATEGORY_TEXT` và test của chúng sau khi `HeroCard` thôi dùng `CATEGORY_RUNNING`.

---

### Task 1: Viền của nút đang chạy và hàm test `artMark` (nền của spec R9)

**Files:**

- Modify: `lib/ui/categories.ts`, `components/ui/testTree.ts`
- Test: `lib/ui/categories.test.ts`, `components/ui/articon.test.tsx`

**Interfaces:**

- Consumes: `ART_ICON_MARKUP`, `ART_ICON_NAMES`, `ArtIconName` (plan A).
- Produces: `CATEGORY_RING: Record<CategoryToken, string>`; `artMark(name: ArtIconName): string`.

- [x] **Step 0: Kiểm nhánh và baseline**

Run: `git branch --show-current && git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-giao-dien-co-tranh`, `d8abf03`, `tsc --noEmit` không in lỗi, `Test Files  238 passed (238)`, `Tests  2365 passed (2365)`. Nếu nhánh đã đi quá `d8abf03`: ghi lại số baseline thật và cộng phần chênh vào con số toàn bộ ở Task 6 Step 1 (plan này thêm 7 test, không thêm file test).

- [x] **Step 1: Viết test (patch 1)**

```diff
diff --git a/components/ui/articon.test.tsx b/components/ui/articon.test.tsx
index e41ab8f..d3352fe 100644
--- a/components/ui/articon.test.tsx
+++ b/components/ui/articon.test.tsx
@@ -2,4 +2,5 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it } from "vitest";
-import { ART_ICON_MARKUP } from "@/lib/art/iconMarkup";
+import { ART_ICON_MARKUP, ART_ICON_NAMES } from "@/lib/art/iconMarkup";
 import { ArtIcon, ArtIconView } from "./ArtIcon";
+import { artMark } from "./testTree";
 
@@ -43,2 +44,14 @@ describe("ArtIcon", () => {
 
+  // The other component tests find an icon by this mark.
+  it("artMark tells the 21 icons apart and is in the drawn icon", () => {
+    const marks = ART_ICON_NAMES.map(artMark);
+    expect(new Set(marks).size).toBe(21);
+    for (const mark of marks) expect(mark.length).toBeGreaterThan(20);
+    for (const name of ART_ICON_NAMES)
+      expect(
+        renderToStaticMarkup(<ArtIcon name={name} size={24} />),
+        name,
+      ).toContain(artMark(name));
+  });
+
   it("draws the night markup for Ban đêm", () => {
diff --git a/lib/ui/categories.test.ts b/lib/ui/categories.test.ts
index f7b5436..7434793 100644
--- a/lib/ui/categories.test.ts
+++ b/lib/ui/categories.test.ts
@@ -7,2 +7,3 @@ import {
   CATEGORY_CHIP,
+  CATEGORY_RING,
   CATEGORY_RUNNING,
@@ -93,2 +94,10 @@ describe("category class maps", () => {
 
+  // Spec 2026-12-24 R9: the mark of a running timer on an art-icon tile.
+  it("CATEGORY_RING rings every category in its colour, without a fill", () => {
+    expect(CATEGORY_RING["cat-sleep"]).toBe("ring-[3px] ring-cat-sleep/45");
+    expect(Object.keys(CATEGORY_RING)).toHaveLength(9);
+    for (const classes of Object.values(CATEGORY_RING))
+      expect(classes).not.toContain("bg-");
+  });
+
   it("CATEGORY_RUNNING fills every category with its colour inside a halo", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/ui/categories.test.ts components/ui/articon.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: hai dòng `×` ("CATEGORY_RING rings every category in its colour, without a fill", "artMark tells the 21 icons apart and is in the drawn icon"), `Test Files  2 failed (2)`, `Tests  2 failed | 16 passed (18)`.

```bash
git add lib/ui/categories.test.ts components/ui/articon.test.tsx
git commit -m "test(art): the running ring and a mark to find an art icon by" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (patch 2)**

`artMark` lấy đoạn dài nhất giữa hai tham chiếu gradient: đoạn đó giống nhau ở mọi lần vẽ (id thì mỗi lần một khác) và khác nhau giữa 21 icon.

```diff
diff --git a/components/ui/testTree.ts b/components/ui/testTree.ts
index 6bdd2fe..45cd827 100644
--- a/components/ui/testTree.ts
+++ b/components/ui/testTree.ts
@@ -1,2 +1,3 @@
 import { isValidElement, type ReactElement, type ReactNode } from "react";
+import { ART_ICON_MARKUP, type ArtIconName } from "@/lib/art/iconMarkup";
 
@@ -43 +44,11 @@ export function findElements(
 }
+
+// The longest stretch of an art icon's drawing that has no gradient reference
+// in it: the same in every instance (ids differ), and different for each of
+// the 21 icons.
+export function artMark(name: ArtIconName): string {
+  return ART_ICON_MARKUP[name].light
+    .split("</defs>")[1]
+    .split(/url\(#__ID__-[a-z]+\)/)
+    .reduce((longest, part) => (part.length > longest.length ? part : longest));
+}
diff --git a/lib/ui/categories.ts b/lib/ui/categories.ts
index 71042a4..0aeba09 100644
--- a/lib/ui/categories.ts
+++ b/lib/ui/categories.ts
@@ -97,2 +97,16 @@ export const CATEGORY_RUNNING: Record<CategoryToken, string> = {
 
+// Spec 2026-12-24 R9: a running art-icon tile keeps its tint and gains a ring
+// in the category colour.
+export const CATEGORY_RING: Record<CategoryToken, string> = {
+  "cat-feed": "ring-[3px] ring-cat-feed/45",
+  "cat-bottle": "ring-[3px] ring-cat-bottle/45",
+  "cat-sleep": "ring-[3px] ring-cat-sleep/45",
+  "cat-diaper": "ring-[3px] ring-cat-diaper/45",
+  "cat-pump": "ring-[3px] ring-cat-pump/45",
+  "cat-tummy": "ring-[3px] ring-cat-tummy/45",
+  "cat-med": "ring-[3px] ring-cat-med/45",
+  "cat-temp": "ring-[3px] ring-cat-temp/45",
+  "cat-bath": "ring-[3px] ring-cat-bath/45",
+};
+
 // The same solid circle without the halo, under an icon in the page colour.
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/ui/categories.test.ts components/ui/articon.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  18 passed (18)`.

```bash
git add lib/ui/categories.ts components/ui/testTree.ts
git commit -m "feat(art): the running ring and a mark to find an art icon by" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: Hai hàng nút trên Hôm nay (spec R10, R11)

**Files:**

- Modify: `components/home/QuickLogGrid.tsx`, `components/home/TimerButtons.tsx`
- Test: `components/home/buttons.test.tsx`

**Interfaces:**

- Consumes: `ArtIcon`, `CATEGORIES[type].art` (plan A); `CATEGORY_RING`, `artMark` (Task 1).
- Produces: không có gì cho task khác.

- [x] **Step 1: Sửa test (patch 3)**

```diff
diff --git a/components/home/buttons.test.tsx b/components/home/buttons.test.tsx
index 3d05921..43f9f72 100644
--- a/components/home/buttons.test.tsx
+++ b/components/home/buttons.test.tsx
@@ -2,3 +2,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { findElements } from "@/components/ui/testTree";
+import { artMark, findElements } from "@/components/ui/testTree";
 import type { RunningLog } from "@/lib/rules/timer";
@@ -16,3 +16,3 @@ const leftFeed: RunningLog = {
 describe("TimerButtons", () => {
-  it("shows five 58 px round buttons with labels, in spec order", () => {
+  it("shows five 58 px tiles with labels, in spec order", () => {
     const html = renderToStaticMarkup(
@@ -27,3 +27,2 @@ describe("TimerButtons", () => {
     expect(labels).toEqual(["Bú trái", "Bú phải", "Ngủ", "Hút sữa", "Nằm sấp"]);
-    expect(html).toContain(`d="${ICON_PATHS.moon}"`);
     expect(html).not.toContain("Dừng");
@@ -31,3 +30,20 @@ describe("TimerButtons", () => {
 
-  it("fills a running timer with its colour and a halo, and offers to stop it", () => {
+  // Spec 2026-12-24 R9 and R11.
+  it("draws each timer's art icon on its tint, in a tile with 20 px corners", () => {
+    const html = renderToStaticMarkup(
+      <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
+    );
+    expect(html.match(/size-\[58px\][^"]*rounded-\[20px\]/g)).toHaveLength(5);
+    expect(html.match(/width="38" height="38"/g)).toHaveLength(5);
+    expect(html.split(artMark("feed"))).toHaveLength(3);
+    for (const name of ["sleep", "pump", "tummy"] as const)
+      expect(html.split(artMark(name)), name).toHaveLength(2);
+    expect(html).toContain("rounded-[20px] bg-cat-sleep/15 text-cat-sleep");
+    expect(html).toContain("rounded-[20px] bg-cat-pump/15 text-cat-pump");
+    expect(html).not.toContain("glass");
+    expect(html).not.toContain("ring-");
+    expect(html).not.toContain(`d="${ICON_PATHS.moon}"`);
+  });
+
+  it("rings a running timer on its tint, and offers to stop it", () => {
     const html = renderToStaticMarkup(
@@ -37,3 +53,7 @@ describe("TimerButtons", () => {
     expect(html).toContain('aria-label="Dừng bú trái"');
-    expect(html).toContain("bg-cat-feed ring-4 ring-cat-feed/30 text-bg");
+    expect(html).toContain(
+      "rounded-[20px] bg-cat-feed/15 text-cat-feed ring-[3px] ring-cat-feed/45",
+    );
+    expect(html.match(/ring-\[3px\]/g)).toHaveLength(1);
+    expect(html).not.toContain("text-bg");
     expect(html).toContain('aria-label="Bú phải"');
@@ -84,3 +104,3 @@ describe("QuickLogGrid", () => {
 
-  it("is one row of five 58 px round buttons with labels, in spec order", () => {
+  it("is one row of five 58 px tiles with labels, in spec order", () => {
     expect(html).toContain(">Ghi nhanh</h2>");
@@ -88,3 +108,3 @@ describe("QuickLogGrid", () => {
     expect(html.match(/<button/g)).toHaveLength(5);
-    expect(html.match(/size-\[58px\]/g)).toHaveLength(5);
+    expect(html.match(/size-\[58px\][^"]*rounded-\[20px\]/g)).toHaveLength(5);
     const labels = [
@@ -97,6 +117,7 @@ describe("QuickLogGrid", () => {
 
-  it("tints the four log circles with their category colour, without glass", () => {
+  // Spec 2026-12-24 R10.
+  it("tints the four log tiles with their category colour and draws their art icons", () => {
     for (const token of ["diaper", "bottle", "med"])
       expect(html).toContain(
-        `rounded-full bg-cat-${token}/15 text-cat-${token}`,
+        `rounded-[20px] bg-cat-${token}/15 text-cat-${token}`,
       );
@@ -104,12 +125,15 @@ describe("QuickLogGrid", () => {
     expect(html.match(/bg-cat-diaper\/15 text-cat-diaper/g)).toHaveLength(1);
-    expect(html).toContain("rounded-full bg-cat-bath/15 text-cat-bath");
+    expect(html).toContain("rounded-[20px] bg-cat-bath/15 text-cat-bath");
     expect(html).not.toContain("cat-temp");
+    for (const name of ["diaper", "bottle", "med", "bath"] as const)
+      expect(html.split(artMark(name)), name).toHaveLength(2);
+    expect(html.match(/width="38" height="38"/g)).toHaveLength(4);
     for (const icon of ["drop", "bottle", "pill", "bath"] as const)
-      expect(html).toContain(`d="${ICON_PATHS[icon]}"`);
-    expect(html.match(/stroke-width="2.2"/g)).toHaveLength(4);
+      expect(html).not.toContain(`d="${ICON_PATHS[icon]}"`);
     expect(html).not.toContain("glass");
+    expect(html).not.toContain("rounded-full");
   });
 
-  it("draws Khác as three bold dots on a muted circle", () => {
-    expect(html).toContain("rounded-full bg-muted/15 text-ink");
+  it("draws Khác as three bold dots on a muted tile", () => {
+    expect(html).toContain("rounded-[20px] bg-muted/15 text-ink");
     expect(html).toContain(`d="${ICON_PATHS.more}"`);
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/home/buttons.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` ("draws each timer's art icon on its tint, in a tile with 20 px corners", "rings a running timer on its tint, and offers to stop it", "is one row of five 58 px tiles with labels, in spec order", "tints the four log tiles with their category colour and draws their art icons", "draws Khác as three bold dots on a muted tile"), `Test Files  1 failed (1)`, `Tests  5 failed | 8 passed (13)`.

```bash
git add components/home/buttons.test.tsx
git commit -m "test(home): art icons on the timer and quick-log tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa hai component (patch 4)**

Ô không chạy của `TimerButtons` bỏ nền `glass` và dùng nền nhạt theo màu loại như `QuickLogGrid`; ô đang chạy thêm `CATEGORY_RING`. Cả hai hàng đổi từ tròn sang bo 20 px; ô "Khác" giữ icon nét.

```diff
diff --git a/components/home/QuickLogGrid.tsx b/components/home/QuickLogGrid.tsx
index 103b647..0d3e5f5 100644
--- a/components/home/QuickLogGrid.tsx
+++ b/components/home/QuickLogGrid.tsx
@@ -1 +1,2 @@
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Icon } from "@/components/ui/Icon";
@@ -15,7 +16,8 @@ const BUTTON =
   "flex flex-col items-center gap-1.5 transition-transform duration-[120ms] active:scale-[0.97]";
-const CIRCLE = "flex size-[58px] items-center justify-center rounded-full";
+// Spec 2026-12-24 R10: 58 px tiles with 20 px corners.
+const TILE = "flex size-[58px] items-center justify-center rounded-[20px]";
 const LABEL = "text-xs leading-4 font-medium text-ink";
 
-// Spec 2026-11-19 §3.4: one row of five round buttons, sized like the timer
-// row. The circles are tinted, not glass, so the two rows look different.
+// Spec 2026-11-19 §3.4: one row of five buttons, sized like the timer row.
+// Spec 2026-12-24 R10: each log type shows its art icon on its tint.
 export function QuickLogGrid({
@@ -39,4 +41,4 @@ export function QuickLogGrid({
           >
-            <span className={cx(CIRCLE, CATEGORY_CHIP[CATEGORIES[type].token])}>
-              <Icon name={CATEGORIES[type].icon} size={24} strokeWidth={2.2} />
+            <span className={cx(TILE, CATEGORY_CHIP[CATEGORIES[type].token])}>
+              <ArtIcon name={CATEGORIES[type].art} size={38} />
             </span>
@@ -46,3 +48,3 @@ export function QuickLogGrid({
         <button type="button" onClick={() => onMore()} className={BUTTON}>
-          <span className={cx(CIRCLE, "bg-muted/15 text-ink")}>
+          <span className={cx(TILE, "bg-muted/15 text-ink")}>
             <Icon name="more" size={24} strokeWidth={3} />
diff --git a/components/home/TimerButtons.tsx b/components/home/TimerButtons.tsx
index 9490e8c..779fe3f 100644
--- a/components/home/TimerButtons.tsx
+++ b/components/home/TimerButtons.tsx
@@ -1,3 +1,3 @@
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { HintBadge } from "@/components/ui/HintBadge";
-import { Icon } from "@/components/ui/Icon";
 import {
@@ -11,7 +11,3 @@ import {
 import type { BreastSide, RunningLog, TimerButton } from "@/lib/rules/timer";
-import {
-  CATEGORIES,
-  CATEGORY_RUNNING,
-  CATEGORY_TEXT,
-} from "@/lib/ui/categories";
+import { CATEGORIES, CATEGORY_CHIP, CATEGORY_RING } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
@@ -71,13 +67,10 @@ export function TimerButtons({
                 className={cx(
-                  "relative flex size-[58px] items-center justify-center rounded-full",
-                  on
-                    ? `${CATEGORY_RUNNING[token]} text-bg`
-                    : `glass ${CATEGORY_TEXT[token]}`,
+                  // Spec 2026-12-24 R9 and R11: the art icon on its tint; a
+                  // ring marks the running timer.
+                  "relative flex size-[58px] items-center justify-center rounded-[20px]",
+                  CATEGORY_CHIP[token],
+                  on && CATEGORY_RING[token],
                 )}
               >
-                <Icon
-                  name={CATEGORIES[action.category].icon}
-                  size={24}
-                  strokeWidth={2.2}
-                />
+                <ArtIcon name={CATEGORIES[action.category].art} size={38} />
                 {suggested && (
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/home/buttons.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  13 passed (13)`.

```bash
git add components/home/QuickLogGrid.tsx components/home/TimerButtons.tsx
git commit -m "feat(home): art icons on the timer and quick-log tiles" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: Bảng nút cộng (spec R12)

**Files:**

- Modify: `components/actions/ActionSheet.tsx`
- Test: `components/actions/actionsheet.test.tsx`

**Interfaces:**

- Consumes: `ArtIcon`, `CATEGORIES[category].art` (plan A); `CATEGORY_RING`, `artMark` (Task 1).
- Produces: không có gì cho task khác.

- [x] **Step 1: Sửa test (patch 5)**

```diff
diff --git a/components/actions/actionsheet.test.tsx b/components/actions/actionsheet.test.tsx
index ef16839..89c8d8e 100644
--- a/components/actions/actionsheet.test.tsx
+++ b/components/actions/actionsheet.test.tsx
@@ -3,3 +3,3 @@ import { describe, expect, it, vi } from "vitest";
 import { LateButton } from "@/components/home/LateButton";
-import { findElements, hostElements } from "@/components/ui/testTree";
+import { artMark, findElements, hostElements } from "@/components/ui/testTree";
 import { QUICK_ACTIONS } from "@/lib/rules/quickActions";
@@ -42,3 +42,5 @@ describe("QuickActionGrid", () => {
       expect(part.match(/size-\[38px\]/g)).toHaveLength(count);
-      expect(part.match(/width="20" height="20"/g)).toHaveLength(count);
+      // Spec 2026-12-24 R12: the art icon, 24 px in the 38 px chip.
+      expect(part.match(/width="24" height="24"/g)).toHaveLength(count);
+      expect(part).not.toContain('stroke="currentColor"');
       expect(part).not.toContain("size-[58px]");
@@ -46,3 +48,3 @@ describe("QuickActionGrid", () => {
     expect(other).toContain("bg-cat-med/15 text-cat-med");
-    expect(other).toContain(`d="${ICON_PATHS.pulse}"`);
+    expect(other).toContain(artMark("symptom"));
     expect(other.indexOf(">Triệu chứng</span>")).toBeLessThan(
@@ -52,4 +54,6 @@ describe("QuickActionGrid", () => {
     expect(html).toContain("bg-cat-diaper/15 text-cat-diaper");
+    for (const name of ["diaper", "solids", "water", "bath", "note"] as const)
+      expect(html, name).toContain(artMark(name));
     for (const icon of ["drop", "bowl", "glass", "bath", "doc"] as const)
-      expect(html).toContain(`d="${ICON_PATHS[icon]}"`);
+      expect(html).not.toContain(`d="${ICON_PATHS[icon]}"`);
   });
@@ -62,4 +66,5 @@ describe("QuickActionGrid", () => {
     expect(timers.match(/size-\[58px\]/g)).toHaveLength(5);
-    expect(timers.match(/width="24" height="24"/g)).toHaveLength(5);
-    expect(timers.match(/stroke-width="2.2"/g)).toHaveLength(5);
+    // Spec 2026-12-24 R12: round here, the art icon on its tint.
+    expect(timers.match(/width="38" height="38"/g)).toHaveLength(5);
+    expect(timers).not.toContain('stroke="currentColor"');
     const labels = [
@@ -70,6 +75,8 @@ describe("QuickActionGrid", () => {
     expect(labels).toEqual(["Bú trái", "Bú phải", "Ngủ", "Hút sữa", "Nằm sấp"]);
-    expect(timers).toContain("rounded-full glass text-cat-feed");
-    expect(timers).toContain("rounded-full glass text-cat-sleep");
-    for (const icon of ["heart", "moon", "cup", "smile"] as const)
-      expect(timers).toContain(`d="${ICON_PATHS[icon]}"`);
+    expect(timers).toContain("rounded-full bg-cat-feed/15 text-cat-feed");
+    expect(timers).toContain("rounded-full bg-cat-sleep/15 text-cat-sleep");
+    expect(timers).not.toContain("glass");
+    expect(timers).not.toContain("ring-");
+    for (const name of ["feed", "sleep", "pump", "tummy"] as const)
+      expect(timers, name).toContain(artMark(name));
     expect(html).not.toContain("Dừng");
@@ -109,3 +116,3 @@ describe("QuickActionGrid", () => {
 
-  it("a running timer fills its circle and bolds its label; Dừng … is only read out", () => {
+  it("a running timer rings its circle and bolds its label; Dừng … is only read out", () => {
     const running = renderToStaticMarkup(
@@ -117,3 +124,6 @@ describe("QuickActionGrid", () => {
     expect(running).not.toContain(">Dừng");
-    expect(running).toContain("bg-cat-feed ring-4 ring-cat-feed/30 text-bg");
+    expect(running).toContain(
+      "rounded-full bg-cat-feed/15 text-cat-feed ring-[3px] ring-cat-feed/45",
+    );
+    expect(running.match(/ring-\[3px\]/g)).toHaveLength(1);
     expect(running).toContain(
@@ -121,5 +131,5 @@ describe("QuickActionGrid", () => {
     );
-    expect(
-      running.match(/font-bold whitespace-nowrap text-ink/g),
-    ).toHaveLength(1);
+    expect(running.match(/font-bold whitespace-nowrap text-ink/g)).toHaveLength(
+      1,
+    );
     expect(running).toContain(
@@ -162,3 +172,9 @@ describe("QuickActionGrid groups", () => {
     expect(html.match(/<button/g)).toHaveLength(5);
-    for (const label of ["Triệu chứng", "Nhiệt độ", "Ăn dặm", "Uống nước", "Ghi chú"])
+    for (const label of [
+      "Triệu chứng",
+      "Nhiệt độ",
+      "Ăn dặm",
+      "Uống nước",
+      "Ghi chú",
+    ])
       expect(html).toContain(`>${label}</span>`);
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/actions/actionsheet.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: ba dòng `×` ("draws three titled groups: Khác (5 tiles) and Ghi nhanh (4) as 4-column grids of 84 px tiles", "draws Bấm giờ as one row of five 58 px round buttons, like the home page", "a running timer rings its circle and bolds its label; Dừng … is only read out"), `Test Files  1 failed (1)`, `Tests  3 failed | 13 passed (16)`.

```bash
git add components/actions/actionsheet.test.tsx
git commit -m "test(actions): art icons in the plus sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `ActionSheet.tsx` (patch 6)**

Hàng nút bấm giờ giữ hình tròn ở đây (spec R12), khác với hàng trên Hôm nay.

```diff
diff --git a/components/actions/ActionSheet.tsx b/components/actions/ActionSheet.tsx
index 49d444c..0875be1 100644
--- a/components/actions/ActionSheet.tsx
+++ b/components/actions/ActionSheet.tsx
@@ -3,4 +3,4 @@
 import { LateButton } from "@/components/home/LateButton";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { HintBadge } from "@/components/ui/HintBadge";
-import { Icon } from "@/components/ui/Icon";
 import { Sheet } from "@/components/ui/Sheet";
@@ -17,8 +17,3 @@ import {
 import type { BreastSide, RunningLog } from "@/lib/rules/timer";
-import {
-  CATEGORIES,
-  CATEGORY_CHIP,
-  CATEGORY_RUNNING,
-  CATEGORY_TEXT,
-} from "@/lib/ui/categories";
+import { CATEGORIES, CATEGORY_CHIP, CATEGORY_RING } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
@@ -65,9 +60,9 @@ export function QuickActionGrid({
           className={cx(
+            // Spec 2026-12-24 R9 and R12: round here, the art icon on its tint.
             "relative flex size-[58px] items-center justify-center rounded-full",
-            on
-              ? `${CATEGORY_RUNNING[category.token]} text-bg`
-              : `glass ${CATEGORY_TEXT[category.token]}`,
+            CATEGORY_CHIP[category.token],
+            on && CATEGORY_RING[category.token],
           )}
         >
-          <Icon name={category.icon} size={24} strokeWidth={2.2} />
+          <ArtIcon name={category.art} size={38} />
           {suggested && (
@@ -105,3 +100,3 @@ export function QuickActionGrid({
         >
-          <Icon name={category.icon} size={20} />
+          <ArtIcon name={category.art} size={24} />
         </span>
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/actions/actionsheet.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  16 passed (16)`.

```bash
git add components/actions/ActionSheet.tsx
git commit -m "feat(actions): art icons in the plus sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 4: Gần đây, hàng đồng hồ, Nhật ký, ô đồng hồ trên thanh tab (spec R13, R14, R104)

**Files:**

- Modify: `components/home/RecentCard.tsx`, `components/home/TimerRow.tsx`, `components/history/HistoryList.tsx`, `components/nav/TabBar.tsx`
- Test: `components/home/stats.test.tsx`, `components/home/timerrow.test.tsx`, `components/history/historylist.test.tsx`, `components/nav/tabbar.test.tsx`

**Interfaces:**

- Consumes: `ArtIcon`, trường `art` của `CATEGORIES[type]` và `categoryOf(type)` (plan A); `artMark` (Task 1).
- Produces: không có gì cho task khác.

- [x] **Step 1: Sửa test (patch 7)**

Ba test mới là của R104 (loại ghi lạ): `TimerRow` và ô đồng hồ của thanh tab vẽ icon `note` trên màu `cat-med`; `RecentCard` giữ dòng mà không có ô icon.

```diff
diff --git a/components/history/historylist.test.tsx b/components/history/historylist.test.tsx
index 27b7753..1b5eb78 100644
--- a/components/history/historylist.test.tsx
+++ b/components/history/historylist.test.tsx
@@ -2,3 +2,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { findElements } from "@/components/ui/testTree";
+import { artMark, findElements } from "@/components/ui/testTree";
 import type { OpenPeriodDay } from "@/lib/rules/dayPeriods";
@@ -134,3 +134,7 @@ describe("HistoryList", () => {
     expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
-    expect(html).toContain(`d="${ICON_PATHS.moon}"`);
+    // Spec 2026-12-24 R13: the art icon, 22 px in the 34 px chip.
+    expect(html).toContain(artMark("sleep"));
+    expect(html).toContain(artMark("bottle"));
+    expect(html).toContain('width="22" height="22"');
+    expect(html).not.toContain(`d="${ICON_PATHS.moon}"`);
     expect(html).toContain("Bình 90 ml sữa công thức");
@@ -185,3 +189,4 @@ describe("HistoryList", () => {
     );
-    expect(html).not.toContain("opacity");
+    // The art icons carry opacity attributes; no class fades a row.
+    expect(html).not.toMatch(/class="[^"]*opacity/);
   });
diff --git a/components/home/stats.test.tsx b/components/home/stats.test.tsx
index cbe60c1..82c40e7 100644
--- a/components/home/stats.test.tsx
+++ b/components/home/stats.test.tsx
@@ -2,3 +2,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { hostElements } from "@/components/ui/testTree";
+import { artMark, hostElements } from "@/components/ui/testTree";
 import type { HomeStatTile } from "@/lib/rules/summaryText";
@@ -121,5 +121,9 @@ describe("RecentCard", () => {
     expect(html).toContain(">Tất cả</a>");
-    expect(html.match(/<li/g)).toHaveLength(6);
+    // "<li " with the space: an art icon's <linearGradient> also starts with "<li".
+    expect(html.match(/<li /g)).toHaveLength(6);
     expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
-    expect(html).toContain(`d="${ICON_PATHS.bottle}"`);
+    // Spec 2026-12-24 R13: the art icon, 20 px in the 32 px chip.
+    expect(html.split(artMark("bottle"))).toHaveLength(7);
+    expect(html.match(/width="20" height="20"/g)).toHaveLength(6);
+    expect(html).not.toContain(`d="${ICON_PATHS.bottle}"`);
     expect(html).toContain(">Bình 90 ml sữa công thức</span>");
@@ -173,2 +177,19 @@ describe("RecentCard", () => {
 
+  // Spec 2026-12-24 R104: a type from a newer release keeps its row, without a chip.
+  it("draws a row without a chip for a type it does not know", () => {
+    const html = renderToStaticMarkup(
+      <RecentCard
+        logs={[{ ...bottle(1), type: "teeth", details: {} } as LogRow]}
+        now={NOW}
+        nameOf={() => "Ba"}
+        pending={new Set()}
+        onOpen={() => {}}
+      />,
+    );
+    expect(html.match(/<li /g)).toHaveLength(1);
+    expect(html).not.toContain("size-8");
+    // The row keeps its arrow; it has no art icon.
+    expect(html).not.toContain('viewBox="0 0 64 64"');
+  });
+
   it("says so when nothing was logged", () => {
diff --git a/components/home/timerrow.test.tsx b/components/home/timerrow.test.tsx
index 58b5d92..e1b3d26 100644
--- a/components/home/timerrow.test.tsx
+++ b/components/home/timerrow.test.tsx
@@ -2,3 +2,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { findElements } from "@/components/ui/testTree";
+import { artMark, findElements } from "@/components/ui/testTree";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -37,3 +37,6 @@ describe("TimerRow", () => {
     expect(html).toContain("bg-cat-sleep/15 text-cat-sleep");
-    expect(html).toContain(`d="${ICON_PATHS.moon}"`);
+    // Spec 2026-12-24 R13: the art icon, 20 px in the 32 px chip.
+    expect(html).toContain(artMark("sleep"));
+    expect(html).toContain('width="20" height="20"');
+    expect(html).not.toContain(`d="${ICON_PATHS.moon}"`);
     expect(html).toContain(">Dừng</button>");
@@ -42,2 +45,19 @@ describe("TimerRow", () => {
 
+  // Spec 2026-12-24 R104: a type from a newer release of the app.
+  it("draws the note icon on the neutral colour for a type it does not know", () => {
+    const html = renderToStaticMarkup(
+      <TimerRow
+        log={{ ...sleep, type: "teeth" } as LogRow}
+        who="Ba"
+        now={NOW}
+        busy={false}
+        pending={false}
+        onStop={() => {}}
+        onForgot={() => {}}
+      />,
+    );
+    expect(html).toContain("bg-cat-med/15 text-cat-med");
+    expect(html).toContain(artMark("note"));
+  });
+
   it("Dừng calls onStop, and is disabled while busy", () => {
diff --git a/components/nav/tabbar.test.tsx b/components/nav/tabbar.test.tsx
index 6fa5985..7b021cf 100644
--- a/components/nav/tabbar.test.tsx
+++ b/components/nav/tabbar.test.tsx
@@ -3,3 +3,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { beforeEach, describe, expect, it, vi } from "vitest";
-import { hostElements } from "@/components/ui/testTree";
+import { artMark, hostElements } from "@/components/ui/testTree";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -156,7 +156,10 @@ describe("TabBarView timer tile", () => {
     expect(home).not.toContain("aria-current");
+    // Spec 2026-12-24 R14: the art icon on a plain circle.
     expect(home).toContain(
-      "size-9 shrink-0 items-center justify-center rounded-full bg-cat-feed text-bg",
+      "size-9 shrink-0 items-center justify-center rounded-full bg-glass-solid",
     );
-    expect(home).toContain('width="18" height="18"');
-    expect(home).toContain(`d="${ICON_PATHS.heart}"`);
+    expect(home).not.toContain("bg-cat-feed text-bg");
+    expect(home).toContain('width="24" height="24"');
+    expect(home).toContain(artMark("feed"));
+    expect(home).not.toContain(`d="${ICON_PATHS.heart}"`);
     expect(home).not.toContain(`d="${ICON_PATHS.home}"`);
@@ -186,2 +189,15 @@ describe("TabBarView timer tile", () => {
 
+  // Spec 2026-12-24 R104: a type from a newer release of the app.
+  it("draws the note icon on the neutral tint for a timer type it does not know", () => {
+    const html = renderToStaticMarkup(
+      <TabBarView
+        current="history"
+        timer={{ log: row({ type: "teeth", details: {} }), more: 0 }}
+      />,
+    );
+    const [home] = anchorsOf(html);
+    expect(home).toContain("rounded-full px-1 bg-cat-med/15");
+    expect(home).toContain(artMark("note"));
+  });
+
   it("shows hours and minutes past one hour and counts the other timers", () => {
@@ -209,4 +225,4 @@ describe("TabBarView timer tile", () => {
     expect(home).toContain("bg-cat-sleep/15");
-    expect(home).toContain("rounded-full bg-cat-sleep text-bg");
-    expect(home).toContain(`d="${ICON_PATHS.moon}"`);
+    expect(home).toContain("rounded-full bg-glass-solid");
+    expect(home).toContain(artMark("sleep"));
     // No separate round counter: the tile is too narrow for one.
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/home/stats.test.tsx components/home/timerrow.test.tsx components/history/historylist.test.tsx components/nav/tabbar.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bảy dòng `×` ("lists at most six records with chip, description, who and time"; "names the timer, how long it has run and who started it"; "draws the note icon on the neutral colour for a type it does not know"; "rows of an open period keep chip, text, note, time, who and the pending mark"; "draws the Hôm nay tab as a wider tile with the timer's circle and clock"; "draws the note icon on the neutral tint for a timer type it does not know"; "shows hours and minutes past one hour and counts the other timers"), `Test Files  4 failed (4)`, `Tests  7 failed | 30 passed (37)`. Test "draws a row without a chip for a type it does not know" xanh ngay: nó giữ hành vi sẵn có của `RecentCard`.

```bash
git add components/home/stats.test.tsx components/home/timerrow.test.tsx components/history/historylist.test.tsx components/nav/tabbar.test.tsx
git commit -m "test(art): art icons in the small chips and the tab timer" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa bốn component (patch 8)**

`RecentCard` và `HistoryList` vẫn tra `CATEGORIES[log.type as LogType]` nên loại ghi lạ không có ô icon, như hiện tại. Vòng 36 px của thanh tab bỏ nền đặc (`CATEGORY_SOLID`), dùng `bg-glass-solid`.

```diff
diff --git a/components/history/HistoryList.tsx b/components/history/HistoryList.tsx
index 079704e..74071e0 100644
--- a/components/history/HistoryList.tsx
+++ b/components/history/HistoryList.tsx
@@ -1,2 +1,3 @@
 import { PendingMark } from "@/components/sync/PendingMark";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Glass } from "@/components/ui/Glass";
@@ -41,3 +42,3 @@ function logRow(log: LogRow, { now, nameOf, pending, onOpen }: RowProps) {
         >
-          <Icon name={category.icon} size={18} strokeWidth={2.2} />
+          <ArtIcon name={category.art} size={22} />
         </span>
diff --git a/components/home/RecentCard.tsx b/components/home/RecentCard.tsx
index c7d5a26..7c4dee5 100644
--- a/components/home/RecentCard.tsx
+++ b/components/home/RecentCard.tsx
@@ -2,2 +2,3 @@ import Link from "next/link";
 import { PendingMark } from "@/components/sync/PendingMark";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Glass } from "@/components/ui/Glass";
@@ -62,3 +63,3 @@ export function RecentCard({
                     >
-                      <Icon name={category.icon} size={17} strokeWidth={2.2} />
+                      <ArtIcon name={category.art} size={20} />
                     </span>
diff --git a/components/home/TimerRow.tsx b/components/home/TimerRow.tsx
index 822e8c1..8dfd752 100644
--- a/components/home/TimerRow.tsx
+++ b/components/home/TimerRow.tsx
@@ -2,4 +2,4 @@ import { PendingMark } from "@/components/sync/PendingMark";
 import { Button } from "@/components/ui/Button";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Glass } from "@/components/ui/Glass";
-import { Icon } from "@/components/ui/Icon";
 import { timerLabel } from "@/lib/rules/hero";
@@ -39,3 +39,3 @@ export function TimerRow({
         >
-          <Icon name={category.icon} size={17} strokeWidth={2.2} />
+          <ArtIcon name={category.art} size={20} />
         </span>
diff --git a/components/nav/TabBar.tsx b/components/nav/TabBar.tsx
index 2334626..8209333 100644
--- a/components/nav/TabBar.tsx
+++ b/components/nav/TabBar.tsx
@@ -4,2 +4,3 @@ import Link from "next/link";
 import { usePathname } from "next/navigation";
+import { ArtIcon } from "@/components/ui/ArtIcon";
 import { Icon } from "@/components/ui/Icon";
@@ -15,3 +16,3 @@ import { formatClock, formatTabClock, timerLabel } from "@/lib/rules/hero";
 import type { LogRow } from "@/lib/supabase/rows";
-import { CATEGORY_CHIP, CATEGORY_SOLID, categoryOf } from "@/lib/ui/categories";
+import { CATEGORY_CHIP, categoryOf } from "@/lib/ui/categories";
 import { cx } from "@/lib/ui/cx";
@@ -49,9 +50,6 @@ function TimerTab({
     >
-      <span
-        className={cx(
-          "flex size-9 shrink-0 items-center justify-center rounded-full",
-          CATEGORY_SOLID[category.token],
-        )}
-      >
-        <Icon name={category.icon} size={18} strokeWidth={2.2} />
+      {/* Spec 2026-12-24 R14: the art icon on a plain circle; the tile
+          around it already carries the category tint. */}
+      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-glass-solid">
+        <ArtIcon name={category.art} size={24} />
       </span>
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/home/stats.test.tsx components/home/timerrow.test.tsx components/history/historylist.test.tsx components/nav/tabbar.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  4 passed (4)`, `Tests  37 passed (37)`.

```bash
git add components/home/RecentCard.tsx components/home/TimerRow.tsx components/history/HistoryList.tsx components/nav/TabBar.tsx
git commit -m "feat(art): art icons in the small chips and the tab timer" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 5: Icon màu ở đầu sáu sheet ghi (spec R15, trọn R9)

**Files:**

- Modify: `components/ui/Sheet.tsx`, `components/home/QuickEntrySheet.tsx`, `components/home/LateEntrySheet.tsx`, `components/home/StopAtSheet.tsx`, `components/history/LogEditSheet.tsx`, `components/quick/SymptomDaySheet.tsx`, `components/home/PumpSheet.tsx`
- Test: `components/ui/sheet.test.tsx`, `components/home/quickentry.test.tsx`, `components/home/lateentry.test.tsx`, `components/home/stopatsheet.test.tsx`, `components/history/logedit.test.tsx`, `components/quick/symptomday.test.tsx`, `components/home/pumpsheet.test.tsx`

**Interfaces:**

- Consumes: `ArtIcon`, `ArtIconName`, trường `art` (plan A); `artMark` (Task 1).
- Produces: `Sheet` nhận `art?: ArtIconName`. Ô 36 px ở đầu sheet chỉ vẽ khi có `iconColor` (như trước) và có `art` hoặc `icon`; có `art` thì vẽ `ArtIcon` cỡ 24 thay cho icon nét.

- [x] **Step 1: Sửa test (patch 9)**

```diff
diff --git a/components/history/logedit.test.tsx b/components/history/logedit.test.tsx
index ab53334..d86ee4f 100644
--- a/components/history/logedit.test.tsx
+++ b/components/history/logedit.test.tsx
@@ -4,4 +4,4 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it } from "vitest";
+import { artMark } from "@/components/ui/testTree";
 import type { LogRow } from "@/lib/supabase/rows";
-import { ICON_PATHS } from "@/lib/ui/icons";
 import { LogEditSheet } from "./LogEditSheet";
@@ -111,3 +111,3 @@ describe("LogEditSheet", () => {
     expect(html).toContain("bg-cat-diaper/15 text-cat-diaper");
-    expect(html).toContain(`d="${ICON_PATHS.drop}"`);
+    expect(html).toContain(artMark("diaper"));
     expect(html).toContain("11:00 · Tã ướt · Mẹ");
@@ -142,3 +142,3 @@ describe("LogEditSheet", () => {
     expect(html).toContain("bg-cat-med/15 text-cat-med");
-    expect(html).toContain(`d="${ICON_PATHS.pulse}"`);
+    expect(html).toContain(artMark("symptom"));
     expect(html).toContain("11:00 · Triệu chứng: Sổ mũi, Ho · Ho về đêm · Mẹ");
@@ -177,3 +177,3 @@ describe("LogEditSheet", () => {
     expect(html).toContain("11:00 · Ghi chú · Bé cười nhiều · Mẹ");
-    expect(html).toContain(`d="${ICON_PATHS.doc}"`);
+    expect(html).toContain(artMark("note"));
     expect(html).toContain(">Nội dung</span>");
diff --git a/components/home/lateentry.test.tsx b/components/home/lateentry.test.tsx
index 4937b7b..1990210 100644
--- a/components/home/lateentry.test.tsx
+++ b/components/home/lateentry.test.tsx
@@ -5,3 +5,3 @@ import { StepRow, type StepSide } from "@/components/quick/StepRow";
 import { Button } from "@/components/ui/Button";
-import { findElements } from "@/components/ui/testTree";
+import { artMark, findElements } from "@/components/ui/testTree";
 import {
@@ -71,3 +71,3 @@ describe("LateEntrySheetView: a finished breast feed", () => {
     expect(markup).toContain(">Ghi sau</h2>");
-    expect(markup).toContain(`d="${ICON_PATHS.heart}"`);
+    expect(markup).toContain(artMark("feed"));
     expect(pressed(markup)).toEqual([
@@ -355,3 +355,3 @@ describe("LateEntrySheetView: sleep", () => {
     const markup = html({ state: sleepState });
-    expect(markup).toContain(`d="${ICON_PATHS.moon}"`);
+    expect(markup).toContain(artMark("sleep"));
     expect(markup).toContain("bg-cat-sleep/15");
diff --git a/components/home/pumpsheet.test.tsx b/components/home/pumpsheet.test.tsx
index 0e8acad..f858274 100644
--- a/components/home/pumpsheet.test.tsx
+++ b/components/home/pumpsheet.test.tsx
@@ -3,3 +3,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it } from "vitest";
-import { ICON_PATHS } from "@/lib/ui/icons";
+import { artMark } from "@/components/ui/testTree";
 import { PumpSheet } from "./PumpSheet";
@@ -16,3 +16,3 @@ describe("PumpSheet", () => {
     expect(html).toContain("bg-cat-pump/15 text-cat-pump");
-    expect(html).toContain(`d="${ICON_PATHS.cup}"`);
+    expect(html).toContain(artMark("pump"));
     expect(html).toContain(">Bên trái (ml)</span>");
diff --git a/components/home/quickentry.test.tsx b/components/home/quickentry.test.tsx
index 36178d1..44138eb 100644
--- a/components/home/quickentry.test.tsx
+++ b/components/home/quickentry.test.tsx
@@ -4,4 +4,4 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it } from "vitest";
+import { artMark } from "@/components/ui/testTree";
 import type { LogRow } from "@/lib/supabase/rows";
-import { ICON_PATHS } from "@/lib/ui/icons";
 import { QuickEntrySheet } from "./QuickEntrySheet";
@@ -38,3 +38,3 @@ describe("QuickEntrySheet", () => {
     expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
-    expect(html).toContain(`d="${ICON_PATHS.bottle}"`);
+    expect(html).toContain(artMark("bottle"));
     expect(html).toContain(">120 ml</button>");
@@ -83,3 +83,3 @@ describe("QuickEntrySheet", () => {
     expect(html).toContain("bg-cat-bottle/15 text-cat-bottle");
-    expect(html).toContain(`d="${ICON_PATHS.bowl}"`);
+    expect(html).toContain(artMark("solids"));
     expect(html).toContain(">Cháo bí đỏ</button>");
@@ -102,3 +102,3 @@ describe("QuickEntrySheet", () => {
     expect(water).toContain("bg-cat-pump/15 text-cat-pump");
-    expect(water).toContain(`d="${ICON_PATHS.glass}"`);
+    expect(water).toContain(artMark("water"));
     expect(water).toContain('aria-label="Thêm 10 ml"');
@@ -107,3 +107,3 @@ describe("QuickEntrySheet", () => {
     expect(bath).toContain("bg-cat-bath/15 text-cat-bath");
-    expect(bath).toContain(`d="${ICON_PATHS.bath}"`);
+    expect(bath).toContain(artMark("bath"));
     expect(bath).not.toContain("<input");
@@ -114,3 +114,3 @@ describe("QuickEntrySheet", () => {
     expect(note).toContain("bg-cat-tummy/15 text-cat-tummy");
-    expect(note).toContain(`d="${ICON_PATHS.doc}"`);
+    expect(note).toContain(artMark("note"));
     expect(note).toMatch(/<textarea[^>]*maxLength="500"/);
diff --git a/components/home/stopatsheet.test.tsx b/components/home/stopatsheet.test.tsx
index 091a456..fef9d85 100644
--- a/components/home/stopatsheet.test.tsx
+++ b/components/home/stopatsheet.test.tsx
@@ -11,3 +11,3 @@ import { Button } from "@/components/ui/Button";
 import { Sheet } from "@/components/ui/Sheet";
-import { findElements } from "@/components/ui/testTree";
+import { artMark, findElements } from "@/components/ui/testTree";
 import { ToastProvider } from "@/components/ui/Toast";
@@ -15,3 +15,2 @@ import type { StopAnswer } from "@/lib/rules/stopTime";
 import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
-import { ICON_PATHS } from "@/lib/ui/icons";
 import { STOPPED_ELSEWHERE, StopAtSheet, StopAtSheetView } from "./StopAtSheet";
@@ -112,3 +111,3 @@ describe("StopAtSheetView", () => {
     expect(markup).toContain("bg-cat-feed/15 text-cat-feed");
-    expect(markup).toContain(`d="${ICON_PATHS.heart}"`);
+    expect(markup).toContain(artMark("feed"));
     const at = [
diff --git a/components/quick/symptomday.test.tsx b/components/quick/symptomday.test.tsx
index 64faca1..c6f35ee 100644
--- a/components/quick/symptomday.test.tsx
+++ b/components/quick/symptomday.test.tsx
@@ -3,3 +3,3 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { findElements, hostElements } from "@/components/ui/testTree";
+import { artMark, findElements, hostElements } from "@/components/ui/testTree";
 import { symptomDay, type SymptomLog } from "@/lib/rules/symptomDay";
@@ -153,2 +153,3 @@ describe("SymptomDaySheetView", () => {
     expect(html).toContain("bg-cat-med/15 text-cat-med");
+    expect(html).toContain(artMark("symptom"));
     expect(html).toContain(">Bấm những gì bé có trong ngày.</p>");
diff --git a/components/ui/sheet.test.tsx b/components/ui/sheet.test.tsx
index 94aa432..e321cee 100644
--- a/components/ui/sheet.test.tsx
+++ b/components/ui/sheet.test.tsx
@@ -5,2 +5,3 @@ import { ICON_PATHS } from "@/lib/ui/icons";
 import { DiscardConfirm, markAutofocus, Sheet } from "./Sheet";
+import { artMark } from "./testTree";
 
@@ -9,2 +10,50 @@ const noop = () => {};
 describe("Sheet", () => {
+  // Spec 2026-12-24 R15.
+  it("draws an art icon in the chip when given one, in place of the line icon", () => {
+    const chipOf = (html: string) =>
+      /<span class="flex size-9 [^"]*">.*?<\/span>/.exec(html)?.[0] ?? "";
+    const withArt = chipOf(
+      renderToStaticMarkup(
+        <Sheet
+          open
+          title="Thay tã"
+          icon="drop"
+          art="diaper"
+          iconColor="cat-diaper"
+          onClose={noop}
+        >
+          <p>Thân</p>
+        </Sheet>,
+      ),
+    );
+    expect(withArt).toContain("rounded-full bg-cat-diaper/15 text-cat-diaper");
+    expect(withArt).toContain(artMark("diaper"));
+    expect(withArt).toContain('width="24" height="24"');
+    expect(withArt).not.toContain(`d="${ICON_PATHS.drop}"`);
+    const artOnly = chipOf(
+      renderToStaticMarkup(
+        <Sheet
+          open
+          title="Ngủ"
+          art="sleep"
+          iconColor="cat-sleep"
+          onClose={noop}
+        >
+          <p>Thân</p>
+        </Sheet>,
+      ),
+    );
+    expect(artOnly).toContain(artMark("sleep"));
+    // Without a colour there is no chip, as before.
+    expect(
+      chipOf(
+        renderToStaticMarkup(
+          <Sheet open title="Ngủ" art="sleep" onClose={noop}>
+            <p>Thân</p>
+          </Sheet>,
+        ),
+      ),
+    ).toBe("");
+  });
+
   it("is a dialog labelled by its title, with handle, close button, body and footer", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run components/ui/sheet.test.tsx components/home/quickentry.test.tsx components/home/lateentry.test.tsx components/home/stopatsheet.test.tsx components/history/logedit.test.tsx components/quick/symptomday.test.tsx components/home/pumpsheet.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: mười hai dòng `×`, `Test Files  7 failed (7)`, `Tests  12 failed | 69 passed (81)`.

```bash
git add components/ui/sheet.test.tsx components/home/quickentry.test.tsx components/home/lateentry.test.tsx components/home/stopatsheet.test.tsx components/history/logedit.test.tsx components/quick/symptomday.test.tsx components/home/pumpsheet.test.tsx
git commit -m "test(art): art icons in the header of the log sheets" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `Sheet` và sáu sheet (patch 10)**

Sáu sheet này là mọi nơi đang truyền `icon` cho `Sheet`. Nhánh vẽ icon nét của `Sheet` được giữ cho sheet nào về sau chỉ có `icon`; sau patch này chỉ còn `sheet.test.tsx` đi qua nhánh đó.

```diff
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 34763f7..1aa87aa 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -161,3 +161,3 @@ export function LogEditSheet({
       title={log ? "Bản ghi" : "Thêm bản ghi"}
-      icon={category.icon}
+      art={category.art}
       iconColor={category.token}
diff --git a/components/home/LateEntrySheet.tsx b/components/home/LateEntrySheet.tsx
index 0f06394..16f4245 100644
--- a/components/home/LateEntrySheet.tsx
+++ b/components/home/LateEntrySheet.tsx
@@ -168,3 +168,3 @@ export function LateEntrySheetView({
       title="Ghi sau"
-      icon={category.icon}
+      art={category.art}
       iconColor={category.token}
diff --git a/components/home/PumpSheet.tsx b/components/home/PumpSheet.tsx
index 2bd7e3a..c4d0622 100644
--- a/components/home/PumpSheet.tsx
+++ b/components/home/PumpSheet.tsx
@@ -64,3 +64,3 @@ export function PumpSheet({
       title="Đã hút được bao nhiêu?"
-      icon="cup"
+      art="pump"
       iconColor="cat-pump"
diff --git a/components/home/QuickEntrySheet.tsx b/components/home/QuickEntrySheet.tsx
index 7577a34..197ae13 100644
--- a/components/home/QuickEntrySheet.tsx
+++ b/components/home/QuickEntrySheet.tsx
@@ -165,3 +165,3 @@ export function QuickEntrySheet({
       title={TITLES[type]}
-      icon={CATEGORIES[type].icon}
+      art={CATEGORIES[type].art}
       iconColor={CATEGORIES[type].token}
diff --git a/components/home/StopAtSheet.tsx b/components/home/StopAtSheet.tsx
index 85ed8ca..175c10e 100644
--- a/components/home/StopAtSheet.tsx
+++ b/components/home/StopAtSheet.tsx
@@ -132,3 +132,3 @@ export function StopAtSheetView({
       title="Quên dừng?"
-      icon={category.icon}
+      art={category.art}
       iconColor={category.token}
diff --git a/components/quick/SymptomDaySheet.tsx b/components/quick/SymptomDaySheet.tsx
index 406d8e1..ce65048 100644
--- a/components/quick/SymptomDaySheet.tsx
+++ b/components/quick/SymptomDaySheet.tsx
@@ -183,3 +183,3 @@ export function SymptomDaySheetView({
       title={title}
-      icon={CATEGORIES.symptom.icon}
+      art={CATEGORIES.symptom.art}
       iconColor={CATEGORIES.symptom.token}
diff --git a/components/ui/Sheet.tsx b/components/ui/Sheet.tsx
index e511fc6..3394bf5 100644
--- a/components/ui/Sheet.tsx
+++ b/components/ui/Sheet.tsx
@@ -3,2 +3,3 @@
 import { useEffect, useId, useRef, useState, type ReactNode } from "react";
+import type { ArtIconName } from "@/lib/art/iconMarkup";
 import type { CategoryToken } from "@/lib/ui/categories";
@@ -7,2 +8,3 @@ import type { IconName } from "@/lib/ui/icons";
 import { closeStep, dragOffset, shouldDismissDrag } from "@/lib/ui/sheet";
+import { ArtIcon } from "./ArtIcon";
 import { Button } from "./Button";
@@ -39,2 +41,3 @@ export function Sheet({
   iconColor,
+  art,
   dirty = false,
@@ -49,2 +52,5 @@ export function Sheet({
   iconColor?: CategoryToken;
+  // Spec 2026-12-24 R15: the art icon of a log type, drawn in the chip in
+  // place of `icon`.
+  art?: ArtIconName;
   dirty?: boolean;
@@ -174,3 +180,3 @@ export function Sheet({
           <div className="flex min-w-0 items-center gap-2.5">
-            {icon && iconColor && (
+            {iconColor && (art || icon) && (
               <span
@@ -181,3 +187,7 @@ export function Sheet({
               >
-                <Icon name={icon} size={18} strokeWidth={2.2} />
+                {art ? (
+                  <ArtIcon name={art} size={24} />
+                ) : (
+                  icon && <Icon name={icon} size={18} strokeWidth={2.2} />
+                )}
               </span>
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run components/ui/sheet.test.tsx components/home/quickentry.test.tsx components/home/lateentry.test.tsx components/home/stopatsheet.test.tsx components/history/logedit.test.tsx components/quick/symptomday.test.tsx components/home/pumpsheet.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  7 passed (7)`, `Tests  81 passed (81)`.

```bash
git add components/ui/Sheet.tsx components/home/QuickEntrySheet.tsx components/home/LateEntrySheet.tsx components/home/StopAtSheet.tsx components/history/LogEditSheet.tsx components/quick/SymptomDaySheet.tsx components/home/PumpSheet.tsx
git commit -m "feat(art): art icons in the header of the log sheets" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 6: Kiểm cuối của mốc B (spec R16)

**Files:**

- Create rồi xóa: `app/fixture-art/page.tsx` (không commit)

**Interfaces:**

- Consumes: mọi thứ của Task 1–5.
- Produces: không có.

- [x] **Step 1: Kiểm kiểu và toàn bộ test**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi, `Test Files  238 passed (238)`, `Tests  2372 passed (2372)`. Toàn bộ xanh cũng là bằng chứng của R16: test của các nơi vẽ icon nét khác (`ListRow`, `EpisodeHomeCards`, `EpisodeVerdict`, `HabitsCard`, `StatsSection`, `HeroCard`, `VitaminDButton`, và bốn tab của thanh tab) không bị sửa và vẫn qua; trong `tabbar.test.tsx` chỉ các khẳng định về ô đồng hồ được sửa.

- [x] **Step 2: Không còn nơi nào lấy icon nét từ bảng loại ghi, ngoài thẻ Hôm nay**

Run: `grep -rnE "category\.icon|CATEGORIES\[[^]]+\]\.icon|CATEGORIES\.[a-z]+\.icon" --include="*.tsx" app components | grep -v "\.test\."`
Expected: đúng một dòng, `components/home/HeroCard.tsx:149:      icon: category.icon,` (vòng tròn của thẻ trạng thái, plan C đổi theo R21). Lệnh này chỉ thấy icon lấy qua `CATEGORIES` và `categoryOf`. Một icon thuốc viết cứng nằm ngoài nó và được giữ theo R16: nút "Ghi Vitamin D hôm nay" (`components/home/VitaminDButton.tsx`, icon nét `pill`). Người dùng đã được hỏi riêng về nút này khi duyệt plan (2026-12-24) và chọn duyệt plan như đang viết, tức là giữ icon nét. Hàng nhắc thuốc trong Cài đặt cũng giữ icon nét, theo Non-Goal của spec.

- [x] **Step 3: Build**

Run: `bun run build 2>&1 | tail -3`
Expected: ba dòng cuối là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0. (Đo trên bản sao với khóa Supabase giả.)

- [x] **Step 4: Nhìn icon màu trên nút thật bằng một trang fixture tạm**

Kết quả khi thực thi (2026-12-24): đủ 30 icon ở cả `lavender` và `night`, mọi điểm trong Expected đều đúng. Một chỗ lệch ở lần tải đầu: service worker của `localhost:3917` (cache `be-yeu-dev`) trả bản CSS cũ không có lớp `ring-cat-*/45`, nên viền ô "Ngủ" hiện màu đặc (`currentColor`) thay cho 45%. Máy chủ dev và bản build đều có lớp đó; tải lại cứng (Cmd+Shift+R) thì viền đúng `color-mix(in oklab, … 45%, transparent)` ở cả hai theme.

Trang thật cần đăng nhập và dữ liệu của gia đình, nên dùng trang fixture với dữ liệu giả. Tạo `app/fixture-art/page.tsx` (không commit):

```tsx
"use client";

import { QuickActionGrid } from "@/components/actions/ActionSheet";
import { QuickLogGrid } from "@/components/home/QuickLogGrid";
import { RecentCard } from "@/components/home/RecentCard";
import { TimerButtons } from "@/components/home/TimerButtons";
import { TimerRow } from "@/components/home/TimerRow";
import { TabBarView } from "@/components/nav/TabBar";
import type { LogRow } from "@/lib/supabase/rows";

// Temporary page of plan B's last check. Never committed.
const NOW = new Date("2026-12-24T05:00:00.000Z");
const log = (
  id: string,
  type: string,
  details: unknown,
  minutesAgo: number,
  running = false,
): LogRow =>
  ({
    id,
    baby_id: "b1",
    type,
    started_at: new Date(NOW.getTime() - minutesAgo * 60_000).toISOString(),
    ended_at: running
      ? null
      : new Date(NOW.getTime() - (minutesAgo - 10) * 60_000).toISOString(),
    details,
    note: null,
    created_by: "u1",
    created_at: NOW.toISOString(),
    updated_at: NOW.toISOString(),
  }) as LogRow;
const sleep = log("s1", "sleep", {}, 42, true);
const recent = [
  log("r1", "bottle", { ml: 90, milk: "formula" }, 60),
  log("r2", "diaper", { wet: true, dirty: false }, 95),
  log("r3", "breast", { side: "left" }, 150),
  log("r4", "bath", {}, 200),
  log("r5", "medicine", { name: "Vitamin D", dose: "1 giọt" }, 260),
  log("r6", "teeth", {}, 300),
];

export default function Page() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-3.5 p-4 pb-32">
      <TimerRow
        log={sleep}
        who="Mẹ"
        now={NOW}
        busy={false}
        pending={false}
        onStop={() => {}}
        onForgot={() => {}}
      />
      <TimerButtons
        running={[{ id: "s1", type: "sleep", details: {} }]}
        busy={false}
        onTimer={() => {}}
        suggestSide="left"
        onLate={() => {}}
      />
      <QuickLogGrid onInstant={() => {}} onMore={() => {}} />
      <RecentCard
        logs={recent}
        now={NOW}
        nameOf={() => "Mẹ"}
        pending={new Set()}
        onOpen={() => {}}
      />
      <div className="glass-strong rounded-[38px] p-5">
        <QuickActionGrid
          running={[{ id: "s1", type: "sleep", details: {} }]}
          onPick={() => {}}
          suggestSide="left"
        />
      </div>
      <TabBarView
        current="history"
        onPlus={() => {}}
        timer={{ log: sleep, more: 1 }}
      />
    </main>
  );
}
```

Bật máy chủ dev với khóa Supabase giả, để trang fixture không chạm dữ liệu của gia đình:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3917 > /tmp/kb-art-dev.log 2>&1 &
```

Mở `http://localhost:3917/fixture-art` trong một tab nền của Chrome (Claude in Chrome), rồi đặt theme sáng trong console:

```js
document.documentElement.dataset.theme = "lavender";
```

Expected (đo trên Chrome): `document.querySelectorAll('svg[viewBox="0 0 64 64"]').length` là `30`. Hàng đồng hồ "Ngủ · 42 phút · Mẹ" có icon trăng màu. Hàng Bấm giờ: năm ô bo góc, "Bú trái" có nhãn "Nên bú", ô "Ngủ" có viền tím, không ô nào nền đặc. Hàng Ghi nhanh: bốn ô có icon màu, ô "Khác" ba chấm. Gần đây: năm dòng đầu có ô icon màu, dòng cuối (loại `teeth`) không có ô icon. Khối bảng nút cộng: chín ô nhỏ có icon màu, hàng Bấm giờ tròn, ô "Ngủ" có viền và chữ đậm. Thanh tab: ô Hôm nay rộng hơn, có icon trăng trên vòng nhạt và đồng hồ đang chạy. Không icon nào trống hay đen một màu.

Rồi đặt `document.documentElement.dataset.theme = "night"`.

Expected (đo trên Chrome): mọi icon màu chuyển sang một màu hổ phách ngay, không tải lại trang; viền của ô "Ngủ" còn thấy.

Trang fixture không có đầu sheet (R15) và dòng Nhật ký (ô 34 px của R13); hai nơi đó dùng cùng `ArtIcon` và chỉ được test tự động chứng minh. Chưa đo ở đây: bề rộng 375 px và 390 px (cửa sổ Chrome không thu hẹp tới đó), Safari và iOS 16.3. Plan này không đổi kích thước ô hay chữ của nhãn nào; hai bước thủ công M6 và M11 của spec thuộc plan C.

- [x] **Step 5: Dọn trang fixture và kiểm kiểu lần cuối**

```bash
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
rm -rf app/fixture-art
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
```

Đóng tab.

Run: `bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status` chỉ còn các dòng `??` của `docs/blueprint/` (spec, các plan, `art-src`), không có `app/fixture-art`.
