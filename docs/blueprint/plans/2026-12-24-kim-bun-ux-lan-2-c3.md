# Kim Bun — UX lần 2, plan C3: viên "n mục chờ đồng bộ" vẽ nổi, không đẩy trang Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Viên "n mục chờ đồng bộ" không còn chiếm một hàng của trang: trên Hôm nay nó nổi trên tranh, ngay dưới ba nút tròn; trên các trang có tiêu đề nó nằm trong phần đầu trang, cạnh nút quay lại hoặc trong hàng tiêu đề. Ghi một việc xong, các nút không còn nhảy chỗ khi viên hiện rồi mất. Câu đỏ "Không lưu được: …" vẫn nằm trong luồng của trang.

**Architecture:** `SyncBar.tsx` tách thanh cũ làm hai: viên (`SyncPillView`, `SyncPill`; có dạng ngắn chỉ gồm đồng hồ và con số) và câu đỏ (`SyncNoticeView`, `SyncNotice`). `SyncSlot.tsx` có `SyncPillSlot` và `SyncNoticeSlot` thay cho `SyncBarSlot`. `PageHeaderView` nhận prop `pill` (một component) và đặt nó vào hàng nút quay lại hoặc hàng tiêu đề; `PageHeader` đưa `SyncPillSlot` vào đó. `HomeFrame` nhận prop `pill` và vẽ nó `absolute` trong lớp của header, trên một lớp nền màu trang để chữ của viên đọc được trên tranh; `HomeScreen` đưa `SyncPillSlot` vào. Phần view không đọc IndexedDB, nên test và trang fixture vẽ được viên với con số bất kỳ.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan C1 và C2 (10 commit trên `main` @ `549e215`). Baseline: `Test Files  246 passed (246)`, `Tests  2604 passed (2604)`.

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c3.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `549e215`), đã áp đúng các patch của plan C1 tới plan này theo thứ tự, lấy lại từ chính các tệp plan. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** Bốn patch không đụng API nào của Next (`PageHeader.tsx` vẫn là client component dùng `next/link` như cũ).
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan C1–C4 chưa commit (`git status` thấy chúng là untracked), và file spec đang có phần sửa chưa commit (dòng Status; mục 3.2; D34, D37, D41, D42; câu về số R nhảy cách; R25, R27, R31, R33; T8, T20, M3; hai dòng mới ở mục 9). Chỉ commit chúng khi người dùng đồng ý (plan C4, Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan C4, Task 2. `main` được triển khai tự động khi có push. Theo R20, mã của mốc C chỉ được gộp sau khi người dùng xem ảnh ghép 24 cảnh và đồng ý (M2).

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R29, R30 (chỗ của viên trong phần đầu trang; phần `PageHeader` của test T10) |
| Task 2 | R28, R88; test T10 |
| Plan C1 | R17, R18, R19, R21, R22, R27, R32, R33, R86; test T7, T8 |
| Plan C2 | R23, R24, R25, R26, R87; test T9 |
| Plan C4 | R20, R31; phần của T20 cho mốc C; M2; chuẩn bị M3, M5 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B) |
| Không ở mốc C | R34–R78, R81–R85, R89, R90; T11–T19, T21; phần còn lại của T20; M6–M9: các plan D–F. M1 (mốc A) và M4 (mốc B) do người dùng làm trên iPhone, và cùng M3, M5 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R29: viên nằm cùng hàng với nút quay lại, không chiếm chỗ | Đúng với nhãn "Sửa câu trả lời" của mốc E (148,9 px: ở 375 px còn cách viên "120 mục chờ đồng bộ" 12,3 px), nên cũng đúng với mọi nhãn quay lại đang có trong mã, đều ngắn hơn nó (dài nhất là "Tăng trưởng"; nhãn này không có trong fixture, không đo riêng). Không đúng với nhãn "Bệnh thường gặp" mà mốc D sẽ thêm (R39; 171 px): ở 375 px, khi có mục chờ, nhãn đó xuống hai dòng và phần đầu trang cao thêm 6 px (99 → 105); ở 390 px chỉ khi con số có ba chữ số. Không chữ nào bị cắt | Nhãn đó chưa có trong mã. Plan này không đổi cách vẽ viên vì một nhãn của mốc sau; ghi ở Contracts để plan D quyết định | không sửa ở plan này — assistant; báo người dùng ở plan C4 |
| R30: viên "sát phải" trong hàng tiêu đề | Viên (và nút của hàng tiêu đề) cách mép phải của cột 4 px, đúng chỗ nút của hàng tiêu đề đang đứng (hàng có `px-1`); khi đứng một mình, đáy viên bằng đáy dòng tiêu đề | Giữ lề sẵn có của hàng tiêu đề | gap filled — assistant |
| R28: viên "sát mép phải của cột, đỉnh cách đỉnh trang 68 px" | Viên nằm trong lớp của header (`absolute inset-x-4 top-4`), tại `top-[52px] right-0`: 16 + 52 = 68 px tính từ đỉnh của `main`. Trong lúc hiện, nó che một phần mặt trời buổi trưa hoặc mặt trăng buổi tối, hai chữ Z nhỏ của cảnh ngủ, và khi con số có ba chữ số thì chạm tới lọn tóc của bé thức | Đúng R28; ghi lại chỗ nó che | gap filled — assistant |
| R28 không nói viên trông thế nào trên tranh; §3.2: chữ đạt 4,5:1 kể cả chữ nằm trên tranh | Trên Hôm nay viên đứng trên một lớp nền màu trang (`bg-bg`, bo tròn như viên), nên nó không còn trong suốt như ba nút tròn phía trên. Đo trên ảnh chụp trang fixture, cảnh buổi trưa (mặt trời nằm sau viên): theme Tối 14,2:1 và Ban đêm 7,0:1 (điểm ảnh xấu nhất 11,0 và 6,0). Ở các trang khác viên không đổi | Kính của viên gần trong suốt ở theme Tối (8%) và Ban đêm (6%): không có lớp nền, chữ của viên trên mặt trời chỉ đạt 4,4:1 và 3,8:1 (điểm xấu nhất 3,4 và 2,8). Người soát plan phát hiện. Với lớp nền, chữ `ink` trên kính trên màu trang là cặp màu đã có test ở cả 7 theme (`lib/ui/contrast.test.ts`) | gap filled — assistant; báo người dùng ở plan C4 |
| R30: dạng ngắn "chỉ vẽ icon `clock` cùng con số"; `aria-label` luôn là `{n} mục chờ đồng bộ` | Cả hai dạng là `<p role="status">` mang `aria-label` đó; dạng ngắn in đủ con số ("120") | R30 không nói `aria-label` đặt trên phần tử nào | gap filled — assistant |
| R28–R30 không nói về bản in | Viên và câu đỏ đều `print:hidden`, như thanh cũ | Giữ hành vi cũ | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** plan C1 (`HomeFrame` với cột `gap-2.5`), plan C2 (`HomeScreen` sau khi đổi nút chữ và dòng Vitamin D). Đã có sẵn: `useOutboxEntries(userId)`, `droppedWrites`, `takeRecentDrop` (`lib/data/outboxEvents.ts`), `SyncBarProvider`, `useScrolledPast`.

**Produces:**

- `components/sync/SyncBar.tsx`: `SyncPillView({ count, short? })`, `SyncPill({ userId, short? })`, `SyncNoticeView({ dropped })`, `SyncNotice()`. `SyncBarView` và `SyncBar` không còn.
- `components/sync/SyncSlot.tsx`: `SyncPillSlot({ short? })`, `SyncNoticeSlot()`; `SyncBarProvider` không đổi. `SyncBarSlot` không còn.
- `PageHeaderView`: prop `pill?: ComponentType<{ short?: boolean }>`; nút quay lại nằm trong một hàng `flex items-center justify-between gap-3` (mốc E thêm dạng nút quay lại có `onClick`, R62, vào đúng hàng đó). `PageHeader` không đổi prop.
- `HomeFrame`: prop `pill?: ReactNode`, vẽ trong khối `absolute top-[52px] right-0 flex rounded-full bg-bg` của lớp header.
- Cho plan D (R39): hàng nút quay lại rộng 343 px ở máy 375 px; viên đầy đủ rộng 165,2 px (một chữ số) tới 181,8 px (ba chữ số) và cách nút quay lại ít nhất 12 px. Nhãn quay lại rộng quá 148,9 px ("Sửa câu trả lời") thì không còn chỗ; "Bệnh thường gặp" (171 px) sẽ xuống hai dòng khi có mục chờ. Tiêu đề "Chăm sóc" (R35; trang không có nút quay lại, viên nằm trong hàng tiêu đề): vừa một dòng với viên một chữ số ở 375 px, nhưng với viên ba chữ số thì xuống hai dòng ở cả 375 và 390 px (phần đầu trang 49 → 90 px); hai chữ số chưa đo. Plan D chọn: chữ ngắn hơn, hoặc cho các hàng đó dùng dạng ngắn của viên (`short`).
- Nhánh sau plan này: 14 commit trên `549e215`; `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`.

---

### Task 1: Chỗ của viên trong phần đầu trang (spec R29, R30)

**Files:**

- Modify: `components/ui/PageHeader.tsx`
- Test: `components/ui/pageheader.test.tsx`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `PageHeaderView({ …, pill })` với `pill?: ComponentType<{ short?: boolean }>`. Chưa nơi nào đưa `pill` vào: app chạy y như cuối plan C2 cho tới Task 2.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `10`; tsc sạch; Test Files 246 passed (246), Tests 2604 passed (2604).

Run: `git branch --show-current && git log --oneline 549e215..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `10` (sáu commit của plan C1 và bốn của plan C2); `tsc --noEmit` không in lỗi; `Test Files  246 passed (246)`, `Tests  2604 passed (2604)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 1 tệp "Applied … cleanly").

Một khối test mới trong `pageheader.test.tsx`, dùng một component giả in "pill:full" hoặc "pill:short" để thấy viên rơi vào đâu và ở dạng nào: có nút quay lại thì viên nằm cuối hàng của nút đó, dạng đầy đủ, và hàng tiêu đề giữ nguyên; không có nút quay lại thì viên nằm cuối hàng tiêu đề, dạng đầy đủ; nếu hàng tiêu đề có nút thì viên ở dạng ngắn, ngay trước nút, trong một nhóm `gap-2` (8 px); viên không tạo hàng riêng; thanh thu gọn không có viên (test cuối này là test canh: xanh cả trước lẫn sau). Các test sẵn có của `PageHeaderView` không bị sửa: không có `pill` thì phần đầu trang vẽ như cũ.

```diff
diff --git a/components/ui/pageheader.test.tsx b/components/ui/pageheader.test.tsx
index ca38290..7e4f2e5 100644
--- a/components/ui/pageheader.test.tsx
+++ b/components/ui/pageheader.test.tsx
@@ -77,2 +77,70 @@ describe("PageHeaderView", () => {
 
+  // Spec 2026-12-24 (lần 2) R29 and R30: the pill "n mục chờ đồng bộ" sits in
+  // the head of the page. The stub shows where it lands and in which form.
+  describe("with a pending pill", () => {
+    const Pill = ({ short }: { short?: boolean }) => (
+      <p>pill:{short ? "short" : "full"}</p>
+    );
+    const BACK = { href: "/", label: "Hôm nay" };
+    const ACTION = <button type="button">Thêm</button>;
+    const view = (props: Partial<Parameters<typeof PageHeaderView>[0]>) =>
+      renderToStaticMarkup(
+        <PageHeaderView
+          title="Nhật ký"
+          compact={false}
+          pill={Pill}
+          {...props}
+        />,
+      );
+
+    // R29.
+    it("with a back button: on that button's row, at its right end, centred", () => {
+      for (const html of [
+        view({ back: BACK }),
+        view({ back: BACK, action: ACTION }),
+      ]) {
+        expect(html).toMatch(
+          /<header[^>]*><div class="flex items-center justify-between gap-3"><a [^>]*href="\/"[^>]*>.*?Hôm nay<\/a><p>pill:full<\/p><\/div><div class="flex items-end/,
+        );
+        expect(html.match(/pill:/g)).toHaveLength(1);
+      }
+      // The title row is as it was: its button alone after the title.
+      expect(view({ back: BACK, action: ACTION })).toContain(
+        '>Nhật ký</h1><button type="button">Thêm</button></div>',
+      );
+    });
+
+    // R30.
+    it("without a back button: at the right end of the title row, in full", () => {
+      const html = view({});
+      expect(html).toContain(
+        '>Nhật ký</h1><div class="flex shrink-0 items-center gap-2"><p>pill:full</p></div></div>',
+      );
+      expect(html.match(/pill:/g)).toHaveLength(1);
+    });
+
+    it("without a back button, beside the title row's button: short, 8 px to its left", () => {
+      const html = view({ action: ACTION });
+      expect(html).toContain(
+        '>Nhật ký</h1><div class="flex shrink-0 items-center gap-2"><p>pill:short</p><button type="button">Thêm</button></div></div>',
+      );
+      expect(html.match(/pill:/g)).toHaveLength(1);
+    });
+
+    it("takes no row of its own: the subtitle, or the end of the header, follows the title row", () => {
+      expect(view({ subtitle: "Bun · 3 tháng" })).toContain(
+        '<p>pill:full</p></div></div><p class="px-1 text-[15px] leading-5 text-muted">Bun · 3 tháng</p></header>',
+      );
+      for (const props of [{}, { action: ACTION }, { back: BACK }])
+        expect(view(props).endsWith("</div></header>")).toBe(true);
+    });
+
+    it("is not in the compact bar", () => {
+      const html = renderToStaticMarkup(
+        <PageHeaderView title="Nhật ký" compact pill={Pill} />,
+      );
+      expect(html.slice(0, html.indexOf("<header"))).not.toContain("pill:");
+    });
+  });
+
   it("keeps the compact bar below the old z-20 sheets", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: bốn dòng × đúng bốn tên ở dưới, Test Files 1 failed (1), Tests 4 failed | 9 passed (13). Commit 5fa28f3.

Run: `bunx vitest run components/ui/pageheader.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bốn dòng `×` ("with a back button: on that button's row, at its right end, centred", "without a back button: at the right end of the title row, in full", "without a back button, beside the title row's button: short, 8 px to its left", "takes no row of its own: …"), `Test Files  1 failed (1)`, `Tests  4 failed | 9 passed (13)`.

```bash
git add components/ui/pageheader.test.tsx
git commit -m "test(ui): PageHeaderView holds a pending pill in its back row or its title row" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Thêm chỗ cho viên vào `PageHeaderView` (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (1 tệp).

Nút quay lại được bọc trong một hàng `flex items-center justify-between gap-3` (lớp `self-start` của nút không còn cần), và `pill` được vẽ ở cuối hàng đó. Không có nút quay lại: `pill` và nút của hàng tiêu đề (`action`) nằm trong một nhóm `flex shrink-0 items-center gap-2` ở cuối hàng tiêu đề; `pill` nhận `short` khi có `action`. Có nút quay lại thì hàng tiêu đề như cũ. Không có `pill` thì hàng tiêu đề như cũ.

```diff
diff --git a/components/ui/PageHeader.tsx b/components/ui/PageHeader.tsx
index 5dd4ef7..2af41cc 100644
--- a/components/ui/PageHeader.tsx
+++ b/components/ui/PageHeader.tsx
@@ -3,3 +3,3 @@
 import Link from "next/link";
-import type { ReactNode } from "react";
+import type { ComponentType, ReactNode } from "react";
 import { useScrolledPast } from "@/lib/hooks/useScrolledPast";
@@ -20,2 +20,7 @@ type HeaderProps = {
 
+// Spec 2026-12-24 (lần 2) R29 and R30: `pill` draws "n mục chờ đồng bộ" in
+// the head of the page, where it takes no row of its own. With a back button
+// it is at the right end of that button's row. Without one it is at the right
+// end of the title row; beside a button of that row it is `short` (the clock
+// and the number), 8 px to the button's left.
 export function PageHeaderView({
@@ -26,3 +31,7 @@ export function PageHeaderView({
   compact,
-}: HeaderProps & { compact: boolean }) {
+  pill: Pill,
+}: HeaderProps & {
+  compact: boolean;
+  pill?: ComponentType<{ short?: boolean }>;
+}) {
   return (
@@ -40,9 +49,12 @@ export function PageHeaderView({
         {back && (
-          <Link
-            href={back.href}
-            className="glass inline-flex min-h-11 items-center gap-0.5 self-start rounded-full pr-3.5 pl-2 text-base font-medium text-accent-text"
-          >
-            <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
-            {back.label}
-          </Link>
+          <div className="flex items-center justify-between gap-3">
+            <Link
+              href={back.href}
+              className="glass inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3.5 pl-2 text-base font-medium text-accent-text"
+            >
+              <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
+              {back.label}
+            </Link>
+            {Pill && <Pill />}
+          </div>
         )}
@@ -52,3 +64,10 @@ export function PageHeaderView({
           </h1>
-          {action}
+          {Pill && !back ? (
+            <div className="flex shrink-0 items-center gap-2">
+              <Pill short={Boolean(action)} />
+              {action}
+            </div>
+          ) : (
+            action
+          )}
         </div>
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 2 passed (2), Tests 16 passed (16), tsc sạch. Commit 46058c8.

Run: `bunx vitest run components/ui/pageheader.test.tsx components/sync/syncslot.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  2 passed (2)`, `Tests  16 passed (16)`, `tsc --noEmit` không in lỗi. (`syncslot.test.tsx` chưa đổi: `PageHeader` vẫn vẽ thanh cũ dưới phần đầu trang.)

```bash
git add components/ui/PageHeader.tsx
git commit -m "feat(ui): PageHeaderView holds a pending pill in its back row or its title row" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Tách viên và câu đỏ; đặt viên trên Hôm nay và trong `PageHeader` (spec R28, R88)

**Files:**

- Modify: `components/sync/SyncBar.tsx`, `components/sync/SyncSlot.tsx`, `components/home/HomeFrame.tsx`, `components/home/HomeScreen.tsx`, `components/ui/PageHeader.tsx`
- Test: `components/home/alerts.test.tsx`, `components/sync/syncslot.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: `PageHeaderView` với prop `pill` (Task 1); `HomeFrame` (plan C1).
- Produces: `SyncPillView`, `SyncPill`, `SyncNoticeView`, `SyncNotice`; `SyncPillSlot`, `SyncNoticeSlot`; `HomeFrame` với prop `pill`.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (3 tệp).

`alerts.test.tsx`: khối `SyncBarView` thành hai khối. `SyncPillView`: viên kính có đồng hồ, `role="status"`, `aria-label` `{n} mục chờ đồng bộ`, `print:hidden`, không co và không xuống dòng (`shrink-0`, `whitespace-nowrap`), không còn tự đặt mình trong cột (`self-start`); dạng ngắn chỉ in con số; 120 in đủ ở cả hai dạng (R88); 0 thì không vẽ gì. `SyncNoticeView`: câu đỏ như cũ. `syncslot.test.tsx` được viết lại: hai slot vẽ đúng thứ của mình cho người đang đăng nhập và không vẽ gì ngoài provider; `PageHeader` đưa viên vào phần đầu trang (đầy đủ cạnh nút quay lại, ngắn cạnh nút của hàng tiêu đề), và giữa phần đầu trang với thân trang chỉ còn câu đỏ. `homescreen.test.tsx`: mock của `SyncBar` đổi sang hai tên mới; test đầu kiểm viên nằm trong lớp của header, trong một khối `absolute top-[52px] right-0 flex rounded-full bg-bg` (lớp nền màu trang), còn câu đỏ mở đầu cột. `alerts.test.tsx` còn có một test cho `SyncPill` (hook đếm outbox được thay bằng hai mục giả): nó đếm đúng và giữ dạng ngắn được yêu cầu.

```diff
diff --git a/components/home/alerts.test.tsx b/components/home/alerts.test.tsx
index 27753ee..e93ac02 100644
--- a/components/home/alerts.test.tsx
+++ b/components/home/alerts.test.tsx
@@ -3,3 +3,7 @@ import { renderToStaticMarkup } from "react-dom/server";
 import { describe, expect, it, vi } from "vitest";
-import { SyncBarView } from "@/components/sync/SyncBar";
+import {
+  SyncNoticeView,
+  SyncPill,
+  SyncPillView,
+} from "@/components/sync/SyncBar";
 import { findElements } from "@/components/ui/testTree";
@@ -152,5 +156,7 @@ describe("AlertBanners with the invite", () => {
 
-describe("SyncBarView", () => {
+// Spec 2026-12-24 (lần 2) R28–R30: the pill and the red notice are two
+// pieces. The pill is laid into the head of the page by whoever draws it.
+describe("SyncPillView", () => {
   it("is a small glass pill with a clock, no emoji", () => {
-    const html = renderToStaticMarkup(<SyncBarView count={3} dropped={null} />);
+    const html = renderToStaticMarkup(<SyncPillView count={3} />);
     expect(html).toContain(">3 mục chờ đồng bộ</span>");
@@ -158,13 +164,68 @@ describe("SyncBarView", () => {
     expect(html).toContain("rounded-full");
+    expect(html).toContain("min-h-8");
     expect(html).toContain(`d="${ICON_PATHS.clock}"`);
     expect(html).not.toContain("⏳");
+    expect(html).toMatch(
+      /^<p role="status" aria-label="3 mục chờ đồng bộ" class="[^"]*">/,
+    );
+    expect(html).toContain("print:hidden");
+  });
+
+  it("is never squeezed or wrapped, and no longer places itself in a column", () => {
+    const html = renderToStaticMarkup(<SyncPillView count={3} />);
+    const pill = /<p [^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";
+    expect(pill).toContain("shrink-0");
+    expect(pill).toContain("whitespace-nowrap");
+    expect(pill).not.toContain("self-start");
+  });
+
+  // R30: beside a button of the title row only the clock and the number show;
+  // the name stays whole for a screen reader.
+  it("short: the clock and the number, with the whole name read out", () => {
+    const html = renderToStaticMarkup(<SyncPillView count={3} short />);
+    expect(html).toContain('aria-label="3 mục chờ đồng bộ"');
+    expect(html).toContain(`d="${ICON_PATHS.clock}"`);
+    expect(html).toContain("<span>3</span>");
+    expect(html).not.toContain(">3 mục chờ đồng bộ<");
+  });
+
+  // R88.
+  it("prints a count of a hundred and more in full, in both forms", () => {
+    const full = renderToStaticMarkup(<SyncPillView count={120} />);
+    expect(full).toContain('aria-label="120 mục chờ đồng bộ"');
+    expect(full).toContain("<span>120 mục chờ đồng bộ</span>");
+    expect(full).not.toContain("truncate");
+    const short = renderToStaticMarkup(<SyncPillView count={120} short />);
+    expect(short).toContain('aria-label="120 mục chờ đồng bộ"');
+    expect(short).toContain("<span>120</span>");
   });
 
-  it("shows a refused write, and nothing when all is synced", () => {
-    expect(
-      renderToStaticMarkup(<SyncBarView count={0} dropped="hết quyền" />),
-    ).toContain("Không lưu được: hết quyền.");
-    expect(renderToStaticMarkup(<SyncBarView count={0} dropped={null} />)).toBe(
-      "",
+  it("draws nothing when all is synced", () => {
+    expect(renderToStaticMarkup(<SyncPillView count={0} />)).toBe("");
+    expect(renderToStaticMarkup(<SyncPillView count={0} short />)).toBe("");
+  });
+});
+
+// The real hook reads IndexedDB; here two writes are waiting.
+vi.mock("@/lib/hooks/useOutboxEntries", () => ({
+  useOutboxEntries: () => [{}, {}],
+}));
+
+describe("SyncPill", () => {
+  it("counts the user's queued writes and keeps the form it was asked for", () => {
+    expect(renderToStaticMarkup(<SyncPill userId="u1" />)).toContain(
+      "<span>2 mục chờ đồng bộ</span>",
+    );
+    const short = renderToStaticMarkup(<SyncPill userId="u1" short />);
+    expect(short).toContain('aria-label="2 mục chờ đồng bộ"');
+    expect(short).toContain("<span>2</span>");
+  });
+});
+
+describe("SyncNoticeView", () => {
+  it("shows a refused write in the flow of the page, and nothing otherwise", () => {
+    expect(renderToStaticMarkup(<SyncNoticeView dropped="hết quyền" />)).toBe(
+      '<p role="alert" class="rounded-[16px] bg-danger-soft p-3 text-[15px] text-danger-ink print:hidden">Không lưu được: hết quyền.</p>',
     );
+    expect(renderToStaticMarkup(<SyncNoticeView dropped={null} />)).toBe("");
   });
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index f2edd5a..2da6e80 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -152,3 +152,4 @@ vi.mock("./EpisodeHomeCards", async (importOriginal) => {
 vi.mock("@/components/sync/SyncBar", () => ({
-  SyncBar: ({ userId }: { userId: string }) => <p>sync:{userId}</p>,
+  SyncPill: ({ userId }: { userId: string }) => <p>pill:{userId}</p>,
+  SyncNotice: () => <p>notice</p>,
 }));
@@ -298,3 +299,3 @@ function expectHomeShapes(html: string) {
 describe("HomeScreen", () => {
-  it("while logs load: the scene's block without a picture, header, sync line, then the home shapes", () => {
+  it("while logs load: the scene's block without a picture, header, sync pill and notice, then the home shapes", () => {
     const html = render({
@@ -305,4 +306,14 @@ describe("HomeScreen", () => {
     });
-    expect(html.indexOf("<p>sync:u1</p>")).toBeGreaterThan(
-      html.indexOf("</header>"),
+    // Spec 2026-12-24 (lần 2) R28: the pill floats under the three round
+    // buttons, 16 + 52 = 68 px from the top of the page and at the right
+    // edge of the column, inside the header's layer: it takes no room. It
+    // lies on the picture, so it stands on a backing of the page colour and
+    // reads there as it does on any page. The red notice still opens the
+    // column.
+    expect(html).toContain(
+      '</header><div class="absolute top-[52px] right-0 flex rounded-full bg-bg"><p>pill:u1</p></div></div>',
+    );
+    expect(html.match(/pill:u1/g)).toHaveLength(1);
+    expect(html).toContain(
+      'flex flex-col gap-2.5 print:mt-0"><p>notice</p><div aria-busy="true"',
     );
diff --git a/components/sync/syncslot.test.tsx b/components/sync/syncslot.test.tsx
index 3d4cfd7..f99271d 100644
--- a/components/sync/syncslot.test.tsx
+++ b/components/sync/syncslot.test.tsx
@@ -3,38 +3,66 @@ import { describe, expect, it, vi } from "vitest";
 import { PageHeader } from "@/components/ui/PageHeader";
-import { SyncBarProvider, SyncBarSlot } from "./SyncSlot";
+import { SyncBarProvider, SyncNoticeSlot, SyncPillSlot } from "./SyncSlot";
 
-// The real SyncBar reads the outbox from IndexedDB; a stub shows where it lands.
+// The real pill reads the outbox from IndexedDB and the real notice listens
+// for refused writes; stubs show where each lands and what it was handed.
 vi.mock("@/components/sync/SyncBar", () => ({
-  SyncBar: ({ userId }: { userId: string }) => <p>sync:{userId}</p>,
+  SyncPill: ({ userId, short }: { userId: string; short?: boolean }) => (
+    <p>
+      pill:{userId}:{short ? "short" : "full"}
+    </p>
+  ),
+  SyncNotice: () => <p>notice</p>,
 }));
 
-describe("SyncBarSlot", () => {
-  it("PageHeader draws the sync line right after the header inside the provider", () => {
+// Spec 2026-12-24 (lần 2) R28–R30.
+describe("SyncPillSlot and SyncNoticeSlot", () => {
+  it("draw the pill and the notice for the signed-in user", () => {
     const html = renderToStaticMarkup(
       <SyncBarProvider userId="u1">
-        <PageHeader title="Nhật ký" />
-        <p>body</p>
+        <SyncPillSlot />
+        <SyncPillSlot short />
+        <SyncNoticeSlot />
       </SyncBarProvider>,
     );
-    const header = html.indexOf("</header>");
-    const sync = html.indexOf("<p>sync:u1</p>");
-    expect(header).toBeGreaterThan(-1);
-    expect(sync).toBeGreaterThan(header);
-    expect(sync).toBeLessThan(html.indexOf("<p>body</p>"));
+    expect(html).toBe("<p>pill:u1:full</p><p>pill:u1:short</p><p>notice</p>");
+  });
+
+  it("draw nothing outside the provider (sign-in, offline, install pages)", () => {
+    expect(renderToStaticMarkup(<SyncPillSlot />)).toBe("");
+    expect(renderToStaticMarkup(<SyncNoticeSlot />)).toBe("");
+    const page = renderToStaticMarkup(<PageHeader title="Cài Kim Bun" />);
+    expect(page).not.toContain("pill:");
+    expect(page).not.toContain("notice");
   });
+});
+
+describe("PageHeader inside the provider", () => {
+  const BACK = { href: "/", label: "Hôm nay" };
+  const ACTION = <button type="button">Thêm</button>;
+  const page = (props: Partial<Parameters<typeof PageHeader>[0]>) =>
+    renderToStaticMarkup(
+      <SyncBarProvider userId="u1">
+        <PageHeader title="Nhật ký" {...props} />
+        <p>body</p>
+      </SyncBarProvider>,
+    );
 
-  it("draws nothing outside the provider (sign-in, offline, install pages)", () => {
-    expect(renderToStaticMarkup(<SyncBarSlot />)).toBe("");
-    expect(
-      renderToStaticMarkup(<PageHeader title="Cài Kim Bun" />),
-    ).not.toContain("sync:");
+  // R29 and R30: the pill is in the head of the page, once.
+  it("hands the pill to its head: full beside a back button, short beside a title-row button", () => {
+    expect(page({ back: BACK })).toContain(
+      "Hôm nay</a><p>pill:u1:full</p></div>",
+    );
+    expect(page({})).toContain(
+      '>Nhật ký</h1><div class="flex shrink-0 items-center gap-2"><p>pill:u1:full</p></div>',
+    );
+    expect(page({ action: ACTION })).toContain(
+      '<p>pill:u1:short</p><button type="button">Thêm</button></div>',
+    );
+    for (const props of [{}, { action: ACTION }, { back: BACK }])
+      expect(page(props).match(/pill:u1/g)).toHaveLength(1);
   });
 
-  it("the sync line has no page padding of its own any more", async () => {
-    const { SyncBarView } =
-      await vi.importActual<typeof import("./SyncBar")>("./SyncBar");
-    const html = renderToStaticMarkup(<SyncBarView count={2} dropped={null} />);
-    expect(html).toContain(">2 mục chờ đồng bộ</span>");
-    expect(html).not.toContain("max-w-md");
-    expect(html).not.toContain("pt-4");
+  it("keeps the red notice in the flow: alone between the header and the page's body", () => {
+    for (const props of [{}, { action: ACTION }, { back: BACK }])
+      expect(page(props)).toContain("</header><p>notice</p><p>body</p>");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: Test Files 3 failed (3), Tests 34 failed | 7 passed (41), `34` dòng ×; hai dòng lỗi đúng như dưới (`9 Error: Element type is invalid…`, `1 Error: [vitest] No "SyncBar" export…`). Commit 567c786.

Run: `bunx vitest run components/home/alerts.test.tsx components/sync/syncslot.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "Test Files|^ +Tests "; bunx vitest run components/home/alerts.test.tsx components/sync/syncslot.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -cE "^ +×"`
Expected: `Test Files  3 failed (3)`, `Tests  34 failed | 7 passed (41)`, rồi `34` (số dòng `×`): bảy test của `alerts.test.tsx` (năm của `SyncPillView`, một của `SyncPill`, một của `SyncNoticeView`), bốn của `syncslot.test.tsx`, và cả 23 test của `homescreen.test.tsx`. Tệp cuối đỏ hết vì mock của nó không còn tên `SyncBar` mà mã cũ đang nhập; đó là lý do đúng.

Run: `bunx vitest run components/home/alerts.test.tsx components/sync/syncslot.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^Error:" | cut -c1-70 | sort | uniq -c`
Expected: hai dòng (cắt ở cột 70): `   9 Error: Element type is invalid: expected a string (for built-in compon` và `   1 Error: [vitest] No "SyncBar" export is defined on the "@/components/sy`.

```bash
git add components/home/alerts.test.tsx components/home/homescreen.test.tsx components/sync/syncslot.test.tsx
git commit -m "test(sync): the pending pill sits in the head of the page; the red notice stays in the flow" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Tách thanh, đặt viên (patch 4)**

Kết quả khi thực thi: patch 4 áp sạch (5 tệp).

`SyncBar.tsx`: `SyncPillView({ count, short })` vẽ viên (không vẽ gì khi `count` bằng 0); `SyncPill({ userId, short })` đếm mục của outbox như `SyncBar` cũ; `SyncNoticeView({ dropped })` và `SyncNotice()` giữ nguyên phần câu đỏ với hẹn giờ 6 giây. `SyncSlot.tsx`: `SyncPillSlot({ short })` và `SyncNoticeSlot()`, cả hai không vẽ gì ngoài `SyncBarProvider`. `HomeFrame`: prop `pill`, vẽ trong lớp của header tại `absolute top-[52px] right-0` (lớp header cách đỉnh trang 16 px, nên viên cách đỉnh trang 68 px, ngay dưới ba nút tròn cao 44 px, sát mép phải của cột); nó không nằm trong luồng nên không khối nào dời chỗ. Khối đó có nền màu trang bo tròn (`flex rounded-full bg-bg`) ôm sát viên, và không thấy gì khi không có viên. `HomeScreen`: `pill={<SyncPillSlot />}` và `<SyncNoticeSlot />` ở đầu cột. `PageHeader`: đưa `pill={SyncPillSlot}` cho `PageHeaderView`, và vẽ `<SyncNoticeSlot />` dưới phần đầu trang thay cho `<SyncBarSlot />`.

```diff
diff --git a/components/home/HomeFrame.tsx b/components/home/HomeFrame.tsx
index f17ca23..f304c75 100644
--- a/components/home/HomeFrame.tsx
+++ b/components/home/HomeFrame.tsx
@@ -9,2 +9,7 @@ import type { ReactNode } from "react";
 // (spec R108), so the header and the column go back into the normal flow.
+// R28: `pill` ("n mục chờ đồng bộ") is laid over the scene, under the
+// header's three round buttons: 16 + 52 = 68 px from the top of the page, at
+// the right edge of the column. It takes no room, so no button moves when it
+// comes and goes. It stands on a backing of the page colour: on the bare
+// picture its text would not reach 4.5:1 in Tối and Ban đêm.
 export function HomeFrame({
@@ -12,2 +17,3 @@ export function HomeFrame({
   header,
+  pill,
   children,
@@ -16,2 +22,3 @@ export function HomeFrame({
   header: ReactNode;
+  pill?: ReactNode;
   children: ReactNode;
@@ -21,3 +28,10 @@ export function HomeFrame({
       {scene}
-      <div className="absolute inset-x-4 top-4 z-10 print:static">{header}</div>
+      <div className="absolute inset-x-4 top-4 z-10 print:static">
+        {header}
+        {pill !== undefined && (
+          <div className="absolute top-[52px] right-0 flex rounded-full bg-bg">
+            {pill}
+          </div>
+        )}
+      </div>
       <div className="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-2.5 print:mt-0">
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index 2cf0c62..3373671 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -5,3 +5,3 @@ import { useQuickActions } from "@/components/actions/QuickActions";
 import { LogSheets } from "@/components/history/LogSheets";
-import { SyncBarSlot } from "@/components/sync/SyncSlot";
+import { SyncNoticeSlot, SyncPillSlot } from "@/components/sync/SyncSlot";
 import { ErrorCard } from "@/components/ui/ErrorCard";
@@ -109,4 +109,5 @@ export function HomeScreen({
       header={<HomeHeader name={baby.name} greeting={greeting(period)} />}
+      pill={<SyncPillSlot />}
     >
-      <SyncBarSlot />
+      <SyncNoticeSlot />
 
diff --git a/components/sync/SyncBar.tsx b/components/sync/SyncBar.tsx
index 5af2f1d..24b5f98 100644
--- a/components/sync/SyncBar.tsx
+++ b/components/sync/SyncBar.tsx
@@ -9,30 +9,26 @@ const NOTICE_MS = 6000;
 
-export function SyncBarView({
+// Spec 2026-12-24 (lần 2) R28–R30: what used to be one bar is two pieces. The
+// pill "n mục chờ đồng bộ" is laid into the head of the page by whoever draws
+// it (HomeFrame, PageHeader) and takes no room, so nothing moves when it
+// comes and goes. The red notice of a refused write stays in the flow.
+// `short` draws the clock and the number only, for a title row that also
+// holds a button; the name is always read out whole (R30, R88).
+export function SyncPillView({
   count,
-  dropped,
+  short = false,
 }: {
   count: number;
-  dropped: string | null;
+  short?: boolean;
 }) {
-  if (count === 0 && !dropped) return null;
+  if (count === 0) return null;
+  const name = `${count} mục chờ đồng bộ`;
   return (
-    <div className="flex flex-col gap-2 print:hidden">
-      {count > 0 && (
-        <p
-          role="status"
-          className="glass inline-flex min-h-8 items-center gap-1.5 self-start rounded-full px-3 text-[13px] font-medium text-ink"
-        >
-          <Icon name="clock" size={14} className="text-muted" />
-          <span>{count} mục chờ đồng bộ</span>
-        </p>
-      )}
-      {dropped && (
-        <p
-          role="alert"
-          className="rounded-[16px] bg-danger-soft p-3 text-[15px] text-danger-ink"
-        >
-          Không lưu được: {dropped}.
-        </p>
-      )}
-    </div>
+    <p
+      role="status"
+      aria-label={name}
+      className="glass inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium whitespace-nowrap text-ink tabular-nums print:hidden"
+    >
+      <Icon name="clock" size={14} className="text-muted" />
+      <span>{short ? count : name}</span>
+    </p>
   );
@@ -40,4 +36,26 @@ export function SyncBarView({
 
-export function SyncBar({ userId }: { userId: string }) {
+export function SyncPill({
+  userId,
+  short,
+}: {
+  userId: string;
+  short?: boolean;
+}) {
   const count = useOutboxEntries(userId).length;
+  return <SyncPillView count={count} short={short} />;
+}
+
+export function SyncNoticeView({ dropped }: { dropped: string | null }) {
+  if (!dropped) return null;
+  return (
+    <p
+      role="alert"
+      className="rounded-[16px] bg-danger-soft p-3 text-[15px] text-danger-ink print:hidden"
+    >
+      Không lưu được: {dropped}.
+    </p>
+  );
+}
+
+export function SyncNotice() {
   const [dropped, setDropped] = useState<string | null>(null);
@@ -57,3 +75,3 @@ export function SyncBar({ userId }: { userId: string }) {
 
-  return <SyncBarView count={count} dropped={dropped} />;
+  return <SyncNoticeView dropped={dropped} />;
 }
diff --git a/components/sync/SyncSlot.tsx b/components/sync/SyncSlot.tsx
index 5776ae5..d55487a 100644
--- a/components/sync/SyncSlot.tsx
+++ b/components/sync/SyncSlot.tsx
@@ -3,5 +3,6 @@
 import { createContext, useContext, type ReactNode } from "react";
-import { SyncBar } from "./SyncBar";
+import { SyncNotice, SyncPill } from "./SyncBar";
 
-// Spec §7.1 step 3: AuthGate owns the outbox user; each page header shows the line under itself.
+// Spec §7.1 step 3: AuthGate owns the outbox user; each page shows the pill
+// in its head and the red notice under it (spec 2026-12-24 lần 2, R28–R30).
 const SyncUser = createContext<string | null>(null);
@@ -18,5 +19,12 @@ export function SyncBarProvider({
 
-export function SyncBarSlot() {
+// The pill "n mục chờ đồng bộ"; `short` leaves the clock and the number.
+export function SyncPillSlot({ short }: { short?: boolean }) {
   const userId = useContext(SyncUser);
-  return userId ? <SyncBar userId={userId} /> : null;
+  return userId ? <SyncPill userId={userId} short={short} /> : null;
+}
+
+// The red notice of a refused write.
+export function SyncNoticeSlot() {
+  const userId = useContext(SyncUser);
+  return userId ? <SyncNotice /> : null;
 }
diff --git a/components/ui/PageHeader.tsx b/components/ui/PageHeader.tsx
index 2af41cc..a0231f6 100644
--- a/components/ui/PageHeader.tsx
+++ b/components/ui/PageHeader.tsx
@@ -6,3 +6,3 @@ import { useScrolledPast } from "@/lib/hooks/useScrolledPast";
 import { cx } from "@/lib/ui/cx";
-import { SyncBarSlot } from "@/components/sync/SyncSlot";
+import { SyncNoticeSlot, SyncPillSlot } from "@/components/sync/SyncSlot";
 import { Icon } from "./Icon";
@@ -85,4 +85,4 @@ export function PageHeader(props: HeaderProps) {
     <>
-      <PageHeaderView {...props} compact={compact} />
-      <SyncBarSlot />
+      <PageHeaderView {...props} compact={compact} pill={SyncPillSlot} />
+      <SyncNoticeSlot />
     </>
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 4 passed (4), Tests 54 passed (54), tsc sạch. Commit 7763ef3.

Run: `bunx vitest run components/home/alerts.test.tsx components/sync/syncslot.test.tsx components/home/homescreen.test.tsx components/ui/pageheader.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  4 passed (4)`, `Tests  54 passed (54)`, `tsc --noEmit` không in lỗi.

```bash
git add components/home/HomeFrame.tsx components/home/HomeScreen.tsx components/sync/SyncBar.tsx components/sync/SyncSlot.tsx components/ui/PageHeader.tsx
git commit -m "feat(sync): the pending pill sits in the head of the page and takes no room" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan C3**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2615 passed (2615); `14`; `0`. Thêm ngoài plan: cả 74 tệp đã đổi so với `549e215` giống từng tệp với đầu nhánh dựng thử của plan; `git diff --stat 549e215 HEAD` in `74 files changed, 969 insertions(+), 396 deletions(-)`. Thực thi ngày 2026-12-25, người dùng bảo "Chạy plan C3"; chưa push, chưa đụng `main`, chưa nhìn trên trình duyệt.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "; git log --oneline 549e215..HEAD | wc -l; grep -rnE "SyncBarSlot|SyncBarView|<SyncBar " app components lib | wc -l`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2615 passed (2615)`; `14` (mười bốn commit trên `549e215`); `0` (không còn chỗ nào nhắc tới `SyncBarSlot`, `SyncBarView` hay `<SyncBar `).

Sau plan này mã của mốc C đã đủ. Chưa nhìn trên trình duyệt: plan C4 đo và nhìn, rồi hỏi người dùng. Không push (xem Ghi chú khi thực thi).
