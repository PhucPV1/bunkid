# Kim Bun — UX lần 2, plan F5: xóa bản ghi có "Hoàn tác" trong 5 giây Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25)

**Status:** approved 2026-12-25

**Goal:** Bấm "Xóa" một bản ghi đã kết thúc (hoặc không có thời lượng): phiếu đóng, dòng mất khỏi mọi danh sách ngay, và thông báo "Đã xóa {mô tả}" hiện với nút "Hoàn tác" trong 5 giây. Trong 5 giây đó lệnh xóa nằm trong outbox mà chưa được gửi; bấm "Hoàn tác" thì lệnh bị gỡ, không gì được gửi, và dòng trở lại đúng chỗ cũ, cả khi mất mạng. Hết 5 giây, hoặc khi một thông báo khác thay chỗ nó, lệnh được gửi; bấm "Hoàn tác" muộn thì nhận "Không hoàn tác được: bản ghi đã xóa". Xóa một đồng hồ đang chạy thì như hiện tại (gửi ngay), kèm thông báo "Đã xóa …" không có "Hoàn tác".

**Architecture:** `lib/data/outbox.ts` có ba hàm mới trên nền plan F4: `enqueueHeldDelete` xếp một lệnh xóa với `holdUntil = bây giờ + 5 giây` và trả về `HeldDelete` (id của mục, hạn giữ, và các chỗ dòng đó đang nằm trong bộ nhớ đệm cùng chính dòng đó); `cancelHeldDelete` gỡ mục trong một transaction nếu nó còn đang giữ, rồi đặt dòng lại vào đúng các chỗ đó; `releaseHold` kéo hạn giữ về bây giờ và yêu cầu flush. Phần dùng chung với `enqueueLogChange` là `queueLogEntry`. Hai hàm thuần `logPlaces` và `putLogBack` (`lib/data/outboxCore.ts`) tìm và đặt lại dòng trong danh sách thường và trong các trang của truy vấn vô hạn. `LogEditSheet` chọn giữa lệnh xóa có giữ và lệnh xóa thường bằng `deleteHeld`, rồi gọi `onDeleted(câu, held)`; `QuickActionsProvider.showDeleted` hiện thông báo với `until` và `onReplaced` của plan F3.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Vitest 5.0.5 (môi trường `node`, không jsdom), Dexie 4.4.7, TanStack Query 5.105.0, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan F1–F4 (20 commit trên `main` @ `7dc67ee`). Baseline: `Test Files  256 passed (256)`, `Tests  2819 passed (2819)`.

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
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f5.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `7dc67ee`), đã áp đúng các patch của plan F1–F4 rồi của plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Kiểu ở trạng thái đỏ.** Sau mỗi commit test và trước patch mã kế tiếp, `bun run typecheck` báo lỗi. Chỉ chạy `typecheck` ở các bước ghi nó.
- **IndexedDB trong test.** Vitest chạy ở môi trường `node`, không có IndexedDB. `lib/data/outboxHeldDelete.test.ts` thay `./localDb` bằng một bảng trong bộ nhớ, như `lib/data/outboxEpisodesQueue.test.ts` đang làm; `transaction` của nó chạy thẳng phần việc được giao. Transaction thật của Dexie, và việc đồng hồ được đọc bên trong nó (xem ghi chú "Vì sao đồng hồ được đọc trước hàng đợi" của plan F4), chạy trên trình duyệt ở plan F6.
- **`cancelHeldDelete` phải đọc đồng hồ bên trong transaction**, sau khi đọc mục. Đưa `Date.now()` ra ngoài transaction là mở lại khe hở mà plan F4 đã đóng.
- **Next.js.** Không patch nào đụng API của Next; các tệp bị sửa là luật thuần, hàm dữ liệu và component client đã có.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Sáu file plan F1–F6 (untracked) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan F6, Task 3). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan F6, Task 3.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần dữ liệu của R74, R75, R76: lệnh xóa có giữ, gỡ lại, thả sớm; phần "hoàn tác gỡ mục, không gửi gì và đặt lại đúng dòng gốc khi mất mạng", "hàm gỡ từ chối mục đã quá hạn", "toast bị thay làm `holdUntil` thành bây giờ" của T19 |
| Task 2 | R74, R75, R76, R77; test T19 (xong) |
| Plan F1 | R69, R70, R71; T17, T18 |
| Plan F2 | R72, R78, R85 |
| Plan F3 | R73; phần toast của R75 |
| Plan F4 | Phần flush của R75; R84 |
| Plan F6 | Phần "phiếu Ghi bù" của T20; R90; T21; kiểm cuối mốc của §3.4; chuẩn bị M9 |
| Đã xong | R1–R8, R10–R43, R45–R64, R80–R83, R86–R89; T1–T16; M2 (plan A1 tới E4) |
| Chờ người dùng | M1, M3–M9 trên iPhone, ghi vào Bước 45 ở plan F6 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| §3.1: "Mọi lần ghi `logs` vẫn đi qua outbox (`enqueueLogChange`)" | Lệnh xóa có giữ đi qua `enqueueHeldDelete`. Nó và `enqueueLogChange` cùng gọi một hàm trong tệp, `queueLogEntry` (lưu mục, hủy các lần tải đang chạy, sửa bộ nhớ đệm, yêu cầu flush); `enqueueLogChange` giữ nguyên chữ ký và hành vi | Lệnh có giữ phải trả về id của mục và các chỗ của dòng, thứ `enqueueLogChange` không trả | cách làm — assistant |
| R76: "đúng dòng gốc đã lưu trước khi xóa được đặt lại vào mọi danh sách trong bộ nhớ đệm" | Dòng và các chỗ của nó (danh sách nào, trang nào) được ghi lại từ bộ nhớ đệm đúng lúc xếp lệnh xóa; "Hoàn tác" đặt dòng đó lại vào đúng các chỗ ấy, theo thứ tự giờ bắt đầu. React Query chia sẻ cấu trúc với dữ liệu cũ, nên object nằm trong danh sách sau đó bằng dòng gốc ở từng trường, không nhất thiết là cùng một object | Không cần máy chủ, nên làm được khi mất mạng | cách làm — assistant |
| R76 (như trên) | Sau khi đặt lại, mọi danh sách dưới `logsKey` được đánh dấu cần tải lại (`invalidateQueries`). Có mạng thì chúng tải lại ngay; mất mạng thì chỉ có phần đặt lại | Một danh sách được tải lần đầu trong 5 giây giữ (ví dụ vừa mở Nhật ký) chưa từng có dòng đó, nên không nằm trong các chỗ đã ghi | gap filled — assistant |
| R76 (như trên) | Một chỗ không còn như lúc ghi (truy vấn nay ít trang hơn, hoặc đổi từ trang sang danh sách) thì bị bỏ qua; danh sách đã có sẵn dòng đó thì giữ nguyên | Không đoán chỗ mới cho dòng; lần tải lại sẽ sửa | gap filled — assistant |
| R76: hàm gỡ "từ chối mục đã quá hạn hoặc đã gửi" | Cũng từ chối mục đã được thả sớm theo R75 (hạn của nó đã bị kéo về lúc thả). Mục có `holdUntil` đúng bằng bây giờ tính là đã quá hạn | Cùng một luật `isHeld` với flush | theo spec |
| R75: "Toast bị toast khác thay trước hạn: `holdUntil` thành bây giờ" | `releaseHold` không bao giờ kéo dài hạn (mục đã quá hạn thì không đổi), không làm gì với mục không còn, và vẫn yêu cầu flush. Nếu chính `releaseHold` lỗi (thiết bị không ghi được) thì lỗi bị bỏ qua: mục vẫn được gửi khi hết hạn gốc | Không có ai để báo: thông báo của lệnh xóa đã bị thay | gap filled — assistant |
| R74: "hiện toast `Đã xóa {mô tả}`" | `{mô tả}` tả bản ghi phiếu đang cầm lúc bấm "Xóa", cắt ở 60 ký tự như mọi toast; đồng hồ đang chạy (R77) được tả tới lúc bấm: "Đã xóa Ngủ · 45 phút (đang chạy)" | Cùng cách với R72 | gap filled — assistant |
| R74: "phiếu đóng, dòng biến mất…" | Nếu thiết bị không xếp được lệnh xóa (hết chỗ lưu), phiếu ở lại và hiện câu lỗi, không có thông báo, như hiện tại | Không báo "Đã xóa" cho một việc chưa xảy ra | theo spec |
| R76: "Nếu hàm gỡ từ chối: hiện `Không hoàn tác được: bản ghi đã xóa`" | Nếu hàm gỡ ném lỗi (thiết bị không đọc được outbox) thì hiện "Không hoàn tác được: {lỗi}", như mọi "Hoàn tác" khác | Hai trường hợp khác nhau; câu của R76 chỉ đúng với trường hợp đầu | gap filled — assistant |
| R75: "Mục đang giữ được đếm trong viên chờ đồng bộ như mọi mục" | Không sửa mã: viên đếm mọi mục của người dùng trong outbox (`useOutboxEntries`). Dấu chờ đồng bộ trên dòng không liên quan, vì dòng đang ẩn | Đã đúng sẵn | theo spec |
| R72 và R74 | "Hoàn tác" của thông báo "Đã ghi …" (xóa bản ghi vừa thêm) vẫn là lệnh xóa thường, không giữ | Plan F2; R74 nói về nút "Xóa bản ghi" | theo spec |
| R76 không nói gì sau khi "Hoàn tác" thành công | Không có thông báo thứ hai: dòng hiện lại là câu trả lời | Như "Hoàn tác" của ghi nhanh | gap filled — assistant |
| R76 (như trên) | Khi hàm gỡ ném lỗi, mục vẫn nằm trong outbox, nên lệnh xóa vẫn được gửi lúc hết hạn giữ; thông báo "Không hoàn tác được: {lỗi}" nói điều đó | Không có cách nào khác để gỡ mục khi thiết bị không đọc được outbox | gap filled — assistant |
| R74: "phiếu đóng … hiện toast" | Nếu phiếu bị gỡ khỏi màn hình trong lúc lệnh xóa đang được lưu vào máy (vài mili giây), lệnh vẫn được xếp và gửi sau 5 giây, nhưng không có thông báo. Phiếu không tự đóng trong lúc đó (các nút bị khóa), nên chỉ xảy ra khi trang bị rời đi đúng lúc ấy; `onSaved` của plan F2 cũng vậy | Cách `mutate` của React Query gọi `onSuccess` | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** plan F4: `OutboxEntry.holdUntil`, `isHeld`. Plan F3: `ToastOptions` (`until`, `onReplaced`), tham số thứ ba của `useToast()`; state `deleting` và hàm `deleteLog` của `LogEditSheet`; `describe` "Xóa bản ghi asks in a panel of the app" của `logeditsave.test.tsx`. Plan F2: `QuickActionsValue.showUndo`, `UndoToast`, `components/actions/quickactionsundo.test.tsx` (`actionsOver`), prop `onSaved`. Đã có trên `main`: `applyToCache`, `overlayPending`, `withPending`, `flushRequests`, `localDb`, `describeLog`, `toastText`, `undoFailedMessage`, `UNDO_LABEL`, `useDeleteLog`.

**Produces** (plan F6 dùng đúng các tên này):

- `lib/data/outboxCore.ts`: `LogPlace = { key: readonly unknown[]; page: number | null; row: LogRow }`; `logPlaces(queries: readonly (readonly [readonly unknown[], unknown])[], id: string): LogPlace[]`; `putLogBack(data: unknown, place: Pick<LogPlace, "page" | "row">): unknown`.
- `lib/data/outbox.ts`: `DELETE_HOLD_MS = 5000`; `HeldDelete = { entryId: string; babyId: string; holdUntil: number; places: LogPlace[] }`; `enqueueHeldDelete(queryClient: QueryClient, change: Pick<OutboxEntry, "rowId" | "babyId" | "userId">): Promise<HeldDelete>`; `cancelHeldDelete(queryClient: QueryClient, held: HeldDelete): Promise<boolean>`; `releaseHold(entryId: string): Promise<void>`.
- `lib/rules/undo.ts`: `deletedMessage(log: LogLike, now: Date): string`; `deleteHeld(log: { ended_at: string | null }): boolean`; `DELETE_SENT = "bản ghi đã xóa"`.
- `lib/data/logs.ts`: `useHoldDelete(babyId: string, userId: string)`, một mutation nhận id của dòng và trả về `HeldDelete`.
- `components/actions/QuickActions.tsx`: `QuickActionsValue.showDeleted: (message: string, held: HeldDelete | null) => void`.
- `components/history/LogEditSheet.tsx` và `components/history/LogSheets.tsx`: prop `onDeleted?: (message: string, held: HeldDelete | null) => void`.
- Nhánh sau plan này: 24 commit trên `7dc67ee`; `Test Files  257 passed (257)`, `Tests  2852 passed (2852)`.

---

### Task 1: Lệnh xóa có giữ: xếp, gỡ lại, thả sớm (phần dữ liệu của spec R74, R75, R76)

**Files:**

- Modify: `lib/data/outboxCore.ts`, `lib/data/outbox.ts`
- Test: `lib/data/outboxHeldDelete.test.ts` (mới), `lib/data/outboxCore.test.ts`

**Interfaces:**

- Consumes: `OutboxEntry.holdUntil`, `isHeld` (plan F4); `applyToCache`, `localDb`, `flushRequests` (đã có).
- Produces: `LogPlace`, `logPlaces`, `putLogBack`, `DELETE_HOLD_MS`, `HeldDelete`, `enqueueHeldDelete`, `cancelHeldDelete`, `releaseHold` (Task 2 dùng).

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `20`; tsc sạch; Test Files 256 passed (256), Tests 2819 passed (2819). Dòng 7 của plan này bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 7dc67ee..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `20`; `tsc --noEmit` không in lỗi; `Test Files  256 passed (256)`, `Tests  2819 passed (2819)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f5.md`
Expected (not run here): dòng bắt đầu bằng `**Status:** approved`. Còn ghi `draft` thì dừng và hỏi người dùng.

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply` áp sạch vào `lib/data/outboxCore.test.ts` và tệp mới `lib/data/outboxHeldDelete.test.ts`.

- `lib/data/outboxCore.test.ts`, `describe` mới "logPlaces and putLogBack": `logPlaces` tìm dòng trong mọi danh sách và mọi trang có nó, kèm khóa truy vấn, số trang (`null` cho danh sách thường) và chính object của dòng; bỏ qua truy vấn chưa có dữ liệu. `putLogBack` đặt dòng vào danh sách thường theo thứ tự `started_at`, vào đúng trang đã ghi và không trang nào khác; trả lại nguyên dữ liệu (cùng tham chiếu) khi dòng đã có sẵn, khi trang đó không còn, khi hình của dữ liệu khác với chỗ đã ghi, hoặc khi chưa có dữ liệu.
- Tệp mới `lib/data/outboxHeldDelete.test.ts`: `./localDb` là một bảng trong bộ nhớ; `QueryClient` là thật, có sẵn danh sách của Hôm nay (`["logs", "b1"]`), hai trang của Nhật ký (`["logs", "b1", "history"]`) và danh sách của một bé khác; đồng hồ giả.
  - `enqueueHeldDelete`: mục được lưu là một `delete` của bảng `logs` với `holdUntil` đúng bằng bây giờ + 5000 ms, và một flush được yêu cầu (R75); dòng mất ngay khỏi danh sách và khỏi trang của bé đó, không mất ở bé khác, và `places` ghi đúng hai chỗ kèm chính dòng đó (R74); `withPending` trên dữ liệu vừa tải vẫn bỏ dòng đó trong lúc mục còn chờ (R74); `enqueueLogChange` thường thì mục không có `holdUntil`.
  - `cancelHeldDelete` (R76): ở giây 4,999 nó trả `true`, outbox trống, và không có flush nào được yêu cầu; dòng trở lại cả hai chỗ, bằng dòng gốc ở mọi trường (`created_by` vẫn là của người ghi), mà không cần máy chủ; với một danh sách đang có người quan sát (`QueryObserver` có `queryFn`) và `onlineManager` ở trạng thái mất mạng, dòng trở lại ngay, `queryFn` không được gọi và lần tải lại được yêu cầu nằm chờ mạng (`fetchStatus` là `paused`); một lần tải lại đang chạy lúc bấm "Hoàn tác", trả lời muộn bằng danh sách không có dòng đó, không ghi đè được danh sách, và lần tải lại mới mới là lần được dùng; danh sách đã được tải lại trong lúc giữ (có một dòng mới, không có dòng bị xóa) nhận dòng về đúng chỗ theo giờ; `cancelQueries` được gọi trước khi đặt lại và `invalidateQueries` sau đó, mỗi thứ một lần, với khóa `["logs", "b1"]`; từ đúng giây 5 nó trả `false`, mục còn nguyên, dòng vẫn ẩn; mục đã bị flush lấy đi thì `false`; mục đã bị `releaseHold` thả thì `false` dù hạn gốc chưa tới.
  - `releaseHold` (R75): `holdUntil` thành đúng bây giờ, `isHeld` thành sai, một flush được yêu cầu; nó không kéo dài một hạn đã qua, và không ném lỗi với mục không còn.

```diff
diff --git a/lib/data/outboxCore.test.ts b/lib/data/outboxCore.test.ts
index b405cf0..72d0bc7 100644
--- a/lib/data/outboxCore.test.ts
+++ b/lib/data/outboxCore.test.ts
@@ -7,4 +7,6 @@ import {
   isHeld,
+  logPlaces,
   overlayPending,
   pendingRowIds,
+  putLogBack,
   type OutboxEntry,
@@ -244 +246,65 @@ describe("a held delete", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R76 (T19): "Hoàn tác" puts the very row back where
+// it was, without asking the server.
+describe("logPlaces and putLogBack", () => {
+  const a = row("a", "2026-11-15T02:00:00.000Z", "2026-11-15T02:30:00.000Z");
+  const b = row("b", "2026-11-15T01:00:00.000Z", "2026-11-15T01:30:00.000Z");
+  const c = row("c", "2026-11-15T03:00:00.000Z", "2026-11-15T03:30:00.000Z");
+  const old = row("o", "2026-11-01T01:00:00.000Z", "2026-11-01T01:30:00.000Z");
+  const recent = ["logs", "b1"] as const;
+  const history = ["logs", "b1", "history"] as const;
+  const paged = (...pages: LogRow[][]) => ({
+    pages,
+    pageParams: pages.map((_, i) => i),
+  });
+
+  it("finds the row in every list and page that holds it, as the very object", () => {
+    const places = logPlaces(
+      [
+        [recent, [a, b]],
+        [history, paged([a, b], [old])],
+        [["logs", "b1", "stats", "x"], [b]],
+        [["logs", "b1", "range", "x", "open"], undefined],
+      ],
+      "a",
+    );
+    expect(places).toEqual([
+      { key: recent, page: null, row: a },
+      { key: history, page: 0, row: a },
+    ]);
+    expect(places[0].row).toBe(a);
+    expect(logPlaces([[history, paged([b], [old])]], "o")).toEqual([
+      { key: history, page: 1, row: old },
+    ]);
+    expect(logPlaces([[recent, [b]]], "a")).toEqual([]);
+    expect(logPlaces([], "a")).toEqual([]);
+  });
+
+  it("puts it back into a plain list, in started_at order, as the same object", () => {
+    const back = putLogBack([c, b], { page: null, row: a }) as LogRow[];
+    expect(back.map((r) => r.id)).toEqual(["c", "a", "b"]);
+    expect(back[1]).toBe(a);
+    expect(putLogBack([], { page: null, row: a })).toEqual([a]);
+  });
+
+  it("puts it back into the page it was on, and into no other", () => {
+    const data = paged([b], [old]);
+    expect(putLogBack(data, { page: 0, row: a })).toEqual(paged([a, b], [old]));
+    expect(putLogBack(data, { page: 1, row: a })).toEqual(paged([b], [a, old]));
+  });
+
+  it("leaves alone what already holds the row, or no longer has that place", () => {
+    const list = [a, b];
+    expect(putLogBack(list, { page: null, row: a })).toBe(list);
+    const data = paged([a], [old]);
+    expect(putLogBack(data, { page: 0, row: a })).toEqual(data);
+    // One page now, where there were two.
+    const short = paged([b]);
+    expect(putLogBack(short, { page: 1, row: old })).toBe(short);
+    // The place was a page, the data is a list, and the other way round.
+    expect(putLogBack(list, { page: 0, row: c })).toBe(list);
+    expect(putLogBack(short, { page: null, row: c })).toBe(short);
+    expect(putLogBack(undefined, { page: null, row: a })).toBeUndefined();
+  });
+});
diff --git a/lib/data/outboxHeldDelete.test.ts b/lib/data/outboxHeldDelete.test.ts
new file mode 100644
index 0000000..d6285fe
--- /dev/null
+++ b/lib/data/outboxHeldDelete.test.ts
@@ -0,0 +1,336 @@
+import {
+  onlineManager,
+  QueryClient,
+  QueryObserver,
+} from "@tanstack/react-query";
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+import type { LogRow } from "@/lib/supabase/rows";
+import {
+  cancelHeldDelete,
+  DELETE_HOLD_MS,
+  enqueueHeldDelete,
+  enqueueLogChange,
+  releaseHold,
+  withPending,
+} from "./outbox";
+import { isHeld, type OutboxEntry } from "./outboxCore";
+import { flushRequests } from "./outboxEvents";
+
+// A stand-in for the device's IndexedDB outbox table. Its transaction runs
+// the work in one go, as IndexedDB does for one "rw" transaction.
+const store = vi.hoisted(() => ({ entries: [] as OutboxEntry[] }));
+
+vi.mock("./localDb", () => {
+  const outbox = {
+    add: async (entry: OutboxEntry) => {
+      store.entries.push(entry);
+    },
+    get: async (id: string) => store.entries.find((entry) => entry.id === id),
+    delete: async (id: string) => {
+      store.entries = store.entries.filter((entry) => entry.id !== id);
+    },
+    orderBy: () => ({ last: async () => store.entries.at(-1) }),
+    where: (field: keyof OutboxEntry) => ({
+      equals: (value: unknown) => ({
+        toArray: async () =>
+          store.entries.filter((entry) => entry[field] === value),
+        modify: async (change: (entry: OutboxEntry) => void) => {
+          for (const entry of store.entries)
+            if (entry[field] === value) change(entry);
+        },
+      }),
+    }),
+  };
+  return {
+    localDb: () => ({
+      outbox,
+      transaction: async <T>(
+        _mode: string,
+        _table: unknown,
+        work: () => Promise<T>,
+      ) => work(),
+    }),
+  };
+});
+
+const NOW = new Date("2026-12-24T08:00:00.000Z");
+const log = (id: string, start: string): LogRow => ({
+  id,
+  baby_id: "b1",
+  type: "diaper",
+  started_at: start,
+  ended_at: start,
+  details: { wet: true, dirty: false },
+  note: null,
+  created_by: "u2",
+  created_at: start,
+  updated_at: start,
+});
+const a = log("a", "2026-12-24T07:00:00.000Z");
+const b = log("b", "2026-12-24T06:00:00.000Z");
+const c = log("c", "2026-12-24T07:30:00.000Z");
+const old = log("o", "2026-12-10T06:00:00.000Z");
+const RECENT = ["logs", "b1"];
+const HISTORY = ["logs", "b1", "history"];
+const OTHER_BABY = ["logs", "b2"];
+const pages = (...of: LogRow[][]) => ({
+  pages: of,
+  pageParams: of.map((_, i) => i),
+});
+
+// A cache with the row in the home list and on the first page of Nhật ký.
+function cache() {
+  const queryClient = new QueryClient();
+  queryClient.setQueryData(RECENT, [a, b]);
+  queryClient.setQueryData(HISTORY, pages([a, b], [old]));
+  queryClient.setQueryData(OTHER_BABY, [a]);
+  return queryClient;
+}
+const ids = (queryClient: QueryClient, key: string[]) =>
+  queryClient.getQueryData<LogRow[]>(key)?.map((row) => row.id);
+const pageIds = (queryClient: QueryClient) =>
+  queryClient
+    .getQueryData<{ pages: LogRow[][] }>(HISTORY)
+    ?.pages.map((page) => page.map((row) => row.id));
+const hold = (queryClient: QueryClient) =>
+  enqueueHeldDelete(queryClient, { rowId: "a", babyId: "b1", userId: "u1" });
+
+let flushed = vi.fn();
+let stopListening = () => {};
+
+beforeEach(() => {
+  vi.useFakeTimers();
+  vi.setSystemTime(NOW);
+  store.entries = [];
+  flushed = vi.fn();
+  stopListening = flushRequests.listen(flushed);
+});
+afterEach(() => {
+  stopListening();
+  onlineManager.setOnline(true);
+  vi.useRealTimers();
+});
+
+// Spec 2026-12-24 (lần 2) R74, R75 (T19).
+describe("enqueueHeldDelete", () => {
+  it("R75: queues a delete that is held for 5 seconds, and asks for a flush", async () => {
+    expect(DELETE_HOLD_MS).toBe(5000);
+    const held = await hold(cache());
+    expect(store.entries).toHaveLength(1);
+    expect(store.entries[0]).toMatchObject({
+      table: "logs",
+      op: "delete",
+      rowId: "a",
+      babyId: "b1",
+      userId: "u1",
+      row: null,
+      attempts: 0,
+      holdUntil: NOW.getTime() + 5000,
+    });
+    expect(held).toMatchObject({
+      entryId: store.entries[0].id,
+      babyId: "b1",
+      holdUntil: NOW.getTime() + 5000,
+    });
+    // The flush this asks for is what sets the runner's wake.
+    expect(flushed).toHaveBeenCalledOnce();
+  });
+
+  it("R74: the row leaves every list of that baby at once; where it was is kept, with the very row", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    expect(ids(queryClient, RECENT)).toEqual(["b"]);
+    expect(pageIds(queryClient)).toEqual([["b"], ["o"]]);
+    expect(ids(queryClient, OTHER_BABY)).toEqual(["a"]);
+    expect(held.places).toEqual([
+      { key: RECENT, page: null, row: a },
+      { key: HISTORY, page: 0, row: a },
+    ]);
+    expect(held.places[0].row).toBe(a);
+  });
+
+  it("R74: a fresh load while it waits comes back without the row", async () => {
+    await hold(cache());
+    expect(await withPending("b1", [a, b], () => true)).toEqual([b]);
+    // Another baby's lists are not touched by it.
+    expect(await withPending("b2", [a, b], () => true)).toEqual([a, b]);
+  });
+
+  it("a plain change still queues without a hold", async () => {
+    await enqueueLogChange(cache(), {
+      op: "delete",
+      rowId: "a",
+      babyId: "b1",
+      userId: "u1",
+      row: null,
+    });
+    expect("holdUntil" in store.entries[0]).toBe(false);
+    expect(isHeld(store.entries[0], NOW.getTime())).toBe(false);
+  });
+});
+
+// R76 (T19).
+describe("cancelHeldDelete", () => {
+  it("R76: within the hold it takes the entry out; nothing was or will be sent, and no flush is asked for", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    flushed.mockClear();
+    vi.setSystemTime(NOW.getTime() + 4999);
+    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
+    expect(store.entries).toEqual([]);
+    expect(flushed).not.toHaveBeenCalled();
+  });
+
+  it("R76: the row is back, as it was, in every list it was in, without a word from the server", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
+    expect(ids(queryClient, RECENT)).toEqual(["a", "b"]);
+    expect(pageIds(queryClient)).toEqual([["a", "b"], ["o"]]);
+    // Not a new row: id, created_by, the times and the details are the row's
+    // own. (React Query shares structure with what it held, so the object in
+    // the list is equal to the row, not the row itself.)
+    expect(queryClient.getQueryData<LogRow[]>(RECENT)?.[0]).toEqual(a);
+    expect(
+      queryClient.getQueryData<{ pages: LogRow[][] }>(HISTORY)?.pages[0][0],
+    ).toEqual(a);
+    expect(a.created_by).toBe("u2");
+    expect(ids(queryClient, OTHER_BABY)).toEqual(["a"]);
+    // With the entry gone a fresh load shows the row again.
+    expect(await withPending("b1", [a, b], () => true)).toEqual([a, b]);
+  });
+
+  // The home list is on screen (it has an observer) and reloads when asked to.
+  function onScreen(queryClient: QueryClient) {
+    const answers: ((rows: LogRow[]) => void)[] = [];
+    const load = vi.fn(
+      () => new Promise<LogRow[]>((resolve) => answers.push(resolve)),
+    );
+    const observer = new QueryObserver<LogRow[]>(queryClient, {
+      queryKey: RECENT,
+      queryFn: load,
+      staleTime: Infinity,
+    });
+    return { load, answers, leave: observer.subscribe(() => {}) };
+  }
+
+  it("R76: with no network the row is back at once, and the reload it asks for waits for the network", async () => {
+    const queryClient = cache();
+    const screen = onScreen(queryClient);
+    const held = await hold(queryClient);
+    onlineManager.setOnline(false);
+    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
+    await vi.advanceTimersByTimeAsync(0);
+    expect(ids(queryClient, RECENT)).toEqual(["a", "b"]);
+    expect(screen.load).not.toHaveBeenCalled();
+    expect(queryClient.getQueryState(RECENT)?.fetchStatus).toBe("paused");
+    screen.leave();
+  });
+
+  it("R76: a reload under way when Hoàn tác is pressed cannot bring the list back without the row", async () => {
+    const queryClient = cache();
+    const screen = onScreen(queryClient);
+    const held = await hold(queryClient);
+    // A realtime event: a reload starts while the delete still waits.
+    void queryClient.invalidateQueries({ queryKey: RECENT });
+    await vi.advanceTimersByTimeAsync(0);
+    expect(screen.load).toHaveBeenCalledOnce();
+    expect(await cancelHeldDelete(queryClient, held)).toBe(true);
+    // It answers late, as loaded under the delete: without the row.
+    screen.answers[0]([b]);
+    await vi.advanceTimersByTimeAsync(0);
+    expect(ids(queryClient, RECENT)).toEqual(["a", "b"]);
+    // The reload asked for after the row came back is the one that counts.
+    expect(screen.load).toHaveBeenCalledTimes(2);
+    screen.answers[1]([c, a, b]);
+    await vi.advanceTimersByTimeAsync(0);
+    expect(ids(queryClient, RECENT)).toEqual(["c", "a", "b"]);
+    screen.leave();
+  });
+
+  it("R76: a load that came in during the hold gets the row back too, in its place by time", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    // A realtime event reloaded the home list: one new row, and no "a".
+    queryClient.setQueryData(RECENT, [c, b]);
+    await cancelHeldDelete(queryClient, held);
+    expect(ids(queryClient, RECENT)).toEqual(["c", "a", "b"]);
+  });
+
+  it("R76: stops the loads under way first, and marks the lists to be loaded anew", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    const order: string[] = [];
+    const cancel = vi
+      .spyOn(queryClient, "cancelQueries")
+      .mockImplementation(async () => {
+        order.push(`cancel:${ids(queryClient, RECENT)?.join()}`);
+      });
+    const invalidate = vi
+      .spyOn(queryClient, "invalidateQueries")
+      .mockImplementation(async () => {
+        order.push(`invalidate:${ids(queryClient, RECENT)?.join()}`);
+      });
+    await cancelHeldDelete(queryClient, held);
+    expect(cancel).toHaveBeenCalledExactlyOnceWith({
+      queryKey: ["logs", "b1"],
+    });
+    expect(invalidate).toHaveBeenCalledExactlyOnceWith({
+      queryKey: ["logs", "b1"],
+    });
+    expect(order).toEqual(["cancel:b", "invalidate:a,b"]);
+  });
+
+  it("R76: refuses an entry whose time has come: it stays queued and the row stays hidden", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    vi.setSystemTime(NOW.getTime() + 5000);
+    expect(await cancelHeldDelete(queryClient, held)).toBe(false);
+    expect(store.entries).toHaveLength(1);
+    expect(ids(queryClient, RECENT)).toEqual(["b"]);
+    expect(pageIds(queryClient)).toEqual([["b"], ["o"]]);
+  });
+
+  it("R76: refuses an entry that was sent already", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    // The flush sent it and took it out of the outbox.
+    store.entries = [];
+    vi.setSystemTime(NOW.getTime() + 1000);
+    expect(await cancelHeldDelete(queryClient, held)).toBe(false);
+    expect(ids(queryClient, RECENT)).toEqual(["b"]);
+  });
+
+  it("R76: refuses an entry that was let go early, though its first time has not come", async () => {
+    const queryClient = cache();
+    const held = await hold(queryClient);
+    vi.setSystemTime(NOW.getTime() + 1000);
+    await releaseHold(held.entryId);
+    vi.setSystemTime(NOW.getTime() + 1001);
+    expect(await cancelHeldDelete(queryClient, held)).toBe(false);
+    expect(store.entries).toHaveLength(1);
+  });
+});
+
+// R75 (T19): the toast of the delete was replaced before its time.
+describe("releaseHold", () => {
+  it("R75: the hold ends now, and a flush is asked for", async () => {
+    const held = await hold(cache());
+    flushed.mockClear();
+    vi.setSystemTime(NOW.getTime() + 1200);
+    await releaseHold(held.entryId);
+    expect(store.entries[0].holdUntil).toBe(NOW.getTime() + 1200);
+    expect(isHeld(store.entries[0], NOW.getTime() + 1200)).toBe(false);
+    expect(flushed).toHaveBeenCalledOnce();
+  });
+
+  it("never makes a hold longer, and does nothing to an entry that is gone", async () => {
+    const held = await hold(cache());
+    vi.setSystemTime(NOW.getTime() + 9000);
+    await releaseHold(held.entryId);
+    expect(store.entries[0].holdUntil).toBe(NOW.getTime() + 5000);
+    store.entries = [];
+    await expect(releaseHold(held.entryId)).resolves.toBeUndefined();
+    expect(store.entries).toEqual([]);
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: mười tám dòng × đúng như Expected (bốn của "logPlaces and putLogBack", ba của "enqueueHeldDelete", chín của "cancelHeldDelete", hai của "releaseHold"); Test Files 2 failed (2), Tests 18 failed | 12 passed (30). Đã commit `test(outbox): a held delete can be taken back, or let go early`.

Run: `bunx vitest run lib/data/outboxCore.test.ts lib/data/outboxHeldDelete.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: mười tám dòng `×` (bốn của "logPlaces and putLogBack"; ba của "enqueueHeldDelete", trừ "a plain change still queues without a hold"; chín của "cancelHeldDelete"; hai của "releaseHold"), `Test Files  2 failed (2)`, `Tests  18 failed | 12 passed (30)`.

```bash
git add lib/data/outboxCore.test.ts lib/data/outboxHeldDelete.test.ts
git commit -m "test(outbox): a held delete can be taken back, or let go early" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết lệnh xóa có giữ (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply` áp sạch vào `lib/data/outbox.ts` và `lib/data/outboxCore.ts`.

- `lib/data/outboxCore.ts`: hàm trong tệp `pagesOf`; kiểu `LogPlace`; `logPlaces`; `putLogBack`.
- `lib/data/outbox.ts`: phần thân của `enqueueLogChange` thành `queueLogEntry(queryClient, entry)`, có thêm một việc: đọc `logPlaces` của dòng từ bộ nhớ đệm sau khi hủy các lần tải và trước khi áp thay đổi, rồi trả về. `enqueueLogChange` dựng mục như cũ và gọi nó. `enqueueHeldDelete` dựng một mục `delete` có `holdUntil = Date.now() + DELETE_HOLD_MS`. `cancelHeldDelete` chạy `db.transaction("rw", db.outbox, …)`: đọc mục, rồi `isHeld(entry, Date.now())`, rồi xóa mục; nếu gỡ được thì `cancelQueries`, `putLogBack` cho từng chỗ, và `invalidateQueries`. `releaseHold` sửa `holdUntil` của mục còn đang giữ thành bây giờ và phát `flushRequests`.

```diff
diff --git a/lib/data/outbox.ts b/lib/data/outbox.ts
index 2799a28..18382b4 100644
--- a/lib/data/outbox.ts
+++ b/lib/data/outbox.ts
@@ -17,2 +17,4 @@ import {
   applyToCache,
+  isHeld,
+  logPlaces,
   overlayPending,
@@ -22,2 +24,4 @@ import {
   overlayPendingMilestones,
+  putLogBack,
+  type LogPlace,
   type OutboxEntry,
@@ -46,2 +50,24 @@ async function nextCreatedAt(): Promise<number> {
 
+// Saves the entry on the device, shows its change at once in every cached
+// list and asks for a flush. Resolves to where the row sat before the change.
+async function queueLogEntry(
+  queryClient: QueryClient,
+  entry: OutboxEntry,
+): Promise<LogPlace[]> {
+  await localDb().outbox.add(entry);
+  const queryKey = ["logs", entry.babyId];
+  // A refetch already in flight would overwrite the optimistic change below.
+  await queryClient.cancelQueries({ queryKey });
+  const places = logPlaces(
+    queryClient.getQueriesData({ queryKey }),
+    entry.rowId,
+  );
+  const nowIso = new Date().toISOString();
+  queryClient.setQueriesData({ queryKey }, (data) =>
+    applyToCache(data, entry, nowIso),
+  );
+  flushRequests.emit();
+  return places;
+}
+
 export async function enqueueLogChange(
@@ -50,2 +76,32 @@ export async function enqueueLogChange(
 ): Promise<void> {
+  await queueLogEntry(queryClient, {
+    ...change,
+    id: crypto.randomUUID(),
+    table: "logs",
+    createdAt: await nextCreatedAt(),
+    attempts: 0,
+  });
+}
+
+// Spec 2026-12-24 (lần 2) R75: how long a deleted log can be taken back.
+export const DELETE_HOLD_MS = 5000;
+
+// What "Hoàn tác" needs to take a held delete back (R76).
+export type HeldDelete = {
+  entryId: string;
+  babyId: string;
+  // Epoch ms: the flush leaves the entry alone until then.
+  holdUntil: number;
+  places: LogPlace[];
+};
+
+// R74, R75: a delete that waits DELETE_HOLD_MS in the outbox before it may be
+// sent. The row leaves every cached list at once, like any queued delete, and
+// stays hidden over fresh loads (withPending) for as long as the entry waits;
+// the app being closed meanwhile changes nothing (R84).
+export async function enqueueHeldDelete(
+  queryClient: QueryClient,
+  change: Pick<OutboxEntry, "rowId" | "babyId" | "userId">,
+): Promise<HeldDelete> {
+  const holdUntil = Date.now() + DELETE_HOLD_MS;
   const entry: OutboxEntry = {
@@ -54,12 +110,54 @@ export async function enqueueLogChange(
     table: "logs",
+    op: "delete",
+    row: null,
     createdAt: await nextCreatedAt(),
     attempts: 0,
+    holdUntil,
   };
-  await localDb().outbox.add(entry);
-  // A refetch already in flight would overwrite the optimistic change below.
-  await queryClient.cancelQueries({ queryKey: ["logs", change.babyId] });
-  const nowIso = new Date().toISOString();
-  queryClient.setQueriesData({ queryKey: ["logs", change.babyId] }, (data) =>
-    applyToCache(data, entry, nowIso),
-  );
+  const places = await queueLogEntry(queryClient, entry);
+  return { entryId: entry.id, babyId: change.babyId, holdUntil, places };
+}
+
+// R76: takes a held delete back. True when the entry was still held: it is
+// gone from the outbox, nothing was or will be sent, and the row is back, as
+// it was, in every list it was in, network or not. False when its time had
+// come (it may have been sent already): nothing is changed.
+export async function cancelHeldDelete(
+  queryClient: QueryClient,
+  held: HeldDelete,
+): Promise<boolean> {
+  const db = localDb();
+  // One transaction, and the clock read inside it: a flush that reads the
+  // queue after this either finds the entry gone, or read its own clock
+  // earlier than this one (see flushOutbox), so it never sends an entry
+  // that was taken back.
+  const taken = await db.transaction("rw", db.outbox, async () => {
+    const entry = await db.outbox.get(held.entryId);
+    if (!entry || !isHeld(entry, Date.now())) return false;
+    await db.outbox.delete(held.entryId);
+    return true;
+  });
+  if (!taken) return false;
+  const queryKey = ["logs", held.babyId];
+  // A load that started while the delete was queued comes back without the row.
+  await queryClient.cancelQueries({ queryKey });
+  for (const place of held.places)
+    queryClient.setQueryData(place.key, (data: unknown) =>
+      putLogBack(data, place),
+    );
+  // A list first loaded during the hold never had the row: load anew.
+  void queryClient.invalidateQueries({ queryKey });
+  return true;
+}
+
+// R75: the toast of a held delete was replaced before its time, so there is
+// no "Hoàn tác" to press any more: the hold ends now and a flush is asked for.
+export async function releaseHold(entryId: string): Promise<void> {
+  const now = Date.now();
+  await localDb()
+    .outbox.where("id")
+    .equals(entryId)
+    .modify((entry) => {
+      if (isHeld(entry, now)) entry.holdUntil = now;
+    });
   flushRequests.emit();
diff --git a/lib/data/outboxCore.ts b/lib/data/outboxCore.ts
index 5143563..90492ce 100644
--- a/lib/data/outboxCore.ts
+++ b/lib/data/outboxCore.ts
@@ -178,2 +178,62 @@ export function applyToCache(
 
+// The pages of an infinite query's data, or null for anything else.
+function pagesOf(data: unknown): LogRow[][] | null {
+  return typeof data === "object" &&
+    data !== null &&
+    "pages" in data &&
+    Array.isArray(data.pages)
+    ? (data.pages as LogRow[][])
+    : null;
+}
+
+// Spec 2026-12-24 (lần 2) R76: where a log row sits in what React Query holds
+// under logsKey, with the row itself. Kept while the row's delete is held, so
+// that "Hoàn tác" can put the row back as it was, without asking the server.
+// `page` is null in a plain list.
+export type LogPlace = {
+  key: readonly unknown[];
+  page: number | null;
+  row: LogRow;
+};
+
+export function logPlaces(
+  queries: readonly (readonly [readonly unknown[], unknown])[],
+  id: string,
+): LogPlace[] {
+  const places: LogPlace[] = [];
+  const look = (
+    key: readonly unknown[],
+    rows: LogRow[],
+    page: number | null,
+  ) => {
+    const row = rows.find((r) => r.id === id);
+    if (row) places.push({ key, page, row });
+  };
+  for (const [key, data] of queries) {
+    if (Array.isArray(data)) look(key, data as LogRow[], null);
+    else pagesOf(data)?.forEach((rows, page) => look(key, rows, page));
+  }
+  return places;
+}
+
+// R76: puts the row back where logPlaces found it, in started_at order. Data
+// that already holds the row, or no longer has that place (another shape,
+// fewer pages), is returned as it is.
+export function putLogBack(
+  data: unknown,
+  place: Pick<LogPlace, "page" | "row">,
+): unknown {
+  const { page, row } = place;
+  const back = (rows: LogRow[]) =>
+    rows.some((r) => r.id === row.id) ? rows : [...rows, row].sort(byNewest);
+  if (Array.isArray(data)) return page === null ? back(data as LogRow[]) : data;
+  const pages = pagesOf(data);
+  if (!pages || page === null || page >= pages.length) return data;
+  if (pages[page].some((r) => r.id === row.id)) return data;
+  return {
+    ...(data as object),
+    pages: pages.map((rows, index) => (index === page ? back(rows) : rows)),
+  };
+}
+
 // Re-applies changes still waiting in the outbox on top of fresh server rows,
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 257 passed (257), Tests 2838 passed (2838). Đã commit `feat(outbox): a held delete can be taken back, or let go early`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  257 passed (257)`, `Tests  2838 passed (2838)`.

```bash
git add lib/data/outboxCore.ts lib/data/outbox.ts
git commit -m "feat(outbox): a held delete can be taken back, or let go early" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Phiếu "Bản ghi" xóa có giữ, và thông báo "Đã xóa …" (spec R74, R75, R76, R77; test T19)

**Files:**

- Modify: `lib/rules/undo.ts`, `lib/data/logs.ts`, `components/history/LogEditSheet.tsx`, `components/history/LogSheets.tsx`, `components/history/HistoryScreen.tsx`, `components/home/HomeScreen.tsx`, `components/actions/QuickActions.tsx`
- Test: `lib/rules/undo.test.ts`, `components/history/logeditsave.test.tsx`, `components/actions/quickactionsundo.test.tsx`, `components/actions/quickactions.test.tsx`, `components/history/logsheets.test.tsx`, `components/history/historyscreen.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: `enqueueHeldDelete`, `cancelHeldDelete`, `releaseHold`, `HeldDelete` (Task 1); tham số thứ ba của `useToast()` (plan F3); `deleteLog` của `LogEditSheet` (plan F3); `showUndo` và `actionsOver` (plan F2).
- Produces: `deletedMessage`, `deleteHeld`, `DELETE_SENT`; `useHoldDelete`; `QuickActionsValue.showDeleted`; prop `onDeleted`.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply` áp sạch vào bảy tệp test.

- `lib/rules/undo.test.ts`, `describe` mới "the toast of a deleted log": `deletedMessage` ra "Đã xóa Bú trái · 15 phút", "Đã xóa Tã ướt", cắt ghi chú dài ở 60 ký tự, và tả đồng hồ đang chạy tới lúc bấm; `deleteHeld` đúng cho bản ghi đã kết thúc và cho bản ghi không có thời lượng, sai cho đồng hồ đang chạy; `DELETE_SENT` là "bản ghi đã xóa".
- `components/history/logeditsave.test.tsx`: `@/lib/data/logs` giả có thêm `useHoldDelete` (`writes.hold`). Trong `describe` của bảng hỏi, test "Xóa deletes the log, then the sheet closes" của plan F3 được thay bằng năm test: bản ghi đã kết thúc gọi lệnh xóa có giữ (không gọi lệnh xóa thường), rồi `onDeleted("Đã xóa Bú trái · 10 phút", held)`, rồi `onClose`, theo thứ tự đó; bản ghi không có thời lượng (Tắm) cũng vậy; đồng hồ đang chạy gọi lệnh xóa thường và `onDeleted("Đã xóa Bú trái · 30 phút (đang chạy)", null)` (R77); lệnh xóa bị thiết bị từ chối thì không thông báo, phiếu ở lại với câu lỗi, bảng hỏi đã đóng; không có `onDeleted` thì phiếu vẫn đóng.
- `components/actions/quickactionsundo.test.tsx`: `@/lib/data/outbox` có `cancelHeldDelete` và `releaseHold` được thay bằng `vi.fn()`. `describe` mới "the toast of a deleted log": `showDeleted(câu, held)` hiện thông báo với nút "Hoàn tác", `until` bằng `held.holdUntil` và một `onReplaced` (R74, R75); bấm "Hoàn tác" gọi `cancelHeldDelete` với đúng `held`, gỡ được thì không nói gì thêm (R76); không gỡ được thì "Không hoàn tác được: bản ghi đã xóa" (R76); hàm gỡ ném lỗi thì "Không hoàn tác được: …"; `onReplaced` gọi `releaseHold` với id của mục (R75); `showDeleted(câu, null)` hiện thông báo trơn, không nút, không giờ đóng (R77).
- `quickactions.test.tsx`: component dò in thêm `typeof actions.showDeleted`. `logsheets.test.tsx`, `historyscreen.test.tsx`, `homescreen.test.tsx`: `onDeleted` đi từ `useQuickActions().showDeleted` qua `LogSheets` tới `LogEditSheet`.

```diff
diff --git a/components/actions/quickactions.test.tsx b/components/actions/quickactions.test.tsx
index d7c3121..020f5bd 100644
--- a/components/actions/quickactions.test.tsx
+++ b/components/actions/quickactions.test.tsx
@@ -34,2 +34,3 @@ function Probe() {
         typeof actions.showUndo,
+        typeof actions.showDeleted,
         actions.running.length,
@@ -57,3 +58,3 @@ describe("QuickActionsProvider", () => {
     expect(html).toContain(
-      "<span>function,function,function,function,function,0,false</span>",
+      "<span>function,function,function,function,function,function,0,false</span>",
     );
diff --git a/components/actions/quickactionsundo.test.tsx b/components/actions/quickactionsundo.test.tsx
index 46f99cc..0b9b77c 100644
--- a/components/actions/quickactionsundo.test.tsx
+++ b/components/actions/quickactionsundo.test.tsx
@@ -16,4 +16,12 @@ const writes = vi.hoisted(() => ({ remove: vi.fn(), save: vi.fn() }));
 const state = vi.hoisted(() => ({ rows: [] as unknown[] }));
+const outbox = vi.hoisted(() => ({
+  cancelHeldDelete: vi.fn(),
+  releaseHold: vi.fn(),
+}));
 vi.mock("@/lib/supabase/client", () => ({ supabase: () => ({}) }));
 vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
+vi.mock("@/lib/data/outbox", async (importOriginal) => ({
+  ...(await importOriginal<typeof import("@/lib/data/outbox")>()),
+  ...outbox,
+}));
 vi.mock("@/lib/data/logs", async (importOriginal) => {
@@ -109,2 +117,4 @@ beforeEach(() => {
   writes.save.mockReset();
+  outbox.cancelHeldDelete.mockReset();
+  outbox.releaseHold.mockReset().mockResolvedValue(undefined);
 });
@@ -211 +221,80 @@ describe("QuickActions: Hoàn tác on the toast of a log sheet", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R74–R77 (T19).
+describe("QuickActions: the toast of a deleted log", () => {
+  const HELD = {
+    entryId: "e1",
+    babyId: "b1",
+    holdUntil: 1_800_000_005_000,
+    places: [],
+  };
+  type Shown = [
+    string,
+    { label: string; onAction: () => void }?,
+    { until?: number; onReplaced?: () => void }?,
+  ];
+  const shown = () => toast.mock.calls.at(-1) as Shown;
+  // Lets the promise of cancelHeldDelete settle.
+  const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
+
+  it("R74, R75: Đã xóa … with Hoàn tác, closing when the hold ends", () => {
+    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
+    expect(toast).toHaveBeenCalledOnce();
+    const [message, action, options] = shown();
+    expect(message).toBe("Đã xóa Tã ướt");
+    expect(action?.label).toBe("Hoàn tác");
+    expect(options?.until).toBe(HELD.holdUntil);
+    expect(typeof options?.onReplaced).toBe("function");
+    expect(outbox.cancelHeldDelete).not.toHaveBeenCalled();
+    expect(outbox.releaseHold).not.toHaveBeenCalled();
+  });
+
+  it("R76: Hoàn tác takes the delete back and says nothing more", async () => {
+    outbox.cancelHeldDelete.mockResolvedValue(true);
+    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
+    const [, action] = shown();
+    toast.mockClear();
+    action?.onAction();
+    await settled();
+    expect(outbox.cancelHeldDelete).toHaveBeenCalledOnce();
+    expect(outbox.cancelHeldDelete.mock.calls[0][1]).toBe(HELD);
+    expect(toast).not.toHaveBeenCalled();
+    // The plain delete and the save are not what takes it back.
+    expect(writes.remove).not.toHaveBeenCalled();
+    expect(writes.save).not.toHaveBeenCalled();
+  });
+
+  it("R76: when the delete has gone out, Hoàn tác says: bản ghi đã xóa", async () => {
+    outbox.cancelHeldDelete.mockResolvedValue(false);
+    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
+    const [, action] = shown();
+    toast.mockClear();
+    action?.onAction();
+    await settled();
+    expect(toast.mock.calls).toEqual([["Không hoàn tác được: bản ghi đã xóa"]]);
+  });
+
+  it("a device that cannot take it back is told in a toast", async () => {
+    outbox.cancelHeldDelete.mockRejectedValue(new Error("x"));
+    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
+    const [, action] = shown();
+    toast.mockClear();
+    action?.onAction();
+    await settled();
+    expect(toast).toHaveBeenCalledOnce();
+    expect(toast.mock.calls[0][0]).toMatch(/^Không hoàn tác được: /);
+  });
+
+  it("R75: replaced by another toast before its time, it lets the delete go", () => {
+    actionsOver([]).showDeleted("Đã xóa Tã ướt", HELD);
+    const [, , options] = shown();
+    options?.onReplaced?.();
+    expect(outbox.releaseHold.mock.calls).toEqual([["e1"]]);
+    expect(outbox.cancelHeldDelete).not.toHaveBeenCalled();
+  });
+
+  it("R77: a running timer's toast has no Hoàn tác and closes like any toast", () => {
+    actionsOver([]).showDeleted("Đã xóa Ngủ · 45 phút (đang chạy)", null);
+    expect(toast.mock.calls).toEqual([["Đã xóa Ngủ · 45 phút (đang chạy)"]]);
+  });
+});
diff --git a/components/history/historyscreen.test.tsx b/components/history/historyscreen.test.tsx
index de8400b..28910fe 100644
--- a/components/history/historyscreen.test.tsx
+++ b/components/history/historyscreen.test.tsx
@@ -14,2 +14,3 @@ const openActionSheet = vi.hoisted(() => vi.fn());
 const showUndo = vi.hoisted(() => vi.fn());
+const showDeleted = vi.hoisted(() => vi.fn());
 // What HistoryScreen handed to the log sheets.
@@ -33,3 +34,3 @@ vi.mock("@/lib/hooks/useOutboxEntries", () => ({ useOutboxEntries: () => [] }));
 vi.mock("@/components/actions/QuickActions", () => ({
-  useQuickActions: () => ({ openActionSheet, showUndo }),
+  useQuickActions: () => ({ openActionSheet, showUndo, showDeleted }),
 }));
@@ -83,2 +84,4 @@ describe("HistoryScreen and the toast of its log sheets", () => {
     expect(sheets.props?.onSaved).toBe(showUndo);
+    // R74.
+    expect(sheets.props?.onDeleted).toBe(showDeleted);
   });
diff --git a/components/history/logeditsave.test.tsx b/components/history/logeditsave.test.tsx
index 7da8f80..b160e2e 100644
--- a/components/history/logeditsave.test.tsx
+++ b/components/history/logeditsave.test.tsx
@@ -11,3 +11,7 @@ import { MinutesField } from "./MinutesField";
 // The writes of the sheet, in place of the outbox: what "Lưu" would queue.
-const writes = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn() }));
+const writes = vi.hoisted(() => ({
+  save: vi.fn(),
+  remove: vi.fn(),
+  hold: vi.fn(),
+}));
 const seen = vi.hoisted(() => ({
@@ -22,2 +26,3 @@ vi.mock("@/lib/data/logs", () => ({
   useDeleteLog: () => ({ mutate: writes.remove, isPending: false }),
+  useHoldDelete: () => ({ mutate: writes.hold, isPending: false }),
 }));
@@ -44,2 +49,3 @@ beforeEach(() => {
   writes.remove.mockReset();
+  writes.hold.mockReset();
 });
@@ -347,2 +353,3 @@ describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
     expect(writes.remove).not.toHaveBeenCalled();
+    expect(writes.hold).not.toHaveBeenCalled();
     expect(onClose).not.toHaveBeenCalled();
@@ -360,2 +367,3 @@ describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
     expect(writes.remove).not.toHaveBeenCalled();
+    expect(writes.hold).not.toHaveBeenCalled();
     expect(onClose).not.toHaveBeenCalled();
@@ -363,8 +371,16 @@ describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
 
-  it("Xóa deletes the log, then the sheet closes", () => {
-    writes.remove.mockImplementation(
-      (_id: string, options: { onSuccess: () => void }) => options.onSuccess(),
+  // What the outbox answers a held delete with.
+  const HELD = {
+    entryId: "e1",
+    babyId: "b1",
+    holdUntil: NOW.getTime() + 5000,
+    places: [],
+  };
+  const holds = () =>
+    writes.hold.mockImplementation(
+      (_id: string, options: { onSuccess: (held: typeof HELD) => void }) =>
+        options.onSuccess(HELD),
     );
-    const onClose = vi.fn();
-    const show = () => render({ log, onClose });
+  const confirmDelete = (props: Parameters<typeof render>[0]) => {
+    const show = () => render(props);
     show();
@@ -373,4 +389,16 @@ describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
     seen.sheet?.ask?.onConfirm();
-    expect(writes.remove.mock.calls.map(([id]) => id)).toEqual(["f1"]);
-    expect(onClose).toHaveBeenCalledOnce();
+    return show;
+  };
+
+  // R74 (T19).
+  it("Xóa on a finished log: a delete that waits, then the toast with what to take back, then the sheet closes", () => {
+    holds();
+    const order: string[] = [];
+    const onDeleted = vi.fn(() => order.push("toast"));
+    const onClose = vi.fn(() => order.push("close"));
+    const show = confirmDelete({ log, onDeleted, onClose });
+    expect(writes.hold.mock.calls.map(([id]) => id)).toEqual(["f1"]);
+    expect(writes.remove).not.toHaveBeenCalled();
+    expect(onDeleted.mock.calls).toEqual([["Đã xóa Bú trái · 10 phút", HELD]]);
+    expect(order).toEqual(["toast", "close"]);
     expect(confirm).not.toHaveBeenCalled();
@@ -379,2 +407,54 @@ describe("LogEditSheet: Xóa bản ghi asks in a panel of the app", () => {
 
+  it("Xóa on a log without a length waits as well", () => {
+    holds();
+    const onDeleted = vi.fn();
+    const bath = {
+      ...log,
+      type: "bath",
+      details: {},
+      ended_at: log.started_at,
+    };
+    confirmDelete({ log: bath as LogRow, onDeleted });
+    expect(writes.hold).toHaveBeenCalledOnce();
+    expect(onDeleted.mock.calls).toEqual([["Đã xóa Tắm", HELD]]);
+  });
+
+  // R77 (T19).
+  it("Xóa on a running timer: deleted at once, a toast with nothing to take back", () => {
+    writes.remove.mockImplementation(
+      (_id: string, options: { onSuccess: () => void }) => options.onSuccess(),
+    );
+    const onDeleted = vi.fn();
+    const onClose = vi.fn();
+    confirmDelete({ log: feed("14:30:00", null), onDeleted, onClose });
+    expect(writes.remove.mock.calls.map(([id]) => id)).toEqual(["f1"]);
+    expect(writes.hold).not.toHaveBeenCalled();
+    expect(onDeleted.mock.calls).toEqual([
+      ["Đã xóa Bú trái · 30 phút (đang chạy)", null],
+    ]);
+    expect(onClose).toHaveBeenCalledOnce();
+  });
+
+  it("a delete the device refuses: no toast, the sheet stays open with the reason", () => {
+    writes.hold.mockImplementation(
+      (_id: string, options: { onError: (error: unknown) => void }) =>
+        options.onError(new Error("đầy bộ nhớ")),
+    );
+    const onDeleted = vi.fn();
+    const onClose = vi.fn();
+    const show = confirmDelete({ log, onDeleted, onClose });
+    expect(onDeleted).not.toHaveBeenCalled();
+    expect(onClose).not.toHaveBeenCalled();
+    const html = show();
+    expect(alertOf(html)).not.toBeNull();
+    expect(html).not.toContain('role="alertdialog"');
+  });
+
+  it("works without a listener: the sheet still closes", () => {
+    holds();
+    const onClose = vi.fn();
+    confirmDelete({ log, onClose });
+    expect(onClose).toHaveBeenCalledOnce();
+  });
+
   it("a new log has nothing to delete", () => {
diff --git a/components/history/logsheets.test.tsx b/components/history/logsheets.test.tsx
index 24eb722..431b517 100644
--- a/components/history/logsheets.test.tsx
+++ b/components/history/logsheets.test.tsx
@@ -36,2 +36,3 @@ const onClose = () => {};
 const onSaved = () => {};
+const onDeleted = () => {};
 const render = (props: Partial<ComponentProps<typeof LogSheets>>) =>
@@ -47,2 +48,3 @@ const render = (props: Partial<ComponentProps<typeof LogSheets>>) =>
       onSaved={onSaved}
+      onDeleted={onDeleted}
       onClose={onClose}
@@ -73,2 +75,4 @@ describe("LogSheets", () => {
       onSaved,
+      // R74: and the toast of a delete.
+      onDeleted,
       onClose,
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 3c0cce7..db80aa4 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -43,2 +43,3 @@ const openStopAt = vi.hoisted(() => vi.fn());
 const showUndo = vi.hoisted(() => vi.fn());
+const showDeleted = vi.hoisted(() => vi.fn());
 // What HomeScreen handed to the log sheets.
@@ -90,2 +91,3 @@ vi.mock("@/components/actions/QuickActions", () => ({
     showUndo,
+    showDeleted,
   }),
@@ -481,2 +483,4 @@ describe("HomeScreen with logs", () => {
     expect(sheets.props?.onSaved).toBe(showUndo);
+    // R74.
+    expect(sheets.props?.onDeleted).toBe(showDeleted);
   });
diff --git a/lib/rules/undo.test.ts b/lib/rules/undo.test.ts
index 6fc0a49..e2e89e9 100644
--- a/lib/rules/undo.test.ts
+++ b/lib/rules/undo.test.ts
@@ -4,2 +4,5 @@ import {
   canResume,
+  DELETE_SENT,
+  deletedMessage,
+  deleteHeld,
   editedToast,
@@ -392 +395,50 @@ describe("undoStep", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R74, R76, R77 (T19).
+describe("the toast of a deleted log", () => {
+  const NOW = new Date("2026-11-14T06:30:00Z");
+  const fed = {
+    type: "breast",
+    started_at: "2026-11-14T04:45:00.000Z",
+    ended_at: "2026-11-14T05:00:00.000Z" as string | null,
+    details: { side: "left" },
+  };
+  const at = "2026-11-14T03:10:00.000Z";
+  const diaper = {
+    type: "diaper",
+    started_at: at,
+    ended_at: at,
+    details: { wet: true, dirty: false },
+  };
+
+  it("R74: says what was deleted, in the words of every other toast", () => {
+    expect(deletedMessage(fed, NOW)).toBe("Đã xóa Bú trái · 15 phút");
+    expect(deletedMessage(diaper, NOW)).toBe("Đã xóa Tã ướt");
+    expect(
+      deletedMessage(
+        { ...diaper, type: "note", details: { text: "a".repeat(80) } },
+        NOW,
+      ),
+    ).toBe(`Đã xóa Ghi chú · ${"a".repeat(50)}…`);
+  });
+
+  it("R77: a running timer is described as of the press", () => {
+    expect(deletedMessage({ ...fed, ended_at: null }, NOW)).toBe(
+      "Đã xóa Bú trái · 1 giờ 45 phút (đang chạy)",
+    );
+  });
+
+  it("R74, R77: the delete waits for every log but a running timer", () => {
+    expect(deleteHeld(fed)).toBe(true);
+    // A log without a length ended when it started.
+    expect(deleteHeld(diaper)).toBe(true);
+    expect(deleteHeld({ ...fed, ended_at: null })).toBe(false);
+  });
+
+  it("R76: what the toast says when the delete can no longer be taken back", () => {
+    expect(DELETE_SENT).toBe("bản ghi đã xóa");
+    expect(undoFailedMessage(DELETE_SENT)).toBe(
+      "Không hoàn tác được: bản ghi đã xóa",
+    );
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: mười chín dòng × đúng như Expected (bốn của `undo.test.ts`, năm test xóa của `logeditsave.test.tsx`, sáu của "QuickActions: the toast of a deleted log", và bốn test của `quickactions`, `logsheets`, `historyscreen`, `homescreen`); Test Files 7 failed (7), Tests 19 failed | 77 passed (96). Đã commit `test(history): a deleted log can be taken back for five seconds`.

Run: `bunx vitest run lib/rules/undo.test.ts components/actions/quickactions.test.tsx components/actions/quickactionsundo.test.tsx components/history/historyscreen.test.tsx components/history/logeditsave.test.tsx components/history/logsheets.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: mười chín dòng `×` (bốn của "the toast of a deleted log" trong `undo.test.ts`; năm test xóa của `logeditsave.test.tsx`; sáu của "QuickActions: the toast of a deleted log"; "gives every page the shared timer and quick-entry actions"; "opens the edit sheet for a log, with who wrote it and the baby's age"; "sends it to the Undo toast every page shares"; "sends the toast of its log sheets to the Undo toast every page shares"), `Test Files  7 failed (7)`, `Tests  19 failed | 77 passed (96)`.

```bash
git add lib/rules/undo.test.ts components/actions/quickactions.test.tsx components/actions/quickactionsundo.test.tsx components/history/historyscreen.test.tsx components/history/logeditsave.test.tsx components/history/logsheets.test.tsx components/home/homescreen.test.tsx
git commit -m "test(history): a deleted log can be taken back for five seconds" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Nối lệnh xóa có giữ vào phiếu và vào thông báo (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply` áp sạch vào bảy tệp (`QuickActions.tsx`, `HistoryScreen.tsx`, `LogEditSheet.tsx`, `LogSheets.tsx`, `HomeScreen.tsx`, `lib/data/logs.ts`, `lib/rules/undo.ts`).

- `lib/rules/undo.ts`: `deletedMessage`, `deleteHeld`, `DELETE_SENT`.
- `lib/data/logs.ts`: `useHoldDelete`, một mutation `networkMode: "always"` gọi `enqueueHeldDelete`.
- `components/history/LogEditSheet.tsx`: `deleteLog` dựng câu bằng `deletedMessage(log, new Date())`, rồi theo `deleteHeld(log)` gọi `hold.mutate` (thành công: `onDeleted(câu, held)` rồi `onClose`) hoặc `remove.mutate` như cũ (thành công: `onDeleted(câu, null)` rồi `onClose`); lỗi của cả hai đi vào câu lỗi của phiếu. Nút "Lưu" và "Xóa bản ghi" tính cả `hold.isPending` vào trạng thái bận.
- `components/history/LogSheets.tsx` chuyển `onDeleted` xuống; `HomeScreen.tsx` và `HistoryScreen.tsx` đưa `actions.showDeleted` vào.
- `components/actions/QuickActions.tsx`: `showDeleted`. Không có `held`: `toast(câu)`. Có `held`: `toast(câu, { label: "Hoàn tác", onAction }, { until: held.holdUntil, onReplaced })`; `onAction` gọi `cancelHeldDelete(queryClient, held)` và hiện "Không hoàn tác được: bản ghi đã xóa" khi nó trả `false`, "Không hoàn tác được: {lỗi}" khi nó ném lỗi; `onReplaced` gọi `releaseHold(held.entryId)` và bỏ qua lỗi của nó.

```diff
diff --git a/components/actions/QuickActions.tsx b/components/actions/QuickActions.tsx
index f61f8eb..b9ab46f 100644
--- a/components/actions/QuickActions.tsx
+++ b/components/actions/QuickActions.tsx
@@ -20,2 +20,7 @@ import { toVietnameseError } from "@/lib/data/errors";
 import { cacheHasLog } from "@/lib/data/logCache";
+import {
+  cancelHeldDelete,
+  releaseHold,
+  type HeldDelete,
+} from "@/lib/data/outbox";
 import {
@@ -47,2 +52,3 @@ import {
   canResume,
+  DELETE_SENT,
   instantToast,
@@ -128,2 +134,6 @@ export type QuickActionsValue = {
   showUndo: (toast: UndoToast) => void;
+  // R74–R77: the toast of a deleted log. With `held` it carries "Hoàn tác"
+  // and closes when the hold ends; without (a timer that was running) it
+  // only says what was deleted.
+  showDeleted: (message: string, held: HeldDelete | null) => void;
 };
@@ -198,2 +208,33 @@ export function QuickActionsProvider({
 
+  function showDeleted(message: string, held: HeldDelete | null) {
+    if (!held) {
+      toast(message);
+      return;
+    }
+    toast(
+      message,
+      {
+        label: UNDO_LABEL,
+        onAction: () => {
+          cancelHeldDelete(queryClient, held).then(
+            (taken) => {
+              // R76: its time had come; it may have been sent already.
+              if (!taken) toast(undoFailedMessage(DELETE_SENT));
+            },
+            (error: unknown) =>
+              toast(undoFailedMessage(toVietnameseError(error))),
+          );
+        },
+      },
+      {
+        // R75: the toast closes when the hold ends. Another toast in its
+        // place takes "Hoàn tác" away, so the delete goes out then.
+        until: held.holdUntil,
+        onReplaced: () => {
+          releaseHold(held.entryId).catch(() => {});
+        },
+      },
+    );
+  }
+
   function afterStop(log: LogRow, endedAt: Date) {
@@ -241,2 +282,3 @@ export function QuickActionsProvider({
     showUndo,
+    showDeleted,
   };
diff --git a/components/history/HistoryScreen.tsx b/components/history/HistoryScreen.tsx
index 13d9abe..8945180 100644
--- a/components/history/HistoryScreen.tsx
+++ b/components/history/HistoryScreen.tsx
@@ -224,2 +224,3 @@ export function HistoryScreen({
         onSaved={actions.showUndo}
+        onDeleted={actions.showDeleted}
         onClose={() => setSheet(null)}
diff --git a/components/history/LogEditSheet.tsx b/components/history/LogEditSheet.tsx
index 95a2dee..6407b96 100644
--- a/components/history/LogEditSheet.tsx
+++ b/components/history/LogEditSheet.tsx
@@ -9,3 +9,4 @@ import { Sheet } from "@/components/ui/Sheet";
 import { toVietnameseError } from "@/lib/data/errors";
-import { useDeleteLog, useSaveLog } from "@/lib/data/logs";
+import { useDeleteLog, useHoldDelete, useSaveLog } from "@/lib/data/logs";
+import type { HeldDelete } from "@/lib/data/outbox";
 import { medicineWarnings } from "@/lib/rules/alerts";
@@ -35,3 +36,9 @@ import { formatVnTime } from "@/lib/rules/time";
 import type { TimerType } from "@/lib/rules/timerMinutes";
-import { editedToast, loggedToast, type UndoToast } from "@/lib/rules/undo";
+import {
+  deletedMessage,
+  deleteHeld,
+  editedToast,
+  loggedToast,
+  type UndoToast,
+} from "@/lib/rules/undo";
 import type { LogRow } from "@/lib/supabase/rows";
@@ -49,2 +56,3 @@ export function LogEditSheet({
   onSaved,
+  onDeleted,
   onClose,
@@ -62,2 +70,5 @@ export function LogEditSheet({
   onSaved?: (toast: UndoToast) => void;
+  // R74, R77: the words of the toast of a delete, and what takes the delete
+  // back; null for a timer that was running, which cannot come back.
+  onDeleted?: (message: string, held: HeldDelete | null) => void;
   onClose: () => void;
@@ -66,2 +77,3 @@ export function LogEditSheet({
   const remove = useDeleteLog(babyId, userId);
+  const hold = useHoldDelete(babyId, userId);
   const formId = useId();
@@ -100,3 +112,4 @@ export function LogEditSheet({
       : [];
-  const busy = save.isPending || remove.isPending;
+  const deletePending = remove.isPending || hold.isPending;
+  const busy = save.isPending || deletePending;
   const dirty =
@@ -183,6 +196,22 @@ export function LogEditSheet({
     if (!log) return;
-    remove.mutate(log.id, {
-      onSuccess: onClose,
-      onError: (error) => setMessage(toVietnameseError(error)),
-    });
+    const message = deletedMessage(log, new Date());
+    const onError = (error: unknown) => setMessage(toVietnameseError(error));
+    // R74: the delete waits in the outbox and can be taken back meanwhile.
+    // R77: a running timer goes at once.
+    if (deleteHeld(log))
+      hold.mutate(log.id, {
+        onSuccess: (held) => {
+          onDeleted?.(message, held);
+          onClose();
+        },
+        onError,
+      });
+    else
+      remove.mutate(log.id, {
+        onSuccess: () => {
+          onDeleted?.(message, null);
+          onClose();
+        },
+        onError,
+      });
   }
@@ -240,3 +269,3 @@ export function LogEditSheet({
               busy={save.isPending}
-              disabled={remove.isPending}
+              disabled={deletePending}
               className="min-h-14!"
diff --git a/components/history/LogSheets.tsx b/components/history/LogSheets.tsx
index a24a499..f268250 100644
--- a/components/history/LogSheets.tsx
+++ b/components/history/LogSheets.tsx
@@ -1,2 +1,3 @@
 import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
+import type { HeldDelete } from "@/lib/data/outbox";
 import { canModifyLog, type HistorySheet } from "@/lib/rules/history";
@@ -18,2 +19,3 @@ export function LogSheets({
   onSaved,
+  onDeleted,
   onClose,
@@ -30,2 +32,4 @@ export function LogSheets({
   onSaved?: (toast: UndoToast) => void;
+  // R74, R77: the toast of a log deleted in "Bản ghi".
+  onDeleted?: (message: string, held: HeldDelete | null) => void;
   onClose: () => void;
@@ -55,2 +59,3 @@ export function LogSheets({
       onSaved={onSaved}
+      onDeleted={onDeleted}
       onClose={onClose}
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index 9b5d14c..b911f8d 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -256,2 +256,3 @@ export function HomeScreen({
         onSaved={actions.showUndo}
+        onDeleted={actions.showDeleted}
         onClose={() => setSheet(null)}
diff --git a/lib/data/logs.ts b/lib/data/logs.ts
index c632069..28ebc35 100644
--- a/lib/data/logs.ts
+++ b/lib/data/logs.ts
@@ -20,3 +20,3 @@ import { supabase } from "@/lib/supabase/client";
 import type { LogRow } from "@/lib/supabase/rows";
-import { enqueueLogChange, withPending } from "./outbox";
+import { enqueueHeldDelete, enqueueLogChange, withPending } from "./outbox";
 
@@ -352,2 +352,13 @@ export function useDeleteLog(babyId: string, userId: string) {
 
+// Spec 2026-12-24 (lần 2) R74, R75: a delete that waits in the outbox and can
+// be taken back meanwhile. Resolves to what cancelHeldDelete needs.
+export function useHoldDelete(babyId: string, userId: string) {
+  const queryClient = useQueryClient();
+  return useMutation({
+    networkMode: "always",
+    mutationFn: (id: string) =>
+      enqueueHeldDelete(queryClient, { rowId: id, babyId, userId }),
+  });
+}
+
 // Spec §6.13: ml per side, asked after a pumping timer has been stopped.
diff --git a/lib/rules/undo.ts b/lib/rules/undo.ts
index a604bdd..e2e2c58 100644
--- a/lib/rules/undo.ts
+++ b/lib/rules/undo.ts
@@ -133,2 +133,17 @@ export function editedToast(
 
+// Spec 2026-12-24 (lần 2) R74, R77: the toast of a deleted log. A timer that
+// was still running is described as of `now`.
+export function deletedMessage(log: LogLike, now: Date): string {
+  return `Đã xóa ${toastText(describeLog(log, now))}`;
+}
+
+// R74, R77: the delete of a running timer goes out at once and cannot be
+// taken back; that of any other log waits.
+export function deleteHeld(log: { ended_at: string | null }): boolean {
+  return log.ended_at !== null;
+}
+
+// R76: "Hoàn tác" came after the delete had gone out.
+export const DELETE_SENT = "bản ghi đã xóa";
+
 export function stopToast(log: StoppedLog, at: Date): UndoToast {
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 257 passed (257), Tests 2852 passed (2852). Đã commit `feat(history): a deleted log can be taken back for five seconds`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  257 passed (257)`, `Tests  2852 passed (2852)`.

```bash
git add lib/rules/undo.ts lib/data/logs.ts components/history/LogEditSheet.tsx components/history/LogSheets.tsx components/history/HistoryScreen.tsx components/home/HomeScreen.tsx components/actions/QuickActions.tsx
git commit -m "feat(history): a deleted log can be taken back for five seconds" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan**

Kết quả khi thực thi: `24`; `0`.

Run: `git log --oneline 7dc67ee..HEAD | wc -l && git status --short | grep -v "^?? docs/blueprint/plans/" | wc -l`
Expected: `24`; `0`.

Cả luồng (xóa, dòng mất, thông báo, "Hoàn tác" đặt dòng lại, thông báo tự đóng lúc hết hạn, thông báo bị thay thì lệnh được thả) được đi bằng nút thật, với IndexedDB thật, trên trình duyệt ở plan F6. Bốn thứ chỉ plan F6 chứng minh, vì vitest ở đây không với tới: transaction thật của Dexie trong `cancelHeldDelete` (bảng giả của test chạy thẳng phần việc, nên một bản sửa đưa `Date.now()` ra ngoài transaction vẫn qua được vitest); đường đi từ effect của `ToastProvider` qua `onReplaced` tới `releaseHold`; `useHoldDelete` gọi `enqueueHeldDelete` với đúng ba trường (test của phiếu thay hook này bằng một `vi.fn()`); và con số của viên chờ đồng bộ khi có mục đang giữ. Lần gửi thật lên máy chủ sau 5 giây là bước M9 của người dùng.
