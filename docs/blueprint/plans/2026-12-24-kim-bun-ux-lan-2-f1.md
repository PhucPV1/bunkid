# Kim Bun — UX lần 2, plan F1: Ghi bù hỏi thời lượng và đếm lùi từ phút hiện tại; nút bấm giờ đang chạy ghi "Dừng" Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25)

**Status:** approved 2026-12-25

**Goal:** Phiếu "Thêm bản ghi" (Ghi bù) không còn lưu được một cữ bú hay một giấc ngủ dài 0 phút: khi chưa chọn thời lượng nó ghi "Chưa chọn" và "Lưu" trả lời bằng một câu nhắc; chọn "15p" trên bản ghi mới thì bản ghi kết thúc ở phút hiện tại và bắt đầu trước đó 15 phút, thay vì bị từ chối vì kết thúc ở tương lai. Nút bấm giờ của đồng hồ đang chạy, ở hàng "Bấm giờ" của Hôm nay và trong bảng nút cộng, ghi "Dừng" bằng chữ đậm. Phiếu "Bản ghi" (sửa bản ghi cũ) không đổi.

**Architecture:** Luật nằm trong `lib/rules/editTimes.ts`: `lengthUnset` (hai giờ bằng nhau), `lengthAsk` (câu nhắc theo loại) và sự kiện `minutes` nhận thêm `endBy`, thời điểm hiện tại, chỉ được đưa vào với bản ghi mới. `LogEditSheet` gọi các luật đó; `MinutesField` nhận cờ `unset` để ghi "Chưa chọn". Nhãn của nút bấm giờ là `tileLabel` trong `lib/rules/quickActions.ts`, dùng ở `TimerButtons` và ở `ActionSheet`; `actionLabel` (thứ được đọc lên) không đổi.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, đang bằng `main` @ `7dc67ee` (mốc A–E đã ở đó). Baseline: `Test Files  252 passed (252)`, `Tests  2739 passed (2739)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1 tới E4 | A–E (§5.1–§5.5) | Thuốc hạ sốt nhận theo tên; đồng hồ có chữ; Hôm nay gọn; tab "Chăm sóc"; kiểm tra triệu chứng từng bước. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md` tới `…-e4.md` |
| F1 | F (§5.6), Ghi bù và nút đang chạy | Bản ghi mới chưa chọn thời lượng thì không lưu được; thời lượng được đếm lùi từ phút hiện tại; nút bấm giờ đang chạy ghi "Dừng". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f1.md` |
| F2 | F, toast sau khi lưu | Thông báo "Đã ghi …" và "Đã sửa …" kèm "Hoàn tác" sau khi phiếu "Thêm bản ghi" và "Bản ghi" lưu xong. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f2.md` |
| F3 | F, hai mảnh giao diện của xóa | Bảng "Xóa bản ghi này?" thay `window.confirm`; toast có giờ đóng và biết mình bị thay. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f3.md` |
| F4 | F, outbox biết giữ | Flush bỏ qua mục đang giữ; bộ chạy flush gọi lại đúng lúc hết hạn giữ. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f4.md` |
| F5 | F, xóa có hoàn tác | Lệnh xóa giữ 5 giây, gỡ lại được, thả sớm được; phiếu "Bản ghi" dùng nó và hiện toast "Đã xóa …". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f5.md` |
| F6 | F, kiểm cuối | Kiểu, test, build; trang fixture; phần của T20; Bước 45; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f6.md` |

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; mỗi khối có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f1.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `7dc67ee`), đã áp đúng các patch của plan này theo thứ tự, lấy lại từ chính tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** Không patch nào đụng API của Next (không `next/link`, không route, không `page.tsx`); các tệp bị sửa là luật thuần và component client đã có.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Sáu file plan F1–F6 (untracked) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan F6, Task 3). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan F6, Task 3. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần luật của R69, R70; phần unit của T17 |
| Task 2 | R69, R70; phần component của T17 |
| Task 3 | R71; test T18 |
| Plan F2 | R72, R78, R85; phần "lưu mới, sửa, hoàn tác sửa" của T19 |
| Plan F3 | R73; phần toast của R75; phần "bảng xác nhận xóa", "toast đóng lúc tới hạn" của T19 |
| Plan F4 | Phần flush của R75; R84; phần "flush bỏ qua", "flush được yêu cầu lúc tới hạn" của T19 |
| Plan F5 | R74, R75, R76, R77; phần còn lại của T19 |
| Plan F6 | Phần "phiếu Ghi bù" của T20; R90; T21; kiểm cuối mốc của §3.4; chuẩn bị M9 |
| Đã xong | R1–R8, R10–R43, R45–R64, R80–R83, R86–R89; T1–T16; M2 (plan A1 tới E4) |
| Chờ người dùng | M1, M3–M9 trên iPhone, ghi vào Bước 45 ở plan F6 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R69: bấm "Lưu" thì "không lưu mà hiện câu …" | Câu nhắc hiện sau lần bấm "Lưu" đầu tiên và mất ngay khi đã có thời lượng, không đợi lần bấm "Lưu" sau. Từ đó, hễ thời lượng lại thành "Chưa chọn" (gõ ô "Kết thúc" về đúng giờ bắt đầu, hoặc đổi loại rồi đổi lại) thì câu nhắc hiện lại ngay, không cần bấm "Lưu" lần nữa. Các câu lỗi khác của phiếu vẫn ở lại tới lần bấm "Lưu" kế tiếp như hiện tại | Câu "Chọn bé bú bao lâu…" nằm cạnh dòng "15 phút" vừa chọn là câu sai | gap filled — assistant |
| R69: "khi giờ kết thúc bằng giờ bắt đầu" | Đọc đúng chữ: gõ ô "Kết thúc" về đúng giờ bắt đầu thì lại là "Chưa chọn"; sửa ô "Bắt đầu" sớm hơn cũng là một cách chọn thời lượng | Một luật cho cả dòng chữ và câu nhắc (`lengthUnset`) | theo spec |
| R69 nêu hai câu, cho Bú mẹ và Ngủ | Loại khác không có câu nhắc: phiếu "Thêm bản ghi" chỉ có hai loại có thời lượng (`MANUAL_TYPES`) | Không bịa câu cho Hút sữa, Nằm sấp | theo spec |
| R70: "muộn hơn phút hiện tại" | "Phút hiện tại" đọc lúc bấm chip hoặc nút +/−, không phải lúc mở phiếu. `bắt đầu + k` đúng bằng phút hiện tại thì không lùi | Phiếu để mở 3 phút rồi mới chọn thì bản ghi vẫn kết thúc ở phút đang bấm | gap filled — assistant |
| R70: "Ngược lại: như hiện tại" | Sau khi đã lùi (ví dụ 14:45–15:00), bấm − một lần cho ra 14:45–14:59: giờ bắt đầu đứng yên, giờ kết thúc lùi lại. Bấm + thì giờ bắt đầu lùi tiếp | Đúng chữ của R70; báo người dùng ở plan F6 vì hai chiều không đối xứng | theo spec |
| R70 chỉ nói lúc chọn thời lượng | Sửa ô "Bắt đầu" sau khi đã chọn thời lượng vẫn như hiện tại (kết thúc = bắt đầu + k); nếu vì thế kết thúc rơi vào tương lai thì "Lưu" từ chối bằng câu "Giờ kết thúc không được ở tương lai" như hiện tại | Spec không đổi phần này | theo spec |
| R71: "nhãn nhìn thấy là 'Dừng', đậm 700" | Ở hàng "Bấm giờ" của Hôm nay nhãn của nút đang chạy thành đậm 700 (trước là 500 như các nút khác); trong bảng nút cộng nhãn đó vốn đã đậm, chỉ đổi chữ | Một kiểu cho hai nơi | theo spec |

## Contracts with Other Plans

**Consumes:** đã có trên `main`: `editTimes`, `editLength`, `openTimes`, `EditTimes`, `EditEvent` (`lib/rules/editTimes.ts`); `floorMinute` (`lib/rules/lateEntry.ts`); `MANUAL_TYPES`, `buildLogPatch` (`lib/rules/logForm.ts`); `isActionRunning`, `actionLabel`, `QUICK_ACTIONS` (`lib/rules/quickActions.ts`); `keptState`, `withKeptState` (`components/ui/testState.ts`); `findElements`, `hostElements` (`components/ui/testTree.ts`).

**Produces** (plan F2, F3, F5 và F6 dùng đúng các tên này):

- `lib/rules/editTimes.ts`: `EditEvent` có `{ kind: "minutes"; minutes: number; endBy?: Date }`; `LENGTH_UNSET = "Chưa chọn"`; `lengthUnset(times: EditTimes): boolean`; `lengthAsk(type: string, times: EditTimes): string | null`.
- `components/history/MinutesField.tsx`: prop `unset?: boolean`.
- `lib/rules/quickActions.ts`: `STOP_LABEL = "Dừng"`; `tileLabel(action: QuickAction, running: RunningLog[]): string`.
- `components/history/logeditsave.test.tsx`: tệp test của phiếu với hai lần ghi được thay bằng `vi.fn()` (`writes.save`, `writes.remove`), đồng hồ giả ở 15:00:20 ngày 2026-12-24 giờ Việt Nam, biến `seen.sheet` (props mà phiếu đưa cho `Sheet`), và các hàm `render`, `pickType`, `pressSave`, `lengthField`, `fields`, `alertOf`, `feed`. Plan F2, F3 và F5 thêm test vào tệp này.
- Nhánh sau plan này: 6 commit trên `7dc67ee`; `Test Files  253 passed (253)`, `Tests  2754 passed (2754)`.

---

### Task 1: Luật của bản ghi mới chưa có thời lượng (phần luật của spec R69, R70; phần unit của T17)

**Files:**

- Modify: `lib/rules/editTimes.ts`
- Test: `lib/rules/editTimes.test.ts`

**Interfaces:**

- Consumes: `floorMinute` (`lib/rules/lateEntry.ts`), đã có.
- Produces: `lengthUnset`, `lengthAsk`, `LENGTH_UNSET`, và `endBy` trên sự kiện `minutes` (Task 2 dùng).

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `0`; tsc sạch; Test Files 252 passed (252), Tests 2739 passed (2739). Hai dòng Status (spec dòng 3, plan này dòng 7) đều bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 7dc67ee..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `0`; `tsc --noEmit` không in lỗi; `Test Files  252 passed (252)`, `Tests  2739 passed (2739)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 3p docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md; sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f1.md`
Expected (not run here): hai dòng, cả hai bắt đầu bằng `**Status:** approved`. Nếu dòng của plan còn ghi `draft` thì dừng và hỏi người dùng: plan này chưa được duyệt. (Lúc viết plan dòng đó còn ghi `draft`.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply` áp sạch vào `lib/rules/editTimes.test.ts`.

`lib/rules/editTimes.test.ts`: một `describe` mới ở cuối tệp, "a new log", với một bản ghi mới mở lúc 15:00:20 (hai ô cùng ghi 15:00). Nó giữ các điều sau:

- R69: `lengthUnset` đúng khi hai giờ bằng nhau, kể cả khi ô "Kết thúc" được gõ lại về đúng giờ bắt đầu; sai khi đã chọn thời lượng, khi giờ bắt đầu bị sửa đi, khi một ô trống hoặc kết thúc trước bắt đầu. Thời lượng lúc đó vẫn là 0 phút, nên nút + bước lên được từ nó.
- R69: `lengthAsk` trả đúng hai câu của spec cho `breast` và `sleep`, và `null` khi đã có thời lượng hoặc với loại khác.
- R70: chọn 15 phút lúc 15:00 cho ra 14:45–15:00; lần chọn sau được đếm lùi từ phút của chính lần bấm đó (15:03:59 cho ra 14:43–15:03); `bắt đầu + k` đúng bằng phút hiện tại thì không lùi; còn trong quá khứ thì kết thúc = bắt đầu + k như cũ; ô "Bắt đầu" trống thì không làm gì.
- Hai test giữ phần không đổi (xanh cả trước lẫn sau patch 2): ô "Bắt đầu" phải có giờ; bản ghi đã lưu (sự kiện `minutes` không có `endBy`) không bị đếm lùi, và bản ghi đã lưu dài 0 phút vẫn đọc là "dưới 1 phút".

```diff
diff --git a/lib/rules/editTimes.test.ts b/lib/rules/editTimes.test.ts
index 9dfed1a..d34a96f 100644
--- a/lib/rules/editTimes.test.ts
+++ b/lib/rules/editTimes.test.ts
@@ -5,2 +5,5 @@ import {
   editTimes,
+  LENGTH_UNSET,
+  lengthAsk,
+  lengthUnset,
   openTimes,
@@ -166 +169,95 @@ describe("stepMinutes", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R69, R70 (T17): Ghi bù, a log written after the fact.
+describe("a new log", () => {
+  // Opened at 15:00:20: both fields read 15:00.
+  const NEW = openTimes(null, NOW);
+  const pick = (n: number, at: Date = NOW): EditEvent => ({
+    kind: "minutes",
+    minutes: n,
+    endBy: at,
+  });
+  const fields = (times: EditTimes) => [
+    times.startText.slice(11),
+    times.endText.slice(11),
+  ];
+
+  it("R69: has no length while its two times are the same", () => {
+    expect(lengthUnset(NEW)).toBe(true);
+    expect(LENGTH_UNSET).toBe("Chưa chọn");
+    // The length itself is still 0 minutes, so + can step up from it.
+    expect(editLength(NEW, false, NOW)).toEqual({
+      kind: "minutes",
+      minutes: 0,
+    });
+    expect(lengthUnset(run(NEW, pick(15)))).toBe(false);
+    expect(lengthUnset(run(NEW, start("14:40")))).toBe(false);
+    // Typed back onto the start: unset again.
+    expect(lengthUnset(run(NEW, pick(15), end("14:45")))).toBe(true);
+    // Not a length either, but not "the same time".
+    expect(lengthUnset(run(NEW, end("")))).toBe(false);
+    expect(lengthUnset(run(NEW, end("14:00")))).toBe(false);
+    expect(lengthUnset(run(NEW, start("")))).toBe(false);
+  });
+
+  it("R69: Lưu asks for the length, in the words of the type", () => {
+    expect(lengthAsk("breast", NEW)).toBe("Chọn bé bú bao lâu trước khi lưu");
+    expect(lengthAsk("sleep", NEW)).toBe("Chọn bé ngủ bao lâu trước khi lưu");
+    expect(lengthAsk("breast", run(NEW, pick(15)))).toBeNull();
+    expect(lengthAsk("sleep", run(NEW, start("14:40")))).toBeNull();
+    // Ghi bù offers no other timed type, and an instant log has no length.
+    for (const type of ["pump", "tummy", "diaper", "bottle"])
+      expect(lengthAsk(type, NEW), type).toBeNull();
+  });
+
+  it("R70: a length that would end after this minute ends at it, and the start moves back", () => {
+    const times = run(NEW, pick(15));
+    expect(fields(times)).toEqual(["14:45", "15:00"]);
+    expect(times.start).toEqual(vn(day("14:45:00")));
+    expect(times.end).toEqual(vn(day("15:00:00")));
+    expect(times.chosen).toBe(15);
+    expect(text(times)).toBe("15 phút");
+  });
+
+  it("R70: every later length is counted back from the minute of that press", () => {
+    const later = vn(day("15:03:59"));
+    expect(fields(run(NEW, pick(15), pick(20, later)))).toEqual([
+      "14:43",
+      "15:03",
+    ]);
+    // + from 15 minutes, still at 15:00.
+    expect(fields(run(NEW, pick(15), pick(16)))).toEqual(["14:44", "15:00"]);
+  });
+
+  it("R70: a length that ends by this minute counts from the start, as before", () => {
+    // Exactly this minute is not after it.
+    expect(fields(run(NEW, start("14:45"), pick(15)))).toEqual([
+      "14:45",
+      "15:00",
+    ]);
+    expect(fields(run(NEW, start("14:00"), pick(15)))).toEqual([
+      "14:00",
+      "14:15",
+    ]);
+    // − from 15 minutes: the start stands, the end comes back.
+    expect(fields(run(NEW, pick(15), pick(14)))).toEqual(["14:45", "14:59"]);
+    // One minute too long: counted back.
+    expect(fields(run(NEW, start("14:46"), pick(15)))).toEqual([
+      "14:45",
+      "15:00",
+    ]);
+  });
+
+  it("R70: the start field must hold a time, as before", () => {
+    const empty = run(NEW, start(""));
+    expect(run(empty, pick(15))).toBe(empty);
+  });
+
+  it("R70: a saved log is not counted back: its length runs from its start", () => {
+    const saved = openTimes(log("14:50", "14:50"), NOW);
+    expect(fields(run(saved, minutes(15)))).toEqual(["14:50", "15:05"]);
+    // A saved log of 0 minutes is not asked about either: the sheet asks
+    // only a new one.
+    expect(text(saved)).toBe("dưới 1 phút");
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: năm dòng × đúng năm tên trong Expected; Test Files 1 failed (1), Tests 5 failed | 18 passed (23). Đã commit `test(history): a new timed log has no length until one is chosen`.

Run: `bunx vitest run lib/rules/editTimes.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` ("R69: has no length while its two times are the same", "R69: Lưu asks for the length, in the words of the type", "R70: a length that would end after this minute ends at it, and the start moves back", "R70: every later length is counted back from the minute of that press", "R70: a length that ends by this minute counts from the start, as before"), `Test Files  1 failed (1)`, `Tests  5 failed | 18 passed (23)`.

```bash
git add lib/rules/editTimes.test.ts
git commit -m "test(history): a new timed log has no length until one is chosen" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết luật (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply` áp sạch vào `lib/rules/editTimes.ts`.

`lib/rules/editTimes.ts`: sự kiện `minutes` nhận thêm `endBy`. Có `endBy` thì `withLengthBy` làm việc: nếu `bắt đầu + k` muộn hơn phút của `endBy`, giờ kết thúc là phút đó và giờ bắt đầu là `kết thúc − k`; không thì gọi `withLength` như cũ. Không có `endBy` thì không gì đổi. Thêm `LENGTH_UNSET`, `lengthUnset`, `lengthAsk`.

```diff
diff --git a/lib/rules/editTimes.ts b/lib/rules/editTimes.ts
index e0e5221..9dffba8 100644
--- a/lib/rules/editTimes.ts
+++ b/lib/rules/editTimes.ts
@@ -1 +1,2 @@
+import { floorMinute } from "./lateEntry";
 import { fromVnLocalInput, toVnLocalInput } from "./time";
@@ -18,3 +19,5 @@ export type EditEvent =
   | { kind: "end"; text: string }
-  | { kind: "minutes"; minutes: number };
+  // `endBy` is the present moment, and is given for a new log only (spec
+  // 2026-12-24 lần 2, R70).
+  | { kind: "minutes"; minutes: number; endBy?: Date };
 export type EditLength =
@@ -55,2 +58,18 @@ function withLength(times: EditTimes, minutes: number): EditTimes {
 
+// Spec 2026-12-24 (lần 2) R70: on a new log a length that would end after
+// this minute ends at this minute, and the start moves back instead.
+function withLengthBy(times: EditTimes, minutes: number, now: Date): EditTimes {
+  const end = new Date(floorMinute(now.getTime()));
+  if (times.start.getTime() + minutes * MINUTE_MS <= end.getTime())
+    return withLength(times, minutes);
+  const start = new Date(end.getTime() - minutes * MINUTE_MS);
+  return {
+    startText: toVnLocalInput(start),
+    endText: toVnLocalInput(end),
+    start,
+    end,
+    chosen: minutes,
+  };
+}
+
 export function editTimes(times: EditTimes, event: EditEvent): EditTimes {
@@ -83,3 +102,6 @@ export function editTimes(times: EditTimes, event: EditEvent): EditTimes {
     case "minutes":
-      return valid(times.start) ? withLength(times, event.minutes) : times;
+      if (!valid(times.start)) return times;
+      return event.endBy
+        ? withLengthBy(times, event.minutes, event.endBy)
+        : withLength(times, event.minutes);
   }
@@ -113,2 +135,19 @@ export function editLengthText(length: EditLength): string {
 
+// Spec 2026-12-24 (lần 2) R69: a new timed log whose two times are the same
+// has no length yet. The sheet shows this in place of "dưới 1 phút".
+export const LENGTH_UNSET = "Chưa chọn";
+
+export function lengthUnset(times: EditTimes): boolean {
+  const { start, end } = times;
+  return valid(start) && end !== null && end.getTime() === start.getTime();
+}
+
+// R69: what "Lưu" answers while a new log has no length, or null when there
+// is nothing to ask. Ghi bù offers Bú mẹ and Ngủ only (MANUAL_TYPES).
+export function lengthAsk(type: string, times: EditTimes): string | null {
+  if (!lengthUnset(times)) return null;
+  if (type === "breast") return "Chọn bé bú bao lâu trước khi lưu";
+  return type === "sleep" ? "Chọn bé ngủ bao lâu trước khi lưu" : null;
+}
+
 // R27: the length after one press of − or +, or null when there is none.
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 252 passed (252), Tests 2746 passed (2746). Đã commit `feat(history): a new timed log has no length until one is chosen`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  252 passed (252)`, `Tests  2746 passed (2746)`.

```bash
git add lib/rules/editTimes.ts
git commit -m "feat(history): a new timed log has no length until one is chosen" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Phiếu "Thêm bản ghi" hỏi thời lượng và đếm lùi (spec R69, R70; phần component của T17)

**Files:**

- Modify: `components/history/LogEditSheet.tsx`, `components/history/MinutesField.tsx`
- Test: `components/history/logeditsave.test.tsx` (mới), `components/history/logedit.test.tsx`

**Interfaces:**

- Consumes: `lengthUnset`, `lengthAsk`, `LENGTH_UNSET`, `endBy` (Task 1).
- Produces: `MinutesField` nhận `unset?: boolean`; tệp `components/history/logeditsave.test.tsx` với các hàm ghi ở Contracts with Other Plans.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply` áp sạch vào `components/history/logedit.test.tsx` và tệp mới `components/history/logeditsave.test.tsx`.

Tệp mới `components/history/logeditsave.test.tsx` vẽ `LogEditSheet` thật bằng `renderToStaticMarkup`, với `useSaveLog` và `useDeleteLog` được thay bằng hai `vi.fn()`: nhờ đó test nói được "không lưu" và "lưu đúng thứ này", thay vì chỉ đọc chữ trên phiếu. Đồng hồ giả đứng ở 15:00:20 giờ Việt Nam. `useState` được giữ qua các lần vẽ bằng `withKeptState` như `logedit.test.tsx`; mỗi lần vẽ đi qua `render()` để `keptState.rewind()` được gọi.

- R69: phiếu mới ghi "Chưa chọn", không ghi "dưới 1 phút"; bấm "Lưu" thì `save` không được gọi và câu `role="alert"` là "Chọn bé bú bao lâu trước khi lưu"; đổi loại sang Ngủ thì câu thành "Chọn bé ngủ bao lâu trước khi lưu".
- R69, R70: chọn "15p" (gọi `onMinutes(15)` của `MinutesField`, như chip làm) thì câu nhắc mất, phiếu ghi "15 phút", hai ô giờ là 14:45 và 15:00; bấm "Lưu" thì `save` được gọi đúng một lần với `started_at` 07:45 UTC và `ended_at` 08:00 UTC.
- R70: nút + bước từ "Chưa chọn" lên "1 phút" (14:59–15:00), rồi "2 phút" (14:58–15:00); nút − không làm gì.
- R69: loại không có thời lượng (Tắm) không bị hỏi và lưu được ngay (xanh cả trước lẫn sau patch 4: hôm nay nó cũng lưu được).
- Hai test giữ "Phiếu Bản ghi không đổi" (xanh cả trước lẫn sau patch 4): bản ghi đã lưu dài 0 phút vẫn ghi "dưới 1 phút" và lưu được như nó đang có; chọn "15p" trên bản ghi đã lưu bắt đầu lúc 14:50 cho ra 14:50–15:05, và "Lưu" từ chối bằng câu "Giờ kết thúc không được ở tương lai" như hiện tại.

Trong `components/history/logedit.test.tsx`, một dòng cũ đổi theo R69: phiếu mới ghi "Chưa chọn" thay cho "dưới 1 phút".

```diff
diff --git a/components/history/logedit.test.tsx b/components/history/logedit.test.tsx
index 5bad141..379dd40 100644
--- a/components/history/logedit.test.tsx
+++ b/components/history/logedit.test.tsx
@@ -165,4 +165,5 @@ describe("LogEditSheet", () => {
     expect(render({ log: breast, canModify: false })).not.toContain("bao lâu?");
-    // Ghi bù opens at this minute, 0 minutes long.
-    expect(render({})).toContain(">dưới 1 phút</span>");
+    // Ghi bù opens at this minute, with no length yet (spec 2026-12-24 lần
+    // 2, R69).
+    expect(render({})).toContain(">Chưa chọn</span>");
   });
diff --git a/components/history/logeditsave.test.tsx b/components/history/logeditsave.test.tsx
new file mode 100644
index 0000000..949fdc0
--- /dev/null
+++ b/components/history/logeditsave.test.tsx
@@ -0,0 +1,200 @@
+import type { ComponentProps } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+import type { Sheet } from "@/components/ui/Sheet";
+import { keptState } from "@/components/ui/testState";
+import { findElements, hostElements } from "@/components/ui/testTree";
+import type { LogRow } from "@/lib/supabase/rows";
+import { LogEditSheet } from "./LogEditSheet";
+import { MinutesField } from "./MinutesField";
+
+// The writes of the sheet, in place of the outbox: what "Lưu" would queue.
+const writes = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn() }));
+const seen = vi.hoisted(() => ({
+  sheet: null as ComponentProps<typeof Sheet> | null,
+}));
+vi.mock("react", async (importOriginal) => {
+  const { withKeptState } = await import("@/components/ui/testState");
+  return withKeptState(await importOriginal<typeof import("react")>());
+});
+vi.mock("@/lib/data/logs", () => ({
+  useSaveLog: () => ({ mutate: writes.save, isPending: false }),
+  useDeleteLog: () => ({ mutate: writes.remove, isPending: false }),
+}));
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
+
+// 15:00:20 in Vietnam: a new log opens with both fields at 15:00.
+const NOW = new Date("2026-12-24T15:00:20+07:00");
+
+beforeEach(() => {
+  vi.useFakeTimers();
+  vi.setSystemTime(NOW);
+  keptState.reset();
+  seen.sheet = null;
+  writes.save.mockReset();
+  writes.remove.mockReset();
+});
+afterEach(() => {
+  vi.useRealTimers();
+});
+
+const render = (props: Partial<ComponentProps<typeof LogEditSheet>> = {}) => {
+  keptState.rewind();
+  return renderToStaticMarkup(
+    <LogEditSheet
+      babyId="b1"
+      userId="u1"
+      log={null}
+      canModify
+      who="Mẹ"
+      recentLogs={[]}
+      onClose={() => {}}
+      {...props}
+    />,
+  );
+};
+
+function pickType(type: string) {
+  const [select] = hostElements(seen.sheet?.children, "select");
+  (select.props.onChange as (e: unknown) => void)({ target: { value: type } });
+}
+
+function pressSave() {
+  const [form] = hostElements(seen.sheet?.children, "form");
+  (form.props.onSubmit as (e: unknown) => void)({ preventDefault() {} });
+}
+
+const lengthField = () =>
+  findElements(seen.sheet?.children, (el) => el.type === MinutesField)[0]
+    .props as unknown as ComponentProps<typeof MinutesField>;
+
+// The two datetime-local fields, as "HH:mm".
+const fields = (html: string) =>
+  [...html.matchAll(/type="datetime-local"[^>]*value="[^"]*T([^"]*)"/g)].map(
+    (m) => m[1],
+  );
+const alertOf = (html: string) =>
+  /<p role="alert"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? null;
+
+const feed = (start: string, end: string | null) =>
+  ({
+    id: "f1",
+    baby_id: "b1",
+    type: "breast",
+    started_at: new Date(`2026-12-24T${start}+07:00`).toISOString(),
+    ended_at: end && new Date(`2026-12-24T${end}+07:00`).toISOString(),
+    details: { side: "left" },
+    note: null,
+    created_by: "u1",
+    created_at: "2026-12-24T07:00:00.000Z",
+    updated_at: "2026-12-24T07:00:00.000Z",
+  }) as LogRow;
+
+// Spec 2026-12-24 (lần 2) R69, R70 (T17).
+describe("LogEditSheet: Ghi bù, a new timed log", () => {
+  it("R69: reads Chưa chọn, and Lưu asks for the length instead of saving", () => {
+    const opened = render();
+    expect(opened).toContain(">Chưa chọn</span>");
+    expect(opened).not.toContain("dưới 1 phút");
+    expect(fields(opened)).toEqual(["15:00", "15:00"]);
+    expect(alertOf(opened)).toBeNull();
+    pressSave();
+    expect(writes.save).not.toHaveBeenCalled();
+    expect(alertOf(render())).toBe("Chọn bé bú bao lâu trước khi lưu");
+    pickType("sleep");
+    expect(alertOf(render())).toBe("Chọn bé ngủ bao lâu trước khi lưu");
+    pressSave();
+    expect(writes.save).not.toHaveBeenCalled();
+  });
+
+  it("R69, R70: a chosen length takes the line away, counts back from this minute, and Lưu saves", () => {
+    render();
+    pressSave();
+    render();
+    lengthField().onMinutes(15);
+    const chosen = render();
+    expect(alertOf(chosen)).toBeNull();
+    expect(chosen).toContain(">15 phút</span>");
+    expect(chosen).not.toContain("Chưa chọn");
+    expect(fields(chosen)).toEqual(["14:45", "15:00"]);
+    pressSave();
+    expect(writes.save).toHaveBeenCalledOnce();
+    expect(writes.save.mock.calls[0][0]).toEqual({
+      id: null,
+      type: "breast",
+      patch: {
+        started_at: "2026-12-24T07:45:00.000Z",
+        ended_at: "2026-12-24T08:00:00.000Z",
+        details: { side: "left" },
+        note: null,
+      },
+    });
+  });
+
+  it("R70: + steps up from Chưa chọn, counted back as well", () => {
+    render();
+    expect(lengthField().onStep(-1)).toBe(false);
+    expect(lengthField().onStep(1)).toBe(true);
+    const one = render();
+    expect(one).toContain(">1 phút</span>");
+    expect(fields(one)).toEqual(["14:59", "15:00"]);
+    expect(lengthField().onStep(1)).toBe(true);
+    expect(fields(render())).toEqual(["14:58", "15:00"]);
+  });
+
+  it("R69: a log without a timer is not asked", () => {
+    render();
+    pickType("bath");
+    const bath = render();
+    expect(bath).not.toContain("Chưa chọn");
+    pressSave();
+    expect(writes.save).toHaveBeenCalledOnce();
+    expect(writes.save.mock.calls[0][0]).toMatchObject({
+      id: null,
+      type: "bath",
+      patch: {
+        started_at: "2026-12-24T08:00:00.000Z",
+        ended_at: "2026-12-24T08:00:00.000Z",
+      },
+    });
+  });
+});
+
+// R69, R70: "Phiếu Bản ghi không đổi".
+describe("LogEditSheet: the sheet of a saved log is as before", () => {
+  it("a log of 0 minutes reads dưới 1 phút and saves as it is", () => {
+    const log = feed("14:50:00", "14:50:00");
+    const html = render({ log });
+    expect(html).toContain(">dưới 1 phút</span>");
+    expect(html).not.toContain("Chưa chọn");
+    pressSave();
+    expect(writes.save).toHaveBeenCalledOnce();
+    expect(writes.save.mock.calls[0][0]).toMatchObject({
+      id: "f1",
+      patch: { started_at: log.started_at, ended_at: log.ended_at },
+    });
+    expect(alertOf(render({ log }))).toBeNull();
+  });
+
+  it("a chosen length runs from the start, also past this minute", () => {
+    const log = feed("14:50:00", "14:50:00");
+    render({ log });
+    lengthField().onMinutes(15);
+    const html = render({ log });
+    expect(fields(html)).toEqual(["14:50", "15:05"]);
+    pressSave();
+    expect(writes.save).not.toHaveBeenCalled();
+    expect(alertOf(render({ log }))).toBe(
+      "Giờ kết thúc không được ở tương lai",
+    );
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: bốn dòng × đúng bốn tên trong Expected; Test Files 2 failed (2), Tests 4 failed | 16 passed (20). Đã commit `test(history): Ghi bù asks for the length and counts it back from this minute`.

Run: `bunx vitest run components/history/logedit.test.tsx components/history/logeditsave.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bốn dòng `×` ("R69: reads Chưa chọn, and Lưu asks for the length instead of saving", "R69, R70: a chosen length takes the line away, counts back from this minute, and Lưu saves", "R70: + steps up from Chưa chọn, counted back as well", "no length for a log without a timer, or when only looking"), `Test Files  2 failed (2)`, `Tests  4 failed | 16 passed (20)`.

```bash
git add components/history/logedit.test.tsx components/history/logeditsave.test.tsx
git commit -m "test(history): Ghi bù asks for the length and counts it back from this minute" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa phiếu (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply` áp sạch vào `components/history/LogEditSheet.tsx` và `components/history/MinutesField.tsx`.

`LogEditSheet`: một state `asked` (đã bấm "Lưu" khi chưa có thời lượng). Câu nhắc là `lengthLine`, tính lại ở mỗi lần vẽ từ `asked`, loại và hai giờ, nên nó tự mất khi có thời lượng; nó được vẽ ở đúng chỗ của câu lỗi (`role="alert"`, trên nút "Lưu"), và khi có cả hai thì chỉ nó được vẽ (`lengthLine ?? message`). `submit` dừng ở đầu khi bản ghi là mới và `lengthAsk` còn trả câu nhắc. `chooseMinutes` đưa `endBy: new Date()` vào sự kiện `minutes` chỉ khi `log` là `null`; chip và nút +/− cùng đi qua nó. `MinutesField` nhận `unset` và ghi `LENGTH_UNSET` thay cho `editLengthText`.

```diff
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 6170d9c..5199f54 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -15,2 +15,4 @@ import {
   editTimes,
+  lengthAsk,
+  lengthUnset,
   openTimes,
@@ -73,2 +75,5 @@ export function LogEditSheet({
   const [message, setMessage] = useState<string | null>(null);
+  // Spec 2026-12-24 (lần 2) R69: "Lưu" was pressed on a new log that had no
+  // length; the line that asks for one stays until one is chosen.
+  const [asked, setAsked] = useState(false);
   // What the form held when it opened, to tell whether the user has changed anything.
@@ -94,2 +99,3 @@ export function LogEditSheet({
   const category = categoryOf(type);
+  const lengthLine = asked && !log ? lengthAsk(type, times) : null;
 
@@ -110,2 +116,12 @@ export function LogEditSheet({
 
+  // R70: on a new log the length is counted back from this minute when it
+  // would end after it; a saved log keeps its start.
+  function chooseMinutes(minutes: number) {
+    edit(
+      log
+        ? { kind: "minutes", minutes }
+        : { kind: "minutes", minutes, endBy: new Date() },
+    );
+  }
+
   function step(dir: -1 | 1): boolean {
@@ -116,3 +132,3 @@ export function LogEditSheet({
     if (minutes === null) return false;
-    edit({ kind: "minutes", minutes });
+    chooseMinutes(minutes);
     return true;
@@ -122,2 +138,7 @@ export function LogEditSheet({
     event.preventDefault();
+    if (!log && lengthAsk(type, times) !== null) {
+      setAsked(true);
+      setMessage(null);
+      return;
+    }
     const built = buildLogPatch({
@@ -182,5 +203,5 @@ export function LogEditSheet({
             <MedicineWarnings warnings={warnings} />
-            {message && (
+            {(lengthLine ?? message) && (
               <p role="alert" className="text-[15px] text-danger">
-                {message}
+                {lengthLine ?? message}
               </p>
@@ -269,4 +290,5 @@ export function LogEditSheet({
                 length={editLength(times, allowOpenEnd, new Date())}
+                unset={!log && lengthUnset(times)}
                 disabled={!startValid}
-                onMinutes={(minutes) => edit({ kind: "minutes", minutes })}
+                onMinutes={chooseMinutes}
                 onStep={step}
diff --git a/components/history/MinutesField.tsx b/components/history/MinutesField.tsx
index f5b9cb6..79699e5 100644
--- a/components/history/MinutesField.tsx
+++ b/components/history/MinutesField.tsx
@@ -5,2 +5,3 @@ import {
   editLengthText,
+  LENGTH_UNSET,
   stepMinutes,
@@ -23,2 +24,3 @@ export function MinutesField({
   length,
+  unset = false,
   disabled,
@@ -29,2 +31,4 @@ export function MinutesField({
   length: EditLength;
+  // Spec 2026-12-24 (lần 2) R69: a new log whose length was not chosen yet.
+  unset?: boolean;
   // True while the start field holds no valid time (R26).
@@ -70,3 +74,3 @@ export function MinutesField({
         <span className="text-base font-bold text-ink">
-          {editLengthText(length)}
+          {unset ? LENGTH_UNSET : editLengthText(length)}
         </span>
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 253 passed (253), Tests 2752 passed (2752). Đã commit `feat(history): Ghi bù asks for the length and counts it back from this minute`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  253 passed (253)`, `Tests  2752 passed (2752)`.

```bash
git add components/history/LogEditSheet.tsx components/history/MinutesField.tsx
git commit -m "feat(history): Ghi bù asks for the length and counts it back from this minute" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: Nút bấm giờ đang chạy ghi "Dừng" (spec R71; test T18)

**Files:**

- Modify: `lib/rules/quickActions.ts`, `components/home/TimerButtons.tsx`, `components/actions/ActionSheet.tsx`
- Test: `lib/rules/quickActions.test.ts`, `components/home/buttons.test.tsx`, `components/actions/actionsheet.test.tsx`

**Interfaces:**

- Consumes: `isActionRunning`, `QuickAction` (`lib/rules/quickActions.ts`), đã có.
- Produces: `STOP_LABEL`, `tileLabel(action, running)`.

- [x] **Step 1: Viết test (patch 5)**

Kết quả khi thực thi: patch 5 lấy bằng `kb_patch 5`, `git apply` áp sạch vào ba tệp test (`actionsheet.test.tsx`, `buttons.test.tsx`, `quickActions.test.ts`).

- `lib/rules/quickActions.test.ts`: `tileLabel` trả "Dừng" cho nút có đồng hồ đang chạy (bú trái đang chạy thì chỉ nút "Bú trái"), tên của nút cho mọi nút khác, và tên của nút cho cả 14 hành động khi không có gì chạy.
- `components/home/buttons.test.tsx`: hàng "Bấm giờ" với bú trái đang chạy có năm nhãn "Dừng", "Bú phải", "Ngủ", "Hút sữa", "Nằm sấp"; chỉ "Dừng" mang `font-bold`, bốn nhãn kia `font-medium`; không còn chữ "Bú trái" nhìn thấy; `aria-label` vẫn là "Dừng bú trái".
- `components/actions/actionsheet.test.tsx`: test cũ "…Dừng … is only read out" đổi theo R71: nhãn đậm của nút đang chạy là "Dừng" (trước là "Bú trái"), có đúng một nhãn "Dừng", vòng viền và `aria-label` như cũ.

```diff
diff --git a/components/actions/actionsheet.test.tsx b/components/actions/actionsheet.test.tsx
index 89c8d8e..23576e6 100644
--- a/components/actions/actionsheet.test.tsx
+++ b/components/actions/actionsheet.test.tsx
@@ -116,3 +116,5 @@ describe("QuickActionGrid", () => {
 
-  it("a running timer rings its circle and bolds its label; Dừng … is only read out", () => {
+  // Spec 2026-12-24 (lần 2) R71 (T18): the label is "Dừng"; the name of
+  // the timer is read out.
+  it("a running timer rings its circle and reads Dừng in bold; Dừng … is read out", () => {
     const running = renderToStaticMarkup(
@@ -123,3 +125,2 @@ describe("QuickActionGrid", () => {
     expect(running).toContain('aria-label="Bú phải"');
-    expect(running).not.toContain(">Dừng");
     expect(running).toContain(
@@ -129,4 +130,6 @@ describe("QuickActionGrid", () => {
     expect(running).toContain(
-      '<span class="text-xs leading-4 font-bold whitespace-nowrap text-ink">Bú trái</span>',
+      '<span class="text-xs leading-4 font-bold whitespace-nowrap text-ink">Dừng</span>',
     );
+    expect(running).not.toContain(">Bú trái<");
+    expect(running.match(/>Dừng</g)).toHaveLength(1);
     expect(running.match(/font-bold whitespace-nowrap text-ink/g)).toHaveLength(
diff --git a/components/home/buttons.test.tsx b/components/home/buttons.test.tsx
index 355a268..e6d5811 100644
--- a/components/home/buttons.test.tsx
+++ b/components/home/buttons.test.tsx
@@ -61,2 +61,24 @@ describe("TimerButtons", () => {
 
+  // Spec 2026-12-24 (lần 2) R71 (T18).
+  it("writes Dừng in bold under the running timer; the name is still read out", () => {
+    const html = renderToStaticMarkup(
+      <TimerButtons running={[leftFeed]} busy={false} onTimer={() => {}} />,
+    );
+    const labels = [
+      ...html.matchAll(
+        /<span class="text-xs leading-4 (font-[a-z]+) text-ink">([^<]+)</g,
+      ),
+    ].map((m) => [m[2], m[1]]);
+    expect(labels).toEqual([
+      ["Dừng", "font-bold"],
+      ["Bú phải", "font-medium"],
+      ["Ngủ", "font-medium"],
+      ["Hút sữa", "font-medium"],
+      ["Nằm sấp", "font-medium"],
+    ]);
+    expect(html).not.toContain(">Bú trái<");
+    expect(html).toContain('aria-label="Dừng bú trái"');
+    expect(html.match(/<button/g)).toHaveLength(5);
+  });
+
   it("presses the timer's button, and is disabled while busy", () => {
diff --git a/lib/rules/quickActions.test.ts b/lib/rules/quickActions.test.ts
index e2c5abd..21bfe8c 100644
--- a/lib/rules/quickActions.test.ts
+++ b/lib/rules/quickActions.test.ts
@@ -12,2 +12,3 @@ import {
   shouldAskPumpAmounts,
+  tileLabel,
   type QuickActionGroup,
@@ -190,2 +191,16 @@ describe("running state", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R71: "Dừng nằm sấp" does not fit under a 58 px
+  // tile, so the tile says the one word and the name is read out.
+  it("under its tile a running timer shows Dừng, the others their name", () => {
+    expect(tileLabel(byKey("breast-left"), [leftFeed])).toBe("Dừng");
+    expect(tileLabel(byKey("breast-right"), [leftFeed])).toBe("Bú phải");
+    expect(tileLabel(byKey("sleep"), [leftFeed])).toBe("Ngủ");
+    expect(
+      tileLabel(byKey("tummy"), [{ id: "t", type: "tummy", details: {} }]),
+    ).toBe("Dừng");
+    expect(tileLabel(byKey("diaper"), [leftFeed])).toBe("Thay tã");
+    for (const action of QUICK_ACTIONS)
+      expect(tileLabel(action, []), action.key).toBe(action.label);
+  });
 });
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: ba dòng × đúng ba tên trong Expected; Test Files 3 failed (3), Tests 3 failed | 48 passed (51). Đã commit `test(home): a running timer's button reads Dừng`.

Run: `bunx vitest run lib/rules/quickActions.test.ts components/home/buttons.test.tsx components/actions/actionsheet.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: ba dòng `×` ("under its tile a running timer shows Dừng, the others their name", "writes Dừng in bold under the running timer; the name is still read out", "a running timer rings its circle and reads Dừng in bold; Dừng … is read out"), `Test Files  3 failed (3)`, `Tests  3 failed | 48 passed (51)`.

```bash
git add lib/rules/quickActions.test.ts components/home/buttons.test.tsx components/actions/actionsheet.test.tsx
git commit -m "test(home): a running timer's button reads Dừng" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi nhãn (patch 6)**

Kết quả khi thực thi: patch 6 lấy bằng `kb_patch 6`, `git apply` áp sạch vào `ActionSheet.tsx`, `TimerButtons.tsx` và `lib/rules/quickActions.ts`.

`lib/rules/quickActions.ts` có `STOP_LABEL` và `tileLabel`. `TimerButtons` và nút tròn của `ActionSheet` vẽ `tileLabel(action, running)` thay cho `action.label`; ở `TimerButtons` nhãn của nút đang chạy thêm `font-bold`. Vòng viền (`CATEGORY_RING`) và `aria-label` (`actionLabel`) không bị đụng.

```diff
diff --git a/components/actions/ActionSheet.tsx b/components/actions/ActionSheet.tsx
index 0875be1..ae3fc24 100644
--- a/components/actions/ActionSheet.tsx
+++ b/components/actions/ActionSheet.tsx
@@ -13,2 +13,3 @@ import {
   sheetGroups,
+  tileLabel,
   type QuickAction,
@@ -42,3 +43,4 @@ export function QuickActionGrid({
 }) {
-  // Like TimerButtons: "Dừng …" is only read out, the label keeps the name.
+  // Like TimerButtons: a running timer's label is "Dừng" (spec 2026-12-24
+  // lần 2, R71); "Dừng …" with its name is read out.
   const roundButton = (action: QuickAction) => {
@@ -80,3 +82,3 @@ export function QuickActionGrid({
         >
-          {action.label}
+          {tileLabel(action, running)}
         </span>
diff --git a/components/home/TimerButtons.tsx b/components/home/TimerButtons.tsx
index 7290431..02755dd 100644
--- a/components/home/TimerButtons.tsx
+++ b/components/home/TimerButtons.tsx
@@ -8,2 +8,3 @@ import {
   QUICK_ACTIONS,
+  tileLabel,
   type QuickAction,
@@ -86,4 +87,10 @@ export function TimerButtons({
               </span>
-              <span className="text-xs leading-4 font-medium text-ink">
-                {action.label}
+              <span
+                className={cx(
+                  "text-xs leading-4",
+                  on ? "font-bold" : "font-medium",
+                  "text-ink",
+                )}
+              >
+                {tileLabel(action, running)}
               </span>
diff --git a/lib/rules/quickActions.ts b/lib/rules/quickActions.ts
index 625ad55..26ec076 100644
--- a/lib/rules/quickActions.ts
+++ b/lib/rules/quickActions.ts
@@ -219,2 +219,11 @@ export function actionLabel(
 
+// Spec 2026-12-24 (lần 2) R71: what a timer button shows under its tile.
+// While its timer runs that is the one word "Dừng": "Dừng nằm sấp" does not
+// fit under a 58 px tile. `actionLabel` is what is read out.
+export const STOP_LABEL = "Dừng";
+
+export function tileLabel(action: QuickAction, running: RunningLog[]): string {
+  return isActionRunning(action, running) ? STOP_LABEL : action.label;
+}
+
 // Only whoever may edit the log is asked for ml (RLS: the owner or the log's creator).
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 253 passed (253), Tests 2754 passed (2754). Đã commit `feat(home): a running timer's button reads Dừng`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  253 passed (253)`, `Tests  2754 passed (2754)`.

```bash
git add lib/rules/quickActions.ts components/home/TimerButtons.tsx components/actions/ActionSheet.tsx
git commit -m "feat(home): a running timer's button reads Dừng" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan**

Kết quả khi thực thi: `6`; `0` (không còn gì chưa commit ngoài các file plan).

Run: `git log --oneline 7dc67ee..HEAD | wc -l && git status --short | grep -v "^?? docs/blueprint/plans/" | wc -l`
Expected: `6`; `0` (không còn gì chưa commit ngoài các file plan).

Phiếu và hai hàng nút được đi thật trên trình duyệt, ở 390×844 và 375×812, trong plan F6 (trang fixture): ở đó "Chưa chọn", câu nhắc, 14:45–15:00 và nhãn "Dừng" được đọc từ màn hình thật. Plan này dừng ở test.
