# Kim Bun — Ăn dặm, plan B2b: "Bát gần đây", món từng phản ứng, kiểm cuối và phép đo T22 Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 1)

**Status:** implemented 2026-12-30

**Goal:** Sau plan này phiếu Ăn dặm có hàng "Bát gần đây" (bấm một bát là chọn lại đúng các món của nó), món từng phản ứng có "!" trên nền đỏ nhạt và một dòng nhắc ngày phản ứng khi được chọn. Ba plan B1, B2a, B2b được kiểm cuối: kiểu sạch, mọi test xanh, build thoát 0, phiếu chạy thật trên một trang fixture từ nút cộng tới toast "Hoàn tác", và phép đo T22 có số.

**Architecture:** `recentBowls` trong `lib/rules/meal.ts` rút tối đa bốn bát khác nhau từ danh sách log của R18; `reactedDays` trong `lib/rules/weaningHistory.ts` đổi phản ứng gần nhất của mỗi món thành ngày "dd/mm". `FoodChooser` nhận thêm ba prop tùy chọn (`bowls`, `onBowl`, `reacted`) và vẫn không giữ state; `MealSheet` tính các giá trị đó từ danh sách nó đã đọc ở plan B2a. Kiểm cuối dùng một trang fixture tạm, không commit: màn Hôm nay thật cho một em bé giả 212 ngày tuổi, bộ nhớ đệm điền sẵn, không đọc gì từ server; phép đo T22 chạy trên bản build production của trang đó.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-b`, làm tiếp ngay sau plan B2a trên cùng nhánh.

**Các plan của mốc B** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh):

| Plan | Nội dung | File |
| --- | --- | --- |
| B1 | Khóa bữa không đọc được và dấu "; "; công tắc xem thử; luật của một bát; phiếu Ăn dặm bản mỏng | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b1.md` |
| B2a | Hai truy vấn của R18 và R28; sổ món và tập ăn; nhãn "mới", thứ tự chip, `fresh` | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2a.md` |
| B2b | "Bát gần đây"; món từng phản ứng; kiểm cuối của B1, B2a, B2b và phép đo T22 | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md` |
| B3 | Món của nhà (R17, R39, R40, R111, R115, R120) | chưa viết |
| B4 | Sáu ô ở Hôm nay, Ăn dặm trong nhóm "Ghi nhanh" của bảng nút cộng, dòng của Nhật ký, "Bản ghi" sửa được món (R30, R31, R42–R45, R121); luật thuần của R50, R51 (T16); phần còn lại của T15, T19, T32 | chưa viết |

## How to Execute This Plan

1. Read the spec named above, then this header. The spec says what the software must do; this plan says in what order, in which files, and how each piece is proven.
2. Work the tasks in order, one at a time, ticking each step's box as you finish it. A finished task is a commit point; commit only if the project's instructions or the user ask for commits.
3. In each task, write the tests first: one test per row of the Cases table, with the row's number in the test's name, through the seams the task names. Guard rows (G) must pass against the code as it is. Every other new test must fail before you implement: a test that passes before the code exists is not testing its case. Then implement: satisfy the cases, the task's Interfaces and Notes, and the Global Constraints, and build nothing the task does not ask for. Where a task gives code, use it.
4. Run every `Run:` line and compare it with `Expected:`. When they differ, find out why before changing anything. If your code is wrong, fix the code. A line marked `not run here` is the planner's prediction and may itself be what is wrong (rule 5). Never weaken a case, a test or an Expected line to turn a step green.
5. If the plan is wrong — a path or function that is not there, a case that contradicts the spec or another case, two instructions that conflict — go by the spec where it settles the point, and if the fix stays inside the task and changes nothing a user or caller could observe, make it and add a line to the Execution Log. For anything else, stop and ask, quoting what the plan says and what you found.
6. After the last task, go down the Requirement Coverage table and name, for each requirement and test case, the test that proved it and its result. Then set **Status** to `implemented YYYY-MM-DD` (and the spec's Status too, once every plan for that spec is implemented) and report: what was built, each Execution Log line, every behaviour you had to decide because no case, note or spec line settled it, and anything you could not verify.

## Global Constraints

Chép nguyên văn mục 5 của spec:

### 5.1 Dữ liệu và ghi

- Một migration: `supabase/migrations/20261230000100_weaning.sql`, kèm `supabase/tests/020_weaning.test.sql` và `lib/supabase/types.ts` sinh lại (`bun run db:types`). Không đổi RLS của bảng đã có. Không thêm thư viện.
- Áp migration lên database thật (`bunx supabase db push --linked`) là việc của người dùng (M1) và phải xong trước khi mốc B lên `main`. Người dùng đã chạy ngày 2026-12-30.
- Mọi lần ghi `logs` đi qua outbox (`enqueueLogChange`) như hôm nay.
- Log đã có không bị ghi lại hay đổi dạng.
- Trang Hôm nay, trang Nhật ký và trang Chiều cao không dùng danh sách log ăn dặm của cả đời bé (R18); một phiếu mở trên các trang đó chỉ dùng nó trong lúc phiếu đang mở.
- Repo là công khai: tài liệu và mã commit không chứa đường dẫn của máy và không chứa dữ liệu thật của gia đình.

### 5.2 Nội dung

- Mỗi dòng nội dung trong `content/foods.vi.json` và `content/weaning.vi.json`, và mỗi câu sửa trong `content/nutrition.vi.json` (R125), phải được đối chiếu với nguồn trước khi commit (R24). Dòng nào nguồn không nói như vậy thì dừng và hỏi người dùng, không tự sửa câu.
- App không ghi câu thống kê so sánh bé với trẻ khác, không ghi gam, calo, phần trăm.

### 5.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7). `{…}` là chỗ điền.
- Vùng bấm tối thiểu 44 px. Ở bề rộng 375 px và 390 px: không chữ nào trong nút, nhãn, ô hoặc chip bị cắt hay đè lên nhau, không có thanh cuộn ngang của trang. Hàng chip của R33 và của R36 cuộn ngang là chủ ý.
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét từ `lib/ui/icons.ts`; icon màu qua `ArtIcon`. Chữ đạt tương phản 4,5:1 ở cả 7 theme. Trên nền 10% của `cat-solids` chỉ có chữ màu `ink` và `muted`.
- Không trạng thái nào chỉ phân biệt bằng màu (theme Ban đêm một màu): món đã chọn có "✓", món từng phản ứng có "!", ô nhóm thiếu có viền đứt, ngày thiếu trong bảng tuần là vòng rỗng.
- Mọi phần tử bấm được là `<button>` hoặc `<a>` có tên đọc được; trạng thái chọn có `aria-pressed`.
- Chạy được trên iOS 16.3 (browserslist `safari 16`). Không thêm chuyển động mới.
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 5.4 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`). Component có test bằng `renderToStaticMarkup` như các tệp `*.test.tsx` hiện có.
- Mốc làm việc gọi bằng chữ A–F (§7.9); M1–M8 là các bước kiểm thủ công (§9.2). Hết mỗi mốc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0. Mỗi mốc để app ở trạng thái dùng được và không nối tới trang chưa có.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.
- Đẩy lên `main` là triển khai: mỗi lần đẩy cần lời đồng ý của người dùng.

### 5.5 Chỗ bản vẽ khác spec

1. Mỗi hàng nhóm chứa mọi món của nhóm (bản vẽ vẽ bốn, năm món) (R33).
2. Phiếu Ăn dặm không có nút "Thêm phản ứng sau ăn" (khung "1A · Cuộn xuống"); phản ứng ghi theo R57.
3. Câu kết luận chỉ nêu nhóm thiếu, không kèm "Thêm một thìa dầu ăn là đủ" (R35, R92).
4. Bảng tuần và hai hàng thói quen ghi "Đủ 4 nhóm" và "… trên {c} ngày có ghi" (bản vẽ: "Bữa đủ 4 nhóm", "5 trên 7 ngày").
5. Trang Ăn dặm có hai dòng lối vào (bản vẽ có thêm "Nhóm dễ dị ứng").
6. "Nhóm dễ dị ứng" có 9 dòng và hiện đủ (bản vẽ: 8 nhóm, có "Xem cả 8 nhóm").
7. "Tuần này nên thử" nêu lý do theo nhóm (bản vẽ: "Giàu sắt").
8. Trang đọc trước dùng các dòng của R23, dòng "Mốc phát triển" và câu đếm ngày của R76 (bản vẽ: bốn dấu hiệu khác, "Mốc 6 tháng · Đã đạt 5 trên 11 mốc", "Còn 12 ngày nữa Bun tròn 6 tháng").
9. Thẻ Ăn dặm của Lớn lên ghi "Hôm nay {n} bữa" và "{a}/{c} ngày" (R84).
10. Phiếu phản ứng có bảy dấu hiệu, có "Lúc nào?", và đầu phiếu dùng tranh của loại `reaction` (bản vẽ: năm dấu hiệu, không có "Lúc nào?", hình cái bát).
11. Dòng "Cần chú ý" ghi "3 ngày ăn gần nhất chưa có · nên mỗi ngày" (bản vẽ: "2 ngày qua chưa có").
12. Màu cam là token `cat-solids` của R25 (bản vẽ: `#b0520c`).
13. Màn "Món của nhà" có chín chip chất dễ dị ứng theo thứ tự R21 (bản vẽ: sáu chip, thứ tự khác).

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- Tên mỗi test mới bắt đầu bằng `B2b G…` hoặc `B2b C…`.
- `U`, `CŨ`, `LẠ`, `NOW` như ở plan B1; `BỮA1`, `PƯ1`, `PƯ2` và hình dạng của một "log" như ở plan B2a (`PƯ1`: `reaction`, 2026-12-21T02:00:00.000Z, món trứng, dấu hiệu `rash`; `PƯ2`: `reaction`, 2026-12-27T02:00:00.000Z, món trứng và sữa chua, dấu hiệu `hives`, `vomit`, ghi chú "Sau 20 phút").
- Plan này chưa có món của nhà (plan B3): các bát chỉ gồm món danh mục.
- Plan này không đụng database và không chạy lệnh `supabase` nào.
- **Các khối mã của Task 3.** Lấy một khối ra khỏi tệp này bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), không gõ lại: `kb_block tsx 1` là trang fixture; `kb_block js 1` đọc outbox; `kb_block js 2` là script đo; `kb_block js 3` dọn.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md
}
mkdir -p app/fixture-b && kb_block tsx 1 > app/fixture-b/page.tsx
```

- **Trình duyệt.** Theo luật của người dùng, dùng Claude in Chrome, trong một tab mới; thử lại một lần nếu lần đầu báo chưa nối, rồi hỏi người dùng trước khi dùng khung Browser của app. Trang fixture không cần đăng nhập và chạy ở cổng riêng 3917, không phải cổng mà Chrome đang đăng nhập app thật: mỗi cổng là một nguồn, có IndexedDB riêng. Không xóa cơ sở dữ liệu `be-yeu` của trình duyệt để dọn; chỉ dùng `kb_block js 3`. Ba đoạn `js` bắt đầu bằng `await (async () => {`: dán thẳng vào công cụ chạy JavaScript của trình duyệt. Giữ tab của trang fixture ở phía trước trong lúc đo: Chrome làm chậm hẹn giờ ở tab bị che.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — "Bát gần đây" | Phiếu có hàng "Bát gần đây"; bấm một bát là chọn lại đúng các món của bát đó | R36; T12 |
| 2 — Món từng phản ứng | Món từng phản ứng có "!" trên nền đỏ nhạt; chọn nó thì có dòng nhắc ngày phản ứng | R37; R34 (món từng phản ứng); T11 (dòng "từng gây phản ứng") |
| 3 — Kiểm cuối của B1, B2a và B2b | Kiểu sạch, mọi test xanh, build thoát 0; phiếu chạy thật trên trang fixture từ nút cộng tới toast; phép đo T22 có số | T22; A4; §5.4 |
| Not in this plan |  | R17, R39, R40, R111, R115, R120 và phần món của nhà của R36: plan B3. R30, R31, R42–R45, R121, T15: plan B4. T20: mốc F. Mọi R, T, M còn lại: plan B1, B2a hoặc mốc C–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| T22: đo "theo cách đo của spec 2026-12-26" | Plan tự định cách đo: trên bản build production, trang fixture, một script đo quãng dài nhất mà luồng chính không nhận được một message (`MessageChannel`) trong lúc bấm và 600 ms sau đó (1,5 giây với hai lần "Lưu"); trang fixture nối bộ nhớ đệm của nó với persister của app, để lần chép xuống máy sau mỗi thay đổi cũng nằm trong phép đo; bốn lượt | Spec 2026-12-26 chỉ ghi kết quả (dòng 108–112 của nó), không ghi script hay API đã dùng, và không có plan nào của nó trong repo | gap filled — assistant |
| T22: "một lần bấm nút ghi nhanh ở Hôm nay" | Lần "Lưu" của phiếu Tắm mở từ hàng "Ghi nhanh": đó là lần ghi qua outbox trên Hôm nay, thứ đặt một dòng vào danh sách 3000 dòng. Script còn ghi lần bấm ô "Tắm", lần bấm nút cộng và lần mở phiếu Ăn dặm, chỉ để biết | Spec không nêu ô nào; chỉ bấm ô thì chưa ghi gì, nên không đo được điều A4 lo | gap filled — assistant |
| T22: không đạt thì chuyển danh sách sang khóa `["weaning", bé]` | Trước hết tìm nguyên nhân; nếu do mã của mốc B thì sửa và đo lại, nếu do danh sách nằm dưới `["logs", bé]` hoặc do lần chép bộ nhớ đệm thì dừng và báo người dùng; việc đổi khóa không nằm trong plan này | Đổi khóa là một thay đổi có test riêng, cần plan riêng | assistant; người dùng quyết khi việc đó xảy ra |
| R37 không nêu thứ tự khi nhiều món từng phản ứng cùng được chọn | Theo thứ tự hàng nhóm, rồi thứ tự chip trong hàng; dòng nhắc cùng cỡ chữ với dòng kết luận (13/18, đậm) | Cùng thứ tự mắt người đọc các chip | gap filled — assistant |
| R36 không nêu thứ tự tên các món trong nhãn của một bát | Theo thứ tự `items` của bữa (thứ tự nhóm, rồi thứ tự danh mục) | Cùng thứ tự với chữ của bữa trong Nhật ký | gap filled — assistant |

## Contracts with Other Plans

**Consumes, từ plan B1 và B2a:**

- `lib/rules/logDetails.ts`: `foodKey`, `mealDetails`. `lib/rules/describeLog.ts`: `type LogLike`.
- `lib/rules/meal.ts`: `type FoodChoice`, `catalogueChoices`.
- `lib/rules/weaningHistory.ts`: `latestReactions`, `type LatestReaction`.
- `lib/data/weaning.ts`: `weaningLogsKey`, `firstSolidsKey` (trang fixture), và danh sách mà `MealSheet` đã đọc.
- `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`; seam `@/lib/data/weaning` của `components/weaning/mealsheet.test.tsx`.

**Produces, cho plan B3, B4 và các mốc C–E:**

- `lib/rules/meal.ts`: `type Bowl`, `recentBowls`.
- `lib/rules/weaningHistory.ts`: `reactedDays`.
- `FoodChooser` nhận thêm các prop tùy chọn `bowls`, `onBowl`, `reacted`.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: "Bát gần đây"

**Files:**

- Modify: `lib/rules/meal.ts`, `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`
- Test: `lib/rules/meal.test.ts`, `components/weaning/foodchooser.test.tsx`, `components/weaning/mealsheet.test.tsx`

**Interfaces:**

- Consumes: `mealDetails`, `foodKey`, `type FoodChoice`, `type LogLike`.
- Produces:

```ts
// lib/rules/meal.ts
export type Bowl = { keys: string[]; label: string };
// Up to 4 different bowls of the meals with foods, newest first; only bowls whose every food is among `choices`.
export function recentBowls(logs: readonly LogLike[], choices: readonly FoodChoice[]): Bowl[];

// components/weaning/FoodChooser.tsx: two more props, optional.
bowls?: readonly Bowl[];
onBowl?: (keys: readonly string[]) => void;
```

**Test seams:** như Task 3 của plan B2a: `components/weaning/mealsheet.test.tsx` đã có seam `@/lib/data/weaning`, và `FoodChooser`, `Sheet` được ghi lại props mà vẫn được vẽ.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `FoodChooser` không có `bowls`; rồi `bowls` rỗng | vẽ | không có chữ "Bát gần đây" | R36 |
| C1 | năm bữa có món lúc 02:00Z các ngày 21, 22, 23, 24, 25/12/2026, mỗi bữa một món, lần lượt chao, bot_gao, com_nat, khoai_lang, khoai_tay; đưa vào theo thứ tự ngày 23, 21, 25, 22, 24; `choices` là `catalogueChoices()` | `recentBowls` | bốn bát, `label` theo thứ tự: "Khoai tây", "Khoai lang", "Cơm nát", "Bột gạo" | R36; T12 |
| C2 | ba bữa theo giờ tăng dần: `[chao, thit_lon]`, `[bi_do]`, `[thit_lon, chao]` | `recentBowls` | hai bát: tập {chao, thit_lon} đứng đầu (ở chỗ của bữa mới hơn), rồi {bi_do} | R36 (khác nhau khi tập khóa khác nhau) |
| C3 | một bữa có `{ id: "mon_da_bo" }`; một bữa có món của nhà (`own` là `U`) không nằm trong `choices` | `recentBowls` | không bát nào | R36, R120; T12 |
| C4 | năm bữa của C1 và một bữa mới nhất, ngày 26/12/2026, có `items` là `[{ id: "mon_da_bo" }]` | `recentBowls` | bốn bát y như C1 | R36 (bát có món không còn bị bỏ qua, không tính vào bốn) |
| C5 | danh sách chỉ có bữa kiểu cũ, `PƯ1`, một log `bottle`, một bữa `LẠ` | `recentBowls` | không bát nào | R36 |
| C6 | một bữa có `items` là `[{ id: "chao" }, { id: "thit_lon" }, { id: "bi_do" }]` | `recentBowls` | một bát: `keys` là `["id chao", "id thit_lon", "id bi_do"]`, `label` là "Cháo · thịt lợn · bí đỏ" | R36 |
| C7 | `FoodChooser` với hai `bowls` | vẽ | nhãn "Bát gần đây" đứng sau khối kết luận và trước tên nhóm "Tinh bột"; một `role="group" aria-label="Bát gần đây"` có hai nút ghi đúng hai `label`; hàng đó có `overflow-x-auto` và không có `flex-wrap`; nút có `min-h-11`, `shrink-0`, `whitespace-nowrap` | R32, R36; T12 |
| C8 | `FoodChooser` với bát của C6; `onBowl` là hàm theo dõi | bấm nút của bát | `onBowl` được gọi một lần với `["id chao", "id thit_lon", "id bi_do"]` | R36 |
| C9 | `MealSheet`: `state.logs.data` có bữa của C6; đang chọn "id ngo" | vẽ; rồi gọi `onBowl` mà `FoodChooser` nhận được, với `keys` của bát | `FoodChooser` nhận `bowls` gồm đúng một bát có `label` "Cháo · thịt lợn · bí đỏ"; sau khi gọi, `selected` là đúng ba khóa của bát (không còn "id ngo") và `present` là `["starch", "protein", "veg"]` | R36; T12 |
| C10 | `MealSheet`: danh sách chưa tải | vẽ | `FoodChooser` nhận `bowls` là một mảng rỗng; không có chữ "Bát gần đây" | R123; T12 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/meal.test.ts components/weaning`
Expected: G1 xanh; C1–C10 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm `recentBowls` và hàng "Bát gần đây"**

Notes:

- `recentBowls` tự xếp các bữa theo `started_at` giảm dần: thứ tự của danh sách không được bảo đảm. Hai bát là một khi tập khóa của chúng bằng nhau, bất kể thứ tự món.
- `label`: tên các món viết thường (`toLocaleLowerCase("vi")`), theo thứ tự `items` của bữa, nối bằng " · ", viết hoa chữ đầu.
- Nút của bát là một hành động, không phải một trạng thái: không có `aria-pressed`. Hàng cuộn ngang như các hàng chip, tràn tới mép phiếu.
- `MealSheet` đưa `recentBowls(danh sách, catalogueChoices())` khi danh sách đã tải, tính trong `useMemo` theo `logs.data` (xem ghi chú về T22 ở Task 3 của plan B2a); bấm một bát thay hẳn `selected`.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Món từng phản ứng

**Files:**

- Modify: `lib/rules/weaningHistory.ts`, `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`
- Test: `lib/rules/weaningHistory.test.ts`, `components/weaning/foodchooser.test.tsx`, `components/weaning/mealsheet.test.tsx`

**Interfaces:**

- Consumes: plan B2a `latestReactions`; `formatDayShort` (`lib/rules/days.ts:46`), `vnDateString`.
- Produces:

```ts
// lib/rules/weaningHistory.ts
// By foodKey: the Vietnam day of the latest reaction, as "dd/mm".
export function reactedDays(latest: ReadonlyMap<string, LatestReaction>): Map<string, string>;

// components/weaning/FoodChooser.tsx: one more prop, optional.
reacted?: ReadonlyMap<string, string>; // foodKey → "dd/mm" of the latest reaction
```

**Test seams:** như Task 3 của plan B2a: `components/weaning/mealsheet.test.tsx` đã có seam `@/lib/data/weaning`, và `FoodChooser`, `Sheet` được ghi lại props mà vẫn được vẽ.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | `latestReactions([PƯ1, PƯ2])` | `reactedDays` | "id trung" là "27/12"; "id sua_chua" là "27/12" | R37 |
| C2 | một phản ứng lúc 2026-12-26T17:30:00.000Z (00:30 ngày 27 giờ Việt Nam) | `reactedDays` | "27/12" | R37 (ngày theo giờ Việt Nam) |
| C3 | `FoodChooser` với `reacted` có "id trung" là "27/12"; "id trung" chưa được chọn | vẽ | nút ghi "! Trứng", có `bg-danger-soft` và `text-danger-ink`, `aria-pressed="false"`; không có dòng "từng gây phản ứng" | R34; T10 |
| C4 | như C3, "id trung" đang được chọn | vẽ | nút ghi "✓ Trứng" với `bg-ink` và `text-bg`, không có "!"; dưới dòng kết luận có `<p` với `text-danger` ghi "Trứng từng gây phản ứng ngày 27/12." | R34, R37; T11 |
| C5 | `reacted` có "id trung" và "id sua_chua"; cả hai đang được chọn | vẽ | hai dòng theo thứ tự: "Trứng từng gây phản ứng ngày 27/12." rồi "Sữa chua từng gây phản ứng ngày 27/12." | R37 |
| C6 | `MealSheet`: `state.logs.data` là `[BỮA1, PƯ1, PƯ2]`; chọn "id trung" | vẽ lại | `FoodChooser` nhận `reacted` có "id trung" là "27/12" và "id sua_chua" là "27/12"; có dòng "Trứng từng gây phản ứng ngày 27/12." | R37; T11 |
| C7 | `MealSheet`: danh sách chưa tải | vẽ | `FoodChooser` nhận `reacted` là một Map rỗng; không nút nào bắt đầu bằng "! " | R123 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/weaningHistory.test.ts components/weaning`
Expected: C1–C7 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm `reactedDays`, kiểu chip và dòng nhắc**

Notes:

- Ngày là `formatDayShort(vnDateString(new Date(at)))`. `MealSheet` tính `reacted` trong `useMemo` theo `logs.data`.
- Dòng nhắc dùng tên món như trên chip (viết hoa chữ đầu), cỡ chữ như dòng kết luận (13/18, đậm), màu `danger`.
- Một món từng phản ứng mà đang được chọn trông như mọi chip đang chọn: "!" chỉ có khi chưa chọn (R34). Trạng thái không chỉ phân biệt bằng màu: có "!" và có dòng chữ.
- Nhãn "mới" của plan B2a và "!" của task này độc lập: một món có thể mang cả hai.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Kiểm cuối của B1, B2a và B2b; phép đo T22

**Files:**

- Create rồi xóa, không commit: `app/fixture-b/page.tsx`

- [x] **Step 1: Kiểu và test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3072.

- [x] **Step 2: Đặt trang fixture**

Lấy trang bằng `kb_block tsx 1` (lệnh ở phần ghi chú), không gõ lại.

```tsx
"use client";

// Temporary page for the final check of plans B1, B2a and B2b. Never committed.
// The real Hôm nay screen (or Cài đặt with ?v=settings) for a made-up baby, inside what AuthGate gives a page.
// ?age=<days>: the baby's age (default 212: the phase is open by age; 111: closed, for the try-out switch)
// ?logs=<n>: how many meals with foods the whole-life list holds (default 6; the measurement uses 3000)
// ?first=<days>: how many days ago the first meal was (default 30: outside the learning days; 3: inside them)
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { persistQueryClientSubscribe } from "@tanstack/react-query-persist-client";
import { useEffect, useState } from "react";
import { ActionChrome } from "@/components/actions/ActionChrome";
import { ChromeVisibilityProvider } from "@/components/actions/ChromeVisibility";
import { QuickActionsProvider } from "@/components/actions/QuickActions";
import { HomeScreen } from "@/components/home/HomeScreen";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { SyncBarProvider } from "@/components/sync/SyncSlot";
import { localDb } from "@/lib/data/localDb";
import { logsKey } from "@/lib/data/logs";
import { createDexiePersister } from "@/lib/data/persister";
import { firstSolidsKey, weaningLogsKey } from "@/lib/data/weaning";
import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";

const DAY = 86_400_000;
const BOWLS = [["chao", "thit_lon", "bi_do", "dau_an"], ["chao", "ca", "rau_ngot"], ["bot_gao", "trung"], ["khoai_lang", "thit_ga", "ca_rot", "dau_me"]];

// Nothing is read from a server: the page's own QueryClient holds made-up rows and never fetches
// (`enabled: false`, and what a hook enables itself stays fresh). Writes go to this origin's own
// IndexedDB outbox and stay there: nobody is signed in, so the flush sends nothing.
function make(q: URLSearchParams) {
  const userId = "fixture-user-b";
  const age = Number(q.get("age") ?? "212");
  const baby = { id: "fixture-baby-b", family_id: "fixture-family-b", name: "Bun", dob: new Date(Date.now() - age * DAY).toISOString().slice(0, 10), feed_interval_min: 180 } as unknown as Baby;
  const member = { user_id: userId, family_id: baby.family_id, role: "owner", display_name: "Mẹ" } as unknown as FamilyMember;
  const minute = Math.floor(Date.now() / 60_000) * 60_000;
  const row = (id: string, type: string, at: number, details: object) => {
    const iso = new Date(at).toISOString();
    return { id, baby_id: baby.id, type, started_at: iso, ended_at: iso, details, note: null, created_by: userId, created_at: iso, updated_at: iso } as unknown as LogRow;
  };
  const recent = [
    // A meal with a key this build does not know: "Bản ghi" must lock it (R124).
    row("fixture-odd", "solids", minute - 60 * 60_000, { items: [{ id: "chao", grams: 20 }], amount: "some" }),
    row("fixture-diaper", "diaper", minute - 120 * 60_000, { wet: true, dirty: false }),
    row("fixture-bottle", "bottle", minute - 180 * 60_000, { ml: 90, milk: "formula" }),
  ];
  const meals = Array.from({ length: Number(q.get("logs") ?? "6") }, (_, i) =>
    row(`fixture-meal-${i}`, "solids", minute - (i + 1) * 8 * 3_600_000, { items: BOWLS[i % BOWLS.length].map((id) => ({ id })), amount: "some" }),
  );
  const reaction = row("fixture-reaction", "reaction", minute - 3 * DAY, { foods: [{ id: "trung" }], signs: ["rash"] });
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false, staleTime: Infinity } } });
  client.setQueryData(logsKey(baby.id), recent);
  client.setQueryData(weaningLogsKey(baby.id), [...meals, reaction]);
  client.setQueryData(firstSolidsKey(baby.id), new Date(minute - Number(q.get("first") ?? "30") * DAY).toISOString());
  client.setQueryData(["members", baby.family_id], [member]);
  // As in the app: every change of the cache is copied to this origin's IndexedDB a second later.
  persistQueryClientSubscribe({ queryClient: client, persister: createDexiePersister(), buster: "fixture-b", dehydrateOptions: { shouldDehydrateQuery: (query) => query.state.data !== undefined } });
  // For the scripts: the local database of this origin, and whose entries are this page's.
  (window as unknown as { kb: unknown }).kb = { db: localDb(), userId };
  return { baby, member, userId, client };
}

export default function Page() {
  // Made in the browser only: the page reads its address and the clock.
  const [made, setMade] = useState<(ReturnType<typeof make> & { settings: boolean }) | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setMade({ ...make(q), settings: q.get("v") === "settings" });
  }, []);
  if (!made) return null;
  const View = made.settings ? SettingsScreen : HomeScreen;
  return (
    <QueryClientProvider client={made.client}>
      <QuickActionsProvider baby={made.baby} member={made.member} userId={made.userId}>
        <ChromeVisibilityProvider>
          <SyncBarProvider userId={made.userId}>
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
```

Run: `wc -l < app/fixture-b/page.tsx && bun run typecheck`
Expected (not run here): `84`; `tsc --noEmit` không in lỗi. Lúc viết plan, trang này đã qua `tsc` trên một bản sao của `main` @ `6d7d23a` với hai khóa `weaningLogsKey`, `firstSolidsKey` viết thẳng ra, vì `lib/data/weaning.ts` chưa có.

- [x] **Step 3: Build có trang fixture và chạy bản production ở cổng 3917**

Run: `bun run build > "${TMPDIR:-/tmp}/kb-b2-build.log" 2>&1; echo "exit $?"; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-b2-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-b2-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-b && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-b`
Expected (not run here): `exit 0`; `200`. Đặt `TMPDIR` là thư mục nháp của phiên, không ghi vào `/tmp`.

- [x] **Step 4: Đi thử trên trình duyệt**

Mở `http://localhost:3917/fixture-b` trong một tab mới. Làm các bước 1–8 trong 10 phút kể từ lúc tải trang; quá thì tải lại, vì truy vấn bữa đầu tiên hết "tươi" sau 10 phút và sẽ hỏi server. Mọi kết quả dưới đây là dự đoán (not run here). Bước 7 dùng script đọc outbox này (`kb_block js 1`):

```js
await (async () => {
  const { db, userId } = window.kb;
  const mine = await db.outbox.where("userId").equals(userId).toArray();
  return JSON.stringify(mine.map((entry) => [entry.op, entry.row && entry.row.type, entry.row && entry.row.details]));
})()
```

1. Trang hiện Hôm nay của "Bun", có hàng "Ghi nhanh"; "Gần đây" có một dòng "Bản ghi không hợp lệ".
2. Bấm dòng "Bản ghi không hợp lệ". Kỳ vọng: phiếu "Bản ghi" có ô giờ, ô "Ghi chú", nút "Lưu" và "Xóa bản ghi"; không có ô "Món", "Món mới" hay "Phản ứng (nếu có)". Đóng phiếu, không lưu.
3. Bấm nút có `aria-label="Ghi lại"`, rồi "Ăn dặm" trong nhóm "Khác". Kỳ vọng: phiếu có tiêu đề "Ăn dặm" và dòng "Chưa chọn món nào."; hàng "Bát gần đây" có bốn bát, bát đầu ghi "Cháo · thịt lợn · bí đỏ · dầu ăn"; hàng "Tinh bột" bắt đầu bằng "Cháo", "Bột gạo", "Khoai lang"; chip "Ngô" có "mới", chip "Cháo" không có; hàng "Đạm" có chip "! Trứng".
4. Bấm chip "! Trứng". Kỳ vọng: chip thành "✓ Trứng" và có dòng "Trứng từng gây phản ứng ngày dd/mm.", với dd/mm là ngày cách hôm nay 3 ngày. Bấm chip đó lần nữa để bỏ chọn.
5. Bấm bát đầu. Kỳ vọng: cả bốn ô nhóm có "✓", dòng "Đủ 4 nhóm.".
6. Bấm chip "✓ Dầu ăn". Kỳ vọng: ô "Chất béo" thành viền đứt, dòng "Thiếu chất béo.".
7. Bấm chip "Ngô", rồi "Lưu". Kỳ vọng: phiếu đóng; toast ghi "Đã ghi Ăn dặm · cháo, ngô, thịt lợn, bí đỏ · vừa lúc HH:mm" kèm nút "Hoàn tác"; "Gần đây" có dòng "Ăn dặm · cháo, ngô, thịt lợn, bí đỏ · vừa". Rồi chạy `kb_block js 1`. Kỳ vọng: đúng một mục, `["insert","solids",{"items":[{"id":"chao"},{"id":"ngo","fresh":true},{"id":"thit_lon"},{"id":"bi_do"}],"amount":"some"}]`.
8. Mở lại phiếu Ăn dặm, bấm chip "Cháo", "Lưu", rồi bấm "Hoàn tác" ngay khi toast hiện. Kỳ vọng: dòng "Ăn dặm · cháo · vừa" hiện rồi mất khỏi "Gần đây".
9. Mở `http://localhost:3917/fixture-b?first=3`, mở phiếu Ăn dặm, bấm chip "Cháo". Kỳ vọng: dòng "Đang tập ăn, chưa chấm thiếu.".
10. Mở `http://localhost:3917/fixture-b?v=settings&age=111`. Kỳ vọng: nhóm "Ứng dụng" có dòng "Xem thử Ăn dặm trên máy này", công tắc đang tắt. Bấm nút "Ghi lại", rồi "Ăn dặm". Kỳ vọng: phiếu cũ, có ô "Món". Đóng phiếu.
11. Bật công tắc, rồi bấm "Ghi lại", "Ăn dặm". Kỳ vọng: phiếu mới, có hàng "Tinh bột". Đóng phiếu, rồi tắt công tắc.

Ghi vào Execution Log bước nào khác kỳ vọng và khác ra sao; nếu chỗ khác là do mã sai thì sửa mã, không sửa kỳ vọng.

- [x] **Step 5: Đo T22**

Mở `http://localhost:3917/fixture-b?logs=3000` trong tab đó, giữ tab ở phía trước, chờ trang hiện xong, rồi chạy `kb_block js 2`.

```js
await (async () => {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  // A visible button by the start of its text; a leading "✓ " or "! " is left out.
  const button = (text, root = document) =>
    [...root.querySelectorAll("button")].find((b) => b.offsetParent !== null && b.textContent.trim().replace(/^[✓!] /, "").startsWith(text));
  // The sheet in front: the last dialog that is open.
  const sheet = () => [...document.querySelectorAll("dialog[open]")].at(-1);
  // The longest stretch, in ms, the main thread could not take a message while `act` ran and for `wait` ms after.
  async function stall(act, wait = 600) {
    const channel = new MessageChannel();
    let last = performance.now();
    let worst = 0;
    let on = true;
    channel.port1.onmessage = () => {
      const now = performance.now();
      worst = Math.max(worst, now - last);
      last = now;
      if (on) channel.port2.postMessage(0);
    };
    channel.port2.postMessage(0);
    await sleep(100);
    worst = 0;
    act();
    await sleep(wait);
    on = false;
    return Math.round(worst * 10) / 10;
  }
  const press = (text, root, wait) => {
    const found = button(text, root);
    if (!found) throw new Error(`no button "${text}"`);
    return stall(() => found.click(), wait);
  };
  const runs = [];
  for (let run = 0; run < 4; run += 1) {
    const tile = await press("Tắm");
    // The two saves are watched for 1.5 s: the cache is copied to IndexedDB a second after a change.
    const tileSave = await press("Lưu", sheet(), 1500);
    await sleep(400);
    const plus = await stall(() => document.querySelector('button[aria-label="Ghi lại"]').click());
    const open = await press("Ăn dặm", sheet());
    const chip = await press("Ngô", sheet());
    const save = await press("Lưu", sheet(), 1500);
    await sleep(400);
    runs.push({ tile, tileSave, plus, open, chip, save });
  }
  return JSON.stringify(runs);
})()
```

Script chạy bốn lượt, mỗi lượt: bấm ô "Tắm" (`tile`), bấm "Lưu" của phiếu Tắm (`tileSave`), bấm nút cộng (`plus`), mở phiếu Ăn dặm (`open`), bấm chip "Ngô" (`chip`), bấm "Lưu" (`save`). Mỗi số là quãng dài nhất, tính bằng ms, mà luồng chính không nhận được một message trong lúc bấm và trong 600 ms sau đó; với hai lần "Lưu" là 1,5 giây, để gồm cả lần chép bộ nhớ đệm xuống máy.

Expected (not run here): một mảng JSON bốn phần tử; trong cả bốn lượt `tileSave`, `chip` và `save` không quá 16. Ghi cả mảng vào Execution Log. Nếu một trong ba số đó vượt 16: tải lại trang và chạy lại script một lần. Vẫn vượt thì tìm nguyên nhân trước khi kết luận: kiểm rằng `MealSheet` tính sổ món, các hàng, các bát trong `useMemo`; đo lại với dòng `persistQueryClientSubscribe` của trang fixture tạm bỏ đi, để tách phần chép bộ nhớ đệm. Do mã của mốc B (tính lại ở mỗi lần vẽ) thì sửa mã và đo lại. Do danh sách nằm dưới `["logs", bé]` hoặc do lần chép bộ nhớ đệm thì T22 không đạt: dừng lại, giữ nguyên mã, báo người dùng các con số (spec nêu hướng xử: chuyển danh sách sang khóa `["weaning", bé]`; việc đó cần plan riêng). Nếu không nối được trình duyệt nào: ghi "T22 chưa đo" vào Execution Log, để Status của plan là `approved`, và nêu trong báo cáo.

- [x] **Step 6: Dọn**

Trong tab của trang fixture chạy `kb_block js 3`, rồi đóng tab.

```js
await (async () => {
  const { db, userId } = window.kb;
  const mine = await db.outbox.where("userId").equals(userId).toArray();
  await db.outbox.bulkDelete(mine.map((entry) => entry.id));
  await db.kv.delete("react-query");
  localStorage.removeItem("kb.weaning.tryOut");
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((worker) => worker.unregister()));
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
  return JSON.stringify({ removed: mine.length, workers: workers.length, caches: names.length });
})()
```

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-b2-start.pid")"; rm -rf app/fixture-b .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-b2-build2.log" 2>&1; echo "exit $?"; git status --short | grep -c "fixture-b"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected (not run here): `tsc --noEmit` không in lỗi; `exit 0`; `0`; `000`. Tức là: không còn tệp nào của trang fixture, bản build cuối không có trang đó, và cổng 3917 đã trống. Phải xóa cả `.next/types`: bản build có trang fixture để lại ở đó một tệp trỏ tới trang, và `tsconfig.json` đọc thư mục đó.

- [x] **Step 7: Soát bảng Requirement Coverage của B1, B2a và B2b, đặt Status, báo cáo**

Theo luật 6 của cả ba plan: với từng yêu cầu và từng test của ba bảng, nêu test đã chứng minh nó và kết quả. Báo cáo nêu riêng: các số của T22; những bước của Step 4 khác kỳ vọng; những gì chưa ai xem trên điện thoại (M2 và giả định A7 là việc của người dùng, sau khi mốc B xong).

---

## Execution Log

- 2026-12-30 · Task 3, Step 2 và Step 3, các dòng "not run here": đúng như dự đoán. Trang fixture dài 84 dòng và qua `tsc`; build có trang đó thoát 0 (`/fixture-b` là một trang tĩnh), `next start` ở cổng 3917 trả 200. Build và server chạy bằng hai lệnh nền riêng của phiên thay cho dấu `&` trong một lệnh (để server sống qua các lần gọi shell); tệp pid giữ pid của chính tiến trình node, nên lệnh `kill` của Step 6 dùng được nguyên như viết. `TMPDIR` là thư mục nháp của phiên.
- 2026-12-30 · Task 3, Step 4, trình duyệt: Claude in Chrome không nối được, bảy lần thử trong khoảng mười phút (lúc đầu báo "not connected", sau đó báo extension đang chạy nhưng không nối dưới tài khoản và tổ chức mà app đang đăng nhập; `list_connected_browsers` trả danh sách rỗng). Đã hỏi người dùng ba lần bằng thẻ câu hỏi: hai lần đầu họ chọn thử lại Chrome, lần thứ ba chọn khung Browser của app ("Use the Browser pane", kèm lời nhắn "chrome in app"). Step 4 và Step 5 vì vậy chạy trong khung Browser của app (nhân Chrome 156 của Claude Desktop), không phải trong Chrome của người dùng.
- 2026-12-30 · Task 3, Step 4: cả 11 bước đúng kỳ vọng, không bước nào khác. Bước 4: "Trứng từng gây phản ứng ngày 27/12.". Bước 7: toast "Đã ghi Ăn dặm · cháo, ngô, thịt lợn, bí đỏ · vừa lúc 20:33" kèm "Hoàn tác", và script đọc outbox trả đúng một mục `["insert","solids",{"items":[{"id":"chao"},{"id":"ngo","fresh":true},{"id":"thit_lon"},{"id":"bi_do"}],"amount":"some"}]`. Bước 1–8 làm trong khoảng 3 phút kể từ lúc tải trang. Bước 10, 11: bật công tắc thì khóa `kb.weaning.tryOut` là "1" và phiếu mới mở ngay, không phải tải lại trang; tắt thì khóa mất và phiếu cũ trở lại. Thấy thêm, ngoài 11 bước, vẫn trên trang fixture: (a) mở lại phiếu ngay sau bước 7 thì bát "Cháo · ngô · thịt lợn · bí đỏ" đứng đầu "Bát gần đây" và chip "Ngô" hết nhãn "mới", tức bữa chưa gửi có ngay trong danh sách của R18 (D31); (b) chọn 21 món rồi "Lưu": "Chọn tối đa 20 món", không ghi gì; (c) "Giờ khác" sau giờ hiện tại 30 phút: "Giờ ghi không được ở tương lai", không ghi gì; (d) đổi ngày của "Giờ khác" sang ngày thứ 6 kể từ bữa đầu tiên thì dòng kết luận thành "Đang tập ăn, chưa chấm thiếu.", đổi về hôm nay thì lại "Thiếu …"; (e) đóng phiếu khi đang có món được chọn thì hỏi "Bỏ thay đổi?". Console của trang fixture có một lỗi không thuộc mốc B: trong khung Browser, đăng ký service worker `/sw.js` thất bại ("An unknown error occurred when fetching the script").
- 2026-12-30 · Task 3, Step 4, nhìn thêm ở 390 và 375 px (T20 là việc của mốc F; đây chỉ là số đo sớm, trong khung Browser của app): ở 375 px mỗi ô nhóm rộng 74,8 px; chữ "✓ Chất béo" rộng 67,1 px, nằm gọn trong ô (còn 3,9 px mỗi bên) nhưng rộng hơn phần trong lề `px-1` (67,0 px) 0,1 px, tức A6 đạt sát nút; ba ô kia rộng từ 41 đến 62,6 px. Hàng chip chạy tới hai mép phiếu và cuộn ngang trong hàng; thân phiếu và trang không có thanh cuộn ngang; chip cao 44 px. Dòng "Xem thử Ăn dặm trên máy này" của Cài đặt: ở 390 px nhãn nằm một dòng, dòng phụ xuống hai dòng; ở 375 px nhãn cũng xuống hai dòng, chữ "này" đứng riêng. Không chữ nào bị cắt hay đè nhau. Đã xem phiếu ở theme Tối, Hồng dịu và Ban đêm: ô có "✓", ô thiếu viền đứt, chip "! Trứng", nhãn "mới", dòng "Thiếu …" và dòng "từng gây phản ứng" đều đọc được; ở Ban đêm các trạng thái vẫn phân biệt được bằng dấu và viền.
- 2026-12-30 · Task 3, Step 5, T22 đạt. Trang `?logs=3000` (3000 bữa có món trong danh sách của R18), bản build production, khung Browser của app trên máy tính (macOS, 10 nhân), tab ở phía trước. Script trả, tính bằng ms: `[{"tile":5.5,"tileSave":8.5,"plus":4.3,"open":11.7,"chip":3.3,"save":5.2},{"tile":5.4,"tileSave":5.2,"plus":4,"open":9.3,"chip":3.7,"save":5},{"tile":4.1,"tileSave":5.1,"plus":4.1,"open":8.9,"chip":4,"save":5.8},{"tile":3.9,"tileSave":5.3,"plus":5,"open":9.4,"chip":4.9,"save":5.6}]`. Cả bốn lượt `tileSave`, `chip`, `save` đều dưới 16 (lớn nhất 8,5; 4,9; 5,8), không phải chạy lại lần nào. Sau khi đo, outbox của trang fixture có thêm đúng 8 mục: 4 lần Tắm và 4 bữa (bữa của lượt một có `ngo` mang `fresh`, ba bữa sau thì không). Một điều về script: từ lượt hai, nút đầu tiên bắt đầu bằng "Ngô" trên phiếu là bát "Ngô" của "Bát gần đây" (bữa của lượt trước), không còn là chip món, nên `chip` của ba lượt sau đo một lần bấm bát; lần bấm đó cũng thay các món đang chọn và vẽ lại phiếu như một lần bấm chip.
- 2026-12-30 · Task 3, Step 6, các dòng "not run here": đúng như dự đoán. Script dọn trả `{"removed":11,"workers":0,"caches":0}`: 11 mục outbox của trang fixture (3 của Step 4, 8 của Step 5), không có service worker nào vì lần đăng ký đã thất bại. Kiểm lại sau 2,5 giây: outbox rỗng, bảng `kv` rỗng, localStorage của cổng 3917 rỗng; rồi đóng tab (khung Browser đóng theo). Server dừng bằng `kill` theo tệp pid (tiến trình thoát mã 143); đã xóa `app/fixture-b`, `.next/dev/types`, `.next/types`; `tsc` sạch; build cuối thoát 0 và không còn `/fixture-b`; `git status` không còn tệp fixture nào; cổng 3917 trả `000` (vì vậy cả chuỗi lệnh thoát mã 7 của `curl`, không phải của build). `tsc` chạy lại sau build cuối vẫn sạch.
- 2026-12-30 · Sau Step 6, trước Step 7, soát chéo: một subagent Fable đọc diff của cả nhánh trong một worktree riêng (nó không sửa được checkout này) và thử 121 kiểu làm hỏng mã; 103 kiểu bị test bắt, 18 kiểu không, trong đó 5 kiểu là tương đương (không đổi hành vi). Không thấy đường nào làm mất dữ liệu đang có hay ghi ra một log không đọc lại được, và không thấy lỗi React nào. Mười kiểu lọt lưới đã được ghim bằng test (commit `da0101f`, chỉ đổi tệp test; chạy lại từng kiểu thì test mới đều đỏ): bữa sớm nhất của danh sách là ngày bắt đầu tập ăn, kể cả bữa kiểu cũ và dù nó đứng ở đâu trong danh sách; "Giờ khác" để trống thì chấm theo lúc hiện tại, không lỗi khi vẽ, và "Lưu" báo "Chọn giờ hợp lệ"; bát có một món không còn thì không được liệt kê (thêm vào B2b C3); cả bốn nhóm và mọi bát tới được `FoodChooser` (thêm vào B1 C11 và một test mới); chỉ phiếu Ăn dặm gọi hai truy vấn, phiếu loại khác ở pha `open` thì không; `useWeaningPhase` được hỏi bằng vai trò của chính người đang dùng máy. Ba kiểu còn lại không ghim được bằng `renderToStaticMarkup` (bỏ `list` khỏi deps của `useMemo`; dòng Cài đặt và hook đọc kho mà không đăng ký nghe): mã hiện tại đúng theo cách đọc, và bước 11 của Step 4 đã cho thấy bật công tắc là phiếu đổi ngay, không phải tải lại. Sau commit đó: `tsc` sạch, 282 tệp / 3210 test, build thoát 0. Không dòng mã chạy nào đổi, nên các số T22 giữ nguyên. Worktree của subagent và nhánh rỗng của nó đã được gỡ.
- 2026-12-30 · Soát chéo, ba điểm CHƯA SỬA, để người viết plan B3, B4 và người dùng quyết (luật 5: spec không định, và cách sửa nào cũng đổi điều người dùng thấy). (1) Khi không phiếu nào mở, danh sách của R18 không có ai nghe, nên sự kiện realtime và lần gửi outbox chỉ đánh dấu nó cũ. Lần mở sau, phiếu vẽ và lưu theo bản đang giữ trong lúc đọc lại ở nền, và chính lần "Lưu" hủy lần đọc lại đó (`queueLogEntry` gọi `cancelQueries` cho mọi danh sách dưới `["logs", bé]`). Nếu máy khác vừa ghi một món lần đầu mà máy này lưu trước khi đọc lại xong (mạng chậm hoặc mất mạng) thì bữa thứ hai của món đó vẫn mang `fresh: true`; nhãn "mới", thứ tự chip và "Bát gần đây" lúc đó cũng theo bản cũ. Bảng Spec Deviations của plan B2a ghi "Nhãn "mới" và `fresh` phải thấy bữa ghi từ máy khác": điều đó chỉ đúng khi lần đọc lại xong trước "Lưu". (2) Ngày của bữa đầu tiên (R28) còn giữ trong bộ nhớ đệm được dùng ngay trong lúc đọc lại. Sau M2–M6 (ghi bữa thử rồi xóa), lần mở phiếu đầu tiên của bữa thật có thể chấm "Thiếu …" theo ngày thử cũ cho tới khi server trả lời, và giữ như vậy khi mất mạng; không có gì sai được lưu. Notes của plan B2a coi "chưa biết" là `first.data` bằng `undefined`, còn D37 không muốn câu "Thiếu …" nháy lên rồi mất. (3) Trên máy đã từng mở phiếu, danh sách của R18 nằm lại trong bộ nhớ đệm (gcTime 7 ngày, tính lại mỗi lần mở app) và nhận mọi log, thuộc mọi loại, ghi từ máy đó cho tới lần mở phiếu sau; một dòng bị máy khác xóa cũng nằm lại, nên phép kiểm "không còn trong danh sách nào" của "Hoàn tác" (R85 của spec 2026-12-24) có thể qua với một log đã mất. Đây là hệ quả của D31, không phải của cách dựng. Hướng sửa để cân nhắc: đọc lại danh sách ngay sau mỗi lần lưu; khi đang đọc lại mà có mạng thì chờ có giới hạn rồi mới gắn `fresh`, và coi ngày bắt đầu là chưa biết cho tới khi server trả lời; hoặc chuyển danh sách sang khóa riêng `["weaning", bé]` như D31 đã để dành. Cả ba điểm chỉ lộ ra khi có hai máy cùng ở pha `open`, tức sau ngày tuổi 183; trong lúc chỉ máy của chủ gia đình bật xem thử thì điểm (1) chưa thể xảy ra.
- 2026-12-30 · Người dùng đã quyết về ba điểm soát chéo ở dòng trên: trên thẻ câu hỏi của phiên dựng họ chọn "Plan them with B3". Ba điểm đó (bản lưu cũ của danh sách R18 được tin trong lúc đọc lại, và lần "Lưu" hủy lần đọc lại; ngày của bữa đầu tiên của R28 dùng bản cũ trong lúc đọc lại; danh sách giữ lại nhận mọi log) không sửa ở nửa đầu của mốc B. Chúng đi vào plan B3: phải có dòng spec và dòng Cases trước khi sửa mã. Ba lựa chọn nhỏ của phiên dựng thì người dùng chưa trả lời: câu "Chọn tối đa 20 món", kiểu nhãn "mới" (viên có viền, khác bản vẽ), và nhãn của dòng Cài đặt xuống hai dòng ở 375 px.
