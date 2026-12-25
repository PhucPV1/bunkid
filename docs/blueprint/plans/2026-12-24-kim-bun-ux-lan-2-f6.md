# Kim Bun — UX lần 2, plan F6: kiểm cuối mốc F (kiểu, test, build, trang fixture), Bước 45, hỏi người dùng Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25)

**Status:** approved 2026-12-25

**Goal:** Chứng minh mốc F chạy được như một khối trước khi nó lên `main`: kiểu sạch, mọi test xanh, `next build` thoát 0; trong một trình duyệt thật, bằng chính các nút của Nhật ký, đi được cả luồng "Ghi bù → Chưa chọn → 15p → Lưu → Hoàn tác" và "Xóa bản ghi → Xóa → Hoàn tác", thấy thông báo "Đã xóa …" tự đóng lúc hết 5 giây giữ và lệnh xóa được thả khi thông báo bị thay; ở 390×844 và 375×812, cả 7 theme, phiếu, bảng hỏi, thông báo và hàng "Bấm giờ" không có chữ bị cắt hay tràn, không nút nào thấp hơn 44 px, không cuộn ngang. Ghi "Bước 45" vào `docs/device-checklist.md`. Rồi dừng lại hỏi người dùng có gộp và push không.

**Architecture:** Không sửa mã của app. Một trang fixture tạm (`app/fixture-f/page.tsx`, không commit) vẽ `HistoryScreen` hoặc `HomeScreen` thật cho một em bé giả, bên trong đúng các lớp `AuthGate` cho một trang (`QuickActionsProvider`, `ChromeVisibilityProvider`, `SyncBarProvider`, `ActionChrome`), với một `QueryClient` riêng đã có sẵn năm bản ghi giả và không bao giờ tải gì. Các lần ghi đi vào outbox IndexedDB thật của nguồn đang chạy, dưới một người dùng giả, nên không bao giờ được gửi. Script thứ nhất đi luồng trong mọi khung cùng lúc bằng cách bấm nút thật và đọc phiếu, thông báo, danh sách và outbox ở từng điểm dừng; script thứ hai đọc nhãn "Dừng"; script thứ ba dọn các mục thử. Cỡ điện thoại lấy bằng các `iframe` cùng nguồn, nên đo được cả trong Chrome, vốn không thu cửa sổ xuống dưới 455 px.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), TanStack Query 5.105.0, Dexie 4.4.7, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan F1–F5 (24 commit trên `main` @ `7dc67ee`). Baseline: `Test Files  257 passed (257)`, `Tests  2852 passed (2852)`.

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

- **Các khối mã.** Plan này có một patch (tài liệu), một trang fixture tạm, ba đoạn script và hai khối Expected. Lấy một khối ra khỏi file này bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell): `kb_block tsx 1` là trang fixture; `kb_block js 1` đi luồng và đo; `kb_block js 2` đọc nhãn "Dừng"; `kb_block js 3` dọn các mục thử; `kb_block json 1` và `kb_block json 2` là hai khối Expected; `kb_block diff 1` là patch của Bước 45.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f6.md
}
mkdir -p app/fixture-f && kb_block tsx 1 > app/fixture-f/page.tsx
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo đã áp đủ 24 patch của plan F1–F5 (lấy lại từ chính các tệp plan). Các số đo trình duyệt lấy bằng Claude in Chrome ngày 2026-12-25 (cổng 3917 của bản sao, không có service worker điều khiển trang), với trang fixture và các đoạn script của chính file này; script thứ nhất được chạy nhiều lần trong buổi chiều hôm đó, trên hai khung và trên bảy khung, và ra cùng một kết quả. Bước chưa chạy được thì ghi `Expected (not run here)`. Số lẻ có thể lệch vài phần mười nếu máy dùng phông khác.
- **Cổng và dữ liệu thật.** Chạy dev server của trang fixture ở một cổng riêng (ví dụ 3917), không phải cổng mà Chrome đang đăng nhập app thật: mỗi cổng là một nguồn, có IndexedDB riêng. Trang fixture chỉ ghi các mục outbox của người dùng giả `fixture-user-{n}` và em bé giả `fixture-baby-{n}`; flush chỉ gửi mục của người đang đăng nhập, nên các mục đó không bao giờ rời máy. **Không xóa cơ sở dữ liệu `be-yeu` của trình duyệt để dọn**: ở nguồn đang đăng nhập nó giữ các lần ghi thật chưa gửi. Dọn bằng `kb_block js 3`, thứ chỉ gỡ mục của người dùng giả.
- **Chạy script.** Ba đoạn `js` bắt đầu bằng `await (async () => {`: dán thẳng vào công cụ chạy JavaScript của trình duyệt (nó nhận `await` ở ngoài cùng). Nếu nạp bằng `eval` thì bỏ chữ `await` đầu và `await` kết quả trả về. Script thứ nhất mất chừng 15 giây cho mọi số khung (các khung được đi cùng lúc; trong đó có một lần chờ đủ 5 giây giữ). Công cụ của Claude in Chrome cắt chuỗi trả về ở 1.000 ký tự: đặt tạm script và khối Expected vào một thư mục dưới `public/` (không commit) rồi so ngay trong trang, hoặc so từng khóa của kết quả. Khối Expected lấy bằng `kb_block` kết thúc bằng một dấu xuống dòng mà kết quả của script không có: so sau khi bỏ nó (`want.trimEnd()`). Giữ tab của trang fixture ở phía trước trong lúc script chạy: ở tab bị che hoặc bị ẩn Chrome làm chậm hẹn giờ, và các phép đo "when the hold ended" (trong 0,4 giây) và "under 5 s after Xóa" sẽ sai.
- **Giờ trong ngày.** Trang fixture đặt năm bản ghi trong ba giờ vừa qua. Nhật ký chỉ mở sẵn buổi mới nhất có bản ghi; một bản ghi mới rơi vào buổi muộn hơn làm buổi cũ gập lại (chuyện này xảy ra với bản ghi "Ghi bù" của script trong chừng 10 phút sau 6:15, 12:15 và 18:15 giờ Việt Nam), và lúc nửa đêm các bản ghi nằm ở hai ngày. Vì vậy script mở lại mọi buổi đang gập trước mỗi lần đọc danh sách và trước mỗi lần bấm một dòng. Giờ và số phút của đồng hồ đang chạy được thay bằng "HH:mm" và "N phút" trong kết quả. Giờ kết thúc của bản ghi mới là phút lúc bấm; script coi phút liền trước cũng là "at this minute", để một lần sang phút giữa chừng không đổi kết quả. Lúc viết plan script chưa được chạy trong ba khoảng 10 phút đó hay lúc nửa đêm: nếu kết quả lệch ở đó, đọc chỗ lệch trước khi kết luận là mã sai.
- **Trình duyệt.** Theo luật của người dùng, dùng Claude in Chrome trước (thử lại một lần nếu lần đầu báo chưa nối); nếu vẫn không nối được thì hỏi người dùng trước khi dùng khung Browser của app. Trang fixture không cần đăng nhập. Phần "xem trang thật" của Step 6 thì cần phiên đã đăng nhập. Trước khi đo, kiểm ở nguồn của trang fixture rằng `navigator.serviceWorker.controller === null`; nếu không thì tải lại cứng (một service worker cũ có thể phục vụ CSS cũ).
- **Next.js.** Trang fixture là một `page.tsx` có `"use client"` và một default export; nó đọc `window.location.search` trong `useEffect`, nên không cần ranh giới `Suspense`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng các khối mã. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại). Trang fixture cũng lấy bằng `kb_block`, không gõ lại.
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Sáu file plan F1–F6 (untracked) chưa commit. Chỉ commit chúng khi người dùng đồng ý (Task 3).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở Task 3. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần "phiếu Ghi bù" của T20 (cùng bảng hỏi, thông báo và hàng "Bấm giờ" của mốc F) ở 390×844 và 375×812, cả 7 theme; kiểm cuối mốc của §3.4 (`typecheck`, vitest, `build`) |
| Task 2 | R90; test T21 |
| Task 3 | Lời đồng ý của người dùng trước khi lên `main` (§3.4); chuẩn bị M9 |
| Plan F1 | R69, R70, R71; T17, T18 |
| Plan F2 | R72, R78, R85 |
| Plan F3 | R73; phần toast của R75 |
| Plan F4 | Phần flush của R75; R84 |
| Plan F5 | R74, R75, R76, R77; T19 |
| Đã xong | R1–R8, R10–R43, R45–R64, R80–R83, R86–R89; T1–T16; M2 (plan A1 tới E4) |
| Chờ người dùng | M1, M3–M9 trên iPhone: là các mục 1–8 của Bước 45 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| T20: "chữ trên tranh đạt 4,5:1" | Không đo tương phản trên trình duyệt ở mốc này | Các màn của mốc F không có tranh và không thêm cặp màu nào: câu nhắc dùng màu `danger` của câu lỗi đang có, nút "Xóa" là nút `danger` đang có (`on-danger` trên `danger-solid`), nhãn "Dừng" là màu `ink`; các cặp đó đã có test ở cả 7 theme (`lib/ui/contrast.test.ts`) | theo spec |
| T20: "không chữ bị cắt hay đè ở … phiếu Ghi bù" | Đo thêm bảng "Xóa bản ghi này?", ba thông báo ("Đã ghi", "Đã sửa", "Đã xóa") và hàng "Bấm giờ" có nhãn "Dừng" ở hai nơi | Cùng là thứ mốc F vẽ mới | gap filled — assistant |
| §3.4: kiểm trình duyệt trên dữ liệu thật là chỉ xem, không bấm Lưu, Dừng, Xóa | Luồng lưu và xóa chỉ được đi trên trang fixture, với em bé giả. Phần "xem trang thật" của Step 6 chỉ mở phiếu "Thêm bản ghi" rồi đóng, không mở phiếu của bản ghi thật nào và không bấm "Xóa bản ghi" (bảng hỏi đã được chứng minh trên trang fixture bằng cùng mã), và ghi `Expected (not run here)`: bản sao dùng khóa Supabase giả nên không đăng nhập được | Lần lưu và lần xóa thật đầu tiên là bước M9 của người dùng | theo spec |
| R75, R84: lệnh xóa được gửi ở lần flush đầu tiên sau hạn | Không kiểm được lần gửi thật: trên trang fixture không ai đăng nhập nên flush không gửi gì. Trang fixture chứng minh phần trên máy (mục có `holdUntil`, đang giữ rồi tới hạn, gỡ được, thả được); lần gửi lên máy chủ là M9 | Không có máy chủ thử | theo spec |
| R90: Bước 45 "gồm M1 và M3–M9" | Mục 1–8 là M1, M3, M4, M5, M6, M7, M8, M9. Ba mục dài hơn bước M của chúng: mục 2 (M3) thêm nhãn "Dừng" ở hàng "Bấm giờ" và hai điều đã biết của plan C4 (nhãn bị che khi hai đồng hồ cùng chạy; lần mở đầu còn tranh cũ); mục 3 (M4) thêm nhãn "Dừng" trong bảng nút cộng; mục 8 (M9) thêm "Chưa chọn", câu nhắc, "Đã sửa" và "Giữ lại". Thêm mục 9 (xóa rồi rời app ngay: thông báo không còn khi quay lại) và mục 10 (xóa đồng hồ đang chạy: không có "Hoàn tác"), hai điều chỉ thấy được trên máy thật hoặc chưa có trong M9 | R75 và R77 không có bước thủ công nào trong spec | gap filled — assistant |
| R90: các bước cũ còn ghi "Tiện ích", "Phân loại triệu chứng" được chú thích tên mới ở đầu Bước 45 | Đoạn mở đầu của Bước 45 chú thích thêm các thứ khác đã đổi mà các bước cũ còn tả: đồng hồ dạng "5:07", dòng "{tên} · từ HH:mm", chữ "Hôm nay" dưới đồng hồ của thanh tab, chỗ của viên chờ đồng bộ, hai nút "Quên dừng? Chọn số phút" và "Bé bú xong rồi, ghi sau" | Plan B và plan C4 để lại các điểm này cho plan cuối | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** mọi thứ plan F1–F5 tạo ra, qua màn thật: `HistoryScreen`, `HomeScreen`, `LogSheets`, `LogEditSheet`, `QuickActionsProvider` (`showUndo`, `showDeleted`), `ToastProvider` trong `components/Providers.tsx` (bọc mọi trang, kể cả trang fixture), `enqueueHeldDelete`, `cancelHeldDelete`, `releaseHold`, `localDb`. Các chỗ bám để đo: phiếu là `dialog[open]`; dòng thời lượng là `span.text-base.font-bold` trong phiếu; câu nhắc là `p[role="alert"]`; bảng hỏi là `[role="alertdialog"]`; thông báo là `div[role="status"][aria-live="polite"] > div`; dòng của Nhật ký là `main button` có lớp `min-h-[60px]`; nút "Ghi bù" có `aria-label="Thêm bản ghi cũ"`; viên chờ đồng bộ là `p[role="status"]` có `aria-label` kết thúc bằng "mục chờ đồng bộ"; nút cộng của thanh tab có `aria-label="Ghi lại"`. Đã có trên `main`: `ActionChrome`, `ChromeVisibilityProvider`, `SyncBarProvider`, `logsKey`, `THEME_NAMES`; khóa truy vấn của thành viên là `["members", familyId]`.

**Produces:**

- Các số đo của phần T20 thuộc mốc F, ghi trong file này.
- "Bước 45" trong `docs/device-checklist.md`.
- Câu trả lời của người dùng về việc gộp, ghi trong file này.
- Nhánh sau plan này (trước khi hỏi): 25 commit trên `7dc67ee`; `Test Files  257 passed (257)`, `Tests  2852 passed (2852)`.

---

### Task 1: Kiểm tự động và đo trên trang fixture (phần của T20; §3.4)

**Files:**

- Create rồi xóa, không commit: `app/fixture-f/page.tsx`

**Interfaces:**

- Consumes: nhánh sau plan F5.
- Produces: các số đo ghi vào file này.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `24`; tsc sạch; không dòng × nào; Test Files 257 passed (257), Tests 2852 passed (2852). Dòng 7 của plan này bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 7dc67ee..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `24`; `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  257 passed (257)`, `Tests  2852 passed (2852)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-f6.md`
Expected (not run here): dòng bắt đầu bằng `**Status:** approved`. Còn ghi `draft` thì dừng và hỏi người dùng.

- [x] **Step 1: Build**

Kết quả khi thực thi: `exit 0`; `1`; `0` (log build không có dòng error hay warn nào). Log ghi vào thư mục nháp của phiên (đặt `TMPDIR` cho lệnh), không vào `/tmp`.

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; grep -cE "○ /nhat-ky$" "${TMPDIR:-/tmp}/kb-build.log"; grep -ciE "error|warn" "${TMPDIR:-/tmp}/kb-build.log"`
Expected: `exit 0`; `1`; `0` (log build không có dòng error hay warn nào). Bản sao build với khóa Supabase giả trong `.env.local`; repo thật dùng tệp của chính nó.

- [x] **Step 2: Đặt trang fixture**

Kết quả khi thực thi: `122`; tsc sạch. Trang lấy bằng `kb_block tsx 1`, không gõ lại. Thêm: ba script (`kb_block js 1` tới `js 3`) và hai khối Expected (`kb_block json 1`, `json 2`) đặt tạm ở `public/kb-f6/` (không commit) để so ngay trong trang.

Lấy trang bằng `kb_block tsx 1` (lệnh ở phần ghi chú), không gõ lại.

```tsx
"use client";

// Temporary page for the check of milestone F. Never committed.
// ?v=history (default): the real Nhật ký screen for a made-up baby, inside what AuthGate gives a page (quick actions, tab bar, sync pill)
//   &run=1 adds a sleep timer that is still running; &theme=<tên theme> holds a theme; &n=<số> gives the page its own baby and user
// ?v=home: the real Hôm nay screen, same parameters
// ?v=frames: two iframes; &sizes=390x844,375x812 (default); &of=history|home (default history); and the parameters above
// ?v=themes: seven iframes, one per theme; &size=390x844 (default); &of=…; and the parameters above
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ActionChrome } from "@/components/actions/ActionChrome";
import { ChromeVisibilityProvider } from "@/components/actions/ChromeVisibility";
import { QuickActionsProvider } from "@/components/actions/QuickActions";
import { HistoryScreen } from "@/components/history/HistoryScreen";
import { HomeScreen } from "@/components/home/HomeScreen";
import { SyncBarProvider } from "@/components/sync/SyncSlot";
import { localDb } from "@/lib/data/localDb";
import { logsKey } from "@/lib/data/logs";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
import { THEME_NAMES } from "@/lib/ui/tokens";

// A made-up baby with five logs of the last three hours. The page's own
// QueryClient holds them and never fetches (`enabled: false`), so nothing is
// read from a server. Writes go to this origin's own IndexedDB outbox and
// stay there: nobody is signed in, so the flush sends nothing.
function make(q: URLSearchParams) {
  const n = q.get("n") ?? "0";
  const userId = `fixture-user-${n}`;
  const baby = { id: `fixture-baby-${n}`, family_id: `fixture-family-${n}`, name: "Bun", dob: new Date(Date.now() - 105 * 86_400_000).toISOString().slice(0, 10), feed_interval_min: 180 } as unknown as Baby;
  const member = { user_id: userId, family_id: baby.family_id, role: "owner", display_name: "Mẹ" } as unknown as FamilyMember;
  const minute = Math.floor(Date.now() / 60_000) * 60_000;
  const ago = (minutes: number) => new Date(minute - minutes * 60_000).toISOString();
  const row = (id: string, type: string, start: number, end: number | null, details: object, note: string | null = null) =>
    ({ id: `${id}-${n}`, baby_id: baby.id, type, started_at: ago(start), ended_at: end === null ? null : ago(end), details, note, created_by: userId, created_at: ago(start), updated_at: ago(start) }) as unknown as LogRow;
  const rows = [
    ...(q.get("run") ? [row("sleep", "sleep", 25, null, {})] : []),
    row("note", "note", 30, 30, { text: "Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay" }),
    row("feed", "breast", 72, 60, { side: "left" }, "bé bú ngoan"),
    row("diaper", "diaper", 120, 120, { wet: true, dirty: false }),
    row("bottle", "bottle", 180, 180, { ml: 90, milk: "formula" }),
  ];
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
  client.setQueryData(logsKey(baby.id), rows);
  client.setQueryData([...logsKey(baby.id), "history"], { pages: [rows], pageParams: [0] });
  client.setQueryData(["members", baby.family_id], [member]);
  // For the measuring scripts: the outbox of this origin, and whose entries are this page's.
  (window as unknown as { kb: unknown }).kb = { db: localDb(), userId };
  return { baby, member, userId, client };
}

// The page as AuthGate draws it. A phone draws its scroll bar over the page;
// a desktop browser would take 15 px of the frame's width, so the frame hides it.
function Screen({ q }: { q: URLSearchParams }) {
  const [made] = useState(() => make(q));
  const View = q.get("v") === "home" ? HomeScreen : HistoryScreen;
  return (
    <QueryClientProvider client={made.client}>
      <QuickActionsProvider baby={made.baby} member={made.member} userId={made.userId}>
        <ChromeVisibilityProvider>
          <SyncBarProvider userId={made.userId}>
            <style>{"html{scrollbar-width:none}"}</style>
            <div className="pb-[120px]">
              <View baby={made.baby} member={made.member} userId={made.userId} />
            </div>
          </SyncBarProvider>
          <ActionChrome babyName={made.baby.name} />
        </ChromeVisibilityProvider>
      </QuickActionsProvider>
    </QueryClientProvider>
  );
}

// The address of the page a frame holds.
const inner = (q: URLSearchParams, n: number, theme: string | null) =>
  `/fixture-f?${[`v=${q.get("of") ?? "history"}`, `n=${n}`, ...(theme ? [`theme=${theme}`] : []), ...(q.get("run") ? ["run=1"] : [])].join("&")}`;

function Frames({ q }: { q: URLSearchParams }) {
  const sizes = (q.get("sizes") ?? "390x844,375x812").split(",").map((size) => size.split("x").map(Number));
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {sizes.map(([width, height], n) => (
        <iframe key={`${width}x${height}`} title={`${width}x${height}`} src={inner(q, n + 1, q.get("theme"))} width={width} height={height} className="shrink-0 outline outline-line" />
      ))}
    </main>
  );
}

function Themes({ q }: { q: URLSearchParams }) {
  const [width, height] = (q.get("size") ?? "390x844").split("x").map(Number);
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {THEME_NAMES.map((theme, n) => (
        <iframe key={theme} title={theme} src={inner(q, n + 1, theme)} width={width} height={height} className="shrink-0 outline outline-line" />
      ))}
    </main>
  );
}

export default function Page() {
  // Read in the browser only: no Suspense boundary needed for this page.
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const theme = params.get("theme");
    setQ(params);
    if (!theme) return;
    // The app puts Ban đêm back after 21:00; keep the asked theme on this page.
    const html = document.documentElement;
    const hold = () => {
      if (html.dataset.theme !== theme) html.dataset.theme = theme;
    };
    hold();
    const observer = new MutationObserver(hold);
    observer.observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  if (!q) return null;
  const view = q.get("v") ?? "history";
  if (view === "frames") return <Frames q={q} />;
  if (view === "themes") return <Themes q={q} />;
  return <Screen q={q} />;
}
```

Run: `wc -l < app/fixture-f/page.tsx && bun run typecheck`
Expected: `122`; `tsc --noEmit` không in lỗi.

- [x] **Step 3: Đi luồng và đo ở hai cỡ điện thoại**

Kết quả khi thực thi: Claude in Chrome nối ngay lần đầu; dev server `bunx next dev -p 3917` (cửa sổ rộng 2845 px; nguồn này không có service worker nào đăng ký và không có cache; tab ở phía trước, `visibilityState` là `visible`). Hai khung đúng 390×844 và 375×812, theme lavender, mỗi khung năm dòng. `kb_block js 1` chạy lúc 16:37 giờ Việt Nam, mất 14,7 giây: kết quả 10.052 ký tự, giống từng ký tự với khối Expected `json 1` (0 chỗ lệch). Script và khối Expected lấy bằng `kb_block`, so ngay trong trang.

Bật dev server ở cổng riêng (`bunx next dev -p 3917`), mở `http://localhost:3917/fixture-f?v=frames&run=1&theme=lavender` trong một tab mới, chờ hai khung hiện Nhật ký, rồi chạy `kb_block js 1`.

Script làm, trong từng khung: xóa các mục outbox của người dùng giả của khung đó; mở mọi buổi đang gập (và mở lại trước mỗi lần đọc danh sách hay bấm một dòng); rồi (1) bấm "Ghi bù"; (2) bấm "Lưu"; (2b) đổi "Loại" sang Ngủ, đọc phiếu, rồi đổi lại Bú mẹ; (3) bấm chip "15p"; (4) bấm "Lưu"; (5) bấm "Hoàn tác"; (6) mở dòng "Bình 90 ml…" và bấm "Xóa bản ghi"; (7) bấm "Giữ lại"; (8) bấm "Xóa bản ghi" rồi "Xóa"; (9) bấm "Hoàn tác"; (10) xóa lại dòng đó và chờ tới khi thông báo tự mất; (11) xóa dòng "Tã ướt", rồi ngay sau đó mở dòng "Bú trái" và bấm "Lưu" để một thông báo khác thay chỗ; (12) mở dòng "Bú trái", bấm "20p", "Lưu"; (13) bấm "Hoàn tác"; (14) mở giấc ngủ đang chạy và xóa nó. Ở mỗi điểm dừng nó ghi lại thứ đang có trên màn hình và trong outbox. `faults` là "ok" khi trong phiếu, bảng hỏi hoặc thông báo: không gì bị cắt, không gì ra ngoài mép màn hình, không ô bấm nào thấp hơn 44 px, không nút nào có chữ tràn ra ngoài nó, và trang không cuộn ngang.

```js
// Run on /fixture-f?v=frames&run=1 or ?v=themes&run=1. In every frame it
// writes, changes and deletes logs by pressing the real buttons of Nhật ký,
// and at each stop reads the sheet, the toast, the list and this origin's
// outbox, and measures what is on screen with the browser's own geometry.
// The frames are walked side by side; each has its own baby and user.
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const walk = async (frame) => {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    for (let i = 0; i < 100 && !doc.querySelector("main h1"); i += 1) await sleep(50);
    const { db, userId } = win.kb;
    await db.outbox.where("userId").equals(userId).delete();
    await sleep(300);
    const all = (selector, root = doc) => [...root.querySelectorAll(selector)];
    const box = (el) => el.getBoundingClientRect();
    const words = (el) => el.textContent.replace(/\s+/g, " ").trim();
    // Times of day and the minutes of the running timer change from run to run.
    const steady = (text) => text.replace(/\d\d:\d\d/g, "HH:mm").replace(/\d+ phút \(đang chạy\)/, "N phút (đang chạy)");
    const press = async (el, wait = 150) => {
      el.click();
      await sleep(wait);
    };
    const until = async (test, ms = 3000) => {
      for (let i = 0; i < ms / 50 && !test(); i += 1) await sleep(50);
      return Boolean(test());
    };
    const sheet = () => doc.querySelector("dialog[open]");
    const within = (label, root) => all("button", root).find((b) => words(b) === label);
    const opened = async () => {
      await until(sheet);
      await sleep(400);
    };
    const closed = async () => {
      await until(() => !sheet());
      await sleep(100);
    };
    // Nhật ký keeps one period open by default, the latest that has logs. A
    // new log in a later period moves that default and folds the rest, so
    // every period is opened again before the list is read or a row pressed.
    const unfold = async () => {
      for (const period of all('main button[aria-expanded="false"]')) await press(period, 80);
    };
    const openRow = async (start) => {
      await unfold();
      await press(row(start));
      await opened();
    };
    // Picks a type in "Loại", as a person would.
    const pickType = async (value) => {
      const select = sheet().querySelector("select");
      Object.getOwnPropertyDescriptor(win.HTMLSelectElement.prototype, "value").set.call(select, value);
      select.dispatchEvent(new win.Event("change", { bubbles: true }));
      await sleep(150);
    };
    const toast = () => doc.querySelector('div[role="status"][aria-live="polite"] > div');
    const said = () => (toast() ? `"${steady(words(toast().querySelector("span")))}"${toast().querySelector("button") ? ` [${words(toast().querySelector("button"))}]` : ", no button"}` : "no toast");
    const rows = () => all("main button").filter((b) => b.className.includes("min-h-[60px]"));
    const label = (row) => steady(words(row.querySelector("span.text-base")));
    const list = () => rows().map(label).join(" | ");
    const row = (start) => rows().find((r) => label(r).startsWith(start));
    const pill = () => doc.querySelector('p[role="status"][aria-label$="mục chờ đồng bộ"]')?.getAttribute("aria-label") ?? "no pill";
    const queued = async () => (await db.outbox.where("userId").equals(userId).sortBy("createdAt")).map((e) => `${e.op}${e.holdUntil === undefined ? "" : e.holdUntil > Date.now() ? " (held)" : " (due)"}`).join(", ") || "empty";
    const held = async () => (await db.outbox.where("userId").equals(userId).sortBy("createdAt")).filter((e) => e.holdUntil !== undefined).pop();
    // The text of `el` lies inside its padding box.
    const inside = (el) => {
      const range = doc.createRange();
      range.selectNodeContents(el);
      const t = range.getBoundingClientRect();
      const style = win.getComputedStyle(el);
      const o = box(el);
      const left = o.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const right = o.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      return t.left >= left - 0.5 && t.right <= right + 0.5 && t.top >= o.top - 0.5 && t.bottom <= o.bottom + 0.5;
    };
    // Inside a row that scrolls sideways (the filter chips of Nhật ký).
    const scrolled = (el) => {
      for (let p = el.parentElement; p; p = p.parentElement) if (["auto", "scroll"].includes(win.getComputedStyle(p).overflowX)) return true;
      return false;
    };
    // What is wrong with what `root` draws, as it stands; "ok" when nothing is.
    const faults = (root) => {
      const bad = [];
      for (const el of [root, ...all("*", root)]) {
        const b = box(el);
        if (b.width === 0 || b.height === 0) continue;
        const style = win.getComputedStyle(el);
        // Anything that cuts off what it holds (a body that scrolls does not).
        const clips = [style.overflowX, style.overflowY].some((value) => value === "hidden" || value === "clip");
        if (clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) bad.push(`CLIPPED ${words(el).slice(0, 20)}`);
        if ((b.left < -0.5 || b.right > win.innerWidth + 0.5) && !scrolled(el)) bad.push(`OFF SCREEN ${el.tagName.toLowerCase()} ${words(el).slice(0, 20)}`);
        // A control under 44 px, or a button whose words leave it.
        if (!el.matches("button, a, select, input, textarea")) continue;
        if (b.height < 43.5) bad.push(`LOW ${r1(b.height)} ${words(el).slice(0, 20) || el.getAttribute("aria-label") || el.tagName.toLowerCase()}`);
        if (el.matches("button, a") && !inside(el)) bad.push(`TEXT OUTSIDE ${words(el).slice(0, 20)}`);
      }
      if (doc.documentElement.scrollWidth > win.innerWidth) bad.push("SIDEWAYS SCROLL");
      return bad.length ? [...new Set(bad)].join("; ") : "ok";
    };
    // "HH:mm" in Vietnam, `back` minutes ago. The end of a new log is the
    // minute of the press; read a moment later, that can be the minute before.
    const minuteAgo = (back) => new Date(Date.now() - back * 60_000).toLocaleTimeString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });
    // The sheet of a log, as drawn.
    const form = () => {
      const s = sheet();
      const length = s.querySelector("span.text-base.font-bold");
      const alert = s.querySelector('p[role="alert"]');
      const times = all('input[type="datetime-local"]', s).map((input) => input.value.slice(11));
      const panel = s.querySelector('[role="alertdialog"]');
      return {
        title: words(s.querySelector("h2")),
        length: length ? words(length) : "none",
        times: times.length === 2 ? `${times[1] === times[0] ? "the same minute" : `${(Date.parse(`2000-01-01T${times[1]}:00Z`) - Date.parse(`2000-01-01T${times[0]}:00Z`) + 86_400_000) % 86_400_000 / 60_000} minutes apart`}, end ${[0, 1].some((back) => times[1] === minuteAgo(back)) ? "at this minute" : "not at this minute"}` : `${times.length} field`,
        alert: alert ? `${words(alert)} (${r1(box(alert).height)} high)` : "none",
        buttons: all("button", s.querySelector(":scope > div.glass-strong > div:last-child")).map((b) => `[${words(b)}] ${r1(box(b).width)}x${r1(box(b).height)}`).join(" "),
        panel: panel ? `${r1(box(panel).width)}x${r1(box(panel).height)}: ${words(panel.querySelector("h3"))} ${all("button", panel).map((b) => `[${words(b)}] ${r1(box(b).width)}x${r1(box(b).height)}`).join(" ")}` : "none",
        faults: faults(panel ?? s),
      };
    };
    // The width of a toast without a button follows its words, and those of
    // a running timer change by the minute: only its height is told.
    const read = async () => ({ toast: said(), toastBox: toast() ? `${toast().querySelector("button") ? `${r1(box(toast()).width)}x${r1(box(toast()).height)}` : `${r1(box(toast()).height)} high`}, ${faults(toast())}` : "none", list: list(), outbox: await queued(), pill: pill() });
    const shown = async () => {
      await unfold();
      return read();
    };
    const stops = {};
    await unfold();
    stops["0 Nhật ký"] = { list: list(), outbox: await queued(), faults: faults(doc.querySelector("main")) };

    // R69, R70: Ghi bù.
    await press(doc.querySelector('button[aria-label="Thêm bản ghi cũ"]'));
    await opened();
    stops["1 Ghi bù"] = form();
    await press(sheet().querySelector('button[type="submit"]'));
    stops["2 Lưu, no length"] = { ...form(), outbox: await queued() };
    await pickType("sleep");
    stops["2b the same for Ngủ"] = form();
    await pickType("breast");
    await press(all('[role="group"] button', sheet()).find((b) => words(b) === "15p"));
    stops["3 15p"] = form();
    // R72: Lưu, and the undo of a new log.
    await press(sheet().querySelector('button[type="submit"]'));
    await closed();
    stops["4 Lưu"] = await shown();
    await press(toast().querySelector("button"), 400);
    stops["5 Hoàn tác of the new log"] = await shown();

    // R73: the question.
    await openRow("Bình 90 ml");
    await press(within("Xóa bản ghi", sheet()), 300);
    stops["6 Xóa bản ghi"] = form();
    await press(within("Giữ lại", sheet()), 300);
    stops["7 Giữ lại"] = { ...form(), list: list(), outbox: await queued() };
    // R74, R75: the delete that waits.
    await press(within("Xóa bản ghi", sheet()), 300);
    await press(within("Xóa", sheet()));
    await closed();
    stops["8 Xóa"] = await shown();
    // R76: taken back.
    await press(toast().querySelector("button"), 400);
    stops["9 Hoàn tác of the delete"] = await shown();
    // R75: left alone, the toast goes when the hold ends.
    await openRow("Bình 90 ml");
    await press(within("Xóa bản ghi", sheet()), 300);
    await press(within("Xóa", sheet()));
    const waiting = await held();
    await until(() => !toast(), 8000);
    const late = Date.now() - waiting.holdUntil;
    stops["10 Xóa, left alone"] = { toastWent: late >= 0 && late < 400 ? "when the hold ended" : `${late} ms from the end of the hold`, ...(await shown()) };

    // R75: another toast takes its place before that.
    await openRow("Tã ướt");
    await press(within("Xóa bản ghi", sheet()), 300);
    await press(within("Xóa", sheet()));
    await closed();
    const first = said();
    const since = Date.now();
    await openRow("Bú trái");
    await press(sheet().querySelector('button[type="submit"]'));
    await closed();
    stops["11 replaced"] = { first, letGo: `${Date.now() - since < 5000 ? "under 5 s" : "over 5 s"} after Xóa`, ...(await shown()) };

    // R72: the undo of a change.
    await openRow("Bú trái");
    await press(all('[role="group"] button', sheet()).find((b) => words(b) === "20p"));
    await press(sheet().querySelector('button[type="submit"]'));
    await closed();
    stops["12 a change"] = await shown();
    await press(toast().querySelector("button"), 400);
    stops["13 Hoàn tác of the change"] = await shown();

    // R77: a running timer.
    await unfold();
    if (row("Ngủ")) {
      await openRow("Ngủ");
      await press(within("Xóa bản ghi", sheet()), 300);
      await press(within("Xóa", sheet()));
      await closed();
      stops["14 Xóa of a running timer"] = await shown();
    }
    return [`${win.innerWidth}x${win.innerHeight} ${doc.documentElement.dataset.theme}`, stops];
  };
  const rows = await Promise.all([...document.querySelectorAll("iframe")].map(walk));
  return JSON.stringify(Object.fromEntries(rows), null, 1);
})()
```

Expected: đúng chuỗi dưới đây (lấy bằng `kb_block json 1`). Đọc nó như sau:

- "1 Ghi bù" tới "3 15p" (R69, R70): "Chưa chọn"; sau "Lưu" có câu "Chọn bé bú bao lâu trước khi lưu" và outbox vẫn trống; với loại Ngủ câu đó là "Chọn bé ngủ bao lâu trước khi lưu"; sau "15p" câu đó mất, hai giờ cách nhau 15 phút và giờ kết thúc là phút đang chạy.
- "4 Lưu" và "5" (R72): thông báo "Đã ghi Bú trái · 15 phút lúc HH:mm" có "Hoàn tác"; dòng mới đứng đầu danh sách; outbox có một `insert`; "Hoàn tác" thêm một `delete` thường và dòng mất.
- "6" và "7" (R73): bảng 300×186 với "Xóa" và "Giữ lại" cao 50 px; "Giữ lại" không đổi danh sách hay outbox.
- "8" tới "10" (R74, R75, R76): sau "Xóa", dòng mất, thông báo "Đã xóa Bình 90 ml sữa công thức" có "Hoàn tác", outbox có `delete (held)` và viên đếm 3; "Hoàn tác" đưa dòng về đúng chỗ cuối danh sách và outbox mất mục đó; để yên thì thông báo mất "when the hold ended" (trong vòng 0,4 giây sau hạn) và mục thành `delete (due)`: nó ở lại vì trên trang fixture không ai đăng nhập để gửi.
- "11" (R75): thông báo "Đã xóa Tã ướt" bị "Đã sửa Bú trái · 12 phút" thay khi chưa hết 5 giây, và lệnh xóa của nó đã là `delete (due)`.
- "12" và "13" (R72): "Đã sửa Bú trái · 20 phút"; "Hoàn tác" đưa dòng về "Bú trái · 12 phút" bằng một `update` nữa.
- "14" (R77): "Đã xóa Ngủ · N phút (đang chạy)" không có nút; mục cuối của outbox là `delete` không có hạn giữ.

```json
{
 "390x844 lavender": {
  "0 Nhật ký": {
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "empty",
   "faults": "ok"
  },
  "1 Ghi bù": {
   "title": "Thêm bản ghi",
   "length": "Chưa chọn",
   "times": "the same minute, end at this minute",
   "alert": "none",
   "buttons": "[Lưu] 332x56",
   "panel": "none",
   "faults": "ok"
  },
  "2 Lưu, no length": {
   "title": "Thêm bản ghi",
   "length": "Chưa chọn",
   "times": "the same minute, end at this minute",
   "alert": "Chọn bé bú bao lâu trước khi lưu (22.5 high)",
   "buttons": "[Lưu] 332x56",
   "panel": "none",
   "faults": "ok",
   "outbox": "empty"
  },
  "2b the same for Ngủ": {
   "title": "Thêm bản ghi",
   "length": "Chưa chọn",
   "times": "the same minute, end at this minute",
   "alert": "Chọn bé ngủ bao lâu trước khi lưu (22.5 high)",
   "buttons": "[Lưu] 332x56",
   "panel": "none",
   "faults": "ok"
  },
  "3 15p": {
   "title": "Thêm bản ghi",
   "length": "15 phút",
   "times": "15 minutes apart, end at this minute",
   "alert": "none",
   "buttons": "[Lưu] 332x56",
   "panel": "none",
   "faults": "ok"
  },
  "4 Lưu": {
   "toast": "\"Đã ghi Bú trái · 15 phút lúc HH:mm\" [Hoàn tác]",
   "toastBox": "358x59, ok",
   "list": "Bú trái · 15 phút | Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert",
   "pill": "1 mục chờ đồng bộ"
  },
  "5 Hoàn tác of the new log": {
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert, delete",
   "pill": "2 mục chờ đồng bộ"
  },
  "6 Xóa bản ghi": {
   "title": "Bản ghi",
   "length": "none",
   "times": "1 field",
   "alert": "none",
   "buttons": "[Lưu] 332x56 [Xóa bản ghi] 332x50",
   "panel": "300x186: Xóa bản ghi này? [Xóa] 264x50 [Giữ lại] 264x50",
   "faults": "ok"
  },
  "7 Giữ lại": {
   "title": "Bản ghi",
   "length": "none",
   "times": "1 field",
   "alert": "none",
   "buttons": "[Lưu] 332x56 [Xóa bản ghi] 332x50",
   "panel": "none",
   "faults": "ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert, delete"
  },
  "8 Xóa": {
   "toast": "\"Đã xóa Bình 90 ml sữa công thức\" [Hoàn tác]",
   "toastBox": "358x59, ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt",
   "outbox": "insert, delete, delete (held)",
   "pill": "3 mục chờ đồng bộ"
  },
  "9 Hoàn tác of the delete": {
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert, delete",
   "pill": "2 mục chờ đồng bộ"
  },
  "10 Xóa, left alone": {
   "toastWent": "when the hold ended",
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt",
   "outbox": "insert, delete, delete (due)",
   "pill": "3 mục chờ đồng bộ"
  },
  "11 replaced": {
   "first": "\"Đã xóa Tã ướt\" [Hoàn tác]",
   "letGo": "under 5 s after Xóa",
   "toast": "\"Đã sửa Bú trái · 12 phút\" [Hoàn tác]",
   "toastBox": "297.7x58, ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút",
   "outbox": "insert, delete, delete (due), delete (due), update",
   "pill": "5 mục chờ đồng bộ"
  },
  "12 a change": {
   "toast": "\"Đã sửa Bú trái · 20 phút\" [Hoàn tác]",
   "toastBox": "300.2x58, ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 20 phút",
   "outbox": "insert, delete, delete (due), delete (due), update, update",
   "pill": "6 mục chờ đồng bộ"
  },
  "13 Hoàn tác of the change": {
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút",
   "outbox": "insert, delete, delete (due), delete (due), update, update, update",
   "pill": "7 mục chờ đồng bộ"
  },
  "14 Xóa of a running timer": {
   "toast": "\"Đã xóa Ngủ · N phút (đang chạy)\", no button",
   "toastBox": "36.5 high, ok",
   "list": "Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút",
   "outbox": "insert, delete, delete (due), delete (due), update, update, update, delete",
   "pill": "8 mục chờ đồng bộ"
  }
 },
 "375x812 lavender": {
  "0 Nhật ký": {
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "empty",
   "faults": "ok"
  },
  "1 Ghi bù": {
   "title": "Thêm bản ghi",
   "length": "Chưa chọn",
   "times": "the same minute, end at this minute",
   "alert": "none",
   "buttons": "[Lưu] 317x56",
   "panel": "none",
   "faults": "ok"
  },
  "2 Lưu, no length": {
   "title": "Thêm bản ghi",
   "length": "Chưa chọn",
   "times": "the same minute, end at this minute",
   "alert": "Chọn bé bú bao lâu trước khi lưu (22.5 high)",
   "buttons": "[Lưu] 317x56",
   "panel": "none",
   "faults": "ok",
   "outbox": "empty"
  },
  "2b the same for Ngủ": {
   "title": "Thêm bản ghi",
   "length": "Chưa chọn",
   "times": "the same minute, end at this minute",
   "alert": "Chọn bé ngủ bao lâu trước khi lưu (22.5 high)",
   "buttons": "[Lưu] 317x56",
   "panel": "none",
   "faults": "ok"
  },
  "3 15p": {
   "title": "Thêm bản ghi",
   "length": "15 phút",
   "times": "15 minutes apart, end at this minute",
   "alert": "none",
   "buttons": "[Lưu] 317x56",
   "panel": "none",
   "faults": "ok"
  },
  "4 Lưu": {
   "toast": "\"Đã ghi Bú trái · 15 phút lúc HH:mm\" [Hoàn tác]",
   "toastBox": "343x59, ok",
   "list": "Bú trái · 15 phút | Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert",
   "pill": "1 mục chờ đồng bộ"
  },
  "5 Hoàn tác of the new log": {
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert, delete",
   "pill": "2 mục chờ đồng bộ"
  },
  "6 Xóa bản ghi": {
   "title": "Bản ghi",
   "length": "none",
   "times": "1 field",
   "alert": "none",
   "buttons": "[Lưu] 317x56 [Xóa bản ghi] 317x50",
   "panel": "300x186: Xóa bản ghi này? [Xóa] 264x50 [Giữ lại] 264x50",
   "faults": "ok"
  },
  "7 Giữ lại": {
   "title": "Bản ghi",
   "length": "none",
   "times": "1 field",
   "alert": "none",
   "buttons": "[Lưu] 317x56 [Xóa bản ghi] 317x50",
   "panel": "none",
   "faults": "ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert, delete"
  },
  "8 Xóa": {
   "toast": "\"Đã xóa Bình 90 ml sữa công thức\" [Hoàn tác]",
   "toastBox": "343x59, ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt",
   "outbox": "insert, delete, delete (held)",
   "pill": "3 mục chờ đồng bộ"
  },
  "9 Hoàn tác of the delete": {
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt | Bình 90 ml sữa công thức",
   "outbox": "insert, delete",
   "pill": "2 mục chờ đồng bộ"
  },
  "10 Xóa, left alone": {
   "toastWent": "when the hold ended",
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút | Tã ướt",
   "outbox": "insert, delete, delete (due)",
   "pill": "3 mục chờ đồng bộ"
  },
  "11 replaced": {
   "first": "\"Đã xóa Tã ướt\" [Hoàn tác]",
   "letGo": "under 5 s after Xóa",
   "toast": "\"Đã sửa Bú trái · 12 phút\" [Hoàn tác]",
   "toastBox": "297.7x58, ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút",
   "outbox": "insert, delete, delete (due), delete (due), update",
   "pill": "5 mục chờ đồng bộ"
  },
  "12 a change": {
   "toast": "\"Đã sửa Bú trái · 20 phút\" [Hoàn tác]",
   "toastBox": "300.2x58, ok",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 20 phút",
   "outbox": "insert, delete, delete (due), delete (due), update, update",
   "pill": "6 mục chờ đồng bộ"
  },
  "13 Hoàn tác of the change": {
   "toast": "no toast",
   "toastBox": "none",
   "list": "Ngủ · N phút (đang chạy) | Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút",
   "outbox": "insert, delete, delete (due), delete (due), update, update, update",
   "pill": "7 mục chờ đồng bộ"
  },
  "14 Xóa of a running timer": {
   "toast": "\"Đã xóa Ngủ · N phút (đang chạy)\", no button",
   "toastBox": "36.5 high, ok",
   "list": "Ghi chú · Bé cười nhiều khi được ba bế đi dạo quanh sân vào buổi chiều nay | Bú trái · 12 phút",
   "outbox": "insert, delete, delete (due), delete (due), update, update, update, delete",
   "pill": "8 mục chờ đồng bộ"
  }
 }
}
```

- [x] **Step 4: Bảy theme**

Kết quả khi thực thi: `?v=themes&run=1`: bảy khung 390×844, bảy khóa (`390x844 light`, `rose`, `peach`, `lavender`, `sea`, `dark`, `night`), giá trị của cả bảy giống giá trị của `390x844 lavender` trong khối Expected của Step 3 (14,7 giây). `?v=themes&run=1&size=375x812`: bảy khung 375×812, bảy khóa `375x812 …`, cả bảy giống `375x812 lavender` (14,6 giây). Tab ở phía trước trong cả hai lần.

Mở `http://localhost:3917/fixture-f?v=themes&run=1` (bảy khung 390×844, mỗi khung một theme), chờ cả bảy khung hiện Nhật ký, chạy lại `kb_block js 1`. Rồi làm lại với `&size=375x812`.

Expected: lần đầu, bảy khóa `390x844 light`, `390x844 rose`, `390x844 peach`, `390x844 lavender`, `390x844 sea`, `390x844 dark`, `390x844 night`, và giá trị của cả bảy giống giá trị của `390x844 lavender` trong khối Expected của Step 3. Lần hai, bảy khóa `375x812 …`, cả bảy giống `375x812 lavender`.

- [x] **Step 5: Nhãn "Dừng"**

Kết quả khi thực thi: `?v=frames&of=home&run=1&theme=lavender`: `kb_block js 2` cho kết quả 966 ký tự, giống từng ký tự với khối Expected `json 2` (0 chỗ lệch); không có `DOES NOT FIT`; ở cả hai nơi và hai cỡ nút "Ngủ" ghi "Dừng" đậm 700, có vòng viền, đọc lên "Dừng ngủ". `?v=themes&of=home&run=1`: bảy khóa `390x844 light` tới `390x844 night`, giá trị của cả bảy giống `390x844 lavender`.

Mở `http://localhost:3917/fixture-f?v=frames&of=home&run=1&theme=lavender` (Hôm nay, với giấc ngủ đang chạy), chạy `kb_block js 2`. Nó đọc năm nút của hàng "Bấm giờ", bấm nút cộng của thanh tab, rồi đọc năm nút của khối "Bấm giờ" trong bảng: nhãn, độ đậm của chữ, có vòng viền hay không, `aria-label`, cỡ nút; `DOES NOT FIT` xuất hiện khi nhãn tràn khỏi nút hoặc xuống dòng.

```js
// Run on /fixture-f?v=frames&of=home&run=1 (or ?v=themes&of=home&run=1). In
// every frame it reads the "Bấm giờ" row of Hôm nay while a sleep timer
// runs, opens the "+" sheet and reads the same row there (R71).
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const walk = async (frame) => {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    const title = () => [...doc.querySelectorAll("main h2")].find((h) => h.textContent === "Bấm giờ");
    for (let i = 0; i < 100 && !title(); i += 1) await sleep(50);
    await sleep(300);
    const box = (el) => el.getBoundingClientRect();
    // The five timer buttons of a block, as drawn: label, weight, ring, what is read out.
    const tiles = (grid) =>
      [...grid.querySelectorAll("button")].map((button) => {
        const label = button.lastElementChild;
        const range = doc.createRange();
        range.selectNodeContents(label);
        const t = range.getBoundingClientRect();
        const b = box(button);
        const fits = t.left >= b.left - 0.5 && t.right <= b.right + 0.5 && range.getClientRects().length === 1;
        return `${label.textContent} ${win.getComputedStyle(label).fontWeight}${button.firstElementChild.className.includes("ring-[3px]") ? " ring" : ""} "${button.getAttribute("aria-label")}" ${r1(b.width)}x${r1(b.height)}${fits ? "" : " DOES NOT FIT"}`;
      });
    const home = tiles(title().closest("section").querySelector(".grid"));
    [...doc.querySelectorAll("nav button")].find((b) => b.getAttribute("aria-label")?.startsWith("Ghi"))?.click();
    for (let i = 0; i < 60 && !doc.querySelector("dialog[open]"); i += 1) await sleep(50);
    await sleep(400);
    const dialog = doc.querySelector("dialog[open]");
    const block = dialog && [...dialog.querySelectorAll("h3")].find((h) => h.textContent === "Bấm giờ");
    const plus = block ? tiles(block.closest("section").querySelector(".grid")) : ["the + sheet did not open"];
    return [`${win.innerWidth}x${win.innerHeight} ${doc.documentElement.dataset.theme}`, { home, plus, sideways: doc.documentElement.scrollWidth > win.innerWidth ? "SIDEWAYS SCROLL" : "none" }];
  };
  const rows = await Promise.all([...document.querySelectorAll("iframe")].map(walk));
  return JSON.stringify(Object.fromEntries(rows), null, 1);
})()
```

Expected: đúng chuỗi dưới đây (lấy bằng `kb_block json 2`): ở cả hai nơi và cả hai cỡ, nút "Ngủ" ghi "Dừng", đậm 700, có vòng viền, đọc lên là "Dừng ngủ"; bốn nút kia giữ tên, đậm 500; không có `DOES NOT FIT`.

```json
{
 "390x844 lavender": {
  "home": [
   "Bú trái 500 \"Bú trái\" 68.4x78",
   "Bú phải 500 \"Bú phải, nên bú\" 68.4x78",
   "Dừng 700 ring \"Dừng ngủ\" 68.4x78",
   "Hút sữa 500 \"Hút sữa\" 68.4x78",
   "Nằm sấp 500 \"Nằm sấp\" 68.4x78"
  ],
  "plus": [
   "Bú trái 500 \"Bú trái\" 63.2x80",
   "Bú phải 500 \"Bú phải, nên bú\" 63.2x80",
   "Dừng 700 ring \"Dừng ngủ\" 63.2x80",
   "Hút sữa 500 \"Hút sữa\" 63.2x80",
   "Nằm sấp 500 \"Nằm sấp\" 63.2x80"
  ],
  "sideways": "none"
 },
 "375x812 lavender": {
  "home": [
   "Bú trái 500 \"Bú trái\" 65.4x78",
   "Bú phải 500 \"Bú phải, nên bú\" 65.4x78",
   "Dừng 700 ring \"Dừng ngủ\" 65.4x78",
   "Hút sữa 500 \"Hút sữa\" 65.4x78",
   "Nằm sấp 500 \"Nằm sấp\" 65.4x78"
  ],
  "plus": [
   "Bú trái 500 \"Bú trái\" 60.2x80",
   "Bú phải 500 \"Bú phải, nên bú\" 60.2x80",
   "Dừng 700 ring \"Dừng ngủ\" 60.2x80",
   "Hút sữa 500 \"Hút sữa\" 60.2x80",
   "Nằm sấp 500 \"Nằm sấp\" 60.2x80"
  ],
  "sideways": "none"
 }
}
```

Rồi mở `http://localhost:3917/fixture-f?v=themes&of=home&run=1` và chạy lại `kb_block js 2`.
Expected: bảy khóa `390x844 light` tới `390x844 night`, giá trị của cả bảy giống giá trị của `390x844 lavender` ở trên.

- [x] **Step 6: Nhìn bằng mắt**

Kết quả khi thực thi: phần fixture (Claude in Chrome, cổng 3917; trước khi chụp đã chạy `kb_block js 3`: `56 fixture entries removed; 0 left; 0 other entries untouched`; đã xóa `nextjs-portal`; bấm bằng script trong từng khung): cả năm hàng của bảng đúng như cột "Phải thấy". Hàng một tới bốn ở cả hai khung 390 và 375 px, theme Oải hương: sau "Ghi bù" rồi "Lưu", phiếu "Thêm bản ghi" ghi "Chưa chọn" đậm 700, không chip thời lượng nào sáng, câu đỏ "Chọn bé bú bao lâu trước khi lưu" một dòng, cách nút "Lưu" 8 px; sau "15p": chip sáng, "15 phút", câu đỏ mất, hai ô 16:25 và 16:40; mở dòng "Bình 90 ml…" rồi "Xóa bản ghi": phiếu mờ sau lớp tối, bảng 300×186 ở giữa với "Xóa" đỏ ở trên và "Giữ lại" ở dưới, mỗi nút cao 50 px; sau "Xóa": phiếu đóng, còn bốn dòng, thông báo "Đã xóa Bình 90 ml sữa công thức" kèm "Hoàn tác" nằm trên thanh tab 12 px, chữ xuống hai dòng, viên chờ đồng bộ ghi "1 mục chờ đồng bộ". Hàng năm trên `?v=themes&run=1` (khung 390×844): ở Tối bảng hỏi và thông báo đọc rõ, nút "Xóa" đỏ tươi; ở Ban đêm chữ hổ phách đọc được, nút "Xóa" đỏ sẫm, khác "Giữ lại" bằng màu nền, như plan đã tả; ở cả hai theme "Giữ lại" đóng bảng mà phiếu còn mở. Tiêu điểm: khi chỉ một khung mở bảng (khung Tối, mở lại sau "Giữ lại") tiêu điểm nằm ở "Giữ lại"; khi hai khung cùng mở bảng thì chỉ khung mở sau còn giữ tiêu điểm (cả trang chứa các khung chỉ có một tiêu điểm: chuyện của trang fixture, không phải của app). Hai lần công cụ chặn chuỗi trả về của script đọc bảng hỏi; đã đọc lại bằng số và cờ đúng/sai. Phần "xem trang thật": ĐÃ XEM. Chrome đang đăng nhập app thật ở `http://localhost:3000` (dev server của chính thư mục repo này, bật sau khi đã dừng cổng 3917 và xóa trang fixture; cửa sổ máy bàn rộng 2845 px, theme Tối; không phải cỡ điện thoại, không có service worker điều khiển trang). Nhật ký → "Ghi bù": phiếu "Thêm bản ghi" mở với "Chưa chọn" (đậm 700), hai ô giờ cùng một phút, không có câu nhắc, đáy phiếu chỉ có nút "Lưu". Đóng bằng nút Đóng: không có bảng "Bỏ thay đổi?", không thông báo, số dòng của Nhật ký trước và sau bằng nhau, không có viên chờ đồng bộ. Chỉ bấm "Ghi bù" và nút Đóng; không bấm "Lưu", không mở phiếu của bản ghi thật nào, không bấm "Xóa bản ghi", "Xóa" hay "Dừng". Console của tab đó: không dòng nào khớp `Không gửi được dữ liệu chờ đồng bộ`, không lỗi nào. Tám ảnh nằm ở thư mục ghi chú của nhóm phiên: `moc-f6-1-ghi-bu-luu-cau-nhac-390-va-375.png`, `moc-f6-2-chon-15p-390-va-375.png`, `moc-f6-3-bang-hoi-xoa-390-va-375.png`, `moc-f6-4-thong-bao-da-xoa-390-va-375.png`, `moc-f6-5-bang-hoi-xoa-toi-390.png`, `moc-f6-6-thong-bao-da-xoa-toi-390.png`, `moc-f6-7-bang-hoi-xoa-ban-dem-390.png`, `moc-f6-8-thong-bao-da-xoa-ban-dem-390.png`.

Trước khi chụp, dọn các mục mà Step 3–5 để lại: mở `?v=history`, chạy `kb_block js 3` (khối ở Step 7), rồi mới mở trang để chụp; nếu không, viên chờ đồng bộ đếm từ 8 và bốn trong năm dòng mang dấu chờ. Trên `?v=frames&run=1&theme=lavender` (xóa `nextjs-portal` nếu nó che), đưa hai khung tới từng trạng thái bằng cách bấm trong khung, chụp ảnh và so với cột "Phải thấy":

| Trạng thái | Phải thấy |
| --- | --- |
| "Ghi bù", rồi "Lưu" | Phiếu "Thêm bản ghi"; dòng giữa hai nút −/+ ghi "Chưa chọn" chữ đậm; không chip nào sáng; câu đỏ "Chọn bé bú bao lâu trước khi lưu" nằm ngay trên nút "Lưu", một dòng, ở cả 390 và 375 px |
| Bấm "15p" | Chip "15p" sáng; "15 phút"; câu đỏ mất; ô "Bắt đầu" sớm hơn ô "Kết thúc" 15 phút |
| Mở dòng "Bình 90 ml…", "Xóa bản ghi" | Phiếu mờ đi sau một lớp tối; bảng trắng ở giữa: "Xóa bản ghi này?", nút đỏ "Xóa" ở trên, nút "Giữ lại" ở dưới |
| "Xóa" | Phiếu đóng; dòng "Bình 90 ml…" mất; thông báo "Đã xóa Bình 90 ml sữa công thức" với "Hoàn tác" nằm trên thanh tab; viên chờ đồng bộ cạnh tiêu đề đếm 1 |
| Theme `dark` và `night` (`?v=themes&run=1`), hai trạng thái bảng hỏi và thông báo | Chữ của bảng và của thông báo đọc rõ; nút "Xóa" đỏ phân biệt được với "Giữ lại" |

Đã thấy lúc viết plan (theme Oải hương, hai khung): phiếu sau khi bấm "Lưu" có "Chưa chọn" và câu đỏ một dòng ngay trên "Lưu"; bảng hỏi đúng như bảng trên, tiêu điểm nằm ở "Giữ lại"; sau "Xóa" danh sách còn bốn dòng và thông báo xuống hai dòng chữ ("Đã xóa Bình 90 ml sữa công / thức") trong viên bo tròn, như các thông báo dài đang có. Ở theme Tối (một khung 390 px): bảng hỏi và thông báo đọc rõ, nút "Xóa" đỏ tươi. Ở Ban đêm: chữ của bảng màu hổ phách đọc được; nút "Xóa" là đỏ sẫm với chữ hổ phách, khác nút "Giữ lại" bằng màu nền chứ không nổi như ở các theme khác, cùng kiểu với nút "Bỏ thay đổi" của bảng đang có.

Xem trang thật, chỉ xem (§3.4). Việc này cần mã của nhánh chạy trên nguồn mà Chrome đang đăng nhập app thật: một dev server của chính thư mục repo này ở cổng đó (lần kiểm của mốc E là `http://localhost:3000`); trang đã triển khai chưa có mã của mốc F. Ở đó mở Nhật ký → "Ghi bù".
Expected (not run here): phiếu "Thêm bản ghi" mở với "Chưa chọn". Đóng phiếu bằng nút Đóng. Không bấm "Lưu", không mở phiếu của một bản ghi thật, không bấm "Xóa bản ghi", "Xóa" hay "Dừng". Rồi đọc console của tab đó với mẫu `Không gửi được dữ liệu chờ đồng bộ`.
Expected (not run here): không có dòng nào (đây là lần đầu `outboxRunner` chạy với một phiên đăng nhập thật). Nếu trình duyệt chưa đăng nhập, hoặc không có dev server ở cổng đó, thì ghi lại là chưa xem.

Chưa nhìn được trên trình duyệt, để người dùng xem trên iPhone (Bước 45): Safari và app cài ra màn hình chính; bàn phím iOS khi bảng hỏi mở; thông báo khi app bị đưa xuống nền rồi quay lại (mục 9 của Bước 45); lần gửi thật của lệnh xóa sau 5 giây và việc máy khác thấy dòng mất (mục 8).

- [x] **Step 7: Dọn**

Kết quả khi thực thi: `kb_block js 3` trên `?v=history` (cổng 3917), sau lượt chụp ảnh: `4 fixture entries removed; 0 left; 0 other entries untouched`; cơ sở dữ liệu `be-yeu` của nguồn đó còn nguyên, không bị xóa. Dev server cổng 3917 đã dừng, rồi dev server cổng 3000 (cho phần "xem trang thật" của Step 6) cũng đã dừng; tab của Chrome đã đóng; hai cổng trống. Đã xóa `app/fixture-f`, `.next/dev/types` và thư mục tạm `public/kb-f6` (xóa một lần trước khi bật cổng 3000, và chạy lại đúng lệnh của bước này sau khi dừng cổng 3000); tsc sạch; lệnh cuối không in gì (`git status --short` chỉ còn sáu file plan F1–F6, `??`).

Mở `http://localhost:3917/fixture-f?v=history` và chạy `kb_block js 3`.

```js
// Run on /fixture-f?v=history, on the origin the fixture ran on. Takes the
// fixture's own entries out of that origin's outbox, and nothing else: the
// database itself, and any entry of a real user, are left alone.
await (async () => {
  const { db } = window.kb;
  const ours = (entry) => String(entry.userId).startsWith("fixture-user-");
  const removed = await db.outbox.filter(ours).delete();
  return `${removed} fixture entries removed; ${await db.outbox.filter(ours).count()} left; ${await db.outbox.count()} other entries untouched`;
})()
```

Expected: câu trả lời có `0 left`. Con số đầu là số mục thử còn lại lúc đó (lúc viết plan: 16 sau một lần chạy `js 1` trên hai khung, mỗi khung để lại 8 mục; 42 sau một lần trên bảy khung đã được chụp ảnh ở hai khung). Con số thứ ba khác 0 nghĩa là nguồn này có mục của một người dùng thật: chúng không bị đụng.

Rồi dừng dev server, đóng tab, và:

Run: `rm -rf app/fixture-f .next/dev/types && bun run typecheck && git status --short | grep -v "^?? docs/blueprint/plans/"`
Expected: `tsc --noEmit` không in lỗi; lệnh cuối không in gì (thư mục tạm dưới `public/`, nếu đã tạo, cũng phải được xóa trước).

---

### Task 2: Bước 45 của danh sách kiểm trên máy (spec R90; test T21)

**Files:**

- Modify: `docs/device-checklist.md`

**Interfaces:**

- Consumes: các bước M1, M3–M9 của spec §7.2; các điểm plan B và plan C4 để lại cho plan cuối.
- Produces: "Bước 45".

- [x] **Step 1: Thêm Bước 45 (patch 1)**

Kết quả khi thực thi: patch lấy bằng `kb_block diff 1`, `git apply` áp sạch vào cuối `docs/device-checklist.md`; không bước cũ nào bị sửa.

Lấy bằng `kb_block diff 1 | git apply --verbose`. Patch chỉ thêm vào cuối tệp: một đoạn mở đầu nêu các tên và chỗ đã đổi mà các bước cũ còn ghi, mười mục (mục 1–8 là M1, M3, M4, M5, M6, M7, M8, M9; mục 9 và 10 xem Spec Deviations), dòng "Kết quả: Chờ người dùng." và bảng ba máy. Không bước cũ nào bị sửa.

```diff
diff --git a/docs/device-checklist.md b/docs/device-checklist.md
index 56ac0ac..da970ae 100644
--- a/docs/device-checklist.md
+++ b/docs/device-checklist.md
@@ -833 +833,24 @@ Kết quả: Chờ người dùng.
 | iPhone 17 Pro |     |         |         |
+
+## Bước 45 — Đánh giá UX lần 2 (spec 2026-12-24)
+
+Từ bản này tab thứ tư tên là "Chăm sóc" (trước là "Tiện ích") và màn "Phân loại triệu chứng" tên là "Kiểm tra triệu chứng"; Khẩn cấp, Đợt ốm, Bệnh thường gặp và Báo cáo cho bác sĩ nằm ở tab Chăm sóc, không còn ở Lớn lên. Đồng hồ đang chạy ghi dạng "5p 07s" (trước là "5:07"), dòng dưới nó ghi "{tên} bấm lúc HH:mm", và ô đồng hồ trên thanh tab ghi tên việc (trước là chữ "Hôm nay"). Viên "mục chờ đồng bộ" nằm ở đầu trang, cạnh tiêu đề. Trên Hôm nay, "Quên dừng?" và "Quên bấm?" là một nút chữ cạnh tiêu đề "Bấm giờ"; hai nút "Quên dừng? Chọn số phút" và "Bé bú xong rồi, ghi sau" không còn. Các bước ở trên còn ghi tên và chỗ cũ. Các mục 1 tới 4 và 8 tới 10 có ghi dữ liệu thật: làm xong thì xóa các bản ghi thử. Không bấm gọi 115 ở mục 7.
+
+1. Ghi thuốc với tên "Hapacol". Kỳ vọng: công tắc "Thuốc hạ sốt" tự bật, dưới nó có dòng "Tự bật theo tên thuốc.". Ghi lần hai trong vòng 4 giờ. Kỳ vọng: câu cảnh báo hiện ngay trên nút "Lưu". Dọn: xóa hai bản ghi thử.
+2. Mở app đã cài ra màn hình chính, lúc bé đang ngủ (hoặc bấm "Bé ngủ"). Kỳ vọng: không cuộn mà thấy đủ hàng "Bấm giờ" và hàng "Ghi nhanh" cùng nhãn của chúng; ô "Ngủ" ở hàng "Bấm giờ" ghi "Dừng", chữ đậm; thanh giờ và pin vẫn lấy màu trời. Nếu nhãn bị thanh tab che thì ghi lại máy nào (ở trạng thái "Trễ cữ bú", có hai nút bú và dòng "Lần trước", hoặc khi hai đồng hồ cùng chạy, nhãn bị che trên máy rộng 390/393 px là đã biết, không tính). Lần mở đầu tiên sau khi cập nhật có thể còn hiện tranh cũ; đóng hẳn app rồi mở lại.
+3. Bấm giờ một đồng hồ rồi sang tab khác. Kỳ vọng: thẻ ghi dạng "5p 07s", ô trên thanh tab ghi cùng dạng và tên việc; sau 1 giờ ghi dạng "1g 05p". Bấm nút cộng. Kỳ vọng: trong bảng, ô của đồng hồ đang chạy cũng ghi "Dừng".
+4. Ghi một việc bất kỳ trên Hôm nay. Kỳ vọng: các nút không nhảy chỗ khi viên "mục chờ đồng bộ" hiện rồi mất.
+5. Tab thứ tư. Kỳ vọng: tên "Chăm sóc". Vào Khẩn cấp từ nút điện thoại của Hôm nay rồi bấm quay lại. Kỳ vọng: về Hôm nay. Vào Khẩn cấp từ tab Chăm sóc rồi bấm quay lại. Kỳ vọng: về Chăm sóc. Lớn lên không còn mục "Khi bé ốm".
+6. Chăm sóc → Kiểm tra triệu chứng: ở Hô hấp bấm "Không có, sang Tiêu hóa"; chọn một dấu hiệu ở Tiêu hóa; bấm "Xem kết quả luôn". Kỳ vọng: kết quả có dòng "Chưa hỏi: …" và nút "Trả lời nốt". Bấm "Sửa câu trả lời". Kỳ vọng: lựa chọn còn nguyên.
+7. Chọn một dấu hiệu đỏ (ví dụ "Bé thở rên, hoặc có lúc ngừng thở") rồi xem kết quả. Kỳ vọng: nút "Gọi cấp cứu 115" nằm ngay trong thẻ kết luận và trên thanh đáy. Không bấm gọi.
+8. Nhật ký → "Ghi bù". Kỳ vọng: dòng thời lượng ghi "Chưa chọn"; bấm "Lưu" thì không lưu, hiện "Chọn bé bú bao lâu trước khi lưu". Chọn "15p" → "Lưu". Kỳ vọng: bản ghi kết thúc lúc bấm, dài 15 phút, có thông báo "Đã ghi …" kèm "Hoàn tác". Đây là lần lưu thật đầu tiên của phiếu này có thông báo. Mở bản ghi đó, bấm + một lần, "Lưu". Kỳ vọng: thông báo "Đã sửa Bú trái · 16 phút" kèm "Hoàn tác"; bấm "Hoàn tác": dòng về lại 15 phút. Mở lại, bấm "Xóa bản ghi". Kỳ vọng: bảng "Xóa bản ghi này?" với "Xóa" và "Giữ lại"; bấm "Giữ lại": không mất gì. Bấm "Xóa bản ghi" → "Xóa". Kỳ vọng: dòng mất ngay, thông báo "Đã xóa …" kèm "Hoàn tác"; bấm "Hoàn tác": dòng hiện lại, cả khi đang bật chế độ máy bay. Xóa lần nữa và chờ 5 giây. Kỳ vọng: thông báo tự đóng sau khoảng 5 giây, viên "mục chờ đồng bộ" mất sau đó, máy khác không còn thấy bản ghi. Đây là lần xóa thật đầu tiên đi qua lệnh xóa có giữ.
+9. Ghi một bản ghi thử nữa bằng "Ghi bù", xóa nó, rồi về màn hình chính của iPhone ngay, chờ 10 giây, mở lại app. Kỳ vọng: không còn thông báo "Hoàn tác"; dòng đã mất; viên "mục chờ đồng bộ" mất sau vài giây. Nếu thông báo còn đó và bấm "Hoàn tác" thì phải ra "Không hoàn tác được: bản ghi đã xóa". Phần này chưa kiểm được trên máy tính.
+10. Bấm giờ "Nằm sấp", mở nó trong Nhật ký, "Xóa bản ghi" → "Xóa". Kỳ vọng: thông báo "Đã xóa Nằm sấp · … (đang chạy)" không có "Hoàn tác".
+
+Kết quả: Chờ người dùng.
+
+| Máy           | iOS | Kết quả | Ghi chú |
+| ------------- | --- | ------- | ------- |
+| iPhone 11     |     |         |         |
+| iPhone 16     |     |         |         |
+| iPhone 17 Pro |     |         |         |
```

- [x] **Step 2: Soát (T21), rồi commit**

Kết quả khi thực thi: `1`; `10`; `1`; hai dòng `trước là "Tiện ích"` và `màn "Phân loại triệu chứng" tên là "Kiểm tra triệu chứng"`; ` 1 file changed, 23 insertions(+)`. Đã đọc lại mười mục so với spec §7.2: mục 1–8 mang đủ các kỳ vọng của M1, M3, M4, M5, M6, M7, M8, M9 theo thứ tự đó; mục 9 và 10 là hai mục thêm ghi ở Spec Deviations. Đã commit `docs(checklist): step 45, UX lần 2 on a phone`; rồi `25`; `0`.

Run: `awk '/^## Bước 45/{on=1} on' docs/device-checklist.md > "${TMPDIR:-/tmp}/kb-step45.md"; grep -c "^## Bước 45" docs/device-checklist.md; grep -c "^[0-9]*\. " "${TMPDIR:-/tmp}/kb-step45.md"; grep -c "^Kết quả: Chờ người dùng\.$" "${TMPDIR:-/tmp}/kb-step45.md"; grep -o 'trước là "Tiện ích"\|màn "Phân loại triệu chứng" tên là "Kiểm tra triệu chứng"' "${TMPDIR:-/tmp}/kb-step45.md"; git diff --stat | tail -1`
Expected: `1`; `10`; `1`; hai dòng `trước là "Tiện ích"` và `màn "Phân loại triệu chứng" tên là "Kiểm tra triệu chứng"`; ` 1 file changed, 23 insertions(+)`.

Đọc lại mười mục so với M1, M3–M9 của spec §7.2: mỗi bước M có một mục mang đủ các "kỳ vọng" của nó.

```bash
git add docs/device-checklist.md
git commit -m "docs(checklist): step 45, UX lần 2 on a phone" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

Run: `git log --oneline 7dc67ee..HEAD | wc -l && git status --short | grep -v "^?? docs/blueprint/plans/" | wc -l`
Expected: `25`; `0`.

---

### Task 3: Câu hỏi trước khi lên `main` (§3.4)

**Files:**

- Không sửa mã. Ghi kết quả vào sáu file plan bằng script.

**Interfaces:**

- Consumes: nhánh đã qua Task 1 và Task 2 (25 commit trên `7dc67ee`).
- Produces: câu trả lời của người dùng về việc gộp.

- [x] **Step 1: Dừng lại, hỏi người dùng**

Kết quả khi thực thi: ngày 2026-12-25 đã gửi người dùng ba ảnh của Step 6 (phiếu sau "Lưu" với "Chưa chọn" và câu nhắc; bảng "Xóa bản ghi này?"; thông báo "Đã xóa …" kèm "Hoàn tác"; mỗi ảnh hai khung 390 và 375 px, theme Oải hương) và hỏi một lần hai câu của bước này, kèm M9 và Bước 45, chín điều (a)–(i), danh sách chưa nhìn được trên trình duyệt, kết quả của phần "xem trang thật" (đã xem, ở bề rộng máy bàn) và ghi chú về `outboxRunner`. Hai câu hỏi: "Gộp nhánh feat/kim-bun-ux-lan-2 vào main và push không?" và "Có commit sáu file plan F1 tới F6 (đã ghi kết quả) cùng lúc không?". Kiểm lại ở 25 commit (`c0a22df`) ngay trước khi hỏi: tsc sạch, Test Files 257 passed (257), Tests 2852 passed (2852), build `exit 0`. Người dùng trả lời cùng ngày: "Gộp, push, kèm plan" (đồng ý cả hai). Theo đó làm đúng ba việc: commit sáu file plan F1–F6 (đã ghi kết quả) vào nhánh `feat/kim-bun-ux-lan-2`; rồi đưa `main` lên đầu nhánh (`git fetch . HEAD:main`, fast-forward, không đổi nhánh đang mở) và push `main`. Hai việc sau làm ngay sau commit tài liệu này, nên kết quả của chúng (và trạng thái triển khai của Vercel) không ghi được vào chính commit này. M1 và M3–M9 (mười mục của Bước 45) chờ người dùng trên iPhone sau khi triển khai; trang thật ở cỡ điện thoại, Safari và app cài ra màn hình chính vẫn chưa ai xem.

Không gộp, không push trước khi hỏi. Gửi người dùng các ảnh chụp của Step 6 (phiếu sau "Lưu" với câu nhắc; bảng hỏi; thông báo "Đã xóa …"; mỗi ảnh hai khung 390 và 375 px), rồi hỏi, một lần:

1. Gộp nhánh `feat/kim-bun-ux-lan-2` vào `main` và push không (push là triển khai).
2. Có commit sáu file plan F1–F6 (đã ghi kết quả) cùng lúc không.

Kèm theo, để họ biết trước khi trả lời:

- M9, bước họ sẽ làm trên iPhone sau khi triển khai (đóng hẳn app rồi mở lại một lần để nhận bản mới), và Bước 45 có đủ mười mục. M9: Nhật ký → "Ghi bù" → chọn "15p" → "Lưu": bản ghi kết thúc lúc bấm, dài 15 phút, có thông báo kèm "Hoàn tác". Xóa bản ghi đó: có bảng "Xóa bản ghi này?", thông báo "Đã xóa …", bấm "Hoàn tác" thì dòng hiện lại; xóa lần nữa và chờ 5 giây để dọn. Đây là lần đầu một lệnh xóa có giữ được gửi lên máy chủ thật.
- Chín điều thấy khi viết plan, chưa ai quyết khác đi: (a) sau khi "15p" đã lùi giờ bắt đầu, bấm − thì giờ bắt đầu đứng yên và giờ kết thúc lùi lại, còn bấm + thì giờ bắt đầu lùi tiếp (đúng chữ của R70); (b) câu "Chọn bé bú bao lâu trước khi lưu" mất ngay khi đã chọn thời lượng, không đợi lần bấm "Lưu" sau; (c) bấm "Lưu" trên phiếu "Bản ghi" mà không đổi gì vẫn hiện "Đã sửa …", và sửa một đồng hồ còn đang chạy thì câu là "Đã sửa Ngủ · 45 phút (đang chạy)"; (d) "Hoàn tác" của "Đã ghi …" xóa ngay, không có 5 giây giữ; chỉ nút "Xóa bản ghi" mới có; (e) thông báo dài xuống hai dòng trong viên bo tròn, và khoảng 0,3 giây đầu nó nằm dưới lớp phiếu đang đóng; (f) nếu máy đang gửi dở một mục khác bị lỗi mạng, lệnh xóa hết hạn giữ chờ tới lần thử kế (tối đa 30 giây) mới được gửi; (g) chạm vào vùng tối quanh bảng "Xóa bản ghi này?" cũng là "Giữ lại"; (h) nếu sửa giờ bắt đầu của một bản ghi lùi ra ngoài mọi danh sách đang tải (ví dụ hơn 7 ngày), "Hoàn tác" của lần sửa đó có thể trả lời "bản ghi không còn nữa" dù bản ghi còn (đúng chữ của R85; suy ra từ mã, chưa thử); (i) việc thông báo "Đã xóa …" tự đóng khi app quay lại từ nền chưa có test và chưa kiểm được trên máy tính: chỉ có mục 9 của Bước 45.
- Những gì chưa nhìn được trên trình duyệt (danh sách cuối Step 6), và kết quả của phần "xem trang thật" nếu đã làm.
- Vòng chạy flush của `OutboxSync` đã được chuyển sang `lib/data/outboxRunner.ts` (plan F4, Task 2): đây là phần mã gửi mọi lần ghi của app, không chỉ lệnh xóa; test của nó xanh, nhưng lần chạy thật đầu tiên là sau khi triển khai.

Nếu họ đồng ý gộp: đưa `main` lên đầu nhánh mà không đổi nhánh đang mở (`git fetch . HEAD:main`, chỉ chạy được khi là fast-forward), rồi `git push origin main`; sau đó xem trạng thái triển khai của Vercel (`gh api repos/<chủ>/<repo>/commits/<sha>/status`). Nếu họ đồng ý commit tài liệu: commit sáu file plan vào nhánh trước khi đưa `main` lên, với thông điệp `docs: UX lần 2, plans F1 to F6 of milestone F with their check results`.

Expected: câu trả lời của người dùng được ghi lại vào file plan này (bằng script), và chỉ làm đúng những việc họ đồng ý.
