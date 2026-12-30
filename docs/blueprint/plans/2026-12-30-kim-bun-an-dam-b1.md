# Kim Bun — Ăn dặm, plan B1: bữa có món đầu tiên (xem thử, phiếu chọn món, lưu) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 1)

**Status:** implemented 2026-12-30

**Goal:** Sau plan này chủ gia đình bật được "Xem thử Ăn dặm trên máy này" trong Cài đặt, và trên máy đó ô Ăn dặm của bảng nút cộng mở phiếu mới: chọn món danh mục theo bốn nhóm, thấy ngay bát đã có nhóm nào, chọn lượng và giờ, "Lưu" ghi một bữa dạng mới và hiện toast có "Hoàn tác". Máy chưa bật, khi bé chưa đủ 183 ngày tuổi, vẫn mở phiếu cũ. "Bản ghi" thôi ghi đè một bữa có món mà bản app đang chạy không đọc được.

**Architecture:** Pha trên một máy là pha theo tuổi (`weaningPhase`), hoặc `open` khi chủ gia đình đã bật khóa `kb.weaning.tryOut` trong localStorage của máy đó. Khóa được đọc qua một kho nhỏ nối với `useSyncExternalStore`; mọi nơi hỏi pha qua hook `useWeaningPhase`. `InstantSheet` dùng hook đó để mở `MealSheet` thay cho `QuickEntrySheet` khi loại là `solids`. `MealSheet` giữ các món đang chọn bằng khóa của món (`foodKey`), vẽ `FoodChooser` (bốn ô nhóm, dòng kết luận, bốn hàng chip cuộn ngang) và lưu bằng `useAddInstant` như mọi phiếu ghi nhanh. Luật của một bát nằm trong `lib/rules/meal.ts`. Plan này chưa đọc các bữa đã ghi: phiếu chạy như spec tả khi danh sách chưa tải (R114, R123); plan B2a thêm phần đó.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-b`, cắt từ `main` @ `6d7d23a`, ngay trong thư mục đang có các tệp chưa commit (spec bản sửa 1 và ba plan B1, B2a, B2b); nếu làm trong một worktree mới thì phải mang các tệp đó theo. Baseline trên cây mã của commit đó (chạy ngày 2026-12-30): `tsc --noEmit` thoát 0; `Test Files  272 passed (272)`, `Tests  3072 passed (3072)`.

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

- Tên mỗi test mới bắt đầu bằng `B1 G…` hoặc `B1 C…` (plan B2a dùng `B2a …`, plan B2b dùng `B2b …`), vì các plan cùng đánh số từ C1 và luật 3 cần số dòng nằm trong tên test.
- Trong các bảng Cases: `U` là `3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c` (một UUID v4 thật; `z.uuid()` của zod 4.6.7 chỉ nhận UUID đúng phiên bản). `CŨ` là `{ food: "Cháo bí đỏ", amount: "some", isNew: false }`. `MỚI` là `{ items: [{ id: "chao" }, { id: "thit_lon", fresh: true }], amount: "some" }`. `P` là `{ foods: [{ id: "trung" }], signs: ["rash"], note: "Sau 20 phút" }`. `LẠ` là `{ items: [{ id: "chao", grams: 20 }], amount: "some" }`: một bữa có khóa `grams` mà schema của bản này không biết. `NOW` là `2026-12-30T03:00:00.000Z` (10:00 giờ Việt Nam); `AT` là `2026-12-30T02:00:00.000Z`.
- Ba ngày sinh dùng với `NOW`: "2026-06-01" (212 ngày tuổi, pha `open`), "2026-07-20" (163 ngày, `preview`), "2026-09-10" (111 ngày, `closed`).
- Khóa của một món là chuỗi `foodKey` trả: "id chao" cho món danh mục, "own " cộng uuid viết thường cho món của nhà.
- Plan này cố ý chưa dựng: "Bát gần đây", nhãn "mới", món từng phản ứng, dấu `fresh`, hai câu "Đang tập ăn, chưa chấm thiếu." và "Thiếu …" trên phiếu (plan B2a và B2b); nút "Thêm món của nhà" và món của nhà trong các hàng (plan B3); sáu ô ở Hôm nay, đổi nhóm của ô Ăn dặm, Nhật ký, "Bản ghi" sửa món (plan B4). Đừng dựng trước.
- Plan này không đụng database và không chạy lệnh `supabase` nào. Không có bước trình duyệt: kiểm cuối nằm ở task cuối của plan B2b.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Khóa bữa không đọc được; dấu "; " | Mở "Bản ghi" của một bữa có `items` mà app không đọc được: chỉ còn giờ, ghi chú, "Lưu", "Xóa", và "Lưu" ghi lại đúng `details` cũ. Chữ của một log phản ứng nối các dấu hiệu bằng "; " | R124; R14 (phần dấu "; "); T33 (phần R124); T5 (phần dấu "; ") |
| 2 — Công tắc xem thử | Chủ gia đình thấy dòng "Xem thử Ăn dặm trên máy này" trong Cài đặt khi bé chưa đủ 183 ngày tuổi; bật thì máy đó nhớ, và `useWeaningPhase` trả `open` trên máy đó | R5; R122 (phần của R5); T1 (phần khóa thử trước); T2 (phần dòng Cài đặt) |
| 3 — Luật của một bát | Luật thuần trả lời được: bát này có nhóm nào, thiếu nhóm nào, câu kết luận là gì, và `details` của bữa trông ra sao | R110; R35 và R38 (phần luật); T11 (phần luật) |
| 4 — Phiếu Ăn dặm, bản mỏng | Trên máy ở pha `open`, "+" rồi Ăn dặm mở phiếu mới: chọn món, thấy bốn ô nhóm, "Lưu" ra một bữa dạng mới với toast "Hoàn tác". Máy ở pha khác vẫn mở phiếu cũ | R4, R6, R32, R113, R116; R33 (thứ tự danh mục), R34 (chọn và bỏ chọn), R35 (ba trong năm câu), R38 (lưu, chưa có `fresh`); T9 (phần phiếu mở theo pha); T11 (phần bốn ô); T13 (phần lưu) |
| Not in this plan |  | R18, R28, R36, R37, R114, R123, phần còn lại của R33, R34, R35, R38, kiểm cuối và T22: plan B2a và B2b. R17, R39, R40, R111, R115, R120: plan B3. R30, R31, R42–R45, R121: plan B4. R126 và phần R126 của T33: đã dựng ở mốc A. Mọi R, T, M còn lại: mốc C–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R33, R34, R35, R38 tả phiếu đầy đủ | Hết plan này phiếu chạy như R114 và R123 tả khi danh sách của R18 và ngày bắt đầu tập ăn chưa tải: chip theo thứ tự danh mục, không nhãn "mới", bát chưa đủ thì không có dòng kết luận, bữa lưu không món nào mang `fresh` | Dựng đường mỏng chạy từ đầu tới cuối trước, rồi mới thêm phần đọc các bữa đã ghi. B1, B2a và B2b dựng liền nhau trên một nhánh; B1 không lên `main` một mình | trạng thái giữa hai plan — assistant |
| R32 không nói khi nào đóng phiếu thì hỏi "Bỏ thay đổi?" | Phiếu coi là đã đổi khi có món được chọn, lượng khác "Vừa" hoặc giờ khác "Bây giờ" | Như các phiếu ghi nhanh hiện có (`dirty` của `Sheet`) | gap filled — assistant |
| R38 không nói gì khi lần ghi báo lỗi | Câu lỗi (`toVietnameseError`) hiện ở cùng dòng `role="alert"` với các câu khác, phiếu không đóng | Như `QuickEntrySheet` | gap filled — assistant |
| R5 không nói công tắc ra sao khi máy không ghi được localStorage ngoài "không bật được và ở trạng thái tắt" (R122) | `setTryOut` trả `false` và không báo cho nơi đang nghe; không có câu báo lỗi nào | R122 chỉ đòi công tắc ở trạng thái tắt | gap filled — assistant |

## Contracts with Other Plans

**Consumes, từ plan A1 và A2 (đã trên `main`):**

- `lib/rules/weaning.ts`: `weaningPhase(ageDays)`, `type WeaningPhase`, `FOOD_GROUPS`, `type FoodGroup`.
- `lib/content/foods.ts`: `FOODS` (`groups`, `foods`), `foodById(id)`.
- `lib/rules/logDetails.ts`: `type MealItem`, `type MealDetails`, `mealDetails(details)`, `detailsSchemas.solids`.
- `lib/rules/logForm.ts`: `lockedDetails(type, details)`, trường `keep` của `buildLogPatch`.
- `lib/ui/categories.ts`: `FOOD_GROUP_TOKEN`; token `cat-solids`.

**Produces, cho plan B2a, B2b, B3, B4 và các mốc C–E:**

- `lib/rules/weaning.ts`: `deviceWeaningPhase(input)`, `showsTryOutRow(input)`.
- `lib/data/weaningTryOut.ts`: `TRY_OUT_KEY`, `readTryOut`, `writeTryOut`, `tryOutStore`, `setTryOut`.
- `lib/hooks/useWeaningPhase.ts`: `useWeaningPhase(dob, role)`. Mọi nơi cần biết pha trên máy gọi hook này, không tự đọc khóa.
- `lib/rules/logDetails.ts`: `foodKey` được export.
- `lib/rules/meal.ts`: `mealGroups`, `missingGroupsText`, `type MealVerdict`, `mealVerdict`, `type FoodChoice`, `catalogueChoices`, `choiceRows`, `type MealAmount`, `buildMeal`.
- `lib/ui/categories.ts`: `FOOD_GROUP_DOT`.
- `components/weaning/FoodChooser.tsx`: `FoodChooser`. `components/weaning/MealSheet.tsx`: `MealSheet`.
- `InstantSheet` mở `MealSheet` cho `solids` khi pha trên máy là `open`.
- Plan B3 sẽ đổi một kỳ vọng của plan này: Task 4 C8 ghi không có chữ "Thêm món của nhà", còn R115 giữ nút đó luôn có.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: "Bản ghi" khóa bữa không đọc được; tên dấu hiệu nối bằng "; "

**Files:**

- Modify: `lib/rules/logForm.ts` (`lockedDetails`), `lib/rules/describeLog.ts` (`lowerNames`, nhánh `reaction`)
- Test: `lib/rules/logForm.test.ts`, `lib/rules/describeLog.test.ts`, `components/history/logedit-locked.test.tsx`

**Interfaces:**

- Consumes: `lockedDetails`, `buildLogPatch({ keep })`, `describeLog`.
- Produces: `lockedDetails("solids", details)` khác `null` với mọi `details` là object có khóa `items`, không chỉ với bữa mà schema nhận. Chữ ký không đổi.

**Test seams:** luật thuần gọi thẳng. Test component dùng đúng cách dựng có sẵn của `components/history/logedit-locked.test.tsx:12-114`: các lần ghi thay bằng hàm theo dõi, `Sheet` và `FieldList` được ghi lại props mà vẫn được vẽ, `useState` giữ giá trị giữa hai lần vẽ, đồng hồ giả ở `NOW`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | mã như hiện tại | `lockedDetails("solids", CŨ)`; `lockedDetails("solids", { foo: 1 })`; `lockedDetails("diaper", LẠ)` | cả ba là `null` | R105; R124 (chỉ `solids` có khóa `items` mới bị khóa) |
| G2 | mã như hiện tại | `lockedDetails("solids", MỚI)`; `lockedDetails("reaction", P)` | trả đúng object đã đưa vào (`toBe`) | R46, R58 |
| G3 | mã như hiện tại | `describeLog` của một log `solids` có `details` là `MỚI`; rồi là `LẠ` | "Ăn dặm · cháo, thịt lợn · vừa"; "Bản ghi không hợp lệ" | R14 (tên món vẫn nối bằng ", "); R124 |
| G4 | mã như hiện tại | `lockedDetails("solids", x)` với `x` là `null`, chuỗi "items", mảng `[{ items: [] }]` | cả ba là `null` | R124 (chỉ object có khóa `items`) |
| C1 | `d` lần lượt là `LẠ`; `{ items: [], amount: "some" }`; `{ items: "x" }`; `{ items: [{ id: "chao" }], amount: "some", extra: true }`; một bữa có 21 món danh mục khác nhau | `lockedDetails("solids", d)` | mỗi lần trả đúng object `d` (`toBe`) | R124 |
| C2 | log `solids` có `id` "solids-1", `details` là `LẠ`, `note` "bé ăn ngoan"; người xem sửa được | vẽ `LogEditSheet` | dòng tóm tắt có "Bản ghi không hợp lệ"; `FieldList` nhận `fields` là `[]`; có ô "Ghi chú" chứa "bé ăn ngoan"; có nút "Lưu" và "Xóa bản ghi"; không có chữ "Món mới" hay "Phản ứng (nếu có)" | R124; T33 |
| C3 | như C2 | bấm "Lưu" mà không đổi gì | `useSaveLog().mutate` được gọi đúng một lần; đối số có `id` "solids-1", `type` "solids", `patch.details` bằng `LẠ` (`toStrictEqual`), `patch.started_at` là `AT`, `patch.note` là "bé ăn ngoan" | R124; T33 |
| C4 | log `reaction` có `foods` là `[{ id: "trung" }, { own: U, name: "Bột Gói Gạo Sữa" }]`, `signs` là `["rash", "vomit"]`, `note` "Sau 20 phút"; rồi cùng log đó không có `note` | `describeLog` | "Phản ứng sau ăn · trứng, bột gói gạo sữa · mẩn đỏ; nôn · Sau 20 phút"; "Phản ứng sau ăn · trứng, bột gói gạo sữa · mẩn đỏ; nôn" | R14; T5 |
| C5 | log `reaction` có `foods` là `[{ id: "trung" }]`, `signs` là `["swelling", "breathing", "floppy"]` | `describeLog` | "Phản ứng sau ăn · trứng · sưng mặt, môi, lưỡi hoặc họng; khó thở; tím tái, lừ đừ hoặc mềm oặt" | R14; D49 |

C4 chính là hai test có sẵn "A2 C13" và "A2 C14" (`lib/rules/describeLog.test.ts:198-209`) sau khi đổi chuỗi mong đợi ở dòng 202 và 207; thêm ", B1 C4" vào cuối tên của hai test đó. Không kỳ vọng có sẵn nào khác đổi.

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/logForm.test.ts lib/rules/describeLog.test.ts components/history/logedit-locked.test.tsx`
Expected: G1–G4 xanh; C1–C5 đỏ; mọi test có sẵn khác của ba tệp vẫn xanh.

- [x] **Step 2: Sửa `lockedDetails` và cách `describeLog` nối tên dấu hiệu**

Notes:

- `lockedDetails` (`lib/rules/logForm.ts:72`): với `solids`, luật mới là "`details` là object, không phải `null`, không phải mảng, và có khóa `items`", bất kể giá trị của khóa đó. Bữa hợp lệ cũng có `items`, nên không còn cần hỏi `mealDetails` ở đây. Nửa `reaction` giữ nguyên. Vẫn trả chính object đang lưu, không phải bản schema đọc ra.
- Không phải sửa gì khác trong phiếu: `valuesFromDetails` đã trả giá trị mặc định khi `lockedDetails` khác `null`, và `LogEditSheet` đã giấu các ô và lưu bằng `keep`.
- `describeLog.ts:51`: cho `lowerNames` nhận dấu nối. Tên món vẫn nối bằng ", " ở cả bữa lẫn log phản ứng; chỉ tên dấu hiệu (dòng 140) nối bằng "; ".

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run test`
Expected: PASS; không test nào đỏ; số test lớn hơn 3072.

---

### Task 2: Công tắc "Xem thử Ăn dặm trên máy này"

**Files:**

- Create: `lib/data/weaningTryOut.ts`, `lib/hooks/useWeaningPhase.ts`, `components/settings/WeaningTryOutRow.tsx`
- Modify: `lib/rules/weaning.ts`, `components/settings/SettingsScreen.tsx`
- Test: `lib/rules/weaning.test.ts`, `lib/data/weaningTryOut.test.ts`, `lib/hooks/useWeaningPhase.test.ts`, `components/settings/weaningtryout.test.tsx`, `components/settings/settingsscreen.test.tsx`

**Interfaces:**

- Consumes: `weaningPhase`, `ageDays` (`lib/rules/time.ts:30`), `ListRow`, `Switch`.
- Produces:

```ts
// lib/rules/weaning.ts
// The phase this device shows: the owner's try-out opens it early (R5).
export function deviceWeaningPhase(input: {
  ageDays: number;
  owner: boolean;
  tryOut: boolean;
}): WeaningPhase;
// Whether Cài đặt has the try-out row: the owner, and only before the phase opens by age.
export function showsTryOutRow(input: {
  ageDays: number;
  owner: boolean;
}): boolean;

// lib/data/weaningTryOut.ts
export const TRY_OUT_KEY = "kb.weaning.tryOut";
export type FlagStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function readTryOut(store: FlagStore | null): boolean;
// true when the change was kept.
export function writeTryOut(store: FlagStore | null, on: boolean): boolean;
export const tryOutStore: {
  subscribe(onChange: () => void): () => void;
  getSnapshot(): boolean;
  getServerSnapshot(): boolean;
};
// Writes to this device and tells the subscribers; false, and nobody is told, when it was not kept.
export function setTryOut(on: boolean): boolean;

// lib/hooks/useWeaningPhase.ts
export function useWeaningPhase(dob: string, role: string): WeaningPhase;

// components/settings/WeaningTryOutRow.tsx
export function WeaningTryOutRowView(props: {
  on: boolean;
  onChange: (next: boolean) => void;
});
// Draws nothing unless showsTryOutRow says so.
export function WeaningTryOutRow(props: { dob: string; role: string });
```

**Test seams:** luật và kho gọi thẳng; kho giả là một `Map` bọc thành `FlagStore`, và với `setTryOut`, `tryOutStore` thì `vi.stubGlobal("window", { localStorage: kho })`. Hook vẽ qua một component dò bằng `renderToStaticMarkup`, theo mẫu `lib/hooks/useStoredTime.test.ts` (tệp `.test.ts`, không JSX). Component vẽ bằng `renderToStaticMarkup` với đồng hồ giả ở `NOW`. Hai tệp `lib/hooks/useWeaningPhase.test.ts` và `components/settings/weaningtryout.test.tsx` thay `useSyncExternalStore` của `react` bằng hàm trả `getSnapshot()` (theo cách `components/ui/testState.ts:35-46` thay `useState`): dưới `renderToStaticMarkup` React luôn dùng ảnh chụp của server, nên không thay thì không dòng nào thấy được khóa đã bật. Công tắc của View được bấm như `components/settings/appearance.test.tsx:33-52`. Với `WeaningTryOutRow`: `@/lib/data/weaningTryOut` giữ nguyên trừ `setTryOut` thay bằng hàm theo dõi, và `@/components/ui/Switch` được ghi lại props mà vẫn được vẽ.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `SettingsScreen` với `member.role` "member", `baby.dob` "2026-09-10", đồng hồ ở `NOW` | vẽ | không có chữ "Xem thử Ăn dặm"; vẫn có "Cài Kim Bun lên màn hình chính" | R107 |
| C1 | `owner: true`, `tryOut: true`, `ageDays` 111 rồi 163 | `deviceWeaningPhase` | "open" cả hai | R5; T1 |
| C2 | (111, chủ, không bật); (163, chủ, không bật); (111, không phải chủ, bật); (163, không phải chủ, bật) | `deviceWeaningPhase` | "closed"; "preview"; "closed"; "preview" | R5 (chỉ máy của chủ đã bật) |
| C3 | (183, chủ, bật); (183, không phải chủ, không bật); (212, không phải chủ, không bật) | `deviceWeaningPhase` | "open" cả ba | R1, R5; T1 (hết tác dụng từ ngày 183) |
| C4 | (0, chủ); (182, chủ); (183, chủ); (111, không phải chủ) | `showsTryOutRow` | `true`; `true`; `false`; `false` | R5; T2 |
| C5 | kho trống | `writeTryOut(kho, true)` rồi `readTryOut(kho)` | `writeTryOut` trả `true`; kho có `kb.weaning.tryOut` bằng "1"; `readTryOut` trả `true` | R5 |
| C6 | kho đang có "1" | `writeTryOut(kho, false)` rồi `readTryOut(kho)` | trả `true`; kho không còn khóa đó; `readTryOut` trả `false` | R5 (tắt thì xóa khóa) |
| C7 | kho có giá trị "0", "true", chuỗi rỗng, hoặc không có khóa; kho là `null` | `readTryOut` | `false` cả năm lần | R5 (chỉ "1" mới là bật) |
| C8 | kho mà `getItem`, `setItem`, `removeItem` đều ném lỗi | `readTryOut`; `writeTryOut(kho, true)`; `writeTryOut(kho, false)`; rồi `writeTryOut(null, true)` | `false` cả bốn; không lần nào ném lỗi ra ngoài | R122; T1 |
| C9 | `window.localStorage` là một kho `Map`; một hàm nghe đã `subscribe` | `setTryOut(true)` | trả `true`; hàm nghe được gọi đúng 1 lần; `tryOutStore.getSnapshot()` là `true`; kho có "1" | R5 |
| C10 | tiếp C9 | `setTryOut(false)`; rồi gọi hàm bỏ đăng ký và `setTryOut(true)` | sau lần đầu: trả `true`, hàm nghe đã được gọi 2 lần, `getSnapshot()` là `false`; sau khi bỏ đăng ký: hàm nghe vẫn chỉ 2 lần | R5 |
| C11 | `window.localStorage` là kho ném lỗi; một hàm nghe đã `subscribe` | `setTryOut(true)` | trả `false`; hàm nghe không được gọi; `getSnapshot()` là `false` | R122 |
| C12 | không có `window` (môi trường `node`) | `tryOutStore.getSnapshot()`; `tryOutStore.getServerSnapshot()`; `setTryOut(true)` | `false`; `false`; `false` | R122 |
| C13 | đồng hồ ở `NOW`; không có `window` (kho trả `false`) | `useWeaningPhase("2026-06-01", "owner")`; `("2026-09-10", "owner")`; `("2026-07-20", "member")` | "open"; "closed"; "preview" | R1, R5 |
| C14 | `WeaningTryOutRowView` với `on` là `false` | vẽ | một `<li` có "Xem thử Ăn dặm trên máy này", dòng phụ "Tự hiện cho cả nhà khi bé đủ 6 tháng", ô icon có `bg-cat-solids` và nét của icon `bowl`, và `role="switch" aria-checked="false" aria-label="Xem thử Ăn dặm trên máy này"`; không có `<a ` | R5; T2 |
| C15 | `WeaningTryOutRowView` với `on` là `true`, `onChange` là hàm theo dõi | vẽ; rồi gọi `onChange(false)` của công tắc | có `aria-checked="true"`; `onChange` của View được gọi một lần với `false` | R5; T2 |
| C16 | đồng hồ ở `NOW`; `WeaningTryOutRow` với (`dob`, `role`) lần lượt ("2026-09-10", "owner"), ("2026-07-20", "owner"), ("2026-06-01", "owner"), ("2026-09-10", "member") | vẽ | hai lần đầu có dòng; hai lần sau ra chuỗi rỗng | R5, R107; T2 (có ở cả `closed` và `preview`) |
| C17 | đồng hồ ở `NOW`; `WeaningTryOutRow` ("2026-09-10", "owner") | gọi `onChange(true)` mà `Switch` nhận được | `setTryOut` được gọi một lần với `true` | R5; T2 |
| C18 | đồng hồ ở `NOW`; `SettingsScreen` với `member.role` "owner", `baby.dob` "2026-09-10" | vẽ | dòng "Cài Kim Bun lên màn hình chính" đứng trước dòng "Xem thử Ăn dặm trên máy này", và dòng sau đứng trước tiêu đề "Tài khoản" | R5; T2 |
| C19 | đồng hồ ở `NOW`; `window.localStorage` có `kb.weaning.tryOut` bằng "1" | `useWeaningPhase("2026-09-10", "owner")`; `("2026-07-20", "owner")`; `("2026-09-10", "member")` | "open"; "open"; "closed" | R5; T1 (khóa bật pha `open` trên máy của chủ) |
| C20 | như C19 | vẽ `WeaningTryOutRow` ("2026-09-10", "owner") | công tắc có `aria-checked="true"` | R5; T2 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/weaning.test.ts lib/data/weaningTryOut.test.ts lib/hooks/useWeaningPhase.test.ts components/settings/weaningtryout.test.tsx components/settings/settingsscreen.test.tsx`
Expected: G1 xanh; C1–C20 đỏ (các tệp test của ba tệp chưa có thì đỏ vì chưa có module); ba test có sẵn của `settingsscreen.test.tsx` vẫn xanh.

- [x] **Step 2: Dựng kho, luật, hook và dòng Cài đặt**

Notes:

- Tới `window.localStorage` trong `try`/`catch` như `lib/data/storedTime.ts:17-23`; mọi lần đọc, ghi, xóa đều bọc lỗi.
- Kho và hook theo mẫu `lib/data/onlineStatus.ts:28-33` và `lib/hooks/useOnline.ts`. `getSnapshot` đọc lại localStorage mỗi lần gọi (giá trị là boolean nên ổn định); `getServerSnapshot` trả `false`. Tệp hook cần `"use client"`.
- `useWeaningPhase` tính tuổi bằng `ageDays(dob, new Date())` lúc vẽ, rồi gọi `deviceWeaningPhase` với `owner` là `role === "owner"`.
- `WeaningTryOutRow` đưa thẳng `setTryOut` làm `onChange` của View. Dòng là một `ListRow` có `trailing` là `Switch`, như `components/settings/AppearanceGroup.tsx:74-86`: `label` và `aria-label` của công tắc cùng là "Xem thử Ăn dặm trên máy này", `icon="bowl"`, `iconColor="cat-solids"`.
- Đặt `WeaningTryOutRow` trong nhóm "Ứng dụng" (`components/settings/SettingsScreen.tsx:98-105`), sau dòng có sẵn. Nhóm này nằm ngoài `OnlineOnly`: công tắc dùng được khi mất mạng.
- `settingsscreen.test.tsx` hiện không có đồng hồ giả: chỉ các test mới đặt đồng hồ ở `NOW`, và trả đồng hồ thật sau mỗi test.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Luật của một bát

**Files:**

- Create: `lib/rules/meal.ts`
- Modify: `lib/rules/logDetails.ts` (thêm `export` cho `foodKey`, dòng 121)
- Test: `lib/rules/meal.test.ts`

**Interfaces:**

- Consumes: `FOODS`, `foodById`, `FOOD_GROUPS`, `type MealItem`, `type MealDetails`, `mealDetails`.
- Produces:

```ts
// lib/rules/logDetails.ts: now exported, body unchanged.
export const foodKey: (food: { id: string } | { own: string }) => string;

// lib/rules/meal.ts
// The food groups a list of foods covers, in the order of FOOD_GROUPS.
export function mealGroups(items: readonly MealItem[]): FoodGroup[];
// The groups a bowl lacks, in lower case, joined as spec §7.0 says; "" when none is missing.
export function missingGroupsText(present: readonly FoodGroup[]): string;
export type MealVerdict =
  | { kind: "empty"; text: "Chưa chọn món nào."; tone: "muted" }
  | { kind: "full"; text: "Đủ 4 nhóm."; tone: "good" }
  | { kind: "learning"; text: "Đang tập ăn, chưa chấm thiếu."; tone: "muted" }
  | { kind: "unknown"; text: null; tone: null }
  | { kind: "missing"; text: string; tone: "warn" };
// learning: true when the meal's day is one of the 14 learning days, false when not, null when the first day is not known.
export function mealVerdict(input: {
  items: readonly MealItem[];
  learning: boolean | null;
}): MealVerdict;
// One chip of the chooser.
export type FoodChoice = {
  key: string;
  item: MealItem;
  name: string;
  group: FoodGroup;
};
// The 49 foods of the catalogue, in its order.
export function catalogueChoices(): FoodChoice[];
// The chips of each group row, keeping the order they come in.
export function choiceRows(
  choices: readonly FoodChoice[],
): Record<FoodGroup, FoodChoice[]>;
export type MealAmount = MealDetails["amount"];
// The details of a meal: the chosen foods by group, then in the catalogue's order. null when no chosen key is a known choice.
export function buildMeal(input: {
  selected: readonly string[];
  choices: readonly FoodChoice[];
  amount: MealAmount;
}): MealDetails | null;
```

**Test seams:** luật thuần gọi thẳng, với tệp nội dung thật (`FOODS`).

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | — | `foodKey({ id: "chao" })`; `foodKey({ own: U viết hoa })` | "id chao"; "own " cộng `U` viết thường | §7.0 (món) |
| C2 | `items` rỗng; `[{ id: "chao" }]`; `[{ id: "dau_an" }, { id: "chao" }, { id: "thit_lon" }]`; `[{ id: "dau_an" }, { id: "bi_do" }, { id: "thit_lon" }, { id: "chao" }]` | `mealGroups` | `[]`; `["starch"]`; `["starch", "protein", "fat"]`; `["starch", "protein", "veg", "fat"]` | §7.0 (nhóm của một bữa), R20 |
| C3 | `[{ own: U, name: "Bột gói", groups: ["protein", "starch"], allergens: ["milk"] }]`; rồi thêm `{ id: "bi_do" }` | `mealGroups` | `["starch", "protein"]`; `["starch", "protein", "veg"]` | §7.0 (món của nhà có 1–4 nhóm) |
| C4 | `[{ id: "mon_da_bo" }]`; `[{ id: "mon_da_bo" }, { id: "chao" }]` | `mealGroups` | `[]`; `["starch"]` | R13, R110 |
| C5 | `present` là cả bốn nhóm; `["starch", "protein", "veg"]`; `["starch", "protein"]`; `["starch"]`; `[]` | `missingGroupsText` | chuỗi rỗng; "chất béo"; "rau quả và chất béo"; "đạm, rau quả và chất béo"; "tinh bột, đạm, rau quả và chất béo" | §7.0 (danh sách nhóm thiếu) |
| C6 | `present` là `["fat", "starch"]` | `missingGroupsText` | "đạm và rau quả" | §7.0 (theo thứ tự R20) |
| C7 | `items` rỗng; `learning` lần lượt `true`, `false`, `null` | `mealVerdict` | cả ba: `{ kind: "empty", text: "Chưa chọn món nào.", tone: "muted" }` | R35 |
| C8 | bát đủ bốn nhóm (chao, thit_lon, bi_do, dau_an); `learning` lần lượt `true`, `false`, `null` | `mealVerdict` | cả ba: `{ kind: "full", text: "Đủ 4 nhóm.", tone: "good" }` | R35 |
| C9 | bát có chao và thit_lon; `learning` là `true` | `mealVerdict` | `{ kind: "learning", text: "Đang tập ăn, chưa chấm thiếu.", tone: "muted" }` | R35 |
| C10 | như C9; `learning` là `null` | `mealVerdict` | `{ kind: "unknown", text: null, tone: null }` | R35, R114 |
| C11 | như C9; `learning` là `false` | `mealVerdict` | `{ kind: "missing", text: "Thiếu rau quả và chất béo.", tone: "warn" }` | R35 |
| C12 | `[{ id: "mon_da_bo" }]`; `learning` là `false` | `mealVerdict` | `{ kind: "missing", text: "Thiếu tinh bột, đạm, rau quả và chất béo.", tone: "warn" }` | R110 |
| C13 | — | `catalogueChoices()` | 49 phần tử theo đúng thứ tự `FOODS.foods`; phần tử đầu là `{ key: "id chao", item: { id: "chao" }, name: "Cháo", group: "starch" }`; phần tử cuối có `key` "id hat_xay" và `name` "Hạt óc chó, hạnh nhân xay" | R22, R33 |
| C14 | `catalogueChoices()` | `choiceRows` | bốn hàng dài 10, 12, 18, 9; tên của hàng `starch` theo thứ tự: Cháo, Bột gạo, Cơm nát, Khoai lang, Khoai tây, "Bún, phở", "Mì, nui", Bánh mì, Yến mạch, Ngô; ba tên cuối của hàng `fat`: "Vừng giã nhỏ", "Lạc giã nhỏ", "Hạt óc chó, hạnh nhân xay" | R22, R33 |
| C15 | `choices` là `catalogueChoices()`; `selected` theo thứ tự bấm "id dau_an", "id bi_do", "id thit_bo", "id thit_lon", "id chao"; `amount` "lots" | `buildMeal` | `{ items: [{ id: "chao" }, { id: "thit_lon" }, { id: "thit_bo" }, { id: "bi_do" }, { id: "dau_an" }], amount: "lots" }`; `mealDetails` của kết quả khác `null` | R38 (thứ tự `items`), R11 |
| C16 | `selected` rỗng; rồi `selected` chỉ có "id mon_khong_co" | `buildMeal` | `null` cả hai | R38 |
| C17 | `selected` có "id chao" hai lần và "id mon_khong_co"; `amount` "some" | `buildMeal` | `{ items: [{ id: "chao" }], amount: "some" }` | R11 (không lặp) |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/meal.test.ts`
Expected: đỏ cả tệp (chưa có `lib/rules/meal.ts`, `foodKey` chưa export).

- [x] **Step 2: Viết `lib/rules/meal.ts`, export `foodKey`**

Notes:

- `foodKey` ở nguyên chỗ (`lib/rules/logDetails.ts:121`); chỉ thêm `export`.
- Tên nhóm trong `missingGroupsText` lấy từ `FOODS.groups`, viết thường bằng `toLocaleLowerCase("vi")`; không gõ lại tên nhóm trong mã.
- Một `id` không có trong danh mục không góp nhóm nào và không làm lỗi (R13).
- `buildMeal` chép `choice.item`; ở plan này không món nào mang `fresh`.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Phiếu Ăn dặm, bản mỏng

**Files:**

- Create: `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`
- Modify: `components/actions/QuickActions.tsx` (`InstantSheet`, dòng 67–105), `lib/ui/categories.ts`
- Test: `components/weaning/foodchooser.test.tsx`, `components/weaning/mealsheet.test.tsx`, `components/actions/instantsheet.test.tsx`, `components/actions/quickactions.test.tsx`, `lib/ui/categories.test.ts`, `lib/rules/undo.test.ts`

**Interfaces:**

- Consumes: Task 2 `useWeaningPhase`; Task 3 `mealGroups`, `mealVerdict`, `catalogueChoices`, `choiceRows`, `buildMeal`, `type FoodChoice`, `type MealVerdict`; có sẵn: `useAddInstant` (`lib/data/logs.ts:161-187`), `Sheet`, `Segmented`, `SOLIDS_AMOUNT_OPTIONS` (`lib/rules/quickEntry.ts:29-33`), `TimeChips`, `timeChipToDate`, `timeChipError`, `openMoment`, `Button`, `toVietnameseError`, `FIELD_LABEL`.
- Produces:

```ts
// lib/ui/categories.ts: the dot of each food group, as a class Tailwind can see.
export const FOOD_GROUP_DOT: Record<FoodGroup, string>;

// components/weaning/FoodChooser.tsx: no state and no hook of its own.
export function FoodChooser(props: {
  rows: Record<FoodGroup, FoodChoice[]>; // the chips of each row, in the order to draw them
  selected: readonly string[]; // keys of the chosen foods
  onToggle: (key: string) => void;
  present: readonly FoodGroup[]; // the groups the bowl covers
  verdict: MealVerdict;
});

// components/weaning/MealSheet.tsx
export function MealSheet(props: {
  babyId: string;
  userId: string;
  onSaved?: (saved: {
    id: string;
    type: "solids";
    details: Record<string, unknown>;
    at: Date;
  }) => void;
  onClose: () => void;
});
```

**Test seams:**

- `FoodChooser`: `renderToStaticMarkup` cho chữ và lớp; bấm bằng cách gọi `FoodChooser(props)` như một hàm rồi lấy nút bằng `hostElements(cây, "button")` (`components/ui/testTree.ts`).
- `MealSheet`: cách dựng của `components/home/quickentrytime.test.tsx:19-64`: `react` với `useState` giữ giá trị, `Sheet` được ghi lại props mà vẫn được vẽ, `@/lib/data/logs` thay bằng `{ useAddInstant: () => ({ mutate: add, isPending: false }) }`, đồng hồ giả ở `NOW`, "Lưu" bấm qua `onSubmit` của form, giờ đổi bằng hai hàm `chips()` và `typeTime()` của tệp đó. Thêm: `@/components/weaning/FoodChooser` cũng được ghi lại props mà vẫn được vẽ, để test đọc `rows`, `selected`, `present`, `verdict` và gọi `onToggle`. Lượng đổi bằng `onChange` của `Segmented` có `label` "Lượng".
- `InstantSheet`: trong `components/actions/instantsheet.test.tsx`, `@/lib/hooks/useWeaningPhase` thay bằng hàm trả pha đang thử và ghi lại đối số, `@/components/weaning/MealSheet` được ghi lại props mà vẫn được vẽ; vẽ trong `QueryClientProvider` và `ToastProvider` như `components/actions/quickactions.test.tsx:76-92`. Hai dòng canh gác G1, G2 nằm trong `components/actions/quickactions.test.tsx` (không thay module nào, đồng hồ giả ở `NOW`), để chúng chạy được trước khi có `MealSheet`. Dòng C22 cũng nằm trong tệp đó, với hook thật và `MealSheet` thật.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | đồng hồ ở `NOW`; `InstantSheet` với `sheet` là `{ type: "solids" }`, `member.role` "owner", `baby.dob` "2026-09-10" rồi "2026-07-20" | vẽ | cả hai: có nhãn "Món" và "Phản ứng (nếu có)"; không có `aria-label="Tinh bột"` | R6 |
| G2 | đồng hồ ở `NOW`; `baby.dob` "2026-06-01"; `sheet` là `{ type: "bottle" }` rồi `{ type: "symptom" }` | vẽ | "bottle": có `>Bú bình</h2>` và "Lúc nào?"; "symptom": có `aria-label="Ngày nào?"`; cả hai không có `aria-label="Tinh bột"` | R4 (chỉ Ăn dặm đổi) |
| G3 | mã như hiện tại | `instantToast({ id: "m1", type: "solids", details: MỚI, at: new Date(AT) })` | `{ message: "Đã ghi Ăn dặm · cháo, thịt lợn · vừa lúc 09:00", undo: { kind: "delete", id: "m1" } }` | R38 (toast có "Hoàn tác") |
| C1 | — | `FOOD_GROUP_DOT` | `{ starch: "bg-cat-diaper", protein: "bg-cat-med", veg: "bg-cat-tummy", fat: "bg-cat-bath" }`; với mọi nhóm, giá trị bằng "bg-" cộng `FOOD_GROUP_TOKEN` của nhóm đó | R20 |
| C2 | `FoodChooser` với `rows` là `choiceRows(catalogueChoices())`, `selected` rỗng, `present` rỗng, `verdict` của bát rỗng | vẽ | bốn ô nhóm theo thứ tự "Tinh bột", "Đạm", "Rau quả", "Chất béo"; ô nào cũng có `h-8`, `text-xs leading-4`, `border-dashed`, `text-muted`, không ô nào có "✓"; ngay dưới là một `<p` có `text-[13px] leading-[18px] font-semibold text-muted` ghi "Chưa chọn món nào." | R35; T11 |
| C3 | như C2 | vẽ | bốn `role="group"` có `aria-label` là bốn tên nhóm theo thứ tự đó; số nút trong từng nhóm là 10, 12, 18, 9; nút nào cũng `type="button"`, `aria-pressed="false"`, có `min-h-11`, `text-[15px]`, `glass`; chữ của mười nút đầu đúng thứ tự hàng `starch` ở Task 3 C14 | R33, R34 |
| C4 | như C2 | vẽ | mỗi hàng chip có `overflow-x-auto`, `-mx-5`, `px-5` và không có `flex-wrap`; mỗi nút có `shrink-0` và `whitespace-nowrap`; trước tên mỗi nhóm có một chấm `size-2 rounded-full` mang lớp của `FOOD_GROUP_DOT` | R33, R20 |
| C5 | `selected` là khóa của chao, thit_lon, bi_do; `present` là `["starch", "protein", "veg"]`; `verdict` là `{ kind: "unknown", text: null, tone: null }` | vẽ | ba ô đầu ghi "✓ Tinh bột", "✓ Đạm", "✓ Rau quả" với `bg-good-soft`, `text-good-ink`, `font-semibold`; ô "Chất béo" vẫn `border-dashed`; ba nút ghi "✓ Cháo", "✓ Thịt lợn", "✓ Bí đỏ" với `aria-pressed="true"`, `bg-ink`, `text-bg`; 46 nút còn lại `aria-pressed="false"`; không có `<p` kết luận nào | R34, R35; T11 |
| C6 | `verdict` lần lượt là kết quả `mealVerdict` của một bát đủ; của bát chao, thit_lon, bi_do với `learning` `false`; của cùng bát với `learning` `true` | vẽ | `<p` ghi "Đủ 4 nhóm." với `text-good`; "Thiếu chất béo." với `text-warn`; "Đang tập ăn, chưa chấm thiếu." với `text-muted` | R35; T11 |
| C7 | như C2; `onToggle` là hàm theo dõi | bấm nút "Thịt lợn" | `onToggle` được gọi một lần với "id thit_lon" | R34 |
| C8 | `MealSheet` vừa mở | vẽ | `Sheet` nhận `title` "Ăn dặm", `art` "solids", `iconColor` "cat-solids", `dirty` `false`; trong thân phiếu theo thứ tự: "Chưa chọn món nào.", tên nhóm "Tinh bột", nhãn "Lượng", nhãn "Lúc nào?"; "Vừa" và "Bây giờ" đang `aria-pressed="true"`; chân phiếu có nút `type="submit"` ghi "Lưu"; không có các chữ "Món mới", "Phản ứng (nếu có)", "Bát gần đây", "Thêm món của nhà" | R32; D21 |
| C9 | `MealSheet` vừa mở | bấm "Lưu" | dòng `role="alert"` ghi "Chọn ít nhất một món"; `mutate` không được gọi | R38; T13 |
| C10 | gọi `onToggle` lần lượt với "id chao", "id thit_lon", "id bi_do" | vẽ lại | `FoodChooser` nhận `selected` gồm ba khóa đó, `present` là `["starch", "protein", "veg"]`, `verdict.kind` là "unknown"; `Sheet` nhận `dirty` `true` | R35, R114 |
| C11 | tiếp C10, gọi `onToggle("id dau_an")` | vẽ lại | có `<p` ghi "Đủ 4 nhóm." | R35; M2 |
| C12 | gọi `onToggle("id chao")` hai lần | vẽ lại | `selected` rỗng; có "Chưa chọn món nào."; `dirty` `false` | R34 |
| C13 | chọn theo thứ tự "id dau_an", "id bi_do", "id thit_lon", "id chao"; chọn lượng "Nhiều"; giờ để "Bây giờ" | bấm "Lưu" | `mutate` được gọi đúng một lần; đối số đầu bằng `{ type: "solids", details: { items: [{ id: "chao" }, { id: "thit_lon" }, { id: "bi_do" }, { id: "dau_an" }], amount: "lots" }, at: NOW }`; dòng `role="alert"` không có chữ; `onSaved` chưa được gọi | R38, R11, R113; T13 |
| C14 | tiếp C13; `onSaved` và `onClose` là hàm theo dõi | gọi `onSuccess("id-moi")` trong đối số thứ hai của `mutate` | `onSaved` được gọi một lần với `{ id: "id-moi", type: "solids", details, at: NOW }` (`details` như C13); rồi `onClose` được gọi một lần | R38; T13 |
| C15 | tiếp C13 | gọi `onError(new Error("boom"))` trong đối số thứ hai của `mutate`, rồi vẽ lại | dòng `role="alert"` ghi "Có lỗi xảy ra: boom"; `onClose` không được gọi | R38 |
| C16 | chọn "id chao"; chọn "Giờ khác" và gõ giờ "10:02" (sau `NOW` 2 phút) | bấm "Lưu" | dòng `role="alert"` ghi "Giờ ghi không được ở tương lai"; `mutate` không được gọi | R116; T13 |
| C17 | chọn "id chao"; chọn "15p trước" | bấm "Lưu" | `mutate` nhận `at` là `2026-12-30T02:45:00.000Z`; `Sheet` trước đó nhận `dirty` `true` | R32 |
| C18 | `useWeaningPhase` trả "open"; `InstantSheet` với `sheet` là `{ type: "solids" }`, `baby.id` "b1", `baby.dob` "2026-09-10", `member.role` "owner", `userId` "u1" | vẽ | `MealSheet` nhận `babyId` "b1", `userId` "u1", và `onSaved`, `onClose` là đúng hai hàm đã đưa cho `InstantSheet`; có `>Ăn dặm</h2>` và `aria-label="Tinh bột"`; không có nhãn "Phản ứng (nếu có)"; `useWeaningPhase` đã được gọi với ("2026-09-10", "owner") | R4, R5, R32; T9 |
| C19 | `useWeaningPhase` trả "closed", rồi "preview"; `sheet` là `{ type: "solids" }` | vẽ | `MealSheet` không được vẽ lần nào; có nhãn "Phản ứng (nếu có)" | R6; T9 |
| C20 | `MealSheet` vừa mở; chỉ chọn lượng "Nhiều" | vẽ lại | `Sheet` nhận `dirty` `true` | R32 (khi nào đóng phiếu thì hỏi "Bỏ thay đổi?") |
| C21 | `MealSheet` vừa mở; chỉ chọn "5p trước" | vẽ lại | `Sheet` nhận `dirty` `true` | R32 |
| C22 | đồng hồ ở `NOW`; `InstantSheet` với `sheet` là `{ type: "solids" }`, `baby.dob` "2026-06-01"; không thay module nào | vẽ | có `>Ăn dặm</h2>` và `aria-label="Tinh bột"`; không có nhãn "Phản ứng (nếu có)" | R4; T9 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/weaning components/actions/instantsheet.test.tsx components/actions/quickactions.test.tsx lib/ui/categories.test.ts lib/rules/undo.test.ts`
Expected: G1–G3 xanh; C1–C22 đỏ (ba tệp test mới đỏ vì chưa có module); mọi test có sẵn của `quickactions.test.tsx`, `categories.test.ts`, `undo.test.ts` vẫn xanh.

- [x] **Step 2: Dựng `FoodChooser`, `MealSheet`, và cho `InstantSheet` chọn phiếu theo pha**

Notes:

- `MealSheet` theo mẫu `components/home/QuickEntrySheet.tsx:80-132` (state, `submit`) và `:173-208` (props của `Sheet`, chân phiếu có dòng `role="alert"` và nút "Lưu", form nối với nút bằng `form={formId}`). Một state `message` cho cả ba loại câu: chưa chọn món, giờ sai, lỗi khi ghi.
- Thứ tự trong `submit`: chưa chọn món thì báo "Chọn ít nhất một món"; rồi tính giờ bằng `timeChipToDate` và hỏi `timeChipError`; rồi mới `mutate`.
- `FoodChooser` không giữ state và không gọi hook nào: các test đặt state trên `MealSheet` (xem `components/ui/testState.ts`).
- Lớp của chip là của `components/quick/SymptomPicker.tsx:46-58`, thêm `shrink-0 whitespace-nowrap`: một hàng không bao giờ xuống dòng. Hàng tràn tới mép phiếu vì thân phiếu có `px-5` (`components/ui/Sheet.tsx:233`). Không đặt `touch-action` trên hàng (giả định A7 được kiểm trên điện thoại ở M2).
- Tên nhóm lấy từ `FOODS.groups`. Mỗi `role="group"` mang `aria-label` là tên nhóm.
- Ở plan này `MealSheet` gọi `mealVerdict` với `learning: null`.
- "Lượng" là `Segmented` với `SOLIDS_AMOUNT_OPTIONS`, mặc định "some"; "Lúc nào?" là `TimeChips`. Các lựa chọn đó có `value: string` (`lib/rules/quickEntry.ts:29`): giữ state lượng ở kiểu `MealAmount` và thu hẹp giá trị `Segmented` trả về bằng một phép so, không ép kiểu.
- Trong `InstantSheet`, gọi `useWeaningPhase(baby.dob, member.role)` ở đầu hàm, trước nhánh `symptom`. Với `solids` ở pha `open` thì vẽ `MealSheet`; `rows` và `sheet.initial` không được chuyển cho nó.
- Ràng buộc dễ vỡ ở task này: màu chỉ lấy token (`lib/themeGuard.test.ts` quét `components/`), vùng bấm tối thiểu 44 px, không trạng thái nào chỉ phân biệt bằng màu (ô có "✓", ô thiếu có viền đứt). Đọc hướng dẫn về client component trong `node_modules/next/dist/docs/` trước khi viết hai tệp mới.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ. Kiểm cuối (build, đi thử trên trang fixture) nằm ở task cuối của plan B2b.

---

## Execution Log

- 2026-12-30 · Task 4, Step 1: dòng Expected ghi C1–C22 đỏ, ba tệp test mới đỏ vì chưa có module. Thực tế `components/actions/instantsheet.test.tsx` vẫn nạp được: trước khi dựng chưa tệp nào import `MealSheet`, nên vitest không gọi tới module thay thế của nó. C18 đỏ, còn C19 xanh ngay từ đầu, vì mã cũ luôn mở phiếu cũ, đúng điều C19 đòi ở pha `closed` và `preview`. Để chắc C19 bắt được mã sai: sau khi dựng, tạm bỏ điều kiện `phase === "open"` trong `InstantSheet` thì C19 và G1 đỏ; trả lại (cùng mã băm của tệp) thì xanh. Không dòng Cases hay test nào bị nới.
- 2026-12-30 · Task 4, ngoài bảng Cases: schema nhận tối đa 20 món (R11) mà phiếu có 49 chip, và không dòng Cases, Notes hay spec nào nói phiếu làm gì khi chọn quá 20. Cứ lưu thì ra một log mà mọi màn ghi "Bản ghi không hợp lệ". `MealSheet` vì vậy hỏi `mealDetails` trước khi ghi, báo "Chọn tối đa 20 món" ở dòng `role="alert"` và không ghi gì; có một test không mang số dòng ("a bowl of more than 20 foods is refused, and nothing is written"). Câu chữ tự đặt theo mẫu "Chọn ít nhất một món", chờ người dùng xem ở báo cáo.
