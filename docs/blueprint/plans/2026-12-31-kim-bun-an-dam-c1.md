# Kim Bun — Ăn dặm, plan C1: trang Ăn dặm, thẻ "Ăn dặm hôm nay", bảng 7 ngày Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, trên máy đang ở pha `open`: Hôm nay có thẻ "Ăn dặm hôm nay" nói bé đã ăn mấy bữa và còn thiếu nhóm nào; bấm thẻ mở trang `/an-dam`, nơi có cùng thẻ đó, các bữa của hôm nay (bấm vào là sửa được), nút "Ghi bữa" và lưới bốn nhóm chất của 7 ngày qua. Ở pha khác, `/an-dam` đưa về Lớn lên và Hôm nay không đổi gì.

**Architecture:** Luật thuần nằm trong một tệp mới, `lib/rules/weaningDays.ts`: mỗi hàm nhận một danh sách log và ngày bắt đầu tập ăn, trả đúng những gì màn hình ghi. Ngày bắt đầu tập ăn do một hook mới, `useLearningFrom`, tính cho mọi màn (truy vấn một dòng của R28 cộng các bữa màn đó đang có trong tay); Nhật ký chuyển sang dùng cùng hook. Trang `/an-dam` đọc danh sách 14 ngày của `useStatsLogs`, Hôm nay đọc danh sách 72 giờ nó đang có: không nơi nào trong plan này gọi danh sách cả đời của R18. Bốn ô nhóm chất và dòng hai của một bữa được tách từ `FoodChooser` và `HistoryList` thành component dùng chung.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-c`, tạo từ `main` tại `98e889c` (287 tệp test, 3337 test, `tsc` sạch).

**Các plan của mốc C** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh, lên `main` cùng một lần):

| Plan | Nội dung | File |
| --- | --- | --- |
| Plan C1 | Trang `/an-dam` ở pha `open`; thẻ "Ăn dặm hôm nay" ở trang đó và ở Hôm nay; bảng 7 ngày | `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c1.md` |
| Plan C2 | Thẻ Ăn dặm ở Lớn lên; dòng "Cần chú ý"; hai thói quen ở Chiều cao; hai câu của thẻ Dinh dưỡng; kiểm cuối của cả mốc C | `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2.md` |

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

- Tên mỗi test mới bắt đầu bằng `C1/G…` hoặc `C1/C…`, ví dụ `C1/C12: …`, để tên plan không lẫn với số dòng. Số dòng chạy liền qua cả plan: G1–G4, C1–C46.
- Dữ liệu dùng chung của các bảng Cases:
  - `NOW` là `2026-12-30T03:00:00.000Z` (10:00 thứ Tư 30/12 giờ Việt Nam). "Ngày 0" là 30/12, "ngày −1" là 29/12, "ngày −7" là 23/12. Một bữa ghi theo ngày mà không ghi giờ là lúc 09:00 giờ Việt Nam (02:00Z).
  - Ngày sinh dùng với `NOW`: "2026-06-01" (212 ngày tuổi, pha `open`, giai đoạn 6–8 tháng), "2026-07-20" (163 ngày, `preview`), "2026-08-20" (132 ngày, `closed`).
  - "Bữa [a, b]" là một log `solids` có `details` là `{ items: [{ id: a }, { id: b }], amount: "some" }`. `BÁT_ĐỦ` là bữa [chao, thit_lon, bi_do, dau_an]. "Bữa kiểu cũ" có `details` là `{ food: "Cháo bí đỏ", amount: "some", isNew: false }`. "Bữa không đọc được" có `details` là `{ items: [{ id: "chao", grams: 20 }], amount: "some" }`. Món của `GÓI` là `{ own: "0b9d8f6e-3c2a-4e1b-9a7d-5f4c3b2a1e01", name: "Bột gói gạo sữa", groups: ["starch", "protein"], allergens: ["milk"] }`.
  - `TUẦN` là danh sách, cũ trước: ngày −8 `BÁT_ĐỦ`; ngày −7 `BÁT_ĐỦ`; ngày −6 bữa [chao, bi_do] lúc 09:00 và bữa [thit_bo, dau_an] lúc 17:00; ngày −5 bữa [chao, dau_phu, bi_do, dau_an]; ngày −4 chỉ một bữa kiểu cũ; ngày −3 không có gì; ngày −2 bữa [chao, sua_chua]; ngày −1 bữa [trung]; ngày 0 `BÁT_ĐỦ`.
  - `XA` là "2026-12-01": một ngày bắt đầu tập ăn mà không ngày nào ở trên thuộc 14 ngày của nó.
- Các màn lấy pha từ `useQuickActions().weaningOpen`. Riêng `WeaningPage` hỏi `useWeaningPhase`, vì mốc D phải phân biệt `preview` với `closed` ở đó. Dưới `renderToStaticMarkup`, `useWeaningPhase` thật luôn thấy khóa xem thử tắt, trừ khi test thay `useSyncExternalStore` như `lib/hooks/useWeaningPhase.test.ts:8-15`.
- Các lớp ghi trong Notes lấy từ bản vẽ (khung "3A · Thẻ Ăn dặm hôm nay" và "Trang Ăn dặm"), đã đổi `#b0520c` thành token `cat-solids`. Viết mỗi lớp thành chuỗi nguyên trong mã: Tailwind không thấy lớp ghép lúc chạy (`lib/ui/categories.ts:131-132`).
- Plan này không đụng database, không chạy lệnh `supabase` nào, không đọc tệp `.env*` nào và không có bước trình duyệt: phần đi thử nằm ở Task 5 của plan C2.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Tách phần dùng chung | Không gì đổi trên màn hình: Nhật ký và phiếu Ăn dặm vẽ đúng như cũ từ những phần mà trang mới cũng dùng được | không yêu cầu mới; giữ nguyên R35, R42 |
| 2 — Trang Ăn dặm với các bữa hôm nay | Mở `/an-dam`: có nút quay lại, nút "Ghi bữa", các bữa hôm nay; bấm một bữa thì sửa hoặc xóa được. Ở pha khác thì về Lớn lên | R8, R72; phần `/an-dam` của R2, R3, R7, R70; phần trang này của R124; T2 (chuyển hướng), T31 (`/an-dam`), T21 (danh sách bữa, tab, nút quay lại) |
| 3 — Thẻ "Ăn dặm hôm nay" | Hôm nay và trang Ăn dặm có thẻ nói bé ăn mấy bữa, đủ nhóm chưa, bữa sau nên có gì; bấm thẻ ở Hôm nay thì mở trang | R90–R93; phần thẻ này của R110, R114, R118, R119; T26; T25 (số bữa hôm nay), T19 (Hôm nay không gọi R18 khi có thẻ), T29 (Hôm nay ở pha khác) |
| 4 — "7 ngày qua" | Trang Ăn dặm có lưới bốn nhóm của 7 ngày và hai dòng tổng | R71, R73, R74; phần bảng tuần của R114, R119; T25 (`c`, `a`, `b`), T21 (lưới và hai dòng tổng) |
| Not in this plan |  | R84, R94, R95, R125, phần còn lại của R114, R118, R119 ở Lớn lên và Chiều cao, T7, T24, T27, T28, phần Chiều cao của T29, đi thử trên trình duyệt: plan C2. R75 và phần đọc trước của R3, T21: mốc D ("Lộ trình") và mốc E ("Bé đã thử"). T20, T30: mốc F. M5: người dùng. Mọi R, T, M còn lại: mốc A, B (đã dựng) hoặc D–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R74: "Bé chưa có bữa có món nào thì không có cả thẻ" | Thẻ "7 ngày qua" có khi danh sách 14 ngày trang đang giữ có ít nhất một bữa có món. Khác spec ở đúng một trường hợp: bé từng có bữa có món nhưng 14 ngày nay không có bữa nào như vậy thì trang không có thẻ | Muốn biết "chưa từng" phải đọc danh sách cả đời, mà R18 chỉ cho trang này dùng nó ở dòng phụ của "Bé đã thử" (mốc E) | assistant |
| R71 không nói trang đọc danh sách nào | Danh sách 14 ngày của `useStatsLogs`, cùng khóa với Lớn lên, Chiều cao và Thống kê (nút 14 ngày) | Đủ cho hôm nay và 7 ngày trước; mở từ Lớn lên thì có ngay | gap filled — assistant |
| Spec không nói `/an-dam` ra sao khi danh sách chưa tải, mất mạng hoặc lỗi | Như Thống kê: khung chờ; "Cần mạng để tải các bữa ăn dặm. Trang sẽ tự tải khi có mạng lại."; thẻ lỗi có nút "Thử lại". Đầu trang và nút "Ghi bữa" luôn có; thẻ hôm nay, danh sách và bảng tuần thì chưa | Ghi bữa không cần danh sách, và ghi được cả lúc mất mạng (R113) | gap filled — assistant |
| R72: dòng một là tên các món; không nói khi không món nào còn đọc được | Dòng một ghi "Ăn dặm · {lượng}" | Cùng chữ với R14 | gap filled — assistant |
| R72 liệt kê những gì một dòng có, không có dấu chờ đồng bộ | Dòng bữa trên trang này không có dấu đó; viên "n mục chờ đồng bộ" ở đầu trang vẫn báo | Làm đúng những gì R72 kể | gap filled — assistant |
| R91, R92 không nói riêng về ngày chỉ có bữa kiểu cũ | Theo đúng chữ của R91: ngoài tập ăn thì nhãn "Còn thiếu" và dòng kể cả bốn nhóm | App không biết bữa gõ tay có nhóm nào. Ở pha `open` chỉ những máy chưa ở pha đó (lúc xem thử) mới còn ghi ra bữa như vậy | gap filled — assistant |
| R93 không nói tới khung chờ của Hôm nay | `components/home/HomeSkeleton.tsx` không có hình của thẻ: thẻ hiện cùng lúc với dữ liệu, đẩy "24 giờ qua" xuống ở lần tải đầu | Khung chờ được vẽ trước khi biết pha, như ở plan B4a | gap filled — assistant |
| §7.0, R90 không nói bữa không đọc được (R124) được đếm ra sao | Nó là một bữa trong số bữa của hôm nay; nó không góp nhóm nào và không làm một ngày thành ngày tính | Bữa ăn có thật nhưng app không biết bát có gì: ngày chỉ có bữa đó mà đem chấm thì thành "thiếu" oan | gap filled — assistant |
| R73 không nêu màu của vòng rỗng; bản vẽ vẽ `muted` mờ 45% | Viền màu `muted` đủ đậm | Vòng phải thấy rõ ở cả 7 theme; bốn ô nhóm của phiếu Ăn dặm cũng đã bỏ độ mờ của bản vẽ | gap filled — assistant |
| §5.4: hết mỗi mốc có kiểm trên trang fixture | Plan này kết thúc bằng kiểu, test và build; đi thử trên trình duyệt làm một lần cho cả mốc ở Task 5 của plan C2 | Hai plan chạy liền nhau trên một nhánh | assistant |

## Contracts with Other Plans

**Consumes, từ mốc A và B (đã trên `main`):**

- Context của `QuickActionsProvider`: `weaningOpen`, `openInstant`, `showUndo`, `showDeleted`. `lib/hooks/useWeaningPhase.ts`: `useWeaningPhase(dob, role)`.
- `lib/data/weaning.ts`: `useFirstSolidsAt(babyId, enabled)`. `lib/rules/weaningHistory.ts`: `solidsTimes`, `learningStart`, `isLearningDay`.
- `lib/rules/meal.ts`: `mealGroups`, `missingGroupsText`, `mealLine`, `type MealLine`. `lib/rules/logDetails.ts`: `mealDetails`, `detailsSchemas`, `type MealItem`. `lib/content/foods.ts`: `FOODS`, `foodById`. `lib/content/weaning.ts`: `WEANING`, `type WeaningStage`. `lib/rules/weaning.ts`: `FOOD_GROUPS`, `type FoodGroup`. `lib/ui/categories.ts`: `FOOD_GROUP_DOT`.
- `components/history/LogSheets.tsx` với prop `weaningOpen`.

**Produces, cho plan C2 và mốc D, E:**

- `lib/nav.ts`: `HEALTH_WEANING`; `/an-dam` là một `BackPage`. Tiền tố `/an-dam` đã làm sáng tab Lớn lên cho hai trang con của mốc D và E.
- `lib/rules/weaningDays.ts`: `todaysMeals`, `mealLineOf`, `type WeaningChip`, `type WeaningToday`, `weaningToday`, `type WeaningWeekDay`, `type WeaningWeek`, `weaningWeek`, `weekChips`. `lib/rules/meal.ts`: `mealTitle`. `lib/content/weaning.ts`: `weaningStage`. `lib/content/foods.ts`: `foodGroupName`. `lib/rules/days.ts`: `weekdayShort`.
- `lib/hooks/useLearningFrom.ts`: `useLearningFrom(babyId, open, logs)`.
- `components/weaning/`: `GroupTiles`, `MealLineText`, `MealList`, `WeaningTodayCard`, `WeaningWeekCard`, `WeaningScreen`, `WeaningPage`. Mốc D thay chỗ chuyển hướng của `WeaningPage` ở pha `preview` bằng trang đọc trước; mốc D và E thêm các dòng lối vào của R75 vào cuối `WeaningScreen`.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Tách phần dùng chung

**Files:**

- Create: `lib/rules/weaningDays.ts`, `lib/hooks/useLearningFrom.ts`, `components/weaning/MealLineText.tsx`, `components/weaning/GroupTiles.tsx`
- Modify: `lib/content/foods.ts`, `components/history/HistoryList.tsx`, `components/history/HistoryScreen.tsx`, `components/weaning/FoodChooser.tsx`
- Test: `components/history/historylist.test.tsx`, `components/weaning/foodchooser.test.tsx`

**Interfaces:**

- Consumes: `mealDetails`, `mealLine`, `type MealLine`, `isLearningDay`, `useFirstSolidsAt`, `learningStart`, `solidsTimes`.
- Produces:

```ts
// lib/rules/weaningDays.ts. Every function here takes a list, or a log, of any type and in any order.
// R42, R72: the second line of a meal with foods, judged by the meal's own day; null for any other log
// and when the line has nothing to say. learningFrom: the Vietnam day the learning days start on, or null.
export function mealLineOf(log: LogLike, learningFrom: string | null): MealLine | null;

// lib/hooks/useLearningFrom.ts
// §7.0, R28: the Vietnam day ("YYYY-MM-DD") the 14 learning days start on, for a screen that holds `logs`.
// null while the first-meal query has no answer, and where the phase is not open: the query is then off,
// and what the device kept of it is not read.
export function useLearningFrom(babyId: string, open: boolean, logs: readonly LogLike[]): string | null;

// components/weaning/MealLineText.tsx and components/weaning/GroupTiles.tsx. No hook.
export function MealLineText({ line }: { line: MealLine }): ReactElement;
export function GroupTiles({ present }: { present: readonly FoodGroup[] }): ReactElement;

// lib/content/foods.ts: "Tinh bột", "Đạm", "Rau quả", "Chất béo".
export function foodGroupName(code: FoodGroup): string;
```

**Test seams:** không thay gì mới; hai test vẽ component thật.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `HistoryList` với `weaningOpen`, `learningFrom` `XA`; một bữa ngày −1 là `BÁT_ĐỦ` có `bi_do` mang `fresh` | vẽ | trong nút của bữa có đúng chuỗi `DÒNG_HAI` ghi dưới bảng | R42 (không đổi) |
| G2 | `FoodChooser` với `present` là `["starch", "protein"]` | vẽ | có đúng chuỗi `BỐN_Ô` ghi dưới bảng | R35 (không đổi) |

```html
DÒNG_HAI: <span class="text-[13px] leading-[18px]"><span class="font-medium text-good"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="mr-1 inline-block"><path d="M20 6 9 17l-5-5"></path></svg>Đủ 4 nhóm</span><span class="text-muted"> · bí đỏ là món mới</span></span>
BỐN_Ô: <div class="grid grid-cols-4 gap-1.5"><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap bg-good-soft font-semibold text-good-ink">✓ Tinh bột</span><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap bg-good-soft font-semibold text-good-ink">✓ Đạm</span><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap border border-dashed border-muted font-medium text-muted">Rau quả</span><span class="flex h-8 items-center justify-center rounded-full px-1 text-xs leading-4 whitespace-nowrap border border-dashed border-muted font-medium text-muted">Chất béo</span></div>
```

- [x] **Step 1: Viết hai test canh, xem chúng xanh với mã chưa đổi**

Run: `bunx vitest run components/history components/weaning`
Expected: G1, G2 xanh; mọi test có trước vẫn xanh.

- [x] **Step 2: Tách, không đổi một chữ nào trên màn hình**

Notes:

- `mealLineOf` là hàm riêng hiện có ở `components/history/HistoryList.tsx:34-47`, bỏ vế `weaningOpen`; `HistoryList` hỏi `weaningOpen ? mealLineOf(log, learningFrom) : null`.
- `MealLineText` là đoạn vẽ ở `components/history/HistoryList.tsx:79-105`, kể cả việc viết hoa chữ đầu của phần món mới khi không có phần kết luận (`:49-50`). Nó nằm trong một `<button>`, nên chỉ có phần tử nội dòng.
- `GroupTiles` là đoạn vẽ ở `components/weaning/FoodChooser.tsx:76-93`. Tên nhóm (`:9-12`) chuyển thành `foodGroupName`; `FoodChooser` vẫn dùng nó cho nhãn của bốn hàng chip.
- `useLearningFrom` là đoạn tính ở `components/history/HistoryScreen.tsx:99-109`, kể cả `useMemo` và vế "pha chưa `open` thì `null`"; `HistoryScreen` gọi hook đó. Các test "B4a C23" tới "B4a C26" của `components/history/historyscreen.test.tsx` là lưới đỡ của việc dời này: không sửa chúng.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test && git diff --stat -- components/history/historyscreen.test.tsx`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; lệnh `git diff` không in gì.

---

### Task 2: Trang Ăn dặm với các bữa hôm nay

**Files:**

- Create: `app/an-dam/page.tsx`, `components/weaning/WeaningPage.tsx`, `components/weaning/WeaningScreen.tsx`, `components/weaning/MealList.tsx`
- Modify: `lib/nav.ts`, `lib/rules/meal.ts`, `lib/rules/describeLog.ts`, `lib/rules/weaningDays.ts`, `sw/sw.template.js`
- Test: `lib/nav.test.ts`, `components/nav/backlinks.test.tsx`, `scripts/sw.test.ts`, `lib/rules/meal.test.ts`, `lib/rules/weaningDays.test.ts` (mới), `components/weaning/weaningpage.test.tsx` (mới), `components/weaning/weaningscreen.test.tsx` (mới)

**Interfaces:**

- Consumes: Task 1 `mealLineOf`, `useLearningFrom`, `MealLineText`; `useStatsLogs`, `useLogsRealtime`, `useMembers`, `useQuickActions`, `useWeaningPhase`, `LogSheets`, `historySheet`, `BackFromAddress`, `RedirectTo`, `AddPill`.
- Produces:

```ts
// lib/nav.ts
// R70: the Ăn dặm page, a page of the Lớn lên tab with every page under its address.
export const HEALTH_WEANING: NavItem = {
  label: "Ăn dặm",
  href: "/an-dam",
  icon: "bowl",
  color: "cat-solids",
  art: "solids",
};
// "/an-dam" is a BackPage: back to Lớn lên, or to Hôm nay with tu=hom-nay.

// lib/rules/meal.ts
// R72: the first line of a meal in the list of a day.
export function mealTitle(details: unknown): string;

// lib/rules/weaningDays.ts
// R72: the solids logs that started on today's Vietnam day, newest first.
export function todaysMeals<T extends LogLike>(logs: readonly T[], now: Date): T[];

// components/weaning/MealList.tsx. No hook: tests call it as a plain function.
export function MealList({ meals, learningFrom, onOpen }: {
  meals: LogRow[];
  learningFrom: string | null;
  onOpen: (log: LogRow) => void;
}): ReactElement;

// components/weaning/WeaningScreen.tsx: the page where the phase is open.
// components/weaning/WeaningPage.tsx: that page; in any other phase it goes to /suc-khoe (R2, R8).
type Props = { baby: Baby; member: FamilyMember; userId: string; back?: Back };
export function WeaningScreen(props: Props): ReactElement;
export function WeaningPage(props: Props): ReactElement;
```

**Test seams:** Mọi test đặt đồng hồ ở `NOW` (`vi.setSystemTime`). `components/weaning/weaningpage.test.tsx` vẽ trang của `app/an-dam/page.tsx`, thay `next/navigation` và `AuthGate` như `components/nav/backpages.test.tsx:13-34` (bé có `dob`), thay `RedirectTo` như `components/nav/redirects.test.tsx:6-7`, và `./WeaningScreen` bằng một bản ghi lại props; `useWeaningPhase` chạy thật, với `useSyncExternalStore` thay như `lib/hooks/useWeaningPhase.test.ts:8-15` và khóa xem thử giả như `:46-52` ở đó. `components/weaning/weaningscreen.test.tsx` thay `@/lib/data/logs` (chỉ `useStatsLogs`: ghi lại tham số, trả `state.logs`), `@/lib/data/weaning` (`useFirstSolidsAt` ghi lại tham số và trả `state.first`; `useWeaningLogs` là hàm theo dõi), `@/lib/data/realtime`, `@/lib/data/family` và `@/components/actions/QuickActions` (context có `weaningOpen: true`) theo cách của `components/history/historyscreen.test.tsx:31-60`; `LogSheets` là một bản ghi lại props; `MealList` và `AddPill` được ghi lại props mà vẫn được vẽ; `react` qua `withKeptState` (`components/ui/testState.ts`) để thấy state sau khi bấm. Khi một dòng không nói gì thêm: bé sinh "2026-06-01", `state.first.data` là "2026-12-01T02:00:00.000Z".

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | — | `activeTab` với "/an-dam", "/an-dam/x", "/an-dam-cu" | "health", "health", `null` | R70; T21 |
| C2 | — | `backFor("/an-dam", …)` không có tham số, với `tu=hom-nay`, với `tu=lon-len` | `{ href: "/suc-khoe", label: "Lớn lên" }`; `{ href: "/", label: "Hôm nay" }`; `{ href: "/suc-khoe", label: "Lớn lên" }` | R70; T21 |
| C3 | service worker như test "install caches the shell…" của `scripts/sw.test.ts` | cài | kho có "/an-dam" | R7; T31 |
| C4 | trang `/an-dam`, bé sinh "2026-06-01"; địa chỉ không có `tu`, rồi có `tu=hom-nay` | vẽ | `WeaningScreen` nhận `back` là "Lớn lên" (`/suc-khoe`), rồi "Hôm nay" (`/`); `RedirectTo` không được vẽ | R70; T2, T21 |
| C5 | trang `/an-dam`: bé sinh "2026-07-20"; bé sinh "2026-08-20"; bé sinh "2026-08-20" với khóa xem thử của máy là "1", người xem có `role` "member", rồi "owner" | vẽ | ba lần đầu `RedirectTo` được vẽ một lần với `{ href: "/suc-khoe" }` và `WeaningScreen` không được vẽ; lần cuối ngược lại: `WeaningScreen` được vẽ, `RedirectTo` không | R2, R5, R8; T2 |
| C6 | `details` của lần lượt: bữa [chao, thit_lon, bi_do]; bữa có món của `GÓI` rồi `{ id: "ngo", fresh: true }`, `amount` "little"; bữa chỉ có `{ id: "mon_da_bo" }`, `amount` "lots"; `{ food: "Cháo bí đỏ", amount: "some", isNew: true, reaction: "nổi mẩn" }`; bữa không đọc được | `mealTitle` | "Cháo, thịt lợn, bí đỏ · vừa"; "Bột gói gạo sữa, ngô · ít"; "Ăn dặm · nhiều"; "Cháo bí đỏ · vừa"; "Bản ghi không hợp lệ" | R72, R13, R124 |
| C7 | theo thứ tự này: bữa [chao] lúc 08:00 ngày 0; bữa kiểu cũ lúc 09:30 ngày 0; bữa [trung] lúc 2026-12-29T17:30:00.000Z (00:30 ngày 0); bữa [ngo] lúc 2026-12-29T16:30:00.000Z (23:30 ngày −1); một log `bottle` và một log `reaction` của ngày 0 | `todaysMeals` với `NOW` | ba bữa: kiểu cũ, [chao], [trung] | R72 |
| C8 | `state.logs.data` là `[]` | vẽ `WeaningScreen`; gọi `onClick` mà `AddPill` nhận | tiêu đề "Ăn dặm"; nút có chữ "Ghi bữa" và `aria-label="Ghi bữa ăn dặm"`; `openInstant` được gọi một lần với đúng một tham số, "solids" | R32, R71 |
| C9 | như C8 | vẽ | `useStatsLogs` được hỏi với ("b1", "2026-12-15T17:00:00.000Z"), `useFirstSolidsAt` với ("b1", `true`); `useLogsRealtime` được gọi với "b1"; `useWeaningLogs` không được gọi | R18, R28 |
| C10 | `state.logs.data`, cũ trước: bữa [trung] ngày −1; bữa kiểu cũ lúc 08:00 ngày 0; `BÁT_ĐỦ` có `bi_do` mang `fresh` lúc 09:30 ngày 0; một log `bottle` ngày 0 | vẽ | đúng một danh sách, hai dòng, mỗi dòng là một `<button type="button">`; dòng đầu có, theo thứ tự, "09:30", "Cháo, thịt lợn, bí đỏ, dầu ăn · vừa", "Đủ 4 nhóm", " · bí đỏ là món mới"; dòng sau có "08:00", "Cháo bí đỏ · vừa" và không có `text-[13px] leading-[18px]` nào (không có dòng hai) | R72, R42; T21 |
| C11 | `state.first.data` là `null`; danh sách có bữa [chao] ngày 0 và bữa [chao] ngày 17/12; rồi đổi ngày 17/12 thành 16/12; rồi, vẫn với 16/12, `state.first` là `{ data: undefined }` | vẽ | lần đầu không có chữ "Thiếu" (30/12 là ngày thứ 14); lần hai dòng của bữa hôm nay có "Thiếu đạm, rau quả và chất béo"; lần ba không có chữ "Thiếu" | §7.0, R42, R114 |
| C12 | danh sách chỉ có `BÁT_ĐỦ` ngày −1 | vẽ | `MealList` không được vẽ, trang không có `<ul` nào | R72, R119 |
| C13 | bữa không đọc được ở ngày 0 | vẽ | một dòng "Bản ghi không hợp lệ", bấm được, không có "Thiếu" và không có "Đủ 4 nhóm" | R72, R124 |
| C14 | như C10 | vẽ; gọi `onOpen` mà `MealList` nhận với bữa lúc 09:30; vẽ lại; gọi `onClose` mà `LogSheets` nhận; vẽ lại | `LogSheets` nhận `sheet` lần lượt là `null`, `{ kind: "log", log: bữa đó }`, `null`; mọi lần nhận `weaningOpen` `true`, `rows` là danh sách của trang, `onSaved` và `onDeleted` là `showUndo` và `showDeleted` của context | R72 |
| C15 | `MealList` gọi như một hàm thường với hai bữa | bấm nút thứ hai | `onOpen` được gọi một lần, với bữa thứ hai | R72 |
| C16 | `state.logs` là: đang tải (`isPending`, `fetchStatus` "fetching"); chờ mạng (`fetchStatus` "paused"); lỗi mà chưa có dữ liệu; lỗi nhưng còn giữ dữ liệu của C10 | vẽ | lần lượt: có khung chờ (`kb-pulse`); "Cần mạng để tải các bữa ăn dặm. Trang sẽ tự tải khi có mạng lại."; thẻ `role="alert"` có nút "Thử lại" gọi `refetch`; hai dòng bữa của C10, không có thẻ lỗi. Cả bốn lần đều có tiêu đề "Ăn dặm" và nút "Ghi bữa"; ba lần đầu không vẽ `MealList` | R71, R113 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/nav.test.ts scripts/sw.test.ts lib/rules components/nav components/weaning`
Expected: C1–C16 đỏ (`weaningpage.test.tsx` và `weaningscreen.test.tsx` đỏ cả tệp vì chưa có module); mọi test có trước vẫn xanh.

- [x] **Step 2: Đọc hướng dẫn, rồi dựng trang**

Notes:

- Đọc `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` trước khi viết `app/an-dam/page.tsx`. Tệp đó theo mẫu `app/tang-truong/chieu-cao/page.tsx`: `BackFromAddress page="/an-dam"` bọc ngoài `AuthGate need="baby"`, bên trong là `WeaningPage`.
- `WeaningPage` hỏi `useWeaningPhase(baby.dob, member.role)`: `open` thì `WeaningScreen`, không thì `<RedirectTo href="/suc-khoe" />`. Đừng để phép kiểm này trong `WeaningScreen`: một `return` sớm ở đó đứng trước các hook khác.
- `lib/nav.ts`: thêm `HEALTH_WEANING.href` vào `HEALTH_PREFIXES` (`:147-153`), một dòng vào `BACK_DEFAULT` (`:193-206`) và một dòng vào `BACK_FROM` (`:212-224`). Hai kỳ vọng có sẵn đổi theo: bảng `tab` của `lib/nav.test.ts:368-386` thêm `"/an-dam": "health"` và `toHaveLength(12)` thành 13; `BACK_FOR` của `components/nav/backlinks.test.tsx:16-29` thêm `["components/weaning/WeaningScreen.tsx", "/an-dam"]`, vì `back` mặc định của `WeaningScreen` là `backFor("/an-dam")`.
- `sw/sw.template.js`: thêm "/an-dam" vào `PAGES` (`:18-42`), sau "/suc-khoe".
- `mealTitle`: chữ của "Lượng" là bảng `AMOUNT` của `lib/rules/describeLog.ts:35`, và cách nối tên viết thường là `lowerNames` (`:52`): export chúng, đừng chép. Bữa kiểu cũ chỉ ghi `{food} · {lượng}`, không kèm "món mới" hay phản ứng như `describeLog`.
- `WeaningScreen`: `now` là `useNow(30_000)`; danh sách là `useStatsLogs(baby.id, statsFetchSince(vnDayRange(now, 14)))`; `nameOf`, state `sheet` và lời gọi `LogSheets` như `components/history/HistoryScreen.tsx:148-152` và `:231-243`, với `weaningOpen` là `true`; các trạng thái chưa có dữ liệu theo thứ tự của `components/stats/StatsScreen.tsx:149-160`. Khung trang là `mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2`; `PageHeader` có `back` và `action` là `AddPill`.
- "Ghi bữa" gọi `openInstant("solids")`, không đưa thẳng `openInstant` cho `onClick`: sự kiện bấm sẽ thành tham số thứ hai (`initial`).
- `MealList`: `glass overflow-hidden rounded-[22px]`; mỗi dòng một nút `flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left`; giờ `w-11 shrink-0 text-[15px] font-semibold text-ink tabular-nums` lấy từ `logTimeText`; rồi một cột `flex min-w-0 flex-1 flex-col` có tên `text-base text-ink`, xuống dòng được, không cắt, và `MealLineText` khi `mealLineOf` khác `null`; cuối dòng `<Icon name="chevronRight" size={16} className="shrink-0 text-muted" />`.

- [x] **Step 3: Chạy cả bộ test, rồi build**

Run: `bun run typecheck && bun run test && bun run build > "${TMPDIR:-/tmp}/kb-c1-build.log" 2>&1; echo "exit $?"; grep "/an-dam" "${TMPDIR:-/tmp}/kb-c1-build.log"`
Expected (hai dòng của build: not run here): `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; `exit 0`; một dòng có `○ /an-dam` (trang tĩnh). Đặt `TMPDIR` là thư mục nháp của phiên. Build phải chạy ở task này: không test nào thấy một trang đọc địa chỉ mà thiếu ranh giới `Suspense`, chỉ `next build` báo lỗi.

---

### Task 3: Thẻ "Ăn dặm hôm nay"

**Files:**

- Create: `components/weaning/WeaningTodayCard.tsx`
- Modify: `lib/content/weaning.ts`, `lib/rules/weaningDays.ts`, `components/weaning/WeaningScreen.tsx`, `components/home/HomeScreen.tsx`
- Test: `lib/content/weaning.test.ts`, `lib/rules/weaningDays.test.ts`, `components/weaning/weaningtodaycard.test.tsx` (mới), `components/weaning/weaningscreen.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: Task 1 `GroupTiles`, `useLearningFrom`; Task 2 `todaysMeals`, `HEALTH_WEANING`; `mealDetails`, `mealGroups`, `missingGroupsText`, `isLearningDay`, `ageDays`, `StatusChip`.
- Produces:

```ts
// lib/content/weaning.ts
// R84, R90: the stage whose days hold that age, both ends included; null when none does (from day 730 on).
export function weaningStage(ageDays: number): WeaningStage | null;

// lib/rules/weaningDays.ts
export type WeaningChip = { text: string; tone: "good" | "warn" | "neutral" };
// R90–R92: what the card "Ăn dặm hôm nay" says.
export type WeaningToday = {
  // Every meal of the day, typed by hand or with foods.
  meals: number;
  // "Chưa ghi bữa nào" or "Đã ăn {n} bữa", then " · nên {min}–{max} bữa" at an age whose stage has meals.
  line: string;
  // The groups today's meals with foods had, taken together.
  groups: FoodGroup[];
  chip: WeaningChip | null;
  note: string | null;
};
export function weaningToday(input: {
  logs: readonly LogLike[];
  now: Date;
  ageDays: number;
  learningFrom: string | null;
}): WeaningToday;

// components/weaning/WeaningTodayCard.tsx. No hook. With href the whole card is one link; without, plain.
export function WeaningTodayCard({ today, href }: { today: WeaningToday; href?: string }): ReactElement;
```

**Test seams:** luật thuần và thẻ: không thay gì. `weaningscreen.test.tsx` như Task 2. `components/home/homescreen.test.tsx`: đồng hồ của tệp là 12:00 ngày 14/11/2026, bé 65 ngày tuổi (giai đoạn "Trước 6 tháng", không có `meals`); `useQuickActions` nhận `weaningOpen` qua `state.weaningOpen`; hai truy vấn của ăn dặm đã là hàm theo dõi (`:56-59`), test đặt được câu trả lời của `useFirstSolidsAt`.

**Cases** (với `weaningToday`: `now` là `NOW`, `ageDays` là 212 và `learningFrom` là `XA`, trừ khi dòng nói khác):

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G3 | `HomeScreen` đã tải xong với một bữa [chao] trong ngày; `state.weaningOpen` không có, rồi `false` | vẽ | không có chữ "Ăn dặm hôm nay", không có chuỗi "/an-dam" nào | R107; T29 |
| G4 | nửa đầu của test có sẵn "B4b G4" ở `components/home/homescreen.test.tsx:668-676` | thêm ", C1/G4" vào tên | vẫn xanh: ở mọi pha `useWeaningLogs` không được gọi | R18, §5.1; T19 |
| C17 | tuổi 0, 182, 183, 273, 274, 365, 729, 730, −1 | `weaningStage` | `id` lần lượt "truoc-6m", "truoc-6m", "6-8m", "6-8m", "9-11m", "12-23m", "12-23m", rồi `null`, `null` | R84, R90, R118 |
| C18 | danh sách rỗng; rồi chỉ có `BÁT_ĐỦ` ngày −1 | `weaningToday` | cả hai: `{ meals: 0, line: "Chưa ghi bữa nào · nên 1–2 bữa", groups: [], chip: null, note: null }` | R90, R91, R119; T25, T26 |
| C19 | `BÁT_ĐỦ` ngày 0 | `weaningToday` | `{ meals: 1, line: "Đã ăn 1 bữa · nên 1–2 bữa", groups: ["starch", "protein", "veg", "fat"], chip: { text: "Đủ 4 nhóm", tone: "good" }, note: null }` | R90, R91, R92; T26 |
| C20 | ngày 0: bữa [chao, bi_do] lúc 08:00, bữa [thit_bo] lúc 09:00, một bữa kiểu cũ, một log `bottle`, một log `reaction`; ngày −1: `BÁT_ĐỦ` | `weaningToday` | `{ meals: 3, line: "Đã ăn 3 bữa · nên 1–2 bữa", groups: ["starch", "protein", "veg"], chip: { text: "Còn thiếu", tone: "warn" }, note: "Bữa sau nên có chất béo." }` | R90–R92, R106; T25 (đếm cả hai dạng), T26 |
| C21 | `learningFrom` "2026-12-20"; ngày 0 có bữa [chao]; rồi có `BÁT_ĐỦ` | `weaningToday` | lần đầu `chip` `{ text: "Đang tập ăn", tone: "neutral" }`, `note` "14 ngày đầu Kim Bun chưa chấm thiếu chất."; lần sau `chip` `{ text: "Đủ 4 nhóm", tone: "good" }`, `note` `null` | R91, R92; T26 |
| C22 | ngày 0 có bữa [chao]; `learningFrom` "2026-12-17", rồi "2026-12-16" | `weaningToday` | `chip.text` "Đang tập ăn" (ngày thứ 14), rồi "Còn thiếu" (ngày thứ 15) | §7.0, R91; T25 |
| C23 | `learningFrom` `null`; ngày 0 có bữa [chao]; rồi có `BÁT_ĐỦ` | `weaningToday` | cả hai lần `chip` và `note` là `null`; `groups` là `["starch"]`, rồi đủ bốn | R91, R114; T26 |
| C24 | ngày 0 chỉ có một bữa kiểu cũ; rồi chỉ có một bữa không đọc được; rồi chỉ có bữa `{ id: "mon_da_bo" }` | `weaningToday` | cả ba: `meals` 1, `groups` `[]`, `chip.text` "Còn thiếu", `note` "Bữa sau nên có tinh bột, đạm, rau quả và chất béo." | R91, R92, R110 |
| C25 | `BÁT_ĐỦ` ngày 0; `ageDays` 300, 400, 132, 730 | `weaningToday` | `line` là "Đã ăn 1 bữa · nên 3–4 bữa", "Đã ăn 1 bữa · nên 3–5 bữa", "Đã ăn 1 bữa", "Đã ăn 1 bữa" | R90, R118; T26 |
| C26 | bữa [chao] lúc 2026-12-29T17:30:00.000Z; rồi lúc 2026-12-29T16:30:00.000Z | `weaningToday` | `meals` 1; rồi 0 | §7.0 (ngày theo giờ Việt Nam) |
| C27 | `WeaningTodayCard` với kết quả của C20, không có `href` | vẽ | "Ăn dặm hôm nay"; "Đã ăn 3 bữa · nên 1–2 bữa"; "Còn thiếu" trong một phần tử có `bg-warn-soft`; bốn ô "✓ Tinh bột", "✓ Đạm", "✓ Rau quả" và "Chất béo" (ô sau cùng có `border-dashed`); "Bữa sau nên có chất béo."; vòng `bg-cat-solids/15`; không có `<a` và không có `<button` | R71, R90–R92; T26 |
| C28 | `WeaningTodayCard` với kết quả của C18 và `href` "/an-dam?tu=hom-nay" | vẽ | cả thẻ nằm trong đúng một `<a href="/an-dam?tu=hom-nay"`; "Chưa ghi bữa nào · nên 1–2 bữa"; cả bốn ô có `border-dashed`; không có `rounded-full px-2.5` (không nhãn); không có "Bữa sau" và không có "14 ngày đầu" | R90–R93, R119; T26 |
| C29 | `WeaningScreen`; danh sách của C20; rồi danh sách rỗng | vẽ | lần đầu "Ăn dặm hôm nay" đứng trước danh sách bữa, có "Đã ăn 3 bữa · nên 1–2 bữa"; lần sau có "Chưa ghi bữa nào · nên 1–2 bữa" và không có danh sách; cả hai lần trang không có chuỗi "/an-dam" nào | R71, R119; T21 |
| C30 | `HomeScreen` đã tải xong, `state.weaningOpen` `true`, `useFirstSolidsAt` trả `{ data: "2026-10-01T02:00:00.000Z" }`; trong ngày có bữa [chao, bi_do], chưa có Vitamin D | vẽ | theo thứ tự: "Ghi Vitamin D hôm nay", `href="/an-dam?tu=hom-nay"`, "Ăn dặm hôm nay", ">Đã ăn 1 bữa<" (không có phần "nên … bữa"), "Còn thiếu", "Bữa sau nên có đạm và chất béo.", ">24 giờ qua<" | R93; T26 |
| C31 | như C30, thêm Vitamin D đã ghi trong ngày | vẽ | thẻ vẫn đứng sau ">Ghi nhanh<" và trước ">24 giờ qua<" | R93; T26 |
| C32 | `HomeScreen`, `state.weaningOpen` `true` rồi `false` | vẽ | `useFirstSolidsAt` được gọi với ("b1", `true`), rồi ("b1", `false`) | R28 |
| C33 | `HomeScreen`, `state.weaningOpen` `true`, danh sách chưa tải (`fetchStatus` "paused"), rồi lỗi mà chưa có dữ liệu; `WeaningScreen` ở ba trạng thái chưa có dữ liệu của C16 | vẽ | không lần nào có "Ăn dặm hôm nay" hay "Chưa ghi bữa nào" | R93 (xem Spec Deviations) |
| C34 | như C30 nhưng `data` của `useFirstSolidsAt` là `null` (bữa trong ngày là bữa đầu tiên); rồi là `undefined` | vẽ | lần đầu "Đang tập ăn" và "14 ngày đầu Kim Bun chưa chấm thiếu chất."; lần sau không có nhãn nào, không có "Bữa sau nên có" | §7.0, R91, R114 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/content lib/rules/weaningDays.test.ts components/weaning components/home`
Expected: G3, G4 xanh; C17–C34 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết luật, thẻ, rồi đặt thẻ vào hai trang**

Notes:

- `weaningStage` theo mẫu `nutritionStage` (`lib/content/nutrition.ts:36-45`), đọc `WEANING.stages`.
- `groups` là `mealGroups` của mọi món trong các bữa có món của hôm nay gộp lại; một bữa không đọc được vẫn được đếm là một bữa (R106) nhưng không góp nhóm nào.
- Thứ tự xét nhãn (R91): không có bữa nào hoặc `learningFrom` là `null` thì không nhãn, kể cả khi đủ bốn nhóm; đủ bốn nhóm thì "Đủ 4 nhóm"; hôm nay thuộc tập ăn thì "Đang tập ăn"; còn lại "Còn thiếu". Dòng của R92 đi theo nhãn.
- Thẻ: `glass flex flex-col gap-3 rounded-[26px] p-4`. Hàng đầu `flex items-center gap-3`: vòng `flex size-11 shrink-0 items-center justify-center rounded-full` cộng `CATEGORY_CHIP["cat-solids"]` với `<ArtIcon name="solids" size={28} />`; tên `text-base leading-[22px] font-bold text-ink` và dòng phụ `text-[13px] leading-[18px] text-muted` trong một cột `min-w-0 flex-1`; `StatusChip` khi có nhãn. Rồi `GroupTiles`, rồi dòng `text-[13px] leading-[18px] text-ink`. Có `href` thì phần tử ngoài cùng là `Link`, không thì `section`.
- `WeaningScreen`: thẻ đứng trên danh sách bữa, hai khối cách nhau 10 px (một `section` `flex flex-col gap-2.5`), không có `href`.
- `HomeScreen`: gọi `useLearningFrom(baby.id, actions.weaningOpen, rows)` cùng chỗ với các hook khác, không đặt trong điều kiện; vẽ thẻ khi `actions.weaningOpen && logs.data`, giữa nút Vitamin D và `StatsSection` (`components/home/HomeScreen.tsx:220-237`), với `href` là `HEALTH_WEANING.href` cộng "?tu=hom-nay". Không gọi `useWeaningLogs` ở đây.
- Một kỳ vọng có sẵn đổi theo: test "B4b G4" còn đòi `useFirstSolidsAt` không được gọi. R28 cho thẻ này đọc truy vấn đó, nên câu ấy chuyển thành dòng C32; đổi tên test và hai lời chú thích ở `components/home/homescreen.test.tsx:55` và `:665-666` cho đúng.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: "7 ngày qua"

**Files:**

- Create: `components/weaning/WeaningWeekCard.tsx`
- Modify: `lib/rules/days.ts`, `lib/rules/symptomDay.ts`, `lib/rules/weaningDays.ts`, `components/weaning/WeaningScreen.tsx`
- Test: `lib/rules/weaningDays.test.ts`, `components/weaning/weaningweekcard.test.tsx` (mới), `components/weaning/weaningscreen.test.tsx`

**Interfaces:**

- Consumes: Task 1 `foodGroupName`; Task 3 `type WeaningChip`; `mealDetails`, `mealGroups`, `foodById`, `vnDayRange`, `isLearningDay`, `FOOD_GROUP_DOT`, `StatusChip`.
- Produces:

```ts
// lib/rules/weaningDays.ts
// §7.0, D22: one of the 7 full Vietnam days before today.
export type WeaningWeekDay = {
  day: string; // "YYYY-MM-DD"
  // At least one meal with foods, and not one of the learning days.
  counted: boolean;
  // What the day's meals with foods had, taken together; [] and false on a day that is not counted.
  groups: FoodGroup[];
  // Meat, fish or egg.
  animal: boolean;
};
export type WeaningWeek = {
  days: WeaningWeekDay[]; // 7, oldest first
  counted: number; // the spec's c
  full: number; // a: counted days with the four groups
  animal: number; // b: counted days with meat, fish or egg
};
// learningFrom null: no day is counted (R114).
export function weaningWeek(input: {
  logs: readonly LogLike[];
  now: Date;
  learningFrom: string | null;
}): WeaningWeek;
// R74, R94: the chips of the two totals; null with fewer than 3 counted days.
export function weekChips(week: WeaningWeek): { full: WeaningChip; animal: WeaningChip } | null;

// lib/rules/days.ts: "T2" … "T7", "CN".
export function weekdayShort(day: string): string;

// components/weaning/WeaningWeekCard.tsx. No hook. The title "7 ngày qua" and the card under it.
export function WeaningWeekCard({ week }: { week: WeaningWeek }): ReactElement;
```

**Test seams:** luật thuần và thẻ: không thay gì. `weaningscreen.test.tsx` như Task 2.

**Cases** (`now` là `NOW`, `learningFrom` là `XA`, trừ khi dòng nói khác):

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C35 | `TUẦN` | `weaningWeek` | `days` là bảy ngày từ "2026-12-23" tới "2026-12-29"; `counted` của chúng `true, true, true, false, false, true, true`; `groups` của ngày −7, −6, −5 đủ bốn, của ngày −2 `["starch", "protein"]`, của ngày −1 `["protein"]`, của ngày −4 và −3 `[]`; `animal` của chúng `true, true, false, false, false, false, true`; `counted` 5, `full` 3, `animal` 3 | §7.0, D22; T25 |
| C36 | `TUẦN`; `learningFrom` "2026-12-12", rồi "2026-12-11" | `weaningWeek` | `counted` 2, `full` 0, `animal` 1 (ngày 25/12 là ngày thứ 14); rồi `counted` 3, `full` 1, `animal` 1 (25/12 là ngày thứ 15) | §7.0; T25 |
| C37 | `TUẦN`; `learningFrom` `null` | `weaningWeek` | `counted` 0, `full` 0, `animal` 0; cả bảy ngày `counted` `false` và `groups` `[]` | R114; T25 |
| C38 | ngày −3: bữa có món của `GÓI`; ngày −2: bữa chỉ có `{ id: "mon_da_bo" }`; ngày −1: bữa không đọc được | `weaningWeek` | ngày −3 được tính, `groups` `["starch", "protein"]`, `animal` `false` (món của nhà không bao giờ là thịt cá trứng); ngày −2 được tính, `groups` `[]`; ngày −1 không được tính; `counted` 2 | §7.0, D11, R110, R124; T25 |
| C39 | bữa [trung] lúc 2026-12-29T17:30:00.000Z (00:30 ngày 0); bữa [trung] lúc 2026-12-22T17:30:00.000Z (00:30 ngày −7) | `weaningWeek` | `counted` 1, và đó là ngày "2026-12-23" | §7.0 |
| C40 | tuần có `counted`, `full`, `animal` là 2, 2, 2; 3, 3, 3; 5, 3, 3; 3, 0, 0 | `weekChips` | `null`; rồi `full` và `animal` đều `{ text: "Đều", tone: "good" }`; rồi `{ text: "Sót 2 ngày", tone: "neutral" }` và `{ text: "Còn thiếu", tone: "warn" }`; rồi `{ text: "Sót 3 ngày", tone: "neutral" }` và `{ text: "Còn thiếu", tone: "warn" }` | R74, R94; T21 |
| C41 | `WeaningWeekCard` với tuần của C35 | vẽ | tiêu đề "7 ngày qua"; hàng đầu "T4", "T5", "T6", "T7", "CN", "T2", "T3"; nhãn hàng "Tinh bột", "Đạm", "Rau quả", "Chất béo", "Đủ 4 nhóm"; 15 phần tử `role="img"` có `aria-label="có"` và 5 phần tử có `aria-label="không có"`; bảy ô của "Tinh bột" là có, có, có, trống, trống, có, không có; của "Đạm" là có, có, có, trống, trống, có, có; của "Chất béo" là có, có, có, trống, trống, không có, không có; chấm của bốn hàng mang `bg-cat-diaper`, `bg-cat-med`, `bg-cat-tummy`, `bg-cat-bath`; phần tử "không có" có `border-2` và không có lớp `bg-` nào; hàng cuối: ba icon `check`, hai ô trống, hai "–" | R73; T21 |
| C42 | như C41 | vẽ | dưới lưới: "Đủ 4 nhóm", "3 trên 5 ngày có ghi", "Sót 2 ngày" trong một phần tử có `bg-line`; "Thịt, cá, trứng", "3 trên 5 ngày có ghi · nên mỗi ngày", "Còn thiếu" trong một phần tử có `bg-warn-soft`; không có "Chưa đủ dữ liệu 7 ngày." | R74; T21 |
| C43 | tuần của C36 với `counted` 2 | vẽ | lưới vẫn có, với 3 phần tử "có" và 5 phần tử "không có" (chỉ hai ngày được tính); dưới lưới chỉ có "Chưa đủ dữ liệu 7 ngày." (`text-muted`); không có "ngày có ghi" | R74; T21 |
| C44 | `WeaningScreen` với `TUẦN`; rồi với danh sách chỉ có bữa kiểu cũ ở ngày −1 và ngày 0; rồi với một bữa [chao] ngày 0 | vẽ | lần đầu "7 ngày qua" đứng sau danh sách bữa hôm nay và có "3 trên 5 ngày có ghi"; lần hai không có "7 ngày qua"; lần ba có "7 ngày qua" với "Chưa đủ dữ liệu 7 ngày." | R71, R74, R119; T21 |
| C45 | `WeaningScreen` với `TUẦN`; `state.first` là `{ data: undefined }` | vẽ | "7 ngày qua" có "Chưa đủ dữ liệu 7 ngày.", không có `aria-label="có"` và không có `aria-label="không có"` | R114; T21 |
| C46 | `WeaningWeekCard` với một tuần mà cả bảy ngày là `BÁT_ĐỦ` | vẽ | "7 trên 7 ngày có ghi", "7 trên 7 ngày có ghi · nên mỗi ngày", hai nhãn "Đều" có `bg-good-soft`; 28 phần tử "có", bảy icon `check` | R73, R74 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/weaningDays.test.ts lib/rules/symptomDay.test.ts components/weaning`
Expected: C35–C46 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết luật của tuần và thẻ, rồi đặt thẻ vào trang**

Notes:

- Bảy ngày là `vnDayRange(now, 8).slice(0, 7)`, như `habitStats` (`lib/rules/habits.ts:62-63`). Một ngày được tính khi có ít nhất một log `solids` mà `mealDetails` đọc được và `isLearningDay(ngày, learningFrom)` là `false`: bữa kiểu cũ và bữa không đọc được không làm một ngày thành ngày tính, còn bữa chỉ có món lạ thì có.
- Thịt cá trứng: món danh mục có `animal` là "flesh" hoặc "egg" (`foodById`); "dairy" không tính, món của nhà không bao giờ tính.
- `weekdayShort` lấy từ bảng `WEEKDAY_SHORT` ở `lib/rules/symptomDay.ts:175`: chuyển bảng sang `lib/rules/days.ts` và cho `dayStrip` (`:211`) gọi hàm mới. Các test có sẵn của `symptomDay` là lưới đỡ.
- Thẻ: tiêu đề `mx-1 text-xl leading-[26px] font-bold text-ink`; thẻ `glass flex flex-col gap-3.5 rounded-[26px] p-4`; lưới `grid grid-cols-[78px_repeat(7,minmax(0,1fr))] items-center gap-y-2.5`, ô đầu của hàng tên thứ để trống; tên thứ `text-center text-xs leading-4 font-semibold text-muted`; nhãn hàng `text-[13px] leading-[18px] font-semibold text-ink`; mỗi ô `flex justify-center`. Chấm `size-[18px] rounded-full` cộng `FOOD_GROUP_DOT[nhóm]`; vòng `size-[18px] rounded-full border-2 border-muted`; cả hai có `role="img"` và `aria-label`. Hàng cuối: `<Icon name="check" size={16} strokeWidth={3} className="text-good" />`, "–" `text-[13px] leading-4 text-muted`, hoặc ô rỗng.
- Dưới lưới: một vạch `h-px bg-line`, rồi hai dòng `flex items-center gap-2`, mỗi dòng một cột `min-w-0 flex-1` (tên `text-[15px] leading-5 font-semibold text-ink`, dòng phụ `text-[13px] leading-[18px] text-muted`) và `StatusChip`; `weekChips` là `null` thì thay hai dòng bằng "Chưa đủ dữ liệu 7 ngày.".
- `WeaningScreen` vẽ thẻ khi danh sách trang đang giữ có ít nhất một bữa có món (xem Spec Deviations), sau khối thẻ hôm nay và danh sách bữa. Tuần và hôm nay cùng đọc `logs.data` và cùng một `learningFrom`.

- [x] **Step 3: Chạy cả bộ test và build, soát bảng Requirement Coverage, đặt Status**

Run: `bun run typecheck && bun run test && bun run build > "${TMPDIR:-/tmp}/kb-c1-build.log" 2>&1; echo "exit $?"`
Expected (dòng của build: not run here): `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3337; `exit 0`.

Theo luật 6: với từng yêu cầu và từng test của bảng, nêu test đã chứng minh nó và kết quả. Báo cáo nêu rõ rằng chưa có gì của plan này được xem trên trình duyệt (việc đó ở Task 5 của plan C2) và nhánh chưa gộp, chưa đẩy. Status của spec để nguyên.

---

## Execution Log

- 2026-12-31 · Trước Task 1: nền đúng như plan ghi (`98e889c`: 287 tệp / 3337 test, `tsc` sạch). Người dùng chọn mỗi task một commit; hai tệp plan và tệp fixture không commit.
- 2026-12-31 · Task 1: Step 1 và Step 3 đúng như Expected (Step 1: G1, G2 xanh với mã chưa đổi; Step 3: `tsc` sạch, 287 tệp / 3339 test, `historyscreen.test.tsx` không đổi). Step 2, điều plan để ngỏ: tên nhóm viết thường của `lib/rules/meal.ts` và bảng tên nhóm riêng của `components/weaning/OwnFoodSheet.tsx` để nguyên: plan chỉ nêu `FoodChooser`.
- 2026-12-31 · Task 2: Step 1 và Step 3 đúng như Expected (Step 1: C1–C16 đỏ; Step 3: `tsc` sạch, 290 tệp / 3356 test, build thoát 0, `○ /an-dam` là trang tĩnh). Step 2, những điều plan để ngỏ: (a) thêm tệp `lib/rules/testMeals.ts`, không có trong mục Files: dữ liệu dùng chung của các bảng Cases (`NOW`, `BÁT_ĐỦ`, `GÓI`, `TUẦN`…), chỉ các tệp test đọc; (b) phép viết hoa chữ đầu đã có ở `MealLineText` và ở nhãn "Bát gần đây", `mealTitle` là chỗ thứ ba: cả ba nay dùng một hàm `capitalised` của `lib/rules/meal.ts`; (c) khung chờ là hai khối cao 150 và 52 px, cỡ của thẻ hôm nay và của một dòng bữa.
- 2026-12-31 · Task 3: Step 1 và Step 3 đúng như Expected (Step 1: G3, G4 xanh, C17–C34 đỏ; Step 3: `tsc` sạch, 291 tệp / 3376 test). Những điều plan để ngỏ: (a) C33 là hai test, một ở mỗi màn, và mỗi test có một đối chứng (danh sách rỗng đã tải thì có thẻ): không có nó thì test xanh cả khi chưa có mã; (b) tên thẻ "Ăn dặm hôm nay" là `h2`, như các tiêu đề mục khác của hai trang.
- 2026-12-31 · Task 4: Step 1 và Step 3 đúng như Expected (Step 1: C35–C46 đỏ; Step 3: `tsc` sạch, 292 tệp / 3388 test trước khi thêm test ở dòng dưới, build thoát 0). Điều plan để ngỏ: tiêu đề "7 ngày qua" cách thẻ 10 px, như "Cần chú ý" của Lớn lên.
- 2026-12-31 · Trước commit của Task 4: tự làm hỏng mã của plan này theo 61 kiểu, mỗi lần một kiểu, trên một bản chép ngoài repo. 58 kiểu bị test bắt. Hai kiểu lọt đã được ghim (chạy lại thì đỏ): số của hai dòng tổng bị lấy nhầm của nhau, vì `TUẦN` có `a` bằng `b` (thêm một test C42 với tuần có `a` là 2 và `b` là 4 trên 4 ngày); thẻ hôm nay của trang không dùng ngày bắt đầu tập ăn (thêm kỳ vọng vào C11). Kiểu thứ ba không đổi gì được: bỏ phép lọc loại log ở `weaningWeek` thì `mealDetails` vẫn trả `null` với `details` của mọi loại khác. Sau đó: `tsc` sạch, 292 tệp / 3389 test. Không khởi động subagent nào.
- 2026-12-31 · Task 4, Step 3: đã soát bảng Requirement Coverage: cả 50 dòng (G1–G4, C1–C46) có test mang số của nó (C33 và C42 mỗi dòng hai test), 52 test, xanh cả. Test chứng minh từng yêu cầu được liệt kê trong báo cáo của phiên dựng (tệp `moc-c-bao-cao.md` trong thư mục ghi chú của nhóm phiên). Bốn commit trên nhánh `feat/kim-bun-an-dam-c`, chưa gộp, chưa đẩy: `0fb4e1d` (Task 1), `d644ebc` (Task 2), `c9fdc78` (Task 3), `5895076` (Task 4). Status của plan này: implemented 2026-12-31; Status của spec để nguyên. Chưa có gì của plan này được xem trên trình duyệt: việc đó ở Task 5 của plan C2.
