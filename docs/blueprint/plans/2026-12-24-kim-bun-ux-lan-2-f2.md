# Kim Bun — UX lần 2, plan F2: thông báo có "Hoàn tác" sau khi phiếu "Thêm bản ghi" và "Bản ghi" lưu xong Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25)

**Status:** approved 2026-12-25

**Goal:** Sau khi phiếu "Thêm bản ghi" hoặc "Bản ghi" lưu xong và đóng, ba mẹ thấy một thông báo như sau khi ghi nhanh: bản ghi mới là "Đã ghi {mô tả} lúc {HH:mm}", "Hoàn tác" xóa đúng bản ghi đó; bản ghi sửa là "Đã sửa {mô tả}", "Hoàn tác" ghi lại đúng giá trị trước khi sửa. "Hoàn tác" của một bản ghi sửa bị từ chối, kèm lý do, khi bản ghi không còn trong danh sách nào, hoặc khi nó từng đang chạy mà nay có đồng hồ khác cùng loại đang chạy.

**Architecture:** `lib/rules/undo.ts` có thêm một kiểu hoàn tác, `restore`, hai hàm dựng thông báo (`loggedToast`, `editedToast`) và một hàm thuần `undoStep` quyết định một lần bấm "Hoàn tác" làm gì (xóa, ghi lại, hay từ chối với lý do); phần quyết định đang nằm trong `QuickActions.showUndo` được chuyển vào đó. `useSaveLog` trả về id của dòng vừa ghi (hàm `saveLog`), để thông báo của bản ghi mới biết xóa dòng nào. `QuickActionsProvider` đưa `showUndo` ra cho các trang; `HomeScreen` và `HistoryScreen` chuyển nó cho `LogSheets`, rồi `LogEditSheet` gọi nó ngay trước khi đóng.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), TanStack Query 5.105.0, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan F1 (6 commit trên `main` @ `7dc67ee`). Baseline: `Test Files  253 passed (253)`, `Tests  2754 passed (2754)`.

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
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `7dc67ee`), đã áp đúng các patch của plan F1 rồi của plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Kiểu ở trạng thái đỏ.** Sau mỗi commit test và trước patch mã kế tiếp, `bun run typecheck` báo lỗi (test gọi những tên chưa có). Chỉ chạy `typecheck` ở các bước ghi nó.
- **Next.js.** Không patch nào đụng API của Next; các tệp bị sửa là luật thuần, hook dữ liệu và component client đã có.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Sáu file plan F1–F6 (untracked) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan F6, Task 3). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan F6, Task 3.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần luật của R72, R78, R85; phần unit của T19 (lưu mới, sửa, hoàn tác sửa, bị chặn, không còn trong bộ nhớ đệm) |
| Task 2 | Phần dữ liệu của R72: lần lưu trả về id của dòng |
| Task 3 | R72, R78, R85; phần component của T19 cho ba yêu cầu đó |
| Plan F1 | R69, R70, R71; T17, T18 |
| Plan F3 | R73; phần toast của R75 |
| Plan F4 | Phần flush của R75; R84 |
| Plan F5 | R74, R75, R76, R77; phần còn lại của T19 |
| Plan F6 | Phần "phiếu Ghi bù" của T20; R90; T21; kiểm cuối mốc của §3.4; chuẩn bị M9 |
| Đã xong | R1–R8, R10–R43, R45–R64, R80–R83, R86–R89; T1–T16; M2 (plan A1 tới E4) |
| Chờ người dùng | M1, M3–M9 trên iPhone, ghi vào Bước 45 ở plan F6 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R72: `Đã sửa {mô tả}`, `{mô tả}` "lấy như toast ghi nhanh đang lấy" | `{mô tả}` tả bản ghi như vừa được lưu (sau khi sửa), cắt ở 60 ký tự như mọi toast. Bản ghi còn đang chạy thì thời lượng tính tới lúc bấm "Lưu": "Đã sửa Ngủ · 45 phút (đang chạy)" | Spec không nói tả bản trước hay bản sau; thông báo nói về điều vừa xảy ra | gap filled — assistant |
| R72 không nói trường hợp bấm "Lưu" mà không đổi gì | Vẫn hiện "Đã sửa …"; "Hoàn tác" ghi lại đúng các giá trị cũ, tức không đổi gì | Phiếu hôm nay cũng xếp một lần ghi trong trường hợp này; không thêm luật so sánh | gap filled — assistant |
| R72: "Hoàn tác" của bản ghi mới "xóa bản ghi đó" | Xóa ngay bằng lệnh xóa thường (không giữ 5 giây, không có thông báo thứ hai), như "Hoàn tác" của ghi nhanh | R72 ghi "như ghi nhanh"; lệnh xóa có giữ của R74 là cho nút "Xóa bản ghi" | theo spec |
| R78: "đang có một bản ghi khác cùng loại chưa kết thúc" | Danh sách đồng hồ đang chạy là danh sách `QuickActionsProvider` đang giữ lúc bấm "Hoàn tác" (nhật ký 72 giờ và mọi bản ghi chưa kết thúc), như "Hoàn tác" của một lần dừng | Cùng nguồn với `resumeBlocked` | theo spec |
| R78 và R85 cùng đúng | R85 được xét trước: báo "bản ghi không còn nữa" | Không còn bản ghi thì không có gì để chặn | gap filled — assistant |
| R85: "không còn trong bất kỳ danh sách nào của bộ nhớ đệm" | Làm đúng chữ. Hệ quả: nếu một lần sửa đưa giờ bắt đầu ra ngoài mọi danh sách đang tải (ví dụ lùi hơn 7 ngày khi Nhật ký mới tải trang đầu), thì sau khi lần sửa được gửi, lần tải lại bỏ dòng đó khỏi bộ nhớ đệm, và "Hoàn tác" trả lời "bản ghi không còn nữa" dù bản ghi vẫn còn trên máy chủ. (Suy ra từ mã, chưa thử trên trình duyệt.) | Phép kiểm của R85 là bộ nhớ đệm, không phải máy chủ; báo người dùng ở plan F6 | theo spec |
| R72: thông báo "như ghi nhanh" | `LogEditSheet` không tự hiện thông báo: nó dựng `UndoToast` và gọi `onSaved`; `HomeScreen` và `HistoryScreen` đưa `showUndo` của `QuickActionsProvider` vào. Thông báo hiện ngay trước khi phiếu đóng, nên khoảng 0,3 giây đầu nó nằm dưới lớp phiếu đang trượt xuống, như thông báo của "Ghi sau" | Một chỗ duy nhất biết làm "Hoàn tác" | cách làm — assistant |
| §3.4: phần tương tác của toast là hàm thuần | Phần quyết định của `showUndo` (xóa, chạy tiếp, bị chặn) chuyển vào `undoStep`; hành vi của hai kiểu cũ (`delete`, `resume`) không đổi, có test giữ | Một hàm thuần cho cả ba kiểu hoàn tác | cách làm — assistant |
| R72: "Hoàn tác" xóa bản ghi mới | `useSaveLog` trả về id của dòng (trước không trả gì), qua hàm mới `saveLog` | Phiếu tự sinh id ở trong hook; thông báo cần id đó | cách làm — assistant |

## Contracts with Other Plans

**Consumes:** plan F1: `components/history/logeditsave.test.tsx` và các hàm của nó (`render`, `pickType`, `pressSave`, `lengthField`, `feed`, `alertOf`, `writes.save`). Đã có trên `main`: `savedMessage`, `toastText`, `resumeBlocked`, `resumePatch`, `RESUME_BLOCKED`, `StoppedLog`, `instantToast`, `timedToast` (`lib/rules/undo.ts`); `LogPatch` (`lib/rules/logForm.ts`); `RunningLog` (`lib/rules/timer.ts`); `cacheHasLog` (`lib/data/logCache.ts`); `logsKey`, `enqueueLogChange`; `useToast`.

**Produces** (plan F5 và F6 dùng đúng các tên và kiểu này):

- `lib/rules/undo.ts`:
  - `EditedLog = StoppedLog & { ended_at: string | null }`.
  - `Undo = { kind: "delete"; id: string } | { kind: "resume"; log: StoppedLog } | { kind: "restore"; log: EditedLog }`; `UndoToast = { message: string; undo: Undo }`.
  - `loggedToast(saved: { id: string; type: string; patch: LogPatch }): UndoToast`; `editedToast(before: EditedLog, patch: LogPatch, now: Date): UndoToast`.
  - `restorePatch(log: EditedLog): LogPatch`; `restoreBlocked(running: RunningLog[], log: EditedLog): boolean`; `RESTORE_GONE = "bản ghi không còn nữa"`.
  - `UndoStep = { kind: "delete"; id: string } | { kind: "save"; id: string; type: string; patch: LogPatch } | { kind: "refuse"; reason: string }`; `undoStep(undo: Undo, now: { running: RunningLog[]; cached: (id: string) => boolean }): UndoStep`.
- `lib/data/logs.ts`: `saveLog(queryClient: QueryClient, input: { id: string | null; type: LogType; patch: LogPatch; babyId: string; userId: string }): Promise<string>`; lần `mutate` của `useSaveLog` trả về id đó cho `onSuccess`.
- `components/actions/QuickActions.tsx`: `QuickActionsValue.showUndo: (toast: UndoToast) => void`.
- `components/history/LogEditSheet.tsx` và `components/history/LogSheets.tsx`: prop `onSaved?: (toast: UndoToast) => void`.
- `components/actions/quickactionsundo.test.tsx`: tệp test vẽ `QuickActionsProvider` thật trên một `QueryClient`, với toast và hai lần ghi được thay bằng `vi.fn()`; các hàm `actionsOver(rows, cached)` và `undo(actions, item)`. Plan F5 thêm test vào tệp này.
- Nhánh sau plan này: 12 commit trên `7dc67ee`; `Test Files  255 passed (255)`, `Tests  2782 passed (2782)`.

---

### Task 1: Luật của thông báo và của lần bấm "Hoàn tác" (phần luật của spec R72, R78, R85; phần unit của T19)

**Files:**

- Modify: `lib/rules/undo.ts`
- Test: `lib/rules/undo.test.ts`

**Interfaces:**

- Consumes: `savedMessage`, `toastText`, `resumeBlocked`, `resumePatch`, `StoppedLog` (cùng tệp); `describeLog`; `LogPatch`; `RunningLog`.
- Produces: mọi tên của `lib/rules/undo.ts` liệt kê ở Contracts with Other Plans, đúng chữ ký ghi ở đó.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `6`; tsc sạch; Test Files 253 passed (253), Tests 2754 passed (2754). Dòng 7 của plan này bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 7dc67ee..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `6`; `tsc --noEmit` không in lỗi; `Test Files  253 passed (253)`, `Tests  2754 passed (2754)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f2.md`
Expected (not run here): dòng bắt đầu bằng `**Status:** approved`. Còn ghi `draft` thì dừng và hỏi người dùng.

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply` áp sạch vào `lib/rules/undo.test.ts`.

`lib/rules/undo.test.ts`: hai `describe` mới ở cuối tệp.

- "the toast of a log written or changed in its sheet": `loggedToast` cho bản ghi có thời lượng ra "Đã ghi Bú trái · 15 phút lúc 12:00" (giờ kết thúc), đúng bằng `timedToast` của cùng dữ liệu; cho bản ghi không có thời lượng ra "Đã ghi Bình 90 ml sữa công thức lúc 10:10", đúng bằng `instantToast`; cả hai có `undo` kiểu `delete` với id của dòng. `editedToast` ra "Đã sửa Bú trái · 15 phút" (tả bản đã sửa) với `undo` kiểu `restore` giữ đúng sáu trường của bản trước khi sửa và không giữ cột nào khác của dòng; bản ghi còn chạy được tả tới lúc bấm; ghi chú dài bị cắt ở 60 ký tự. `restorePatch` trả đủ bốn cột, kể cả `ended_at: null`. `restoreBlocked` (R78): bị chặn khi bản trước khi sửa đang chạy và có đồng hồ khác cùng loại; chính nó không chặn nó; bản đã kết thúc không bao giờ bị chặn.
- "undoStep": kiểu `delete` ra bước xóa; kiểu `resume` ra bước ghi `resumePatch`, hoặc từ chối với "đang có đồng hồ cùng loại chạy" (hai test này giữ hành vi đang có của `showUndo`); kiểu `restore` ra bước ghi `restorePatch`, từ chối theo R78, và từ chối với "bản ghi không còn nữa" khi `cached` trả `false` (R85), xét trước R78, và chỉ hỏi `cached` về đúng id của bản ghi.

```diff
diff --git a/lib/rules/undo.test.ts b/lib/rules/undo.test.ts
index 020d2c1..6fc0a49 100644
--- a/lib/rules/undo.test.ts
+++ b/lib/rules/undo.test.ts
@@ -4,3 +4,8 @@ import {
   canResume,
+  editedToast,
   instantToast,
+  loggedToast,
+  RESTORE_GONE,
+  restoreBlocked,
+  restorePatch,
   RESUME_BLOCKED,
@@ -15,2 +20,4 @@ import {
   undoFailedMessage,
+  undoStep,
+  type EditedLog,
 } from "./undo";
@@ -177 +184,209 @@ describe("undo toasts", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R72, R78, R85 (T19): the toasts of the sheets
+// "Thêm bản ghi" and "Bản ghi".
+describe("the toast of a log written or changed in its sheet", () => {
+  const NOW = new Date("2026-11-14T06:30:00Z"); // 13:30 giờ VN
+  const fedPatch = {
+    started_at: "2026-11-14T04:45:00.000Z",
+    ended_at: "2026-11-14T05:00:00.000Z",
+    details: { side: "left" },
+    note: null,
+  };
+  const before: EditedLog = {
+    id: "l1",
+    type: "breast",
+    started_at: "2026-11-14T04:48:00.000Z",
+    ended_at: "2026-11-14T04:58:00.000Z",
+    details: { side: "left" },
+    note: "bé bú ngoan",
+  };
+
+  it("R72: a new log with a length says when it ended; undo deletes it", () => {
+    expect(loggedToast({ id: "n1", type: "breast", patch: fedPatch })).toEqual({
+      message: "Đã ghi Bú trái · 15 phút lúc 12:00",
+      undo: { kind: "delete", id: "n1" },
+    });
+    // The same words as the toast of "Ghi sau".
+    expect(loggedToast({ id: "n1", type: "breast", patch: fedPatch })).toEqual(
+      timedToast({
+        id: "n1",
+        type: "breast",
+        details: { side: "left" },
+        start: new Date(fedPatch.started_at),
+        end: new Date(fedPatch.ended_at),
+      }),
+    );
+  });
+
+  it("R72: a new log without a length says its own time; undo deletes it", () => {
+    const at = "2026-11-14T03:10:00.000Z";
+    const patch = {
+      started_at: at,
+      ended_at: at,
+      details: { ml: 90, milk: "formula" },
+      note: "bé bú hết",
+    };
+    expect(loggedToast({ id: "n2", type: "bottle", patch })).toEqual({
+      message: "Đã ghi Bình 90 ml sữa công thức lúc 10:10",
+      undo: { kind: "delete", id: "n2" },
+    });
+    // The same words as the toast of quick entry.
+    expect(loggedToast({ id: "n2", type: "bottle", patch })).toEqual(
+      instantToast({
+        id: "n2",
+        type: "bottle",
+        details: patch.details,
+        at: new Date(at),
+      }),
+    );
+  });
+
+  it("R72: a changed log is described as saved; undo holds what it was before", () => {
+    expect(editedToast(before, fedPatch, NOW)).toEqual({
+      message: "Đã sửa Bú trái · 15 phút",
+      undo: { kind: "restore", log: before },
+    });
+    // Only the columns a patch can write back are kept.
+    const row = { ...before, baby_id: "b1", created_by: "u2", updated_at: "x" };
+    expect(editedToast(row, fedPatch, NOW).undo).toEqual({
+      kind: "restore",
+      log: before,
+    });
+  });
+
+  it("R72: a timer left running is described at the press", () => {
+    const patch = { ...fedPatch, ended_at: null };
+    expect(editedToast(before, patch, NOW).message).toBe(
+      "Đã sửa Bú trái · 1 giờ 45 phút (đang chạy)",
+    );
+  });
+
+  it("R72: a long note is cut in the toast, like every toast", () => {
+    const patch = {
+      started_at: fedPatch.started_at,
+      ended_at: fedPatch.started_at,
+      details: { text: "a".repeat(80) },
+      note: null,
+    };
+    const { message } = editedToast({ ...before, type: "note" }, patch, NOW);
+    expect(message).toBe(`Đã sửa Ghi chú · ${"a".repeat(50)}…`);
+  });
+
+  it("R72: restoring writes back the four columns of the log, also a running one", () => {
+    expect(restorePatch(before)).toEqual({
+      started_at: "2026-11-14T04:48:00.000Z",
+      ended_at: "2026-11-14T04:58:00.000Z",
+      details: { side: "left" },
+      note: "bé bú ngoan",
+    });
+    expect(restorePatch({ ...before, ended_at: null, details: null })).toEqual({
+      started_at: "2026-11-14T04:48:00.000Z",
+      ended_at: null,
+      details: {},
+      note: "bé bú ngoan",
+    });
+  });
+
+  it("R78: a log that was running cannot come back beside another timer of its type", () => {
+    const wasRunning = { ...before, ended_at: null };
+    const other: RunningLog = { ...left, id: "l2" };
+    expect(restoreBlocked([other], wasRunning)).toBe(true);
+    expect(restoreBlocked([sleep, other], wasRunning)).toBe(true);
+    // Itself, still running after the edit, is not in its own way.
+    expect(restoreBlocked([left], wasRunning)).toBe(false);
+    expect(restoreBlocked([left, other], wasRunning)).toBe(true);
+    expect(restoreBlocked([sleep], wasRunning)).toBe(false);
+    expect(restoreBlocked([], wasRunning)).toBe(false);
+    // A log that had ended goes back to ended: nothing can block that.
+    expect(restoreBlocked([other], before)).toBe(false);
+  });
+});
+
+// What a press on "Hoàn tác" does, decided at the press.
+describe("undoStep", () => {
+  const before: EditedLog = {
+    id: "l1",
+    type: "breast",
+    started_at: "2026-11-14T04:48:00.000Z",
+    ended_at: null,
+    details: { side: "left" },
+    note: null,
+  };
+  const other: RunningLog = { ...left, id: "l2" };
+  const here = (running: RunningLog[], cached = true) => ({
+    running,
+    cached: () => cached,
+  });
+
+  it("deletes a log that was just written", () => {
+    expect(undoStep({ kind: "delete", id: "n1" }, here([left]))).toEqual({
+      kind: "delete",
+      id: "n1",
+    });
+  });
+
+  it("resumes a stopped timer, unless one of its type runs", () => {
+    expect(undoStep({ kind: "resume", log: breastLog }, here([sleep]))).toEqual(
+      {
+        kind: "save",
+        id: "l1",
+        type: "breast",
+        patch: resumePatch(breastLog),
+      },
+    );
+    expect(undoStep({ kind: "resume", log: breastLog }, here([other]))).toEqual(
+      { kind: "refuse", reason: "đang có đồng hồ cùng loại chạy" },
+    );
+  });
+
+  it("R72: writes back what a changed log held before", () => {
+    const ended = { ...before, ended_at: "2026-11-14T04:58:00.000Z" };
+    expect(undoStep({ kind: "restore", log: ended }, here([other]))).toEqual({
+      kind: "save",
+      id: "l1",
+      type: "breast",
+      patch: restorePatch(ended),
+    });
+  });
+
+  it("R78: refuses while another timer of the type runs, but not because of the log itself", () => {
+    const undo = { kind: "restore" as const, log: before };
+    expect(undoStep(undo, here([other]))).toEqual({
+      kind: "refuse",
+      reason: "đang có đồng hồ cùng loại chạy",
+    });
+    expect(undoStep(undo, here([left]))).toEqual({
+      kind: "save",
+      id: "l1",
+      type: "breast",
+      patch: restorePatch(before),
+    });
+  });
+
+  it("R85: refuses when the log is in no list any more, and asks only about that log", () => {
+    const undo = { kind: "restore" as const, log: before };
+    expect(RESTORE_GONE).toBe("bản ghi không còn nữa");
+    expect(undoStep(undo, here([], false))).toEqual({
+      kind: "refuse",
+      reason: "bản ghi không còn nữa",
+    });
+    // Gone comes first: there is nothing to block.
+    expect(undoStep(undo, here([other], false))).toEqual({
+      kind: "refuse",
+      reason: "bản ghi không còn nữa",
+    });
+    const asked: string[] = [];
+    undoStep(undo, {
+      running: [],
+      cached: (id) => {
+        asked.push(id);
+        return true;
+      },
+    });
+    expect(asked).toEqual(["l1"]);
+    expect(undoFailedMessage(RESTORE_GONE)).toBe(
+      "Không hoàn tác được: bản ghi không còn nữa",
+    );
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: mười hai dòng × (bảy của `describe` thứ nhất, năm của "undoStep"); Test Files 1 failed (1), Tests 12 failed | 12 passed (24). Đã commit `test(undo): the toasts of a log written or changed in its sheet`.

Run: `bunx vitest run lib/rules/undo.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: mười hai dòng `×` (bảy của `describe` thứ nhất, từ "R72: a new log with a length says when it ended; undo deletes it" tới "R78: a log that was running cannot come back beside another timer of its type"; năm của "undoStep"), `Test Files  1 failed (1)`, `Tests  12 failed | 12 passed (24)`.

```bash
git add lib/rules/undo.test.ts
git commit -m "test(undo): the toasts of a log written or changed in its sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết luật (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply` áp sạch vào `lib/rules/undo.ts`.

`lib/rules/undo.ts`: kiểu `EditedLog`, `Undo` (thêm `restore`), `UndoToast` dùng `Undo`; `loggedToast`, `editedToast` đứng trước `stopToast`; `restorePatch`, `restoreBlocked`, `RESTORE_GONE`, `UndoStep`, `undoStep` ở cuối tệp. `QuickActions.tsx` vẫn biên dịch được sau patch này (nhánh `else` của nó đọc `undo.log`, có ở cả hai kiểu còn lại); Task 3 thay nhánh đó bằng `undoStep`.

```diff
diff --git a/lib/rules/undo.ts b/lib/rules/undo.ts
index 0bec03b..a604bdd 100644
--- a/lib/rules/undo.ts
+++ b/lib/rules/undo.ts
@@ -15,6 +15,11 @@ export type StoppedLog = {
 
-export type UndoToast = {
-  message: string;
-  undo: { kind: "delete"; id: string } | { kind: "resume"; log: StoppedLog };
-};
+// Spec 2026-12-24 (lần 2) R72: what a log held before "Bản ghi" changed it.
+export type EditedLog = StoppedLog & { ended_at: string | null };
+
+export type Undo =
+  | { kind: "delete"; id: string }
+  | { kind: "resume"; log: StoppedLog }
+  | { kind: "restore"; log: EditedLog };
+
+export type UndoToast = { message: string; undo: Undo };
 
@@ -93,2 +98,37 @@ export function timedToast(saved: {
 
+// Spec 2026-12-24 (lần 2) R72: a log written in "Thêm bản ghi". The time in
+// the message is when it ended, which for a log without a length is its own
+// time: the words of timedToast and of instantToast.
+export function loggedToast(saved: {
+  id: string;
+  type: string;
+  patch: LogPatch;
+}): UndoToast {
+  const { patch } = saved;
+  return {
+    message: savedMessage(
+      { type: saved.type, ...patch },
+      new Date(patch.ended_at ?? patch.started_at),
+    ),
+    undo: { kind: "delete", id: saved.id },
+  };
+}
+
+// R72: a log changed in "Bản ghi", described as it was saved (a timer left
+// running, as of `now`). Undo writes back what it held before.
+export function editedToast(
+  before: EditedLog,
+  patch: LogPatch,
+  now: Date,
+): UndoToast {
+  const { id, type, started_at, ended_at, details, note } = before;
+  return {
+    message: `Đã sửa ${toastText(describeLog({ type, ...patch }, now))}`,
+    undo: {
+      kind: "restore",
+      log: { id, type, started_at, ended_at, details, note },
+    },
+  };
+}
+
 export function stopToast(log: StoppedLog, at: Date): UndoToast {
@@ -127 +167,59 @@ export function resumePatch(log: StoppedLog): LogPatch {
 }
+
+export function restorePatch(log: EditedLog): LogPatch {
+  return {
+    started_at: log.started_at,
+    ended_at: log.ended_at,
+    details: (log.details ?? {}) as Record<string, unknown>,
+    note: log.note,
+  };
+}
+
+// Spec 2026-12-24 (lần 2) R78: the rule of resumeBlocked for a log that was
+// running before the edit. The log itself, if it still runs, is not counted.
+export function restoreBlocked(running: RunningLog[], log: EditedLog): boolean {
+  return (
+    log.ended_at === null &&
+    running.some((other) => other.type === log.type && other.id !== log.id)
+  );
+}
+
+// R85: the log is in no list of the cache any more.
+export const RESTORE_GONE = "bản ghi không còn nữa";
+
+export type UndoStep =
+  | { kind: "delete"; id: string }
+  | { kind: "save"; id: string; type: string; patch: LogPatch }
+  | { kind: "refuse"; reason: string };
+
+// What a press on "Hoàn tác" does. Decided at the press: the timers and the
+// cache can have changed since the toast appeared.
+export function undoStep(
+  undo: Undo,
+  now: { running: RunningLog[]; cached: (id: string) => boolean },
+): UndoStep {
+  switch (undo.kind) {
+    case "delete":
+      return { kind: "delete", id: undo.id };
+    case "resume":
+      return resumeBlocked(now.running, undo.log)
+        ? { kind: "refuse", reason: RESUME_BLOCKED }
+        : {
+            kind: "save",
+            id: undo.log.id,
+            type: undo.log.type,
+            patch: resumePatch(undo.log),
+          };
+    case "restore":
+      if (!now.cached(undo.log.id))
+        return { kind: "refuse", reason: RESTORE_GONE };
+      if (restoreBlocked(now.running, undo.log))
+        return { kind: "refuse", reason: RESUME_BLOCKED };
+      return {
+        kind: "save",
+        id: undo.log.id,
+        type: undo.log.type,
+        patch: restorePatch(undo.log),
+      };
+  }
+}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 253 passed (253), Tests 2766 passed (2766). Đã commit `feat(undo): the toasts of a log written or changed in its sheet`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  253 passed (253)`, `Tests  2766 passed (2766)`.

```bash
git add lib/rules/undo.ts
git commit -m "feat(undo): the toasts of a log written or changed in its sheet" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Lần lưu trả về id của dòng (phần dữ liệu của spec R72)

Task riêng vì nó đổi một hook mà ba nơi dùng: `LogEditSheet`, "Hoàn tác" của một lần dừng (`QuickActions`), và phiếu triệu chứng theo ngày (`components/quick/SymptomDaySheet.tsx`). Giá trị trả về là thứ duy nhất đổi, và hai nơi sau không đọc nó.

**Files:**

- Modify: `lib/data/logs.ts`
- Test: `lib/data/saveLog.test.ts` (mới)

**Interfaces:**

- Consumes: `enqueueLogChange` (`lib/data/outbox.ts`), đã có.
- Produces: `saveLog(queryClient, input): Promise<string>`; `useSaveLog` gọi nó.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply` áp sạch thành tệp mới `lib/data/saveLog.test.ts`.

Tệp mới `lib/data/saveLog.test.ts`, theo mẫu của `lib/data/stopTimer.test.ts` (`./outbox` được thay bằng một `vi.fn()`, nên test đọc được đúng thứ sẽ được xếp vào outbox): bản ghi mới xếp một `insert` dưới một id mới dạng UUID và trả về chính id đó, hai lần lưu ra hai id khác nhau; bản ghi đã có xếp một `update` của bốn cột và trả về id của nó; lỗi của outbox được chuyển cho người gọi.

```diff
diff --git a/lib/data/saveLog.test.ts b/lib/data/saveLog.test.ts
new file mode 100644
index 0000000..207777f
--- /dev/null
+++ b/lib/data/saveLog.test.ts
@@ -0,0 +1,76 @@
+import type { QueryClient } from "@tanstack/react-query";
+import { beforeEach, describe, expect, it, vi } from "vitest";
+import { saveLog } from "./logs";
+
+const enqueueLogChange = vi.hoisted(() => vi.fn());
+vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
+vi.mock("./outbox", () => ({ enqueueLogChange, withPending: vi.fn() }));
+
+const queryClient = {} as QueryClient;
+const who = { babyId: "b1", userId: "u1" };
+const patch = {
+  started_at: "2026-12-24T07:45:00.000Z",
+  ended_at: "2026-12-24T08:00:00.000Z",
+  details: { side: "left" },
+  note: null,
+};
+
+beforeEach(() => {
+  enqueueLogChange.mockReset();
+});
+
+// Spec 2026-12-24 (lần 2) R72: the toast of a new log deletes exactly the
+// row that was written, so the write says which row that is.
+describe("saveLog", () => {
+  it("a new log: queues an insert under a fresh id and resolves to that id", async () => {
+    const id = await saveLog(queryClient, {
+      ...who,
+      id: null,
+      type: "breast",
+      patch,
+    });
+    expect(id).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
+    expect(enqueueLogChange.mock.calls).toEqual([
+      [
+        queryClient,
+        {
+          op: "insert",
+          rowId: id,
+          babyId: "b1",
+          userId: "u1",
+          row: { type: "breast", ...patch },
+        },
+      ],
+    ]);
+    const again = await saveLog(queryClient, {
+      ...who,
+      id: null,
+      type: "breast",
+      patch,
+    });
+    expect(again).not.toBe(id);
+  });
+
+  it("a saved log: queues an update of the four columns and resolves to its id", async () => {
+    const id = await saveLog(queryClient, {
+      ...who,
+      id: "l1",
+      type: "breast",
+      patch,
+    });
+    expect(id).toBe("l1");
+    expect(enqueueLogChange.mock.calls).toEqual([
+      [
+        queryClient,
+        { op: "update", rowId: "l1", babyId: "b1", userId: "u1", row: patch },
+      ],
+    ]);
+  });
+
+  it("passes a refused write on to the caller", async () => {
+    enqueueLogChange.mockRejectedValue(new Error("đầy bộ nhớ"));
+    await expect(
+      saveLog(queryClient, { ...who, id: "l1", type: "breast", patch }),
+    ).rejects.toThrow("đầy bộ nhớ");
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: ba dòng ×; Test Files 1 failed (1), Tests 3 failed (3); lỗi của cả ba là `TypeError: saveLog is not a function`. Đã commit `test(logs): saving a log resolves to the row's id`.

Run: `bunx vitest run lib/data/saveLog.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: ba dòng `×`, `Test Files  1 failed (1)`, `Tests  3 failed (3)` (lỗi của cả ba: `saveLog is not a function`).

```bash
git add lib/data/saveLog.test.ts
git commit -m "test(logs): saving a log resolves to the row's id" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `saveLog` (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply` áp sạch vào `lib/data/logs.ts`.

`lib/data/logs.ts`: phần thân của `mutationFn` trong `useSaveLog` thành hàm xuất `saveLog`, trả về `rowId` sau khi `enqueueLogChange` xong; `useSaveLog` gọi nó. Thứ được xếp vào outbox không đổi một trường nào.

```diff
diff --git a/lib/data/logs.ts b/lib/data/logs.ts
index 14efae5..c632069 100644
--- a/lib/data/logs.ts
+++ b/lib/data/logs.ts
@@ -301,2 +301,26 @@ export function useRangeLogs(
 
+// A new log (id null) or a change to a saved one. Resolves to the row's id,
+// so the Undo toast of a new log can delete exactly that row (spec
+// 2026-12-24 lần 2, R72).
+export async function saveLog(
+  queryClient: QueryClient,
+  input: {
+    id: string | null;
+    type: LogType;
+    patch: LogPatch;
+    babyId: string;
+    userId: string;
+  },
+): Promise<string> {
+  const { id, type, patch, babyId, userId } = input;
+  const rowId = id ?? crypto.randomUUID();
+  await enqueueLogChange(
+    queryClient,
+    id
+      ? { op: "update", rowId, babyId, userId, row: patch }
+      : { op: "insert", rowId, babyId, userId, row: { type, ...patch } },
+  );
+  return rowId;
+}
+
 export function useSaveLog(babyId: string, userId: string) {
@@ -305,7 +329,3 @@ export function useSaveLog(babyId: string, userId: string) {
     networkMode: "always",
-    mutationFn: ({
-      id,
-      type,
-      patch,
-    }: {
+    mutationFn: (input: {
       id: string | null;
@@ -313,15 +333,3 @@ export function useSaveLog(babyId: string, userId: string) {
       patch: LogPatch;
-    }) =>
-      enqueueLogChange(
-        queryClient,
-        id
-          ? { op: "update", rowId: id, babyId, userId, row: patch }
-          : {
-              op: "insert",
-              rowId: crypto.randomUUID(),
-              babyId,
-              userId,
-              row: { type, ...patch },
-            },
-      ),
+    }) => saveLog(queryClient, { ...input, babyId, userId }),
   });
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 254 passed (254), Tests 2769 passed (2769). Đã commit `feat(logs): saving a log resolves to the row's id`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  254 passed (254)`, `Tests  2769 passed (2769)`.

```bash
git add lib/data/logs.ts
git commit -m "feat(logs): saving a log resolves to the row's id" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: Nối thông báo vào phiếu, vào `QuickActions` và vào hai màn (spec R72, R78, R85; phần component của T19)

**Files:**

- Modify: `components/actions/QuickActions.tsx`, `components/history/LogEditSheet.tsx`, `components/history/LogSheets.tsx`, `components/history/HistoryScreen.tsx`, `components/home/HomeScreen.tsx`
- Test: `components/actions/quickactionsundo.test.tsx` (mới), `components/actions/quickactions.test.tsx`, `components/history/logeditsave.test.tsx`, `components/history/logsheets.test.tsx`, `components/history/historyscreen.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: `loggedToast`, `editedToast`, `undoStep`, `UndoToast` (Task 1); id trả về của `useSaveLog` (Task 2); `cacheHasLog`, `logsKey`.
- Produces: `QuickActionsValue.showUndo`; prop `onSaved` của `LogEditSheet` và `LogSheets`; tệp `quickactionsundo.test.tsx`.

- [x] **Step 1: Viết test (patch 5)**

Kết quả khi thực thi: patch 5 lấy bằng `kb_patch 5`, `git apply` áp sạch vào sáu tệp test (trong đó `quickactionsundo.test.tsx` là tệp mới).

- `components/history/logeditsave.test.tsx`, `describe` mới "the toast after Lưu" (`writes.save` gọi `onSuccess` với id, như outbox trả lời): bản ghi mới dài 15 phút gọi `onSaved` đúng một lần với "Đã ghi Bú trái · 15 phút lúc 15:00" và `undo` kiểu `delete` mang id đó, rồi mới gọi `onClose`; bản ghi mới không có thời lượng (Tắm) ra "Đã ghi Tắm lúc 15:00"; bản ghi đã lưu ra "Đã sửa Bú trái · 15 phút" với `undo` kiểu `restore` giữ đúng giá trị cũ; lần ghi bị từ chối thì không có thông báo, phiếu không đóng và có câu lỗi; không có `onSaved` thì phiếu vẫn đóng.
- Tệp mới `components/actions/quickactionsundo.test.tsx`: vẽ `QuickActionsProvider` thật trong một `QueryClientProvider`, lấy `useQuickActions()` qua một component dò, gọi `showUndo`, rồi bấm `onAction` của thông báo. Kiểu `delete` gọi lần xóa với id; kiểu `restore` của một bản ghi từng đã kết thúc gọi lần lưu với đúng bốn cột cũ, kể cả `ended_at` cũ (R72; một lần "chạy tiếp" sẽ ghi `ended_at: null` và làm test này đỏ); bị từ chối với "Không hoàn tác được: đang có đồng hồ cùng loại chạy" khi có giấc ngủ khác đang chạy, không bị từ chối khi chính nó đang chạy bên một cữ bú (R78); bị từ chối với "Không hoàn tác được: bản ghi không còn nữa" khi không danh sách nào dưới `logsKey` có nó, và lúc đó không lần ghi nào được gọi (R85); không bị từ chối khi bản ghi chỉ nằm trên một trang của Nhật ký (`["logs", id, "history"]`) mà không có trong danh sách của Hôm nay (R85: "bất kỳ danh sách nào"); lỗi của lần ghi ra một thông báo "Không hoàn tác được: …".
- `quickactions.test.tsx`: component dò in thêm `typeof actions.showUndo`. `logsheets.test.tsx`: `LogSheets` chuyển `onSaved` cho `LogEditSheet`. `historyscreen.test.tsx` và `homescreen.test.tsx`: `LogSheets` nhận đúng `showUndo` của `useQuickActions()` (props bắt được của `LogSheets` được xóa trong `beforeEach`).

```diff
diff --git a/components/actions/quickactions.test.tsx b/components/actions/quickactions.test.tsx
index 54ee077..d7c3121 100644
--- a/components/actions/quickactions.test.tsx
+++ b/components/actions/quickactions.test.tsx
@@ -33,2 +33,3 @@ function Probe() {
         typeof actions.openStopAt,
+        typeof actions.showUndo,
         actions.running.length,
@@ -56,3 +57,3 @@ describe("QuickActionsProvider", () => {
     expect(html).toContain(
-      "<span>function,function,function,function,0,false</span>",
+      "<span>function,function,function,function,function,0,false</span>",
     );
diff --git a/components/actions/quickactionsundo.test.tsx b/components/actions/quickactionsundo.test.tsx
new file mode 100644
index 0000000..46f99cc
--- /dev/null
+++ b/components/actions/quickactionsundo.test.tsx
@@ -0,0 +1,211 @@
+import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
+import { renderToStaticMarkup } from "react-dom/server";
+import { beforeEach, describe, expect, it, vi } from "vitest";
+import { logsKey } from "@/lib/data/logs";
+import { restorePatch, type EditedLog, type UndoToast } from "@/lib/rules/undo";
+import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
+import {
+  QuickActionsProvider,
+  useQuickActions,
+  type QuickActionsValue,
+} from "./QuickActions";
+
+// The toast, and the two writes "Hoàn tác" can make, in place of the real ones.
+const toast = vi.hoisted(() => vi.fn());
+const writes = vi.hoisted(() => ({ remove: vi.fn(), save: vi.fn() }));
+const state = vi.hoisted(() => ({ rows: [] as unknown[] }));
+vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
+vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
+vi.mock("@/lib/data/logs", async (importOriginal) => {
+  const idle = { mutate: () => {}, isPending: false, error: null };
+  return {
+    ...(await importOriginal<typeof import("@/lib/data/logs")>()),
+    useRecentLogs: () => ({ data: state.rows }),
+    useTimerPress: () => idle,
+    useStopTimer: () => idle,
+    useDeleteLog: () => ({ ...idle, mutate: writes.remove }),
+    useSaveLog: () => ({ ...idle, mutate: writes.save }),
+  };
+});
+
+const baby = { id: "b1", family_id: "f1", name: "Bun", dob: "2026-09-10" };
+const member = { role: "owner", user_id: "u1", display_name: "Ba" };
+const row = (id: string, type: string, ended: string | null) =>
+  ({
+    id,
+    baby_id: "b1",
+    type,
+    started_at: "2026-12-24T07:00:00.000Z",
+    ended_at: ended,
+    details: type === "breast" ? { side: "left" } : {},
+    note: null,
+    created_by: "u1",
+  }) as LogRow;
+const before: EditedLog = {
+  id: "l1",
+  type: "sleep",
+  started_at: "2026-12-24T06:00:00.000Z",
+  ended_at: null,
+  details: {},
+  note: "ngủ ngoan",
+};
+const restore: UndoToast = {
+  message: "Đã sửa Ngủ · 45 phút",
+  undo: { kind: "restore", log: before },
+};
+
+// Draws the provider over `rows`, with `cached` under the logs key and
+// `history` as the one page of Nhật ký, and returns what a page gets from
+// useQuickActions.
+function actionsOver(
+  rows: LogRow[],
+  cached: LogRow[] | null = rows,
+  history: LogRow[] | null = null,
+) {
+  state.rows = rows;
+  const queryClient = new QueryClient();
+  if (cached) queryClient.setQueryData(logsKey("b1"), cached);
+  if (history)
+    queryClient.setQueryData([...logsKey("b1"), "history"], {
+      pages: [history],
+      pageParams: [0],
+    });
+  let actions: QuickActionsValue | null = null;
+  function Probe() {
+    actions = useQuickActions();
+    return null;
+  }
+  renderToStaticMarkup(
+    <QueryClientProvider client={queryClient}>
+      <QuickActionsProvider
+        baby={baby as Baby}
+        member={member as FamilyMember}
+        userId="u1"
+      >
+        <Probe />
+      </QuickActionsProvider>
+    </QueryClientProvider>,
+  );
+  if (!actions) throw new Error("no actions");
+  return actions as QuickActionsValue;
+}
+
+// Shows the toast and presses its "Hoàn tác".
+function undo(actions: QuickActionsValue, item: UndoToast) {
+  actions.showUndo(item);
+  const [message, action] = toast.mock.calls.at(-1) as [
+    string,
+    { label: string; onAction: () => void },
+  ];
+  expect(message).toBe(item.message);
+  expect(action.label).toBe("Hoàn tác");
+  toast.mockClear();
+  action.onAction();
+}
+
+beforeEach(() => {
+  toast.mockReset();
+  writes.remove.mockReset();
+  writes.save.mockReset();
+});
+
+// Spec 2026-12-24 (lần 2) R72, R78, R85 (T19).
+describe("QuickActions: Hoàn tác on the toast of a log sheet", () => {
+  it("R72: a new log is deleted", () => {
+    const actions = actionsOver([]);
+    undo(actions, {
+      message: "Đã ghi Tắm lúc 15:00",
+      undo: { kind: "delete", id: "n1" },
+    });
+    expect(writes.remove.mock.calls.map(([id]) => id)).toEqual(["n1"]);
+    expect(writes.save).not.toHaveBeenCalled();
+    expect(toast).not.toHaveBeenCalled();
+  });
+
+  it("R72: a changed log gets back what it held, in one write", () => {
+    // It had ended: what is written back is not what a resume would write.
+    const ended = { ...before, ended_at: "2026-12-24T06:40:00.000Z" };
+    const actions = actionsOver([
+      row("l1", "sleep", "2026-12-24T07:45:00.000Z"),
+    ]);
+    undo(actions, {
+      message: "Đã sửa Ngủ · 1 giờ 45 phút",
+      undo: { kind: "restore", log: ended },
+    });
+    expect(writes.save.mock.calls.map(([input]) => input)).toEqual([
+      {
+        id: "l1",
+        type: "sleep",
+        patch: {
+          started_at: "2026-12-24T06:00:00.000Z",
+          ended_at: "2026-12-24T06:40:00.000Z",
+          details: {},
+          note: "ngủ ngoan",
+        },
+      },
+    ]);
+    expect(writes.remove).not.toHaveBeenCalled();
+    expect(toast).not.toHaveBeenCalled();
+  });
+
+  it("R78: refused while another timer of the type runs; the log itself does not count", () => {
+    const blocked = actionsOver([
+      row("l1", "sleep", "2026-12-24T07:45:00.000Z"),
+      row("s2", "sleep", null),
+    ]);
+    undo(blocked, restore);
+    expect(writes.save).not.toHaveBeenCalled();
+    expect(toast.mock.calls).toEqual([
+      ["Không hoàn tác được: đang có đồng hồ cùng loại chạy"],
+    ]);
+
+    toast.mockReset();
+    const own = actionsOver([
+      row("l1", "sleep", null),
+      row("f2", "breast", null),
+    ]);
+    undo(own, restore);
+    expect(writes.save).toHaveBeenCalledOnce();
+    expect(toast).not.toHaveBeenCalled();
+  });
+
+  it("R85: refused when the log is in no list of the cache; nothing is queued", () => {
+    const row1 = row("l1", "sleep", "2026-12-24T07:45:00.000Z");
+    for (const cached of [null, [], [row("x9", "sleep", null)]]) {
+      toast.mockReset();
+      const actions = actionsOver([row1], cached);
+      undo(actions, restore);
+      expect(writes.save).not.toHaveBeenCalled();
+      expect(toast.mock.calls).toEqual([
+        ["Không hoàn tác được: bản ghi không còn nữa"],
+      ]);
+    }
+  });
+
+  it("R85: any list will do: a log that is only on a page of Nhật ký is still there", () => {
+    const row1 = row("l1", "sleep", "2026-12-24T07:45:00.000Z");
+    const actions = actionsOver([], [], [row("x9", "sleep", null), row1]);
+    undo(actions, {
+      message: restore.message,
+      undo: {
+        kind: "restore",
+        log: { ...before, ended_at: "2026-12-24T06:40:00.000Z" },
+      },
+    });
+    expect(writes.save).toHaveBeenCalledOnce();
+    expect(toast).not.toHaveBeenCalled();
+  });
+
+  it("a write the device refuses is told in a toast", () => {
+    writes.save.mockImplementation(
+      (_input: unknown, options: { onError: (error: unknown) => void }) =>
+        options.onError(new Error("x")),
+    );
+    const actions = actionsOver([
+      row("l1", "sleep", "2026-12-24T07:45:00.000Z"),
+    ]);
+    undo(actions, restore);
+    expect(toast).toHaveBeenCalledOnce();
+    expect(toast.mock.calls[0][0]).toMatch(/^Không hoàn tác được: /);
+  });
+});
diff --git a/components/history/historyscreen.test.tsx b/components/history/historyscreen.test.tsx
index d569ac3..de8400b 100644
--- a/components/history/historyscreen.test.tsx
+++ b/components/history/historyscreen.test.tsx
@@ -13,2 +13,7 @@ const state = vi.hoisted(() => ({
 const openActionSheet = vi.hoisted(() => vi.fn());
+const showUndo = vi.hoisted(() => vi.fn());
+// What HistoryScreen handed to the log sheets.
+const sheets = vi.hoisted(() => ({
+  props: null as Record<string, unknown> | null,
+}));
 
@@ -28,4 +33,14 @@ vi.mock("@/lib/hooks/useOutboxEntries", () => ({ useOutboxEntries: () => [] }));
 vi.mock("@/components/actions/QuickActions", () => ({
-  useQuickActions: () => ({ openActionSheet }),
+  useQuickActions: () => ({ openActionSheet, showUndo }),
 }));
+vi.mock("./LogSheets", async (importOriginal) => {
+  const actual = await importOriginal<typeof import("./LogSheets")>();
+  type Props = Parameters<typeof actual.LogSheets>[0];
+  return {
+    LogSheets: (props: Props) => {
+      sheets.props = props;
+      return actual.LogSheets(props);
+    },
+  };
+});
 vi.mock("@/components/ui/EmptyState", async (importOriginal) => {
@@ -51,2 +66,3 @@ const member = { role: "owner", user_id: "u1" } as FamilyMember;
 beforeEach(() => {
+  sheets.props = null;
   state.onEmptyAction = null;
@@ -59,2 +75,13 @@ afterEach(() => {
 
+// Spec 2026-12-24 (lần 2) R72.
+describe("HistoryScreen and the toast of its log sheets", () => {
+  it("sends it to the Undo toast every page shares", () => {
+    renderToStaticMarkup(
+      <HistoryScreen baby={baby} member={member} userId="u1" />,
+    );
+    expect(sheets.props?.sheet).toBeNull();
+    expect(sheets.props?.onSaved).toBe(showUndo);
+  });
+});
+
 describe("BackfillButton", () => {
diff --git a/components/history/logeditsave.test.tsx b/components/history/logeditsave.test.tsx
index 949fdc0..8993a7e 100644
--- a/components/history/logeditsave.test.tsx
+++ b/components/history/logeditsave.test.tsx
@@ -200 +200,112 @@ describe("LogEditSheet: the sheet of a saved log is as before", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R72 (T19): the toast after "Lưu".
+describe("LogEditSheet: the toast after Lưu", () => {
+  // The write goes through: what the outbox answers with is the row's id.
+  const saves = () =>
+    writes.save.mockImplementation(
+      (
+        input: { id: string | null },
+        options: { onSuccess: (id: string) => void },
+      ) => options.onSuccess(input.id ?? "new-id"),
+    );
+
+  it("a new log: Đã ghi … lúc its end, with an undo that deletes that row; then the sheet closes", () => {
+    saves();
+    const order: string[] = [];
+    const onSaved = vi.fn(() => order.push("toast"));
+    const onClose = vi.fn(() => order.push("close"));
+    const show = () => render({ onSaved, onClose });
+    show();
+    lengthField().onMinutes(15);
+    show();
+    pressSave();
+    expect(onSaved.mock.calls).toEqual([
+      [
+        {
+          message: "Đã ghi Bú trái · 15 phút lúc 15:00",
+          undo: { kind: "delete", id: "new-id" },
+        },
+      ],
+    ]);
+    expect(order).toEqual(["toast", "close"]);
+  });
+
+  it("a new log without a timer: Đã ghi … lúc its own time", () => {
+    saves();
+    const onSaved = vi.fn();
+    const show = () => render({ onSaved });
+    show();
+    pickType("bath");
+    show();
+    pressSave();
+    expect(onSaved.mock.calls).toEqual([
+      [
+        {
+          message: "Đã ghi Tắm lúc 15:00",
+          undo: { kind: "delete", id: "new-id" },
+        },
+      ],
+    ]);
+  });
+
+  it("a saved log: Đã sửa …, with an undo that holds what the log was", () => {
+    saves();
+    const onSaved = vi.fn();
+    const onClose = vi.fn();
+    const log = feed("14:30:10", "14:40:10");
+    const show = () => render({ log, onSaved, onClose });
+    show();
+    lengthField().onMinutes(15);
+    show();
+    pressSave();
+    expect(writes.save.mock.calls[0][0]).toMatchObject({
+      id: "f1",
+      patch: { ended_at: "2026-12-24T07:45:10.000Z" },
+    });
+    expect(onSaved.mock.calls).toEqual([
+      [
+        {
+          message: "Đã sửa Bú trái · 15 phút",
+          undo: {
+            kind: "restore",
+            log: {
+              id: "f1",
+              type: "breast",
+              started_at: log.started_at,
+              ended_at: log.ended_at,
+              details: { side: "left" },
+              note: null,
+            },
+          },
+        },
+      ],
+    ]);
+    expect(onClose).toHaveBeenCalledOnce();
+  });
+
+  it("a refused write: no toast, the sheet stays open with the reason", () => {
+    writes.save.mockImplementation(
+      (_input: unknown, options: { onError: (error: unknown) => void }) =>
+        options.onError(new Error("đầy bộ nhớ")),
+    );
+    const onSaved = vi.fn();
+    const onClose = vi.fn();
+    const log = feed("14:30:00", "14:40:00");
+    const show = () => render({ log, onSaved, onClose });
+    show();
+    pressSave();
+    expect(onSaved).not.toHaveBeenCalled();
+    expect(onClose).not.toHaveBeenCalled();
+    expect(alertOf(show())).not.toBeNull();
+  });
+
+  it("works without a listener: the sheet still closes", () => {
+    saves();
+    const onClose = vi.fn();
+    const log = feed("14:30:00", "14:40:00");
+    render({ log, onClose });
+    pressSave();
+    expect(onClose).toHaveBeenCalledOnce();
+  });
+});
diff --git a/components/history/logsheets.test.tsx b/components/history/logsheets.test.tsx
index 4b5205c..24eb722 100644
--- a/components/history/logsheets.test.tsx
+++ b/components/history/logsheets.test.tsx
@@ -35,2 +35,3 @@ const log = (type: string, createdBy: string) =>
 const onClose = () => {};
+const onSaved = () => {};
 const render = (props: Partial<ComponentProps<typeof LogSheets>>) =>
@@ -45,2 +46,3 @@ const render = (props: Partial<ComponentProps<typeof LogSheets>>) =>
       nameOf={(id) => `tên ${id}`}
+      onSaved={onSaved}
       onClose={onClose}
@@ -69,2 +71,4 @@ describe("LogSheets", () => {
       ageDays: 65,
+      // Spec 2026-12-24 (lần 2) R72: where the sheet sends its toast.
+      onSaved,
       onClose,
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 3d480a5..3c0cce7 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -42,2 +42,7 @@ const openLate = vi.hoisted(() => vi.fn());
 const openStopAt = vi.hoisted(() => vi.fn());
+const showUndo = vi.hoisted(() => vi.fn());
+// What HomeScreen handed to the log sheets.
+const sheets = vi.hoisted(() => ({
+  props: null as Record<string, unknown> | null,
+}));
 const useRangeLogs = vi.hoisted(() => vi.fn());
@@ -84,4 +89,16 @@ vi.mock("@/components/actions/QuickActions", () => ({
     openStopAt,
+    showUndo,
   }),
 }));
+vi.mock("@/components/history/LogSheets", async (importOriginal) => {
+  const actual =
+    await importOriginal<typeof import("@/components/history/LogSheets")>();
+  type Props = Parameters<typeof actual.LogSheets>[0];
+  return {
+    LogSheets: (props: Props) => {
+      sheets.props = props;
+      return actual.LogSheets(props);
+    },
+  };
+});
 vi.mock("./QuickLogGrid", async (importOriginal) => {
@@ -225,2 +242,3 @@ function expectInOrder(html: string, marks: string[]) {
 beforeEach(() => {
+  sheets.props = null;
   state.actionError = null;
@@ -458,2 +476,9 @@ describe("HomeScreen with logs", () => {
 
+  // Spec 2026-12-24 (lần 2) R72.
+  it("sends the toast of its log sheets to the Undo toast every page shares", () => {
+    render({ data: [], isPending: false });
+    expect(sheets.props?.sheet).toBeNull();
+    expect(sheets.props?.onSaved).toBe(showUndo);
+  });
+
   // Spec 2026-12-16 R34, R35: the rows of "Gần đây" are buttons; no sheet opens by itself.
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: mười ba dòng × đúng như Expected (ba của "the toast after Lưu", sáu của `quickactionsundo.test.tsx`, và bốn test của `quickactions`, `logsheets`, `historyscreen`, `homescreen`); Test Files 6 failed (6), Tests 13 failed | 41 passed (54). Đã commit `test(history): a toast with Hoàn tác after Lưu in the log sheets`.

Run: `bunx vitest run components/actions/quickactionsundo.test.tsx components/actions/quickactions.test.tsx components/history/logeditsave.test.tsx components/history/logsheets.test.tsx components/history/historyscreen.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: mười ba dòng `×`: ba của "the toast after Lưu" (bản ghi mới, bản ghi mới không có thời lượng, bản ghi đã lưu); sáu của `quickactionsundo.test.tsx`; "gives every page the shared timer and quick-entry actions"; "opens the edit sheet for a log, with who wrote it and the baby's age"; "sends it to the Undo toast every page shares"; "sends the toast of its log sheets to the Undo toast every page shares". `Test Files  6 failed (6)`, `Tests  13 failed | 41 passed (54)`.

```bash
git add components/actions/quickactionsundo.test.tsx components/actions/quickactions.test.tsx components/history/logeditsave.test.tsx components/history/logsheets.test.tsx components/history/historyscreen.test.tsx components/home/homescreen.test.tsx
git commit -m "test(history): a toast with Hoàn tác after Lưu in the log sheets" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Nối dây (patch 6)**

Kết quả khi thực thi: patch 6 lấy bằng `kb_patch 6`, `git apply` áp sạch vào `QuickActions.tsx`, `HistoryScreen.tsx`, `LogEditSheet.tsx`, `LogSheets.tsx` và `HomeScreen.tsx`.

- `QuickActions.tsx`: `showUndo` gọi `undoStep` với danh sách đồng hồ lúc bấm (`runningNow.current`) và một hàm `cached` hỏi mọi truy vấn dưới `logsKey(baby.id)` bằng `cacheHasLog`; kết quả `refuse` ra thông báo "Không hoàn tác được: {lý do}", `delete` gọi lần xóa, `save` gọi lần lưu. `showUndo` được thêm vào `QuickActionsValue`.
- `LogEditSheet.tsx`: prop `onSaved`; trong `onSuccess` của lần lưu, dựng `editedToast(log, patch, new Date())` hoặc `loggedToast({ id, type, patch })`, gọi `onSaved`, rồi `onClose`.
- `LogSheets.tsx` chuyển `onSaved` xuống; `HomeScreen.tsx` và `HistoryScreen.tsx` đưa `actions.showUndo` vào.

```diff
diff --git a/components/actions/QuickActions.tsx b/components/actions/QuickActions.tsx
index 1ff2841..f61f8eb 100644
--- a/components/actions/QuickActions.tsx
+++ b/components/actions/QuickActions.tsx
@@ -2,2 +2,3 @@
 
+import { useQueryClient } from "@tanstack/react-query";
 import {
@@ -18,3 +19,5 @@ import { useToast } from "@/components/ui/Toast";
 import { toVietnameseError } from "@/lib/data/errors";
+import { cacheHasLog } from "@/lib/data/logCache";
 import {
+  logsKey,
   toRunning,
@@ -45,5 +48,2 @@ import {
   instantToast,
-  RESUME_BLOCKED,
-  resumeBlocked,
-  resumePatch,
   stopToast,
@@ -52,2 +52,3 @@ import {
   undoFailedMessage,
+  undoStep,
   type UndoToast,
@@ -124,2 +125,5 @@ export type QuickActionsValue = {
   openStopAt: (log: LogRow) => void;
+  // Spec 2026-12-24 (lần 2) R72: shows a toast with its "Hoàn tác", for the
+  // sheets a page opens itself ("Thêm bản ghi", "Bản ghi").
+  showUndo: (toast: UndoToast) => void;
 };
@@ -144,2 +148,3 @@ export function QuickActionsProvider({
   const resume = useSaveLog(baby.id, userId);
+  const queryClient = useQueryClient();
   const toast = useToast();
@@ -169,3 +174,2 @@ export function QuickActionsProvider({
   function showUndo(item: UndoToast) {
-    const undo = item.undo;
     toast(item.message, {
@@ -175,12 +179,15 @@ export function QuickActionsProvider({
           toast(undoFailedMessage(toVietnameseError(error)));
-        if (undo.kind === "delete") remove.mutate(undo.id, { onError });
-        else if (resumeBlocked(runningNow.current, undo.log))
-          toast(undoFailedMessage(RESUME_BLOCKED));
+        const step = undoStep(item.undo, {
+          running: runningNow.current,
+          // Spec 2026-12-24 (lần 2) R85: any list under the logs key.
+          cached: (id) =>
+            queryClient
+              .getQueriesData({ queryKey: logsKey(baby.id) })
+              .some(([, data]) => cacheHasLog(data, id)),
+        });
+        if (step.kind === "refuse") toast(undoFailedMessage(step.reason));
+        else if (step.kind === "delete") remove.mutate(step.id, { onError });
         else
           resume.mutate(
-            {
-              id: undo.log.id,
-              type: undo.log.type as LogType,
-              patch: resumePatch(undo.log),
-            },
+            { id: step.id, type: step.type as LogType, patch: step.patch },
             { onError },
@@ -233,2 +240,3 @@ export function QuickActionsProvider({
     openStopAt: setStopAt,
+    showUndo,
   };
diff --git a/components/history/HistoryScreen.tsx b/components/history/HistoryScreen.tsx
index 1d91dcd..13d9abe 100644
--- a/components/history/HistoryScreen.tsx
+++ b/components/history/HistoryScreen.tsx
@@ -223,2 +223,3 @@ export function HistoryScreen({
         nameOf={nameOf}
+        onSaved={actions.showUndo}
         onClose={() => setSheet(null)}
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 5199f54..48b7861 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -35,2 +35,3 @@ import { formatVnTime } from "@/lib/rules/time";
 import type { TimerType } from "@/lib/rules/timerMinutes";
+import { editedToast, loggedToast, type UndoToast } from "@/lib/rules/undo";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -47,2 +48,3 @@ export function LogEditSheet({
   ageDays = null,
+  onSaved,
   onClose,
@@ -57,2 +59,5 @@ export function LogEditSheet({
   ageDays?: number | null;
+  // Spec 2026-12-24 (lần 2) R72: the toast of what "Lưu" just wrote, with
+  // its undo. Called right before onClose.
+  onSaved?: (toast: UndoToast) => void;
   onClose: () => void;
@@ -156,6 +161,14 @@ export function LogEditSheet({
     }
+    const { patch } = built;
     save.mutate(
-      { id: log?.id ?? null, type, patch: built.patch },
+      { id: log?.id ?? null, type, patch },
       {
-        onSuccess: onClose,
+        onSuccess: (id) => {
+          onSaved?.(
+            log
+              ? editedToast(log, patch, new Date())
+              : loggedToast({ id, type, patch }),
+          );
+          onClose();
+        },
         onError: (error) => setMessage(toVietnameseError(error)),
diff --git a/components/history/LogSheets.tsx b/components/history/LogSheets.tsx
index 0a2de04..a24a499 100644
--- a/components/history/LogSheets.tsx
+++ b/components/history/LogSheets.tsx
@@ -3,2 +3,3 @@ import { canModifyLog, type HistorySheet } from "@/lib/rules/history";
 import { ageDays } from "@/lib/rules/time";
+import type { UndoToast } from "@/lib/rules/undo";
 import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
@@ -16,2 +17,3 @@ export function LogSheets({
   nameOf,
+  onSaved,
   onClose,
@@ -25,2 +27,5 @@ export function LogSheets({
   nameOf: (userId: string) => string;
+  // Spec 2026-12-24 (lần 2) R72: the toast of a log written or changed in
+  // "Thêm bản ghi" or "Bản ghi".
+  onSaved?: (toast: UndoToast) => void;
   onClose: () => void;
@@ -49,2 +54,3 @@ export function LogSheets({
       ageDays={ageDays(baby.dob, now)}
+      onSaved={onSaved}
       onClose={onClose}
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index 3373671..9b5d14c 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -255,2 +255,3 @@ export function HomeScreen({
         nameOf={nameOf}
+        onSaved={actions.showUndo}
         onClose={() => setSheet(null)}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 255 passed (255), Tests 2782 passed (2782). Đã commit `feat(history): a toast with Hoàn tác after Lưu in the log sheets`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  255 passed (255)`, `Tests  2782 passed (2782)`.

```bash
git add components/actions/QuickActions.tsx components/history/LogEditSheet.tsx components/history/LogSheets.tsx components/history/HistoryScreen.tsx components/home/HomeScreen.tsx
git commit -m "feat(history): a toast with Hoàn tác after Lưu in the log sheets" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan**

Kết quả khi thực thi: `12`; `0`.

Run: `git log --oneline 7dc67ee..HEAD | wc -l && git status --short | grep -v "^?? docs/blueprint/plans/" | wc -l`
Expected: `12`; `0`.

Luồng thật (lưu, thông báo, "Hoàn tác", dòng trong Nhật ký và các mục trong outbox) được đi bằng nút thật trên trình duyệt ở plan F6.
