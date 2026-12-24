# Kim Bun — UX lần 2, plan A1: thuốc hạ sốt nhận theo tên, cảnh báo liều trên nút "Lưu" Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-24

**Goal:** Gõ hoặc chọn một tên thuốc hạ sốt thì công tắc "Thuốc hạ sốt" tự bật, có dòng "Tự bật theo tên thuốc.", và cảnh báo "chưa đủ 4 giờ / đủ 4 liều" hiện ngay trên nút "Lưu" thay vì nằm trong vùng cuộn.

**Architecture:** Luật nhận tên và luật bật công tắc là hàm thuần trong `lib/rules/` (`isAntipyreticName`, `changeMedicineForm`, `pickMedicine`); hai phiếu `QuickEntrySheet` và `LogEditSheet` chỉ giữ thêm một cờ `auto` và chuyển mọi thay đổi của phần thuốc qua hai hàm đó. Cảnh báo tách thành `MedicineWarnings`, vẽ trong `footer` của `Sheet`. Không đổi `medicineWarnings` hay dữ liệu đã lưu.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** tạo nhánh mới `feat/kim-bun-ux-lan-2` từ `main` @ `322f5ff`. Baseline: `Test Files  244 passed (244)`, `Tests  2544 passed (2544)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1 | A (§5.1), phần thuốc | Thuốc hạ sốt nhận theo tên; cảnh báo liều ngay trên nút "Lưu". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md` |
| A2 | A (§5.1), phần triệu chứng | Hai lỗi của trang triệu chứng hiện tại; nhìn trên trình duyệt cả mốc A; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a2.md` |
| B–F | B, C, D, E, F | Đồng hồ; Hôm nay; tab Chăm sóc; kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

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
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét từ `lib/ui/icons.ts`; icon màu qua `ArtIcon`. Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh.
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

- **Spec đã được sửa sau khi duyệt** (mục Revisions của spec, 2026-12-24): R1 (thêm cách nhận tên, trừ miếng dán), R4 và R80 (công tắc app tự bật thì tự tắt khi tên đổi), R7, R55 và R57 (nhiệt độ điền sẵn từ nhật ký, và chip sốt nó khóa bật, không mở khóa). Plan này theo bản đã sửa.
- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo, đã áp đúng các patch của plan A1 rồi A2 theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác. Riêng các số đo và các bước đi thử trên trình duyệt (plan A2, Task 2 Step 3 và Step 4) được lấy trước ba chỗ sửa cuối cùng của luật (chip thuốc sau khi tên đã bật công tắc; chip sốt do nhiệt độ điền sẵn khóa bật không mở khóa; miếng dán hạ sốt không phải thuốc hạ sốt). Ba chỗ đó không đổi kích thước hay trạng thái nào trong các bước ấy, và mới chỉ có test, chưa được nhìn trên trình duyệt.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại). Cũng đừng chạy `prettier --write` lên `lib/rules/symptoms.test.ts`: tệp đó vốn chưa theo định dạng của prettier, chạy vào sẽ đổi cả những dòng không liên quan.
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec và hai file plan A1, A2 chưa commit: `git status` thấy chúng là untracked và chúng đi theo khi đổi nhánh. Chỉ commit chúng khi người dùng đồng ý (plan A2, Task 2 Step 6).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan A2, Task 2 Step 6. `main` được triển khai tự động khi có push.
- **Trình duyệt (plan A2).** Mặc định dùng Claude in Chrome; nếu không nối được thì hỏi người dùng một câu trước khi dùng khung Browser của app. Trang fixture không cần đăng nhập. Cổng dev đã dùng trước đó có thể còn service worker giữ CSS cũ: gỡ đăng ký service worker và xóa cache của trang trước khi nhìn.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R1; test T1 |
| Task 2 | R2, R3, R4, R80; test T2 |
| Task 3 | R5, R6; test T3 |
| Task 4 | Kiểm kiểu và toàn bộ test ở cuối plan A1 |
| Plan A2 | R7, R8; test T4; phần của T20 cho phiếu thuốc và thanh đáy trang triệu chứng (nhìn trên trình duyệt, kể cả hai phiếu thật của plan này); chuẩn bị M1 và hỏi người dùng |
| Không ở mốc A | R10–R78, R81–R90; T5–T19, T21; phần còn lại của T20; M2–M9: các plan B–F. M1 do người dùng làm trên iPhone sau khi mốc A được triển khai, và được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R3: dòng "Tự bật theo tên thuốc." hiện "khi công tắc vừa được bật bởi R2" | Dòng chỉ hiện khi luật R2 đổi công tắc từ tắt sang bật. Công tắc đã bật sẵn (người dùng bật tay rồi mới gõ tên hoặc chọn chip, hoặc chip có bản ghi gần nhất đã bật) thì vẫn bật và không có dòng | Khi công tắc đã bật sẵn, câu "tự bật" là sai sự thật | gap filled — assistant |
| R2: áp cho phần thuốc của phiếu "Bản ghi" (sửa bản ghi cũ) | Làm đúng như spec. Hệ quả để người duyệt thấy: mở một bản ghi cũ có tên thuốc hạ sốt mà công tắc tắt thì công tắc giữ nguyên; chỉ khi xóa tên rồi gõ lại (tên đổi từ không nhận ra sang nhận ra) công tắc mới tự bật | R2 và R6 đọc cùng nhau | không lệch spec |

## Contracts with Other Plans

**Consumes** (đã có trên `main`): `medicineKey` (`lib/rules/medicineNames.ts`); `medicinePrefill`, `QuickValues`, `defaultQuickValues` (`lib/rules/quickEntry.ts`); `medicineWarnings` (`lib/rules/alerts.ts`); `Sheet` với prop `footer`; `hostElements`, `findElements` (`components/ui/testTree.ts`).

**Produces** (plan A2 và các plan sau dựa vào):

- Nhánh `feat/kim-bun-ux-lan-2` với 6 commit trên `322f5ff`; `Test Files  246 passed (246)`, `Tests  2576 passed (2576)`.
- `lib/rules/medicineNames.ts`: `ANTIPYRETIC_KEYS` (9 khóa), `isAntipyreticName(name: string): boolean`.
- `lib/rules/medicineForm.ts`: `type MedicineForm = { values: QuickValues; auto: boolean }`, `changeMedicineForm(form: MedicineForm, next: QuickValues): MedicineForm`, `pickMedicine(form: MedicineForm, name: string, logs: LogRow[]): MedicineForm`.
- `components/quick/MedicineWarnings.tsx`: `MedicineWarnings({ warnings }: { warnings: string[] })`. `MedicineFields` nhận `auto: boolean` và không còn nhận `warnings`. `FieldList` nhận thêm `hints?: Partial<Record<string, string>>`.
- `components/ui/testState.ts`: `keptState.reset()`, `keptState.rewind()`, `withKeptState(actual)`: cho test môi trường `node` thấy một component vẽ gì sau khi state đổi (xem Task 2; ba cái bẫy của nó ghi ở đầu tệp).

---

### Task 1: Nhận tên thuốc hạ sốt (spec R1)

**Files:**

- Modify: `lib/rules/medicineNames.ts`
- Test: `lib/rules/medicineNames.test.ts`

**Interfaces:**

- Consumes: `medicineKey(name)` (cùng tệp).
- Produces: `ANTIPYRETIC_KEYS`, `isAntipyreticName(name: string): boolean`.

- [x] **Step 0: Tạo nhánh và kiểm baseline**

Kết quả khi thực thi: 322f5ff, tsc sạch, Test Files 244 passed (244), Tests 2544 passed (2544).

Run: `git checkout -b feat/kim-bun-ux-lan-2 322f5ff && git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `322f5ff`, `tsc --noEmit` không in lỗi, `Test Files  244 passed (244)`, `Tests  2544 passed (2544)`. Nếu `main` đã đi quá `322f5ff`: tạo nhánh từ `main` hiện tại, ghi lại số baseline thật và cộng phần chênh vào con số toàn bộ ở Task 4 Step 1 (plan này thêm 2 file test và 32 test).

- [x] **Step 1: Viết test (patch 1)**

```diff
diff --git a/lib/rules/medicineNames.test.ts b/lib/rules/medicineNames.test.ts
index 85f73c4..170ce71 100644
--- a/lib/rules/medicineNames.test.ts
+++ b/lib/rules/medicineNames.test.ts
@@ -1,3 +1,9 @@
 import { describe, expect, it } from "vitest";
-import { medicineKey, sameMedicine, VITAMIN_D } from "./medicineNames";
+import {
+  ANTIPYRETIC_KEYS,
+  isAntipyreticName,
+  medicineKey,
+  sameMedicine,
+  VITAMIN_D,
+} from "./medicineNames";
 
@@ -27 +33,76 @@ describe("sameMedicine (spec 2026-11-17 §4.3)", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R1 (T1).
+describe("isAntipyreticName", () => {
+  it("knows the nine names, alone or with something after them", () => {
+    expect(ANTIPYRETIC_KEYS).toEqual([
+      "paracetamol",
+      "acetaminophen",
+      "hapacol",
+      "efferalgan",
+      "panadol",
+      "tylenol",
+      "ibuprofen",
+      "brufen",
+      "sotstop",
+    ]);
+    for (const key of ANTIPYRETIC_KEYS) {
+      expect(isAntipyreticName(key), key).toBe(true);
+      expect(isAntipyreticName(`${key} 150`), key).toBe(true);
+      expect(isAntipyreticName(`${key}80`), key).toBe(true);
+    }
+  });
+
+  it("ignores case, tone marks and outer spaces", () => {
+    expect(isAntipyreticName("Hạ sốt Paracetamol")).toBe(true);
+    expect(isAntipyreticName("PANADOL")).toBe(true);
+    expect(isAntipyreticName("  Pânadol ")).toBe(true);
+    expect(isAntipyreticName("Efferalgan80")).toBe(true);
+  });
+
+  it("finds the name in any word", () => {
+    expect(isAntipyreticName("Siro Brufen")).toBe(true);
+    expect(isAntipyreticName("Siro  hạ sốt\tHapacol 150")).toBe(true);
+  });
+
+  it("knows the words hạ sốt in a name", () => {
+    for (const name of [
+      "Hạ sốt",
+      "Thuốc hạ sốt",
+      "HẠ SỐT",
+      "Siro hạ sốt cho bé",
+    ])
+      expect(isAntipyreticName(name), name).toBe(true);
+    for (const name of ["Hạ", "Sốt siêu vi", "Hạ nhiệt khi sốt"])
+      expect(isAntipyreticName(name), name).toBe(false);
+    // A cooling patch is not a medicine with doses.
+    for (const name of ["Miếng dán hạ sốt", "Dán hạ sốt Aikido"])
+      expect(isAntipyreticName(name), name).toBe(false);
+    expect(isAntipyreticName("Dán hạ sốt, kèm Paracetamol")).toBe(true);
+  });
+
+  it("cuts a name at any sign, not only at spaces", () => {
+    for (const name of [
+      "Siro-Brufen",
+      "Hapacol/150",
+      "Panadol(trẻ em)",
+      "paracetamol,ibuprofen",
+      "siro.hạ-sốt",
+    ])
+      expect(isAntipyreticName(name), name).toBe(true);
+  });
+
+  it("is false for other medicines, half a name and a key inside a word", () => {
+    for (const name of [
+      "Vitamin D",
+      "Men tiêu hoá",
+      "DHA",
+      "",
+      "   ",
+      "para",
+      "Hapa",
+      "xparacetamol",
+    ])
+      expect(isAntipyreticName(name), JSON.stringify(name)).toBe(false);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: sáu dòng ×, Test Files 1 failed (1), Tests 6 failed | 3 passed (9); đã commit.

Run: `bunx vitest run lib/rules/medicineNames.test.ts 2>&1 | grep -E "^ +×|Error: Cannot find|Test Files|^ +Tests "`
Expected: sáu dòng `×`, `Test Files  1 failed (1)`, `Tests  6 failed | 3 passed (9)`.

```bash
git add lib/rules/medicineNames.test.ts
git commit -m "test(medicine): fever medicines known by name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `isAntipyreticName` (patch 2)**

Tên được chuẩn hóa bằng `medicineKey` có sẵn (bỏ dấu, chữ thường), rồi cắt tại mọi ký tự không phải chữ cái hoặc chữ số, nên "Siro-Brufen" và "Hapacol/150" cũng ra từng từ. Một từ bắt đầu bằng một khóa là đủ ("Efferalgan80" được nhận, "xparacetamol" thì không); hai từ liền nhau "hạ sốt" cũng đủ ("Thuốc hạ sốt"), trừ khi tên có từ "dán": miếng dán hạ sốt không phải thuốc có liều.

```diff
diff --git a/lib/rules/medicineNames.ts b/lib/rules/medicineNames.ts
index 9665551..c13eca3 100644
--- a/lib/rules/medicineNames.ts
+++ b/lib/rules/medicineNames.ts
@@ -21 +21,33 @@ export function sameMedicine(scheduleName: string, logName: string): boolean {
 }
+
+// Spec 2026-12-24 (lần 2) R1: paracetamol and ibuprofen under the names they
+// are sold by here, written the way medicineKey writes them.
+export const ANTIPYRETIC_KEYS = [
+  "paracetamol",
+  "acetaminophen",
+  "hapacol",
+  "efferalgan",
+  "panadol",
+  "tylenol",
+  "ibuprofen",
+  "brufen",
+  "sotstop",
+] as const;
+
+// "Siro Brufen", "Efferalgan80", "Siro-Brufen": the name is cut at anything
+// that is not a letter or a digit, and some word starts with one of the keys.
+// "Thuốc hạ sốt": the two words "hạ sốt" in a row say it as well, unless the
+// name has the word "dán": a cooling patch is not a medicine with doses.
+export function isAntipyreticName(name: string): boolean {
+  const words = medicineKey(name)
+    .split(/[^a-z0-9]+/)
+    .filter(Boolean);
+  if (
+    words.some((word) => ANTIPYRETIC_KEYS.some((key) => word.startsWith(key)))
+  )
+    return true;
+  return (
+    !words.includes("dan") &&
+    words.some((word, i) => word === "ha" && words[i + 1] === "sot")
+  );
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 1 passed (1), Tests 9 passed (9), tsc sạch; đã commit.

Run: `bunx vitest run lib/rules/medicineNames.test.ts 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  1 passed (1)`, `Tests  9 passed (9)`, `tsc --noEmit` không in lỗi.

```bash
git add lib/rules/medicineNames.ts
git commit -m "feat(medicine): isAntipyreticName, fever medicines known by name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Công tắc "Thuốc hạ sốt" tự bật theo tên (spec R2, R3, R4, R80)

**Files:**

- Create: `lib/rules/medicineForm.ts`, `components/ui/testState.ts`
- Modify: `components/home/QuickEntrySheet.tsx`, `components/quick/MedicineFields.tsx`, `components/history/LogEditSheet.tsx`, `components/quick/FieldList.tsx`
- Test: `lib/rules/medicineForm.test.ts` (mới), `components/quick/choices.test.tsx`, `components/quick/fieldlist.test.tsx`, `components/home/quickentry.test.tsx`, `components/history/logedit.test.tsx`

**Interfaces:**

- Consumes: `isAntipyreticName` (Task 1); `medicinePrefill`, `QuickValues`.
- Produces: `MedicineForm`, `changeMedicineForm`, `pickMedicine`; `MedicineFields` prop `auto: boolean`; `FieldList` prop `hints`; `keptState`, `withKeptState`.

- [x] **Step 1: Viết test (patch 3)**

`renderToStaticMarkup` quên mọi `setState` gọi sau lần vẽ, nên test của hai phiếu không thấy được "gõ tên xong thì công tắc bật". `components/ui/testState.ts` thay `useState` của React trong file test (qua `vi.mock("react")`) để giá trị một handler đặt được giữ cho lần vẽ sau. Nó phân biệt state theo thứ tự gọi `useState`, nên chỉ đặt được state của component vẽ đầu tiên, và phải gọi `keptState.rewind()` trước mỗi lần vẽ.

```diff
diff --git a/components/history/logedit.test.tsx b/components/history/logedit.test.tsx
index d86ee4f..bc4267b 100644
--- a/components/history/logedit.test.tsx
+++ b/components/history/logedit.test.tsx
@@ -1,6 +1,9 @@
 import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
-import type { ComponentProps } from "react";
+import type { ComponentProps, ReactElement } from "react";
 import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
-import { artMark } from "@/components/ui/testTree";
+import { beforeEach, describe, expect, it, vi } from "vitest";
+import type { FieldList } from "@/components/quick/FieldList";
+import type { Sheet } from "@/components/ui/Sheet";
+import { keptState } from "@/components/ui/testState";
+import { artMark, hostElements } from "@/components/ui/testTree";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -8,2 +11,38 @@ import { LogEditSheet } from "./LogEditSheet";
 
+// What the edit sheet hands its Sheet and its fields; both are still drawn.
+const seen = vi.hoisted(() => ({
+  sheet: null as ComponentProps<typeof Sheet> | null,
+  fields: null as ComponentProps<typeof FieldList> | null,
+}));
+vi.mock("react", async (importOriginal) => {
+  const { withKeptState } = await import("@/components/ui/testState");
+  return withKeptState(await importOriginal<typeof import("react")>());
+});
+vi.mock("@/components/ui/Sheet", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("@/components/ui/Sheet")>();
+  return {
+    ...actual,
+    Sheet: (props: ComponentProps<typeof Sheet>) => {
+      seen.sheet = props;
+      return actual.Sheet(props);
+    },
+  };
+});
+vi.mock("@/components/quick/FieldList", async (importOriginal) => {
+  const actual =
+    await importOriginal<typeof import("@/components/quick/FieldList")>();
+  return {
+    FieldList: (props: ComponentProps<typeof FieldList>) => {
+      seen.fields = props;
+      return actual.FieldList(props);
+    },
+  };
+});
+
+beforeEach(() => {
+  keptState.reset();
+  seen.sheet = null;
+  seen.fields = null;
+});
+
 const diaper = {
@@ -21,4 +60,5 @@ const diaper = {
 
-const render = (props: Partial<ComponentProps<typeof LogEditSheet>>) =>
-  renderToStaticMarkup(
+const render = (props: Partial<ComponentProps<typeof LogEditSheet>>) => {
+  keptState.rewind();
+  return renderToStaticMarkup(
     <QueryClientProvider client={new QueryClient()}>
@@ -36,2 +76,24 @@ const render = (props: Partial<ComponentProps<typeof LogEditSheet>>) =>
   );
+};
+
+// Picks a type in "Loại", as a person would.
+function pickType(type: string) {
+  const [select] = hostElements(seen.sheet?.children, "select");
+  (select as ReactElement<{ onChange: (e: unknown) => void }>).props.onChange({
+    target: { value: type },
+  });
+}
+
+function changeField(change: Record<string, string | boolean>) {
+  if (!seen.fields) throw new Error("no fields");
+  seen.fields.onChange({ ...seen.fields.values, ...change });
+}
+
+const paracetamol = {
+  ...diaper,
+  id: "m1",
+  type: "medicine",
+  details: { name: "Paracetamol", amount: 2.5, unit: "ml", antipyretic: false },
+  note: null,
+} as LogRow;
 
@@ -202 +264,54 @@ describe("LogEditSheet", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R2, R3, R4, R80 (T2).
+describe("LogEditSheet: the fever switch follows the name", () => {
+  const LINE = "Tự bật theo tên thuốc.";
+
+  it("a new log: typing a fever medicine turns it on; a hand on it wins", () => {
+    render({});
+    pickType("medicine");
+    expect(render({})).toContain('aria-checked="false"');
+    changeField({ name: "Hapacol" });
+    const on = render({});
+    expect(on).toContain('value="Hapacol"');
+    expect(on).toContain('aria-checked="true"');
+    expect(on).toContain(LINE);
+    changeField({ antipyretic: false });
+    const off = render({});
+    expect(off).toContain('aria-checked="false"');
+    expect(off).not.toContain(LINE);
+    changeField({ name: "Hapacol 150" });
+    expect(render({})).toContain('aria-checked="false"');
+  });
+
+  it("another type starts without the line, also when Thuốc comes back", () => {
+    render({});
+    pickType("medicine");
+    render({});
+    changeField({ name: "Hapacol" });
+    expect(render({})).toContain(LINE);
+    pickType("bottle");
+    expect(render({})).not.toContain(LINE);
+    changeField({ ml: "60" });
+    expect(render({})).toContain('value="60"');
+    pickType("medicine");
+    const html = render({});
+    expect(html).toContain('aria-checked="false"');
+    expect(html).not.toContain(LINE);
+  });
+
+  it("a saved log keeps its switch until its name is known anew", () => {
+    const show = () => render({ log: paracetamol });
+    const opened = show();
+    expect(opened).toContain('aria-checked="false"');
+    expect(opened).not.toContain(LINE);
+    changeField({ amount: "3" });
+    expect(show()).toContain('aria-checked="false"');
+    changeField({ name: "Para" });
+    expect(show()).toContain('aria-checked="false"');
+    changeField({ name: "Paracetamol" });
+    const again = show();
+    expect(again).toContain('aria-checked="true"');
+    expect(again).toContain(LINE);
+  });
+});
diff --git a/components/home/quickentry.test.tsx b/components/home/quickentry.test.tsx
index 44138eb..d2c1c2f 100644
--- a/components/home/quickentry.test.tsx
+++ b/components/home/quickentry.test.tsx
@@ -3,3 +3,5 @@ import type { ComponentProps } from "react";
 import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
+import { beforeEach, describe, expect, it, vi } from "vitest";
+import type { MedicineFields } from "@/components/quick/MedicineFields";
+import { keptState } from "@/components/ui/testState";
 import { artMark } from "@/components/ui/testTree";
@@ -8,2 +10,26 @@ import { QuickEntrySheet } from "./QuickEntrySheet";
 
+// What the sheet hands its medicine fields; they are still drawn.
+const seen = vi.hoisted(() => ({
+  medicine: null as ComponentProps<typeof MedicineFields> | null,
+}));
+vi.mock("react", async (importOriginal) => {
+  const { withKeptState } = await import("@/components/ui/testState");
+  return withKeptState(await importOriginal<typeof import("react")>());
+});
+vi.mock("@/components/quick/MedicineFields", async (importOriginal) => {
+  const actual =
+    await importOriginal<typeof import("@/components/quick/MedicineFields")>();
+  return {
+    MedicineFields: (props: ComponentProps<typeof MedicineFields>) => {
+      seen.medicine = props;
+      return actual.MedicineFields(props);
+    },
+  };
+});
+
+beforeEach(() => {
+  keptState.reset();
+  seen.medicine = null;
+});
+
 const bottle = {
@@ -25,4 +51,5 @@ const render = (
   },
-) =>
-  renderToStaticMarkup(
+) => {
+  keptState.rewind();
+  return renderToStaticMarkup(
     <QueryClientProvider client={new QueryClient()}>
@@ -31,2 +58,3 @@ const render = (
   );
+};
 
@@ -159 +187,64 @@ describe("QuickEntrySheet", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R2, R3, R4, R80 (T2).
+describe("QuickEntrySheet: the fever switch follows the name", () => {
+  const LINE = "Tự bật theo tên thuốc.";
+  const logs = [
+    {
+      ...bottle,
+      id: "m1",
+      type: "medicine",
+      details: {
+        name: "Paracetamol",
+        amount: 2.5,
+        unit: "ml",
+        antipyretic: false,
+      },
+    } as LogRow,
+  ];
+  const show = () => render({ type: "medicine", recentLogs: logs });
+  const fields = () => {
+    if (!seen.medicine) throw new Error("no medicine fields");
+    return seen.medicine;
+  };
+  const type = (change: Record<string, string | boolean>) => {
+    fields().onChange({ ...fields().values, ...change });
+    return show();
+  };
+
+  it("typing a fever medicine turns it on; a hand on the switch wins", () => {
+    expect(show()).toContain('aria-checked="false"');
+    expect(type({ name: "Hapa" })).toContain('aria-checked="false"');
+    const on = type({ name: "Hapacol" });
+    expect(on).toContain('value="Hapacol"');
+    expect(on).toContain('aria-checked="true"');
+    expect(on).toContain(LINE);
+    const off = type({ antipyretic: false });
+    expect(off).toContain('aria-checked="false"');
+    expect(off).not.toContain(LINE);
+    expect(type({ name: "Hapacol 150" })).toContain('aria-checked="false"');
+  });
+
+  it("a name no longer known: the switch the name turned on goes off, and the line with it", () => {
+    show();
+    expect(type({ name: "Hapacol" })).toContain('aria-checked="true"');
+    const html = type({ name: "Hapaco" });
+    expect(html).toContain('aria-checked="false"');
+    expect(html).not.toContain(LINE);
+  });
+
+  it("a chip fills the dose in and turns the switch on by the name", () => {
+    show();
+    fields().onPick("Paracetamol");
+    const html = show();
+    expect(html).toContain('value="Paracetamol"');
+    expect(html).toContain('value="2,5"');
+    expect(html).toContain('aria-checked="true"');
+    expect(html).toContain(LINE);
+    fields().onPick("Vitamin D");
+    const drops = show();
+    expect(drops).toContain('value="Vitamin D"');
+    expect(drops).toContain('aria-checked="false"');
+    expect(drops).not.toContain(LINE);
+  });
+});
diff --git a/components/quick/choices.test.tsx b/components/quick/choices.test.tsx
index 8ad95b1..15ddafc 100644
--- a/components/quick/choices.test.tsx
+++ b/components/quick/choices.test.tsx
@@ -78,2 +78,3 @@ describe("MedicineFields", () => {
     onPick: () => {},
+    auto: false,
     warnings: [] as string[],
@@ -137,2 +138,14 @@ describe("MedicineFields", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R3 (T2).
+  it("says under the switch that the name turned it on, only when it did", () => {
+    const line =
+      '<p class="px-1 text-[13px] text-muted">Tự bật theo tên thuốc.</p>';
+    const auto = renderToStaticMarkup(<MedicineFields {...props} auto />);
+    expect(auto).toContain(line);
+    expect(auto.indexOf('role="switch"')).toBeLessThan(auto.indexOf(line));
+    expect(renderToStaticMarkup(<MedicineFields {...props} />)).not.toContain(
+      "Tự bật theo tên thuốc.",
+    );
+  });
 });
diff --git a/components/quick/fieldlist.test.tsx b/components/quick/fieldlist.test.tsx
index 0dddf78..a99729f 100644
--- a/components/quick/fieldlist.test.tsx
+++ b/components/quick/fieldlist.test.tsx
@@ -150,2 +150,34 @@ describe("FieldList", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R3 (T2).
+  it("a hint sits right under the field it is for", () => {
+    const props = {
+      fields: LOG_FIELDS.medicine,
+      values: { name: "Hapacol", amount: "", unit: "ml", antipyretic: true },
+      onChange: () => {},
+    };
+    const line = (text: string) =>
+      `<p class="px-1 text-[13px] text-muted">${text}</p>`;
+    const plain = html(props);
+    expect(plain).not.toContain("<p");
+    const last = html({ ...props, hints: { antipyretic: "Dưới công tắc." } });
+    expect(last).toBe(plain + line("Dưới công tắc."));
+    const first = html({ ...props, hints: { name: "Dưới tên." } });
+    expect(first.replace(line("Dưới tên."), "")).toBe(plain);
+    expect(first.indexOf('value="Hapacol"')).toBeLessThan(
+      first.indexOf(line("Dưới tên.")),
+    );
+    expect(first.indexOf(line("Dưới tên."))).toBeLessThan(
+      first.indexOf(">Lượng</span>"),
+    );
+    // A hint for a field that is not drawn is not drawn either.
+    expect(
+      html({
+        fields: LOG_FIELDS.diaper,
+        values: { wet: true, dirty: false, stoolColor: "" },
+        onChange: () => {},
+        hints: { stoolColor: "Không thấy." },
+      }),
+    ).not.toContain("Không thấy.");
+  });
 });
diff --git a/components/ui/testState.ts b/components/ui/testState.ts
new file mode 100644
index 0000000..5ba1cdc
--- /dev/null
+++ b/components/ui/testState.ts
@@ -0,0 +1,46 @@
+import type * as React from "react";
+
+// Lets a node test (no DOM) see what a component draws after its state changed.
+// renderToStaticMarkup forgets every setState made after the render; with this
+// `useState` the value a handler sets is kept, and the next render starts from it.
+//
+//   vi.mock("react", async (importOriginal) =>
+//     withKeptState(await importOriginal<typeof import("react")>()),
+//   );
+//   keptState.reset();           // in beforeEach: forget everything
+//   keptState.rewind();          // before every render of the same component
+//
+// States are told apart by the order of the useState calls, so only the
+// component under test, rendered first, may have its state set.
+//
+// Traps: (1) a render without `rewind()` shows the first state again, so a
+// "stays off" assertion would pass for the wrong reason: always render through
+// one helper that rewinds. (2) A state that was never set is initialised anew
+// on every render (`new Date()`, "what the form held when it opened"), so
+// those cannot be tested this way. (3) Every render is a fresh mount: bugs of
+// a stale useCallback or useMemo are invisible.
+const kept = new Map<number, unknown>();
+let call = 0;
+
+export const keptState = {
+  reset() {
+    kept.clear();
+    call = 0;
+  },
+  rewind() {
+    call = 0;
+  },
+};
+
+export function withKeptState(actual: typeof React): typeof React {
+  function useState(initial?: unknown) {
+    const [first] = actual.useState(initial);
+    const index = call++;
+    const read = () => (kept.has(index) ? kept.get(index) : first);
+    const set = (next: unknown) => {
+      kept.set(index, typeof next === "function" ? next(read()) : next);
+    };
+    return [read(), set];
+  }
+  return { ...actual, useState: useState as typeof actual.useState };
+}
diff --git a/lib/rules/medicineForm.test.ts b/lib/rules/medicineForm.test.ts
new file mode 100644
index 0000000..95d24dd
--- /dev/null
+++ b/lib/rules/medicineForm.test.ts
@@ -0,0 +1,148 @@
+import { describe, expect, it } from "vitest";
+import type { LogRow } from "@/lib/supabase/rows";
+import {
+  changeMedicineForm,
+  pickMedicine,
+  type MedicineForm,
+} from "./medicineForm";
+import { defaultQuickValues, type QuickValues } from "./quickEntry";
+
+const form = (values: QuickValues = {}, auto = false): MedicineForm => ({
+  values: { ...defaultQuickValues("medicine"), ...values },
+  auto,
+});
+// What the two sheets do with one edited field.
+const edit = (from: MedicineForm, change: QuickValues) =>
+  changeMedicineForm(from, { ...from.values, ...change });
+
+const dose = (name: string, antipyretic: boolean, at: string) =>
+  ({
+    id: `${name}-${at}`,
+    type: "medicine",
+    started_at: at,
+    ended_at: at,
+    details: { name, amount: 2.5, unit: "ml", antipyretic },
+  }) as unknown as LogRow;
+
+// Spec 2026-12-24 (lần 2) R2, R3, R4, R80 (T2).
+describe("changeMedicineForm", () => {
+  it("turns the switch on when the name becomes a fever medicine", () => {
+    const half = edit(form(), { name: "Hapa" });
+    expect(half).toEqual(form({ name: "Hapa" }));
+    const whole = edit(half, { name: "Hapacol" });
+    expect(whole).toEqual(form({ name: "Hapacol", antipyretic: true }, true));
+  });
+
+  it("keeps the line while the name stays known and other fields change", () => {
+    const on = form({ name: "Hapacol", antipyretic: true }, true);
+    expect(edit(on, { name: "Hapacol 150" })).toEqual(
+      form({ name: "Hapacol 150", antipyretic: true }, true),
+    );
+    expect(edit(on, { amount: "2,5" })).toEqual(
+      form({ name: "Hapacol", antipyretic: true, amount: "2,5" }, true),
+    );
+    expect(edit(on, { unit: "gói" }).auto).toBe(true);
+  });
+
+  it("a switch turned off by hand stays off until a name is known anew", () => {
+    const on = form({ name: "Hapacol", antipyretic: true }, true);
+    const off = edit(on, { antipyretic: false });
+    expect(off).toEqual(form({ name: "Hapacol", antipyretic: false }));
+    const longer = edit(off, { name: "Hapacol 150" });
+    expect(longer).toEqual(form({ name: "Hapacol 150", antipyretic: false }));
+    const other = edit(longer, { name: "Men" });
+    expect(other).toEqual(form({ name: "Men", antipyretic: false }));
+    expect(edit(other, { name: "Panadol" })).toEqual(
+      form({ name: "Panadol", antipyretic: true }, true),
+    );
+  });
+
+  it("a name no longer known: a switch the name turned on goes off, one set by hand stays", () => {
+    const byName = form({ name: "Hapacol", antipyretic: true }, true);
+    expect(edit(byName, { name: "Men tiêu hoá" })).toEqual(
+      form({ name: "Men tiêu hoá", antipyretic: false }),
+    );
+    const byHand = form({ name: "Hapacol", antipyretic: true });
+    expect(edit(byHand, { name: "Hapaco" })).toEqual(
+      form({ name: "Hapaco", antipyretic: true }),
+    );
+    const off = form({ name: "Hapacol", antipyretic: false });
+    expect(edit(off, { name: "" })).toEqual(form({ antipyretic: false }));
+  });
+
+  it("a switch turned on by hand shows no line", () => {
+    const men = form({ name: "Men" });
+    expect(edit(men, { antipyretic: true })).toEqual(
+      form({ name: "Men", antipyretic: true }),
+    );
+  });
+
+  it("a switch already on by hand gets no line when the name becomes known", () => {
+    const byHand = form({ name: "Hapa", antipyretic: true });
+    expect(edit(byHand, { name: "Hapacol" })).toEqual(
+      form({ name: "Hapacol", antipyretic: true }),
+    );
+  });
+
+  it("a saved fever medicine with the switch off is left alone", () => {
+    const saved = form({ name: "Paracetamol", antipyretic: false });
+    expect(edit(saved, { amount: "3" })).toEqual(
+      form({ name: "Paracetamol", antipyretic: false, amount: "3" }),
+    );
+  });
+});
+
+describe("pickMedicine", () => {
+  const logs = [
+    dose("Paracetamol", false, "2026-12-24T03:00:00.000Z"),
+    dose("Paracetamol", true, "2026-12-23T03:00:00.000Z"),
+    dose("Siro ho", true, "2026-12-24T02:00:00.000Z"),
+  ];
+
+  it("a fever medicine turns the switch on, whatever its newest log says", () => {
+    expect(pickMedicine(form({ unit: "gói" }), "Paracetamol", logs)).toEqual(
+      form(
+        { name: "Paracetamol", amount: "2,5", unit: "ml", antipyretic: true },
+        true,
+      ),
+    );
+    expect(pickMedicine(form(), "Efferalgan80", [])).toEqual(
+      form({ name: "Efferalgan80", antipyretic: true }, true),
+    );
+  });
+
+  it("a fever medicine whose newest log already has the switch on gets no line", () => {
+    const newestOn = [dose("Panadol", true, "2026-12-24T05:00:00.000Z")];
+    expect(pickMedicine(form(), "Panadol", newestOn)).toEqual(
+      form({ name: "Panadol", amount: "2,5", antipyretic: true }),
+    );
+  });
+
+  it("a switch already on by hand gets no line from a chip either", () => {
+    const byHand = form({ name: "Men", antipyretic: true });
+    expect(pickMedicine(byHand, "Efferalgan80", [])).toEqual(
+      form({ name: "Efferalgan80", antipyretic: true }),
+    );
+  });
+
+  it("a switch the name turned on stays the name's after a chip, and goes off with the name", () => {
+    const byName = form({ name: "Hapacol", antipyretic: true }, true);
+    const picked = pickMedicine(byName, "Paracetamol", logs);
+    expect(picked).toEqual(
+      form({ name: "Paracetamol", amount: "2,5", antipyretic: true }, true),
+    );
+    expect(edit(picked, { name: "Men tiêu hoá" })).toEqual(
+      form({ name: "Men tiêu hoá", amount: "2,5", antipyretic: false }),
+    );
+  });
+
+  it("any other medicine is filled in as before, without the line", () => {
+    const on = form({ name: "Hapacol", antipyretic: true }, true);
+    expect(pickMedicine(on, "Vitamin D", logs)).toEqual(
+      form({ name: "Vitamin D", amount: "1", unit: "giọt" }),
+    );
+    expect(pickMedicine(on, "Siro ho", logs)).toEqual(
+      form({ name: "Siro ho", amount: "2,5", antipyretic: true }),
+    );
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: tám dòng ×, Cannot find module './medicineForm', Test Files 5 failed (5), Tests 8 failed | 31 passed (39); đã commit.

Run: `bunx vitest run lib/rules/medicineForm.test.ts components/quick/choices.test.tsx components/quick/fieldlist.test.tsx components/home/quickentry.test.tsx components/history/logedit.test.tsx 2>&1 | grep -E "^ +×|Error: Cannot find|Test Files|^ +Tests "`
Expected: tám dòng `×`, `Error: Cannot find module './medicineForm' imported from …/lib/rules/medicineForm.test.ts`, `Test Files  5 failed (5)`, `Tests  8 failed | 31 passed (39)`.

```bash
git add components/history/logedit.test.tsx components/home/quickentry.test.tsx components/quick/choices.test.tsx components/quick/fieldlist.test.tsx components/ui/testState.ts lib/rules/medicineForm.test.ts
git commit -m "test(medicine): the fever switch follows the name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết luật và nối vào hai phiếu (patch 4)**

`changeMedicineForm` so tên cũ và tên mới: chỉ lần tên đổi từ không nhận ra sang nhận ra mới bật công tắc, nên công tắc người dùng đã gạt tắt sẽ giữ tắt chừng nào tên vẫn còn được nhận ra (R4). Cờ `auto` là dòng "Tự bật theo tên thuốc."; nó chỉ bật khi chính luật này đổi công tắc từ tắt sang bật (xem Spec Deviations), và tắt khi người dùng tự gạt công tắc hoặc tên hết được nhận ra (R3). Khi tên hết được nhận ra mà `auto` đang bật, công tắc tắt lại theo; công tắc người dùng tự gạt thì giữ nguyên (R80). `pickMedicine` (chọn chip) theo cùng ý: không có dòng khi bản ghi gần nhất của thuốc đó hoặc tay người dùng đã bật công tắc từ trước; còn công tắc do tên bật thì sau khi chọn một chip thuốc hạ sốt vẫn là "của tên", nên đổi sang thuốc khác nó vẫn tự tắt. `FieldList` vẽ dòng nhắc bằng một `.flatMap` sau `.map` có sẵn và đọc tên trường từ `key` của hàng, nên mọi hàng phải giữ `key={field.key}`.

```diff
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 1aa87aa..6e0487b 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -28,2 +28,3 @@ import {
 } from "@/lib/rules/logForm";
+import { changeMedicineForm } from "@/lib/rules/medicineForm";
 import type { QuickValues } from "@/lib/rules/quickEntry";
@@ -64,2 +65,4 @@ export function LogEditSheet({
   );
+  // Spec 2026-12-24 (lần 2) R3: the medicine's name turned the fever switch on.
+  const [auto, setAuto] = useState(false);
   const [times, setTimes] = useState(() => openTimes(log, new Date()));
@@ -91,2 +94,12 @@ export function LogEditSheet({
 
+  function changeValues(next: QuickValues) {
+    if (type !== "medicine") {
+      setValues(next);
+      return;
+    }
+    const form = changeMedicineForm({ values, auto }, next);
+    setValues(form.values);
+    setAuto(form.auto);
+  }
+
   function edit(event: EditEvent) {
@@ -225,2 +238,3 @@ export function LogEditSheet({
                     setValues(defaultLogValues(next));
+                    setAuto(false);
                   }}
@@ -238,4 +252,7 @@ export function LogEditSheet({
               values={values}
-              onChange={setValues}
+              onChange={changeValues}
               ageDays={ageDays}
+              hints={
+                auto ? { antipyretic: "Tự bật theo tên thuốc." } : undefined
+              }
             />
diff --git a/components/home/QuickEntrySheet.tsx b/components/home/QuickEntrySheet.tsx
index 197ae13..b14c3c5 100644
--- a/components/home/QuickEntrySheet.tsx
+++ b/components/home/QuickEntrySheet.tsx
@@ -16,2 +16,7 @@ import { useAddInstant } from "@/lib/data/logs";
 import { medicineWarnings } from "@/lib/rules/alerts";
+import {
+  changeMedicineForm,
+  pickMedicine,
+  type MedicineForm,
+} from "@/lib/rules/medicineForm";
 import {
@@ -20,3 +25,2 @@ import {
   MEDICINE_PRESETS,
-  medicinePrefill,
   recentBottleAmounts,
@@ -80,2 +84,4 @@ export function QuickEntrySheet({
   const [values, setValues] = useState<QuickValues>(start);
+  // Spec 2026-12-24 (lần 2) R3: the medicine's name turned the fever switch on.
+  const [auto, setAuto] = useState(false);
   const [chip, setChip] = useState<TimeChip>("now");
@@ -94,2 +100,7 @@ export function QuickEntrySheet({
 
+  function showMedicine(form: MedicineForm) {
+    setValues(form.values);
+    setAuto(form.auto);
+  }
+
   function submit(event: FormEvent) {
@@ -133,10 +144,10 @@ export function QuickEntrySheet({
         values={values}
-        onChange={setValues}
+        onChange={(next) =>
+          showMedicine(changeMedicineForm({ values, auto }, next))
+        }
         names={recentMedicineNames(recentLogs, MEDICINE_PRESETS)}
         onPick={(name) =>
-          setValues((current) => ({
-            ...current,
-            ...medicinePrefill(name, recentLogs),
-          }))
+          showMedicine(pickMedicine({ values, auto }, name, recentLogs))
         }
+        auto={auto}
         warnings={warnings}
diff --git a/components/quick/FieldList.tsx b/components/quick/FieldList.tsx
index f140172..4c90931 100644
--- a/components/quick/FieldList.tsx
+++ b/components/quick/FieldList.tsx
@@ -11,2 +11,3 @@ import { SymptomPicker } from "./SymptomPicker";
 // its chips (null, the default, shows every symptom).
+// Spec 2026-12-24 (lần 2) R3: `hints`, by field key, are small lines under a field.
 export function FieldList({
@@ -16,2 +17,3 @@ export function FieldList({
   ageDays = null,
+  hints = {},
 }: {
@@ -21,2 +23,3 @@ export function FieldList({
   ageDays?: number | null;
+  hints?: Partial<Record<string, string>>;
 }) {
@@ -118,2 +121,13 @@ export function FieldList({
           );
+        })
+        .flatMap((row) => {
+          // Every row's key is its field's key.
+          const hint = hints[row.key ?? ""];
+          if (!hint) return [row];
+          return [
+            row,
+            <p key={`${row.key}-hint`} className="px-1 text-[13px] text-muted">
+              {hint}
+            </p>,
+          ];
         })}
diff --git a/components/quick/MedicineFields.tsx b/components/quick/MedicineFields.tsx
index ea1e2fe..83b76b6 100644
--- a/components/quick/MedicineFields.tsx
+++ b/components/quick/MedicineFields.tsx
@@ -62,2 +62,3 @@ export function MedicineFields({
   onPick,
+  auto,
   warnings,
@@ -68,2 +69,4 @@ export function MedicineFields({
   onPick: (name: string) => void;
+  // Spec 2026-12-24 (lần 2) R3: the name turned the switch on.
+  auto: boolean;
   warnings: string[];
@@ -121,2 +124,5 @@ export function MedicineFields({
       </div>
+      {auto && (
+        <p className="px-1 text-[13px] text-muted">Tự bật theo tên thuốc.</p>
+      )}
       {warnings.map((warning) => (
diff --git a/lib/rules/medicineForm.ts b/lib/rules/medicineForm.ts
new file mode 100644
index 0000000..4f8b27c
--- /dev/null
+++ b/lib/rules/medicineForm.ts
@@ -0,0 +1,55 @@
+import type { LogRow } from "@/lib/supabase/rows";
+import { isAntipyreticName } from "./medicineNames";
+import { medicinePrefill, type QuickValues } from "./quickEntry";
+
+// Spec 2026-12-24 (lần 2) R2–R4, R80: the medicine fields of a form. `auto`:
+// the name turned "Thuốc hạ sốt" on, and the line that says so is showing.
+// A switch that was already on gets no line: the name did not turn it on.
+export type MedicineForm = { values: QuickValues; auto: boolean };
+
+const known = (values: QuickValues) =>
+  isAntipyreticName(String(values.name ?? ""));
+
+// The user edited a field. Only a name that becomes known turns the switch on,
+// so a switch turned off by hand stays off while the name stays known. A name
+// that stops being known takes back a switch the name had turned on (R80); a
+// switch set by hand stays as it is.
+export function changeMedicineForm(
+  form: MedicineForm,
+  next: QuickValues,
+): MedicineForm {
+  if (next.name !== form.values.name) {
+    if (!known(next))
+      return {
+        values: form.auto ? { ...next, antipyretic: false } : next,
+        auto: false,
+      };
+    if (!known(form.values))
+      return {
+        values: { ...next, antipyretic: true },
+        auto: next.antipyretic !== true,
+      };
+    return { values: next, auto: form.auto };
+  }
+  const byHand = next.antipyretic !== form.values.antipyretic;
+  return { values: next, auto: byHand ? false : form.auto };
+}
+
+// The user tapped a "Chọn nhanh" or "Gần đây" chip.
+export function pickMedicine(
+  form: MedicineForm,
+  name: string,
+  logs: LogRow[],
+): MedicineForm {
+  const values = { ...form.values, ...medicinePrefill(name, logs) };
+  return isAntipyreticName(name)
+    ? {
+        values: { ...values, antipyretic: true },
+        // No line when the dose's own log or the user's hand had it on already;
+        // a switch the name had turned on is still the name's.
+        auto:
+          values.antipyretic !== true &&
+          (form.auto || form.values.antipyretic !== true),
+      }
+    : { values, auto: false };
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 5 passed (5), Tests 51 passed (51), tsc sạch; đã commit.

Run: `bunx vitest run lib/rules/medicineForm.test.ts components/quick/choices.test.tsx components/quick/fieldlist.test.tsx components/home/quickentry.test.tsx components/history/logedit.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  5 passed (5)`, `Tests  51 passed (51)`, `tsc --noEmit` không in lỗi.

```bash
git add components/history/LogEditSheet.tsx components/home/QuickEntrySheet.tsx components/quick/FieldList.tsx components/quick/MedicineFields.tsx lib/rules/medicineForm.ts
git commit -m "feat(medicine): the fever switch turns on by the medicine's name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: Cảnh báo liều nằm ngay trên nút "Lưu" (spec R5, R6)

**Files:**

- Create: `components/quick/MedicineWarnings.tsx`
- Modify: `components/quick/MedicineFields.tsx`, `components/home/QuickEntrySheet.tsx`, `components/history/LogEditSheet.tsx`
- Test: `components/quick/medicinewarnings.test.tsx` (mới), `components/quick/choices.test.tsx`, `components/home/quickentry.test.tsx`, `components/history/logedit.test.tsx`

**Interfaces:**

- Consumes: `medicineWarnings` (không sửa); `Sheet` prop `footer`; `MedicineFields` của Task 2.
- Produces: `MedicineWarnings({ warnings })`; `MedicineFields` không còn prop `warnings`.

- [x] **Step 0: Test canh luật đếm liều (R6), xanh trước khi sửa**

Kết quả khi thực thi: Test Files 1 passed (1), Tests 18 passed (18).

Run: `bunx vitest run lib/rules/alerts.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  18 passed (18)`. Plan này không sửa `lib/rules/alerts.ts` và `lib/rules/alerts.test.ts`.

- [x] **Step 1: Viết test (patch 5)**

```diff
diff --git a/components/history/logedit.test.tsx b/components/history/logedit.test.tsx
index bc4267b..5bad141 100644
--- a/components/history/logedit.test.tsx
+++ b/components/history/logedit.test.tsx
@@ -317 +317,49 @@ describe("LogEditSheet: the fever switch follows the name", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R5, R6 (T3).
+describe("LogEditSheet: the dose warnings sit above Lưu", () => {
+  const EARLY = "Chưa đủ 4 giờ từ liều hạ sốt trước";
+  const recent = {
+    ...paracetamol,
+    id: "m0",
+    started_at: new Date(Date.now() - 3_600_000).toISOString(),
+    details: { name: "Hapacol", amount: 1, unit: "gói", antipyretic: true },
+  } as LogRow;
+
+  it("a new log: in the footer, before the error and Lưu", () => {
+    const show = () => render({ recentLogs: [recent] });
+    show();
+    pickType("medicine");
+    expect(show()).not.toContain('role="status"');
+    changeField({ name: "Paracetamol" });
+    show();
+    // No amount yet: the error line shows too.
+    const [form] = hostElements(seen.sheet?.children, "form");
+    (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
+    const html = show();
+    const end = html.indexOf("</form>");
+    expect(html.slice(0, end)).not.toContain('role="status"');
+    const footer = html.slice(end);
+    const at = [EARLY, 'role="alert"', ">Lưu</button>"].map((text) =>
+      footer.indexOf(text),
+    );
+    expect(at.every((index) => index >= 0)).toBe(true);
+    expect([...at].sort((a, b) => a - b)).toEqual(at);
+    expect(footer).not.toContain('disabled=""');
+    changeField({ antipyretic: false });
+    expect(show()).not.toContain('role="status"');
+  });
+
+  it("no warning when a saved log is edited", () => {
+    const now = new Date().toISOString();
+    const saved = {
+      ...paracetamol,
+      details: { ...(paracetamol.details as object), antipyretic: true },
+      started_at: now,
+      ended_at: now,
+    } as LogRow;
+    const html = render({ log: saved, recentLogs: [saved, recent] });
+    expect(html).toContain('aria-checked="true"');
+    expect(html).not.toContain('role="status"');
+  });
+});
diff --git a/components/home/quickentry.test.tsx b/components/home/quickentry.test.tsx
index d2c1c2f..35f8823 100644
--- a/components/home/quickentry.test.tsx
+++ b/components/home/quickentry.test.tsx
@@ -5,4 +5,5 @@ import { beforeEach, describe, expect, it, vi } from "vitest";
 import type { MedicineFields } from "@/components/quick/MedicineFields";
+import type { Sheet } from "@/components/ui/Sheet";
 import { keptState } from "@/components/ui/testState";
-import { artMark } from "@/components/ui/testTree";
+import { artMark, hostElements } from "@/components/ui/testTree";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -10,4 +11,5 @@ import { QuickEntrySheet } from "./QuickEntrySheet";
 
-// What the sheet hands its medicine fields; they are still drawn.
+// What the sheet hands its Sheet and its medicine fields; both are still drawn.
 const seen = vi.hoisted(() => ({
+  sheet: null as ComponentProps<typeof Sheet> | null,
   medicine: null as ComponentProps<typeof MedicineFields> | null,
@@ -18,2 +20,12 @@ vi.mock("react", async (importOriginal) => {
 });
+vi.mock("@/components/ui/Sheet", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("@/components/ui/Sheet")>();
+  return {
+    ...actual,
+    Sheet: (props: ComponentProps<typeof Sheet>) => {
+      seen.sheet = props;
+      return actual.Sheet(props);
+    },
+  };
+});
 vi.mock("@/components/quick/MedicineFields", async (importOriginal) => {
@@ -31,2 +43,3 @@ beforeEach(() => {
   keptState.reset();
+  seen.sheet = null;
   seen.medicine = null;
@@ -250 +263,67 @@ describe("QuickEntrySheet: the fever switch follows the name", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R5 (T3).
+describe("QuickEntrySheet: the dose warnings sit above Lưu", () => {
+  const hoursAgo = (hours: number) =>
+    ({
+      ...bottle,
+      id: `m${hours}`,
+      type: "medicine",
+      started_at: new Date(Date.now() - hours * 3_600_000).toISOString(),
+      details: {
+        name: "Paracetamol",
+        amount: 2.5,
+        unit: "ml",
+        antipyretic: true,
+      },
+    }) as LogRow;
+  const fever = { name: "Paracetamol", amount: "2,5", antipyretic: true };
+  const EARLY = "Chưa đủ 4 giờ từ liều hạ sốt trước";
+  const FULL = "Đã đủ 4 liều hạ sốt trong 24 giờ.";
+  // The fields, and what stays in view under them.
+  const parts = (html: string) => {
+    const end = html.indexOf("</form>");
+    return { body: html.slice(0, end), footer: html.slice(end) };
+  };
+
+  it("in the footer, before the error and Lưu, and not among the fields", () => {
+    const show = () =>
+      render({
+        type: "medicine",
+        initial: { ...fever, amount: "" },
+        recentLogs: [1, 6, 11, 16].map(hoursAgo),
+      });
+    show();
+    const [form] = hostElements(seen.sheet?.children, "form");
+    (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
+    const { body, footer } = parts(show());
+    expect(body).not.toContain('role="status"');
+    expect(body).not.toContain("hạ sốt trước");
+    const at = [
+      EARLY,
+      FULL,
+      "Nhập tên thuốc và lượng dùng",
+      ">Lưu</button>",
+    ].map((text) => footer.indexOf(text));
+    expect(at.every((index) => index >= 0)).toBe(true);
+    expect([...at].sort((a, b) => a - b)).toEqual(at);
+    expect(footer.match(/role="status"/g)).toHaveLength(2);
+    // A warning never blocks Lưu.
+    expect(footer).not.toContain('disabled=""');
+  });
+
+  it("none while the switch is off, and none without a dose nearby", () => {
+    const off = render({
+      type: "medicine",
+      initial: { ...fever, antipyretic: false },
+      recentLogs: [hoursAgo(1)],
+    });
+    expect(off).not.toContain('role="status"');
+    const long = render({
+      type: "medicine",
+      initial: fever,
+      recentLogs: [hoursAgo(5)],
+    });
+    expect(long).not.toContain('role="status"');
+  });
+});
diff --git a/components/quick/choices.test.tsx b/components/quick/choices.test.tsx
index 15ddafc..773ecdb 100644
--- a/components/quick/choices.test.tsx
+++ b/components/quick/choices.test.tsx
@@ -79,12 +79,6 @@ describe("MedicineFields", () => {
     auto: false,
-    warnings: [] as string[],
   };
 
-  it("name, quick chips, recent chips, decimal amount, 6 units, fever switch and warnings", () => {
-    const html = renderToStaticMarkup(
-      <MedicineFields
-        {...props}
-        warnings={["Chưa đủ 4 giờ từ liều hạ sốt trước (09:00)."]}
-      />,
-    );
+  it("name, quick chips, recent chips, decimal amount, 6 units and fever switch", () => {
+    const html = renderToStaticMarkup(<MedicineFields {...props} />);
     expect(html).toContain(">Tên thuốc</span>");
@@ -107,4 +101,2 @@ describe("MedicineFields", () => {
     expect(html).toContain('role="switch"');
-    expect(html).toContain("bg-warn-soft");
-    expect(html).toContain("Chưa đủ 4 giờ từ liều hạ sốt trước (09:00).");
   });
diff --git a/components/quick/medicinewarnings.test.tsx b/components/quick/medicinewarnings.test.tsx
new file mode 100644
index 0000000..076840e
--- /dev/null
+++ b/components/quick/medicinewarnings.test.tsx
@@ -0,0 +1,20 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import { MedicineWarnings } from "./MedicineWarnings";
+
+// Spec 2026-12-24 (lần 2) R5 (T3).
+describe("MedicineWarnings", () => {
+  it("one amber status line per warning, in order", () => {
+    const line = (text: string) =>
+      `<p role="status" class="rounded-[16px] bg-warn-soft p-3 text-[15px] text-warn-ink">${text}</p>`;
+    const early = "Chưa đủ 4 giờ từ liều hạ sốt trước (09:00).";
+    const full = "Đã đủ 4 liều hạ sốt trong 24 giờ.";
+    expect(
+      renderToStaticMarkup(<MedicineWarnings warnings={[early, full]} />),
+    ).toBe(line(early) + line(full));
+  });
+
+  it("nothing at all without a warning", () => {
+    expect(renderToStaticMarkup(<MedicineWarnings warnings={[]} />)).toBe("");
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: bảy dòng ×, Cannot find module './MedicineWarnings', Test Files 4 failed (4), Tests 7 failed | 28 passed (35); đã commit.

Run: `bunx vitest run components/quick/medicinewarnings.test.tsx components/quick/choices.test.tsx components/home/quickentry.test.tsx components/history/logedit.test.tsx 2>&1 | grep -E "^ +×|Error: Cannot find|Test Files|^ +Tests "`
Expected: bảy dòng `×` (năm test của `MedicineFields` đỏ vì test vẫn truyền `warnings` kiểu cũ, và một test chân phiếu cho mỗi phiếu), `Error: Cannot find module './MedicineWarnings' imported from …/components/quick/medicinewarnings.test.tsx`, `Test Files  4 failed (4)`, `Tests  7 failed | 28 passed (35)`.

```bash
git add components/history/logedit.test.tsx components/home/quickentry.test.tsx components/quick/choices.test.tsx components/quick/medicinewarnings.test.tsx
git commit -m "test(medicine): the dose warnings sit above Lưu" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Tách `MedicineWarnings` và đưa vào chân hai phiếu (patch 6)**

Cảnh báo vẫn được tính như cũ (chỉ khi công tắc bật; `LogEditSheet` chỉ tính cho bản ghi mới). Chỉ chỗ vẽ đổi: trong `footer` của `Sheet`, trước câu báo lỗi và nút "Lưu", nên luôn nằm ngoài vùng cuộn.

```diff
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 6e0487b..6170d9c 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -4,2 +4,3 @@ import { useId, useRef, useState, type FormEvent } from "react";
 import { FieldList } from "@/components/quick/FieldList";
+import { MedicineWarnings } from "@/components/quick/MedicineWarnings";
 import { FIELD_INPUT, FIELD_LABEL } from "@/components/quick/styles";
@@ -180,2 +181,3 @@ export function LogEditSheet({
           <div className="flex flex-col gap-2">
+            <MedicineWarnings warnings={warnings} />
             {message && (
@@ -290,11 +292,2 @@ export function LogEditSheet({
             )}
-            {warnings.map((warning) => (
-              <p
-                key={warning}
-                role="status"
-                className="rounded-[16px] bg-warn-soft p-3 text-[15px] text-warn-ink"
-              >
-                {warning}
-              </p>
-            ))}
           </>
diff --git a/components/home/QuickEntrySheet.tsx b/components/home/QuickEntrySheet.tsx
index b14c3c5..f30d455 100644
--- a/components/home/QuickEntrySheet.tsx
+++ b/components/home/QuickEntrySheet.tsx
@@ -6,2 +6,3 @@ import { DiaperFields } from "@/components/quick/DiaperFields";
 import { MedicineFields } from "@/components/quick/MedicineFields";
+import { MedicineWarnings } from "@/components/quick/MedicineWarnings";
 import { NoteFields } from "@/components/quick/NoteFields";
@@ -152,3 +153,2 @@ export function QuickEntrySheet({
         auto={auto}
-        warnings={warnings}
       />
@@ -181,2 +181,3 @@ export function QuickEntrySheet({
         <div className="flex flex-col gap-2">
+          <MedicineWarnings warnings={warnings} />
           {message && (
diff --git a/components/quick/MedicineFields.tsx b/components/quick/MedicineFields.tsx
index 83b76b6..67d7c02 100644
--- a/components/quick/MedicineFields.tsx
+++ b/components/quick/MedicineFields.tsx
@@ -63,3 +63,2 @@ export function MedicineFields({
   auto,
-  warnings,
 }: {
@@ -71,3 +70,2 @@ export function MedicineFields({
   auto: boolean;
-  warnings: string[];
 }) {
@@ -127,11 +125,2 @@ export function MedicineFields({
       )}
-      {warnings.map((warning) => (
-        <p
-          key={warning}
-          role="status"
-          className="rounded-[16px] bg-warn-soft p-3 text-[15px] text-warn-ink"
-        >
-          {warning}
-        </p>
-      ))}
     </div>
diff --git a/components/quick/MedicineWarnings.tsx b/components/quick/MedicineWarnings.tsx
new file mode 100644
index 0000000..32119f2
--- /dev/null
+++ b/components/quick/MedicineWarnings.tsx
@@ -0,0 +1,17 @@
+// Spec 2026-12-24 (lần 2) R5: the dose warnings of a medicine form, in the
+// sheet's footer so they stay in view. They never block "Lưu".
+export function MedicineWarnings({ warnings }: { warnings: string[] }) {
+  return (
+    <>
+      {warnings.map((warning) => (
+        <p
+          key={warning}
+          role="status"
+          className="rounded-[16px] bg-warn-soft p-3 text-[15px] text-warn-ink"
+        >
+          {warning}
+        </p>
+      ))}
+    </>
+  );
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 5 passed (5), Tests 55 passed (55), tsc sạch; đã commit.

Run: `bunx vitest run components/quick/medicinewarnings.test.tsx components/quick/choices.test.tsx components/home/quickentry.test.tsx components/history/logedit.test.tsx lib/rules/alerts.test.ts 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  5 passed (5)`, `Tests  55 passed (55)`, `tsc --noEmit` không in lỗi.

```bash
git add components/history/LogEditSheet.tsx components/home/QuickEntrySheet.tsx components/quick/MedicineFields.tsx components/quick/MedicineWarnings.tsx
git commit -m "feat(medicine): the dose warnings move above Lưu" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 4: Kiểm cuối của plan A1

**Files:** không tạo hay sửa tệp nào.

**Interfaces:**

- Consumes: mọi thứ Task 1–3 tạo ra.
- Produces: nhánh ở trạng thái plan A2 bắt đầu.

- [x] **Step 1: Kiểm kiểu và toàn bộ test**

Kết quả khi thực thi: tsc sạch, Test Files 246 passed (246), Tests 2576 passed (2576); lệnh diff đầu không in gì; 15 files changed, 848 insertions(+), 48 deletions(-); git status chỉ còn ba tệp tài liệu.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi, `Test Files  246 passed (246)`, `Tests  2576 passed (2576)`.

Run: `git diff --stat 322f5ff..HEAD -- lib/rules/alerts.ts lib/rules/alerts.test.ts package.json bun.lock supabase | tail -1; git diff --stat 322f5ff..HEAD | tail -1; git status --short`
Expected: lệnh đầu không in gì (R6: luật đếm liều, gói và cơ sở dữ liệu không đổi); lệnh thứ hai in ` 15 files changed, 848 insertions(+), 48 deletions(-)`; `git status --short` chỉ còn các tệp tài liệu chưa commit (spec và hai file plan).

Hết plan A1. Không gộp, không push, không hỏi người dùng ở đây. `bun run build`, việc nhìn hai phiếu trên trình duyệt (dòng "Tự bật theo tên thuốc.", cảnh báo trên nút "Lưu") và câu hỏi cho người dùng đều nằm ở plan A2, Task 2, chạy tiếp trên cùng nhánh.
