# Kim Bun — Ăn dặm, plan B4a: sáu ô, bảng nút cộng, dòng của Nhật ký, luật của sổ món Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, trên máy đang ở pha `open`: hàng "Ghi nhanh" của Hôm nay có sáu ô với Ăn dặm đứng thứ ba; trong bảng nút cộng, Ăn dặm nằm ở nhóm "Ghi nhanh"; trong Nhật ký, mỗi bữa có món có thêm một dòng nói bữa đủ bốn nhóm chưa và món nào là món mới. Hai luật thuần mà trang Bé đã thử (mốc E) sẽ dùng cũng có sẵn: số món đã thử và trạng thái chín nhóm dễ dị ứng.

**Architecture:** Pha của Ăn dặm tới các màn bằng một trường mới của context `QuickActionsProvider`, `weaningOpen`, tính một lần bằng `useWeaningPhase`. `QuickLogGrid`, `QuickActionGrid` và `HistoryList` không có hook (test gọi chúng như hàm thường), nên chúng nhận pha qua prop. Mảng `QUICK_ACTIONS` giữ nguyên; `quickActionsFor(open)` trả một bản có Ăn dặm ở nhóm "Ghi nhanh". Dòng của Nhật ký là luật thuần `mealLine`; ngày bắt đầu tập ăn lấy từ truy vấn một dòng của R28, không bao giờ từ danh sách cả đời của R18.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-b`, làm tiếp sau plan B3 trên cùng nhánh (đầu nhánh `65f9b77`: 285 tệp test, 3255 test, `tsc` sạch). Nhánh chưa gộp vào `main`, chưa đẩy.

**Các plan của mốc B** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh):

| Plan | Nội dung | File |
| --- | --- | --- |
| B1, B2a, B2b, B3 | Khóa bữa không đọc được; công tắc xem thử; phiếu Ăn dặm; món của nhà | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b1.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2a.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b2b.md`, `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b3.md` (đã dựng) |
| B4a | Sáu ô ở Hôm nay; Ăn dặm trong nhóm "Ghi nhanh" của bảng nút cộng; dòng của Nhật ký; luật thuần của R50, R51 | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4a.md` |
| B4b | "Bản ghi" sửa được món; "Thêm bản ghi" theo pha; kiểm cuối của cả mốc B, gồm đi thử trên trình duyệt các phần của plan này, và đo lại T22 | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-b4b.md` |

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

- Tên mỗi test mới bắt đầu bằng `B4a G…` hoặc `B4a C…`. Số dòng chạy liền qua cả plan: G1–G5, C1–C42.
- Dữ liệu dùng chung của các bảng Cases:
  - `U1` là `"0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01"`. "Món của `GÓI`" là món mà một bữa giữ: `{ own: U1, name: "Bột gói gạo sữa", groups: ["starch", "protein"], allergens: ["milk"] }`.
  - Một "bữa" là một log `solids` có `details` là `{ items, amount: "some" }`; khi dòng chỉ ghi các `id` thì mỗi món là `{ id }`. "Bữa kiểu cũ" có `details` là `{ food: "Cháo bí đỏ", amount: "some", isNew: false }`. "Bữa không đọc được" có `details` là `{ items: [{ id: "chao", grams: 20 }], amount: "some" }`.
  - Một "phản ứng" là một log `reaction` có `details` là `{ foods, signs }`. Tên các dấu hiệu lấy từ `content/weaning.vi.json`: `rash` "Mẩn đỏ", `hives` "Nổi mề đay", `vomit` "Nôn".
  - Giờ ghi dạng "ngày 29/12" nghĩa là 02:00Z của ngày đó năm 2026 (09:00 giờ Việt Nam).
- Dưới `renderToStaticMarkup`, `useWeaningPhase` thật luôn thấy khóa xem thử tắt và đọc đồng hồ thật của nó: test nào cần pha `open` thì thay hook (như `components/actions/instantsheet.test.tsx:20-25`) hoặc đặt thẳng `weaningOpen`.
- Plan này không đụng database, không chạy lệnh `supabase` nào, không đọc tệp `.env*` nào và không có bước trình duyệt: phần đi thử nằm ở Task 4 của plan B4b.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Sáu ô ở Hôm nay | Ở pha `open`, hàng "Ghi nhanh" có sáu ô, bấm ô Ăn dặm mở phiếu Ăn dặm; ở pha khác vẫn năm ô như cũ | R30; phần Hôm nay của R4, R6, R32, R107; T9 (hàng "Ghi nhanh") |
| 2 — Ăn dặm trong nhóm "Ghi nhanh" của bảng nút cộng | Ở pha `open`, bảng nút cộng có Ăn dặm ở nhóm "Ghi nhanh", sau Thay tã; ở pha khác Ăn dặm vẫn ở nhóm "Khác" | R31; phần bảng nút cộng của R6; T9 (bảng nút cộng, trừ ô "Phản ứng") |
| 3 — Dòng của Nhật ký | Ở pha `open`, dòng của một bữa có món trong Nhật ký có thêm "Đủ 4 nhóm" hoặc "Thiếu …" và "… là món mới" | R42; phần Nhật ký của R13, R28, R105, R110, R114, R124, R127, R128; T15 (phần Nhật ký), T25 (ngày tập ăn của từng bữa), T32 (phần Nhật ký) |
| 4 — Luật của sổ món | Từ danh sách log tính được số món đã thử, số món có phản ứng và trạng thái chín nhóm dễ dị ứng | luật thuần của R50, R51; T16 |
| Not in this plan |  | R43–R45, R121, phần còn lại của T15 và T19, đi thử trên trình duyệt, đo lại T22: plan B4b. Ô "Phản ứng" của R61 và phần đó của T9, các màn của R50–R54: mốc E. T20: mốc F. Mọi R, T, M còn lại: plan B1–B3 (đã dựng) hoặc mốc C–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R30: sáu ô 52 px ở pha `open` | Khung chờ của Hôm nay (`components/home/HomeSkeleton.tsx`) vẫn vẽ năm ô 58 px: ở pha `open`, khi dữ liệu về lần đầu, các khối dưới hàng "Ghi nhanh" nhích lên 6 px | Khung chờ được vẽ trước khi biết bé là ai nên không biết pha; nó chỉ hiện khi máy chưa giữ dữ liệu nào | gap filled — assistant |
| R30 không nói gì về icon của ô "Khác" | Giữ icon ba chấm 24 px trong ô 52 px | Ô "Khác" không có tranh | gap filled — assistant |
| R42 không nêu cỡ chữ của dòng mới, và không nói gì khi dòng dài | Chữ 13/18 như dòng ghi chú; dòng dài thì xuống dòng, không cắt | §5.3: không chữ nào trong một nút bị cắt | gap filled — assistant |
| R42 không nêu thứ tự tên các món mới | Theo thứ tự `items` của bữa | Cùng thứ tự với dòng một | gap filled — assistant |
| R50: `r` là số món có phản ứng | Đếm mọi món từng phản ứng là món danh mục còn trong danh mục hoặc món của nhà, kể cả khi bữa có nó đã bị xóa; khi `k` bằng 0 thì chữ vẫn là "Chưa thử món nào" | Đúng thứ tự ba trường hợp spec nêu; §7.0 định nghĩa món từng phản ứng theo log `reaction`, không theo bữa | gap filled — assistant |
| R51 không nói món của nhà "mang" một nhóm theo bản nào, và lấy món nào, dấu hiệu nào khi có nhiều | Trong một bữa: theo bản chụp của bữa đó. Với một phản ứng: theo bản chụp của bữa gần nhất có món đó (không bữa nào có thì món không mang nhóm nào). Tên món là tên trong log phản ứng gần nhất; log đó có nhiều món cùng nhóm thì lấy món đứng trước; dấu hiệu là dấu hiệu đầu tiên của log mà nội dung còn tên | Mọi thứ tính được từ danh sách log, như T16 đòi | gap filled — assistant |
| R50, R51 nêu cả câu chữ ("Đã ăn {n} lần", nhãn "Ổn", …) | Plan này chỉ dựng phần tính; câu chữ và nhãn do trang Bé đã thử (mốc E) ghép | §7.9 xếp luật thuần vào mốc B, trang vào mốc E | assistant |
| §5.4: hết mỗi mốc có `bun run build`, và trạng thái cần dữ liệu giả thì xem trên trang fixture | Plan này kết thúc bằng kiểu và test; build, đi thử và T22 làm một lần ở Task 4 của plan B4b, khi cả mốc B xong | Hai plan chạy liền nhau trên cùng nhánh. Bước đi thử của plan B4b tới được sáu ô, bảng nút cộng và dòng của Nhật ký ở pha `open`, và một lượt ở pha `closed` | assistant |

## Contracts with Other Plans

**Consumes, từ mốc A và plan B1–B3:**

- `lib/hooks/useWeaningPhase.ts`: `useWeaningPhase(dob, role)`. `lib/rules/weaning.ts`: `ALLERGENS`, `FOOD_GROUPS`, `type Allergen`.
- `lib/rules/logDetails.ts`: `mealDetails`, `foodKey`, `detailsSchemas`, `type MealDetails`. `lib/content/foods.ts`: `foodById`. `lib/content/weaning.ts`: `WEANING` (tên các dấu hiệu).
- `lib/rules/meal.ts`: `mealGroups`, `missingGroupsText`. `lib/rules/weaningHistory.ts`: `foodHistory`, `latestReactions`, `solidsTimes`, `learningStart`, `isLearningDay`.
- `lib/data/weaning.ts`: `useFirstSolidsAt(babyId, enabled)`.

**Produces, cho plan B4b và các mốc C–E:**

- Context của `QuickActionsProvider` có thêm `weaningOpen: boolean`. Plan B4b đưa nó xuống `LogSheets`.
- `lib/rules/quickActions.ts`: `quickActionsFor(open)`. `QuickLogGrid` nhận thêm prop `solids`; `QuickActionGrid` nhận thêm prop `weaningOpen`. Mốc E thêm ô "Phản ứng" (R61) vào `quickActionsFor`.
- `lib/rules/meal.ts`: `type MealLine`, `mealLine`. `HistoryList` nhận thêm prop `weaningOpen`, `learningFrom`. Danh sách bữa hôm nay của trang Ăn dặm (R72, mốc C) dùng lại `mealLine`.
- `lib/rules/weaningHistory.ts`: `type TriedCount`, `triedCount`, `type AllergenState`, `allergenStates`.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Sáu ô ở Hôm nay

**Files:**

- Modify: `components/actions/QuickActions.tsx`, `components/home/QuickLogGrid.tsx`, `components/home/HomeScreen.tsx`
- Test: `components/actions/instantsheet.test.tsx`, `components/home/buttons.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: `useWeaningPhase(dob, role)`.
- Produces:

```ts
// components/actions/QuickActions.tsx: one more field of QuickActionsValue.
// Whether the phase of Ăn dặm on this device is "open" (spec R1, R5).
weaningOpen: boolean;

// components/home/QuickLogGrid.tsx: one more prop, optional.
// true: six tiles, Ăn dặm third (R30). Otherwise the five tiles as before.
solids?: boolean;
```

**Test seams:** `components/home/buttons.test.tsx` không thay gì: nó vẽ `QuickLogGrid` và cũng gọi nó như một hàm thường (`:191-194`). `components/actions/instantsheet.test.tsx` đã thay `@/lib/hooks/useWeaningPhase` bằng một bản ghi lại tham số và trả `phase.now` (`:20-25`); provider thật chạy trên đó. `components/home/homescreen.test.tsx`: `useQuickActions` là một object cố định (`:80-94`) mà test thêm được trường; `QuickLogGrid` được ghi lại props mà vẫn được vẽ (`:106-115`).

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `QuickLogGrid` không có `solids`; rồi với `solids={false}` | vẽ | hai lần cho cùng một markup, đúng như các test có sẵn của `components/home/buttons.test.tsx` đang ghim: `grid grid-cols-5 gap-1`, năm ô `size-[58px]`, nhãn "Thay tã", "Bú bình", "Thuốc", "Tắm", "Khác" | R6, R107; T9 |
| G2 | `HomeScreen` đã tải xong | gọi `onInstant("solids")` mà `QuickLogGrid` nhận | `openInstant` của context được gọi với "solids" | R32 |
| C1 | `QuickLogGrid` với `solids` | vẽ | lưới là `grid grid-cols-6 gap-1`; sáu nút, nhãn theo thứ tự "Thay tã", "Bú bình", "Ăn dặm", "Thuốc", "Tắm", "Khác"; cả sáu ô có `size-[52px]` và `rounded-[18px]`, không ô nào có `size-[58px]`; năm tranh có `width="34" height="34"`; nhãn vẫn mang lớp `text-xs leading-4 font-medium text-ink`; ô của Ăn dặm có `bg-cat-solids/15` | R30; T9 |
| C2 | `QuickLogGrid` với `solids`; `onInstant`, `onMore` là hàm theo dõi | bấm lần lượt sáu nút | `onInstant` được gọi với "diaper", "bottle", "solids", "medicine", "bath", theo thứ tự đó; `onMore` được gọi một lần, không có tham số | R30, R32; T9 |
| C3 | `QuickActionsProvider` thật với một thành viên có `role` là "member"; `useWeaningPhase` trả lần lượt "open", "preview", "closed" | một component con đọc `useQuickActions().weaningOpen` | `true`, `false`, `false`; mỗi lần hook được hỏi với `(baby.dob, "member")` | R4, R5, R6; T9 |
| C4 | `HomeScreen` đã tải xong; `useQuickActions` trả thêm `weaningOpen: true`; rồi không có trường đó | vẽ | lần đầu `QuickLogGrid` nhận `solids` là `true`, trang có sáu ô `size-[52px]` và còn năm ô `size-[58px]` (của hàng bấm giờ); lần sau trang không có ô `size-[52px]` nào và có mười ô `size-[58px]` như cũ | R30, R107; T9 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/home components/actions`
Expected: G1, G2 xanh; C1–C4 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm `weaningOpen` vào context, prop `solids` vào `QuickLogGrid`, và nối ở `HomeScreen`**

Notes:

- `QuickLogGrid` không được có hook: pha tới bằng prop. Với `solids`, thêm `{ type: "solids", label: "Ăn dặm" }` ngay sau "Bú bình"; lưới là `grid grid-cols-6 gap-1`, ô là `size-[52px] rounded-[18px]`, tranh `size={34}`; nhãn và ô "Khác" (icon 24) không đổi. Viết các lớp thành chuỗi nguyên, không ghép lúc chạy: Tailwind chỉ thấy lớp có nguyên trong mã (`lib/ui/categories.ts:131-132`).
- `QuickActionsProvider` gọi `useWeaningPhase(baby.dob, member.role)` một lần và đưa `phase === "open"` vào giá trị của context (`components/actions/QuickActions.tsx:263-298`). Nó không được gọi `useWeaningLogs` hay `useFirstSolidsAt`: test "B2a G1" (`components/actions/quickactionsweaning.test.tsx:32-52`) phải còn xanh. `InstantSheet` giữ lời gọi riêng của nó (`:88`).
- `HomeScreen` đưa `solids={actions.weaningOpen}` cho `QuickLogGrid` (`components/home/HomeScreen.tsx:208-211`). Khung chờ `components/home/HomeSkeleton.tsx` không đổi (xem Spec Deviations).

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Ăn dặm trong nhóm "Ghi nhanh" của bảng nút cộng

**Files:**

- Modify: `lib/rules/quickActions.ts`, `components/actions/ActionSheet.tsx`
- Test: `lib/rules/quickActions.test.ts`, `components/actions/actionsheet.test.tsx`, `components/actions/actionchrome.test.tsx`

**Interfaces:**

- Consumes: Task 1 `weaningOpen` của context.
- Produces:

```ts
// lib/rules/quickActions.ts
// R31: the actions of the "+" sheet. open: Ăn dặm sits in "Ghi nhanh", right after Thay tã.
// Not open: QUICK_ACTIONS itself.
export function quickActionsFor(open: boolean): QuickAction[];

// components/actions/ActionSheet.tsx, QuickActionGrid: one more prop, optional.
weaningOpen?: boolean;
```

**Test seams:** `lib/rules/quickActions.test.ts` và `components/actions/actionsheet.test.tsx` không thay gì; `QuickActionGrid` cũng được gọi như một hàm thường (`components/actions/actionsheet.test.tsx:158`). `components/actions/actionchrome.test.tsx` chạy provider thật và trộn thêm trường vào `useQuickActions` (`:15-21`).

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G3 | `QuickActionGrid` không có `weaningOpen`; rồi với `weaningOpen={false}` | vẽ | hai lần cho cùng một markup: mục "Khác" năm ô có "Ăn dặm", mục "Ghi nhanh" bốn ô | R6; T9 |
| C5 | — | `quickActionsFor(false)` | chính là mảng `QUICK_ACTIONS` (`toBe`): không có bản sao nào | R6, R107 |
| C6 | — | `quickActionsFor(true)` | 14 phần tử; các phần tử nhóm `quick` theo thứ tự "Bú bình", "Thay tã", "Ăn dặm", "Thuốc", "Tắm"; nhóm `other` theo thứ tự "Triệu chứng", "Nhiệt độ", "Uống nước", "Ghi chú"; nhóm `timer` như cũ; phần tử "Ăn dặm" chỉ khác bản gốc ở `group`; sau lời gọi, `QUICK_ACTIONS[11]` vẫn là "Ăn dặm" ở nhóm `other` | R31; T9 |
| C7 | `QuickActionGrid` với `weaningOpen` | vẽ | mục "Ghi nhanh" là `grid grid-cols-4 gap-2` có năm ô theo thứ tự "Bú bình", "Thay tã", "Ăn dặm", "Thuốc", "Tắm"; mục "Khác" có bốn ô và không có "Ăn dặm"; ô "Ăn dặm" vẫn có `h-[84px]` và vòng tranh `bg-cat-solids/15` | R31; T9 |
| C8 | như C7; `onPick` là hàm theo dõi | bấm ô thứ ba của mục "Ghi nhanh" | `onPick` được gọi một lần với một action có `key` "solids" và `instant` "solids" | R31, R32 |
| C9 | `QuickActionGrid` với `weaningOpen` và `groups={["other"]}` | vẽ | bốn ô, không có "Ăn dặm" | R31 |
| C10 | `ActionSheet` đang mở; context có `weaningOpen: true`; rồi `false` | vẽ | lần đầu "Ăn dặm" nằm trong mục "Ghi nhanh"; lần sau nằm trong mục "Khác" | R31, R6; T9 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/quickActions.test.ts components/actions`
Expected: G3 xanh; C5–C10 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm `quickActionsFor` và cho bảng nút cộng dùng nó**

Notes:

- Đừng đổi mảng `QUICK_ACTIONS`: các test có sẵn ghim vị trí trong nó (`QUICK_ACTIONS[6]`, `[9]`, `[11]`, `[13]`) và `components/home/TimerButtons.tsx:21-23` cũng đọc nó. `quickActionsFor(true)` trả một mảng mới; `quickActionsFor(false)` trả chính mảng gốc.
- `QuickActionGrid` không có hook: nó nhận `weaningOpen` và thay `QUICK_ACTIONS.filter(…)` (`components/actions/ActionSheet.tsx:134-136`) bằng `quickActionsFor(weaningOpen === true).filter(…)`. `ActionSheet` lấy `weaningOpen` từ `useQuickActions()` và đưa xuống qua `ActionSheetView`, component đứng giữa nó và `QuickActionGrid` (nên `ActionSheetView` cũng nhận prop này).
- Năm ô trong lưới bốn cột tự thành hai hàng: không thêm lớp nào. Ô "Khác" của Hôm nay mở bảng chỉ với nhóm "Khác" (`components/home/HomeScreen.tsx:210`): ở pha `open` bảng đó còn bốn ô (C9).
- Ô "Phản ứng" của R61 là việc của mốc E.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Dòng của Nhật ký

**Files:**

- Modify: `lib/rules/meal.ts`, `components/history/HistoryList.tsx`, `components/history/HistoryScreen.tsx`
- Test: `lib/rules/meal.test.ts`, `components/history/historylist.test.tsx`, `components/history/historyscreen.test.tsx`

**Interfaces:**

- Consumes: Task 1 `weaningOpen` của context; `useFirstSolidsAt`, `learningStart`, `solidsTimes`, `isLearningDay`, `mealGroups`, `missingGroupsText`, `mealDetails`.
- Produces:

```ts
// lib/rules/meal.ts
// R42: what the second line of a meal with foods says in Nhật ký.
export type MealLine = {
  verdict: { text: string; tone: "good" | "warn" } | null;
  // "{names in lower case, joined by ", "} là món mới", or null.
  fresh: string | null;
};
// learning as in mealVerdict: true inside the 14 learning days, false outside, null when not known.
// null when the line has nothing to say.
export function mealLine(meal: MealDetails, learning: boolean | null): MealLine | null;

// components/history/HistoryList.tsx: two more props, optional.
// The second line of a meal with foods is drawn only when this is true.
weaningOpen?: boolean;
// The Vietnam day ("YYYY-MM-DD") the learning days start on; null when it is not known.
learningFrom?: string | null;
```

**Test seams:** `components/history/historylist.test.tsx` không thay gì và dựng `groups` bằng tay (`:61-108`). `components/history/historyscreen.test.tsx` vẽ `HistoryScreen` không có `QueryClientProvider`, nên phải thêm seam `@/lib/data/weaning`: `useFirstSolidsAt` ghi lại tham số và trả `state.first` (mặc định `{ data: undefined }`), `useWeaningLogs` là hàm theo dõi; `useQuickActions` là object cố định mà test thêm được `weaningOpen`; thêm một bản ghi lại props của `./HistoryList` mà vẫn vẽ bản thật.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G4 | `HistoryList` không có `weaningOpen`; nhóm có một bữa gồm chao, thit_lon, bi_do, dau_an với `bi_do` mang `fresh`, ghi chú "ăn ngon" | vẽ | nút của bữa có dòng một và ghi chú; không có chữ "Đủ 4 nhóm", không có chữ "là món mới" | R42 (pha chưa `open`); T15 |
| G5 | `HistoryScreen` với seam mới, `weaningOpen` lần lượt không có, `false`, `true` | vẽ | `useWeaningLogs` không được gọi lần nào | R18, §5.1; T32 |
| C11 | bữa gồm chao, thit_lon, bi_do, dau_an; `learning` lần lượt `true`, `false`, `null` | `mealLine` | cả ba: `{ verdict: { text: "Đủ 4 nhóm", tone: "good" }, fresh: null }` | R42; T15 |
| C12 | bữa gồm chao, bi_do; `learning` `false` | `mealLine` | `{ verdict: { text: "Thiếu đạm và chất béo", tone: "warn" }, fresh: null }` | R42; T15 |
| C13 | bữa gồm chao, bi_do; `learning` `true`, rồi `null` | `mealLine` | `null` cả hai lần | R42, R114; T15 |
| C14 | bữa có `items` là `[{ id: "chao" }, { id: "ngo", fresh: true }, món của GÓI thêm fresh: true, { id: "mon_da_bo", fresh: true }]`; `learning` `true` | `mealLine` | `{ verdict: null, fresh: "ngô, bột gói gạo sữa là món mới" }` (id lạ bị bỏ qua) | R42, R13; T15 |
| C15 | bữa của C14; `learning` `false` | `mealLine` | `verdict` là `{ text: "Thiếu rau quả và chất béo", tone: "warn" }`; `fresh` như C14 | R42 |
| C16 | bữa chỉ có `{ id: "mon_da_bo" }`; `learning` `false` | `mealLine` | `{ verdict: { text: "Thiếu tinh bột, đạm, rau quả và chất béo", tone: "warn" }, fresh: null }` | R110 |
| C17 | bữa chỉ có `{ id: "mon_da_bo", fresh: true }`; `learning` `true` | `mealLine` | `null` | R13, R42 |
| C18 | `HistoryList` với `weaningOpen`, `learningFrom` "2026-12-01"; bữa của G4, ngày 29/12 | vẽ | trong nút của bữa, theo thứ tự: dòng một "Ăn dặm · cháo, thịt lợn, bí đỏ, dầu ăn · vừa"; dòng hai gồm một icon `check` và chữ "Đủ 4 nhóm" trong một phần tử có `text-good`, rồi " · ", rồi "bí đỏ là món mới" trong một phần tử có `text-muted`; rồi ghi chú "ăn ngon" | R42; T15 |
| C19 | như C18; bữa gồm `{ id: "chao" }`, `{ id: "ngo", fresh: true }` | vẽ | dòng hai: "Thiếu đạm, rau quả và chất béo" trong một phần tử có `text-warn`, không có icon `check`; " · "; "ngô là món mới" | R42; T15 |
| C20 | như C19 nhưng `learningFrom` là "2026-12-20" (ngày 29/12 thuộc tập ăn); rồi `learningFrom` là `null` | vẽ | cả hai lần dòng hai chỉ có "Ngô là món mới" (viết hoa chữ đầu); không có chữ "Thiếu" | R42, R114; T15 |
| C21 | `weaningOpen`, `learningFrom` "2026-12-20"; trong nhóm có: bữa ngày 29/12 gồm chao, thit_lon, bi_do, dau_an (để đối chứng); bữa ngày 29/12 chỉ gồm chao; một bữa kiểu cũ; một bữa không đọc được; một log `bottle` | vẽ | trong cả danh sách, chữ "Đủ 4 nhóm" có đúng một lần (ở bữa đối chứng); bốn dòng kia không có dòng hai: không có chữ "Thiếu" và không có chữ "là món mới" | R42, R105, R124; T15 |
| C22 | `weaningOpen`, `learningFrom` "2026-12-01"; hai bữa ngày 28/12 và 29/12, mỗi bữa chỉ gồm `{ id: "ngo", fresh: true }` | vẽ | cả hai dòng đều có "ngô là món mới" | R42, R127 |
| C23 | `HistoryScreen`, trang đã tải ít nhất một log; `weaningOpen` `false`; `state.first.data` là "2026-12-01T02:00:00.000Z" | vẽ | `useFirstSolidsAt` được gọi với `(baby.id, false)`; `HistoryList` nhận `weaningOpen` `false` và `learningFrom` `null` (bản đang giữ của một truy vấn bị tắt không được dùng) | R28, R42; T32 |
| C24 | `HistoryScreen`, trang đã tải ít nhất một log; `weaningOpen` `true`; `state.first.data` là "2026-12-01T02:00:00.000Z" | vẽ | `useFirstSolidsAt` được gọi với `(baby.id, true)`; `HistoryList` nhận `weaningOpen` `true` và `learningFrom` "2026-12-01" | R28, R42 |
| C25 | như C24; `state.first.data` là `null`; trang đã tải hai bữa ngày 28/12 và 29/12 | vẽ | `learningFrom` là "2026-12-28" (bữa sớm nhất trang có trong tay) | §7.0; T25 (phần bữa trong tay) |
| C26 | như C24; `state.first` là `{ data: undefined }`; rồi `{ data: "2026-12-01T02:00:00.000Z", isFetching: true }` | vẽ | `learningFrom` là `null`; rồi "2026-12-01" | R114, R128 |
| C27 | `HistoryList` với `weaningOpen`, `learningFrom` "2026-12-16"; hai bữa chỉ gồm chao, một ngày 29/12 và một ngày 30/12 | vẽ | bữa ngày 29/12 không có dòng hai (ngày thứ 14 còn thuộc tập ăn); bữa ngày 30/12 có "Thiếu đạm, rau quả và chất béo" (ngày thứ 15): mỗi bữa được chấm theo ngày của chính nó | R42, §7.0; T15, T25 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/meal.test.ts components/history`
Expected: G4, G5 xanh; C11–C27 đỏ; mọi test có trước vẫn xanh (kể cả các test có sẵn của `components/history/historyscreen.test.tsx` sau khi thêm seam).

- [x] **Step 2: Thêm `mealLine`, dòng hai của `HistoryList`, và cho `HistoryScreen` tính ngày bắt đầu tập ăn**

Notes:

- `mealLine`: đủ bốn nhóm thì luôn là "Đủ 4 nhóm", kể cả trong tập ăn; chưa đủ thì "Thiếu {danh sách nhóm thiếu}" chỉ khi `learning` là `false`. Chữ ở đây không có dấu chấm cuối (khác `mealVerdict`). Tên món mới: món danh mục lấy tên trong danh mục, món của nhà lấy tên trong bản chụp, viết thường bằng `toLocaleLowerCase("vi")`, theo thứ tự `items`.
- Dòng của Nhật ký là một `<button>` (`components/history/HistoryList.tsx:31-35`): dòng mới chỉ gồm phần tử nội dòng, đặt giữa dòng một và ghi chú (`:46-53`), chữ `text-[13px] leading-[18px]`, được xuống dòng, không có `truncate`. Phần kết luận: `font-medium` cùng `text-good` hoặc `text-warn`; "Đủ 4 nhóm" có `<Icon name="check" size={14} strokeWidth={3} />` đứng trước. Dấu " · " và phần món mới: `text-muted`. Phần món mới viết hoa chữ đầu khi không có phần kết luận.
- Chỉ bữa mà `mealDetails(log.details)` khác `null` mới có dòng này. Với mỗi bữa: `learning` là `null` khi `learningFrom` là `null` hoặc không có, không thì `isLearningDay(vnDateString(new Date(log.started_at)), learningFrom)`.
- `HistoryList` được bọc `memo` (`components/history/HistoryScreen.tsx:40-42`): hai prop mới là một boolean và một chuỗi, nên `memo` vẫn có tác dụng; đừng đưa xuống một object hay một hàm mới ở mỗi lần vẽ.
- `HistoryScreen`: `weaningOpen` lấy từ `useQuickActions()`; `useFirstSolidsAt(baby.id, weaningOpen)`; `learningFrom` là `weaningOpen ? learningStart(first.data, solidsTimes(rows)) : null`, tính trong `useMemo`. Một truy vấn bị tắt vẫn trả bản máy đang giữ, vì vậy phải có vế `weaningOpen ?`. Không gọi `useWeaningLogs` ở đây (T32).
- "Gần đây" của Hôm nay vẽ dòng bằng mã riêng (`components/home/RecentCard.tsx:48-86`): không đụng tới, nó không có dòng này (R42).

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Luật của sổ món

**Files:**

- Modify: `lib/rules/weaningHistory.ts`
- Test: `lib/rules/weaningHistory.test.ts`

**Interfaces:**

- Consumes: `foodHistory`, `latestReactions`, `mealDetails`, `detailsSchemas`, `foodKey`, `foodById`, `WEANING`, `ALLERGENS`, `formatDayShort`, `vnDateString`.
- Produces:

```ts
// lib/rules/weaningHistory.ts
// R50: how many foods the baby has tried, how many caused a reaction, and the line that says so:
// "Chưa thử món nào", "{k} món" or "{k} món · {r} món có phản ứng".
export type TriedCount = { tried: number; reacted: number; text: string };
export function triedCount(logs: readonly LogLike[]): TriedCount;

// R51: one of the nine groups of common allergens.
export type AllergenState =
  | { code: Allergen; state: "reacted"; food: string; day: string; sign: string | null }
  | { code: Allergen; state: "tried"; meals: number }
  | { code: Allergen; state: "untried" };
// The nine groups: those with a reaction first, then those tried, then the rest;
// inside each part in the order of ALLERGENS.
export function allergenStates(logs: readonly LogLike[]): AllergenState[];
```

**Test seams:** không thay gì; mọi hàm là luật thuần đọc danh sách log.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C28 | danh sách rỗng; rồi danh sách chỉ có một bữa kiểu cũ và một log `bottle` | `triedCount` | `{ tried: 0, reacted: 0, text: "Chưa thử món nào" }` cả hai lần | R50, R119; T16 |
| C29 | ba bữa: `[chao, thit_lon]`; `[chao, bi_do]`; `[món của GÓI, { id: "mon_da_bo" }]` | `triedCount` | `{ tried: 4, reacted: 0, text: "4 món" }` (cháo, thịt lợn, bí đỏ, món của nhà; id lạ không tính) | R50; T16 |
| C30 | như C29, thêm một phản ứng có `foods` là `[{ id: "thit_lon" }, { own: U1, name: "Bột gói gạo sữa" }]`, `signs` `["rash"]` | `triedCount` | `{ tried: 4, reacted: 2, text: "4 món · 2 món có phản ứng" }` | R50; T16 |
| C31 | chỉ có một phản ứng cho `{ id: "trung" }` (bữa có trứng đã bị xóa) | `triedCount` | `{ tried: 0, reacted: 1, text: "Chưa thử món nào" }` | R50 |
| C32 | danh sách rỗng | `allergenStates` | chín phần tử theo thứ tự `egg`, `milk`, `fish`, `shellfish`, `peanut`, `wheat`, `soy`, `sesame`, `treenut`, đều có `state` "untried" | R51; T16 |
| C33 | bữa ngày 20/12 `[trung, chao]`; bữa ngày 21/12 `[sua_chua, pho_mai]`; bữa ngày 22/12 `[sua_chua]`; phản ứng ngày 21/12 cho `{ id: "trung" }`, `signs` `["rash", "hives"]` | `allergenStates` | phần tử đầu `{ code: "egg", state: "reacted", food: "Trứng", day: "21/12", sign: "mẩn đỏ" }`; phần tử thứ hai `{ code: "milk", state: "tried", meals: 2 }` (hai bữa, dù một bữa có hai món sữa); bảy phần tử còn lại "untried" theo thứ tự `fish`, `shellfish`, `peanut`, `wheat`, `soy`, `sesame`, `treenut` | R51; T16 |
| C34 | bữa có trứng; hai phản ứng cho `{ id: "trung" }`: ngày 21/12 với `["rash"]`, ngày 27/12 với `["vomit", "hives"]`; đưa vào theo thứ tự 27/12 trước | `allergenStates` | `egg`: `day` "27/12", `sign` "nôn" | R51 (log gần nhất) |
| C35 | bữa `[ca, tom]`; phản ứng ngày 27/12 có `foods` `[{ id: "ca" }, { id: "tom" }]`, `signs` `["dau_la", "hives"]` | `allergenStates` | hai phần tử đầu là `fish` với `food` "Cá" và `shellfish` với `food` "Tôm", cả hai `sign` "nổi mề đay" (mã lạ bị bỏ qua) | R51, R13 |
| C36 | bữa ngày 20/12 có món của `GÓI` (`allergens` `["milk"]`); bữa ngày 25/12 có cùng `own` với bản chụp `{ name: "Bột gói mới", groups: ["starch"], allergens: ["milk", "soy"] }`; phản ứng ngày 26/12 cho `{ own: U1, name: "Bột gói gạo sữa" }`, `signs` `["rash"]` | `allergenStates` | `milk` và `soy` đều "reacted" với `food` "Bột gói gạo sữa" (tên trong log phản ứng), `day` "26/12"; chúng đứng đầu, theo thứ tự `milk`, `soy` | R51 (món của nhà) |
| C37 | chỉ có một phản ứng cho một món của nhà mà không bữa nào của danh sách có | `allergenStates` | cả chín nhóm "untried" | R51 |
| C38 | bữa có trứng; phản ứng cho `{ id: "trung" }` với `signs` `["dau_la"]` | `allergenStates` | `egg`: "reacted", `sign` là `null` | R13 |
| C39 | danh sách của C33 thêm một log `bottle`, một bữa kiểu cũ và một bữa không đọc được | `allergenStates`; `triedCount` | kết quả y như khi không có ba log đó | R129 |
| C40 | chỉ có một bữa gồm `{ id: "banh_mi" }`, không có phản ứng nào | `allergenStates` | phần tử đầu là `{ code: "wheat", state: "tried", meals: 1 }`; tám phần tử sau "untried" theo thứ tự `egg`, `milk`, `fish`, `shellfish`, `peanut`, `soy`, `sesame`, `treenut` (nhóm đã thử đứng trước nhóm chưa thử) | R51; T16 |
| C41 | chỉ có một bữa gồm món của `GÓI`, không có phản ứng nào | `allergenStates` | phần tử đầu là `{ code: "milk", state: "tried", meals: 1 }` (món của nhà mang nhóm theo bản chụp trong bữa) | R51 |
| C42 | như C28, thêm một phản ứng cho `{ id: "mon_da_bo" }` | `triedCount` | `{ tried: 4, reacted: 0, text: "4 món" }` (món không còn trong danh mục không được đếm là món có phản ứng) | R50, R13 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/weaningHistory.test.ts`
Expected: C28–C42 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm `triedCount` và `allergenStates`**

Notes:

- `tried` đếm các khóa của `foodHistory` là món danh mục còn trong danh mục (`foodById`) hoặc món của nhà; `reacted` đếm các khóa của `latestReactions` theo cùng phép lọc. Chữ: `tried` bằng 0 thì "Chưa thử món nào"; `reacted` bằng 0 thì "{k} món"; không thì "{k} món · {r} món có phản ứng".
- Một món "mang" một nhóm dễ dị ứng: món danh mục theo `allergen` của nó trong danh mục; món của nhà, trong một bữa, theo `allergens` của bản chụp trong bữa đó; với một phản ứng, theo bản chụp của bữa gần nhất trong danh sách có món đó (không bữa nào có thì nó không mang nhóm nào).
- Nhóm "reacted": lấy log `reaction` gần nhất có ít nhất một món mang nhóm đó. `food` là tên của món đứng trước nhất trong `foods` của log mà mang nhóm: món danh mục lấy tên trong danh mục, món của nhà lấy `name` trong log. `day` là `formatDayShort(vnDateString(new Date(started_at)))`. `sign` là tên viết thường của dấu hiệu đầu tiên trong `signs` của log mà `WEANING.signs` còn có; không còn dấu hiệu nào thì `null`.
- Nhóm "tried" (khi không "reacted"): `meals` là số bữa có món có ít nhất một món mang nhóm đó.
- Hai hàm này chỉ trả dữ liệu; câu chữ của R51 ("Đã ăn {n} lần", nhãn "Ổn", "Có phản ứng", "Chưa thử") do trang của mốc E ghép.

- [x] **Step 3: Chạy cả bộ test, soát bảng Requirement Coverage, đặt Status**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3255.

Theo luật 6: với từng yêu cầu và từng test của bảng, nêu test đã chứng minh nó và kết quả. Báo cáo nêu rõ rằng chưa có gì của plan này được xem trên trình duyệt (việc đó ở Task 4 của plan B4b). Status của spec để nguyên.

---

## Execution Log

- 2026-12-31 · Task 1: Step 1 và Step 3 đúng như Expected (Step 1: G1, G2 xanh, C1–C4 đỏ; Step 3: `tsc` sạch, 285 tệp / 3261 test). Step 2, hai điều plan không nêu: (a) hai nơi có sẵn vẽ `QuickActionsProvider` thật với một em bé không có `dob` (`components/actions/actionchrome.test.tsx` và test R39 của `components/home/stopatsheet.test.tsx`); `useWeaningPhase` thật khi đó tính ra số ngày tuổi `NaN` và trả pha `closed`, nên không test nào phải sửa; (b) test C3 kiểm thêm rằng khi không phiếu nào mở, hook được hỏi đúng một lần ở mỗi lần vẽ.
- 2026-12-31 · Task 2: Step 1 và Step 3 đúng như Expected (Step 1: G3 xanh, C5–C10 đỏ; Step 3: `tsc` sạch, 285 tệp / 3268 test). Step 2, điều plan để ngỏ: `quickActionsFor(true)` trả cùng một mảng ở mọi lần gọi (dựng một lần lúc nạp module, khác `QUICK_ACTIONS`); dòng C6 chỉ đòi nó không phải mảng gốc và mảng gốc không đổi. `lib/rules/quickActions.test.ts` vốn không sạch prettier: các dòng test mới được thêm bằng lệnh shell, để hook định dạng không dàn lại các dòng cũ của tệp.
- 2026-12-31 · Task 3: Step 1: ở lần chạy đầu G5 đỏ, vì một kỳ vọng thêm ngoài dòng (chữ của dòng bữa trong trang) chứ không vì mã: đồng hồ giả của test đặt ở 30/12 nên buổi có hai bữa 28/12 và 29/12 đang gập lại; đặt đồng hồ ở 10:00 ngày 29/12 thì G5 xanh với mã chưa đổi, và C11–C27 đỏ đúng như Expected. Step 3: `tsc` sạch, 285 tệp / 3287 test. Step 2, những điều plan để ngỏ: (a) icon `check` mang lớp `mr-1 inline-block`, vì preflight của Tailwind đặt `svg` là `display: block` (không có lớp đó icon chiếm riêng một dòng); canh dọc theo `vertical-align: middle` sẵn có của preflight; (b) dấu " · " và phần món mới nằm chung một phần tử `text-muted`; (c) chỉ log loại `solids` mới được đọc bằng `mealDetails`, các dòng khác không tốn một lần đọc schema; (d) `HistoryScreen` đưa thẳng `actions.weaningOpen` cho `useFirstSolidsAt` và cho `HistoryList`.
- 2026-12-31 · Task 4, dòng C42, một chỗ plan sai, sửa theo luật 5: dòng ghi "như C28", nhưng kết quả nó đòi (`tried: 4`, chữ "4 món") chỉ khớp ba bữa của C29; hai danh sách của C28 không có món nào. Test C42 dùng ba bữa của C29 thêm một phản ứng cho `mon_da_bo` và ra đúng kết quả của dòng; nó kiểm thêm danh sách của C28 với cùng phản ứng đó: `{ tried: 0, reacted: 0, text: "Chưa thử món nào" }`. Không đổi gì người dùng thấy. Step 1 và Step 3 đúng như Expected (Step 1: C28–C42 đỏ; Step 3: `tsc` sạch, 285 tệp / 3302 test). Step 2, những điều plan để ngỏ: hai bữa, hoặc hai phản ứng, cùng một thời điểm thì cái đứng trước trong danh sách được giữ, như `latestReactions`; một khóa dạng "id …" là món danh mục, mọi khóa khác là món của nhà; một phản ứng mà `details` không đọc được bị bỏ qua.
- 2026-12-31 · Task 4, Step 3: đã soát bảng Requirement Coverage: mỗi dòng trong 47 dòng (G1–G5, C1–C42) có đúng một test mang số của nó, cả 47 xanh ở lần chạy cuối (285 tệp / 3302 test; nền là 285 / 3255). Test chứng minh từng yêu cầu được liệt kê trong báo cáo của phiên dựng (tệp `moc-b-b4-bao-cao.md` trong thư mục ghi chú của nhóm phiên). Bốn commit trên nhánh `feat/kim-bun-an-dam-b`, chưa gộp, chưa đẩy: `32355a1` (Task 1), `3a9e698` (Task 2), `db28a0a` (Task 3), `b5ef19e` (Task 4). Status của plan này: implemented 2026-12-31; Status của spec để nguyên. Chưa có gì của plan này được xem trên trình duyệt: việc đó ở Task 4 của plan B4b.
