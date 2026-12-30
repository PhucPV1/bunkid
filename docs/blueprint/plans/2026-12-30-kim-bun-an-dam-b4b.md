# Kim Bun — Ăn dặm, plan B4b: "Bản ghi" sửa được món, "Thêm bản ghi" theo pha, kiểm cuối mốc B Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, bấm một bữa có món trong Nhật ký hoặc "Gần đây" mở "Bản ghi" với cùng khối chọn món của phiếu Ăn dặm: đổi món, đổi lượng rồi lưu, mà món không còn hiện được, bản chụp cũ của món của nhà và dấu `fresh` cũ đều còn nguyên. "Thêm bản ghi" với loại Ăn dặm dùng khối chọn món khi pha là `open`. Cả mốc B được kiểm cuối: kiểu sạch, mọi test xanh, build thoát 0, đi thử trên một trang fixture, và phép đo T22 được đo lại với sáu ô.

**Architecture:** `LogEditSheet` vẫn là một component cho cả "Bản ghi" và "Thêm bản ghi". Nó có thêm "chế độ bữa có món": thay cho các ô cũ là `FoodChooser` và "Lượng", với các món đang chọn nằm trong state riêng. Ba truy vấn (danh sách của R18, ngày của bữa đầu tiên, món của nhà) được gọi ở mọi lần vẽ nhưng chỉ bật trong chế độ đó, và dữ liệu của truy vấn bị tắt không được dùng. Luật giữ nguyên món cũ nằm trong tệp luật thuần mới `lib/rules/mealEdit.ts`. Lần lưu đi qua đường `keep` sẵn có của `buildLogPatch`. Màn "Món của nhà" lại là một `Sheet` thứ hai, như ở phiếu Ăn dặm.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, supabase-js 2.118.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-b`, làm tiếp ngay sau plan B4a trên cùng nhánh. Nhánh chưa gộp vào `main`, chưa đẩy.

**Các plan của mốc B** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh):

| Plan | Nội dung | File |
| --- | --- | --- |
| B1, B2a, B2b, B3 | Khóa bữa không đọc được; công tắc xem thử; phiếu Ăn dặm; món của nhà | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b1.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2a.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3.md` (đã dựng) |
| B4a | Sáu ô ở Hôm nay; Ăn dặm trong nhóm "Ghi nhanh" của bảng nút cộng; dòng của Nhật ký; luật thuần của R50, R51 | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4a.md` (phải dựng xong trước plan này) |
| B4b | "Bản ghi" sửa được món; "Thêm bản ghi" theo pha; kiểm cuối của cả mốc B và đo lại T22 | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4b.md` |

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

- Tên mỗi test mới bắt đầu bằng `B4b G…` hoặc `B4b C…`. Số dòng chạy liền qua cả plan: G1–G6, C1–C30.
- Dữ liệu dùng chung của các bảng Cases:
  - `U1`, `U2`, `U3`, `U9` là `"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01"`, `"…1e02"`, `"…1e03"`, `"…1e09"`. "Khóa của `U1`" là `foodKey({ own: U1 })`.
  - Ba dòng `own_foods`: `GÓI` `{ id: U1, name: "Bột gói gạo sữa", groups: ["protein", "starch"], allergens: ["milk"] }`; `BÁNH` `{ id: U2, name: "Bánh ăn dặm", groups: ["starch"], allergens: ["wheat"] }`; `SÚP` `{ id: U3, name: "Súp bí đỏ hộp", groups: ["veg", "fat"], allergens: ["milk"] }`. "Món của `BÁNH`" là món mà một bữa lưu từ dòng đó hôm nay: `{ own: U2, name: "Bánh ăn dặm", groups: ["starch"], allergens: ["wheat"] }`; tương tự với `SÚP`.
  - `BỮA_SỬA`: log `solids` có `id` "m7", `started_at` 2026-12-29T02:00:00.000Z, `note` `null`, `details` là `{ items: [{ id: "chao" }, GÓI_CŨ, { id: "mon_da_bo" }, { id: "bi_do" }, ĐÃ_XÓA], amount: "little" }`, với `GÓI_CŨ` là `{ own: U1, name: "Bột gói (tên cũ)", groups: ["starch"], allergens: [], fresh: true }` và `ĐÃ_XÓA` là `{ own: U9, name: "Món đã xóa", groups: ["protein", "fat"], allergens: ["egg"] }`. Danh mục không có `mon_da_bo`; `own_foods` không có `U9`.
  - `BỮA_KHÁC`: bữa ngày 20/12/2026 (02:00Z) gồm `{ id: "chao" }`, `{ id: "bi_do" }`. `BỮA_KHÓ`: bữa không đọc được, `details` là `{ items: [{ id: "chao", grams: 20 }], amount: "some" }`.
  - `DANH_SÁCH_ĐỦ` là `[BỮA_SỬA, BỮA_KHÁC, một bữa ngày 25/12/2026 gồm { id: "ngo" }, một log reaction ngày 26/12/2026 có foods [{ id: "trung" }] và signs ["rash"]]`.
  - `SỬA_MỞ` là "Bản ghi" của `BỮA_SỬA` với `canModify` `true`, `weaningOpen` `true`, `state.own.data` là `[GÓI, BÁNH]`, `state.logs.data` là `[BỮA_SỬA, BỮA_KHÁC]`, `state.first.data` là "2026-12-01T02:00:00.000Z"; đồng hồ giả ở 2026-12-30T03:00:00.000Z.
- Plan này không đụng database, không chạy lệnh `supabase` nào và không đọc tệp `.env*` nào.
- **Tệp đi kèm và các khối mã của Task 4.** Trang fixture là một tệp riêng nằm cạnh plan: `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4b-fixture.tsx.txt` (đuôi `.txt` để `tsc` và Next không đọc nó ở chỗ đó). Các đoạn `js` lấy ra bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), không gõ lại: `kb_block js 1` của plan này đọc outbox; `kb_block js 2` của plan này dọn; script đo T22 là `kb_block js 2` của tệp plan B2b.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' "${3:-docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4b.md}"
}
kb_block js 1
kb_block js 2 docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md
```

- **Trình duyệt.** Theo luật của người dùng, dùng Claude in Chrome, trong một tab mới; thử lại một lần nếu lần đầu báo chưa nối, rồi hỏi người dùng trước khi dùng khung Browser của app (ngày 2026-12-30 Claude in Chrome không nối được với cả ba phiên). Trang fixture không cần đăng nhập và chạy ở cổng riêng 3917: mỗi cổng là một nguồn, có IndexedDB riêng. Không xóa cơ sở dữ liệu `be-yeu` của trình duyệt để dọn; chỉ dùng `kb_block js 2`. Các đoạn `js` bắt đầu bằng `await (async () => {`: dán thẳng vào công cụ chạy JavaScript của trình duyệt. Giữ tab của trang fixture ở phía trước trong lúc đo T22: Chrome làm chậm hẹn giờ ở tab bị che.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Luật sửa một bữa | Từ một bữa đã lưu và các món đang chọn tính được bữa sẽ lưu: món cũ giữ nguyên bản chụp và `fresh`, món không còn hiện được nằm lại ở cuối | luật thuần của R45; T15 (phần luật) |
| 2 — "Bản ghi" của một bữa có món | Bấm một bữa có món mở "Bản ghi" có khối chọn món và "Lượng"; đổi món rồi "Lưu" ghi đúng bữa đã sửa; người không được sửa vẫn chỉ xem | R43, R45, R121; phần "Bản ghi" của R18, R33, R34, R123, R130; T15 ("Bản ghi"), T19 (phần Hôm nay không gọi truy vấn của R18) |
| 3 — "Thêm bản ghi" theo pha | Ở pha `open`, "Thêm bản ghi" với loại Ăn dặm dùng khối chọn món và ghi bữa có món; ở pha khác vẫn bốn ô cũ | R44; T15 ("Thêm bản ghi") |
| 4 — Kiểm cuối mốc B | Kiểu sạch, mọi test xanh, build thoát 0; đi thử trên trang fixture: sáu ô, bảng nút cộng, Nhật ký, "Bản ghi", "Thêm bản ghi"; T22 đo lại với sáu ô | T22; A4; §5.4 |
| Not in this plan |  | M2, M3 (trên iPhone): người dùng. T20: mốc F. R41, R50–R61 và các trang của mốc C–E. Mọi R, T, M còn lại: plan B1–B4a |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R18: chỉ "Bản ghi" của một bữa có món dùng danh sách cả đời | `LogEditSheet` gọi ba hook truy vấn ở mọi lần vẽ, nhưng với một log khác, hoặc ở pha chưa `open`, hai truy vấn của R18 và R28 bị tắt (`enabled` là `false`) và bản máy đang giữ của chúng không được đọc | Hook không gọi có điều kiện được, và "Thêm bản ghi" đổi loại ngay trong một phiếu; truy vấn bị tắt không tải gì | assistant |
| R18 không kể "Thêm bản ghi" trong các nơi dùng danh sách cả đời | Ở pha `open`, "Thêm bản ghi" với loại Ăn dặm cũng đọc danh sách của R18 và kết quả của R28, chỉ trong lúc phiếu đang mở | R44 đòi phiếu này ghi bữa dạng mới bằng khối chọn món, và R38 đòi `fresh` tính theo danh sách đó | gap filled — assistant |
| R44: "Thêm bản ghi" dùng "khối chọn món" | Cùng khối với "Bản ghi" của R43: bốn ô nhóm, bốn hàng nhóm, nút "Thêm món của nhà", "Lượng"; không có "Bát gần đây" | Một khối cho cả hai chỗ của `LogEditSheet` | gap filled — assistant |
| R45 không nêu thứ tự `items` sau khi sửa | Món đang hiện theo thứ tự của R38 (nhóm, danh mục, rồi món của nhà theo tên); món không còn hiện được ở cuối, theo thứ tự cũ | R38 và câu "ở cuối `items`, theo thứ tự cũ" của R45 | gap filled — assistant |
| R45 không nói gì khi không đổi món nào | Không đổi món và không đổi lượng thì `details` được ghi lại nguyên như đang lưu | Đổi giờ hay ghi chú không được đụng tới món (D35); test "A2 C25" của mốc A giữ điều này | gap filled — assistant |
| R38 và R130 nói về phiếu Ăn dặm | "Bản ghi" và "Thêm bản ghi" dùng cùng hai câu: bỏ chọn hết món đang hiện thì "Chọn ít nhất một món"; hơn 20 món, kể cả món không hiện, thì "Chọn tối đa 20 món" | Cùng một giới hạn của R11 | gap filled — assistant |
| R35: ngày của bữa "theo giờ đang chọn" | Giờ đang sửa không hợp lệ thì chấm theo giờ đang lưu của bữa ("Thêm bản ghi": theo lúc này). Khi bữa đang sửa chính là bữa đầu tiên của bé, ngày bắt đầu tập ăn đi theo giờ mới của nó | Dời bữa đầu tiên thì 14 ngày tập ăn dời theo | gap filled — assistant |
| R44 không nói gì khi đổi loại trong "Thêm bản ghi" | Đổi loại thì các món đã chọn và "Lượng" về như lúc mới mở, như các ô khác của phiếu | `LogEditSheet` đã đặt lại các ô khi đổi loại | gap filled — assistant |
| T22: cách đo, và "không đạt thì danh sách đó chuyển sang khóa `["weaning", bé]`" | Đo bằng đúng script và cách đo của plan B2b, trên trang fixture của plan này (sáu ô). Không đạt thì tìm nguyên nhân, rồi dừng và báo người dùng; việc đổi khóa không nằm trong plan này | Để hai lần đo so được với nhau; đổi khóa là một thay đổi có test riêng, cần plan riêng (plan B2b đã ghi như vậy) | assistant; người dùng quyết khi việc đó xảy ra |
| §5.4: trạng thái cần dữ liệu giả thì dùng trang fixture | Bản build của bước đi thử trỏ Supabase tới một địa chỉ không ai nghe, và trang fixture tự trả lời mọi yêu cầu tới `own_foods`, như ở plan B3 | Không yêu cầu nào được tới database thật | assistant |

## Contracts with Other Plans

**Consumes, từ mốc A và plan B1–B4a:**

- Plan B4a: `weaningOpen` trong context của `QuickActionsProvider` (`HomeScreen` và `HistoryScreen` đọc nó qua `useQuickActions()`).
- `lib/rules/logDetails.ts`: `mealDetails`, `foodKey`, `type MealDetails`, `type MealItem`. `lib/rules/logForm.ts`: `lockedDetails`, `buildLogPatch` (đường `keep`).
- `lib/rules/meal.ts`: `type FoodChoice`, `type OwnFoodLike`, `type MealAmount`, `mealChoices`, `choiceRows`, `orderedRows`, `newKeys`, `buildMeal`, `mealGroups`, `mealVerdict`. `lib/rules/weaningHistory.ts`: `type FoodHistory`, `foodHistory`, `latestReactions`, `reactedDays`, `solidsTimes`, `learningStart`, `isLearningDay`.
- `lib/data/weaning.ts`: `useWeaningLogs`, `useFirstSolidsAt`. `lib/data/ownFoods.ts`: `useOwnFoods`. `components/weaning/FoodChooser.tsx`, `components/weaning/OwnFoodSheet.tsx`.
- Seam và hàm phụ của `components/history/logeditsave.test.tsx`, `components/history/logedit-locked.test.tsx` và `components/weaning/mealsheet.test.tsx`.

**Produces, cho các mốc C–E:**

- `lib/rules/mealEdit.ts`: `editChoices`, `chosenKeys`, `editedItems`.
- `LogEditSheet` và `LogSheets` nhận thêm prop tùy chọn `weaningOpen`. Trang Ăn dặm (mốc C) mở "Bản ghi" qua `LogSheets` thì đưa `weaningOpen` xuống như Hôm nay và Nhật ký.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Luật sửa một bữa

**Files:**

- Create: `lib/rules/mealEdit.ts`
- Test: `lib/rules/mealEdit.test.ts` (mới)

**Interfaces:**

- Consumes: `type MealDetails`, `type MealItem`, `foodKey`, `type FoodChoice`, `type OwnFoodLike`, `mealChoices`, `choiceRows`, `buildMeal`, `type FoodHistory`, `FOOD_GROUPS`.
- Produces:

```ts
// lib/rules/mealEdit.ts
// R45: the chips of "Bản ghi" for a meal (or of "Thêm bản ghi": meal null): the catalogue, then the
// family's own foods by name. An own food the meal holds that `own` does not have (it was deleted,
// or `own` has not loaded) is a chip made from the meal's own copy of it.
export function editChoices(meal: MealDetails | null, own?: readonly OwnFoodLike[]): FoodChoice[];

// The keys of the meal's foods that have a chip, in the meal's order: what is chosen when "Bản ghi" opens.
export function chosenKeys(meal: MealDetails, choices: readonly FoodChoice[]): string[];

// R38, R45: the foods as they would be saved.
// shown: the chosen foods, by group and then in the order of `choices`. A food the meal already had
// is its stored item, copy and `fresh` untouched; a food added now is the choice's item, with
// fresh: true when `history` does not have it (no history: never).
// hidden: the meal's foods that have no chip, in their old order.
export function editedItems(input: {
  meal: MealDetails | null;
  selected: readonly string[];
  choices: readonly FoodChoice[];
  history?: ReadonlyMap<string, FoodHistory> | null;
}): { shown: MealItem[]; hidden: MealItem[] };
```

**Test seams:** không thay gì; luật thuần.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | `details` của `BỮA_SỬA`; `own` là `[GÓI, BÁNH]` | `editChoices` | 52 lựa chọn: 49 món danh mục theo thứ tự danh mục, rồi ba món của nhà theo tên: "Bánh ăn dặm"; "Bột gói gạo sữa" (lấy từ `own_foods`: `item.groups` là `["starch", "protein"]`); "Món đã xóa" (lấy từ bữa: `key` là khóa của `U9`, `group` "protein", `item` bằng `ĐÃ_XÓA`) | R45; T15 |
| C2 | `details` của `BỮA_SỬA`; `own` là `undefined` | `editChoices` | 51 lựa chọn: danh mục, rồi "Bột gói (tên cũ)" (`group` "starch", `item` bằng `GÓI_CŨ`) và "Món đã xóa", cả hai lấy từ bữa | R45, R115 |
| C3 | `meal` là `null`; `own` là `[GÓI]` | `editChoices` | bằng `mealChoices([GÓI])` | R44 |
| C4 | `details` của `BỮA_SỬA`; `choices` của C1 | `chosenKeys` | "id chao", khóa của `U1`, "id bi_do", khóa của `U9`, theo thứ tự đó (`mon_da_bo` không có chip) | R45; T15 |
| C5 | `BỮA_SỬA`; `choices` của C1; `selected` là kết quả của C4; `history` có "id chao" | `editedItems` | `shown` theo thứ tự: `{ id: "chao" }`, `GÓI_CŨ` (còn nguyên tên cũ, `groups` `["starch"]` và `fresh: true`), `ĐÃ_XÓA`, `{ id: "bi_do" }`; `hidden` là `[{ id: "mon_da_bo" }]` | R45; T15 |
| C6 | như C5, `selected` có thêm "id ngo" và khóa của `U2`; `history` có "id chao", không có "id ngo" và khóa của `U2` | `editedItems` | `shown`: `{ id: "chao" }`, `{ id: "ngo", fresh: true }`, món của `BÁNH` thêm `fresh: true`, `GÓI_CŨ`, `ĐÃ_XÓA`, `{ id: "bi_do" }` | R38, R45; T15 |
| C7 | như C6 nhưng `history` là `null`; rồi không truyền `history` | `editedItems` | cả hai lần "id ngo" và món của `BÁNH` không có `fresh`; `GÓI_CŨ` vẫn có `fresh: true` | R45, R123 |
| C8 | như C5, `selected` bỏ "id chao" và khóa của `U9` | `editedItems` | `shown`: `GÓI_CŨ`, `{ id: "bi_do" }`; `hidden`: `[{ id: "mon_da_bo" }]` | R45 |
| C9 | như C5, `selected` rỗng | `editedItems` | `shown` rỗng; `hidden` vẫn là `[{ id: "mon_da_bo" }]` | R45 |
| C10 | `meal` là `null`; `choices` là `mealChoices([GÓI])`; `selected` là khóa của `U1`, "id bi_do", "id chao"; `history` có khóa của `U1` | `editedItems` | `shown` bằng `items` mà `buildMeal` trả với cùng `selected`, `choices`, `history` (và `amount` bất kỳ); `hidden` rỗng | R38, R44 |
| C11 | như C5, `selected` là "id chao" hai lần và "id khong_co" | `editedItems` | `shown` là `[{ id: "chao" }]` | R45 |
| C12 | bữa có `items` là `[{ id: "mon_la_2" }, { id: "chao" }, { id: "mon_la_1" }]` (danh mục không có hai id lạ); `choices` là `mealChoices()`; `selected` là `["id chao"]` | `editedItems` | `shown` là `[{ id: "chao" }]`; `hidden` là `[{ id: "mon_la_2" }, { id: "mon_la_1" }]` (thứ tự cũ, không xếp lại) | R45 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/mealEdit.test.ts`
Expected: C1–C12 đỏ (chưa có module).

- [x] **Step 2: Viết `lib/rules/mealEdit.ts`**

Notes:

- `editChoices`: bắt đầu từ `mealChoices(own)`; thêm một lựa chọn cho mỗi món của nhà trong bữa mà khóa chưa có trong đó, với `item` là chính bản chụp trong bữa, `name` là tên trong bản chụp và `group` là nhóm đầu tiên của bản chụp theo thứ tự `FOOD_GROUPS`. Các món của nhà (cả hai nguồn) xếp chung theo tên như `ownChoices` làm (`lib/rules/meal.ts:111-132`); món danh mục luôn đứng trước.
- `editedItems`: đi theo thứ tự của `buildMeal` (`lib/rules/meal.ts:190-208`): từng nhóm của `FOOD_GROUPS`, trong nhóm theo thứ tự của `choices`. Món mà bữa đã có thì trả đúng món đang lưu, không dựng lại từ `choice.item`: `buildMeal` dựng lại từ dòng `own_foods` hiện nay và đặt `fresh` theo `history`, cả hai đều sai với một món cũ.
- Hai hàm không kiểm giới hạn 20 món và không quyết "không đổi gì": đó là việc của phiếu (Task 2).

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: "Bản ghi" của một bữa có món

**Files:**

- Modify: `components/history/LogEditSheet.tsx`, `components/history/LogSheets.tsx`, `components/home/HomeScreen.tsx`, `components/history/HistoryScreen.tsx`, `lib/data/weaning.ts` (chỉ lời chú thích ở `:9-14`)
- Test: `components/history/logedit-meal.test.tsx` (mới), `components/history/logedit-locked.test.tsx`, `components/history/logeditsave.test.tsx`, `components/history/logsheets.test.tsx`, `components/home/homescreen.test.tsx`, `components/history/historyscreen.test.tsx`

**Interfaces:**

- Consumes: Task 1 `editChoices`, `chosenKeys`, `editedItems`; plan B4a `weaningOpen` của context; `useWeaningLogs`, `useFirstSolidsAt`, `useOwnFoods`, `FoodChooser`, `OwnFoodSheet`, `buildLogPatch`.
- Produces:

```ts
// components/history/LogEditSheet.tsx and components/history/LogSheets.tsx: one more prop, optional.
// Whether the phase of Ăn dặm on this device is open. Default false.
weaningOpen?: boolean;
```

**Test seams:** tệp mới `components/history/logedit-meal.test.tsx` thay: `react` qua `withKeptState`; `@/lib/data/logs` bằng ba hook ghi như `components/history/logeditsave.test.tsx:26-30`; `@/lib/data/weaning` và `@/lib/data/ownFoods` như `components/weaning/mealsheet.test.tsx:78-97` (ghi lại tham số, trả `state.logs`, `state.first`, `state.own`); `@/lib/hooks/useOnline`. `Sheet`, `FieldList` và `FoodChooser` được ghi lại props mà vẫn được vẽ; `OwnFoodSheet` được thay bằng một bản ghi lại props, có đệm `useState` như `components/weaning/mealsheet.test.tsx:110-127`. Các hàm phụ `row`, `render`, `pressSave`, `saved`, `alertOf`, `pickDay` viết theo hai tệp `components/history/logedit-locked.test.tsx:70-114` và `components/history/logeditsave.test.tsx:79-110`. Hai tệp đó không có `QueryClientProvider`: thêm vào mỗi tệp hai seam `@/lib/data/weaning`, `@/lib/data/ownFoods` (trả `{ data: undefined }`), nếu không chúng vỡ ngay khi `LogEditSheet` gọi ba hook. `components/home/homescreen.test.tsx` thêm seam `@/lib/data/weaning` (hai hàm theo dõi) cho G4. `components/history/logsheets.test.tsx` thay `./LogEditSheet` bằng bản ghi lại props (`seen.edit`).

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | hai test có sẵn "A2 C26" và "A2 C26, C26" của `components/history/logedit-locked.test.tsx` (bữa có món, không đổi gì, "Lưu") | thêm ", B4b G1" vào tên; thêm seam | vẫn xanh: `patch.details` chính là `details` đang lưu, kể cả khoảng trắng trong tên | R45, D35; T15 |
| G2 | hai test có sẵn "B1 C2" và "B1 C3" (bữa không đọc được) | thêm ", B4b G2" vào tên; thêm seam | vẫn xanh: không có ô nào của phiếu cũ, "Lưu" ghi lại `details` y nguyên; thêm kỳ vọng: không vẽ `FoodChooser` | R124; T33 |
| G3 | "Bản ghi" của `BỮA_SỬA` với `canModify` `false`; rồi của một log `reaction` đọc được | vẽ | cả hai lần không vẽ `FoodChooser`; lần đầu có dòng tóm tắt, ô "Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được." và `Sheet` không có `footer` | R58, R121; T15 |
| G4 | `HomeScreen` đã tải xong, không phiếu nào mở | vẽ | `useWeaningLogs` và `useFirstSolidsAt` không được gọi | R18, §5.1; T19 |
| C13 | `SỬA_MỞ` | vẽ | `useWeaningLogs` và `useFirstSolidsAt` được gọi với `("b1", true)`, `useOwnFoods` với `("b1", true)`. `FoodChooser` nhận: `selected` là "id chao", khóa của `U1`, "id bi_do", khóa của `U9`; `rows.starch` có "Cháo" đứng đầu và có "Bột gói gạo sữa"; `rows.protein` có "Món đã xóa"; `newKeys` có "id ngo", không có "id chao"; `present` đủ bốn nhóm; `verdict.text` "Đủ 4 nhóm."; `onAddOwn` là một hàm; không có prop `bowls` và không có chữ "Bát gần đây". "Ít" đang `aria-pressed="true"`. `FieldList` nhận `fields` rỗng; không có chữ "Món mới" | R43; T15 |
| C14 | `SỬA_MỞ` | bỏ chọn khóa của `U9` (qua `onToggle`); vẽ | `present` là `["starch", "veg"]`; dòng kết luận "Thiếu đạm và chất béo." (nhóm của món `U1` tính theo `GÓI_CŨ`, không theo dòng `own_foods` hiện nay) | R35, R45 |
| C15 | `SỬA_MỞ` | chọn thêm "id ngo", bỏ "id chao", đổi "Lượng" sang "Nhiều"; "Lưu" | `save` được gọi một lần với `id` "m7", `type` "solids" và `patch.details` là `{ items: [{ id: "ngo", fresh: true }, GÓI_CŨ, ĐÃ_XÓA, { id: "bi_do" }, { id: "mon_da_bo" }], amount: "lots" }`; `patch.started_at` là giờ đang lưu, `patch.note` là `null` | R38, R43, R45; T15 |
| C16 | `SỬA_MỞ` nhưng `state.logs.data` là `DANH_SÁCH_ĐỦ` | vẽ; chọn thêm "id ngo"; "Lưu" | `rows.starch` bắt đầu bằng "Cháo", "Ngô" (món đã ăn đứng trước món chưa ăn); `reacted` có "id trung" là "26/12"; trong `patch.details.items`, "ngo" không có `fresh` | R33, R34, R38 |
| C17 | `SỬA_MỞ` nhưng `state.logs.data` chỉ có `BỮA_SỬA` | vẽ | `newKeys` có "id ngo", không có "id chao" và "id bi_do": món của chính bữa đang sửa đã có trong một bữa của bé, nên không mang nhãn "mới" | R34 |
| C18 | `SỬA_MỞ` nhưng `weaningOpen` `false`, và hai truy vấn vẫn trả dữ liệu (bản máy đang giữ): `state.logs.data` là `DANH_SÁCH_ĐỦ` | vẽ; bỏ chọn khóa của `U9`; chọn thêm "id ngo"; "Lưu" | `useWeaningLogs` và `useFirstSolidsAt` được gọi với `("b1", false)`, `useOwnFoods` với `("b1", true)`; `rows.starch` bắt đầu bằng "Cháo", "Bột gạo" (thứ tự danh mục); `newKeys` rỗng; `reacted` rỗng; bát chưa đủ mà không có dòng kết luận; "ngo" được lưu không có `fresh` | R18, R43, R123; T15 |
| C19 | "Bản ghi" của một log `bottle`, `weaningOpen` `true`; rồi của `BỮA_KHÓ` | vẽ | cả hai lần ba hook được gọi với `("b1", false)`; không vẽ `FoodChooser` | R18, §5.1 |
| C20 | `SỬA_MỞ` | bỏ chọn cả bốn món đang chọn; "Lưu" | dòng `role="alert"` ghi "Chọn ít nhất một món"; `save` không được gọi | R38, R45 |
| C21 | `SỬA_MỞ` | chọn thêm 16 món danh mục (thành 20 món đang chọn, 21 món kể cả `mon_da_bo`); "Lưu" | dòng báo "Chọn tối đa 20 món"; `save` không được gọi | R130 |
| C22 | `SỬA_MỞ` | gọi `onAddOwn` mà `FoodChooser` nhận; vẽ | `OwnFoodSheet` được vẽ với `babyId` "b1" và `taken` là `["Bột gói gạo sữa", "Bánh ăn dặm"]`; `Sheet` của "Bản ghi" không được vẽ | R39, R43 |
| C23 | tiếp C22; `state.own.data` thành `[GÓI, BÁNH, SÚP]` | gọi `onSaved(SÚP)` mà `OwnFoodSheet` nhận; vẽ; rồi "Lưu" | "Bản ghi" được vẽ lại, `selected` có thêm khóa của `U3`; `patch.details.items` có món của `SÚP` thêm `fresh: true`, đứng sau `{ id: "bi_do" }` và trước `{ id: "mon_da_bo" }` | R40, R43, R45 |
| C24 | "Bản ghi" của một bữa `[chao]` lúc 2026-12-10T02:00:00.000Z; `weaningOpen` `true`; `state.logs.data` chỉ có bữa đó; `state.first.data` đúng là giờ đó | đổi ngày của bữa sang 2026-12-29 (`pickDay`); vẽ | dòng kết luận là "Đang tập ăn, chưa chấm thiếu." (bữa đang sửa là bữa đầu tiên: ngày bắt đầu tập ăn đi theo giờ mới của nó) | §7.0, R35 |
| C25 | `LogSheets` có `weaningOpen` `true`, `sheet` là một log; rồi không có `weaningOpen` | vẽ | `LogEditSheet` nhận `weaningOpen` `true`; rồi không phải `true` | R43, R44 |
| C26 | `HomeScreen` và `HistoryScreen`, `useQuickActions` trả thêm `weaningOpen: true` | vẽ | ở cả hai màn `LogSheets` nhận `weaningOpen` `true` | R43, R44 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/history components/home/homescreen.test.tsx`
Expected: G1–G4 xanh; C13–C26 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm chế độ bữa có món vào `LogEditSheet`, và đưa `weaningOpen` từ hai màn xuống**

Notes:

- **Khi nào.** Chế độ bữa có món bật khi `log` khác `null`, người dùng được sửa (`!readOnly`) và `mealDetails(log.details)` khác `null`; ở mọi pha (R43). Bữa có khóa `items` mà schema không nhận vẫn đi đường khóa sẵn có (`lockedDetails`, R124); `lockedDetails` và test của nó không đổi.
- **Ba hook, luôn được gọi.** `useWeaningLogs(babyId, bật && weaningOpen)`, `useFirstSolidsAt(babyId, bật && weaningOpen)`, `useOwnFoods(babyId, bật)`. Một truy vấn bị tắt vẫn trả bản máy đang giữ: khi cờ của nó là `false`, coi `data` là `undefined`. Sửa lời chú thích ở `lib/data/weaning.ts:9-14` cho đúng với R18: "Bản ghi" của một bữa có món cũng đọc danh sách, chỉ khi pha là `open`.
- **State mới:** các khóa đang chọn (lúc mở là `chosenKeys(bữa, editChoices(bữa, …))`), "Lượng" (lúc mở là `amount` của bữa), và cờ của màn "Món của nhà". `dirty` so với ảnh chụp `opened` (`components/history/LogEditSheet.tsx:105-128`): thêm các khóa (đã xếp) và "Lượng" vào cả hai vế. Bộ test không đo được `dirty` của phiếu này (`components/ui/testState.ts:18-20`); mục 6 và mục 8 của Step 4 ở Task 4 xem nó trên trình duyệt.
- **Khối chọn món:** `choices` là `editChoices(bữa, own.data)`; `history` là `foodHistory` của danh sách (kể cả bữa đang sửa: một món mới thêm vào thì bữa đang lưu chưa có, nên kết quả vẫn là "chưa có trong bữa nào khác"), hoặc `null` khi danh sách không được dùng; `rows` là `orderedRows(history, choices)`, `newKeys` là `newKeys(history, choices)`, `reacted` là `reactedDays(latestReactions(danh sách))`; không truyền `bowls`. Tính trong `useMemo` như `components/weaning/MealSheet.tsx:100-123`. `present` và `verdict` tính từ `shown` của `editedItems` (không truyền `history`). Vẽ khối ở chỗ của `FieldList`, và vẫn vẽ `FieldList` với `fields` rỗng: test "A2 C25" đang ghim điều đó.
- **Ngày để chấm:** giờ là `times.start` khi hợp lệ, không thì giờ đang lưu của bữa. Ngày bắt đầu tập ăn là `learningStart(firstAt, [bữa sớm nhất của danh sách đã bỏ log đang sửa, giờ đó])`, với `firstAt` là `undefined` khi cờ tắt, là `null` khi `first.data` bằng đúng `log.started_at` (bữa đang sửa là bữa đầu tiên: để các bữa trong tay quyết), không thì `first.data`.
- **"Lưu":** các khóa đang chọn đúng bằng tập lúc mở và "Lượng" không đổi thì `keep` là `log.details` như đang lưu. Không thì `shown` rỗng: báo "Chọn ít nhất một món"; `mealDetails({ items: [...shown, ...hidden], amount })` là `null`: báo "Chọn tối đa 20 món"; còn lại `keep` là object đó. Rồi gọi `buildLogPatch` như hôm nay (`:174-183`), với `keep` này: luật về giờ và ghi chú chạy nguyên.
- **Màn "Món của nhà":** một lần `return <OwnFoodSheet … />` sớm, đặt sau mọi hook của component, như `components/weaning/MealSheet.tsx:185-204`; `onSaved` thêm khóa của món mới vào các khóa đang chọn. Không bao giờ đổi nội dung của một `Sheet` đang mở (`components/ui/Sheet.tsx:121`, `:161`).
- **Chỉ xem** (`readOnly`) và log `reaction`: không đổi gì.
- `LogSheets` nhận `weaningOpen` và đưa cho `LogEditSheet`; `HomeScreen` và `HistoryScreen` đưa `actions.weaningOpen` cho `LogSheets`. `LogSheets` không có hook và có một `return null` ở đầu (`components/history/LogSheets.tsx:37`): đừng gọi `useWeaningPhase` trong đó.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: "Thêm bản ghi" theo pha

**Files:**

- Modify: `components/history/LogEditSheet.tsx`
- Test: `components/history/logedit-meal.test.tsx`

**Interfaces:**

- Consumes: Task 2 `weaningOpen` của `LogEditSheet` và `LogSheets`, chế độ bữa có món; Task 1 `editChoices`, `editedItems`.
- Produces: không có gì mới.

**Test seams:** như Task 2. Chọn loại bằng `pickType` (`components/history/logeditsave.test.tsx:74-77`).

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G5 | "Thêm bản ghi" (`log` là `null`), `weaningOpen` `false` | chọn loại "Ăn dặm"; vẽ | `FieldList` nhận bốn ô cũ ("Món", "Lượng", "Món mới", "Phản ứng (nếu có)") như hôm nay; không vẽ `FoodChooser` | R6, R44; T15 |
| G6 | "Thêm bản ghi", `weaningOpen` `true`, loại còn là "Bú mẹ" | vẽ | ba hook được gọi với `("b1", false)`; không vẽ `FoodChooser` | R18 |
| C27 | "Thêm bản ghi", `weaningOpen` `true`; `state.own.data` là `[GÓI]` | chọn loại "Ăn dặm"; vẽ | ba hook được gọi với `("b1", true)`; `FoodChooser` được vẽ với `selected` rỗng, `onAddOwn` là một hàm, không có `bowls`; dòng kết luận "Chưa chọn món nào."; "Vừa" đang `aria-pressed="true"`; `FieldList` nhận `fields` rỗng | R44; T15 |
| C28 | tiếp C27; `state.logs.data` là `[BỮA_KHÁC]` | chọn "id ngo", "id chao"; "Lưu" | `save` được gọi một lần với `id` `null`, `type` "solids" và `patch.details` là `{ items: [{ id: "chao" }, { id: "ngo", fresh: true }], amount: "some" }` | R38, R44; T15 |
| C29 | tiếp C27, chưa chọn món nào | "Lưu" | dòng báo "Chọn ít nhất một món"; `save` không được gọi | R38, R44 |
| C30 | tiếp C27, đã chọn "id chao" và đổi "Lượng" sang "Nhiều" | đổi loại sang "Bú bình" rồi về "Ăn dặm"; vẽ | `selected` rỗng; "Vừa" đang `aria-pressed="true"` | R44 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/history`
Expected: G5, G6 xanh; C27–C30 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Bật chế độ bữa có món cho "Thêm bản ghi"**

Notes:

- Với `log` là `null`, chế độ bữa có món bật khi loại đang chọn là `solids` và `weaningOpen` là `true`. Lúc đó: các khóa đang chọn rỗng, "Lượng" là "Vừa", `choices` là `editChoices(null, own.data)`, `history` là `foodHistory` của cả danh sách, và `editedItems({ meal: null, … })` cho đúng bữa mà phiếu Ăn dặm sẽ lưu (Task 1, C10). Không có "Bát gần đây".
- Đổi loại (`components/history/LogEditSheet.tsx:322-342`) đặt lại các khóa đang chọn và "Lượng", cùng lúc với các ô khác.
- "Lưu" đi đúng đường của Task 2; giờ, ngày và ghi chú là của phiếu này. Ở pha chưa `open`, loại Ăn dặm vẫn là bốn ô cũ và ghi bữa kiểu cũ (R6).

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Kiểm cuối mốc B

**Files:**

- Create rồi xóa, không commit: `app/fixture-b/page.tsx`, chép từ `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4b-fixture.tsx.txt` (tệp đi kèm plan này)

- [x] **Step 1: Kiểu và test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3255.

- [x] **Step 2: Đặt trang fixture**

Chép tệp đi kèm plan, không gõ lại và không sửa: màn Hôm nay thật (hoặc Nhật ký với `?v=history`) cho một em bé giả 212 ngày tuổi (đổi được bằng `?age`), có năm dòng gần đây (một lần thay tã, ba bữa có món, một bữa kiểu cũ), hai món của nhà, và một đoạn trả lời thay server cho mọi yêu cầu tới `own_foods`.

Run: `mkdir -p app/fixture-b && cp docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4b-fixture.tsx.txt app/fixture-b/page.tsx && wc -l < app/fixture-b/page.tsx && bun run typecheck`
Expected (not run here với mã của plan B4a và B4b): `133`; `tsc --noEmit` không in lỗi. Lúc viết plan, trang này đã qua `tsc` trên một bản sao của nhánh tại `65f9b77`: nó chỉ dùng những module đã có từ plan B3.

- [x] **Step 3: Build với địa chỉ Supabase giả, rồi chạy bản production ở cổng 3917**

Run: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:59999 NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture-anon-key-0123456789 bun run build > "${TMPDIR:-/tmp}/kb-b4-build.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-b4-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-b4-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-b && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-b`
Expected (not run here): `exit 0`; một số từ 1 trở lên; `200`. Phiên dựng plan B3 đã chạy đúng cách này với trang fixture của nó và ra kết quả đó. Đặt `TMPDIR` là thư mục nháp của phiên, không ghi vào `/tmp`. Số tệp là `0` nghĩa là bản build không dùng địa chỉ giả: dừng, không mở trang, ghi vào Execution Log và báo người dùng. Nếu công cụ shell của phiên dừng tiến trình nền khi lệnh kết thúc: chạy phần `next start` như một lệnh nền riêng của phiên, và ghi vào tệp pid số của chính tiến trình `node`.

- [x] **Step 4: Đi thử trên trình duyệt**

Mở `http://localhost:3917/fixture-b` trong một tab mới. Mọi kết quả dưới đây là dự đoán (not run here). Script này (`kb_block js 1`) đọc outbox của trang và các yêu cầu tới `own_foods`:

```js
await (async () => {
  const { db, userId, calls } = window.kb;
  // Oldest first: the index hands the entries back by their random ids.
  const mine = (await db.outbox.where("userId").equals(userId).toArray()).sort((a, b) => a.createdAt - b.createdAt);
  return JSON.stringify({ calls, outbox: mine.map((entry) => [entry.op, entry.row && entry.row.type, entry.row && entry.row.details]) });
})()
```

1. Chạy dòng đo dưới. Kỳ vọng: `[["Thay tã",52,52],["Bú bình",52,52],["Ăn dặm",52,52],["Thuốc",52,52],["Tắm",52,52],["Khác",52,52]]`.

   `(() => { const grid = [...document.querySelectorAll("h2")].find((h) => h.textContent === "Ghi nhanh").nextElementSibling; return JSON.stringify([...grid.querySelectorAll("button")].map((b) => { const r = b.firstElementChild.getBoundingClientRect(); return [b.textContent, Math.round(r.width), Math.round(r.height)]; })); })()`

2. Bấm ô "Ăn dặm" của hàng "Ghi nhanh". Kỳ vọng: phiếu "Ăn dặm" có hàng "Bát gần đây" và bốn hàng nhóm. Đóng phiếu.
3. Bấm nút có `aria-label="Ghi lại"`. Kỳ vọng: mục "Ghi nhanh" có năm ô thành hai hàng, theo thứ tự "Bú bình", "Thay tã", "Ăn dặm", "Thuốc", "Tắm"; mục "Khác" có bốn ô "Triệu chứng", "Nhiệt độ", "Uống nước", "Ghi chú". Đóng bảng.
4. Bấm ô "Khác" của hàng "Ghi nhanh". Kỳ vọng: bảng chỉ có mục "Khác" với bốn ô đó, không có "Ăn dặm". Đóng bảng.
5. Trong "Gần đây", bấm dòng "Ăn dặm · cháo, bột gói (tên cũ), bí đỏ, món đã xóa · ít". Kỳ vọng: phiếu "Bản ghi" có bốn ô nhóm đều có "✓" và dòng "Đủ 4 nhóm."; các chip "✓ Cháo", "✓ Bột gói gạo sữa" (có nhãn "của nhà"), "✓ Bí đỏ", và trong hàng "Đạm" chip "✓ Món đã xóa" (có nhãn "của nhà"); dưới "Lượng", "Ít" đang được chọn; không có "Bát gần đây", không có ô "Món mới".
6. Bấm "✓ Món đã xóa". Kỳ vọng: ô "Đạm" và "Chất béo" thành viền đứt; dòng "Thiếu đạm và chất béo.". Bấm nút "Đóng" của phiếu. Kỳ vọng: hỏi "Bỏ thay đổi?". Bấm "Tiếp tục nhập".
7. Bấm chip "Yến mạch" (đang có nhãn "mới"), bấm "Nhiều", rồi "Lưu". Kỳ vọng: phiếu đóng, có toast kèm "Hoàn tác". Chạy `kb_block js 1`: `outbox` có đúng một mục, `["update",null,{"items":[{"id":"chao"},{"id":"yen_mach","fresh":true},{"own":"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01","name":"Bột gói (tên cũ)","groups":["starch"],"allergens":[],"fresh":true},{"id":"bi_do"},{"id":"mon_da_bo"}],"amount":"lots"}]`.
8. Bấm lại dòng đó trong "Gần đây" (nay ghi "Ăn dặm · cháo, yến mạch, bột gói (tên cũ), bí đỏ · nhiều"), rồi bấm "Thêm món của nhà". Kỳ vọng: phiếu "Món của nhà". Bấm nút "Đóng". Kỳ vọng: phiếu "Bản ghi" hiện lại trên màn hình (không nằm khuất dưới mép), bốn chip vẫn được chọn. Đóng phiếu: không hỏi gì.
9. Mở `http://localhost:3917/fixture-b?role=member`, bấm dòng "Ăn dặm · cháo, bột gói (tên cũ), bí đỏ, món đã xóa · ít". Kỳ vọng: phiếu "Bản ghi" chỉ có dòng tóm tắt và ô "Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được."; không có chip, không có nút "Lưu". Đóng phiếu.
10. Mở `http://localhost:3917/fixture-b?v=history` và bấm chip lọc "Ăn dặm" (lọc xong thì mọi buổi có bản ghi đều mở). Kỳ vọng, dưới dòng một của từng bữa: "Đủ 4 nhóm · bột gói (tên cũ) là món mới" (bữa có "món đã xóa"); "Thiếu đạm, rau quả và chất béo · ngô là món mới" (bữa "cháo, ngô"); "Đủ 4 nhóm" rồi ghi chú "ăn ngon" (bữa "cháo, thịt lợn, bí đỏ, dầu ăn"); bữa "Ăn dặm · Cháo bí đỏ · vừa" không có dòng nào như vậy.
11. Mở `http://localhost:3917/fixture-b?v=history&first=3` và bấm chip lọc "Ăn dặm". Kỳ vọng: bữa "cháo, ngô" chỉ còn "Ngô là món mới", không có chữ "Thiếu" (bữa đầu tiên cách đây 3 ngày: đang tập ăn); bữa có "món đã xóa" vẫn ghi "Đủ 4 nhóm · bột gói (tên cũ) là món mới".
12. Về `http://localhost:3917/fixture-b?v=history`, bấm nút có `aria-label="Thêm bản ghi cũ"`, rồi chạy dòng dưới để chọn loại "Ăn dặm". Kỳ vọng: dòng đó trả `"solids"`; phiếu "Thêm bản ghi" có dòng "Chưa chọn món nào.", bốn hàng nhóm và "Vừa" đang được chọn; không có ô "Món", không có "Bát gần đây". Bấm chip "Cháo", rồi "Lưu". Kỳ vọng: phiếu đóng; `kb_block js 1`: mục cuối của `outbox` là `["insert","solids",{"items":[{"id":"chao"}],"amount":"some"}]`.

   `(() => { const s = document.querySelector("dialog[open] select"); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(s, "solids"); s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`

13. Mở `http://localhost:3917/fixture-b?age=111` (pha `closed`) và chạy lại dòng đo của mục 1. Kỳ vọng: năm phần tử, `["Thay tã",58,58]`, `["Bú bình",58,58]`, `["Thuốc",58,58]`, `["Tắm",58,58]`, `["Khác",58,58]`. Bấm nút "Ghi lại": mục "Ghi nhanh" có bốn ô, "Ăn dặm" nằm ở mục "Khác". Đóng bảng. Mở `http://localhost:3917/fixture-b?age=111&v=history`, bấm chip lọc "Ăn dặm": không bữa nào có dòng "Đủ 4 nhóm", "Thiếu" hay "là món mới".

Ghi vào Execution Log bước nào khác kỳ vọng và khác ra sao; nếu chỗ khác là do mã sai thì sửa mã, không sửa kỳ vọng. Nếu không nối được trình duyệt nào: ghi "Step 4 và Step 5 chưa chạy" vào Execution Log, để Status của plan là `approved`, và nêu trong báo cáo.

- [x] **Step 5: Đo lại T22**

Mở `http://localhost:3917/fixture-b?logs=3000` trong tab đó, giữ tab ở phía trước, chờ trang hiện xong, rồi chạy script đo của plan B2b: `kb_block js 2 docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md`. Script chạy bốn lượt; mỗi lượt bấm ô "Tắm", "Lưu" của phiếu Tắm (`tileSave`), nút cộng, "Ăn dặm" trong bảng nút cộng, chip "Ngô" (`chip`) và "Lưu" của phiếu Ăn dặm (`save`), và ghi quãng dài nhất, tính bằng ms, mà luồng chính không nhận được một message.

Expected (not run here): một mảng JSON bốn phần tử; trong cả bốn lượt `tileSave`, `chip` và `save` không quá 16. Lần đo của plan B2b, năm ô và cùng 3000 bữa: lớn nhất 8,5; 4,9; 5,8. Ghi cả mảng vào Execution Log. Nếu một trong ba số vượt 16: tải lại trang và chạy lại script một lần. Vẫn vượt thì tìm nguyên nhân trước khi kết luận: kiểm rằng phiếu Ăn dặm và "Bản ghi" tính sổ món, các hàng và các bát trong `useMemo`; đo lại với dòng `persistQueryClientSubscribe` của trang fixture tạm bỏ đi. Do mã của mốc B thì sửa mã và đo lại. Do danh sách nằm dưới `["logs", bé]` hoặc do lần chép bộ nhớ đệm thì T22 không đạt: dừng lại, giữ nguyên mã, báo người dùng các con số (spec nêu hướng xử: chuyển danh sách sang khóa `["weaning", bé]`; việc đó cần plan riêng).

- [x] **Step 6: Dọn**

Trong tab của trang fixture chạy `kb_block js 2`, rồi đóng tab. Phần lệnh shell dưới đây chạy cả khi Step 4 và Step 5 không chạy được.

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

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-b4-start.pid")"; rm -rf app/fixture-b .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-b4-build2.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; git status --short | grep -c "fixture-b"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected (not run here): `tsc --noEmit` không in lỗi; `exit 0`; `0`; `0`; `000`. Tức là: bản build cuối là bản build thường (không còn địa chỉ giả, không còn trang fixture), không còn tệp nào của trang fixture, và cổng 3917 đã trống. Phải xóa cả `.next/types`: bản build có trang fixture để lại ở đó một tệp trỏ tới trang, và `tsconfig.json` đọc thư mục đó.

- [x] **Step 7: Soát bảng Requirement Coverage, đặt Status, báo cáo**

Theo luật 6: với từng yêu cầu và từng test của bảng, nêu test đã chứng minh nó và kết quả. Mốc B dựng xong ở đây, nên báo cáo nêu riêng: các số của T22 bên cạnh các số của plan B2b; bước nào của Step 4 khác kỳ vọng; và những gì của mốc B chưa ai xem trên điện thoại (M2 và M3 là việc của người dùng, sau khi mốc B lên `main` và mọi máy trong nhà đã mở app hai lần). Status của spec để nguyên: các mốc C–F chưa dựng.

---

## Execution Log

- 2026-12-31 · Task 1: Step 1 đúng như Expected (chưa có module nên cả tệp test không nạp được); Step 3: `tsc` sạch, 286 tệp / 3314 test. Step 2, những điều plan để ngỏ: (a) phép xếp theo tên của `ownChoices` là hàm riêng của `lib/rules/meal.ts`; `editChoices` chép lại đúng một dòng phép so đó (`localeCompare(…, "vi")`, bằng nhau thì theo khóa) thay vì sửa `meal.ts`, để task chỉ thêm đúng tệp nó nêu; dòng C1 và C2 ghim thứ tự; (b) `editedItems` trả chính món mà bữa đang giữ, không chép lại; (c) chip dựng từ bản chụp của bữa mang nguyên bản chụp đó làm `item`, kể cả `fresh` cũ (dòng C2).
- 2026-12-31 · Task 2: Step 1 đúng như Expected (G1–G4 xanh; C13–C26 đỏ, 15 test); Step 3: `tsc` sạch, 287 tệp / 3331 test. Một điều plan nói thiếu: còn một tệp thứ ba vẽ `LogEditSheet` thật, `components/history/logedit.test.tsx`; tệp đó có `QueryClientProvider` nên không cần seam nào và vẫn xanh. Step 2, những điều plan để ngỏ: (a) "đúng bằng tập lúc mở" so theo tập khóa đang chọn và "Lượng": bỏ chọn một món rồi chọn lại là không đổi gì, và `details` được ghi lại nguyên như đang lưu; (b) khi có đổi, kể cả chỉ đổi "Lượng", cả danh sách món được ghi theo thứ tự lưu (theo nhóm, món không hiện được ở cuối), và món cũ được ghi theo bản mà bản app này đọc ra (schema cắt khoảng trắng hai đầu tên món của nhà); (c) "bữa đang sửa là bữa đầu tiên" so theo thời điểm (`Date.parse`), không so chuỗi; (d) khi bữa đang sửa là bữa đầu tiên mà danh sách của R18 chưa tải, ngày bắt đầu tập ăn là ngày của giờ đang sửa (đúng luật của plan): dời bữa đó đi xa trong lúc ấy thì dòng kết luận có thể ghi "Đang tập ăn, chưa chấm thiếu." cho tới khi danh sách tải xong; (e) dòng báo lỗi còn đó cho tới lần "Lưu" kế tiếp, như phiếu Ăn dặm; (f) hàm `asAmount` của `MealSheet` là hàm riêng của tệp đó nên `LogEditSheet` có một bản giống hệt. Về test: G1 và G2 mỗi dòng là hai test có sẵn được thêm số của dòng, C26 là hai test (một ở mỗi màn); thêm kỳ vọng ngoài dòng ở C14 (ô giờ để trống: không lỗi khi vẽ, chấm theo giờ đang lưu), C21 (bỏ bớt một chip còn đúng 20 món thì lưu được), C22 (đóng màn "Món của nhà" thì "Bản ghi" hiện lại, các món còn nguyên) và C24 (danh sách còn một bữa khác thì bữa đó là ngày bắt đầu).
- 2026-12-31 · Task 3: Step 1 đúng như Expected (G5, G6 xanh; C27–C30 đỏ); Step 3: `tsc` sạch, 287 tệp / 3337 test. Step 2, điều plan để ngỏ: trên "Thêm bản ghi", ô giờ để trống thì dòng kết luận chấm theo lúc hiện tại (bảng Spec Deviations đã nêu) và không lỗi khi vẽ; đổi loại không xóa dòng báo lỗi đang có, như trước.
- 2026-12-31 · Sau Task 3, trước Task 4: tự thử 54 kiểu làm hỏng mã của plan B4a và B4b, mỗi lần một kiểu, tệp được chép lại ngay sau mỗi lần (xong thì `git status` sạch ngoài `docs/`). 52 kiểu bị test bắt. Hai kiểu lọt đã được ghim bằng test (commit `42ca603`, chỉ đổi tệp test; chạy lại hai kiểu đó thì test mới đỏ): chỉ đổi "Lượng" mà "Lưu" vẫn ghi lại `details` cũ (thêm vào C15); người chỉ được xem một bữa mà phiếu vẫn bật ba truy vấn (thêm vào C19). Không khởi động subagent soát chéo nào.
- 2026-12-31 · Task 4, Step 1–3: Step 1: `tsc` sạch, 287 tệp / 3337 test. Step 2 và Step 3, các dòng "not run here": đúng như dự đoán. Trang fixture dài 133 dòng, giống hệt tệp đi kèm (`cmp`) và qua `tsc`; build với địa chỉ giả thoát 0, `/fixture-b` là trang tĩnh, 1 tệp của `.next/static` có `127.0.0.1:59999`, `next start` ở cổng 3917 trả 200. Kiểm thêm (chỉ đếm và che tên): ba tệp `.js.map` của `.next/server` có chuỗi `supabase.co`, đều là tên ví dụ trong lời chú thích của thư viện supabase-js (`xyzcompany`, `example`, `myproject`, `project-ref`); không chuỗi nào có dạng tên một project thật. Build và server là hai lệnh riêng của phiên; server là lệnh nền `echo $$ > tệp pid && exec node node_modules/next/dist/bin/next start -p 3917`, nên tệp pid giữ pid của chính tiến trình node; `TMPDIR` là thư mục nháp của phiên.
- 2026-12-31 · Task 4, Step 4, trình duyệt: Claude in Chrome không nối được ở cả ba lần thử (đầu phiên và trước khi build: `tabs_context_mcp` báo "not connected"; ngay trước bước này: `list_connected_browsers` trả danh sách rỗng). Người dùng đã chọn "Use the Browser pane (Recommended)" trên thẻ câu hỏi đầu phiên. Step 4 và Step 5 vì vậy chạy trong khung Browser của app Claude, không phải trong Chrome của người dùng: bản build production ở cổng 3917, 390×844, theme Ban đêm (lúc đó khoảng 01:10 ngày 31/12). Console của trang chỉ có lỗi đăng ký service worker của khung (như ở plan B2b và B3) và lỗi WebSocket tới `ws://127.0.0.1:59999/realtime/v1/websocket`, tức địa chỉ giả; không có cảnh báo nào của React.
- 2026-12-31 · Task 4, Step 4: cả 13 bước đúng kỳ vọng, không bước nào khác. Bước 1: dòng đo trả `[["Thay tã",52,52],["Bú bình",52,52],["Ăn dặm",52,52],["Thuốc",52,52],["Tắm",52,52],["Khác",52,52]]`. Bước 2: phiếu "Ăn dặm" có "Bát gần đây" (bốn bát; bữa có món đã xóa không thành bát) và bốn hàng nhóm (12, 12, 18, 9 chip). Bước 3: mục "Ghi nhanh" có "Bú bình", "Thay tã", "Ăn dặm", "Thuốc", "Tắm" trên hai hàng; mục "Khác" có "Triệu chứng", "Nhiệt độ", "Uống nước", "Ghi chú". Bước 4: bảng chỉ có mục "Khác" với bốn ô đó. Bước 5: phiếu "Bản ghi", bốn ô nhóm đều có "✓", dòng "Đủ 4 nhóm."; đang chọn "✓ Cháo", "✓ Bột gói gạo sữa" (nhãn "của nhà"), "✓ Bí đỏ" và trong hàng "Đạm" là "✓ Món đã xóa" (nhãn "của nhà"); "Ít" đang chọn; không có "Bát gần đây", không có ô "Món mới"; tấm phiếu nằm từ 93 đến 836 px. Bước 6: ô "Đạm" và "Chất béo" thành viền đứt, dòng "Thiếu đạm và chất béo."; nút "Đóng" hỏi "Bỏ thay đổi?"; "Tiếp tục nhập" đưa về phiếu. Bước 7: chip "Yến mạch" có nhãn "mới"; sau "Nhiều" và "Lưu" phiếu đóng, toast "Đã sửa Ăn dặm · cháo, yến mạch, bột gói (tên cũ), bí đỏ · nhiều" kèm "Hoàn tác"; outbox có đúng một mục `["update",null,{"items":[{"id":"chao"},{"id":"yen_mach","fresh":true},{"own":"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01","name":"Bột gói (tên cũ)","groups":["starch"],"allergens":[],"fresh":true},{"id":"bi_do"},{"id":"mon_da_bo"}],"amount":"lots"}]`. Bước 8: mở lại dòng đó, "Thêm món của nhà" cho một `<dialog>` duy nhất tên "Món của nhà"; nút "Đóng" đưa "Bản ghi" hiện lại, tấm phiếu nằm từ 93 đến 836 px trên màn cao 844 px, không mang `data-closing`, bốn chip vẫn được chọn (yến mạch nay không còn nhãn "mới"); đóng phiếu thì không hỏi gì. Bước 9 (`?role=member`): phiếu chỉ có dòng tóm tắt và ô "Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được."; không chip, không ô nhập, nút duy nhất là "Đóng". Bước 10: "Đủ 4 nhóm · bột gói (tên cũ) là món mới"; "Thiếu đạm, rau quả và chất béo · ngô là món mới"; "Đủ 4 nhóm" rồi "ăn ngon"; bữa "Ăn dặm · Cháo bí đỏ · vừa" không có dòng hai. Bước 11 (`first=3`): bữa "cháo, ngô" chỉ còn "Ngô là món mới", cả trang không có chữ "Thiếu"; bữa có món đã xóa vẫn "Đủ 4 nhóm · bột gói (tên cũ) là món mới". Bước 12: dòng chọn loại trả `"solids"`; phiếu "Thêm bản ghi" có "Chưa chọn món nào.", bốn hàng nhóm, "Vừa" đang chọn, các nhãn ô là "Loại", "Lúc", "Ghi chú" (không có ô "Món"), không có "Bát gần đây"; sau "Cháo" và "Lưu" phiếu đóng, toast "Đã ghi Ăn dặm · cháo · vừa lúc 01:13", mục cuối của outbox là `["insert","solids",{"items":[{"id":"chao"}],"amount":"some"}]`. Bước 13 (`?age=111`): dòng đo trả `[["Thay tã",58,58],["Bú bình",58,58],["Thuốc",58,58],["Tắm",58,58],["Khác",58,58]]`; bảng nút cộng có bốn ô ở "Ghi nhanh" và "Ăn dặm" là ô thứ ba của "Khác"; Nhật ký lọc "Ăn dặm" không có chữ "Đủ 4 nhóm", "Thiếu" hay "là món mới".
- 2026-12-31 · Task 4, Step 4, thấy thêm ngoài 13 bước, vẫn trên trang fixture: (a) ở pha `closed` (`?age=111`), "Bản ghi" của bữa có món vẫn có khối chọn món (R43): hàng Tinh bột theo thứ tự danh mục rồi hai món của nhà, không chip nào mang nhãn "mới"; bỏ "Món đã xóa" thì hai ô nhóm mất "✓" mà không có dòng kết luận nào (chưa biết ngày bắt đầu tập ăn); chỉ đổi "Lượng" rồi bấm "Đóng" cũng hỏi "Bỏ thay đổi?"; (b) ở 375×812: sáu ô rộng 52 px trong cột 53,8 px, nhãn rộng nhất là "Ăn dặm" 43,8 px, mỗi nhãn một dòng, trang không có thanh cuộn ngang; trong bảng nút cộng ô rộng 73,3 px, nhãn rộng nhất "Triệu chứng" 65 px; trong "Bản ghi" chữ "✓ Chất béo" rộng 67,1 px trong ô 74,8 px (rộng hơn phần trong lề `px-1` 0,3 px, như ở phiếu Ăn dặm: A6 đạt sát nút, T20 là việc của mốc F), thân phiếu không cuộn ngang, nút "Thêm món của nhà" cao 44 px; (c) dòng hai của Nhật ký: mỗi dòng chữ cao 18 px, icon `check` 14×14 px là `inline-block`, cách chữ 4 px, tâm icon thấp hơn tâm hộp chữ 1,6 px; dòng dài xuống hai dòng, không bị cắt; (d) theme Hồng dịu: "Đủ 4 nhóm" màu `good`, "Thiếu …" màu `warn`, phần món mới màu `muted`, đọc được; (e) "Hoàn tác" sau khi sửa một bữa: dòng "Gần đây" trở lại như cũ và outbox có thêm một lần `update` ghi lại đúng `details` cũ, kể cả `fresh` cũ.
- 2026-12-31 · Task 4, Step 5, T22 đạt. Trang `?logs=3000`, bản build production, khung Browser của app trên máy tính (macOS, 10 nhân), khung đang hiện (`visibilityState` là `visible`, một hẹn giờ 100 ms chạy trong 101 ms). Script của plan B2b, chạy một lần, trả, tính bằng ms: `[{"tile":4.1,"tileSave":5.2,"plus":4.4,"open":12.3,"chip":2.2,"save":5.2},{"tile":3.6,"tileSave":5.2,"plus":4.1,"open":9.8,"chip":3.3,"save":5.3},{"tile":3.8,"tileSave":5.4,"plus":4,"open":9.8,"chip":4,"save":5.1},{"tile":3.6,"tileSave":5.1,"plus":4.2,"open":9.3,"chip":3.7,"save":5.2}]`. Cả bốn lượt `tileSave`, `chip`, `save` đều dưới 16 (lớn nhất 5,4; 4,0; 5,3; lần đo của plan B2b với năm ô: 8,5; 4,9; 5,8), không phải chạy lại lần nào. Sau khi đo, outbox của trang fixture có thêm đúng 8 mục (4 lần Tắm, 4 bữa). Đo thêm, ngoài plan, cùng cách đo và cùng 3000 bữa, ba lượt trên "Bản ghi" của một bữa có món: mở phiếu 13,7; 10,5; 10,0; bấm một chip nhiều nhất 5,2; đổi "Lượng" nhiều nhất 4,9; "Lưu" nhiều nhất 5,4.
- 2026-12-31 · Task 4, Step 6, các dòng "not run here": đúng như dự đoán. Script dọn trả `{"removed":15,"workers":0,"caches":0}` (15 mục outbox của bước đi thử và của hai lần đo; khung Browser không đăng ký được service worker nên không có gì để gỡ); kiểm lại sau 2,5 giây: outbox rỗng, bảng `kv` rỗng, localStorage và sessionStorage của cổng 3917 rỗng; rồi đóng tab (khung Browser đóng theo). Server dừng bằng `kill` theo tệp pid (tiến trình thoát mã 143); đã xóa `app/fixture-b` và `.next/types` (`.next/dev/types` không có); `tsc` sạch; build thường thoát 0, không còn `/fixture-b`, 0 tệp của `.next/static` có địa chỉ giả; `git status` không còn tệp fixture nào; cổng 3917 trả `000`. Chạy lại sau cùng: `tsc` sạch, 287 tệp / 3337 test.
- 2026-12-31 · Task 4, Step 7: đã soát bảng Requirement Coverage: mỗi dòng trong 36 dòng (G1–G6, C1–C30) có test mang số của nó (G1, G2 và C26 mỗi dòng hai test, các dòng khác một), cả 39 test xanh ở lần chạy cuối (287 tệp / 3337 test; nền của mốc là 285 / 3255, trước plan này là 285 / 3302). Test chứng minh từng yêu cầu được liệt kê trong báo cáo của phiên dựng (tệp `moc-b-b4-bao-cao.md` trong thư mục ghi chú của nhóm phiên). Bốn commit của plan này trên nhánh `feat/kim-bun-an-dam-b`, chưa gộp, chưa đẩy: `8d99ba0` (Task 1), `88f58c3` (Task 2), `44b0347` (Task 3), `42ca603` (Task 4, chỉ test). Status của plan này: implemented 2026-12-31; Status của spec để nguyên vì các mốc C–F chưa dựng. Mốc B dựng xong ở đây. Chưa ai xem trên điện thoại (M2 và M3 là việc của người dùng, sau khi mốc B lên `main` và mọi máy trong nhà đã mở app hai lần); chưa xem trong Chrome của người dùng; chưa lần ghi nào của mã này chạm tới server thật.
