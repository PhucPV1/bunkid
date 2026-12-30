# Kim Bun — Ăn dặm, plan B3: món của nhà Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2; bản sửa này thêm R127–R130, D56–D59, T34, §5.5 mục 14 và khối "Sau nửa đầu mốc B" của §3)

**Status:** implemented 2026-12-30

**Goal:** Sau plan này, ngay trên phiếu Ăn dặm, nhà khai được một món riêng (bột mua sẵn, món tự nấu) với tên, nhóm chất và chất dễ dị ứng, rồi chọn nó như mọi món khác; bữa được ghi kèm bản chụp của món. Bốn điều nửa đầu mốc B đã chạy mà spec chưa ghi (R127–R130) được ghim bằng test.

**Architecture:** Bảng `own_foods` đã có từ mốc A. Plan này đọc nó bằng một truy vấn riêng, khóa `["own-foods", bé]`, và thêm dòng thẳng lên server khi có mạng, không qua outbox (như `medicine_schedules`). Mỗi món của nhà thành một `FoodChoice`, nên các luật sẵn có của phiếu (thứ tự chip, nhãn, bốn ô nhóm, "Bát gần đây", dấu `fresh`) chạy nguyên. Màn "Món của nhà" là một `Sheet` thứ hai mà `MealSheet` vẽ thay cho phiếu của nó; các món đang chọn nằm trong state của `MealSheet` nên còn nguyên khi quay về.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, supabase-js 2.118.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-b`, làm tiếp sau plan B2b trên cùng nhánh (đầu nhánh `da0101f`: 282 tệp test, 3210 test, `tsc` sạch). Nhánh chưa gộp vào `main`, chưa đẩy.

**Các plan của mốc B** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh):

| Plan | Nội dung | File |
| --- | --- | --- |
| B1, B2a, B2b | Khóa bữa không đọc được; công tắc xem thử; phiếu Ăn dặm với nhãn "mới", `fresh`, "Bát gần đây", món từng phản ứng; phép đo T22 | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b1.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2a.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md` (đã dựng) |
| B3 | Ghim R127–R130; món của nhà trên phiếu; màn "Món của nhà" | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3.md` |
| B4 | Sáu ô ở Hôm nay, Ăn dặm trong nhóm "Ghi nhanh" của bảng nút cộng, dòng của Nhật ký, "Bản ghi" sửa được món (R30, R31, R42–R45, R121); luật thuần của R50, R51 (T16); phần còn lại của T15, T19, T32; đo lại T22 và kiểm cuối của cả mốc B | chưa viết |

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
14. Nhãn "mới" và nhãn "của nhà" trên chip là viên nhỏ có viền, chữ và viền lấy màu chữ của chip, cả khi chip đang được chọn (bản vẽ: viên có nền `accent-tint`; trên chip đang chọn là nền `bg` mờ) (R34).

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- Tên mỗi test mới bắt đầu bằng `B3 G…` hoặc `B3 C…`. Số dòng chạy liền qua cả plan: G1–G10, C1–C38.
- Dữ liệu dùng chung của các bảng Cases:
  - `U1`, `U2`, `U3` là `"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01"`, `"…1e02"`, `"…1e03"` (ba uuid chỉ khác hai ký tự cuối).
  - `GÓI`: dòng `own_foods` `{ id: U1, name: "Bột gói gạo sữa", groups: ["protein", "starch"], allergens: ["milk"] }` (cố ý ghi `protein` trước). `BÁNH`: `{ id: U2, name: "Bánh ăn dặm", groups: ["starch"], allergens: ["wheat"] }`. `SÚP`: `{ id: U3, name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["milk"] }`. Mỗi dòng còn có `baby_id: "b1"`, `created_by: "u1"` và hai mốc giờ bất kỳ.
  - "Món của `GÓI`" là món mà một bữa giữ: `{ own: U1, name: "Bột gói gạo sữa", groups: ["starch", "protein"], allergens: ["milk"] }`. "Khóa của `GÓI`" là `foodKey({ own: U1 })`. Tương tự với `BÁNH`, `SÚP`.
  - `MEAL_GÓI`: bữa có món lúc 2026-12-26T02:00:00.000Z, `items` là món của `GÓI` rồi `{ id: "bi_do" }`, `amount` "some".
  - `MEAL1`, `MEAL2`, `MEAL3`, `BOTTLE`, `TYPED`, `NOW` đã có ở `components/weaning/mealsheet.test.tsx:75` và `:356-367` (`MEAL1`: cháo, thịt lợn, ngày 20/12/2026; `MEAL3`: ngô, ngày 29/12/2026; `NOW`: 10:00 ngày 30/12/2026 giờ Việt Nam).
- Plan này không đụng database, không chạy lệnh `supabase` nào và không đọc tệp `.env*` nào.
- **Tệp đi kèm và các khối mã của Task 4.** Trang fixture là một tệp riêng nằm cạnh plan: `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3-fixture.tsx.txt` (đuôi `.txt` để `tsc` và Next không đọc nó ở chỗ đó). Hai đoạn `js` lấy ra khỏi tệp plan bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), không gõ lại: `kb_block js 1` đọc outbox và các yêu cầu tới `own_foods`; `kb_block js 2` dọn.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3.md
}
kb_block js 1
```

- **Trình duyệt.** Theo luật của người dùng, dùng Claude in Chrome, trong một tab mới; thử lại một lần nếu lần đầu báo chưa nối, rồi hỏi người dùng trước khi dùng khung Browser của app (ngày 2026-12-30 Claude in Chrome không nối được, cả với phiên dựng nửa đầu mốc B lẫn lúc viết plan này). Trang fixture không cần đăng nhập và chạy ở cổng riêng 3917: mỗi cổng là một nguồn, có IndexedDB riêng. Không xóa cơ sở dữ liệu `be-yeu` của trình duyệt để dọn; chỉ dùng `kb_block js 2`. Hai đoạn `js` bắt đầu bằng `await (async () => {`: dán thẳng vào công cụ chạy JavaScript của trình duyệt.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Ghim điều đã dựng | Bốn điều nửa đầu mốc B đã chạy mà spec chưa ghi nay có test giữ: phiếu dùng bản máy đang giữ trong lúc đọc lại, log loại khác trong danh sách không đổi gì, 21 món bị từ chối | R127, R128, R129, R130; T34 |
| 2 — Món của nhà trên phiếu | Một món đã có trong `own_foods` hiện thành chip có nhãn "của nhà": chọn được, tính vào bốn ô nhóm, có trong "Bát gần đây", và bữa được lưu kèm bản chụp của nó | R17 (đọc, giữ để xem khi mất mạng), R115, R120; phần món của nhà của R33, R34, R36, R38; T10, T12, T13 (phần món của nhà) |
| 3 — Màn "Món của nhà" | Bấm "Thêm món của nhà" trên phiếu, khai tên, nhóm chất, chất dễ dị ứng, bấm "Lưu món": về lại phiếu với món mới đã được chọn, lưu bữa được ngay | R39, R40, R111; R17 (chỉ thêm khi có mạng); T14 (phần thêm món) |
| 4 — Kiểm cuối của plan B3 | Kiểu sạch, mọi test xanh, build thoát 0; trên trang fixture: khai một món, chọn nó, lưu bữa; các câu lỗi và khóa khi mất mạng hiện đúng | §5.4 |
| Not in this plan |  | R41 và phần sửa, xóa của T14: mốc E. R30, R31, R42–R45, R121, T15, luật thuần của R50 và R51 (T16), phần còn lại của T19 và T32, đo lại T22: plan B4. T20: mốc F. M3 (khai món trên iPhone): người dùng, sau khi cả mốc B xong. Mọi R, T, M còn lại: plan B1, B2a, B2b (đã dựng) hoặc mốc C–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| Bản sửa 2 của spec (R127–R130, D56–D59, T34, §5.5 mục 14) giữ cách chạy mà nửa đầu mốc B đã dựng | Task 1 chỉ thêm test, không đổi mã, và đứng riêng: sau này muốn cách khác (ví dụ chờ lần đọc lại xong rồi mới gắn `fresh`) thì chỉ task đó và bốn yêu cầu ấy phải viết lại | Người dùng chọn "Plan them with B3" cho ba điểm soát chéo; cách xử từng điểm là của người viết plan | assistant; người dùng duyệt cùng plan này ngày 2026-12-30 ("Duyệt cả hai") |
| R39: "phiếu đổi sang màn 'Món của nhà'" | Hai `Sheet` riêng: phiếu Ăn dặm rời màn hình, phiếu "Món của nhà" trượt lên; khi về thì ngược lại. Chỉ dùng chuyển động mở và đóng sẵn có của `Sheet` | `Sheet` chỉ đóng bằng cách trượt ra rồi gọi `onClose`; một `Sheet` đổi nội dung tại chỗ sẽ nằm lại ngoài màn hình sau lần đóng đầu (Task 3, Notes) | gap filled — assistant |
| R39: nút đóng ở màn này "đưa về phiếu Ăn dặm" | Đang khai dở (đã gõ tên, hoặc đã chọn một nhóm hay một chất dễ dị ứng) thì hỏi "Bỏ thay đổi?" trước, như mọi phiếu có ô nhập | Là cách `Sheet` xử với `dirty`; lỡ chạm không làm mất chữ đã gõ | gap filled — assistant |
| R40 nêu ba câu lỗi, không nói câu nào trước | Theo thứ tự spec liệt kê: tên trống, rồi chưa chọn nhóm, rồi trùng tên | Mỗi lúc chỉ có một dòng báo | gap filled — assistant |
| R40 không nói gì khi server từ chối vì lý do khác | Ở lại màn "Món của nhà"; dòng báo là câu của `toVietnameseError` (ví dụ "Mất kết nối mạng, thử lại sau.") | Như các phiếu khác ghi thẳng lên server | gap filled — assistant |
| R33, R38: món của nhà xếp "theo tên" | So tên bằng `localeCompare(…, "vi")` | Thứ tự chữ cái tiếng Việt, không phân biệt hoa thường: "Ăn liền" đứng trước "bánh quy" | gap filled — assistant |
| R36 không nói nhãn của một bát lấy tên nào của món của nhà | Tên đang có trong `own_foods`, không phải tên trong bản chụp của bữa | Bấm bát là chọn món như nó đang có | gap filled — assistant |
| R17: danh sách "được giữ trong bộ nhớ đệm" | Truy vấn có `staleTime` 60 giây và không nghe realtime: máy khác thấy món mới ở lần đọc kế tiếp (mở phiếu sau một phút, hoặc mở lại app) | Như `medicine_schedules`; danh sách ít khi đổi | gap filled — assistant |
| R16 đã buộc mỗi dòng `own_foods` hợp lệ | Một dòng mà bữa ăn không giữ được (`id` không phải uuid, tên trống hoặc quá 40 ký tự, không nhóm nào thuộc bốn nhóm) không thành chip | Chọn nó rồi "Lưu" sẽ ra một bữa mà schema từ chối | gap filled — assistant |
| R39: nút chữ "Thêm món của nhà" có vùng bấm 44 px (bản vẽ: nút cao bằng dòng chữ) | Hàng nhãn "Tinh bột" cao 25 px, hơn ba hàng nhãn kia 7 px | Nút 44 px phải dừng ở mép trên của hàng chip; chồng lên hàng đó thì lần chạm ở dải chồng rơi vào chip | gap filled — assistant |
| Bản vẽ: bốn nút nhóm của màn "Món của nhà" dùng chữ 13 px | Chữ 12/16, như bốn ô nhóm của phiếu | Ở 375 px, "✓ Chất béo" cỡ 13 px dài khoảng 73 px trong nút rộng khoảng 75 px; cỡ 12 px đã được đo là vừa (Execution Log của plan B2b) | gap filled — assistant |
| T22 (A4) | Không đo lại ở plan này; plan B4 đo lại khi kiểm cuối cả mốc B | Plan này thêm một truy vấn nhỏ và không đổi cách phiếu tính; sáu ô của plan B4 mới đổi lần bấm được đo | assistant |
| §5.4: trạng thái cần dữ liệu giả thì dùng trang fixture | Bản build của bước đi thử trỏ Supabase tới một địa chỉ không ai nghe, và trang fixture tự trả lời mọi yêu cầu tới `own_foods` | Bước đi thử bấm "Lưu món", một lần ghi thẳng lên server: không yêu cầu nào được tới database thật | assistant |

## Contracts with Other Plans

**Consumes, từ mốc A và plan B1, B2a, B2b:**

- Bảng `own_foods` và RLS của nó (`supabase/migrations/20261230000100_weaning.sql`); `lib/supabase/rows.ts`: `type OwnFoodRow`.
- `lib/rules/logDetails.ts`: `foodKey`, `mealDetails`, `type MealItem`. `lib/rules/weaning.ts`: `FOOD_GROUPS`, `ALLERGENS`, `type FoodGroup`, `type Allergen`. `lib/content/foods.ts`: `FOODS`.
- `lib/rules/meal.ts`: `type FoodChoice`, `catalogueChoices`, `choiceRows`, `orderedRows`, `newKeys`, `buildMeal`, `recentBowls`.
- `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`, `components/ui/Sheet.tsx`, `lib/hooks/useOnline.ts`, `lib/data/errors.ts` (`toVietnameseError`).
- Seam `@/lib/data/weaning` và các hàm phụ của `components/weaning/mealsheet.test.tsx`.

**Produces, cho plan B4 và mốc E:**

- `lib/data/ownFoods.ts`: `ownFoodsKey`, `fetchOwnFoods`, `useOwnFoods`, `useAddOwnFood`. `lib/data/errors.ts`: `ownFoodErrorText`.
- `lib/rules/meal.ts`: `type OwnFoodLike`, `ownChoices`, `mealChoices`. `lib/rules/ownFood.ts`: `type OwnFoodDraft`, `type OwnFoodInput`, `ownFoodDraftError`, `ownFoodInput`.
- `components/weaning/OwnFoodSheet.tsx`: `OwnFoodSheet`, chỉ có chế độ thêm; mốc E thêm sửa và xóa (R41). `FoodChooser` nhận thêm prop tùy chọn `onAddOwn`.
- "Bản ghi" của một bữa có món (plan B4, R43, R45) dùng lại `mealChoices`, `useOwnFoods`, `onAddOwn` và `OwnFoodSheet`.
- Hai điều plan B4 phải tự lo: một truy vấn bị tắt (`enabled: false`) vẫn trả bản máy đang giữ, trong khi R18 muốn các pha chưa `open` chạy như khi danh sách chưa tải; và R127 cho phép một món mang `fresh` ở hơn một bữa, nên dòng của Nhật ký (R42) cần một dòng Cases có một món mang `fresh` ở hai bữa.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Ghim điều đã dựng (R127–R130)

**Files:**

- Test: `components/weaning/mealsheet.test.tsx`
- Không tệp mã nào đổi.

**Interfaces:** không có gì mới.

**Test seams:** seam `@/lib/data/weaning` đã có ở `components/weaning/mealsheet.test.tsx:38-52`: `state.logs` và `state.first` là hai object do test đặt. Kiểu của chúng hiện chỉ có `data`: nới kiểu cho chúng nhận thêm `isFetching`, `isStale`, `isError`, `error`, nếu không `tsc` ở Step 3 báo lỗi.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `state.logs` là `{ data: [MEAL1], isFetching: true, isStale: true }` (bản đang giữ, đang được đọc lại); `state.first.data` là `"2026-12-01T02:00:00.000Z"` | vẽ; chọn "id ngo", "id chao"; "Lưu" | `FoodChooser` nhận `newKeys` có "id ngo", không có "id chao"; ngay trong lần gọi "Lưu", không chờ gì, `add` được gọi một lần với `items` là `[{ id: "chao" }, { id: "ngo", fresh: true }]` | R127; T34 |
| G2 | `state.logs` là `{ data: [MEAL1], isFetching: false, isError: true, error: new Error("mất mạng") }` (lần đọc lại vừa lỗi); còn lại như G1 | như G1 | như G1 | R127; T34 |
| G3 | `state.first` là `{ data: "2026-12-01T02:00:00.000Z", isFetching: true, isStale: true }`; `state.logs.data` là `[]` | vẽ; chọn "id chao" | dòng kết luận là "Thiếu đạm, rau quả và chất béo." | R128; T34 |
| G4 | `state.first` là `{ data: "2026-12-28T02:00:00.000Z", isFetching: false, isError: true, error: new Error("mất mạng") }`; `state.logs.data` là `[]` | vẽ; chọn "id chao" | dòng kết luận là "Đang tập ăn, chưa chấm thiếu." | R128; T34 |
| G5 | test có sẵn `B2a C15` (`state.logs.data` là `[MEAL1, BOTTLE, MEAL2, TYPED, MEAL3]`) | thêm ", B3 G5" vào tên test; thêm vào test: đọc `bowls`, rồi chọn "id com_nat" và "Lưu" | các kỳ vọng cũ còn nguyên; `bowls` có đúng ba bát "Ngô", "Cháo · bí đỏ", "Cháo · thịt lợn"; `add` được gọi với `items` là `[{ id: "com_nat", fresh: true }]` | R129; T34 |
| G6 | test có sẵn "a bowl of more than 20 foods is refused, and nothing is written" (21 món: "Chọn tối đa 20 món", `add` không được gọi; bỏ một món: `add` được gọi với 20 món) | thêm "B3 G6: " vào đầu tên test | test vẫn xanh, không đổi gì khác | R130; T34 |

- [x] **Step 1: Viết bốn test G1–G4, đổi tên hai test có sẵn, thêm hai kỳ vọng của G5**

Run: `bunx vitest run components/weaning/mealsheet.test.tsx`
Expected: PASS: cả sáu dòng G xanh với mã chưa đổi.

- [x] **Step 2: Thử một lần rằng các dòng G bắt được mã sai, rồi trả mã về như cũ**

Notes:

- Các dòng này không dựng gì mới: chúng giữ cho một lần sửa về sau khỏi vô tình đổi cách chạy mà bản sửa 2 của spec đã ghi. Mã sai mà chúng bắt: coi một truy vấn đang đọc lại, hoặc vừa lỗi, như chưa tải (đọc `isFetching`, `isError` hay `status` thay cho `data`), làm mất nhãn "mới", dấu `fresh` và câu kết luận ở mỗi lần mở phiếu.
- Thử: trong `components/weaning/MealSheet.tsx` tạm đổi `const list = logs.data;` thành `const list = logs.isFetching ? undefined : logs.data;`, chạy lại lệnh của Step 1: G1 phải đỏ. Trả dòng đó về như cũ.

Run: `git diff --stat -- components/weaning/MealSheet.tsx | wc -l`
Expected: `0` (tệp mã đã về đúng như cũ).

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Món của nhà trên phiếu

**Files:**

- Create: `lib/data/ownFoods.ts`
- Modify: `lib/rules/meal.ts`, `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`
- Test: `lib/data/ownFoods.test.ts` (mới), `lib/data/restoredCache.test.ts`, `lib/rules/meal.test.ts`, `components/weaning/foodchooser.test.tsx`, `components/weaning/mealsheet.test.tsx`

**Interfaces:**

- Consumes: `type OwnFoodRow`, `foodKey`, `mealDetails`, `type FoodChoice`, `catalogueChoices`, `FOOD_GROUPS`, `ALLERGENS`.
- Produces:

```ts
// lib/data/ownFoods.ts
export const ownFoodsKey = (babyId: string) => ["own-foods", babyId] as const;
export async function fetchOwnFoods(babyId: string): Promise<OwnFoodRow[]>;
// staleTime 60_000, like the medicine schedules.
export function useOwnFoods(babyId: string, enabled: boolean): UseQueryResult<OwnFoodRow[]>;

// lib/rules/meal.ts
export type OwnFoodLike = { id: string; name: string; groups: readonly string[]; allergens: readonly string[] };
// The family's own foods as choices, by name; a row no meal could hold is left out.
export function ownChoices(rows: readonly OwnFoodLike[]): FoodChoice[];
// Every chip of the chooser: the catalogue, then the family's own foods.
export function mealChoices(own?: readonly OwnFoodLike[]): FoodChoice[];
```

`FoodChooser` không nhận prop mới ở task này: nhãn "của nhà" suy ra từ `choice.item` (món có `own`).

**Test seams:** `lib/data/ownFoods.test.ts` thay `@/lib/supabase/client` và `@tanstack/react-query` như `lib/data/weaning.test.ts:14-51` (client ghi lại từng lời gọi; `useQuery` trả lại options của nó). `components/weaning/mealsheet.test.tsx` thêm seam `@/lib/data/ownFoods`: `useOwnFoods` ghi tham số vào `state.asked.own` và trả `state.own`, mặc định `{ data: undefined }`, đặt lại ở `beforeEach`; mọi test có sẵn của tệp chạy với mặc định đó. `FoodChooser` và `Sheet` vẫn được ghi lại props mà vẫn được vẽ.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G7 | một bản bộ nhớ đệm đã chép có truy vấn khóa `["own-foods", "b1"]` đang giữ `[GÓI]` | `tidyRestored` | truy vấn đó còn nguyên | R17 |
| G8 | `MealSheet`: `state.own.data` là `[]`; `state.logs.data` là `[MEAL1, MEAL_GÓI]` | vẽ | `bowls` chỉ có bát "Cháo · thịt lợn"; không nút nào ghi "Bột gói gạo sữa" | R120; T12 |
| C1 | server trả `[GÓI, BÁNH]` | `fetchOwnFoods("b1")` | hỏi bảng `own_foods` với `select("*")` và `eq("baby_id", "b1")` (có thêm `order` hay không là tùy: các luật tự xếp theo tên); trả đúng hai dòng đó | R17 |
| C2 | server trả lỗi `{ code: "42501", message: "denied" }` | `fetchOwnFoods("b1")` | ném đúng object lỗi đó | R115 |
| C3 | server trả `[GÓI, BÁNH]` | `useOwnFoods("b1", true)`, rồi gọi `queryFn` của nó; rồi `useOwnFoods("b1", false)` | `queryKey` là `["own-foods", "b1"]`, `staleTime` 60000, `enabled` lần lượt `true`, `false`; `queryFn` làm client giả nhận các lời gọi của C1 và trả đúng hai dòng đó; `ownFoodsKey("b1")` là `["own-foods", "b1"]` | R17 |
| C4 | `[GÓI, BÁNH]` | `ownChoices` | hai lựa chọn, theo thứ tự "Bánh ăn dặm", "Bột gói gạo sữa"; lựa chọn thứ hai: `key` là khóa của `GÓI`, `name` "Bột gói gạo sữa", `group` "starch", `item` là món của `GÓI` (`groups` theo thứ tự R20 dù dòng ghi `protein` trước) | R33, R38; T10 |
| C5 | bốn dòng tên "Ốc xay", "bánh quy", "Ăn liền", "Bột gói gạo sữa", đều có `groups` là `["veg"]` | `ownChoices` | thứ tự tên: "Ăn liền", "bánh quy", "Bột gói gạo sữa", "Ốc xay" | R33 |
| C6 | năm dòng, bốn dòng sau có `id` là uuid hợp lệ: `id` là "x"; tên "   "; tên dài 41 ký tự; `groups` là `["sweet"]`; và một dòng tên "  Súp  ", `groups` `["fat", "sweet", "veg"]`, `allergens` `["gluten", "milk"]` | `ownChoices` | đúng một lựa chọn, của dòng cuối: `name` "Súp", `group` "veg", `item.groups` là `["veg", "fat"]`, `item.allergens` là `["milk"]`; `mealDetails({ items: [item], amount: "some" })` khác `null` | R11, R16 |
| C7 | — | `mealChoices()`; rồi `mealChoices([GÓI, BÁNH])` | lần đầu bằng `catalogueChoices()` (49 phần tử); lần sau 51 phần tử: 49 phần tử đầu là `catalogueChoices()`, rồi "Bánh ăn dặm", "Bột gói gạo sữa" | R33, R115 |
| C8 | `choices` là `mealChoices([GÓI, BÁNH])`; `history` có "id chao" 5 bữa, "id bot_gao" 2 bữa, khóa của `GÓI` 2 bữa, "id khoai_lang" 1 bữa | `orderedRows(history, choices)`; rồi `orderedRows(null, choices)` | hàng `starch` lần đầu: "Cháo", "Bột gạo", "Bột gói gạo sữa", "Khoai lang", "Cơm nát", "Khoai tây", "Bún, phở", "Mì, nui", "Bánh mì", "Yến mạch", "Ngô", "Bánh ăn dặm"; lần sau: mười món danh mục theo thứ tự danh mục, rồi "Bánh ăn dặm", "Bột gói gạo sữa" | R33, R123; T10 |
| C9 | `choices` là `mealChoices([GÓI, SÚP])`; `history` chỉ có khóa của `GÓI` | `buildMeal` với `selected` là khóa của `SÚP`, "id bi_do", khóa của `GÓI`, "id chao" (theo thứ tự đó), `amount` "some" | `items` theo thứ tự: `{ id: "chao", fresh: true }`, món của `GÓI` (không có `fresh`), `{ id: "bi_do", fresh: true }`, món của `SÚP` thêm `fresh: true`; `mealDetails` của kết quả khác `null` | R38; T13 |
| C10 | danh sách chỉ có `MEAL_GÓI`; `choices` là `mealChoices([{ ...GÓI, name: "Bột gói mới" }])` | `recentBowls` | một bát: `keys` là khóa của `GÓI` rồi "id bi_do", `label` là "Bột gói mới · bí đỏ" (tên đang có trong `own_foods`, không phải tên trong bữa) | R36; T12 |
| C11 | `FoodChooser`: `rows` là `choiceRows(mealChoices([GÓI, BÁNH]))`; `newKeys` có khóa của `BÁNH` và "id ngo"; chưa chọn gì | vẽ | nút của `BÁNH` ghi "Bánh ăn dặm" kèm nhãn "của nhà", không có nhãn "mới"; nút "Ngô" có nhãn "mới"; hai nhãn có cùng các lớp | R34; T10 |
| C12 | như C11, khóa của `GÓI` đang được chọn | vẽ | nút đó ghi "✓ Bột gói gạo sữa" kèm "của nhà", `aria-pressed="true"`, có `bg-ink` và `text-bg` | R34 |
| C13 | như C11, `reacted` có khóa của `GÓI` là "27/12"; chưa chọn gì | vẽ | nút đó ghi "! Bột gói gạo sữa" kèm "của nhà", có `bg-danger-soft` và `text-danger-ink` | R34 |
| C14 | `MealSheet`: `state.own` là `{ data: undefined }`; rồi `{ data: undefined, isError: true }` | vẽ | cả hai lần `FoodChooser` nhận `rows` bằng `choiceRows(catalogueChoices())` và không có chữ "của nhà"; `useOwnFoods` được gọi với `("b1", true)` | R115; T10 |
| C15 | `MealSheet`: `state.own.data` là `[GÓI, BÁNH]`; `state.logs.data` là `[MEAL1, MEAL_GÓI]`; `state.first.data` là `"2026-12-01T02:00:00.000Z"` | vẽ; rồi chọn khóa của `GÓI` | hàng `starch` bắt đầu bằng "Cháo", "Bột gói gạo sữa" và kết thúc bằng "Bánh ăn dặm"; `newKeys` có khóa của `BÁNH`, không có khóa của `GÓI`; `bowls` là "Bột gói gạo sữa · bí đỏ" rồi "Cháo · thịt lợn"; sau khi chọn: `present` là `["starch", "protein"]`, dòng kết luận "Thiếu rau quả và chất béo." | R33, R34, R35, R36; T10 |
| C16 | như C15, đã chọn khóa của `GÓI` và khóa của `BÁNH` | "Lưu" | `add` được gọi một lần; `details` là `{ items: [món của BÁNH thêm fresh: true, món của GÓI], amount: "some" }` | R38; T13 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/data/ownFoods.test.ts lib/data/restoredCache.test.ts lib/rules/meal.test.ts components/weaning`
Expected: G7, G8 xanh; C1–C16 đỏ (`lib/data/ownFoods.test.ts` đỏ vì chưa có module); mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm `lib/data/ownFoods.ts`, `ownChoices`, `mealChoices`, nhãn "của nhà", và cho `MealSheet` đọc món của nhà**

Notes:

- `lib/data/ownFoods.ts` theo mẫu `lib/data/medicineSchedules.ts:8-25`. Không phân trang: danh sách của một bé chỉ vài chục dòng. Truy vấn nào có dữ liệu cũng được chép xuống máy (`components/Providers.tsx:43-45`), nên danh sách đọc được khi mất mạng mà không phải làm gì thêm (G7).
- `ownChoices`: xếp theo tên bằng `localeCompare(…, "vi")`; `name` là tên đã cắt khoảng trắng; `item.groups` là `FOOD_GROUPS` lọc theo dòng, `item.allergens` là `ALLERGENS` lọc theo dòng (đúng thứ tự R20, R21, bỏ mã lạ); `group` là nhóm đầu tiên của `item.groups`. Bỏ dòng nào mà `mealDetails({ items: [item], amount: "some" })` là `null`: sau task này, bữa bị schema từ chối chỉ còn một lý do là hơn 20 món, nên câu "Chọn tối đa 20 món" của `MealSheet` vẫn đúng.
- G8 xanh ngay từ đầu vì hôm nay phiếu chưa biết món của nhà nào; nó ở đây để bắt một cách dựng sai: lấy tên trong bản chụp của bữa để vẽ bát, hay vẽ chip, cho một món không còn trong `own_foods` (R120).
- `orderedRows`, `newKeys`, `buildMeal`, `recentBowls` không đổi: chúng nhận `choices` nào cũng được. Thứ tự "món danh mục trước, rồi món của nhà theo tên" đến từ thứ tự của `mealChoices` và phép xếp ổn định sẵn có.
- Nhãn "của nhà": cùng thẻ và cùng lớp với nhãn "mới" (`components/weaning/FoodChooser.tsx:160-170`), cũng có dấu cách trước nhãn. Món có `own` thì ghi "của nhà" và không ghi "mới" (R34).
- `MealSheet`: gọi `useOwnFoods(babyId, true)`; `choices` là `mealChoices(own.data)` tính trong `useMemo` theo `own.data`. Khối `useMemo` tính sổ món, các hàng và các bát đã phụ thuộc `choices` (T22): đừng tính lại `choices` ở mỗi lần vẽ.
- `components/actions/quickactionsweaning.test.tsx:85` và `components/actions/instantsheet.test.tsx:26-35` vẽ `MealSheet` thật trong một `QueryClientProvider`: ở đó truy vấn mới chỉ được khai, không chạy (`renderToStaticMarkup` không tải gì), nên hai tệp đó không cần seam mới.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Màn "Món của nhà"

**Files:**

- Create: `lib/rules/ownFood.ts`, `components/weaning/OwnFoodSheet.tsx`
- Modify: `lib/data/ownFoods.ts`, `lib/data/errors.ts`, `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`
- Test: `lib/rules/ownFood.test.ts` (mới), `components/weaning/ownfoodsheet.test.tsx` (mới), `lib/data/ownFoods.test.ts`, `lib/data/errors.test.ts`, `components/weaning/foodchooser.test.tsx`, `components/weaning/mealsheet.test.tsx`

**Interfaces:**

- Consumes: Task 2 `ownFoodsKey`, `useOwnFoods`, `mealChoices`; `Sheet`, `useOnline`, `toVietnameseError`, `FOODS`.
- Produces:

```ts
// lib/rules/ownFood.ts
export type OwnFoodDraft = { name: string; groups: readonly FoodGroup[]; allergens: readonly Allergen[] };
export type OwnFoodInput = { name: string; groups: FoodGroup[]; allergens: Allergen[] };
// What stops "Lưu món", or null. `taken`: the names of the own foods this device knows.
export function ownFoodDraftError(draft: OwnFoodDraft, taken: readonly string[]): "Nhập tên món" | "Chọn ít nhất một nhóm chất" | "Đã có món tên này" | null;
// What is sent: the name trimmed, the groups in the order of FOOD_GROUPS, the allergens in the order of ALLERGENS.
export function ownFoodInput(draft: OwnFoodDraft): OwnFoodInput;

// lib/data/ownFoods.ts
// Adds one row on the server, online only; puts the new row in the cached list.
export function useAddOwnFood(babyId: string): UseMutationResult<OwnFoodRow, unknown, OwnFoodInput>;

// lib/data/errors.ts
// As toVietnameseError, but a unique violation (23505) reads "Đã có món tên này".
export function ownFoodErrorText(e: unknown): string;

// components/weaning/FoodChooser.tsx: one more prop, optional.
onAddOwn?: () => void;

// components/weaning/OwnFoodSheet.tsx
export function OwnFoodSheet(props: {
  babyId: string;
  taken: readonly string[];
  onSaved: (row: OwnFoodRow) => void;
  onClose: () => void;
}): React.JSX.Element;
```

**Test seams:** `lib/data/ownFoods.test.ts`: client thay thế có thêm `insert` và `single`; `useMutation` trả lại options của nó; `useQueryClient` trả một object ghi lại `setQueryData` và `invalidateQueries`. `components/weaning/ownfoodsheet.test.tsx`: thay `@/lib/data/ownFoods` (`useAddOwnFood` trả `{ mutate, isPending }` do test đặt) và `@/lib/hooks/useOnline` (như `components/illness/visitsheet.test.tsx:32`); `react` qua `withKeptState` và `Sheet` được ghi lại props mà vẫn được vẽ, như `components/weaning/mealsheet.test.tsx:29-62`; gõ tên bằng cách gọi `onChange` của `<input` tìm bằng `hostElements`. `components/weaning/mealsheet.test.tsx`: seam `@/lib/data/ownFoods` có thêm `useAddOwnFood` (ghi lại tham số, trả `{ mutate, isPending: false }` với `mutate` là hàm theo dõi), `@/lib/hooks/useOnline` trả `true`, và `OwnFoodSheet` được ghi lại props mà vẫn được vẽ bản thật, như `FoodChooser` và `Sheet` (`components/weaning/mealsheet.test.tsx:53-72`): dòng C37 đi qua cả hai phiếu thật.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G9 | — | `toVietnameseError({ code: "23505" })` | vẫn là "Đã có người bắt đầu trước." | giữ nguyên câu của các màn khác |
| G10 | `FoodChooser` không có `onAddOwn` | vẽ | không có chữ "Thêm món của nhà" | R39 |
| C17 | tên "", rồi tên "   "; `groups` là `["starch"]` | `ownFoodDraftError(draft, [])` | "Nhập tên món" cả hai lần | R40; T14 |
| C18 | tên "Bột gói"; `groups` rỗng | `ownFoodDraftError(draft, [])` | "Chọn ít nhất một nhóm chất" | R40; T14 |
| C19 | tên " bột GÓI gạo sữa "; `groups` là `["starch"]` | `ownFoodDraftError(draft, taken)` với `taken` lần lượt `["Bột gói gạo sữa"]`, `["Bột gói"]` | "Đã có món tên này"; rồi `null` | R40; T14 |
| C20 | tên "Bột gói gạo sữa"; `groups` rỗng; `taken` là `["Bột gói gạo sữa"]` | `ownFoodDraftError` | "Chọn ít nhất một nhóm chất" (thứ tự: tên trống, chưa chọn nhóm, trùng tên) | R40 |
| C21 | `{ name: "  Súp bí đỏ hộp ", groups: ["fat", "veg"], allergens: ["milk", "egg"] }` | `ownFoodInput` | `{ name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["egg", "milk"] }` | R16, R38 |
| C22 | server trả dòng `SÚP` | `mutationFn` của `useAddOwnFood("b1")` với `{ name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["milk"] }` | đúng một lần `insert` vào `own_foods` với `{ baby_id: "b1", name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["milk"] }`, kèm `select()` và `single()`; trả về `SÚP` | R17, R40 |
| C23 | server trả lỗi `{ code: "23505", message: "duplicate key" }` | như C22 | ném đúng object lỗi đó | R111 |
| C24 | — | `onSuccess(SÚP)` của `useAddOwnFood("b1")` | `setQueryData` được gọi với khóa `["own-foods", "b1"]` và một hàm; hàm đó đổi `[GÓI]` thành `[GÓI, SÚP]` và đổi `undefined` thành `[SÚP]`; `invalidateQueries` được gọi với `{ queryKey: ["own-foods", "b1"] }` | R40 |
| C25 | — | `ownFoodErrorText({ code: "23505" })`; rồi `ownFoodErrorText({ message: "Failed to fetch" })` | "Đã có món tên này"; rồi "Mất kết nối mạng, thử lại sau." | R111 |
| C26 | `FoodChooser` có `onAddOwn` là hàm theo dõi | vẽ; bấm nút "Thêm món của nhà" | đúng một `<button type="button"` ghi "Thêm món của nhà", đứng sau tên nhóm "Tinh bột" và trước hàng chip `aria-label="Tinh bột"`, có `min-h-11` và `text-accent-text`, không có `aria-pressed`; bấm thì `onAddOwn` được gọi một lần | R39; T14 |
| C27 | `OwnFoodSheet` vừa mở với `babyId` "b1", có mạng, `taken` rỗng | vẽ | `useAddOwnFood` được gọi với "b1". `Sheet` nhận `title` "Món của nhà", `art` "solids", `iconColor` "cat-solids", `dirty` `false`, và `onClose` chính là prop `onClose` của `OwnFoodSheet`. Trong thân phiếu, theo thứ tự: nhãn "Tên món" với một `<input` rỗng có `maxLength` 40; nhóm `aria-label="Trong món có"` có bốn nút "Tinh bột", "Đạm", "Rau quả", "Chất béo", đều `aria-pressed="false"`; dòng "Xem bảng thành phần trên vỏ hộp."; nhóm `aria-label="Chất dễ dị ứng, nếu có"` có chín nút theo thứ tự "Trứng", "Sữa bò", "Cá", "Tôm, cua", "Đậu phộng", "Lúa mì", "Đậu nành", "Mè", "Hạt cây", đều `aria-pressed="false"`. Chân phiếu có nút `type="submit"` ghi "Lưu món", không có `disabled`; không có chữ "Cần có mạng để lưu món của nhà." | R39; T14 |
| C28 | như C27 | bấm "Đạm", rồi "Sữa bò"; rồi bấm "✓ Đạm" | sau hai lần bấm đầu: hai nút đó ghi "✓ Đạm", "✓ Sữa bò", có `aria-pressed="true"`, `bg-ink`, `text-bg`, và `Sheet` nhận `dirty` `true`; sau lần bấm thứ ba nút lại ghi "Đạm" với `aria-pressed="false"` | R39; §5.3 |
| C29 | `taken` là `["Bột gói gạo sữa"]` | "Lưu món" khi: (a) chưa gõ gì; (b) tên "Súp", chưa chọn nhóm; (c) tên "bột gói GẠO sữa", đã chọn "Tinh bột" | dòng `role="alert"` lần lượt: "Nhập tên món", "Chọn ít nhất một nhóm chất", "Đã có món tên này"; ở (b), khi mới chỉ gõ tên, `Sheet` đã nhận `dirty` `true`; `mutate` không được gọi lần nào | R40; T14 |
| C30 | tên "  Súp bí đỏ hộp "; bấm "Chất béo", "Rau quả", "Sữa bò" (theo thứ tự đó) | "Lưu món"; rồi gọi `onSuccess(SÚP)` mà `mutate` nhận | `mutate` được gọi một lần với `{ name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["milk"] }`; sau `onSuccess`: `onSaved` được gọi một lần với `SÚP`, `onClose` không được gọi | R40; T14 |
| C31 | như C30, đã bấm "Lưu món" | gọi `onError({ code: "23505", message: "duplicate key" })` mà `mutate` nhận; rồi "Lưu món" lần nữa và gọi `onError({ message: "Failed to fetch" })` | dòng báo là "Đã có món tên này"; rồi "Mất kết nối mạng, thử lại sau."; `onSaved` không được gọi | R111; T14 |
| C32 | `useOnline` trả `false`; tên "Súp", đã chọn "Rau quả" | vẽ; rồi gọi `onSubmit` của form | nút "Lưu món" có `disabled`; có dòng "Cần có mạng để lưu món của nhà."; `mutate` không được gọi | R17, R40; T14 |
| C33 | `useAddOwnFood` trả `isPending: true` | vẽ | nút "Lưu món" có `aria-busy="true"` và `disabled` | R40 |
| C34 | `MealSheet` vừa mở; `state.own.data` là `undefined` | vẽ | `FoodChooser` nhận `onAddOwn` là một hàm; thân phiếu có chữ "Thêm món của nhà". Test có sẵn `B1 C8` bỏ "Thêm món của nhà" khỏi danh sách các chữ không được có, và tên của nó thêm ", B3 C34" | R39, R115 |
| C35 | `MealSheet`: `state.own.data` là `[GÓI]`; đã chọn "id chao" và đổi "Lượng" sang "Nhiều" | gọi `onAddOwn` mà `FoodChooser` nhận; vẽ | `OwnFoodSheet` được vẽ với `babyId` "b1" và `taken` là `["Bột gói gạo sữa"]`; `Sheet` duy nhất được vẽ có `title` "Món của nhà"; `FoodChooser` không được vẽ; `onClose` của `MealSheet` không được gọi | R39 |
| C36 | tiếp C35 | gọi `onClose` mà `Sheet` của màn "Món của nhà" nhận; vẽ | phiếu Ăn dặm được vẽ lại (`title` "Ăn dặm"): `selected` là `["id chao"]`, "Nhiều" vẫn `aria-pressed="true"`; `OwnFoodSheet` không được vẽ; `onClose` của `MealSheet` không được gọi | R39 |
| C37 | tiếp C35 | trên màn "Món của nhà" thật: gõ "Súp bí đỏ hộp", bấm "Rau quả", "Chất béo", "Sữa bò", rồi "Lưu món"; đặt `state.own.data` thành `[GÓI, SÚP]` rồi gọi `onSuccess(SÚP)` mà `mutate` của `useAddOwnFood` nhận; vẽ; rồi "Lưu" | `mutate` được gọi với `{ name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["milk"] }`. Sau `onSuccess`, phiếu Ăn dặm được vẽ lại: `selected` là "id chao" rồi khóa của `SÚP`; có nút "✓ Súp bí đỏ hộp" kèm "của nhà"; `present` là `["starch", "veg", "fat"]`. "Lưu": `add` được gọi với `items` là `[{ id: "chao" }, món của SÚP]` và `amount` "lots" (danh sách của R18 chưa tải nên không món nào mang `fresh`) | R38, R39, R40; T14 |
| C38 | `MealSheet`: `state.own.data` là `undefined` | gọi `onAddOwn` mà `FoodChooser` nhận; vẽ | `OwnFoodSheet` được vẽ với `taken` là `[]`; không lỗi nào bị ném | R115 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/ownFood.test.ts lib/data/ownFoods.test.ts lib/data/errors.test.ts components/weaning`
Expected: G9, G10 xanh; C17–C38 đỏ (hai tệp test mới đỏ vì chưa có module; `B1 C8, B3 C34` đỏ vì chưa có nút); mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm luật của bản khai, `useAddOwnFood`, nút "Thêm món của nhà", `OwnFoodSheet`, và nối vào `MealSheet`**

Notes:

- **Hai `Sheet`, không phải một.** `MealSheet` giữ một cờ trong state; khi cờ bật, nó trả về `<OwnFoodSheet … />` thay cho `<Sheet>` của nó. Các hook của `MealSheet` vẫn chạy, nên món đang chọn, "Lượng" và giờ còn nguyên khi quay về. Đừng dùng một `Sheet` rồi đổi `title` và `onClose`: `Sheet` đặt `closing` khi được đóng (`components/ui/Sheet.tsx:121`), gọi `onClose` lúc chuyển động trượt ra kết thúc (`:161`) và chỉ bỏ `closing` khi `<dialog>` đóng hẳn (`:133-139`); một `Sheet` còn `open` sau `onClose` sẽ nằm lại dưới mép màn hình. Test không thấy được lỗi này; bước 7 của Task 4 thì thấy.
- `dirty` của `OwnFoodSheet`: tên có chữ sau khi cắt khoảng trắng, hoặc đã chọn ít nhất một nhóm hay một chất dễ dị ứng. `Sheet` tự hỏi "Bỏ thay đổi?" khi đó.
- Không đặt con trỏ sẵn vào ô "Tên món" khi phiếu mở: bàn phím iOS bật lên ngay lúc phiếu trượt vào (xem `components/ui/Sheet.tsx:50-54`, `:150-156`).
- `useAddOwnFood`: `insert({ baby_id, …input }).select().single()`, lỗi thì ném như `lib/data/medicineSchedules.ts:47-52`. `onSuccess` của hook đặt dòng mới vào danh sách đang giữ rồi mới tới `onSuccess` truyền cho `mutate`, nên khi `onSaved` chạy, món mới đã có trong `choices` của `MealSheet`.
- `OwnFoodSheet` hỏi `ownFoodDraftError` trước, rồi gọi `mutate(ownFoodInput(bản khai), { onSuccess: onSaved, onError })`; `onError` ghi `ownFoodErrorText(lỗi)` vào dòng `role="alert"` ở chân phiếu, như `components/weaning/MealSheet.tsx:181-185`. Mất mạng thì không gọi `mutate`, kể cả khi form được gửi bằng phím Enter.
- `MealSheet` sau `onSaved(row)`: thêm `foodKey({ own: row.id })` vào cuối `selected`, tắt cờ. `taken` là tên các dòng của `own.data`, rỗng khi danh sách chưa tải (khi đó server là nơi chặn tên trùng).
- Hàng nhãn "Tinh bột" theo khung "Bữa bột mua sẵn (theo 1A)" của bản vẽ: `flex items-center justify-between gap-3`, nút chữ ở bên phải với `text-[13px] leading-[18px] font-semibold whitespace-nowrap text-accent-text`. Vùng bấm đủ 44 px: `inline-flex min-h-11 items-center` cùng `-mt-[13px] -mb-1.5`. Phần trên của nút lấn 13 px vào khoảng trống 16 px phía trên; phần dưới dừng đúng mép trên của hàng chip. Đừng dùng lề âm đều hai phía (`-my-[13px]`): nút sẽ lấn 7 px vào hàng chip, mà hàng đó đứng sau trong cây nên nhận lần chạm ở dải ấy. Hàng nhãn "Tinh bột" vì vậy cao 25 px, hơn ba hàng nhãn kia 7 px (bước 1 của Task 4 đo).
- Màn "Món của nhà" theo khung "Khai món của nhà một lần": các khối cách nhau `gap-4`; ô tên dùng `FIELD_LABEL`, `FIELD_INPUT` (`components/quick/styles.ts`); bốn nút nhóm trong `grid grid-cols-4 gap-1.5`, mỗi nút `min-h-11 rounded-full px-1 text-center text-xs leading-4 whitespace-nowrap` (chữ 12/16 như bốn ô nhóm của phiếu, không phải 13 px của bản vẽ); chín chip trong `flex flex-wrap gap-2`, kiểu chip của `FoodChooser` (`inline-flex min-h-11 items-center rounded-full px-4 text-[15px]`); nút đang chọn có `bg-ink font-semibold text-bg` và "✓ " trước tên, nút chưa chọn có `glass font-medium text-ink`; dòng "Xem bảng thành phần trên vỏ hộp." là `px-1 text-[13px] leading-[18px] text-muted`; nút "Lưu món" như nút "Lưu" của phiếu Ăn dặm (`block`, `min-h-14!`). Tên nhóm và tên chất dễ dị ứng lấy từ `FOODS.groups`, `FOODS.allergens`.
- Dòng "Cần có mạng để lưu món của nhà." có kiểu của `OfflineNote` (`components/OnlineOnly.tsx:23-29`), đặt ở chân phiếu, trên nút.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Kiểm cuối của plan B3

**Files:**

- Create rồi xóa, không commit: `app/fixture-b/page.tsx`, chép từ `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3-fixture.tsx.txt` (tệp đi kèm plan này)

- [x] **Step 1: Kiểu và test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3210.

- [x] **Step 2: Đặt trang fixture**

Chép tệp đi kèm plan, không gõ lại và không sửa: màn Hôm nay thật cho một em bé giả 212 ngày tuổi, có hai món của nhà trong bộ nhớ đệm, một bữa đã ăn món của nhà, và một đoạn trả lời thay server cho mọi yêu cầu tới `own_foods`.

Run: `mkdir -p app/fixture-b && cp docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3-fixture.tsx.txt app/fixture-b/page.tsx && wc -l < app/fixture-b/page.tsx && bun run typecheck`
Expected (not run here): `100`; `tsc --noEmit` không in lỗi. Lúc viết plan, trang này đã qua `tsc` trên một bản sao của nhánh tại `da0101f`, với `ownFoodsKey` viết thẳng ra vì `lib/data/ownFoods.ts` chưa có.

- [x] **Step 3: Build với địa chỉ Supabase giả, rồi chạy bản production ở cổng 3917**

Run: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:59999 NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture-anon-key-0123456789 bun run build > "${TMPDIR:-/tmp}/kb-b3-build.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-b3-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-b3-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-b && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-b`
Expected (not run here với mã của plan này): `exit 0`; một số từ 1 trở lên; `200`. Lúc viết plan, đúng lệnh này đã chạy trên một bản sao của nhánh tại `da0101f` có trang fixture này: `exit 0`, `1`, `200`. Đặt `TMPDIR` là thư mục nháp của phiên, không ghi vào `/tmp`. Số tệp là `0` nghĩa là bản build không dùng địa chỉ giả: dừng, không mở trang, ghi vào Execution Log và báo người dùng. Nếu công cụ shell của phiên dừng tiến trình nền khi lệnh kết thúc (phiên dựng plan B2b đã gặp): chạy phần `next start` như một lệnh nền riêng của phiên, và ghi vào tệp pid số của chính tiến trình `node`.

- [x] **Step 4: Đi thử trên trình duyệt**

Mở `http://localhost:3917/fixture-b` trong một tab mới. Mọi kết quả dưới đây là dự đoán (not run here). Script này (`kb_block js 1`) đọc outbox của trang và các yêu cầu tới `own_foods` mà trang đã tự trả lời:

```js
await (async () => {
  const { db, userId, calls } = window.kb;
  const mine = await db.outbox.where("userId").equals(userId).toArray();
  return JSON.stringify({ calls, outbox: mine.map((entry) => [entry.op, entry.row && entry.row.type, entry.row && entry.row.details]) });
})()
```

1. Bấm nút có `aria-label="Ghi lại"`, rồi "Ăn dặm" trong nhóm "Khác". Kỳ vọng: phiếu "Ăn dặm"; "Bát gần đây" có bốn bát, bát thứ ba ghi "Bột gói gạo sữa · bí đỏ" (không phải "Bột gói (tên cũ)"); bên phải nhãn "Tinh bột" có nút chữ "Thêm món của nhà"; hàng "Tinh bột" bắt đầu bằng "Cháo", "Bột gạo", "Khoai lang", "Bột gói gạo sữa", chip thứ tư có nhãn "của nhà" và không có "mới"; cuộn hàng đó tới cuối: chip cuối là "Bánh ăn dặm", có nhãn "của nhà". Rồi chạy dòng dưới. Kỳ vọng: `{"height":44,"top":true,"bottom":true}` (nút "Thêm món của nhà" cao 44 px và nhận lần chạm ở sát mép trên lẫn mép dưới của nó).

   `(() => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent === "Thêm món của nhà"); const r = b.getBoundingClientRect(); const at = (y) => document.elementFromPoint(r.left + r.width / 2, y) === b; return JSON.stringify({ height: Math.round(r.height), top: at(r.top + 2), bottom: at(r.bottom - 2) }); })()`

2. Bấm chip "Bột gói gạo sữa". Kỳ vọng: chip thành "✓ Bột gói gạo sữa", vẫn có "của nhà"; hai ô "✓ Tinh bột" và "✓ Đạm"; dòng "Thiếu rau quả và chất béo.".
3. Bấm "Thêm món của nhà". Kỳ vọng: phiếu "Ăn dặm" nhường chỗ cho phiếu "Món của nhà": ô "Tên món" rỗng; dưới "Trong món có" là bốn nút, chưa nút nào có "✓", rồi dòng "Xem bảng thành phần trên vỏ hộp."; dưới "Chất dễ dị ứng, nếu có" là chín chip theo thứ tự Trứng, Sữa bò, Cá, "Tôm, cua", Đậu phộng, Lúa mì, Đậu nành, Mè, Hạt cây; nút "Lưu món".
4. Bấm "Lưu món". Kỳ vọng: "Nhập tên món". Gõ "bột gói GẠO sữa", bấm "Lưu món": "Chọn ít nhất một nhóm chất". Bấm "Tinh bột", rồi "Lưu món": "Đã có món tên này". Chạy `kb_block js 1`: `calls` chưa có dòng nào bắt đầu bằng "POST".
5. Đổi tên thành "Món trùng", bấm "Lưu món". Kỳ vọng: "Đã có món tên này"; `calls` có "POST Món trùng: 409" (lần này server giả từ chối, như khi máy khác vừa khai cùng tên).
6. Đổi tên thành "Súp bí đỏ hộp"; bấm "✓ Tinh bột" để bỏ; bấm "Rau quả", "Chất béo", "Sữa bò"; bấm "Lưu món". Kỳ vọng: phiếu "Ăn dặm" hiện lại; "✓ Bột gói gạo sữa" vẫn được chọn; cuối hàng "Rau quả" có chip "✓ Súp bí đỏ hộp" kèm "của nhà"; cả bốn ô nhóm có "✓", dòng "Đủ 4 nhóm."; `calls` có "POST Súp bí đỏ hộp: 201", sau đó là một "GET" (danh sách được đọc lại sau khi thêm).
7. Bấm "Thêm món của nhà", gõ "Thử", rồi bấm nút "Đóng" của phiếu. Kỳ vọng: hỏi "Bỏ thay đổi?". Bấm "Bỏ thay đổi": phiếu "Ăn dặm" hiện lại trên màn hình (không nằm khuất dưới mép), hai món vẫn được chọn.
8. Bấm "Lưu". Kỳ vọng: phiếu đóng; toast "Đã ghi Ăn dặm · bột gói gạo sữa, súp bí đỏ hộp · vừa lúc HH:mm" kèm "Hoàn tác". Chạy `kb_block js 1`: `outbox` có đúng một mục, `["insert","solids",{"items":[{"own":"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01","name":"Bột gói gạo sữa","groups":["starch","protein"],"allergens":["milk"]},{"own":"<uuid của món mới>","name":"Súp bí đỏ hộp","groups":["veg","fat"],"allergens":["milk"],"fresh":true}],"amount":"some"}]` (thứ tự các khóa trong một món có thể khác).
9. Mở lại phiếu "Ăn dặm", bấm "Thêm món của nhà", gõ "Thử", rồi chạy `window.dispatchEvent(new Event("offline"))`. Kỳ vọng: nút "Lưu món" bị khóa và có dòng "Cần có mạng để lưu món của nhà.". Chạy `window.dispatchEvent(new Event("online"))`. Kỳ vọng: nút hết khóa, dòng đó mất. Đóng phiếu, chọn "Bỏ thay đổi".

Ghi vào Execution Log bước nào khác kỳ vọng và khác ra sao; nếu chỗ khác là do mã sai thì sửa mã, không sửa kỳ vọng. Nếu không nối được trình duyệt nào: ghi "Step 4 chưa chạy" vào Execution Log, để Status của plan là `approved`, và nêu trong báo cáo.

- [x] **Step 5: Dọn**

Trong tab của trang fixture chạy `kb_block js 2`, rồi đóng tab. Phần lệnh shell dưới đây chạy cả khi Step 4 không chạy được.

```js
await (async () => {
  const { db, userId } = window.kb;
  const mine = await db.outbox.where("userId").equals(userId).toArray();
  await db.outbox.bulkDelete(mine.map((entry) => entry.id));
  await db.kv.delete("react-query");
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((worker) => worker.unregister()));
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
  return JSON.stringify({ removed: mine.length, workers: workers.length, caches: names.length });
})()
```

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-b3-start.pid")"; rm -rf app/fixture-b .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-b3-build2.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; git status --short | grep -c "fixture-b"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected (not run here): `tsc --noEmit` không in lỗi; `exit 0`; `0`; `0`; `000`. Tức là: bản build cuối là bản build thường (không còn địa chỉ giả, không còn trang fixture), không còn tệp nào của trang fixture, và cổng 3917 đã trống. Phải xóa cả `.next/types`: bản build có trang fixture để lại ở đó một tệp trỏ tới trang, và `tsconfig.json` đọc thư mục đó.

- [x] **Step 6: Soát bảng Requirement Coverage, đặt Status, báo cáo**

Theo luật 6: với từng yêu cầu và từng test của bảng, nêu test đã chứng minh nó và kết quả. Báo cáo nêu riêng: bước nào của Step 4 khác kỳ vọng; điều chưa ai xem trên điện thoại (M3 là việc của người dùng, sau khi cả mốc B xong); và rằng T22 chưa đo lại (plan B4). Status của spec để nguyên: plan B4 và các mốc C–F chưa dựng.

---

## Execution Log

- 2026-12-30 · Task 1, Step 2: ngoài lần thử plan nêu (bỏ danh sách khi `isFetching`: G1 đỏ), đã thử thêm bốn kiểu, mỗi kiểu đúng một dòng G đỏ: bỏ danh sách khi `isError` (G2), bỏ ngày bữa đầu khi `isFetching` (G3), khi `isError` (G4), bỏ phép kiểm 20 món (G6). Sau mỗi lần, `components/weaning/MealSheet.tsx` được chép lại từ bản gốc (cùng mã băm, `git diff --stat` in 0 dòng). G5 không có kiểu sửa sai nào tương ứng trong `MealSheet`: việc lọc theo loại nằm trong các luật thuần, và bỏ phép lọc đó cũng không đổi kết quả vì `details` của loại khác không đọc được thành bữa có món; G5 giữ cho phiếu không lỗi và không tính nhầm khi danh sách có log loại khác. G1 và G2 kiểm thêm rằng sau "Lưu" không có hẹn giờ nào đang chờ (`vi.getTimerCount()` là 0). Chú thích trên test G6 đổi từ "Not a row of the plan" sang "R130 (T34)"; thân test không đổi.
- 2026-12-30 · Task 2, dòng C14: dòng ghi "không có chữ "của nhà"", còn dòng C34 (Task 3) đòi chính phiếu đó, cũng lúc danh sách chưa tải, có nút "Thêm món của nhà" (R115), mà chữ của nút chứa "của nhà". Test C14 vì vậy kiểm đúng điều dòng muốn nói: không phần tử nào có chữ là đúng "của nhà", tức không chip nào mang nhãn, thay vì cấm cả chuỗi con. Không đổi gì người dùng thấy.
- 2026-12-30 · Task 2, Step 2, ba điều plan để ngỏ: `fetchOwnFoods` xin thứ tự `created_at` như `medicine_schedules` (dòng C1 cho phép; thứ tự trên phiếu vẫn do `ownChoices` xếp theo tên); hai tên xếp ngang nhau theo `localeCompare(…, "vi")` thì xếp tiếp theo khóa của món, để thứ tự chip không phụ thuộc thứ tự các dòng được trả về; tên trong bản chụp của bữa là tên đã cắt khoảng trắng, giống tên trên chip. Step 1 và Step 3 đúng như Expected: 283 tệp, 3232 test.
- 2026-12-30 · Task 3, Step 1 và Step 3 đúng như Expected (Step 3: 285 tệp, 3255 test, `tsc` sạch). Step 2, những điều plan để ngỏ: (a) `onSuccess` của `useAddOwnFood` không trả về lời hứa của `invalidateQueries`, nên `onSaved` chạy ngay sau khi dòng mới vào danh sách đang giữ, không chờ lần đọc lại (React Query chờ lời hứa mà `onSuccess` của hook trả về); hàm cập nhật thay dòng cùng `id` nếu danh sách đã có nó (một lần đọc về trước), không nhân đôi; C24 kiểm cả hai. (b) `submit` của `OwnFoodSheet` bỏ qua khi mất mạng và cả khi một lần ghi đang chạy (phím Enter gửi form không qua nút). (c) Ở chân phiếu, dòng `role="alert"` đứng trên dòng "Cần có mạng để lưu món của nhà.", dòng này sát nút. (d) Test: trong `components/weaning/mealsheet.test.tsx`, bản thay của `OwnFoodSheet` gọi ba `useState()` không ai đặt trước khi vẽ bản thật, vì `testState` phân biệt state theo thứ tự gọi và hai phiếu được vẽ lần lượt ở cùng một chỗ: không có chúng thì tên vừa gõ ở màn "Món của nhà" rơi vào ba state của `Sheet` thuộc phiếu Ăn dặm ở lần vẽ sau (phiếu sẽ được vẽ như đang đóng và đang hỏi "Bỏ thay đổi?"); `render()` của tệp đó đặt lại `seen.chooser`, `seen.ownSheet` và danh sách `Sheet` trước mỗi lần vẽ.
- 2026-12-30 · Task 4, Step 1–3: Step 1: `tsc` sạch, 285 tệp / 3255 test. Step 2 và Step 3, các dòng "not run here": đúng như dự đoán. Trang fixture dài 100 dòng, giống hệt tệp đi kèm (`cmp`) và qua `tsc`; build với địa chỉ giả thoát 0, `/fixture-b` là trang tĩnh, 1 tệp của `.next/static` có `127.0.0.1:59999`, và (kiểm thêm, chỉ đếm) không tệp nào của `.next/static` hay `.next/server` có tên miền `supabase.co`; `next start` ở cổng 3917 trả 200. Build và server là hai lệnh nền riêng của phiên (`echo $$ > tệp pid && exec node node_modules/next/dist/bin/next start -p 3917`, nên tệp pid giữ pid của chính tiến trình node); `TMPDIR` là thư mục nháp của phiên.
- 2026-12-30 · Sau Task 3, trong lúc chờ build: tự thử 65 kiểu làm hỏng mã của Task 2 và Task 3, mỗi lần một kiểu, tệp được chép lại ngay sau mỗi lần (xong thì `git status` chỉ còn tệp test đang sửa và thư mục fixture). 64 kiểu bị test bắt. Kiểu duy nhất lọt là lề âm đều hai phía của nút "Thêm món của nhà", đúng điều plan nói test không thấy; nay C26 ghim (xem dòng về chỗ plan sai bên dưới). Trước lượt đó đã thêm bốn kỳ vọng vào C28, C29, C31, C33 cho những điều plan để ngỏ: chỉ chọn một nhóm đã là "có nhập", tên toàn dấu cách thì chưa, dòng báo lỗi mất khi bấm "Lưu món" lần nữa, và gửi form lần hai trong lúc một lần ghi đang chạy thì không ghi gì.
- 2026-12-30 · Task 4, Step 4, trình duyệt: Claude in Chrome không nối được (`tabs_context_mcp` báo "not connected" hai lần, `list_connected_browsers` trả danh sách rỗng). Hỏi người dùng bằng một thẻ câu hỏi; họ chọn "Use the Browser pane (Recommended)". Step 4 và phần trình duyệt của Step 5 vì vậy chạy trong khung Browser của app Claude, không phải trong Chrome của người dùng: ở 390×844 (đo thêm ở 375×812), theme Ban đêm vì đã quá 21 giờ (xem thêm theme Hồng dịu). Console của trang có lỗi đăng ký service worker của khung (như ở plan B2b) và một lỗi WebSocket tới `ws://127.0.0.1:59999/realtime/v1/websocket`, tức địa chỉ giả, không ai nghe.
- 2026-12-30 · Task 4, Step 4: cả 9 bước đúng kỳ vọng, không bước nào khác. Bước 1: bốn bát, bát thứ ba là "Bột gói gạo sữa · bí đỏ"; hàng Tinh bột là Cháo, Bột gạo, Khoai lang, "Bột gói gạo sữa" (nhãn "của nhà", không "mới"), rồi các món có nhãn "mới", cuối là "Bánh ăn dặm" (nhãn "của nhà"); dòng đo trả `{"height":44,"top":true,"bottom":true}`. Bước 2: "✓ Bột gói gạo sữa" còn nhãn, hai ô "✓ Tinh bột" và "✓ Đạm", dòng "Thiếu rau quả và chất béo.". Bước 3: chỉ còn một `<dialog>` đang mở, tiêu đề "Món của nhà" (phiếu Ăn dặm đã rời khỏi trang), ô tên rỗng và không được đặt con trỏ, bốn nút và chín chip đúng thứ tự, chưa cái nào được chọn, có dòng "Xem bảng thành phần trên vỏ hộp." và nút "Lưu món". Bước 4: lần lượt "Nhập tên món", "Chọn ít nhất một nhóm chất", "Đã có món tên này"; `calls` chưa có dòng "POST" nào. Bước 5: "Đã có món tên này"; `calls` có "POST Món trùng: 409". Bước 6: phiếu Ăn dặm hiện lại, "✓ Bột gói gạo sữa" vẫn được chọn, chip cuối hàng Rau quả là "✓ Súp bí đỏ hộp" kèm "của nhà", cả bốn ô có "✓", dòng "Đủ 4 nhóm."; `calls` thêm "POST Súp bí đỏ hộp: 201" rồi "GET". Bước 7: hỏi "Bỏ thay đổi?"; sau "Bỏ thay đổi", tấm phiếu Ăn dặm nằm từ 93 đến 836 px trên màn cao 844 px, không mang `data-closing`, hai món vẫn được chọn. Bước 8: phiếu đóng, toast "Đã ghi Ăn dặm · bột gói gạo sữa, súp bí đỏ hộp · vừa lúc 23:18" kèm "Hoàn tác"; outbox có đúng một mục `["insert","solids",{"items":[{"own":"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01","name":"Bột gói gạo sữa","groups":["starch","protein"],"allergens":["milk"]},{"own":"<uuid của món mới>","name":"Súp bí đỏ hộp","groups":["veg","fat"],"allergens":["milk"],"fresh":true}],"amount":"some"}]`. Bước 9: sau sự kiện `offline`, nút "Lưu món" bị khóa và có dòng "Cần có mạng để lưu món của nhà." ngay trên nút; sau `online`, nút hết khóa và dòng đó mất; đóng phiếu, chọn "Bỏ thay đổi".
- 2026-12-30 · Task 4, Step 4, một chỗ plan sai, đã sửa theo luật 5: Notes của Task 3 cho hàng nhãn `flex items-center` và nút có `-mt-[13px] -mb-1.5`. Đo trên trang: hàng canh giữa phần còn lại của nút sau hai lề âm (25 px), mà tâm của nút cao hơn tâm phần đó 3,5 px, nên chữ "Thêm món của nhà" đứng cao hơn chữ "Tinh bột" 3,5 px (ở 390 px: tâm chữ 346,28 so với 349,78). Spec (R39) đặt nút ở "cuối dòng nhãn" và bản vẽ vẽ hai chữ trên một dòng. Sửa: thêm `pt-[7px]` cho nút (commit `65f9b77`). Đo lại trên bản build mới, ở 375 và 390 px: hai tâm chữ trùng nhau, nút vẫn cao 44 px, mép dưới vẫn trùng mép trên của hàng chip, mép trên cách hàng "Bát gần đây" 3 px, hàng nhãn vẫn cao 25 px, và dòng đo của bước 1 vẫn trả `{"height":44,"top":true,"bottom":true}`. Dòng C26 nay ghim ba lớp `-mt-[13px]`, `-mb-1.5`, `pt-[7px]`: đổi sang `-my-[13px]` hoặc bỏ `pt-[7px]` thì C26 đỏ. Bước 2–9 đi trên bản build trước khi thêm lớp này; sau khi thêm, đã đo lại bước 1 và đi lại đường thêm món (mục b của dòng dưới).
- 2026-12-30 · Task 4, Step 4, thấy thêm ngoài 9 bước, vẫn trên trang fixture: (a) mở lại phiếu sau bước 8 thì bát "Bột gói gạo sữa · súp bí đỏ hộp" đứng đầu "Bát gần đây", "Bột gói gạo sữa" lên thứ hai của hàng Tinh bột, "Súp bí đỏ hộp" lên thứ tư của hàng Rau quả (sau ba món danh mục đã ăn), và "Gần đây" có dòng "Ăn dặm · bột gói gạo sữa, súp bí đỏ hộp · vừa"; (b) phím Enter trong ô "Tên món": khi trang đã được báo mất mạng thì không gửi gì (`calls` rỗng), khi có mạng thì `calls` là "POST Cháo yến mạch gói: 201" rồi "GET", và phiếu Ăn dặm hiện lại với món mới đã chọn ở cuối hàng Tinh bột; (c) ở 375 px, chọn cả bốn nhóm và chín chất: mỗi nút nhóm rộng 74,8 px, chữ "✓ Chất béo" rộng 67,1 px, nằm trong nút (còn 3,85 px mỗi bên) nhưng rộng hơn phần trong lề `px-1` (66,8 px) 0,3 px, như ô nhóm của phiếu, tức A6 đạt sát nút (T20 là việc của mốc F); chip cao 44 px, chín chip xuống bốn hàng, không chữ nào bị cắt, thân phiếu và trang không có thanh cuộn ngang; (d) ở 375 px nhãn "Tinh bột" và nút cách nhau 131,5 px; (e) theme Hồng dịu: nút chữ màu `accent-text`, chip và nút nhóm đang chọn tô đậm có "✓", nhãn "của nhà" đọc được trên chip thường lẫn chip đang chọn; (f) dòng báo lỗi của màn "Món của nhà" còn đó trong lúc đổi tên hay đổi nhóm, cho tới lần "Lưu món" kế tiếp, như dòng báo của phiếu Ăn dặm.
- 2026-12-30 · Task 4, Step 5, các dòng "not run here": đúng như dự đoán. Script dọn trả `{"removed":1,"workers":0,"caches":0}` (mục outbox của bước 8; khung Browser không đăng ký được service worker nên không có gì để gỡ); kiểm lại sau 2,5 giây: outbox rỗng, bảng `kv` rỗng, localStorage và sessionStorage của cổng 3917 rỗng; rồi đóng tab (khung Browser đóng theo). Server dừng bằng `kill` theo tệp pid (tiến trình thoát mã 143); đã xóa `app/fixture-b`, `.next/dev/types`, `.next/types`; `tsc` sạch; build thường thoát 0, không còn `/fixture-b`, 0 tệp của `.next/static` có địa chỉ giả; `git status` không còn tệp fixture nào; cổng 3917 trả `000` (vì vậy cả chuỗi lệnh thoát mã 7 của `curl`, không phải của build). Chạy lại sau lần sửa của Step 4: `tsc` sạch (cả sau build cuối), 285 tệp / 3255 test.
- 2026-12-30 · Task 4, Step 6: đã soát bảng Requirement Coverage: mỗi dòng trong 48 dòng (G1–G10, C1–C38) có đúng một test mang số của nó, cả 48 xanh ở lần chạy cuối (285 tệp / 3255 test; nền là 282 / 3210). Test chứng minh từng yêu cầu được liệt kê trong báo cáo của phiên dựng (tệp `moc-b-b3-bao-cao.md` trong thư mục ghi chú của nhóm phiên). Bốn commit trên nhánh `feat/kim-bun-an-dam-b`, chưa gộp, chưa đẩy: `38afd4d` (Task 1), `47d95de` (Task 2), `c82b529` (Task 3), `65f9b77` (Task 4). Status của plan này: implemented 2026-12-30; Status của spec để nguyên vì plan B4 và các mốc C–F chưa dựng. Chưa ai xem trên điện thoại (M3 là việc của người dùng, sau khi cả mốc B xong); T22 chưa đo lại (plan B4); lần ghi `own_foods` lên server thật chưa từng chạy (trang fixture tự trả lời).
