# Kim Bun — UX lần 2, plan F4: outbox biết giữ một mục tới hạn, và flush được gọi lại đúng lúc hết hạn Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25)

**Status:** approved 2026-12-25

**Goal:** Một mục outbox có thể mang `holdUntil`: flush không gửi nó trước giờ đó, vẫn gửi các mục khác, và gửi nó ở lần flush đầu tiên sau giờ đó, kể cả khi app đã bị đóng rồi mở lại. Một lần flush được yêu cầu đúng lúc hạn giữ sớm nhất kết thúc. Chưa nơi nào xếp một mục có `holdUntil` trước plan F5, nên sau plan này app gửi dữ liệu y như cũ.

**Architecture:** `OutboxEntry` có trường tùy chọn `holdUntil` (mili giây epoch); `isHeld(entry, now)` là luật duy nhất về "đang giữ". `flushOutbox` đọc đồng hồ một lần (`deps.now()`), trước khi đọc hàng đợi, bỏ qua các mục đang giữ và trả về `heldUntil`: hạn sớm nhất trong số các mục nó bỏ qua. Vòng chạy flush đang nằm trong effect của `OutboxSync` (một flush một lúc, chạy lại khi có yêu cầu đến giữa chừng) được tách thành `outboxRunner` trong `lib/data/outboxRunner.ts`, test được bằng đồng hồ giả; nó đặt một hẹn giờ tới `heldUntil` của lần flush mới nhất. `OutboxSync` chỉ còn nối `outboxRunner` với trình duyệt.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Vitest 5.0.5 (môi trường `node`, không jsdom), Dexie 4.4.7, TanStack Query 5.105.0, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan F1, F2, F3 (16 commit trên `main` @ `7dc67ee`). Baseline: `Test Files  255 passed (255)`, `Tests  2798 passed (2798)`.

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
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f4.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `7dc67ee`), đã áp đúng các patch của plan F1, F2, F3 rồi của plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác. Đường dẫn trong dòng `Error: Cannot find module …` là của máy đang chạy.
- **Kiểu ở trạng thái đỏ.** Sau mỗi commit test và trước patch mã kế tiếp, `bun run typecheck` báo lỗi. Chỉ chạy `typecheck` ở các bước ghi nó.
- **Vì sao đồng hồ được đọc trước hàng đợi.** Plan F5 gỡ một mục đang giữ bằng một transaction ghi của IndexedDB và đọc đồng hồ ở trong transaction đó. IndexedDB chạy các transaction chồng phạm vi theo thứ tự chúng được tạo. Nên với một lần flush và một lần gỡ bất kỳ: hoặc lần gỡ được tạo trước lần đọc hàng đợi, và flush thấy đúng kết quả của nó (mục đã mất nếu gỡ được, còn đó nếu bị từ chối); hoặc nó được tạo sau, và đồng hồ nó đọc không sớm hơn đồng hồ flush đã đọc, nên một mục flush coi là tới hạn thì lần gỡ cũng coi là tới hạn và từ chối. Không có thứ tự nào khiến một mục vừa được gỡ vừa được gửi. Lập luận này dựa trên hai điều: đồng hồ của máy không lùi lại giữa hai lần đọc đó, và `deps.pending` là một lần đọc Dexie thường (không phải `liveQuery`, thứ có bộ đệm riêng). Vì vậy `flushOutbox` không được đọc đồng hồ lại cho từng mục; test "R76: reads the clock once, before the queue…" giữ điều đó.
- **Next.js.** Patch 4 sửa `components/sync/OutboxSync.tsx`, một component client chỉ có một effect; nó không dùng API nào của Next.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Sáu file plan F1–F6 (untracked) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan F6, Task 3). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan F6, Task 3.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần flush của R75 ("Outbox không gửi một mục trước `holdUntil` của nó, và mục đang giữ không chặn các mục khác"); R84; phần "flush bỏ qua nó trước hạn mà vẫn gửi mục khác, gửi nó sau hạn kể cả sau khi dựng lại outbox từ kho lưu" và "dòng vẫn ẩn sau một lần tải lại dữ liệu" của T19 |
| Task 2 | Phần "Một lần flush được yêu cầu đúng lúc `holdUntil` tới" của R75; phần "flush được yêu cầu lúc tới hạn" của T19 |
| Plan F1 | R69, R70, R71; T17, T18 |
| Plan F2 | R72, R78, R85 |
| Plan F3 | R73; phần toast của R75 |
| Plan F5 | R74, R75, R76, R77; phần còn lại của T19 |
| Plan F6 | Phần "phiếu Ghi bù" của T20; R90; T21; kiểm cuối mốc của §3.4; chuẩn bị M9 |
| Đã xong | R1–R8, R10–R43, R45–R64, R80–R83, R86–R89; T1–T16; M2 (plan A1 tới E4) |
| Chờ người dùng | M1, M3–M9 trên iPhone, ghi vào Bước 45 ở plan F6 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R75: "Một lần flush được yêu cầu đúng lúc `holdUntil` tới" | Bộ chạy flush tự đặt hẹn giờ theo kết quả của lần flush vừa xong (`heldUntil`), không phải nơi xếp lệnh xóa. Nơi xếp lệnh xóa vẫn yêu cầu một flush ngay như mọi lần ghi; lần flush đó thấy mục đang giữ và đặt hẹn | Mở lại app trong lúc còn giữ thì lần flush lúc khởi động cũng đặt hẹn; nơi xếp lệnh không phải nhớ hẹn giờ nào | cách làm — assistant |
| R75 (như trên) | Vòng chạy flush trong effect của `OutboxSync` được tách thành `outboxRunner` (`lib/data/outboxRunner.ts`); `OutboxSync` gọi nó. Hành vi cũ (một flush một lúc; yêu cầu đến giữa chừng thì chạy thêm một lần; không chạy lại ngay sau một flush bị chặn; mất mạng thì không chạy; báo lỗi rồi chạy tiếp) được chép nguyên và có test | §3.4: phần hẹn giờ viết thành thứ test được; effect không test được khi không có DOM. Đây là sửa ngoài các tệp spec nêu, nên là một task riêng | cách làm — assistant |
| R75: "đúng lúc `holdUntil` tới" | Hẹn giờ của trình duyệt có thể nổ sớm 1 ms so với `Date.now()`: lần flush đó vẫn thấy mục đang giữ và bộ chạy đặt hẹn lại ngay. Khi trang bị ẩn, trình duyệt có thể hoãn hẹn giờ; lần flush mỗi 30 giây và lần flush lúc mở app vẫn là lưới đỡ | R84 chỉ đòi "lần flush đầu tiên sau `holdUntil`" | gap filled — assistant |
| R75 (như trên) | Bộ chạy không bao giờ hẹn xa hơn 30 giây (`WAKE_MAX_MS`). Một hạn giữ xa hơn thế chỉ có khi đồng hồ của máy bị chỉnh lùi trong lúc giữ; khi đó bộ chạy xét lại mỗi 30 giây, và lệnh xóa được gửi khi đồng hồ mới tới hạn | Hẹn giờ của trình duyệt được yêu cầu chờ quá 2^31 − 1 ms (24,8 ngày) thì nổ ngay, và không có trần thì flush sẽ chạy liên tục không nghỉ (người soát plan chỉ ra) | gap filled — assistant |
| R75 (như trên) | Khi hai tab cùng mở và lần flush do hẹn giờ gây ra bị bỏ qua vì tab kia đang giữ khóa, hẹn đó đã dùng xong và không được đặt lại; tab kia, hoặc lần flush 30 giây, gửi mục đó | Trễ tối đa 30 giây, chỉ khi có hai tab | gap filled — assistant |
| R75: "mục đang giữ không chặn các mục khác" | Chiều ngược lại không đổi: một mục đứng trước bị lỗi tạm thời vẫn làm flush dừng như hiện tại; lần đó không đặt hẹn cho mục đang giữ đứng sau, và hủy luôn hẹn đã đặt từ lần trước. Mục đang giữ được xét lại ở lần flush kế (30 giây, hoặc khi có mạng) | Thứ tự gửi của outbox không đổi; câu "một lần flush được yêu cầu đúng lúc `holdUntil` tới" của R75 không nói trường hợp này | gap filled — assistant |
| R75 không nói về một mục đang giữ của một dòng mà lệnh `insert` vừa bị máy chủ từ chối | Mục đang giữ không bị bỏ theo dòng đó trong lúc giữ; hết hạn nó được gửi, và máy chủ trả lời "không còn dòng đó" là xong, như mọi lệnh xóa | Không thêm luật cho một trường hợp tự lành | gap filled — assistant |
| §3.1: "Mục outbox lưu trên máy có thêm một trường tùy chọn `holdUntil`" | `FlushDeps` có thêm `now()` và `FlushResult` có thêm `heldUntil` tùy chọn (chỉ có mặt khi lần flush đó bỏ qua ít nhất một mục). Bảng `outbox` của Dexie không đổi phiên bản: trường mới không phải chỉ mục | Kết quả flush cũ, không có trường mới, vẫn đúng với mọi test đang có | cách làm — assistant |

## Contracts with Other Plans

**Consumes:** đã có trên `main`: `OutboxEntry`, `overlayPending`, `applyToCache` (`lib/data/outboxCore.ts`); `flushOutbox`, `FlushDeps`, `FlushResult` (`lib/data/outboxFlush.ts`); `outboxDeps` (`lib/data/outboxDeps.ts`); `flushRequests` (`lib/data/outboxEvents.ts`); `REFRESH_AFTER_FLUSH` (`lib/data/outbox.ts`).

**Produces** (plan F5 dùng đúng các tên và kiểu này):

- `lib/data/outboxCore.ts`: `OutboxEntry.holdUntil?: number`; `isHeld(entry: OutboxEntry, now: number): entry is OutboxEntry & { holdUntil: number }`.
- `lib/data/outboxFlush.ts`: `FlushDeps.now(): number`; `FlushResult.heldUntil?: number`. `flushOutbox` đọc `deps.now()` đúng một lần, trước `deps.pending()`.
- `lib/data/outboxRunner.ts`: `RunnerDeps = { online(): boolean; flush(): Promise<FlushResult | null>; onChanged(): void; onError(error: unknown): void; now(): number }`; `outboxRunner(deps: RunnerDeps): { run(): Promise<void>; stop(): void }`; `WAKE_MAX_MS = 30_000`.
- Nhánh sau plan này: 20 commit trên `7dc67ee`; `Test Files  256 passed (256)`, `Tests  2819 passed (2819)`.

---

### Task 1: Flush bỏ qua mục đang giữ (phần flush của spec R75; R84)

**Files:**

- Modify: `lib/data/outboxCore.ts`, `lib/data/outboxFlush.ts`, `lib/data/outboxDeps.ts`
- Test: `lib/data/outboxFlush.test.ts`, `lib/data/outboxCore.test.ts`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `OutboxEntry.holdUntil`, `isHeld`, `FlushDeps.now`, `FlushResult.heldUntil` (Task 2 và plan F5 dùng).

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `16`; tsc sạch; Test Files 255 passed (255), Tests 2798 passed (2798). Dòng 7 của plan này bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 7dc67ee..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `16`; `tsc --noEmit` không in lỗi; `Test Files  255 passed (255)`, `Tests  2798 passed (2798)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f4.md`
Expected (not run here): dòng bắt đầu bằng `**Status:** approved`. Còn ghi `draft` thì dừng và hỏi người dùng.

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply` áp sạch vào `lib/data/outboxCore.test.ts` và `lib/data/outboxFlush.test.ts`.

- `lib/data/outboxFlush.test.ts`: hàm dựng `deps` có thêm `now: () => NOW` (các test cũ không đổi gì khác). `describe` mới "flushOutbox and a held entry": với hàng đợi [mục thường, mục giữ tới `NOW + 5000`, mục thường], flush gửi hai mục thường theo thứ tự, không đụng mục giữ (không `remove`, không `bumpAttempts`), và trả `heldUntil: NOW + 5000`; với ba mục giữ nó trả hạn sớm nhất; mục có `holdUntil` bằng đúng `NOW` hoặc đã qua được gửi và kết quả không có `heldUntil`; mục đi qua `JSON` (như đọc lại từ kho lưu) vẫn được giữ, và mục không có trường đó thì không; đồng hồ được đọc đúng một lần, trước hàng đợi, nên hạn hết trong lúc flush đang chạy không làm mục được gửi ở lần đó; một lỗi tạm thời ở mục đứng trước vẫn dừng flush.
- `lib/data/outboxCore.test.ts`, `describe` mới "a held delete": `isHeld` đúng trước hạn, sai từ đúng hạn, sai với mục không có trường; mục xóa đang giữ làm dòng mất khỏi danh sách và khỏi các trang ngay (`applyToCache`), và mất lại trên dữ liệu vừa tải (`overlayPending`) chừng nào mục còn trong outbox.

Ba test xanh cả trước lẫn sau patch 2, vì chúng giữ hành vi đang có: "R84: sends it once its time has come…" (mã hôm nay gửi mọi mục), "a temporary error before it still stops the flush…", và "R74: hides its row at once…" (cơ chế phủ đã có; R74 chỉ dựa vào nó).

```diff
diff --git a/lib/data/outboxCore.test.ts b/lib/data/outboxCore.test.ts
index c755104..b405cf0 100644
--- a/lib/data/outboxCore.test.ts
+++ b/lib/data/outboxCore.test.ts
@@ -6,2 +6,3 @@ import {
   classifyFailure,
+  isHeld,
   overlayPending,
@@ -211 +212,33 @@ describe("pendingRowIds", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R74, R75, R84 (T19).
+describe("a held delete", () => {
+  const rows = [
+    row("a", "2026-11-15T02:00:00.000Z", "2026-11-15T02:30:00.000Z"),
+    row("b", "2026-11-15T01:00:00.000Z", "2026-11-15T01:30:00.000Z"),
+  ];
+  const held: OutboxEntry = { ...entry("delete", "a", null), holdUntil: 5000 };
+
+  it("R75, R84: is held until its time; an entry without the field never is", () => {
+    expect(isHeld(held, 4999)).toBe(true);
+    expect(isHeld(held, 5000)).toBe(false);
+    expect(isHeld(held, 9000)).toBe(false);
+    expect(isHeld(entry("delete", "a", null), 0)).toBe(false);
+  });
+
+  it("R74: hides its row at once, and again over every fresh load while it waits", () => {
+    expect(applyToCache(rows, held, NOW)).toEqual([rows[1]]);
+    expect(
+      applyToCache(
+        { pages: [[rows[0]], [rows[1]]], pageParams: [0, 1] },
+        held,
+        NOW,
+      ),
+    ).toEqual({ pages: [[], [rows[1]]], pageParams: [0, 1] });
+    // A reload (a realtime event, another entry just sent) brings the row
+    // back from the server; the overlay takes it out again.
+    expect(overlayPending(rows, [held], () => true, NOW)).toEqual([rows[1]]);
+    // Once the entry has left the outbox, sent or taken back, nothing hides it.
+    expect(overlayPending(rows, [], () => true, NOW)).toEqual(rows);
+  });
+});
diff --git a/lib/data/outboxFlush.test.ts b/lib/data/outboxFlush.test.ts
index c95d577..c11a1ab 100644
--- a/lib/data/outboxFlush.test.ts
+++ b/lib/data/outboxFlush.test.ts
@@ -16,2 +16,5 @@ const entry = (id: string, createdAt: number): OutboxEntry => ({
 
+// The clock of a flush, in epoch ms.
+const NOW = 1_000_000;
+
 function deps(
@@ -23,2 +26,3 @@ function deps(
     currentUserId: async () => "u1",
+    now: () => NOW,
     pending: async () => queue,
@@ -139 +143,120 @@ describe("flushOutbox (spec §9)", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R75, R84 (T19): a delete the user can still take
+// back waits in the outbox with a time before which it is not sent.
+describe("flushOutbox and a held entry", () => {
+  const held = (id: string, createdAt: number, holdUntil: number) =>
+    ({
+      ...entry(id, createdAt),
+      op: "delete",
+      row: null,
+      holdUntil,
+    }) satisfies OutboxEntry;
+  const sentIds = (d: ReturnType<typeof deps>) =>
+    vi.mocked(d.send).mock.calls.map(([e]) => e.id);
+
+  it("R75: leaves it alone before its time and still sends the entries around it", async () => {
+    const d = deps({}, {}, [
+      entry("1", 1),
+      held("2", 2, NOW + 5000),
+      entry("3", 3),
+    ]);
+    expect(await flushOutbox(d)).toEqual({
+      sent: 2,
+      dropped: 0,
+      blocked: false,
+      heldUntil: NOW + 5000,
+    });
+    expect(sentIds(d)).toEqual(["1", "3"]);
+    expect(vi.mocked(d.remove).mock.calls).toEqual([["1"], ["3"]]);
+    expect(d.bumpAttempts).not.toHaveBeenCalled();
+    expect(d.onDropped).not.toHaveBeenCalled();
+  });
+
+  it("R75: says when the earliest hold ends, so a flush can be asked for then", async () => {
+    const d = deps({}, {}, [
+      held("1", 1, NOW + 4000),
+      held("2", 2, NOW + 1),
+      held("3", 3, NOW + 9000),
+    ]);
+    expect(await flushOutbox(d)).toEqual({
+      sent: 0,
+      dropped: 0,
+      blocked: false,
+      heldUntil: NOW + 1,
+    });
+    expect(d.send).not.toHaveBeenCalled();
+  });
+
+  it("R84: sends it once its time has come, from that very millisecond", async () => {
+    const d = deps({}, {}, [held("1", 1, NOW), held("2", 2, NOW - 60_000)]);
+    const result = await flushOutbox(d);
+    expect(result).toEqual({ sent: 2, dropped: 0, blocked: false });
+    expect("heldUntil" in result).toBe(false);
+    expect(sentIds(d)).toEqual(["1", "2"]);
+  });
+
+  it("R84: an entry read back from the device keeps its hold; one saved without the field is not held", async () => {
+    const stored = (e: OutboxEntry) => JSON.parse(JSON.stringify(e));
+    const queue = [stored(held("1", 1, NOW + 5000)), stored(entry("2", 2))];
+    expect("holdUntil" in queue[1]).toBe(false);
+    const early = deps({}, {}, queue);
+    expect(await flushOutbox(early)).toMatchObject({
+      sent: 1,
+      heldUntil: NOW + 5000,
+    });
+    expect(sentIds(early)).toEqual(["2"]);
+    // The app was closed during the hold and opened again later.
+    const late = deps({}, { now: () => NOW + 5000 }, [queue[0]]);
+    expect(await flushOutbox(late)).toEqual({
+      sent: 1,
+      dropped: 0,
+      blocked: false,
+    });
+    expect(sentIds(late)).toEqual(["1"]);
+  });
+
+  it("R76: reads the clock once, before the queue, so an entry found held stays held for the whole flush", async () => {
+    const order: string[] = [];
+    let clock = NOW;
+    const d = deps(
+      {},
+      {
+        now: () => {
+          order.push("now");
+          return clock;
+        },
+        pending: async () => {
+          order.push("pending");
+          // The hold ends while the queue is being read and sent.
+          clock = NOW + 6000;
+          return [held("1", 1, NOW + 5000), entry("2", 2)];
+        },
+      },
+    );
+    expect(await flushOutbox(d)).toMatchObject({
+      sent: 1,
+      heldUntil: NOW + 5000,
+    });
+    expect(order).toEqual(["now", "pending"]);
+    expect(sentIds(d)).toEqual(["2"]);
+  });
+
+  it("a temporary error before it still stops the flush; nothing is said about the hold", async () => {
+    const d = deps(
+      {
+        "1": {
+          ok: false,
+          failure: { status: 0, code: null, message: "Failed to fetch" },
+        },
+      },
+      {},
+      [entry("1", 1), held("2", 2, NOW + 5000)],
+    );
+    expect(await flushOutbox(d)).toEqual({
+      sent: 0,
+      dropped: 0,
+      blocked: true,
+    });
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: năm dòng × đúng năm tên trong Expected; Test Files 2 failed (2), Tests 5 failed | 18 passed (23). Đã commit `test(outbox): the flush leaves a held entry alone until its time`.

Run: `bunx vitest run lib/data/outboxFlush.test.ts lib/data/outboxCore.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` ("R75: leaves it alone before its time and still sends the entries around it", "R75: says when the earliest hold ends, so a flush can be asked for then", "R84: an entry read back from the device keeps its hold; one saved without the field is not held", "R76: reads the clock once, before the queue, so an entry found held stays held for the whole flush", "R75, R84: is held until its time; an entry without the field never is"), `Test Files  2 failed (2)`, `Tests  5 failed | 18 passed (23)`.

```bash
git add lib/data/outboxFlush.test.ts lib/data/outboxCore.test.ts
git commit -m "test(outbox): the flush leaves a held entry alone until its time" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết phần giữ (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply` áp sạch vào `outboxCore.ts`, `outboxDeps.ts` và `outboxFlush.ts`.

- `lib/data/outboxCore.ts`: `holdUntil?: number` trên `OutboxEntry`; `isHeld`, một type guard.
- `lib/data/outboxFlush.ts`: `FlushDeps.now`; `FlushResult.heldUntil`. Trong `flushOutbox`: `const now = deps.now()` đứng trước vòng lặp (và trước `deps.pending`); mục đang giữ cập nhật `result.heldUntil` bằng hạn nhỏ hơn rồi `continue`, trước cả phần `refusedRows`.
- `lib/data/outboxDeps.ts`: `now: () => Date.now()`.

```diff
diff --git a/lib/data/outboxCore.ts b/lib/data/outboxCore.ts
index ce7a155..5143563 100644
--- a/lib/data/outboxCore.ts
+++ b/lib/data/outboxCore.ts
@@ -35,4 +35,15 @@ export type OutboxEntry = {
   attempts: number;
+  // Spec 2026-12-24 (lần 2) R75: a delete the user can still take back. The
+  // flush leaves the entry alone until this time (epoch ms). An entry saved
+  // before this field existed has none and is sent as before (R84).
+  holdUntil?: number;
 };
 
+export function isHeld(
+  entry: OutboxEntry,
+  now: number,
+): entry is OutboxEntry & { holdUntil: number } {
+  return entry.holdUntil !== undefined && entry.holdUntil > now;
+}
+
 export type Failure =
diff --git a/lib/data/outboxDeps.ts b/lib/data/outboxDeps.ts
index 5178abf..a440ed1 100644
--- a/lib/data/outboxDeps.ts
+++ b/lib/data/outboxDeps.ts
@@ -328,2 +328,3 @@ export function outboxDeps(): FlushDeps {
     },
+    now: () => Date.now(),
     pending: (userId) =>
diff --git a/lib/data/outboxFlush.ts b/lib/data/outboxFlush.ts
index 2f273a3..f400ed6 100644
--- a/lib/data/outboxFlush.ts
+++ b/lib/data/outboxFlush.ts
@@ -1,2 +1,7 @@
-import { classifyFailure, type Failure, type OutboxEntry } from "./outboxCore";
+import {
+  classifyFailure,
+  isHeld,
+  type Failure,
+  type OutboxEntry,
+} from "./outboxCore";
 
@@ -6,2 +11,4 @@ export type FlushDeps = {
   currentUserId(): Promise<string | null>;
+  // Epoch ms.
+  now(): number;
   pending(userId: string): Promise<OutboxEntry[]>;
@@ -15,3 +22,10 @@ export type FlushDeps = {
 
-export type FlushResult = { sent: number; dropped: number; blocked: boolean };
+export type FlushResult = {
+  sent: number;
+  dropped: number;
+  blocked: boolean;
+  // Spec 2026-12-24 (lần 2) R75: when the earliest held entry this flush
+  // passed over may be sent; absent when it passed over none.
+  heldUntil?: number;
+};
 
@@ -25,3 +39,15 @@ export async function flushOutbox(deps: FlushDeps): Promise<FlushResult> {
   const refusedRows = new Set<string>();
+  // R75, R76: read once, before the queue. An entry found held stays held for
+  // the whole flush; one found due was due before the queue was read, and
+  // taking it back compares its time with a later clock, so it is refused.
+  const now = deps.now();
   for (const entry of await deps.pending(userId)) {
+    // A held entry waits and is in nobody's way.
+    if (isHeld(entry, now)) {
+      result.heldUntil = Math.min(
+        result.heldUntil ?? entry.holdUntil,
+        entry.holdUntil,
+      );
+      continue;
+    }
     if (refusedRows.has(entry.rowId)) {
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 255 passed (255), Tests 2806 passed (2806). Đã commit `feat(outbox): the flush leaves a held entry alone until its time`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  255 passed (255)`, `Tests  2806 passed (2806)`.

```bash
git add lib/data/outboxCore.ts lib/data/outboxFlush.ts lib/data/outboxDeps.ts
git commit -m "feat(outbox): the flush leaves a held entry alone until its time" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Bộ chạy flush, và lần flush lúc hết hạn giữ (phần "flush được yêu cầu đúng lúc `holdUntil` tới" của spec R75)

Task riêng vì nó chuyển mã đang chạy (vòng flush của `OutboxSync`) sang một tệp mới: người duyệt có thể nhận Task 1 mà gạt task này, và khi đó chỉ mất lần flush đúng hạn (mục đang giữ vẫn được gửi ở lần flush 30 giây kế tiếp).

**Files:**

- Create: `lib/data/outboxRunner.ts`
- Modify: `components/sync/OutboxSync.tsx`
- Test: `lib/data/outboxRunner.test.ts` (mới)

**Interfaces:**

- Consumes: `FlushResult.heldUntil` (Task 1).
- Produces: `outboxRunner`, `RunnerDeps`.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply` áp sạch thành tệp mới `lib/data/outboxRunner.test.ts`.

Tệp mới `lib/data/outboxRunner.test.ts`, với đồng hồ giả của vitest và các lần flush giả trả kết quả theo lượt.

- `describe` "outboxRunner", hành vi đang có của `OutboxSync`: mất mạng thì không flush; `onChanged` chỉ được gọi khi có mục được gửi hoặc bị bỏ, không khi lần flush bị bỏ qua vì tab khác giữ khóa (`null`); một flush một lúc, và các yêu cầu đến giữa chừng gộp thành đúng một lần chạy thêm; sau một flush bị chặn thì không chạy thêm ngay; flush ném lỗi thì `onError` nhận lỗi và lần sau vẫn chạy.
- `describe` "outboxRunner and a held entry" (R75): flush trả `heldUntil` 5 giây nữa thì sau 4999 ms chưa có lần flush thứ hai, sau 5000 ms có, và không có lần thứ ba; lần flush mới hơn không còn mục giữ thì hẹn bị hủy, có mục giữ gần hơn thì hẹn sớm hơn; lần bị bỏ qua vì khóa giữ nguyên hẹn; bị đánh thức mà mục còn giữ 1 ms thì hẹn lại và flush lần nữa sau 1 ms; hạn đã qua thì hẹn 0 ms; hẹn nổ giữa lúc một flush đang chạy thì có đúng một lần chạy thêm ngay sau flush đó; hạn giữ xa 40 ngày thì sau 29.999 ms chưa có lần flush thứ hai, sau 30.000 ms có, và cứ 30 giây một lần (không chạy liên tục); mất mạng đúng lúc hẹn nổ thì không flush, yêu cầu kế tiếp mới flush; `stop()` hủy hẹn, kể cả khi một flush còn đang chạy lúc `stop()`.

```diff
diff --git a/lib/data/outboxRunner.test.ts b/lib/data/outboxRunner.test.ts
new file mode 100644
index 0000000..bcb5bea
--- /dev/null
+++ b/lib/data/outboxRunner.test.ts
@@ -0,0 +1,247 @@
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+import type { FlushResult } from "./outboxFlush";
+import { outboxRunner } from "./outboxRunner";
+
+const NOTHING: FlushResult = { sent: 0, dropped: 0, blocked: false };
+const SENT: FlushResult = { sent: 1, dropped: 0, blocked: false };
+
+// A runner over flushes that answer with `results` in turn (then NOTHING).
+function runner(results: (FlushResult | null | Error)[] = []) {
+  const state = { online: true };
+  const flush = vi.fn(async () => {
+    const next = results.shift();
+    if (next instanceof Error) throw next;
+    return next === undefined ? NOTHING : next;
+  });
+  const onChanged = vi.fn();
+  const onError = vi.fn();
+  const { run, stop } = outboxRunner({
+    online: () => state.online,
+    flush,
+    onChanged,
+    onError,
+    now: () => Date.now(),
+  });
+  return { state, flush, onChanged, onError, run, stop };
+}
+
+// A flush the test finishes by hand.
+function slowFlush() {
+  const done: ((result: FlushResult) => void)[] = [];
+  const flush = vi.fn(
+    () => new Promise<FlushResult>((resolve) => done.push(resolve)),
+  );
+  const { run } = outboxRunner({
+    online: () => true,
+    flush,
+    onChanged: () => {},
+    onError: () => {},
+    now: () => Date.now(),
+  });
+  return {
+    flush,
+    run,
+    finish: (result: FlushResult) => done.shift()?.(result),
+  };
+}
+
+const held = (ms: number): FlushResult => ({
+  ...NOTHING,
+  heldUntil: Date.now() + ms,
+});
+
+beforeEach(() => {
+  vi.useFakeTimers();
+  vi.setSystemTime(new Date("2026-12-24T08:00:00.000Z"));
+});
+afterEach(() => {
+  vi.useRealTimers();
+});
+
+// Spec §9: what OutboxSync did in its effect, now a part of its own.
+describe("outboxRunner", () => {
+  it("flushes when asked, and not at all while offline", async () => {
+    const r = runner();
+    r.state.online = false;
+    await r.run();
+    expect(r.flush).not.toHaveBeenCalled();
+    r.state.online = true;
+    await r.run();
+    expect(r.flush).toHaveBeenCalledOnce();
+  });
+
+  it("says so only when something was sent or dropped", async () => {
+    const r = runner([NOTHING, SENT, { ...NOTHING, dropped: 1 }, null]);
+    await r.run();
+    expect(r.onChanged).not.toHaveBeenCalled();
+    await r.run();
+    expect(r.onChanged).toHaveBeenCalledOnce();
+    await r.run();
+    expect(r.onChanged).toHaveBeenCalledTimes(2);
+    // Another tab holds the lock: this round is skipped.
+    await r.run();
+    expect(r.onChanged).toHaveBeenCalledTimes(2);
+  });
+
+  it("runs one flush at a time; a request during a flush is run once after it", async () => {
+    const s = slowFlush();
+    const first = s.run();
+    void s.run();
+    void s.run();
+    expect(s.flush).toHaveBeenCalledOnce();
+    s.finish(SENT);
+    await first;
+    expect(s.flush).toHaveBeenCalledTimes(2);
+    s.finish(NOTHING);
+    await vi.advanceTimersByTimeAsync(0);
+    expect(s.flush).toHaveBeenCalledTimes(2);
+  });
+
+  it("does not run again at once after a flush that was blocked", async () => {
+    const s = slowFlush();
+    const first = s.run();
+    void s.run();
+    s.finish({ ...NOTHING, blocked: true });
+    await first;
+    await vi.advanceTimersByTimeAsync(0);
+    expect(s.flush).toHaveBeenCalledOnce();
+  });
+
+  it("reports a flush that threw and keeps working", async () => {
+    const boom = new Error("IndexedDB is not available");
+    const r = runner([boom, SENT]);
+    await r.run();
+    expect(r.onError).toHaveBeenCalledExactlyOnceWith(boom);
+    await r.run();
+    expect(r.flush).toHaveBeenCalledTimes(2);
+    expect(r.onChanged).toHaveBeenCalledOnce();
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R75 (T19): "Một lần flush được yêu cầu đúng lúc
+// holdUntil tới."
+describe("outboxRunner and a held entry", () => {
+  it("R75: asks for another flush at the moment the hold ends, not before", async () => {
+    const r = runner([held(5000), SENT]);
+    await r.run();
+    expect(r.flush).toHaveBeenCalledOnce();
+    await vi.advanceTimersByTimeAsync(4999);
+    expect(r.flush).toHaveBeenCalledOnce();
+    await vi.advanceTimersByTimeAsync(1);
+    expect(r.flush).toHaveBeenCalledTimes(2);
+    expect(r.onChanged).toHaveBeenCalledOnce();
+    // Nothing is held any more: no third flush by itself.
+    await vi.advanceTimersByTimeAsync(60_000);
+    expect(r.flush).toHaveBeenCalledTimes(2);
+  });
+
+  it("follows the newest flush: a hold that is gone wakes nobody, a nearer one wakes sooner", async () => {
+    const gone = runner([held(5000), NOTHING]);
+    await gone.run();
+    await vi.advanceTimersByTimeAsync(1000);
+    // "Hoàn tác" took the entry out; the next flush finds nothing held.
+    await gone.run();
+    await vi.advanceTimersByTimeAsync(60_000);
+    expect(gone.flush).toHaveBeenCalledTimes(2);
+
+    const nearer = runner([held(5000), held(200), SENT]);
+    await nearer.run();
+    await nearer.run();
+    await vi.advanceTimersByTimeAsync(200);
+    expect(nearer.flush).toHaveBeenCalledTimes(3);
+  });
+
+  it("keeps the wake when a round is skipped for the lock", async () => {
+    const r = runner([held(5000), null, SENT]);
+    await r.run();
+    await r.run();
+    expect(r.flush).toHaveBeenCalledTimes(2);
+    await vi.advanceTimersByTimeAsync(5000);
+    expect(r.flush).toHaveBeenCalledTimes(3);
+  });
+
+  it("woken a moment early, or after the hold is over, it asks again without delay", async () => {
+    // The flush still finds the entry held, 1 ms from now.
+    const early = runner([held(5000), held(5001), SENT]);
+    await early.run();
+    await vi.advanceTimersByTimeAsync(5000);
+    expect(early.flush).toHaveBeenCalledTimes(2);
+    await vi.advanceTimersByTimeAsync(1);
+    expect(early.flush).toHaveBeenCalledTimes(3);
+
+    // A hold that ended while the flush was at work.
+    const late = runner([held(-10), SENT]);
+    await late.run();
+    await vi.advanceTimersByTimeAsync(0);
+    expect(late.flush).toHaveBeenCalledTimes(2);
+  });
+
+  it("a wake that fires while a flush is running is run once, right after that flush", async () => {
+    const done: ((result: FlushResult) => void)[] = [];
+    const flush = vi.fn(
+      () => new Promise<FlushResult>((resolve) => done.push(resolve)),
+    );
+    const { run } = outboxRunner({
+      online: () => true,
+      flush,
+      onChanged: () => {},
+      onError: () => {},
+      now: () => Date.now(),
+    });
+    const first = run();
+    done.shift()?.(held(100));
+    await first;
+    // A second flush is under way when the hold ends.
+    const second = run();
+    await vi.advanceTimersByTimeAsync(100);
+    expect(flush).toHaveBeenCalledTimes(2);
+    done.shift()?.(NOTHING);
+    await second;
+    expect(flush).toHaveBeenCalledTimes(3);
+    done.shift()?.(NOTHING);
+    await vi.advanceTimersByTimeAsync(60_000);
+    expect(flush).toHaveBeenCalledTimes(3);
+  });
+
+  // A device clock that was set back leaves a hold far in the future. A
+  // browser timer cannot wait longer than 2^31 − 1 ms: asked to, it fires at
+  // once, and the runner would flush without a pause.
+  it("waits half a minute at most for a hold, however far ahead it is", async () => {
+    const FAR = 40 * 86_400_000;
+    const r = runner([held(FAR), held(FAR), held(FAR), SENT]);
+    await r.run();
+    await vi.advanceTimersByTimeAsync(29_999);
+    expect(r.flush).toHaveBeenCalledOnce();
+    await vi.advanceTimersByTimeAsync(1);
+    expect(r.flush).toHaveBeenCalledTimes(2);
+    await vi.advanceTimersByTimeAsync(30_000);
+    expect(r.flush).toHaveBeenCalledTimes(3);
+    r.stop();
+  });
+
+  it("offline at that moment nothing is sent; the next request sends", async () => {
+    const r = runner([held(5000), SENT]);
+    await r.run();
+    r.state.online = false;
+    await vi.advanceTimersByTimeAsync(5000);
+    expect(r.flush).toHaveBeenCalledOnce();
+    r.state.online = true;
+    await r.run();
+    expect(r.flush).toHaveBeenCalledTimes(2);
+  });
+
+  it("stop() calls the wake off", async () => {
+    const r = runner([held(5000), SENT]);
+    await r.run();
+    r.stop();
+    await vi.advanceTimersByTimeAsync(60_000);
+    expect(r.flush).toHaveBeenCalledOnce();
+    // A flush still under way when the page goes sets no wake either.
+    const s = runner([held(5000)]);
+    const pending = s.run();
+    s.stop();
+    await pending;
+    await vi.advanceTimersByTimeAsync(60_000);
+    expect(s.flush).toHaveBeenCalledOnce();
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: một dòng `Error: Cannot find module './outboxRunner' imported from …/lib/data/outboxRunner.test.ts`; Test Files 1 failed (1), Tests no tests. Đã commit `test(outbox): the runner flushes again when a hold ends`.

Run: `bunx vitest run lib/data/outboxRunner.test.ts 2>&1 | grep -E "Cannot find module|Test Files|^ +Tests "`
Expected: một dòng `Error: Cannot find module './outboxRunner' imported from …/lib/data/outboxRunner.test.ts`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add lib/data/outboxRunner.test.ts
git commit -m "test(outbox): the runner flushes again when a hold ends" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết bộ chạy và dùng nó (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply` áp sạch vào `components/sync/OutboxSync.tsx` và tệp mới `lib/data/outboxRunner.ts`.

- Tệp mới `lib/data/outboxRunner.ts`: `outboxRunner(deps)` giữ ba cờ `running`, `again`, `stopped` và một hẹn giờ `wake`. `run()` là đúng vòng cũ của `OutboxSync` (thoát khi mất mạng; đang chạy thì ghi nhớ `again`; gọi `deps.flush()`; `onChanged` khi `sent + dropped > 0`; `finally` chạy lại nếu `again` và không bị chặn), thêm một dòng: khi flush trả kết quả (không phải `null`), `wakeAt(result.heldUntil)` hủy hẹn cũ và, nếu có hạn, đặt hẹn mới gọi lại `run()` sau `hạn − deps.now()` mili giây, kẹp trong khoảng từ 0 tới `WAKE_MAX_MS` (30 giây). `stop()` đặt `stopped` và hủy hẹn.
- `components/sync/OutboxSync.tsx`: effect dựng `outboxRunner` với `navigator.onLine`, `withOutboxLock(() => flushOutbox(deps))`, vòng `invalidateQueries` cũ, `console.warn` cũ và `Date.now`; bốn nguồn gọi cũ (lúc khởi động, mỗi 30 giây, sự kiện `online`, `flushRequests`) gọi `runner.run()`; hàm dọn gọi thêm `runner.stop()`.

```diff
diff --git a/components/sync/OutboxSync.tsx b/components/sync/OutboxSync.tsx
index bcb7e94..7e9adce 100644
--- a/components/sync/OutboxSync.tsx
+++ b/components/sync/OutboxSync.tsx
@@ -8,2 +8,3 @@ import { flushRequests } from "@/lib/data/outboxEvents";
 import { flushOutbox } from "@/lib/data/outboxFlush";
+import { outboxRunner } from "@/lib/data/outboxRunner";
 
@@ -23,3 +24,4 @@ async function withOutboxLock<T>(fn: () => Promise<T>): Promise<T | null> {
 // Sends queued writes at start-up, when the network comes back, every 30 s
-// while online, and right after each new write (spec §9).
+// while online, and right after each new write (spec §9); and once more when
+// the hold of a delete ends (spec 2026-12-24 lần 2, R75: outboxRunner).
 export function OutboxSync() {
@@ -29,40 +31,24 @@ export function OutboxSync() {
     const deps = outboxDeps();
-    let running = false;
-    let again = false;
-
-    async function run() {
-      if (!navigator.onLine) return;
-      // A write queued during a flush is not in that flush's snapshot: run again after.
-      if (running) {
-        again = true;
-        return;
-      }
-      running = true;
-      let blocked = false;
-      try {
-        const result = await withOutboxLock(() => flushOutbox(deps));
-        blocked = result?.blocked ?? false;
-        if (result && result.sent + result.dropped > 0) {
-          for (const queryKey of REFRESH_AFTER_FLUSH)
-            void queryClient.invalidateQueries({ queryKey });
-        }
-      } catch (error) {
-        console.warn("Không gửi được dữ liệu chờ đồng bộ", error);
-      } finally {
-        running = false;
-        const rerun = again && !blocked;
-        again = false;
-        if (rerun) void run();
-      }
-    }
-
-    void run();
-    const timer = window.setInterval(() => void run(), FLUSH_EVERY_MS);
-    const onOnline = () => void run();
-    window.addEventListener("online", onOnline);
-    const stopListening = flushRequests.listen(() => void run());
+    const runner = outboxRunner({
+      online: () => navigator.onLine,
+      flush: () => withOutboxLock(() => flushOutbox(deps)),
+      onChanged: () => {
+        for (const queryKey of REFRESH_AFTER_FLUSH)
+          void queryClient.invalidateQueries({ queryKey });
+      },
+      onError: (error) =>
+        console.warn("Không gửi được dữ liệu chờ đồng bộ", error),
+      now: () => Date.now(),
+    });
+    const run = () => void runner.run();
+
+    run();
+    const timer = window.setInterval(run, FLUSH_EVERY_MS);
+    window.addEventListener("online", run);
+    const stopListening = flushRequests.listen(run);
     return () => {
       window.clearInterval(timer);
-      window.removeEventListener("online", onOnline);
+      window.removeEventListener("online", run);
       stopListening();
+      runner.stop();
     };
diff --git a/lib/data/outboxRunner.ts b/lib/data/outboxRunner.ts
new file mode 100644
index 0000000..7b485da
--- /dev/null
+++ b/lib/data/outboxRunner.ts
@@ -0,0 +1,78 @@
+import type { FlushResult } from "./outboxFlush";
+
+export type RunnerDeps = {
+  online(): boolean;
+  // One flush; null when another tab holds the lock and this round is skipped.
+  flush(): Promise<FlushResult | null>;
+  // Something was sent or dropped: the caches need fresh rows.
+  onChanged(): void;
+  onError(error: unknown): void;
+  // Epoch ms.
+  now(): number;
+};
+
+// The longest the runner waits for a hold. A hold never lasts this long by
+// itself; one that seems to means the device clock was set back, and a browser
+// timer asked to wait more than 2^31 − 1 ms fires at once. Half a minute is
+// also how often OutboxSync flushes anyway.
+export const WAKE_MAX_MS = 30_000;
+
+// Runs one flush at a time (spec §9). A request that arrives during a flush is
+// run right after it: a write queued during a flush is not in its snapshot.
+// Spec 2026-12-24 (lần 2) R75: when a flush passed over a held entry, another
+// flush is asked for at the moment the earliest hold ends.
+export function outboxRunner(deps: RunnerDeps): {
+  run(): Promise<void>;
+  stop(): void;
+} {
+  let running = false;
+  let again = false;
+  let stopped = false;
+  let wake: ReturnType<typeof setTimeout> | null = null;
+
+  // Follows the newest flush: no hold left, no wake.
+  function wakeAt(time: number | undefined) {
+    if (wake !== null) clearTimeout(wake);
+    wake = null;
+    if (time === undefined || stopped) return;
+    wake = setTimeout(
+      () => {
+        wake = null;
+        void run();
+      },
+      Math.min(WAKE_MAX_MS, Math.max(0, time - deps.now())),
+    );
+  }
+
+  async function run(): Promise<void> {
+    if (!deps.online()) return;
+    if (running) {
+      again = true;
+      return;
+    }
+    running = true;
+    let blocked = false;
+    try {
+      const result = await deps.flush();
+      blocked = result?.blocked ?? false;
+      if (result && result.sent + result.dropped > 0) deps.onChanged();
+      if (result) wakeAt(result.heldUntil);
+    } catch (error) {
+      deps.onError(error);
+    } finally {
+      running = false;
+      const rerun = again && !blocked;
+      again = false;
+      if (rerun) void run();
+    }
+  }
+
+  return {
+    run,
+    stop() {
+      stopped = true;
+      if (wake !== null) clearTimeout(wake);
+      wake = null;
+    },
+  };
+}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 256 passed (256), Tests 2819 passed (2819). Đã commit `feat(outbox): the runner flushes again when a hold ends`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  256 passed (256)`, `Tests  2819 passed (2819)`.

```bash
git add lib/data/outboxRunner.ts components/sync/OutboxSync.tsx
git commit -m "feat(outbox): the runner flushes again when a hold ends" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan**

Kết quả khi thực thi: `20`; `0`; `0` (vòng chạy không còn nằm trong `OutboxSync`).

Run: `git log --oneline 7dc67ee..HEAD | wc -l && git status --short | grep -v "^?? docs/blueprint/plans/" | wc -l && grep -c "let running\|let again" components/sync/OutboxSync.tsx`
Expected: `20`; `0`; `0` (vòng chạy không còn nằm trong `OutboxSync`; lệnh `grep -c` cuối in `0` và thoát với mã 1, đó không phải lỗi).

`OutboxSync` thật, nối với Supabase thật, không chạy được trên bản sao (không có phiên đăng nhập, flush trả về ngay vì không có người dùng). Lần gửi thật đầu tiên của một lệnh xóa sau 5 giây giữ là bước M9 của người dùng trên iPhone (Bước 45, plan F6); cho tới lúc đó phần nối này mới chỉ được chứng minh bằng test của `outboxRunner` và bằng việc cả bộ test cũ của outbox vẫn xanh.
