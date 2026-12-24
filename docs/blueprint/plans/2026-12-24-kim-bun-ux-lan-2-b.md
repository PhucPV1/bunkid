# Kim Bun — UX lần 2, plan B: đồng hồ đang chạy có chữ ("21p 30s") trên thẻ trạng thái và trên thanh tab Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-24

**Goal:** Đồng hồ đang chạy trên thẻ trạng thái của Hôm nay và trên ô đồng hồ của thanh tab ghi "21p 30s" ("45s" khi chưa đủ một phút, "1g 05p" từ một giờ) thay cho "21:30", để ba mẹ không đọc nhầm thành giờ trong ngày; dòng dưới của ô trên thanh tab ghi tên việc ("Ngủ", "Bú trái") thay cho "Hôm nay".

**Architecture:** Luật là ba hàm thuần trong `lib/rules/hero.ts`: `clockParts` cắt thời lượng thành một hoặc hai phần (số và chữ đơn vị), `formatClock` nối các phần thành chuỗi, `clockSpoken` đọc cùng các phần bằng chữ đầy đủ cho trình đọc màn hình. `StatusCard` vẽ từng phần (số 40 px, chữ đơn vị 22 px); ô `TimerTab` của `TabBar` in `formatClock`, `timerLabel` và `aria-label` mới. `formatTabClock` bị xóa. `timerLabel`, `runningLabel`, `TimerRow`, `LongTimerBanner` và dòng "(đang chạy)" không đổi.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, hiện bằng `main` @ `202854f` (đã có mốc A). Baseline: `Test Files  246 passed (246)`, `Tests  2590 passed (2590)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1 | A (§5.1), phần thuốc | Thuốc hạ sốt nhận theo tên; cảnh báo liều ngay trên nút "Lưu". Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md` |
| A2 | A (§5.1), phần triệu chứng | Hai lỗi của trang triệu chứng hiện tại. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a2.md` |
| B | B (§5.2) | Đồng hồ đang chạy có chữ trên thẻ trạng thái và trên thanh tab; nhìn trên trình duyệt; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md` |
| C–F | C, D, E, F | Hôm nay; tab Chăm sóc; kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `202854f`), đã áp đúng bốn patch của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác. Các số đo trình duyệt (Task 3, Step 3 và Step 4) lấy trong khung Browser của app Claude (Claude in Chrome không nối được; người dùng chọn khung đó trên thẻ câu hỏi), trên đúng mã cuối của plan, theme `night`; nhìn thêm một lần ở theme `lavender`.
- **Next.js.** Bốn patch không đụng API nào của Next. Trang fixture ở Task 3 là một `page.tsx` có `"use client"` và một default export, không dùng `params` hay `searchParams`; hướng dẫn liên quan (đã đọc khi viết plan): `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- File plan này chưa commit: `git status` thấy nó là untracked. Chỉ commit nó khi người dùng đồng ý (Task 3, Step 6).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở Task 3, Step 6. `main` được triển khai tự động khi có push.
- **Trình duyệt (Task 3).** Mặc định dùng Claude in Chrome; nếu không nối được thì hỏi người dùng một câu trước khi dùng khung Browser của app (nên hỏi ngay đầu Task 3). Trang fixture không cần đăng nhập và không đọc, không ghi dữ liệu nào. Không bấm giờ, không dừng đồng hồ, không bấm "Lưu" trên các trang thật: dev server nói chuyện với cơ sở dữ liệu thật của gia đình. Cổng dev đã dùng trước đó có thể còn service worker giữ CSS cũ: gỡ đăng ký service worker và xóa cache của trang trước khi nhìn.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R12, R13 (nửa thẻ trạng thái của test T6) |
| Task 2 | R10, R11, R14, R15; test T5, T6 |
| Task 3 | R16; kiểm cuối của mốc B (kiểu, toàn bộ test, build); phần của T20 cho thẻ trạng thái và ô đồng hồ trên thanh tab (375 px và 390 px); chuẩn bị M4 và hỏi người dùng trước khi lên `main` |
| Đã xong ở plan A1, A2 | R1–R8, R80; T1–T4 |
| Không ở mốc B | R17–R78, R81–R90; T7–T19, T21; phần còn lại của T20; M2, M3, M5–M9: các plan C–F. M4 (và M1 của mốc A) do người dùng làm trên iPhone sau khi triển khai, và được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R12 không nói khoảng cách giữa số và chữ đơn vị | Chữ đơn vị cách số đứng trước 1 px. Giữa hai phần ("21p" và "30s") là một dấu cách thật, nằm trong chữ đơn vị nên chỉ rộng 4 px, cộng lề phải 2 px: tổng 6 px | Đúng khoảng cách của khung 2A người dùng chọn (1 px và 6 px); chữ của thẻ vẫn đọc ra là "21p 30s" | gap filled — assistant |
| R12: chữ đơn vị 22 px, không nói chiều cao dòng | Chữ đơn vị có `leading-none` | Đo trên trình duyệt: thiếu nó thì dòng đồng hồ cao 50,5 px thay vì 44 px và thẻ cao 209,5 px thay vì 203 px (con số R27 dùng cho `HomeSkeleton`) | gap filled — assistant |
| R15: câu đọc `{phút} phút {giây} giây`, `{giờ} giờ {phút} phút` | Số trong câu đọc không có số 0 đứng đầu: "5 phút 7 giây", "1 giờ 5 phút", "1 giờ 0 phút" | R15 không ghi "hai chữ số" như R10; trình đọc màn hình đọc "07" thành "không bảy" | gap filled — assistant |
| R14 không nói bề rộng của ô đồng hồ | Giữ phần chia `flex-[2.2]` hiện có; ô tự rộng ra theo chữ, như hôm nay. Hệ quả đo được ở 375 px: khi đồng hồ có hai chữ số phút ("10p 00s" tới "59p 59s", rộng 67,6 px) ô rộng 117,6 px thay vì 110,4 px, và ba tab còn lại mỗi tab hẹp đi 2,4 px (còn 47,8 px). Tức là trên máy rộng 375 px thanh tab nhích một lần khi đồng hồ sang phút thứ 10 và nhích lại khi tròn 1 giờ. Ở 390 px chỉ chênh 0,8 px; từ 414 px, tính ra chứ chưa đo, không chênh. Hôm nay việc này chỉ xảy ra từ 10 giờ ("10g 30p") | Không chữ nào bị cắt hay đè; trong khoảng phút ba tab kia còn 47,8 px, vẫn trên 44 px. Muốn ô không đổi bề rộng trong khoảng phút thì đổi `flex-[2.2]` thành `flex-[2.5]` (một dòng mã, một dòng test); khi đó, tính ra chứ chưa đo, ở 375 px ba tab kia hẹp hơn hôm nay 2,7 px mỗi khi có đồng hồ | gap filled — assistant; người dùng xem ở bước duyệt plan |
| §3.2: vùng bấm tối thiểu 44 px | Không sửa một chỗ có sẵn: đồng hồ chạy quá 100 giờ ("100g 00p", rộng 80 px) làm ô rộng 130 px, và ba tab kia còn 43,7 px ở 375 px (48,7 px ở 390 px) | Có từ trước plan này: chuỗi "100g 00p" và phần chia của ô đều không đổi. Đồng hồ chạy hơn bốn ngày là đồng hồ bị quên, đã có băng nhắc và nút "Quên dừng?". Chữ vẫn không bị cắt | không sửa ở plan này — assistant; báo người dùng ở Task 3, Step 6 |
| T20: đo ở 7 theme | Phần của mốc B mới được nhìn ở hai theme (`night`, `lavender`), trên trang fixture | Plan này không thêm màu hay token nào: số và chữ đơn vị vẫn là `ink` trên đúng các nền cũ, nên tương phản không đổi. Theo R31, trang fixture của mốc C vẽ lại thẻ ở trạng thái đang ngủ; ô thanh tab thì không có lần nhìn nào khác ngoài M4 của người dùng | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** nhánh và baseline (xem trên), tức mọi thứ plan A1, A2 đã đưa lên `main`. Đã có sẵn: `timerLabel`, `runningLabel` (`lib/rules/hero.ts`); `formatVnTime` (`lib/rules/time.ts`); `PendingMark`; `StatusCardView` (`components/home/StatusCard.tsx`) và `TabBarView` (`components/nav/TabBar.tsx`) với các prop hiện có; `useNow`.

**Produces:**

- `lib/rules/hero.ts`: `type ClockPart = { value: string; unit: "g" | "p" | "s" }`, `clockParts(ms: number): ClockPart[]`, `formatClock(ms: number): string` (dạng mới của R10), `clockSpoken(ms: number): string`. `formatTabClock` không còn.
- Prop của `StatusCardView` và `TabBarView` không đổi. Thẻ trạng thái đang chạy, không có dòng Vitamin D, vẫn cao 203 px (plan C dùng con số này cho `HomeSkeleton`, R27).
- Chữ "timer" trong `aria-label` của ô thanh tab đã thành "đồng hồ" (R15); các chữ "timer" khác là việc của plan D (R45).
- Cho plan cuối (R90): vài bước cũ của `docs/device-checklist.md` còn tả đồng hồ dạng "m:ss", dòng "{tên người bấm} · từ HH:mm" và chữ "Hôm nay" dưới đồng hồ của ô thanh tab. Plan này không sửa tài liệu đó, và R90 chưa nói tới ba chỗ này.
- Nhánh sau plan này: 4 commit trên `202854f`; `Test Files  246 passed (246)`, `Tests  2595 passed (2595)`.

---

### Task 1: Đồng hồ có chữ trên thẻ trạng thái (spec R12, R13)

**Files:**

- Modify: `lib/rules/hero.ts`, `components/home/StatusCard.tsx`
- Test: `lib/rules/hero.test.ts`, `components/home/statuscard.test.tsx`

**Interfaces:**

- Consumes: `runningLabel`, `formatVnTime`, `PendingMark` (đã có).
- Produces: `type ClockPart = { value: string; unit: "g" | "p" | "s" }`; `clockParts(ms: number): ClockPart[]`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: feat/kim-bun-ux-lan-2; `git diff --stat` không in gì; tsc sạch; Test Files 246 passed (246), Tests 2590 passed (2590).

Run: `git branch --show-current && git diff --stat 202854f HEAD -- app components lib | tail -1; bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; lệnh `git diff --stat` không in gì (mã chưa đổi kể từ `202854f`); `tsc --noEmit` không in lỗi; `Test Files  246 passed (246)`, `Tests  2590 passed (2590)`. Khác đi thì dừng và hỏi: bốn patch được sinh trên đúng commit đó. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 2 tệp "Applied … cleanly").

Test "overdue and awake keep their 32/38 semibold line" là test canh: hai trạng thái "Trễ cữ bú" và "Đang thức" không được đổi; nó phải xanh cả trước lẫn sau khi sửa mã.

```diff
diff --git a/components/home/statuscard.test.tsx b/components/home/statuscard.test.tsx
index 2c90a6f..8206e54 100644
--- a/components/home/statuscard.test.tsx
+++ b/components/home/statuscard.test.tsx
@@ -59,2 +59,7 @@ const AWAKE: HeroState<LogRow> = {
 };
+// Spec 2026-12-24 (lần 2) R12: the running clock, and a unit letter in it.
+const CLOCK =
+  "text-[40px] leading-[44px] font-bold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
+const unit = (text: string) =>
+  `<span class="mr-0.5 ml-px text-[22px] leading-none font-semibold">${text}</span>`;
 // The class of the element whose whole content is `text`.
@@ -90,13 +95,36 @@ describe("StatusCardView", () => {
     expect(out).toContain(">Đang ngủ</span>");
-    expect(out).toContain(">30:00</span>");
-    expect(classOf(out, "30:00")).toContain("text-[40px] leading-[44px]");
+    // Spec 2026-12-24 (lần 2) R12: "30p 00s", the digits 40/44 bold and the
+    // unit letters 22 px; the space between the two parts is the letter's.
+    expect(out).toContain(
+      `<span class="${CLOCK}">30${unit("p ")}00${unit("s")}</span>`,
+    );
     expect(out).toContain(">Mẹ</span>");
-    expect(out).toContain("· từ 11:30");
+    // R13.
+    expect(out).toContain('<span class="shrink-0">bấm lúc 11:30</span>');
+    expect(out).not.toContain("· từ");
   });
 
-  it("the clock is 40/44 up to five characters, 32/38 beyond", () => {
-    const long = html(
-      props(running({ started_at: "2026-11-14T03:57:55.000Z" })),
+  // Spec 2026-12-24 (lần 2) R12: one size at every length. The rule that drew
+  // a clock of more than five characters at 32/38 is gone.
+  it("the clock keeps 40/44 under a minute, past one hour and past a hundred", () => {
+    const card = (started_at: string) => html(props(running({ started_at })));
+    expect(card("2026-11-14T04:59:15.000Z")).toContain(
+      `<span class="${CLOCK}">45${unit("s")}</span>`,
+    );
+    const hour = card("2026-11-14T03:57:55.000Z");
+    expect(hour).toContain(
+      `<span class="${CLOCK}">1${unit("g ")}02${unit("p")}</span>`,
     );
-    expect(classOf(long, "1:02:05")).toContain("text-[32px] leading-[38px]");
+    expect(hour).not.toContain("text-[32px]");
+    expect(card("2026-11-10T01:00:00.000Z")).toContain(
+      `<span class="${CLOCK}">100${unit("g ")}00${unit("p")}</span>`,
+    );
+  });
+
+  // Guard for R12: only the running clock changes.
+  it("overdue and awake keep their 32/38 semibold line", () => {
+    const BIG_32 =
+      "text-[32px] leading-[38px] font-semibold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
+    expect(classOf(html(props(OVERDUE)), "30 phút")).toBe(BIG_32);
+    expect(classOf(html(props(AWAKE)), "1 giờ 59 phút")).toBe(BIG_32);
   });
diff --git a/lib/rules/hero.test.ts b/lib/rules/hero.test.ts
index ff55a76..b34e6d5 100644
--- a/lib/rules/hero.test.ts
+++ b/lib/rules/hero.test.ts
@@ -3,2 +3,3 @@ import type { LogLike } from "./describeLog";
 import {
+  clockParts,
   formatClock,
@@ -139,2 +140,33 @@ describe("hero text helpers", () => {
 
+  // Spec 2026-12-24 (lần 2) R10: the parts of a running clock.
+  it("clockParts: seconds alone, then minutes and seconds, then hours and minutes", () => {
+    expect(clockParts(7_000)).toEqual([{ value: "7", unit: "s" }]);
+    expect(clockParts(59_999)).toEqual([{ value: "59", unit: "s" }]);
+    expect(clockParts(60_000)).toEqual([
+      { value: "1", unit: "p" },
+      { value: "00", unit: "s" },
+    ]);
+    expect(clockParts(307_000)).toEqual([
+      { value: "5", unit: "p" },
+      { value: "07", unit: "s" },
+    ]);
+    expect(clockParts(3_599_999)).toEqual([
+      { value: "59", unit: "p" },
+      { value: "59", unit: "s" },
+    ]);
+    expect(clockParts(3_600_000)).toEqual([
+      { value: "1", unit: "g" },
+      { value: "00", unit: "p" },
+    ]);
+    expect(clockParts(3_959_999)).toEqual([
+      { value: "1", unit: "g" },
+      { value: "05", unit: "p" },
+    ]);
+    expect(clockParts(360_000_000)).toEqual([
+      { value: "100", unit: "g" },
+      { value: "00", unit: "p" },
+    ]);
+    expect(clockParts(-5_000)).toEqual([{ value: "0", unit: "s" }]);
+  });
+
   it("formatClock shows M:SS, then H:MM:SS from one hour", () => {
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: ba dòng × (clockParts: seconds alone…; running: the art icon on its tint with a ring…; the clock keeps 40/44 under a minute…), TypeError: clockParts is not a function, Test Files 2 failed (2), Tests 3 failed | 28 passed (31). Test canh: Test Files 1 passed (1), Tests 1 passed | 14 skipped (15). Commit 0356b56.

Run: `bunx vitest run lib/rules/hero.test.ts components/home/statuscard.test.tsx 2>&1 | grep -E "^ +×|TypeError|Test Files|^ +Tests "`
Expected: ba dòng `×` ("clockParts: seconds alone, …", "running: the art icon on its tint with a ring, …", "the clock keeps 40/44 under a minute, …"), một dòng `TypeError: clockParts is not a function`, `Test Files  2 failed (2)`, `Tests  3 failed | 28 passed (31)`.

Run: `bunx vitest run components/home/statuscard.test.tsx -t "overdue and awake keep" 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  1 passed | 14 skipped (15)`: test canh xanh trên mã chưa sửa.

```bash
git add components/home/statuscard.test.tsx lib/rules/hero.test.ts
git commit -m "test(home): the running clock in unit letters on the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Vẽ đồng hồ bằng số và chữ đơn vị, đổi dòng phụ (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (`git apply`: 2 tệp "Applied … cleanly").

`clockParts` (trong `lib/rules/hero.ts`, ngay trên `formatClock`) trả một phần khi chưa đủ một phút (`45` + `s`), hai phần từ một phút (`21` + `p`, `30` + `s`) và từ một giờ (`1` + `g`, `05` + `p`); phần sau luôn hai chữ số; số âm thành `0` + `s`. `formatClock` và `formatTabClock` chưa đổi ở task này, nên ô trên thanh tab vẫn như cũ cho tới Task 2. `StatusCard` vẽ từng phần: số ở cỡ 40/44 đậm 700, chữ đơn vị trong một `span` 22 px đậm 600. Dấu cách giữa hai phần nằm trong `span` của chữ đơn vị đứng trước, nên nó hẹp theo cỡ 22 px và chữ của cả dòng vẫn là "21p 30s". Luật thu đồng hồ dài về 32 px bị bỏ; `font-semibold` chuyển từ hằng `BIG` sang `BIG_32`, nên chuỗi lớp của hai trạng thái "Trễ cữ bú" và "Đang thức" giữ nguyên từng ký tự. Dòng phụ đổi "· từ 11:30" thành "bấm lúc 11:30"; tên người vẫn là một `span` riêng, bị cắt bằng "…" khi dài, như hiện tại.

```diff
diff --git a/components/home/StatusCard.tsx b/components/home/StatusCard.tsx
index 9141e68..5a9eacc 100644
--- a/components/home/StatusCard.tsx
+++ b/components/home/StatusCard.tsx
@@ -1,2 +1,2 @@
-import type { ReactNode } from "react";
+import { Fragment, type ReactNode } from "react";
 import { PendingMark } from "@/components/sync/PendingMark";
@@ -6,3 +6,3 @@ import { Icon } from "@/components/ui/Icon";
 import {
-  formatClock,
+  clockParts,
   formatMinutes,
@@ -20,6 +20,9 @@ const LABEL =
   "min-w-0 flex-1 truncate text-[13px] leading-[18px] font-semibold tracking-[0.04em] uppercase";
-const BIG =
-  "font-semibold tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
-const BIG_40 = "text-[40px] leading-[44px]";
-const BIG_32 = "text-[32px] leading-[38px]";
+const BIG = "tracking-[-0.02em] whitespace-nowrap text-ink tabular-nums";
+// Spec 2026-12-24 (lần 2) R12: the digits of the running clock, and the unit
+// letter after them. leading-none keeps the smaller letter from making the
+// 44 px line taller; the margins are those of the drawing the user chose.
+const BIG_40 = "text-[40px] leading-[44px] font-bold";
+const UNIT = "mr-0.5 ml-px text-[22px] leading-none font-semibold";
+const BIG_32 = "text-[32px] leading-[38px] font-semibold";
 const SUB =
@@ -42,3 +45,3 @@ function stateRow(parts: {
   labelTone: string;
-  big: string;
+  big: ReactNode;
   bigSize: string;
@@ -97,3 +100,3 @@ export function StatusCardView({
     const category = categoryOf(log.type);
-    const clock = formatClock(now.getTime() - Date.parse(log.started_at));
+    const clock = clockParts(now.getTime() - Date.parse(log.started_at));
     row = stateRow({
@@ -103,4 +106,13 @@ export function StatusCardView({
       labelTone: "text-muted",
-      big: clock,
-      bigSize: clock.length > 5 ? BIG_32 : BIG_40,
+      // "21p 30s": the space between two parts is the unit letter's own, so
+      // it is as narrow as the letter (4 px, 6 px with the margin).
+      big: clock.map((part, index) => (
+        <Fragment key={part.unit}>
+          {part.value}
+          <span className={UNIT}>
+            {index < clock.length - 1 ? `${part.unit} ` : part.unit}
+          </span>
+        </Fragment>
+      )),
+      bigSize: BIG_40,
       sub: (
@@ -109,3 +121,3 @@ export function StatusCardView({
           <span className="shrink-0">
-            · từ {formatVnTime(new Date(log.started_at))}
+            bấm lúc {formatVnTime(new Date(log.started_at))}
           </span>
diff --git a/lib/rules/hero.ts b/lib/rules/hero.ts
index 90dcc1f..2310c03 100644
--- a/lib/rules/hero.ts
+++ b/lib/rules/hero.ts
@@ -85,2 +85,22 @@ export function runningLabel(log: { type: string; details: unknown }): string {
 
+// Spec 2026-12-24 (lần 2) R10: a running clock is written with unit letters,
+// so it is never read as a time of day: "45s", "21p 30s", "1g 05p". From one
+// hour the seconds are dropped.
+export type ClockPart = { value: string; unit: "g" | "p" | "s" };
+
+export function clockParts(ms: number): ClockPart[] {
+  const total = Math.max(0, Math.floor(ms / 1000));
+  if (total < 60) return [{ value: String(total), unit: "s" }];
+  const two = (n: number) => String(n).padStart(2, "0");
+  if (total < 3600)
+    return [
+      { value: String(Math.floor(total / 60)), unit: "p" },
+      { value: two(total % 60), unit: "s" },
+    ];
+  return [
+    { value: String(Math.floor(total / 3600)), unit: "g" },
+    { value: two(Math.floor((total % 3600) / 60)), unit: "p" },
+  ];
+}
+
 export function formatClock(ms: number): string {
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 2 passed (2), Tests 31 passed (31), tsc sạch. Commit 6478ab9.

Run: `bunx vitest run lib/rules/hero.test.ts components/home/statuscard.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  2 passed (2)`, `Tests  31 passed (31)`, `tsc --noEmit` không in lỗi.

```bash
git add components/home/StatusCard.tsx lib/rules/hero.ts
git commit -m "feat(home): the running clock reads 21p 30s on the status card" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: `formatClock` có chữ, và ô đồng hồ trên thanh tab (spec R10, R11, R14, R15)

**Files:**

- Modify: `lib/rules/hero.ts`, `components/nav/TabBar.tsx`
- Test: `lib/rules/hero.test.ts`, `components/nav/tabbar.test.tsx`, `components/actions/actionchrome.test.tsx`

**Interfaces:**

- Consumes: `clockParts(ms: number): ClockPart[]` (Task 1); `timerLabel`, `runningLabel` (đã có).
- Produces: `formatClock(ms: number): string` theo R10; `clockSpoken(ms: number): string`; không còn `formatTabClock`.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (`git apply`: 3 tệp "Applied … cleanly").

Trong `actionchrome.test.tsx`, ba câu `not.toContain("đã chạy")` đang canh việc "không có ô đồng hồ" được đổi thành `not.toContain('aria-label="Hôm nay,')`. Sau task này tên của ô không còn chữ "đã chạy", nên câu cũ sẽ luôn đúng và không canh được gì; câu mới bắt được ô đồng hồ cả trước lẫn sau khi sửa mã (ba test chứa chúng nằm trong số test xanh ở Step 2).

```diff
diff --git a/components/actions/actionchrome.test.tsx b/components/actions/actionchrome.test.tsx
index 7cc018e..bcbd761 100644
--- a/components/actions/actionchrome.test.tsx
+++ b/components/actions/actionchrome.test.tsx
@@ -89,3 +89,4 @@ describe("ActionChrome", () => {
     expect(html).toContain(">Hôm nay</a>");
-    expect(html).not.toContain("đã chạy");
+    // The timer tile's name starts with the tab's name and a comma.
+    expect(html).not.toContain('aria-label="Hôm nay,');
   });
@@ -101,3 +102,3 @@ describe("ActionChrome while a page hides the chrome", () => {
     expect(html).not.toContain('aria-label="Ghi lại"');
-    expect(html).not.toContain("đã chạy");
+    expect(html).not.toContain('aria-label="Hôm nay,');
     expect(html).toContain(">Ghi lại cho Bun</h2>");
@@ -118,7 +119,8 @@ describe("ActionChrome with a running timer", () => {
     expect(home).toContain('href="/"');
+    // Spec 2026-12-24 (lần 2) R14, R15.
     expect(home).toContain(
-      'aria-label="Hôm nay, Ngủ đã chạy 12:34, còn 1 timer khác đang chạy"',
+      'aria-label="Hôm nay, Đang ngủ được 12 phút 34 giây, còn 1 đồng hồ khác đang chạy"',
     );
-    expect(home).toContain(">12:34</span>");
-    expect(home).toContain(">Hôm nay +1</span>");
+    expect(home).toContain(">12p 34s</span>");
+    expect(home).toContain(">Ngủ +1</span>");
     expect(home).not.toContain("aria-current");
@@ -138,3 +140,3 @@ describe("ActionChrome with a running timer", () => {
     expect(html).toContain(">Hôm nay</a>");
-    expect(html).not.toContain("đã chạy");
+    expect(html).not.toContain('aria-label="Hôm nay,');
     expect(html).not.toContain("flex-[2.2]");
diff --git a/components/nav/tabbar.test.tsx b/components/nav/tabbar.test.tsx
index 3a4ed6a..07408b9 100644
--- a/components/nav/tabbar.test.tsx
+++ b/components/nav/tabbar.test.tsx
@@ -154,3 +154,6 @@ describe("TabBarView timer tile", () => {
     expect(home).toContain('href="/"');
-    expect(home).toContain('aria-label="Hôm nay, Bú trái đã chạy 12:34"');
+    // Spec 2026-12-24 (lần 2) R15.
+    expect(home).toContain(
+      'aria-label="Hôm nay, Đang bú trái được 12 phút 34 giây"',
+    );
     expect(home).toContain("rounded-full px-1 bg-cat-feed/15");
@@ -167,8 +170,11 @@ describe("TabBarView timer tile", () => {
     expect(home).not.toContain(`d="${ICON_PATHS.home}"`);
+    // Spec 2026-12-24 (lần 2) R14: the clock with unit letters, then the name
+    // of the timer where "Hôm nay" used to be.
     expect(home).toContain(
-      '<span class="text-[17px] leading-5 font-bold whitespace-nowrap text-ink tabular-nums">12:34</span>',
+      '<span class="text-[17px] leading-5 font-bold whitespace-nowrap text-ink tabular-nums">12p 34s</span>',
     );
     expect(home).toContain(
-      '<span class="text-[10px] leading-3 font-semibold whitespace-nowrap text-ink">Hôm nay</span>',
+      '<span class="text-[10px] leading-3 font-semibold whitespace-nowrap text-ink">Bú trái</span>',
     );
+    expect(home).not.toContain(">Hôm nay");
     // The other three tabs are drawn as before.
@@ -221,6 +227,7 @@ describe("TabBarView timer tile", () => {
     expect(home).toContain(
-      'aria-label="Hôm nay, Ngủ đã chạy 1:30:05, còn 2 timer khác đang chạy"',
+      'aria-label="Hôm nay, Đang ngủ được 1 giờ 30 phút, còn 2 đồng hồ khác đang chạy"',
     );
     expect(home).toContain(">1g 30p</span>");
-    expect(home).toContain(">Hôm nay +2</span>");
+    expect(home).toContain(">Ngủ +2</span>");
+    expect(home).not.toContain(">Hôm nay");
     expect(home).not.toContain(" · ");
@@ -242,6 +249,49 @@ describe("TabBarView timer tile", () => {
       )?.[1];
-    expect(label(0)).toBe("Hôm nay, Bú trái đã chạy 12:34");
+    expect(label(0)).toBe("Hôm nay, Đang bú trái được 12 phút 34 giây");
     expect(label(1)).toBe(
-      "Hôm nay, Bú trái đã chạy 12:34, còn 1 timer khác đang chạy",
+      "Hôm nay, Đang bú trái được 12 phút 34 giây, còn 1 đồng hồ khác đang chạy",
+    );
+  });
+
+  // Spec 2026-12-24 (lần 2) R14, R15: the three ranges of the clock.
+  it("under a minute the tile shows seconds alone; from one hour, hours and minutes", () => {
+    const tile = (started_at: string) =>
+      anchorsOf(
+        renderToStaticMarkup(
+          <TabBarView
+            current="history"
+            timer={{
+              log: row({ type: "sleep", details: {}, started_at }),
+              more: 0,
+            }}
+          />,
+        ),
+      )[0];
+    const seconds = tile("2026-11-17T04:59:15.000Z");
+    expect(seconds).toContain(">45s</span>");
+    expect(seconds).toContain('aria-label="Hôm nay, Đang ngủ được 45 giây"');
+    const minutes = tile("2026-11-17T04:54:53.000Z");
+    expect(minutes).toContain(">5p 07s</span>");
+    expect(minutes).toContain(
+      'aria-label="Hôm nay, Đang ngủ được 5 phút 7 giây"',
     );
+    const hours = tile("2026-11-17T03:55:00.000Z");
+    expect(hours).toContain(">1g 05p</span>");
+    expect(hours).toContain('aria-label="Hôm nay, Đang ngủ được 1 giờ 5 phút"');
+  });
+
+  // R14: the small line is timerLabel, with "+n" for the other timers.
+  it("the small line names each timer", () => {
+    const small = (over: Partial<LogRow>, more: number) =>
+      /<span class="text-\[10px\][^"]*">([^<]*)<\/span>/.exec(
+        anchorsOf(
+          renderToStaticMarkup(
+            <TabBarView current="history" timer={{ log: row(over), more }} />,
+          ),
+        )[0],
+      )?.[1];
+    expect(small({ details: { side: "right" } }, 0)).toBe("Bú phải");
+    expect(small({ type: "pump", details: {} }, 2)).toBe("Hút sữa +2");
+    expect(small({ type: "tummy", details: {} }, 1)).toBe("Nằm sấp +1");
+    expect(small({ type: "teeth", details: {} }, 0)).toBe("Đang chạy");
   });
diff --git a/lib/rules/hero.test.ts b/lib/rules/hero.test.ts
index b34e6d5..bca1312 100644
--- a/lib/rules/hero.test.ts
+++ b/lib/rules/hero.test.ts
@@ -4,5 +4,5 @@ import {
   clockParts,
+  clockSpoken,
   formatClock,
   formatMinutes,
-  formatTabClock,
   heroState,
@@ -171,20 +171,35 @@ describe("hero text helpers", () => {
 
-  it("formatClock shows M:SS, then H:MM:SS from one hour", () => {
-    expect(formatClock(0)).toBe("0:00");
-    expect(formatClock(65_000)).toBe("1:05");
-    expect(formatClock(59 * 60_000 + 59_999)).toBe("59:59");
-    expect(formatClock(3_725_000)).toBe("1:02:05");
-    expect(formatClock(-5_000)).toBe("0:00");
-  });
-
-  // Spec 2026-11-19 §4: the clock on the tab bar's timer tile.
-  it("formatTabClock shows M:SS, then hours and minutes from one hour", () => {
-    expect(formatTabClock(0)).toBe("0:00");
-    expect(formatTabClock(54 * 60_000 + 38_000)).toBe("54:38");
-    expect(formatTabClock(59 * 60_000 + 59_999)).toBe("59:59");
-    expect(formatTabClock(3_600_000)).toBe("1g 00p");
-    expect(formatTabClock(3_900_000)).toBe("1g 05p");
-    expect(formatTabClock(3_959_999)).toBe("1g 05p");
-    expect(formatTabClock(14 * 3_600_000 + 30 * 60_000)).toBe("14g 30p");
-    expect(formatTabClock(-5_000)).toBe("0:00");
+  // Spec 2026-12-24 (lần 2) R10 (T5): unit letters, never a colon.
+  it("formatClock writes seconds, then minutes and seconds, then hours and minutes", () => {
+    // The examples of R10.
+    expect(formatClock(7_000)).toBe("7s");
+    expect(formatClock(307_000)).toBe("5p 07s");
+    expect(formatClock(1_290_000)).toBe("21p 30s");
+    expect(formatClock(3_900_000)).toBe("1g 05p");
+    expect(formatClock(360_000_000)).toBe("100g 00p");
+    expect(formatClock(-5_000)).toBe("0s");
+    // The edges of the three ranges.
+    expect(formatClock(0)).toBe("0s");
+    expect(formatClock(59_999)).toBe("59s");
+    expect(formatClock(60_000)).toBe("1p 00s");
+    expect(formatClock(59 * 60_000 + 59_999)).toBe("59p 59s");
+    expect(formatClock(3_600_000)).toBe("1g 00p");
+    expect(formatClock(3_959_999)).toBe("1g 05p");
+    expect(formatClock(14 * 3_600_000 + 30 * 60_000)).toBe("14g 30p");
+  });
+
+  // R11 (T5): the tab bar's tile uses formatClock.
+  it("formatTabClock is gone", async () => {
+    expect(Object.keys(await import("./hero"))).not.toContain("formatTabClock");
+  });
+
+  // R15: what a screen reader says for the same three ranges.
+  it("clockSpoken says the clock in whole words, without leading zeros", () => {
+    expect(clockSpoken(7_000)).toBe("7 giây");
+    expect(clockSpoken(307_000)).toBe("5 phút 7 giây");
+    expect(clockSpoken(1_290_000)).toBe("21 phút 30 giây");
+    expect(clockSpoken(3_600_000)).toBe("1 giờ 0 phút");
+    expect(clockSpoken(3_900_000)).toBe("1 giờ 5 phút");
+    expect(clockSpoken(360_000_000)).toBe("100 giờ 0 phút");
+    expect(clockSpoken(-5_000)).toBe("0 giây");
   });
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: chín dòng × (ba của hero.test.ts: formatClock writes seconds…, formatTabClock is gone, clockSpoken says the clock in whole words…; năm của tabbar.test.tsx; một của actionchrome.test.tsx), TypeError: clockSpoken is not a function, Test Files 3 failed (3), Tests 9 failed | 33 passed (42). Commit d89707d.

Run: `bunx vitest run lib/rules/hero.test.ts components/nav/tabbar.test.tsx components/actions/actionchrome.test.tsx 2>&1 | grep -E "^ +×|TypeError|Test Files|^ +Tests "`
Expected: chín dòng `×` (ba của `hero.test.ts`: "formatClock writes seconds, …", "formatTabClock is gone", "clockSpoken says the clock in whole words, …"; năm của `tabbar.test.tsx`; một của `actionchrome.test.tsx`), một dòng `TypeError: clockSpoken is not a function`, `Test Files  3 failed (3)`, `Tests  9 failed | 33 passed (42)`.

```bash
git add components/actions/actionchrome.test.tsx components/nav/tabbar.test.tsx lib/rules/hero.test.ts
git commit -m "test(nav): the tab bar's timer tile names the timer and reads 21p 30s" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi `formatClock`, xóa `formatTabClock`, sửa ô đồng hồ (patch 4)**

Kết quả khi thực thi: patch 4 áp sạch (`git apply`: 2 tệp "Applied … cleanly").

`formatClock` nối các phần của `clockParts` bằng một dấu cách: "45s", "21p 30s", "1g 05p". `formatTabClock` bị xóa; ô đồng hồ dùng `formatClock`. `clockSpoken` đọc cùng các phần bằng chữ đầy đủ, không có số 0 đứng đầu: "45 giây", "12 phút 34 giây", "1 giờ 5 phút". Trong `TimerTab`: dòng trên là `formatClock`; dòng dưới là `timerLabel(log)`, thêm ` +n` khi còn `n` đồng hồ khác (thay cho "Hôm nay"); `aria-label` thành `Hôm nay, {runningLabel} được {clockSpoken}`, thêm `, còn {n} đồng hồ khác đang chạy` khi `n > 0`. Chữ "Hôm nay" ở đầu `aria-label` vẫn lấy từ `tab.label`. Không đổi phần chia `flex-[2.2]` của ô (xem Spec Deviations).

```diff
diff --git a/components/nav/TabBar.tsx b/components/nav/TabBar.tsx
index 8209333..74fe320 100644
--- a/components/nav/TabBar.tsx
+++ b/components/nav/TabBar.tsx
@@ -14,3 +14,8 @@ import {
 } from "@/lib/nav";
-import { formatClock, formatTabClock, timerLabel } from "@/lib/rules/hero";
+import {
+  clockSpoken,
+  formatClock,
+  runningLabel,
+  timerLabel,
+} from "@/lib/rules/hero";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -37,5 +42,7 @@ function TimerTab({
   const ms = now.getTime() - Date.parse(log.started_at);
-  // The name a screen reader says; it also carries the count that the small
-  // line shows as "+n".
-  const name = `${tab.label}, ${timerLabel(log)} đã chạy ${formatClock(ms)}`;
+  // Spec 2026-12-24 (lần 2) R15: the name a screen reader says; it also
+  // carries the count that the small line shows as "+n".
+  const name = `${tab.label}, ${runningLabel(log)} được ${clockSpoken(ms)}`;
+  // R14: the small line names the timer, not the tab.
+  const label = timerLabel(log);
   return (
@@ -44,3 +51,5 @@ function TimerTab({
       aria-current={current ? "page" : undefined}
-      aria-label={more > 0 ? `${name}, còn ${more} timer khác đang chạy` : name}
+      aria-label={
+        more > 0 ? `${name}, còn ${more} đồng hồ khác đang chạy` : name
+      }
       className={cx(
@@ -57,3 +66,3 @@ function TimerTab({
         <span className="text-[17px] leading-5 font-bold whitespace-nowrap text-ink tabular-nums">
-          {formatTabClock(ms)}
+          {formatClock(ms)}
         </span>
@@ -61,3 +70,3 @@ function TimerTab({
         <span className="text-[10px] leading-3 font-semibold whitespace-nowrap text-ink">
-          {more > 0 ? `${tab.label} +${more}` : tab.label}
+          {more > 0 ? `${label} +${more}` : label}
         </span>
diff --git a/lib/rules/hero.ts b/lib/rules/hero.ts
index 2310c03..09a5f0e 100644
--- a/lib/rules/hero.ts
+++ b/lib/rules/hero.ts
@@ -106,19 +106,15 @@ export function clockParts(ms: number): ClockPart[] {
 export function formatClock(ms: number): string {
-  const total = Math.max(0, Math.floor(ms / 1000));
-  const hours = Math.floor(total / 3600);
-  const minutes = Math.floor((total % 3600) / 60);
-  const seconds = String(total % 60).padStart(2, "0");
-  return hours > 0
-    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
-    : `${minutes}:${seconds}`;
+  return clockParts(ms)
+    .map((part) => `${part.value}${part.unit}`)
+    .join(" ");
 }
 
-// Spec 2026-11-19 §4: the clock on the tab bar's timer tile. Like formatClock
-// under one hour; from one hour it drops the seconds to stay narrow.
-export function formatTabClock(ms: number): string {
-  const total = Math.max(0, Math.floor(ms / 1000));
-  if (total < 3600) return formatClock(ms);
-  const hours = Math.floor(total / 3600);
-  const minutes = Math.floor((total % 3600) / 60);
-  return `${hours}g ${String(minutes).padStart(2, "0")}p`;
+const UNIT_WORD = { g: "giờ", p: "phút", s: "giây" } as const;
+
+// Spec 2026-12-24 (lần 2) R15: the same clock in whole words, for a screen
+// reader: "45 giây", "12 phút 34 giây", "1 giờ 5 phút".
+export function clockSpoken(ms: number): string {
+  return clockParts(ms)
+    .map((part) => `${Number(part.value)} ${UNIT_WORD[part.unit]}`)
+    .join(" ");
 }
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 3 passed (3), Tests 42 passed (42), tsc sạch. Commit ab3d90c.

Run: `bunx vitest run lib/rules/hero.test.ts components/nav/tabbar.test.tsx components/actions/actionchrome.test.tsx 2>&1 | grep -E "Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  3 passed (3)`, `Tests  42 passed (42)`, `tsc --noEmit` không in lỗi.

```bash
git add components/nav/TabBar.tsx lib/rules/hero.ts
git commit -m "feat(nav): formatClock with unit letters; the timer tile names the timer" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: Kiểm cuối của mốc B

**Files:**

- Create rồi xóa, không commit: `app/fixture-b/page.tsx`

**Interfaces:**

- Consumes: mọi thứ Task 1 và Task 2 tạo ra.
- Produces: nhánh `feat/kim-bun-ux-lan-2` sẵn sàng gộp; câu hỏi cho người dùng.

- [x] **Step 1: Kiểm kiểu, toàn bộ test, build, và những chỗ không được đổi (R16)**

Kết quả khi thực thi: tsc sạch; Test Files 246 passed (246), Tests 2595 passed (2595); build exit 0, ba dòng cuối là chú giải (SSG, Dynamic, dòng trống); lệnh diff đầu không in gì, lệnh sau in "7 files changed, 236 insertions(+), 72 deletions(-)"; ba tệp test có sẵn: Test Files 3 passed (3), Tests 15 passed (15).

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi, `Test Files  246 passed (246)`, `Tests  2595 passed (2595)`.

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; tail -3 "${TMPDIR:-/tmp}/kb-build.log"`
Expected: `exit 0`, rồi ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống). (Trên bản sao, build được chạy với hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả đặt ngay trên dòng lệnh; trong repo thật các biến đó đã có sẵn.)

Run: `git diff --stat 202854f..HEAD -- components/home/TimerRow.tsx components/home/LongTimerBanner.tsx lib/rules/describeLog.ts lib/rules/time.ts components/home/timerrow.test.tsx components/home/longtimer.test.tsx lib/rules/describeLog.test.ts package.json bun.lock supabase | tail -1; git diff --stat 202854f..HEAD -- app components lib | tail -1`
Expected: lệnh đầu không in gì (`TimerRow`, `LongTimerBanner`, dòng "(đang chạy)" của `describeLog`, test của chúng, gói và cơ sở dữ liệu không đổi); lệnh sau in ` 7 files changed, 236 insertions(+), 72 deletions(-)`.

Run: `bunx vitest run components/home/timerrow.test.tsx components/home/longtimer.test.tsx lib/rules/describeLog.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `Test Files  3 passed (3)`, `Tests  15 passed (15)`: các test có sẵn của ba chỗ đó vẫn xanh mà không bị sửa dòng nào.

- [x] **Step 2: Dựng trang fixture tạm**

Kết quả khi thực thi: tệp app/fixture-b/page.tsx lấy thẳng từ khối tsx của plan (241 dòng, không commit); tsc sạch.

Tạo tệp dưới (không commit). Trang vẽ bảy thẻ trạng thái với giờ cố định và tám thanh tab chạy theo đồng hồ thật, mỗi cái hai lần trong hộp rộng đúng 375 px và 390 px; nút "Một màn điện thoại" vẽ một thẻ và một thanh tab như trên điện thoại (thẻ và thanh tab của một màn là hai mẫu độc lập, không cùng một đồng hồ). Trang không đọc và không ghi dữ liệu nào.

`app/fixture-b/page.tsx`:

```tsx
"use client";

// Temporary page for a visual check of plan B. Never committed.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { StatusCardView } from "@/components/home/StatusCard";
import { TabBarView } from "@/components/nav/TabBar";
import type { HeroState } from "@/lib/rules/hero";
import type { StatusTile } from "@/lib/rules/status";
import type { LogRow } from "@/lib/supabase/rows";

// The transform makes the box the containing block of the `fixed` tab bar.
const BAR_BOX: CSSProperties = { transform: "translateZ(0)", height: 96 };

// Each box is drawn twice, as wide as a 375 px and a 390 px phone.
const WIDTHS = [375, 390];
const S = 1000;
const M = 60 * S;
const H = 60 * M;

function Box({
  id,
  caption,
  style,
  children,
}: {
  id: string;
  caption: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <>
      {WIDTHS.map((width) => (
        <figure
          key={width}
          id={`${id}-${width}`}
          className="flex shrink-0 flex-col gap-2"
          style={{ width }}
        >
          <figcaption className="text-[13px] text-muted">
            {caption} · {width} px
          </figcaption>
          <div className="relative outline outline-line" style={style}>
            {children}
          </div>
        </figure>
      ))}
    </>
  );
}

const TILES: StatusTile[] = [
  { label: "Cữ bú tiếp", value: "21:36", note: "còn 2g 21p", tone: "good" },
  { label: "Bú gần nhất", value: "18:36", note: "trái · 4p", tone: "muted" },
  { label: "Tã gần nhất", value: "17:26", note: "ướt + bẩn", tone: "muted" },
];

// A fixed "now" for the cards, so the server and the browser draw the same.
const NOW = new Date("2026-12-24T12:15:30.000Z");

const row = (
  id: string,
  type: string,
  details: unknown,
  startedAt: number,
): LogRow =>
  ({
    id,
    baby_id: "b",
    type,
    started_at: new Date(startedAt).toISOString(),
    ended_at: null,
    details,
    note: null,
    created_by: "u",
    created_at: new Date(startedAt).toISOString(),
    updated_at: new Date(startedAt).toISOString(),
  }) as LogRow;

// id, caption, type, details, how long it has run, who, waiting to sync.
const CARDS: [string, string, string, unknown, number, string, boolean][] = [
  ["c1", "45 giây", "sleep", {}, 45 * S, "Mẹ", false],
  ["c2", "5 phút 07", "breast", { side: "left" }, 5 * M + 7 * S, "Mẹ", false],
  ["c3", "21 phút 30", "sleep", {}, 21 * M + 30 * S, "Mẹ", false],
  [
    "c4",
    "59 phút 59, tên dài, chờ đồng bộ",
    "tummy",
    {},
    59 * M + 59 * S,
    "Bà ngoại Nguyễn Thị Kim Bun",
    true,
  ],
  ["c5", "1 giờ 05", "sleep", {}, H + 5 * M, "Ba", false],
  ["c6", "10 giờ 30", "sleep", {}, 10 * H + 30 * M, "Ba", false],
  ["c7", "100 giờ", "pump", {}, 100 * H, "Ba", false],
];

// id, caption, type, details, how long it had run at "Đặt lại giờ", others.
const BARS: [string, string, string, unknown, number, number][] = [
  ["t1", "dưới 1 phút (xem trong 40 giây đầu)", "sleep", {}, 15 * S, 0],
  ["t2", "12 phút, bú trái", "breast", { side: "left" }, 12 * M + 34 * S, 0],
  ["t3", "21 phút, nằm sấp +1", "tummy", {}, 21 * M + 30 * S, 1],
  ["t4", "21 phút, hút sữa +2", "pump", {}, 21 * M + 30 * S, 2],
  [
    "t5",
    "21 phút, bú phải +1",
    "breast",
    { side: "right" },
    21 * M + 30 * S,
    1,
  ],
  ["t6", "1 giờ 05, ngủ", "sleep", {}, H + 5 * M, 0],
  ["t7", "10 giờ 30, ngủ +2", "sleep", {}, 10 * H + 30 * M, 2],
  ["t8", "100 giờ, hút sữa +2", "pump", {}, 100 * H, 2],
];

const PILL =
  "glass min-h-11 rounded-full px-4 text-[15px] font-semibold text-ink";

export default function Page() {
  // The tab bar's tile reads the real clock; its start times are set in the
  // browser only, so the server and the browser never disagree.
  const [base, setBase] = useState<number | null>(null);
  useEffect(() => setBase(Date.now()), []);
  // null: every box. A number: one phone screen with that tab bar.
  const [screen, setScreen] = useState<number | null>(null);
  if (screen !== null && base !== null) {
    const [id, caption, type, details, ran, more] = BARS[screen];
    const [cardId, , cardType, cardDetails, cardRan, who, pending] =
      CARDS[screen % CARDS.length];
    return (
      <main className="mx-auto flex max-w-md flex-col gap-[14px] px-4 pt-4">
        <StatusCardView
          state={
            {
              kind: "running",
              log: row(cardId, cardType, cardDetails, NOW.getTime() - cardRan),
            } as HeroState<LogRow>
          }
          now={NOW}
          who={who}
          pending={pending}
          age="3 tháng 14 ngày"
          tiles={TILES}
          vitaminD={null}
        />
        <p id="caption" className="text-[13px] text-muted">
          Thanh tab · {caption}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            id="next"
            onClick={() => setScreen((screen + 1) % BARS.length)}
            className={PILL}
          >
            Màn kế
          </button>
          <button
            type="button"
            id="all"
            onClick={() => setScreen(null)}
            className={PILL}
          >
            Tất cả
          </button>
        </div>
        <TabBarView
          current="history"
          onPlus={() => {}}
          timer={{ log: row(id, type, details, base - ran), more }}
        />
      </main>
    );
  }
  return (
    <main className="flex flex-col gap-6 p-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          id="reset"
          onClick={() => setBase(Date.now())}
          className={PILL}
        >
          Đặt lại giờ
        </button>
        <button
          type="button"
          id="one"
          onClick={() => {
            setBase(Date.now());
            setScreen(0);
          }}
          className={PILL}
        >
          Một màn điện thoại
        </button>
      </div>
      <section className="flex flex-wrap items-start gap-6">
        {CARDS.map(([id, caption, type, details, ran, who, pending]) => (
          <Box key={id} id={id} caption={`Thẻ · ${caption}`}>
            <div className="px-4 py-3">
              <StatusCardView
                state={
                  {
                    kind: "running",
                    log: row(id, type, details, NOW.getTime() - ran),
                  } as HeroState<LogRow>
                }
                now={NOW}
                who={who}
                pending={pending}
                age="3 tháng 14 ngày"
                tiles={TILES}
                vitaminD={null}
              />
            </div>
          </Box>
        ))}
      </section>
      <section className="flex flex-wrap items-start gap-6">
        {base !== null &&
          BARS.map(([id, caption, type, details, ran, more]) => (
            <Box
              key={id}
              id={id}
              caption={`Thanh tab · ${caption}`}
              style={BAR_BOX}
            >
              <TabBarView
                current="history"
                onPlus={() => {}}
                timer={{ log: row(id, type, details, base - ran), more }}
              />
            </Box>
          ))}
      </section>
    </main>
  );
}
```

Run: `bun run typecheck`
Expected: `tsc --noEmit` không in lỗi.

- [x] **Step 3: Đo các mẫu ở 375 px và 390 px (phần của T20)**

Kết quả khi thực thi: đo trong khung Browser của app (Claude in Chrome không nối được, 2 lần; người dùng chọn "Khung Browser trong app" trên thẻ câu hỏi), localhost:3000/fixture-b, cửa sổ 1024×768, theme night, không có service worker hay cache nào trên cổng này. Chuỗi JSON đo được bằng đúng chuỗi Expected, từng giá trị (so bằng script): thẻ 343x203 và 358x203 ở cả bảy độ dài, dòng đồng hồ cao 44, cut chỉ có "Bà ngoại Nguyễn Thị Kim Bun", sideways false; ở 375 px ba tab nhỏ từ 47,3 px trở lên, trừ dòng t8 (43,7 px, có từ trước plan).

Chạy `bun run dev`. Mở `http://localhost:3000/fixture-b` (cửa sổ rộng ít nhất 430 px: các hộp có bề rộng cố định, hẹp hơn thì trang cuộn ngang và `sideways` thành `true`) và chạy đoạn sau trong trang. Đoạn này tự bấm "Đặt lại giờ" rồi đo ngay, nên ô "dưới 1 phút" đang ở hai chữ số giây.

```js
document.getElementById("reset").click();
await new Promise((r) => setTimeout(r, 1500));
const r1 = (n) => Math.round(n * 10) / 10;
const nat = (el) => { const g = document.createRange(); g.selectNodeContents(el); return r1(g.getBoundingClientRect().width); };
const out = { sideways: document.documentElement.scrollWidth > innerWidth };
for (const w of [375, 390]) {
  const cards = {}, tiles = {};
  for (const id of ["c1", "c2", "c3", "c4", "c5", "c6", "c7"]) {
    const card = document.getElementById(`${id}-${w}`).querySelector("section");
    const big = [...card.querySelectorAll("span")].find((s) => s.className.includes("text-[40px]"));
    const b = card.getBoundingClientRect(), c = big.getBoundingClientRect();
    cards[big.textContent] = `${r1(b.width)}x${r1(b.height)}, clock ${nat(big)}x${r1(c.height)} in ${r1(c.width)}`;
  }
  for (const id of ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"]) {
    const box = document.getElementById(`${id}-${w}`);
    const [clock, small] = box.querySelector("a").children[1].children;
    const tabs = [...box.querySelector("ul").children].map((li) => r1(li.getBoundingClientRect().width));
    tiles[`${id} ${clock.textContent.replace(/\d/g, "0")} ${small.textContent}`] = `clock ${nat(clock)}, small ${nat(small)}, tabs ${tabs.join(" ")}`;
  }
  const cut = [...document.querySelectorAll(`[id$="-${w}"] span`)].filter((el) => el.children.length === 0 && el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent);
  out[w] = { cards, tiles, cut };
}
JSON.stringify(out);
```

Expected (đo trong khung Browser của app, theme `night`): `{"375":{"cards":{"45s":"343x203, clock 62.4x44 in 241","5p 07s":"343x203, clock 107.1x44 in 241","21p 30s":"343x203, clock 132.6x44 in 241","59p 59s":"343x203, clock 132.6x44 in 241","1g 05p":"343x203, clock 108.9x44 in 241","10g 30p":"343x203, clock 134.3x44 in 241","100g 00p":"343x203, clock 159.8x44 in 241"},"tiles":{"t1 00s Ngủ":"clock 31.2, small 20.4, tabs 110.4 50.2 50.2 50.2","t2 00p 00s Bú trái":"clock 67.6, small 33, tabs 117.6 47.8 47.8 47.8","t3 00p 00s Nằm sấp +1":"clock 67.6, small 58.1, tabs 117.6 47.8 47.8 47.8","t4 00p 00s Hút sữa +2":"clock 67.6, small 54.7, tabs 117.6 47.8 47.8 47.8","t5 00p 00s Bú phải +1":"clock 67.6, small 52, tabs 117.6 47.8 47.8 47.8","t6 0g 00p Ngủ":"clock 58, small 20.4, tabs 110.4 50.2 50.2 50.2","t7 00g 00p Ngủ +2":"clock 69, small 36.3, tabs 119 47.3 47.3 47.3","t8 000g 00p Hút sữa +2":"clock 80, small 54.7, tabs 130 43.7 43.7 43.7"},"cut":["Bà ngoại Nguyễn Thị Kim Bun"]},"390":{"cards":{"45s":"358x203, clock 62.4x44 in 256","5p 07s":"358x203, clock 107.1x44 in 256","21p 30s":"358x203, clock 132.6x44 in 256","59p 59s":"358x203, clock 132.6x44 in 256","1g 05p":"358x203, clock 108.9x44 in 256","10g 30p":"358x203, clock 134.3x44 in 256","100g 00p":"358x203, clock 159.8x44 in 256"},"tiles":{"t1 00s Ngủ":"clock 31.2, small 20.4, tabs 116.8 53.1 53.1 53.1","t2 00p 00s Bú trái":"clock 67.6, small 33, tabs 117.6 52.8 52.8 52.8","t3 00p 00s Nằm sấp +1":"clock 67.6, small 58.1, tabs 117.6 52.8 52.8 52.8","t4 00p 00s Hút sữa +2":"clock 67.6, small 54.7, tabs 117.6 52.8 52.8 52.8","t5 00p 00s Bú phải +1":"clock 67.6, small 52, tabs 117.6 52.8 52.8 52.8","t6 0g 00p Ngủ":"clock 58, small 20.4, tabs 116.8 53.1 53.1 53.1","t7 00g 00p Ngủ +2":"clock 69, small 36.3, tabs 119 52.3 52.3 52.3","t8 000g 00p Hút sữa +2":"clock 80, small 54.7, tabs 130 48.7 48.7 48.7"},"cut":["Bà ngoại Nguyễn Thị Kim Bun"]},"sideways":false}`

Cách đọc: mỗi thẻ cao 203 px ở cả bảy độ dài, dòng đồng hồ cao 44 px, và chuỗi dài nhất ("100g 00p", 159,8 px) còn thừa chỗ trong cột rộng 241 px; `cut` chỉ có cái tên dài cố ý (bị cắt bằng "…" như hiện tại); không cuộn ngang. `tabs` là bề rộng bốn tab: ô đồng hồ rộng 110,4 px (375 px) hoặc 116,8 px (390 px) khi chữ vừa, và tự rộng ra 117,6 px khi đồng hồ có hai chữ số phút (dòng thứ tư của Spec Deviations). Dòng `t8` (đồng hồ quá 100 giờ) cho ba tab còn 43,7 px ở 375 px, dưới 44 px: chuỗi "100g 00p" giống hệt trước plan này, nên đây là chuyện có sẵn, không sửa ở đây; báo người dùng ở Step 6. Số lẻ có thể lệch vài phần mười nếu máy dùng phông khác; điều phải đúng là chiều cao 203 và 44, `cut`, `sideways`, và ở 375 px ba tab nhỏ từ 44 px trở lên trừ dòng `t8`.

- [x] **Step 4: Nhìn ở cỡ điện thoại**

Kết quả khi thực thi: khung Browser của app, theme night, trang fixture, 375×812 (innerWidth đo được 375): màn 1 card 343x203, tabs 110.4 50.2 50.2 50.2, thẻ "ĐANG NGỦ", "45" lớn và "s" nhỏ cùng dòng, "Mẹ bấm lúc 19:14", ô "16s" trên "Ngủ"; màn 3 card 343x203, tabs 117.6 47.8 47.8 47.8, thẻ "21p 30s" một dòng, ô "21p 41s" trên "Nằm sấp +1"; màn 8 card 343x203, tabs 130 43.7 43.7 43.7, ô "100g 00p" trên "Hút sữa +2", chữ ba tab kia không bị cắt, không đè nhau (đo vùng chữ từng tab); sideways false ở cả ba. Màn 8 và màn 3 nhìn thêm ở theme lavender. 390×844, màn 3: card 358x203, tabs 117.6 52.8 52.8 52.8, sideways false. Trang thật (khung đang đăng nhập sẵn, đang có một giấc ngủ chạy thật; chỉ nhìn, không bấm gì), theme night, 390×844 và 375×812: Hôm nay ghi "ĐANG NGỦ", "42p 48s" (số 40 px đậm 700, chữ đơn vị 22 px đậm 600, dòng đồng hồ cao 44 px), "Mẹ bấm lúc 22:04", thẻ 358x233 và 343x233 (cao hơn 203 px của fixture 30 px; thẻ thật có thêm dòng "Vitamin D đã uống 09:00" mà fixture không có; chưa đo riêng dòng đó); Nhật ký: ô đồng hồ ghi "43p 13s" trên "Ngủ", aria-label "Hôm nay, Đang ngủ được 43 phút 13 giây", tabs 117.6 52.8 52.8 52.8 (390) và 117.6 47.8 47.8 47.8 (375), dòng nhật ký vẫn là "Ngủ · 43 phút (đang chạy)"; không cuộn ngang, không chữ nào bị cắt. Chưa nhìn: năm theme còn lại; đồng hồ thật dưới 1 phút và trên 1 giờ; hai đồng hồ thật cùng chạy ("+n"); iPhone thật, Safari, iOS 16.3; trình đọc màn hình.

Đặt khung nhìn 375×812 (khung Browser của app đặt được; Chrome chỉ hẹp tới 455 px, khi đó chỉ làm được Step 3 và phải ghi rõ là chưa nhìn ở cỡ điện thoại). Vẫn ở `/fixture-b`, bấm "Một màn điện thoại" (màn 1 hiện ngay), rồi bấm "Màn kế" hai lần để tới màn 3 và năm lần nữa để tới màn 8. Ở mỗi màn cần xem, chạy đoạn sau:

```js
const r1 = (n) => Math.round(n * 10) / 10;
const card = document.querySelector("section").getBoundingClientRect();
JSON.stringify({
  inner: [innerWidth, innerHeight],
  sideways: document.documentElement.scrollWidth > innerWidth,
  screen: document.getElementById("caption").textContent,
  card: `${r1(card.width)}x${r1(card.height)}`,
  tabs: [...document.querySelector("nav ul").children].map((li) => r1(li.getBoundingClientRect().width)).join(" "),
});
```

Ba màn dưới đây đã thấy đúng trên bản sao, với trang fixture và hai đoạn đo lấy lại từ chính file plan này (theme `night` vì lúc đo đã quá 21 giờ; màn 3 và màn 8 nhìn thêm ở theme `lavender`). Đoạn đo trả `"card":"343x203"` và `"sideways":false` ở cả ba; ba tab "Nhật ký", "Lớn lên", "Tiện ích" và nút "+" luôn đủ chữ.

| Màn | Thẻ trạng thái | Ô đồng hồ trên thanh tab | `tabs` |
| --- | --- | --- | --- |
| 1, "dưới 1 phút" | "ĐANG NGỦ"; số "45" lớn, chữ "s" nhỏ, cùng một dòng; "Mẹ bấm lúc 19:14" | số giây đang tăng ("16s", "17s", …) trên chữ "Ngủ" | `110.4 50.2 50.2 50.2` |
| 3, "21 phút, nằm sấp +1" | "21p 30s" trên một dòng, chữ "p", "s" nhỏ hơn số | "21p …s" trên "Nằm sấp +1" | `117.6 47.8 47.8 47.8` |
| 8, "100 giờ, hút sữa +2" | như màn 1 | "100g 00p" trên "Hút sữa +2"; ba tab kia hẹp nhưng chữ không bị cắt, không đè nhau | `130 43.7 43.7 43.7` |

Đồng hồ của ô chạy từ lúc bấm "Một màn điện thoại", nên nhìn chậm thì màn 1 đã sang dạng "1p 0…s" và số phút ở màn 3 lớn hơn 1–2; bề rộng không đổi theo đó. Thẻ và ô của một màn là hai mẫu độc lập. Rồi đặt khung nhìn 390×844 và xem lại màn 3: đoạn đo trả `"card":"358x203"`, `"tabs":"117.6 52.8 52.8 52.8"`, `"sideways":false`.

Khi viết plan đã đi cả tám màn ở 375×812; năm màn không bắt buộc xem lại cho: màn 2, 4, 5 `tabs` `117.6 47.8 47.8 47.8` (màn 4 có cái tên bị cắt thành "Bà ngoại Nguyễn T…", còn "bấm lúc 18:15" và dấu chờ đồng bộ hiện đủ); màn 6 (ô "1g 05p") `110.4 50.2 50.2 50.2`; màn 7 (ô "10g 30p", thẻ "100g 00p" vẫn một dòng cỡ 40 px) `119 47.3 47.3 47.3`. Trên trang đủ các hộp cũng đã thấy ô "dưới 1 phút" đi từ "59s" sang "1p 00s" rồi "1p 01s", `aria-label` lúc đó là "Hôm nay, Đang ngủ được 1 phút 0 giây", và ô vẫn rộng 110,4 px.

Nếu trình duyệt đang đăng nhập sẵn và dữ liệu thật đang có một đồng hồ chạy (ban đêm thường có giấc ngủ): mở `/` rồi `/nhat-ky` và chỉ nhìn, không bấm gì. Expected (not run here: bản sao không có dữ liệu): thẻ và ô ghi cùng dạng như trên fixture. Không có đồng hồ nào đang chạy thì bỏ qua, không bấm giờ để thử.

Chưa nhìn được trên trình duyệt, chỉ có test hoặc chỉ có fixture: trang Hôm nay thật với một đồng hồ đang chạy thật và thanh tab thật ở một tab khác (không được bấm giờ trên dữ liệu thật; đó là M4 của người dùng); năm theme còn lại (plan này không thêm màu nào: chữ vẫn là `ink` trên đúng các nền cũ); iPhone thật, Safari, iOS 16.3; trình đọc màn hình đọc `aria-label` mới.

- [x] **Step 5: Dọn trang fixture**

Kết quả khi thực thi: dev server đã dừng (pid của phiên này); app/fixture-b và .next/dev/types đã xóa; tsc sạch; `git status --short` chỉ còn file plan này.

Dừng dev server, rồi:

Run: `rm -rf app/fixture-b .next/dev/types && bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status --short` chỉ còn file plan này (nếu nó chưa được commit). (Phải xóa `.next/dev/types`: sau khi dev server đã phục vụ trang fixture, thư mục sinh tự động đó còn trỏ tới trang vừa xóa và làm `tsc` lẫn `bun run build` báo lỗi. Trên bản sao: build hỏng với "Failed to type check" khi còn thư mục đó, và thoát 0 sau khi bỏ nó.)

- [x] **Step 6: Dừng lại, hỏi người dùng**

Kết quả khi thực thi: người dùng trả lời trên thẻ câu hỏi ngày 2026-12-24: (1) "Gộp và push ngay": gộp nhánh feat/kim-bun-ux-lan-2 vào main và push; (2) "Commit tệp plan": commit file plan này lên nhánh; (3) đã nhắc bước kiểm M4 trên iPhone và báo hai điều đo được; về ô đồng hồ rộng thêm 7,2 px ở 375 px, người dùng chọn "Giữ như plan" (giữ flex-[2.2], không đổi thành flex-[2.5]); ba tab còn 43,7 px khi đồng hồ quá 100 giờ là chuyện có từ trước, không sửa.

Không gộp, không push trước khi hỏi. Hỏi người dùng, một lần: (1) gộp nhánh `feat/kim-bun-ux-lan-2` vào `main` và push (push là triển khai) ngay sau mốc B, hay đợi các plan sau; (2) có commit file plan này cùng lúc không; (3) nhắc bước kiểm tay M4 họ sẽ làm trên iPhone sau khi triển khai: bấm giờ một đồng hồ (ví dụ "Ngủ") rồi nhìn thẻ trên Hôm nay: dưới một phút ghi dạng "45s", sau đó dạng "5p 07s"; sang tab Nhật ký: ô đồng hồ trên thanh tab ghi cùng dạng và tên việc ("Ngủ") thay cho "Hôm nay"; sau 1 giờ cả hai ghi dạng "1g 05p". Nếu đồng hồ đó chỉ để thử thì dừng nó rồi xóa bản ghi. Báo thêm hai điều đo được: trên máy rộng 375 px ô đồng hồ rộng thêm 7,2 px khi đồng hồ sang phút thứ 10 và hẹp lại khi tròn 1 giờ (ba tab kia nhích theo, mỗi tab 2,4 px; ở 390 px là 0,8 px), muốn ô đứng yên thì đổi phần chia của ô thành `flex-[2.5]`; và một đồng hồ chạy quá 100 giờ làm ba tab còn 43,7 px ở 375 px, chuyện này có từ trước plan.

Expected: câu trả lời của người dùng được ghi lại vào file plan này (bằng script), và chỉ làm đúng những việc họ đồng ý.
