# Kim Bun — UX lần 2, plan F3: bảng "Xóa bản ghi này?" của app, và thông báo có giờ đóng Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25)

**Status:** approved 2026-12-25

**Goal:** Nút "Xóa bản ghi" không còn mở hộp thoại của trình duyệt: một bảng của app hiện trên phiếu, tiêu đề "Xóa bản ghi này?", nút đỏ "Xóa" và nút "Giữ lại"; Esc và "Giữ lại" đóng bảng mà không xóa gì. Thông báo (toast) nhận được một giờ đóng định trước và một việc phải làm khi bị thông báo khác thay chỗ; chưa nơi nào dùng hai thứ đó trước plan F5, nên sau plan này thông báo trên màn hình vẫn như cũ.

**Architecture:** `Sheet` nhận prop `ask`: một câu hỏi của nơi dùng phiếu, vẽ bằng `ConfirmPanel`, chính là bảng "Bỏ thay đổi?" đang có được tách tham số (`DiscardConfirm` thành một lời gọi của nó, HTML không đổi). Luật đóng phiếu `closeStep` có thêm bước `decline`: đang có câu hỏi thì mọi yêu cầu đóng nghĩa là "Giữ lại". `LogEditSheet` giữ một state `deleting` và đưa câu hỏi vào `ask`. Ở toast, `lib/ui/toast.ts` có `until` và `onReplaced` trên `ToastItem`, cùng hai hàm thuần `toastDelay` và `replacedToast`; `ToastProvider` hẹn giờ bằng `toastDelay`, tính lại khi trang hiện trở lại, và gọi `onReplaced` của thông báo vừa bị thay.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan F1 và F2 (12 commit trên `main` @ `7dc67ee`). Baseline: `Test Files  255 passed (255)`, `Tests  2782 passed (2782)`.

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; mỗi khối có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f3.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `7dc67ee`), đã áp đúng các patch của plan F1, F2 rồi của plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Kiểu ở trạng thái đỏ.** Sau mỗi commit test và trước patch mã kế tiếp, `bun run typecheck` báo lỗi (test gọi những tên chưa có). Chỉ chạy `typecheck` ở các bước ghi nó.
- **Next.js.** Không patch nào đụng API của Next; `Sheet.tsx` và `Toast.tsx` là component client đã có.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Sáu file plan F1–F6 (untracked) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan F6, Task 3). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan F6, Task 3.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R73; phần "bảng xác nhận xóa" của T19 |
| Task 2 | Phần toast của R75 (đóng lúc tới hạn; đóng ngay khi trở lại sau hạn; biết mình bị thay); phần "toast đóng lúc tới hạn" của T19. R75 xong ở plan F5, khi lệnh xóa dùng nó |
| Plan F1 | R69, R70, R71; T17, T18 |
| Plan F2 | R72, R78, R85 |
| Plan F4 | Phần flush của R75; R84 |
| Plan F5 | R74, R75, R76, R77; phần còn lại của T19 |
| Plan F6 | Phần "phiếu Ghi bù" của T20; R90; T21; kiểm cuối mốc của §3.4; chuẩn bị M9 |
| Đã xong | R1–R8, R10–R43, R45–R64, R80–R83, R86–R89; T1–T16; M2 (plan A1 tới E4) |
| Chờ người dùng | M1, M3–M9 trên iPhone, ghi vào Bước 45 ở plan F6 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R73: "một bảng của app hiện trong phiếu, tiêu đề …, nút 'Xóa' (nền `danger-solid`) và 'Giữ lại'" | Bảng có hình của bảng "Bỏ thay đổi?" (cùng lớp phủ tối, cùng hộp, cùng hai kiểu nút, nút đỏ ở trên), không có dòng chữ dưới tiêu đề | Một kiểu bảng hỏi cho cả app; spec chỉ nêu tiêu đề và hai nút | gap filled — assistant |
| R73: "Esc và 'Giữ lại' đóng bảng, không xóa" | Chạm vào vùng tối quanh bảng cũng là "Giữ lại"; tiêu điểm bàn phím đặt ở "Giữ lại" khi bảng mở; tay nắm kéo của phiếu không kéo được khi bảng đang mở | Như bảng "Bỏ thay đổi?" đang làm | gap filled — assistant |
| R73 và R74 | Sau plan này, bấm "Xóa" trong bảng vẫn xóa ngay và đóng phiếu như hiện tại (không thông báo, không "Hoàn tác"); lệnh xóa có giữ và thông báo đến ở plan F5 | Mỗi plan để app ở trạng thái dùng được | cách làm — assistant |
| Non-Goal: 12 chỗ `window.confirm` khác giữ nguyên | Chỉ `LogEditSheet` đổi; `ConfirmPanel` và prop `ask` có sẵn cho sau này nhưng không nơi nào khác dùng | Non-Goal của spec | theo spec |
| R75: "Toast bị toast khác thay trước hạn" | "Bị thay" là: một thông báo khác được vẽ khi nó còn trên màn hình. Thông báo đóng vì hết giờ, hoặc vì chính nút của nó được bấm, không tính là bị thay. Hai trường hợp ở rìa: nút mà phần xử lý của nó hiện ngay một thông báo khác thì có tính là bị thay; và một thông báo chưa kịp được vẽ vì thông báo khác đến trong cùng một lần vẽ thì không được báo. Cả hai không đổi kết quả nào của mốc F: "Hoàn tác" của lệnh xóa hiện câu từ chối sau một lần chờ, và lệnh xóa không được thả sớm vẫn đi lúc hết hạn | Hai trường hợp đầu không lấy mất nút "Hoàn tác" của ai | theo spec |
| R75: "nếu app vừa trở lại từ trạng thái ẩn mà `holdUntil` đã qua thì toast đóng ngay" | `ToastProvider` nghe `visibilitychange`: khi trang hiện trở lại, thông báo có giờ đóng được hẹn lại theo giờ đó (đã qua thì là 0 ms). Thông báo thường (không có giờ đóng) không được hẹn lại: 5 giây từ lúc hiện như hiện tại | Một trang bị ẩn có thể không đếm hẹn giờ của nó | gap filled — assistant |
| §3.4: phần hẹn giờ của toast viết thành hàm thuần để test được | Hai hàm thuần `toastDelay` và `replacedToast` có test. Ba effect của `ToastProvider` gọi chúng (hẹn giờ, `visibilitychange`, gọi `onReplaced`) không có test vitest vì không có DOM; hai trong ba chạy thật trên trình duyệt ở plan F6 (thông báo đóng đúng lúc hết hạn; thông báo bị thay thả lệnh xóa). Việc hẹn lại khi trang hiện trở lại không kiểm được trên máy tính: nó chờ mục 9 của Bước 45 trên iPhone | Như mọi effect khác của app | theo spec |
| §3.4: luật thuần nằm trong `lib/rules/` | Hai hàm thuần mới của toast nằm ở `lib/ui/toast.ts`, và bước `decline` ở `lib/ui/sheet.ts`: cạnh reducer của toast và `closeStep` đang có, cùng có test vitest | Chúng là luật của giao diện, không phải luật về dữ liệu của bé | cách làm — assistant |
| §3.2: màu chỉ lấy token; không thêm chuyển động mới | Bảng hỏi dùng lại lớp phủ tối (`bg-black/40`) và hai chuyển động (`kb-fade-in`, `kb-pop-in`) của bảng "Bỏ thay đổi?" đang có; không thêm màu hay chuyển động nào | Cùng một bảng, tách tham số | theo spec |

## Contracts with Other Plans

**Consumes:** plan F1 và F2: `components/history/logeditsave.test.tsx` và các hàm của nó (`render`, `feed`, `seen.sheet`, `writes.remove`); patch 1 thêm vào sau `describe` của plan F2 trong tệp đó, và patch 2 sửa `LogEditSheet.tsx` như plan F2 để lại. Đã có trên `main`: `Sheet`, `DiscardConfirm` (`components/ui/Sheet.tsx`); `closeStep` (`lib/ui/sheet.ts`); `Button` với `variant="danger"`; `toastReducer`, `TOAST_MS`, `ToastItem`, `ToastAction` (`lib/ui/toast.ts`); `ToastProvider`, `useToast` (`components/ui/Toast.tsx`).

**Produces** (plan F5 và F6 dùng đúng các tên và kiểu này):

- `lib/ui/sheet.ts`: `CloseStep = "close" | "confirm" | "keep" | "decline"`; `closeStep(dirty: boolean, confirming: boolean, asking = false): CloseStep`.
- `components/ui/Sheet.tsx`: `SheetAsk = { title: string; confirm: string; keep: string; onConfirm: () => void; onKeep: () => void }`; `Sheet` nhận `ask?: SheetAsk | null`; `ConfirmPanel(props: SheetAsk & { body?: string })`; `ConfirmPanelView` (không hook, cho test); `DiscardConfirm` giữ nguyên props.
- `components/history/LogEditSheet.tsx`: state `deleting`; hàm `deleteLog()` chạy khi bấm "Xóa" trong bảng (plan F5 thay phần thân của nó).
- `components/history/logeditsave.test.tsx`: `describe` "Xóa bản ghi asks in a panel of the app" với `pressDelete()`, và `window.confirm` được thay bằng một `vi.fn()` (plan F5 sửa test "Xóa deletes the log, then the sheet closes" của nó).
- `lib/ui/toast.ts`: `ToastOptions = { until?: number; onReplaced?: () => void }`; `ToastItem = { id: number; message: string; action?: ToastAction } & ToastOptions`; sự kiện `show` nhận hai trường đó; `toastDelay(item: ToastItem, now: number): number`; `replacedToast(before: ToastItem | null, current: ToastItem | null): ToastItem | null`.
- `components/ui/Toast.tsx`: `ShowToast = (message: string, action?: ToastAction, options?: ToastOptions) => void` (được xuất); `useToast()` trả về hàm kiểu đó.
- Nhánh sau plan này: 16 commit trên `7dc67ee`; `Test Files  255 passed (255)`, `Tests  2798 passed (2798)`.

---

### Task 1: Bảng "Xóa bản ghi này?" (spec R73; phần "bảng xác nhận xóa" của T19)

**Files:**

- Modify: `lib/ui/sheet.ts`, `components/ui/Sheet.tsx`, `components/history/LogEditSheet.tsx`
- Test: `lib/ui/sheet.test.ts`, `components/ui/sheet.test.tsx`, `components/history/logeditsave.test.tsx`

**Interfaces:**

- Consumes: `closeStep`, `DiscardConfirm`, `Button` (đã có); `logeditsave.test.tsx` (plan F1).
- Produces: `SheetAsk`, prop `ask` của `Sheet`, `ConfirmPanel`, `ConfirmPanelView`, bước `decline` của `closeStep`; state `deleting` và hàm `deleteLog` của `LogEditSheet`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `12`; tsc sạch; Test Files 255 passed (255), Tests 2782 passed (2782). Dòng 7 của plan này bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 7dc67ee..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `12`; `tsc --noEmit` không in lỗi; `Test Files  255 passed (255)`, `Tests  2782 passed (2782)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f3.md`
Expected (not run here): dòng bắt đầu bằng `**Status:** approved`. Còn ghi `draft` thì dừng và hỏi người dùng.

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply` áp sạch vào `logeditsave.test.tsx`, `components/ui/sheet.test.tsx` và `lib/ui/sheet.test.ts`.

- `lib/ui/sheet.test.ts`: `closeStep(…, …, true)` là `"decline"` dù phiếu có đang sửa dở hay đang hỏi "Bỏ thay đổi?"; không có tham số thứ ba thì như cũ.
- `components/ui/sheet.test.tsx`, `describe` mới "Sheet with a question (ask)": `Sheet` có `ask` vẽ đúng một `role="alertdialog"` nằm trong `<dialog>` của phiếu, có `aria-modal`, được đặt tên bằng tiêu đề "Xóa bản ghi này?", không có `aria-describedby` và không có dòng chữ nào; "Xóa" (nền `danger-solid`) đứng trên "Giữ lại" (kính, có `data-keep`), cả hai cao từ 50 px; danh sách lớp CSS của bảng bằng đúng danh sách của `DiscardConfirm` bỏ đi dòng chữ phụ; `ask={null}` thì không có bảng. Các nút và vùng tối được bấm trên cây của `ConfirmPanelView`: "Xóa" gọi `onConfirm`, "Giữ lại" gọi `onKeep`, chạm vùng tối gọi `onKeep`, chạm trong hộp không gọi gì. Esc được thử trên chính `Sheet`: một component dò gọi `Sheet(props)` trong lúc vẽ và giữ lại cây; sự kiện `onCancel` của `<dialog>` (thứ Esc gây ra) và nút "Đóng" của phiếu đều gọi `ask.onKeep()` và không gọi `onClose`. Các test đang có của `DiscardConfirm` không bị sửa: chúng giữ cho bảng "Bỏ thay đổi?" không đổi.
- `components/history/logeditsave.test.tsx`, `describe` mới "Xóa bản ghi asks in a panel of the app" (`window.confirm` được thay bằng một `vi.fn()` để thấy nó không còn được gọi): bấm "Xóa bản ghi" thì `Sheet` nhận `ask` với ba chữ của R73 và không gì bị xóa; `onKeep` làm bảng mất, không xóa, phiếu không đóng; `onConfirm` gọi lần xóa với id của bản ghi rồi phiếu đóng; phiếu của bản ghi mới không có nút "Xóa bản ghi".

```diff
diff --git a/components/history/logeditsave.test.tsx b/components/history/logeditsave.test.tsx
index 8993a7e..7da8f80 100644
--- a/components/history/logeditsave.test.tsx
+++ b/components/history/logeditsave.test.tsx
@@ -311 +311,80 @@ describe("LogEditSheet: the toast after Lưu", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R73 (T19): "Xóa bản ghi" asks in the app.
+describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
+  const confirm = vi.fn(() => true);
+  const log = feed("14:30:00", "14:40:00");
+  const pressDelete = () =>
+    (
+      findElements(
+        seen.sheet?.footer,
+        (el) => el.props.children === "Xóa bản ghi",
+      )[0].props.onClick as () => void
+    )();
+
+  beforeEach(() => {
+    confirm.mockClear();
+    vi.stubGlobal("window", { confirm });
+  });
+  afterEach(() => {
+    vi.unstubAllGlobals();
+  });
+
+  it("opens Xóa bản ghi này? over the sheet and deletes nothing yet", () => {
+    const onClose = vi.fn();
+    const show = () => render({ log, onClose });
+    expect(show()).not.toContain('role="alertdialog"');
+    expect(seen.sheet?.ask ?? null).toBeNull();
+    pressDelete();
+    const html = show();
+    expect(confirm).not.toHaveBeenCalled();
+    expect(seen.sheet?.ask).toMatchObject({
+      title: "Xóa bản ghi này?",
+      confirm: "Xóa",
+      keep: "Giữ lại",
+    });
+    expect(html).toMatch(/<h3[^>]*>Xóa bản ghi này\?<\/h3>/);
+    expect(writes.remove).not.toHaveBeenCalled();
+    expect(onClose).not.toHaveBeenCalled();
+  });
+
+  it("Giữ lại closes the panel: nothing is deleted and the sheet stays", () => {
+    const onClose = vi.fn();
+    const show = () => render({ log, onClose });
+    show();
+    pressDelete();
+    show();
+    seen.sheet?.ask?.onKeep();
+    expect(show()).not.toContain('role="alertdialog"');
+    expect(seen.sheet?.ask ?? null).toBeNull();
+    expect(writes.remove).not.toHaveBeenCalled();
+    expect(onClose).not.toHaveBeenCalled();
+  });
+
+  it("Xóa deletes the log, then the sheet closes", () => {
+    writes.remove.mockImplementation(
+      (_id: string, options: { onSuccess: () => void }) => options.onSuccess(),
+    );
+    const onClose = vi.fn();
+    const show = () => render({ log, onClose });
+    show();
+    pressDelete();
+    show();
+    seen.sheet?.ask?.onConfirm();
+    expect(writes.remove.mock.calls.map(([id]) => id)).toEqual(["f1"]);
+    expect(onClose).toHaveBeenCalledOnce();
+    expect(confirm).not.toHaveBeenCalled();
+    expect(show()).not.toContain('role="alertdialog"');
+  });
+
+  it("a new log has nothing to delete", () => {
+    render();
+    expect(
+      findElements(
+        seen.sheet?.footer,
+        (el) => el.props.children === "Xóa bản ghi",
+      ),
+    ).toHaveLength(0);
+    expect(seen.sheet?.ask ?? null).toBeNull();
+  });
+});
diff --git a/components/ui/sheet.test.tsx b/components/ui/sheet.test.tsx
index e321cee..d998ef3 100644
--- a/components/ui/sheet.test.tsx
+++ b/components/ui/sheet.test.tsx
@@ -1,7 +1,13 @@
 import { readFileSync } from "node:fs";
+import type { ReactElement } from "react";
 import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
+import { describe, expect, it, vi } from "vitest";
 import { ICON_PATHS } from "@/lib/ui/icons";
-import { DiscardConfirm, markAutofocus, Sheet } from "./Sheet";
-import { artMark } from "./testTree";
+import {
+  ConfirmPanelView,
+  DiscardConfirm,
+  markAutofocus,
+  Sheet,
+} from "./Sheet";
+import { artMark, findElements, type TreeProps } from "./testTree";
 
@@ -194,2 +200,122 @@ describe("DiscardConfirm", () => {
 
+// Spec 2026-12-24 (lần 2) R73: a question of the sheet's owner, drawn over
+// the sheet in the look of "Bỏ thay đổi?".
+describe("Sheet with a question (ask)", () => {
+  const ask = {
+    title: "Xóa bản ghi này?",
+    confirm: "Xóa",
+    keep: "Giữ lại",
+    onConfirm: noop,
+    onKeep: noop,
+  };
+  const html = renderToStaticMarkup(
+    <Sheet open title="Bản ghi" onClose={noop} ask={ask}>
+      <p>Thân</p>
+    </Sheet>,
+  );
+  const panel = html.slice(html.indexOf('<div class="fixed inset-0 z-10'));
+
+  it("draws the question inside the dialog, over the sheet, as a modal alert dialog named by its title", () => {
+    expect(html.match(/role="alertdialog"/g)).toHaveLength(1);
+    expect(html.indexOf("</dialog>")).toBeGreaterThan(
+      html.indexOf('role="alertdialog"'),
+    );
+    expect(panel).toContain('aria-modal="true"');
+    const labelledBy = /aria-labelledby="([^"]+)"/.exec(panel)?.[1];
+    expect(panel).toContain(
+      `<h3 id="${labelledBy}" class="text-[19px] leading-6 font-bold text-ink">Xóa bản ghi này?</h3>`,
+    );
+    // No line under the title, so nothing to be described by.
+    expect(panel).not.toContain("aria-describedby");
+    expect(panel).not.toContain("<p");
+    expect(panel).not.toContain("Bỏ thay đổi");
+  });
+
+  it("puts Xóa (danger) above Giữ lại (secondary), each 44 px tall or more", () => {
+    const buttons = [
+      ...panel.matchAll(/<button([^>]*)>([^<]+)<\/button>/g),
+    ].map((m) => [m[2], m[1]]);
+    expect(buttons.map(([label]) => label)).toEqual(["Xóa", "Giữ lại"]);
+    expect(buttons[0][1]).toContain("bg-danger-solid text-on-danger");
+    expect(buttons[1][1]).toContain("glass text-ink");
+    expect(buttons[1][1]).toContain("data-keep");
+    for (const [, attrs] of buttons) expect(attrs).toContain("min-h-[50px]");
+  });
+
+  it("has the look of Bỏ thay đổi?: a solid box in the middle of a dimmed layer", () => {
+    const discard = renderToStaticMarkup(
+      <DiscardConfirm onDiscard={noop} onKeep={noop} />,
+    );
+    const classes = (text: string) =>
+      [...text.matchAll(/class="([^"]*)"/g)].map((m) => m[1]);
+    // The same classes, but for the line under the title it does not have.
+    expect(classes(panel)).toEqual(
+      classes(discard).filter((c) => !c.includes("text-muted")),
+    );
+  });
+
+  it("no question: the sheet is as before", () => {
+    const plain = renderToStaticMarkup(
+      <Sheet open title="Bản ghi" onClose={noop} ask={null}>
+        <p>Thân</p>
+      </Sheet>,
+    );
+    expect(plain).not.toContain('role="alertdialog"');
+  });
+
+  // R73: "Esc … đóng bảng, không xóa". Esc reaches the sheet as the cancel
+  // event of its dialog; the close button asks the same way.
+  it("Esc and the close button mean Giữ lại: the question is declined and the sheet is not closed", () => {
+    const onKeep = vi.fn();
+    const onClose = vi.fn();
+    let drawn: ReactElement<TreeProps> | null = null;
+    function Probe() {
+      drawn = Sheet({
+        open: true,
+        title: "Bản ghi",
+        onClose,
+        ask: { ...ask, onKeep },
+        children: null,
+      }) as ReactElement<TreeProps>;
+      return drawn;
+    }
+    renderToStaticMarkup(<Probe />);
+    const dialog = drawn as unknown as ReactElement<TreeProps>;
+    (dialog.props.onCancel as (event: unknown) => void)({
+      preventDefault() {},
+    });
+    expect(onKeep).toHaveBeenCalledOnce();
+    const [close] = findElements(dialog, (el) => el.props.label === "Đóng");
+    (close.props.onClick as () => void)();
+    expect(onKeep).toHaveBeenCalledTimes(2);
+    expect(onClose).not.toHaveBeenCalled();
+  });
+
+  it("the buttons answer; a tap on the dark area keeps, a tap in the box does nothing", () => {
+    const onConfirm = vi.fn();
+    const onKeep = vi.fn();
+    const tree = ConfirmPanelView({
+      ...ask,
+      onConfirm,
+      onKeep,
+      titleId: "t",
+      bodyId: "b",
+    });
+    const button = (label: string) =>
+      findElements(tree, (el) => el.props.children === label)[0];
+    (button("Xóa").props.onClick as () => void)();
+    expect(onConfirm).toHaveBeenCalledOnce();
+    expect(onKeep).not.toHaveBeenCalled();
+    (button("Giữ lại").props.onClick as () => void)();
+    expect(onKeep).toHaveBeenCalledOnce();
+    const click = tree.props.onClick as (event: unknown) => void;
+    const layer = {};
+    click({ target: {}, currentTarget: layer });
+    expect(onKeep).toHaveBeenCalledOnce();
+    click({ target: layer, currentTarget: layer });
+    expect(onKeep).toHaveBeenCalledTimes(2);
+    expect(onConfirm).toHaveBeenCalledOnce();
+  });
+});
+
 describe("Sheet closing (spec 2026-11-17 §3)", () => {
diff --git a/lib/ui/sheet.test.ts b/lib/ui/sheet.test.ts
index 613a991..6e3b378 100644
--- a/lib/ui/sheet.test.ts
+++ b/lib/ui/sheet.test.ts
@@ -35,2 +35,11 @@ describe("closeStep", () => {
   });
+
+  // Spec 2026-12-24 (lần 2) R73: Esc while "Xóa bản ghi này?" is up means
+  // "Giữ lại": the question goes, the sheet stays, nothing is thrown away.
+  it("a close request while the owner's question is up declines it", () => {
+    expect(closeStep(false, false, true)).toBe("decline");
+    expect(closeStep(true, false, true)).toBe("decline");
+    expect(closeStep(true, true, true)).toBe("decline");
+    expect(closeStep(false, false, false)).toBe("close");
+  });
 });
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: chín dòng × đúng như Expected (một của `closeStep`, năm của "Sheet with a question (ask)", ba của "Xóa bản ghi asks in a panel of the app"); Test Files 3 failed (3), Tests 9 failed | 31 passed (40). Đã commit `test(history): Xóa bản ghi asks in a panel of the app`.

Run: `bunx vitest run lib/ui/sheet.test.ts components/ui/sheet.test.tsx components/history/logeditsave.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: chín dòng `×` ("a close request while the owner's question is up declines it"; năm của "Sheet with a question (ask)", trừ "no question: the sheet is as before"; ba của "Xóa bản ghi asks in a panel of the app", trừ "a new log has nothing to delete"), `Test Files  3 failed (3)`, `Tests  9 failed | 31 passed (40)`. Ba test của phiếu đỏ vì `window.confirm` giả vẫn bị gọi.

```bash
git add lib/ui/sheet.test.ts components/ui/sheet.test.tsx components/history/logeditsave.test.tsx
git commit -m "test(history): Xóa bản ghi asks in a panel of the app" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết bảng và dùng nó (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply` áp sạch vào `LogEditSheet.tsx`, `components/ui/Sheet.tsx` và `lib/ui/sheet.ts`.

- `lib/ui/sheet.ts`: `closeStep` nhận `asking` và trả `"decline"` trước mọi thứ khác.
- `components/ui/Sheet.tsx`: kiểu `SheetAsk`; prop `ask`. `requestClose` gọi `ask.onKeep()` khi bước là `decline` (Esc, nút Đóng, chạm ngoài phiếu). Tay nắm không bắt đầu kéo khi `ask` có mặt. Bảng "Bỏ thay đổi?" được tách thành `ConfirmPanelView` (cây thuần), `ConfirmPanel` (thêm `useId` và việc đặt tiêu điểm vào nút có `data-keep`) và `DiscardConfirm` (một lời gọi `ConfirmPanel` với bốn chuỗi cũ). `Sheet` vẽ `ConfirmPanel` của `ask` nếu có, không thì vẽ `DiscardConfirm` khi đang hỏi bỏ thay đổi.
- `components/history/LogEditSheet.tsx`: state `deleting`; nút "Xóa bản ghi" bật nó; `Sheet` nhận `ask` khi nó bật; `confirmDelete` (có `window.confirm`) thành `deleteLog`, tắt `deleting` rồi xóa như cũ.

```diff
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 48b7861..95a2dee 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -83,2 +83,4 @@ export function LogEditSheet({
   const [asked, setAsked] = useState(false);
+  // R73: the panel "Xóa bản ghi này?" is up.
+  const [deleting, setDeleting] = useState(false);
   // What the form held when it opened, to tell whether the user has changed anything.
@@ -178,4 +180,5 @@ export function LogEditSheet({
 
-  function confirmDelete() {
-    if (!log || !window.confirm("Xóa bản ghi này?")) return;
+  function deleteLog() {
+    setDeleting(false);
+    if (!log) return;
     remove.mutate(log.id, {
@@ -212,2 +215,13 @@ export function LogEditSheet({
       dirty={dirty}
+      ask={
+        deleting
+          ? {
+              title: "Xóa bản ghi này?",
+              confirm: "Xóa",
+              keep: "Giữ lại",
+              onConfirm: deleteLog,
+              onKeep: () => setDeleting(false),
+            }
+          : null
+      }
       footer={
@@ -236,3 +250,3 @@ export function LogEditSheet({
                 disabled={busy}
-                onClick={confirmDelete}
+                onClick={() => setDeleting(true)}
                 className="text-danger!"
diff --git a/components/ui/Sheet.tsx b/components/ui/Sheet.tsx
index 3394bf5..7176981 100644
--- a/components/ui/Sheet.tsx
+++ b/components/ui/Sheet.tsx
@@ -2,3 +2,11 @@
 
-import { useEffect, useId, useRef, useState, type ReactNode } from "react";
+import {
+  useEffect,
+  useId,
+  useRef,
+  useState,
+  type MouseEvent,
+  type ReactNode,
+  type Ref,
+} from "react";
 import type { ArtIconName } from "@/lib/art/iconMarkup";
@@ -15,2 +23,13 @@ export type SheetVariant = "bottom" | "floating";
 
+// Spec 2026-12-24 (lần 2) R73: a question the sheet's owner asks over the
+// sheet. `confirm` is the red button; `keep` is the safe one, which Esc and
+// a tap on the dark area also mean.
+export type SheetAsk = {
+  title: string;
+  confirm: string;
+  keep: string;
+  onConfirm: () => void;
+  onKeep: () => void;
+};
+
 const CHIP: Record<CategoryToken, string> = {
@@ -45,2 +64,3 @@ export function Sheet({
   variant = "bottom",
+  ask = null,
   children,
@@ -58,2 +78,3 @@ export function Sheet({
   variant?: SheetVariant;
+  ask?: SheetAsk | null;
   children: ReactNode;
@@ -81,3 +102,7 @@ export function Sheet({
   function requestClose() {
-    const step = closeStep(dirty, confirming);
+    const step = closeStep(dirty, confirming, ask !== null);
+    if (step === "decline") {
+      ask?.onKeep();
+      return;
+    }
     if (step === "keep") {
@@ -158,3 +183,3 @@ export function Sheet({
             onPointerDown={(event) => {
-              if (confirming) return;
+              if (confirming || ask) return;
               event.currentTarget.setPointerCapture(event.pointerId);
@@ -213,10 +238,14 @@ export function Sheet({
       </div>
-      {confirming && (
-        <DiscardConfirm
-          onDiscard={() => {
-            setConfirming(false);
-            setClosing(true);
-          }}
-          onKeep={() => setConfirming(false)}
-        />
+      {ask ? (
+        <ConfirmPanel {...ask} />
+      ) : (
+        confirming && (
+          <DiscardConfirm
+            onDiscard={() => {
+              setConfirming(false);
+              setClosing(true);
+            }}
+            onKeep={() => setConfirming(false)}
+          />
+        )
       )}
@@ -226,20 +255,23 @@ export function Sheet({
 
-// Spec §5.2: centred, solid and above the keyboard-free sheet, so it cannot be missed.
-export function DiscardConfirm({
-  onDiscard,
+type ConfirmPanelProps = SheetAsk & {
+  // The line under the title; a panel without one is described by nothing.
+  body?: string;
+};
+
+// The panel without its hooks, so tests can read it as a plain tree.
+export function ConfirmPanelView({
+  title,
+  body,
+  confirm,
+  keep,
+  onConfirm,
   onKeep,
-}: {
-  onDiscard: () => void;
-  onKeep: () => void;
+  titleId,
+  bodyId,
+  boxRef,
+}: ConfirmPanelProps & {
+  titleId: string;
+  bodyId: string;
+  boxRef?: Ref<HTMLDivElement>;
 }) {
-  const titleId = useId();
-  const bodyId = useId();
-  const box = useRef<HTMLDivElement>(null);
-
-  useEffect(() => {
-    box.current
-      ?.querySelector<HTMLButtonElement>("[data-keep]")
-      ?.focus({ preventScroll: true });
-  }, []);
-
   return (
@@ -247,3 +279,3 @@ export function DiscardConfirm({
       className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-6 animate-[kb-fade-in_180ms_ease-out]"
-      onClick={(event) => {
+      onClick={(event: MouseEvent<HTMLDivElement>) => {
         if (event.target === event.currentTarget) onKeep();
@@ -252,3 +284,3 @@ export function DiscardConfirm({
       <div
-        ref={box}
+        ref={boxRef}
         role="alertdialog"
@@ -256,3 +288,3 @@ export function DiscardConfirm({
         aria-labelledby={titleId}
-        aria-describedby={bodyId}
+        aria-describedby={body ? bodyId : undefined}
         className="w-full max-w-[300px] rounded-[28px] bg-glass-solid p-[22px_18px_16px] text-center shadow-[0_20px_60px_rgb(0_0_0/0.3)] animate-[kb-pop-in_180ms_cubic-bezier(0.32,0.72,0,1)]"
@@ -260,13 +292,15 @@ export function DiscardConfirm({
         <h3 id={titleId} className="text-[19px] leading-6 font-bold text-ink">
-          Bỏ thay đổi?
+          {title}
         </h3>
-        <p id={bodyId} className="mt-2 text-[15px] leading-5 text-muted">
-          Những gì vừa nhập sẽ không được lưu.
-        </p>
+        {body && (
+          <p id={bodyId} className="mt-2 text-[15px] leading-5 text-muted">
+            {body}
+          </p>
+        )}
         <div className="mt-4 flex flex-col gap-2">
-          <Button variant="danger" block onClick={onDiscard}>
-            Bỏ thay đổi
+          <Button variant="danger" block onClick={onConfirm}>
+            {confirm}
           </Button>
           <Button variant="secondary" block data-keep onClick={onKeep}>
-            Tiếp tục nhập
+            {keep}
           </Button>
@@ -277 +311,43 @@ export function DiscardConfirm({
 }
+
+// Spec §5.2: centred, solid and above the keyboard-free sheet, so it cannot be missed.
+// Focus starts on the safe button.
+export function ConfirmPanel(props: ConfirmPanelProps) {
+  const titleId = useId();
+  const bodyId = useId();
+  const box = useRef<HTMLDivElement>(null);
+
+  useEffect(() => {
+    box.current
+      ?.querySelector<HTMLButtonElement>("[data-keep]")
+      ?.focus({ preventScroll: true });
+  }, []);
+
+  return (
+    <ConfirmPanelView
+      {...props}
+      titleId={titleId}
+      bodyId={bodyId}
+      boxRef={box}
+    />
+  );
+}
+
+export function DiscardConfirm({
+  onDiscard,
+  onKeep,
+}: {
+  onDiscard: () => void;
+  onKeep: () => void;
+}) {
+  return (
+    <ConfirmPanel
+      title="Bỏ thay đổi?"
+      body="Những gì vừa nhập sẽ không được lưu."
+      confirm="Bỏ thay đổi"
+      keep="Tiếp tục nhập"
+      onConfirm={onDiscard}
+      onKeep={onKeep}
+    />
+  );
+}
diff --git a/lib/ui/sheet.ts b/lib/ui/sheet.ts
index 0098c1e..078dce7 100644
--- a/lib/ui/sheet.ts
+++ b/lib/ui/sheet.ts
@@ -10,3 +10,3 @@ export function shouldDismissDrag(dy: number): boolean {
 
-export type CloseStep = "close" | "confirm" | "keep";
+export type CloseStep = "close" | "confirm" | "keep" | "decline";
 
@@ -14,3 +14,10 @@ export type CloseStep = "close" | "confirm" | "keep";
 // While the discard dialog is up, another close request (Esc) means "Tiếp tục nhập".
-export function closeStep(dirty: boolean, confirming: boolean): CloseStep {
+// Spec 2026-12-24 (lần 2) R73: while a question of the sheet's owner is up
+// ("Xóa bản ghi này?"), a close request declines it and the sheet stays.
+export function closeStep(
+  dirty: boolean,
+  confirming: boolean,
+  asking = false,
+): CloseStep {
+  if (asking) return "decline";
   if (confirming) return "keep";
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 255 passed (255), Tests 2793 passed (2793); `0` (không còn `window.confirm` trong `LogEditSheet.tsx`). Đã commit `feat(history): Xóa bản ghi asks in a panel of the app`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && grep -c "window.confirm" components/history/LogEditSheet.tsx`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  255 passed (255)`, `Tests  2793 passed (2793)`; `0` (lệnh `grep -c` cuối in `0` và thoát với mã 1; đó không phải lỗi).

```bash
git add lib/ui/sheet.ts components/ui/Sheet.tsx components/history/LogEditSheet.tsx
git commit -m "feat(history): Xóa bản ghi asks in a panel of the app" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Thông báo có giờ đóng, và biết mình bị thay (phần toast của spec R75; phần "toast đóng lúc tới hạn" của T19)

**Files:**

- Modify: `lib/ui/toast.ts`, `components/ui/Toast.tsx`
- Test: `lib/ui/toast.test.ts`

**Interfaces:**

- Consumes: `toastReducer`, `TOAST_MS`, `ToastItem` (đã có).
- Produces: `ToastOptions`, `toastDelay`, `replacedToast`; `ShowToast` nhận tham số thứ ba.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply` áp sạch vào `lib/ui/toast.test.ts`.

`lib/ui/toast.test.ts`, `describe` mới "a toast with a closing time": sự kiện `show` giữ `until` và `onReplaced` trên thông báo, thông báo thường không có hai trường đó, và reducer không tự gọi `onReplaced`; `toastDelay` của thông báo có giờ đóng là khoảng còn lại tới giờ đó (5000, 3200, 1 ms), là 0 khi giờ đó đã qua (đúng lúc và 90 giây sau), và là 5000 ms cho thông báo thường dù hỏi lúc nào; `replacedToast` trả thông báo cũ chỉ khi một thông báo khác id đang ở chỗ nó, không trả gì khi nó đóng (hết giờ hoặc bấm nút), khi chưa có gì trước, hay khi vẫn là nó.

```diff
diff --git a/lib/ui/toast.test.ts b/lib/ui/toast.test.ts
index 5e755a2..e3009a7 100644
--- a/lib/ui/toast.test.ts
+++ b/lib/ui/toast.test.ts
@@ -1,3 +1,10 @@
 import { describe, expect, it, vi } from "vitest";
-import { INITIAL_TOAST, TOAST_MS, toastReducer } from "./toast";
+import {
+  INITIAL_TOAST,
+  replacedToast,
+  TOAST_MS,
+  toastDelay,
+  toastReducer,
+  type ToastItem,
+} from "./toast";
 
@@ -38 +45,63 @@ describe("toastReducer", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R75 (T19): the toast of a held delete closes when
+// the hold ends, and says so when another toast takes its place before that.
+describe("a toast with a closing time", () => {
+  const NOW = 1_000_000;
+  const item = (id: number, until?: number): ToastItem => ({
+    id,
+    message: "Đã xóa Tã ướt",
+    until,
+  });
+
+  it("keeps its closing time and what to do when it is replaced; a plain toast has neither", () => {
+    const onReplaced = vi.fn();
+    const held = toastReducer(INITIAL_TOAST, {
+      type: "show",
+      message: "Đã xóa Tã ướt",
+      until: NOW + 5000,
+      onReplaced,
+    });
+    expect(held.current).toEqual({
+      id: 1,
+      message: "Đã xóa Tã ướt",
+      action: undefined,
+      until: NOW + 5000,
+      onReplaced,
+    });
+    const plain = toastReducer(held, { type: "show", message: "b" });
+    expect(plain.current?.until).toBeUndefined();
+    expect(plain.current?.onReplaced).toBeUndefined();
+    // The reducer calls nothing: it may run twice for one event.
+    expect(onReplaced).not.toHaveBeenCalled();
+  });
+
+  it("closes at that time, however late it appeared", () => {
+    expect(toastDelay(item(1, NOW + 5000), NOW)).toBe(5000);
+    expect(toastDelay(item(1, NOW + 5000), NOW + 1800)).toBe(3200);
+    expect(toastDelay(item(1, NOW + 5000), NOW + 4999)).toBe(1);
+  });
+
+  it("closes at once when its time has passed, as when the app comes back to the front", () => {
+    expect(toastDelay(item(1, NOW + 5000), NOW + 5000)).toBe(0);
+    expect(toastDelay(item(1, NOW + 5000), NOW + 90_000)).toBe(0);
+  });
+
+  it("a plain toast lasts five seconds from when it appeared", () => {
+    expect(toastDelay(item(1), NOW)).toBe(5000);
+    expect(toastDelay(item(1), NOW + 90_000)).toBe(5000);
+  });
+
+  it("is replaced only when another toast took its place", () => {
+    const first = item(1, NOW + 5000);
+    const second = item(2);
+    expect(replacedToast(first, second)).toBe(first);
+    // Closed by its timer or by its own button.
+    expect(replacedToast(first, null)).toBeNull();
+    // The first toast, and a render that changed nothing.
+    expect(replacedToast(null, first)).toBeNull();
+    expect(replacedToast(first, first)).toBeNull();
+    expect(replacedToast(first, { ...first })).toBeNull();
+    expect(replacedToast(null, null)).toBeNull();
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: năm dòng × (cả năm test của "a toast with a closing time"); Test Files 1 failed (1), Tests 5 failed | 3 passed (8). Đã commit `test(toast): a toast can close at a set time and tell when it is replaced`.

Run: `bunx vitest run lib/ui/toast.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` (cả năm test của "a toast with a closing time"), `Test Files  1 failed (1)`, `Tests  5 failed | 3 passed (8)`.

```bash
git add lib/ui/toast.test.ts
git commit -m "test(toast): a toast can close at a set time and tell when it is replaced" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết phần toast (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply` áp sạch vào `components/ui/Toast.tsx` và `lib/ui/toast.ts`.

- `lib/ui/toast.ts`: `ToastOptions`; `ToastItem` và sự kiện `show` mang `until`, `onReplaced`; `toastDelay`; `replacedToast`.
- `components/ui/Toast.tsx`: `ShowToast` nhận `options` và được xuất. `ToastProvider` có ba việc: (1) một ref giữ thông báo của lần vẽ trước; sau mỗi lần thông báo đổi, `replacedToast(trước, nay)?.onReplaced?.()` được gọi trong effect, không trong reducer; (2) hẹn giờ đóng bằng `toastDelay(current, Date.now())` thay cho `TOAST_MS` cứng; (3) khi `document.visibilityState` thành `visible` và thông báo có `until`, hẹn lại bằng `toastDelay` tính ở lúc đó.

```diff
diff --git a/components/ui/Toast.tsx b/components/ui/Toast.tsx
index c9aadc7..3c84668 100644
--- a/components/ui/Toast.tsx
+++ b/components/ui/Toast.tsx
@@ -8,2 +8,3 @@ import {
   useReducer,
+  useRef,
   type ReactNode,
@@ -12,3 +13,4 @@ import {
   INITIAL_TOAST,
-  TOAST_MS,
+  replacedToast,
+  toastDelay,
   toastReducer,
@@ -16,5 +18,10 @@ import {
   type ToastItem,
+  type ToastOptions,
 } from "@/lib/ui/toast";
 
-type ShowToast = (message: string, action?: ToastAction) => void;
+export type ShowToast = (
+  message: string,
+  action?: ToastAction,
+  options?: ToastOptions,
+) => void;
 
@@ -61,3 +68,4 @@ export function ToastProvider({ children }: { children: ReactNode }) {
   const show = useCallback<ShowToast>(
-    (message, action) => dispatch({ type: "show", message, action }),
+    (message, action, options) =>
+      dispatch({ type: "show", message, action, ...options }),
     [],
@@ -65,9 +73,27 @@ export function ToastProvider({ children }: { children: ReactNode }) {
   const current = state.current;
+  // Spec 2026-12-24 (lần 2) R75: tells a toast that another took its place.
+  const last = useRef<ToastItem | null>(null);
+  useEffect(() => {
+    const before = last.current;
+    last.current = current;
+    replacedToast(before, current)?.onReplaced?.();
+  }, [current]);
   useEffect(() => {
     if (!current) return;
-    const timer = window.setTimeout(
-      () => dispatch({ type: "dismiss", id: current.id }),
-      TOAST_MS,
-    );
-    return () => window.clearTimeout(timer);
+    const close = () => dispatch({ type: "dismiss", id: current.id });
+    let timer = window.setTimeout(close, toastDelay(current, Date.now()));
+    // R75: a page that was hidden may not have counted its timers down. Back
+    // in front, a toast with a closing time is timed anew, and one whose
+    // time has passed closes at once.
+    const onVisible = () => {
+      if (document.visibilityState !== "visible") return;
+      if (current.until === undefined) return;
+      window.clearTimeout(timer);
+      timer = window.setTimeout(close, toastDelay(current, Date.now()));
+    };
+    document.addEventListener("visibilitychange", onVisible);
+    return () => {
+      window.clearTimeout(timer);
+      document.removeEventListener("visibilitychange", onVisible);
+    };
   }, [current]);
diff --git a/lib/ui/toast.ts b/lib/ui/toast.ts
index ea57b94..d253287 100644
--- a/lib/ui/toast.ts
+++ b/lib/ui/toast.ts
@@ -3,6 +3,17 @@ export const TOAST_MS = 5000;
 export type ToastAction = { label: string; onAction: () => void };
-export type ToastItem = { id: number; message: string; action?: ToastAction };
+// Spec 2026-12-24 (lần 2) R75. `until` (epoch ms): the toast closes then, in
+// place of TOAST_MS after it appeared. `onReplaced`: called when another toast
+// is drawn while this one is still up; a toast that closed by its timer, or by
+// its own button, was not replaced. At the edges: a button whose handler shows
+// another toast at once does count as replaced, and a toast that was never
+// drawn, because another came in the same render, is not told.
+export type ToastOptions = { until?: number; onReplaced?: () => void };
+export type ToastItem = {
+  id: number;
+  message: string;
+  action?: ToastAction;
+} & ToastOptions;
 export type ToastState = { nextId: number; current: ToastItem | null };
 export type ToastEvent =
-  | { type: "show"; message: string; action?: ToastAction }
+  | ({ type: "show"; message: string; action?: ToastAction } & ToastOptions)
   | { type: "dismiss"; id: number };
@@ -19,2 +30,4 @@ export function toastReducer(state: ToastState, event: ToastEvent): ToastState {
         action: event.action,
+        until: event.until,
+        onReplaced: event.onReplaced,
       },
@@ -23 +36,16 @@ export function toastReducer(state: ToastState, event: ToastEvent): ToastState {
 }
+
+// How long from `now` (epoch ms) until the toast closes. Asked when it
+// appears, and again when the app comes back to the front: a toast whose
+// time passed meanwhile closes at once.
+export function toastDelay(item: ToastItem, now: number): number {
+  return item.until === undefined ? TOAST_MS : Math.max(0, item.until - now);
+}
+
+// The toast that `current` just took the place of, or null.
+export function replacedToast(
+  before: ToastItem | null,
+  current: ToastItem | null,
+): ToastItem | null {
+  return before && current && before.id !== current.id ? before : null;
+}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 255 passed (255), Tests 2798 passed (2798). Đã commit `feat(toast): a toast can close at a set time and tell when it is replaced`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  255 passed (255)`, `Tests  2798 passed (2798)`.

```bash
git add lib/ui/toast.ts components/ui/Toast.tsx
git commit -m "feat(toast): a toast can close at a set time and tell when it is replaced" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan**

Kết quả khi thực thi: `16`; `0`.

Run: `git log --oneline 7dc67ee..HEAD | wc -l && git status --short | grep -v "^?? docs/blueprint/plans/" | wc -l`
Expected: `16`; `0`.

Bảng hỏi được đo trên trình duyệt ở 390×844 và 375×812, và giờ đóng của thông báo được đo bằng đồng hồ thật, ở plan F6.
