# Kim Bun — Ăn dặm, plan A2: bữa có món và log phản ứng đọc được, "Bản ghi" giữ nguyên món, database Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30)

**Status:** implemented 2026-12-30

**Goal:** Sau plan này app đọc được hai thứ mà các mốc sau sẽ ghi: một bữa ăn dặm có danh sách món và một log "Phản ứng". Cả hai hiện đúng chữ ở Nhật ký, "Gần đây" và các toast; mở "Bản ghi" thì sửa giờ và xóa được mà không mất món; database nhận loại log mới và có bảng `own_foods`. Bữa kiểu cũ, Thống kê và Báo cáo chạy y như trước.

**Architecture:** `detailsSchemas.solids` thành hợp của dạng cũ và dạng mới; `reaction` là loại log thứ 14. `describeLog` lấy tên món từ `FOODS` và tên dấu hiệu từ `WEANING` (plan A1). Phiếu "Bản ghi" hỏi một luật thuần, `lockedDetails`, xem `details` của log có phải thứ nó không sửa được; nếu phải thì nó không vẽ ô nào của `details` và lưu lại đúng `details` đã có. Một migration mở ràng buộc `logs_type_check` và tạo `own_foods` theo mẫu `medicine_schedules`.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, zod 4.6.7, Vitest (môi trường `node`, không jsdom), Supabase CLI 2.122.0 với pgTAP, Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam`, làm tiếp sau plan A1. Baseline trước A1, tại `main` @ `fe47317`: `Tests  2995 passed (2995)` (đã chạy trên một bản sao của commit đó).

**Các plan của mốc A** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh):

| Plan | Nội dung | File |
| --- | --- | --- |
| A1 | Màu cam `cat-solids`; `content/foods.vi.json` và `content/weaning.vi.json` đã đối chiếu nguồn; `weaningPhase` | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-a1.md` |
| A2 | Hai dạng `solids`, loại `reaction`, "Bản ghi" giữ nguyên `details`, migration và pgTAP, kiểm cuối mốc A | `docs/blueprint/plans/2026-12-30-kim-bun-an-dam-a2.md` |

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
- Áp migration lên database thật (`bunx supabase db push --linked`) là việc của người dùng (M1) và phải xong trước khi mốc B lên `main`.
- Mọi lần ghi `logs` đi qua outbox (`enqueueLogChange`) như hôm nay.
- Log đã có không bị ghi lại hay đổi dạng.
- Trang Hôm nay, trang Nhật ký và trang Chiều cao không dùng danh sách log ăn dặm của cả đời bé (R18); một phiếu mở trên các trang đó chỉ dùng nó trong lúc phiếu đang mở.
- Repo là công khai: tài liệu và mã commit không chứa đường dẫn của máy và không chứa dữ liệu thật của gia đình.

### 5.2 Nội dung

- Mỗi dòng nội dung trong `content/foods.vi.json` và `content/weaning.vi.json` phải được đối chiếu với nguồn trước khi commit (R24). Dòng nào nguồn không nói như vậy thì dừng và hỏi người dùng, không tự sửa câu.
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
10. Phiếu phản ứng có sáu dấu hiệu, có "Lúc nào?", và đầu phiếu dùng tranh của loại `reaction` (bản vẽ: năm dấu hiệu, không có "Lúc nào?", hình cái bát).
11. Dòng "Cần chú ý" ghi "3 ngày ăn gần nhất chưa có · nên mỗi ngày" (bản vẽ: "2 ngày qua chưa có").
12. Màu cam là token `cat-solids` của R25 (bản vẽ: `#b0520c`).
13. Màn "Món của nhà" có chín chip chất dễ dị ứng theo thứ tự R21 (bản vẽ: sáu chip, thứ tự khác).

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- Không chạy `supabase db push`: áp migration lên database thật là bước M1 của người dùng.
- `lib/supabase/types.ts` là tệp sinh ra, không được định dạng lại: chỉ đổi nó bằng `bun run db:types`, không sửa tay và không mở nó bằng công cụ sửa tệp có định dạng khi lưu.
- zod 4.6.7: `z.uuid()` chỉ nhận UUID đúng phiên bản. `gen_random_uuid()` của Postgres sinh v4 nên qua được; id món của nhà trong test phải là một v4 thật. Trong plan này `U` là `3f2b6c1e-8a4d-4e2a-9b7c-1d5e6f7a8b9c`.
- Trong các bảng Cases: `CŨ` là `{ food: "Cháo bí đỏ", amount: "some", isNew: false }`; `MỚI` là `{ items: [{ id: "chao" }, { id: "thit_lon", fresh: true }], amount: "some" }`; `P` là `{ foods: [{ id: "trung" }], signs: ["rash"], note: "Sau 20 phút" }`. Mọi log trong test có `started_at` và `ended_at` là `2026-12-30T02:00:00.000Z` (09:00 giờ Việt Nam), trừ khi dòng đó nói khác.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Bữa có món đọc được | Một log `solids` dạng mới qua schema và hiện "Ăn dặm · cháo, thịt lợn · vừa" ở Nhật ký, "Gần đây" và các toast; bữa kiểu cũ, Thống kê và Báo cáo không đổi | R11, R105, R106, R108, R112 |
| 2 — Loại log `reaction` | Một log `reaction` qua schema, có màu cam và tranh của Triệu chứng, hiện "Phản ứng sau ăn · …" và nằm trong bộ lọc "Ăn dặm" | R12, R13, R14, R15; T4, T5; T8 (phần `CATEGORIES.reaction`) |
| 3 — "Bản ghi" giữ nguyên `details` | Bấm một bữa có món hoặc một log phản ứng: thấy dòng tóm tắt, sửa giờ và xóa được; "Lưu" ghi lại đúng `details` cũ | R46, R58; T15 (phần của mốc A) |
| 4 — Database | Database local nhận log `reaction` và có bảng `own_foods` với RLS; `types.ts` có bảng mới | R10, R16; T3 |
| 5 — Kiểm cuối mốc A | Kiểu sạch, mọi test xanh, build thoát 0, CSS đã build có màu cam ở 7 theme | R107, R109; T29 (phần của mốc A) |
| Not in this plan |  | R1, R19–R27, T1 (phần `weaningPhase`), T6, T7, T8 (phần màu): plan A1. R111: chỉ mục duy nhất có ở Task 4, câu "Đã có món tên này" thuộc mốc B. M1: người dùng, trước khi mốc B lên `main`. Mọi R, T, M còn lại: mốc B–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R46: "Bản ghi" của một bữa có món "không có ô nào khác" ngoài giờ | Ô "Ghi chú" của log (cột `note`) vẫn có, như ở mọi loại mà `hasNoteField` là `true`; chỉ các ô của `details` là không có | Ghi chú không nằm trong `details`; dòng Nhật ký của bữa vẫn hiện nó (R42) và mốc B cũng giữ ô này | gap filled — assistant |
| Spec không nói `buildLogDetails("reaction", …)` trả gì | Trả `{ ok: false, message: "Bản ghi không hợp lệ" }`, câu hiện có của `describeLog`. Chỉ một log phản ứng có `details` hỏng mới đi tới đó: nó xóa được, không lưu được | Loại này chưa có phiếu ghi ở mốc A | gap filled — assistant |
| R16 ghi `created_by uuid not null default auth.uid()` | Thêm `references auth.users (id)` | `logs` và `medicine_schedules` đều tham chiếu như vậy | gap filled — assistant |
| R12 không nêu độ dài `name` của món `{ own, name }` trong log phản ứng | 1–40 ký tự sau khi cắt khoảng trắng | Cùng luật với tên món của nhà trong bữa ăn (R11) | gap filled — assistant |

## Contracts with Other Plans

**Consumes, từ plan A1:**

- `lib/rules/weaning.ts`: `FOOD_GROUPS` (`["starch", "protein", "veg", "fat"]`), `type FoodGroup`, `ALLERGENS` (chín mã của R21 theo thứ tự), `type Allergen`.
- `lib/content/foods.ts`: `foodById(id: string): Food | undefined`, với `Food` có `name: string`.
- `lib/content/weaning.ts`: `WEANING.signs: { code: string; name: string; severe: boolean }[]`.
- Token `cat-solids` và dòng của nó trong mọi bảng theo `CategoryToken`.

**Produces, cho các mốc B–E:**

- `lib/rules/logDetails.ts`: `LOG_TYPES` có `"reaction"`; `type MealItem`, `type MealDetails`, `mealDetails(details)`; `type ReactionFood`, `type ReactionDetails`; `detailsSchemas.solids` (hai dạng) và `detailsSchemas.reaction`.
- `lib/rules/logForm.ts`: `lockedDetails(type, details)` và trường `keep` của `buildLogPatch`. Mốc B thay nửa `solids` của `lockedDetails` bằng khối chọn món (R43); nửa `reaction` giữ nguyên.
- `lib/supabase/rows.ts`: `type OwnFoodRow`. Database: loại log `reaction`, bảng `public.own_foods`.

---

### Task 1: Bữa có món đọc được

**Files:**

- Modify: `lib/rules/logDetails.ts` (schema `solids`, các kiểu, `mealDetails`), `lib/rules/describeLog.ts` (nhánh `solids`), `lib/rules/quickEntry.ts` (`recentFoodNames`)
- Test: `lib/rules/logDetails.test.ts`, `lib/rules/describeLog.test.ts`, `lib/rules/quickEntry.test.ts`, `lib/rules/dailyStats.test.ts`, `lib/rules/report.test.ts`

**Interfaces:**

- Consumes: `FOOD_GROUPS`, `ALLERGENS`, `FoodGroup`, `Allergen`, `foodById` (plan A1).
- Produces, trong `lib/rules/logDetails.ts`:

```ts
export type MealItem =
  | { id: string; fresh?: true }
  | {
      own: string;
      name: string;
      groups: FoodGroup[];
      allergens: Allergen[];
      fresh?: true;
    };
export type MealDetails = {
  items: MealItem[];
  amount: "little" | "some" | "lots";
};
// Dạng mới của một log solids đã qua schema; null cho dạng cũ và cho mọi thứ không đọc được.
export function mealDetails(details: unknown): MealDetails | null;
```

`detailsSchemas.solids` nhận cả hai dạng; `LogDetails["solids"]` là hợp của hai dạng.

**Test seams:** không giả gì; tệp nội dung thật của plan A1.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | mã chưa sửa | chạy các test `solids` hiện có trong `logDetails.test.ts`, `describeLog.test.ts`, `quickEntry.test.ts`, `logForm.test.ts` | xanh; plan này không đổi kỳ vọng nào của chúng (riêng `lib/rules/logDetails.test.ts:107` phải thu hẹp kiểu trước khi đọc `.food`, vì `tsc` kiểm cả tệp test) | R105 |
| G2 | ba log của ngày `2026-12-30`: `solids` với `CŨ`, `solids` với `MỚI`, `reaction` với `P` | `dailyStats(logs, ["2026-12-30"], now)` | `solidsMeals` là 2; bỏ log `reaction` khỏi danh sách thì mọi trường của `DayStat` vẫn y nguyên | R106; T29 |
| G3 | hai log `solids`: cái mới hơn với `MỚI`, cái cũ hơn với `CŨ` | `recentFoodNames(logs)` | `["Cháo bí đỏ"]` | R105 |
| G4 | một log `temperature`, một `medicine`, một `symptom`, đều hợp lệ | `temperatureRows`, `medicineRows`, `symptomRows` với `fromMs` là 0, trước và sau khi thêm vào danh sách một log `solids` với `MỚI` và một log `reaction` với `P` | ba kết quả không đổi | R108; T29 |
| G5 | log loại `"vaccine"`; log `solids` với `details` là `{ foo: 1 }` | `describeLog` | `"Bản ghi không hợp lệ"` cho cả hai | R112; T5 |
| G6 | lần lượt: `items: []`; 21 phần tử `{ id }` khác nhau; hai phần tử cùng `id`; hai phần tử cùng `own`; `{ id: "chao", extra: 1 }`; `{ id: "chao", fresh: false }`; `{ id: "Cháo" }`; món của nhà với `groups: []`, `groups: ["starch", "starch"]`, `groups: ["sweet"]`, `allergens: ["milk", "milk"]`, `allergens: ["gluten"]`, `name` chỉ gồm khoảng trắng, `name` dài 41 ký tự, `own: "abc"`; `MỚI` thêm khóa `isNew: false`; `MỚI` với `amount: "half"` | `detailsSchemas.solids.safeParse` | thất bại ở từng trường hợp | R11; T4 |
| C1 | `MỚI` | `detailsSchemas.solids.safeParse`, rồi `mealDetails` | thành công; `mealDetails` trả đúng `items` (kể cả `fresh: true`) và `amount` đã cho | R11; T4 |
| C2 | `items` chỉ có `{ own: U, name, groups: ["starch", "protein"], allergens: ["milk"] }`, với `name` là `"Bột gói gạo sữa"` có thêm khoảng trắng ở hai đầu | `safeParse` | thành công; `name` trả về là `"Bột gói gạo sữa"` | R11 |
| C3 | 20 phần tử `{ id }` khác nhau; `{ items: [{ id: "mon_da_bo" }], amount: "little" }`; món của nhà với `allergens: []`; món của nhà với đủ 4 nhóm và đủ 9 chất; món của nhà mang `fresh: true` | `safeParse` | thành công cả năm | R11; R13 (phần `id`) |
| C4 | `CŨ`; `null`; `{ items: [], amount: "some" }` | `mealDetails` | `null` cho cả ba | R11 |
| C5 | log `solids` với `items` là `[{ id: "chao" }, { id: "thit_lon", fresh: true }, { own: U, name: "Bột Gói Gạo Sữa", groups: ["starch"], allergens: [] }]`, `amount: "some"` | `describeLog` | `"Ăn dặm · cháo, thịt lợn, bột gói gạo sữa · vừa"` | R14; T5 |
| C6 | `MỚI` với `amount` là `"little"`, rồi `"lots"` | `describeLog` | `"Ăn dặm · cháo, thịt lợn · ít"`, `"Ăn dặm · cháo, thịt lợn · nhiều"` | R14 |
| C7 | `items` là `[{ id: "mon_da_bo" }, { id: "chao" }]`, `amount: "some"` | `describeLog` | `"Ăn dặm · cháo · vừa"` | R13, R14 |
| C8 | `items` là `[{ id: "mon_da_bo" }]`, `amount: "lots"` | `describeLog` | `"Ăn dặm · nhiều"` | R14; T5 |

G6 là dòng "không được nhận": nó xanh cả trước khi sửa, vì schema cũ từ chối mọi thứ có `items`. Nó ở đó để bắt một schema mới quên `.strict()`, quên giới hạn 1–20 hoặc quên luật không lặp.

- [x] **Step 1: Viết test cho G1–G6 và chạy trên mã chưa sửa**

Run: `bunx vitest run lib/rules/logDetails.test.ts lib/rules/describeLog.test.ts lib/rules/quickEntry.test.ts lib/rules/logForm.test.ts lib/rules/dailyStats.test.ts lib/rules/report.test.ts`
Expected: xanh hết, kể cả G1–G6

- [x] **Step 2: Viết test thất bại cho C1–C8**

Run: lệnh của Step 1
Expected: G1–G6 xanh; C1–C8 đỏ

- [x] **Step 3: Implement schema hai dạng, `mealDetails`, nhánh `solids` của `describeLog`, và `recentFoodNames`**

Notes:

- Giữ nguyên đối tượng `solids` hiện có (`lib/rules/logDetails.ts:85-92`) làm dạng cũ, rồi ghép `z.union` với dạng mới. Dạng mới và từng phần tử của `items` đều `.strict()`.
- Luật không lặp viết bằng `.refine` như `symptom` (`lib/rules/logDetails.ts:105-108`): khóa của một phần tử là `id` hoặc `own`.
- `id` khớp `^[a-z0-9_]{1,40}$` và không bị đối chiếu với danh mục (R13). `groups` và `allergens` là enum của `FOOD_GROUPS` và `ALLERGENS`.
- `describeLog`: tên món danh mục lấy từ `foodById(id)?.name`, tên món của nhà lấy từ `name` của phần tử; mọi tên qua `toLocaleLowerCase("vi")` (spec §7.0), nối bằng `", "`, theo thứ tự của `items`. Món không còn trong danh mục bị bỏ qua. `fresh` không hiện ở đây.
- `recentFoodNames` bỏ qua bữa có `items`. Không đổi `rawDetails` và `buildDetails`: phiếu hiện có vẫn ghi dạng cũ (R6).
- `LogDetails["solids"]` thành kiểu hợp. Hai chỗ đọc nó theo kiểu là `lib/rules/describeLog.ts:88` và `lib/rules/logDetails.test.ts:107`; chỗ sau chỉ cần thu hẹp kiểu, kỳ vọng `"Cháo"` giữ nguyên.

- [x] **Step 4: Chạy test và kiểm kiểu**

Run: lệnh của Step 1, rồi `bun run typecheck`
Expected: xanh hết; `tsc` thoát 0, không in gì

### Task 2: Loại log `reaction`

**Files:**

- Modify: `lib/rules/logDetails.ts` (`LOG_TYPES`, schema, kiểu), `lib/ui/categories.ts` (`ART_FOR_LOG`, `CATEGORIES`), `lib/rules/describeLog.ts` (nhánh mới), `lib/rules/history.ts` (`FILTER_TYPES`), `lib/rules/logForm.ts` (`LOG_FIELDS`, `hasNoteField`, `defaultLogValues`, `buildLogDetails`)
- Test: `lib/rules/logDetails.test.ts`, `lib/ui/categories.test.ts`, `lib/rules/describeLog.test.ts`, `lib/rules/history.test.ts`, `lib/rules/logForm.test.ts`

**Interfaces:**

- Consumes: `foodById`, `WEANING.signs` (plan A1); token `cat-solids` (plan A1, Task 1).
- Produces, trong `lib/rules/logDetails.ts`:

```ts
export type ReactionFood = { id: string } | { own: string; name: string };
export type ReactionDetails = {
  foods: ReactionFood[];
  signs: string[];
  note?: string;
};
```

`LOG_TYPES` có thêm `"reaction"` ở cuối; `detailsSchemas.reaction`; `LogDetails["reaction"]` là `ReactionDetails`.

**Test seams:** không giả gì.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G7 | mã chưa sửa | `historySheet` và `logTimeText` của `{ type: "reaction", started_at: "2026-12-30T02:00:00.000Z" }` | `{ kind: "log", log }`; `"09:00"` | R58 |
| G8 | mã chưa sửa | `MANUAL_TYPES.map((t) => t.value)` | `["breast", "bottle", "sleep", "diaper", "medicine", "temperature", "solids", "water", "bath", "note"]` | R15 |
| C9 | — | `LOG_TYPES` | 14 phần tử: 13 phần tử hiện có theo đúng thứ tự cũ, rồi `"reaction"` | R10 |
| C10 | `P` với `note` có thêm khoảng trắng ở hai đầu; `{ foods: [{ own: U, name: "Bột gói gạo sữa" }], signs: ["vomit"] }`; 10 món và 10 dấu hiệu khác nhau; `signs: ["dau_hieu_da_bo"]` | `detailsSchemas.reaction.safeParse` | thành công cả bốn; `note` của cái đầu trả về là `"Sau 20 phút"` | R12, R13; T4 |
| C11 | lần lượt: `foods: []`; 11 món; hai món cùng `id`; hai món cùng `own`; `{ id: "trung", name: "x" }`; `{ own: U }`; `{ own: U, name }` với `name` chỉ gồm khoảng trắng; `signs: []`; 11 dấu hiệu; `["rash", "rash"]`; `["Mẩn đỏ"]`; `note: ""`; `note` dài 201 ký tự; thêm khóa `amount: "some"` | `safeParse` | thất bại ở từng trường hợp | R12; T4 |
| C12 | — | `CATEGORIES.reaction`; `ART_FOR_LOG.reaction`; `categoryOf("reaction")` | `{ token: "cat-solids", icon: "alert", art: "symptom", label: "Phản ứng" }`; `"symptom"`; chính đối tượng đầu | R10; T8 |
| C13 | log `reaction` với `{ foods: [{ id: "trung" }, { own: U, name: "Bột Gói Gạo Sữa" }], signs: ["rash", "vomit"], note: "Sau 20 phút" }` | `describeLog` | `"Phản ứng sau ăn · trứng, bột gói gạo sữa · mẩn đỏ, nôn · Sau 20 phút"` | R14; T5 |
| C14 | như C13, không có `note` | `describeLog` | `"Phản ứng sau ăn · trứng, bột gói gạo sữa · mẩn đỏ, nôn"` | R14 |
| C15 | `foods: [{ id: "mon_da_bo" }]` với `signs: ["rash"]`; rồi `foods: [{ id: "trung" }]` với `signs: ["dau_hieu_da_bo"]` và `note: "x"`; rồi cả món lẫn dấu hiệu đều không còn đọc được, không có `note` | `describeLog` | `"Phản ứng sau ăn · mẩn đỏ"`; `"Phản ứng sau ăn · trứng · x"`; `"Phản ứng sau ăn"` | R13, R14; T5 |
| C16 | — | `matchesFilter({ type: "reaction" }, f)` với `f` là `"solids"`, `"temperature"`, `"other"`, `"all"` | `true`, `false`, `false`, `true` | R15; T5 |
| C17 | — | `hasNoteField("reaction")`; `LOG_FIELDS.reaction`; `defaultLogValues("reaction")`; `buildLogDetails("reaction", {})` | `false`; `[]`; `{}`; `{ ok: false, message: "Bản ghi không hợp lệ" }` | R15, R58 |

Ba kỳ vọng hiện có đổi theo yêu cầu, không vì lý do nào khác: trong `lib/ui/categories.test.ts`, hai bảng "uses the spec's token, icon and label for each type" và "gives every log type its art icon" có thêm dòng `reaction`; trong `lib/rules/history.test.ts:37`, bộ lọc Ăn dặm thành `["solids", "water", "reaction"]`; trong `lib/rules/logDetails.test.ts:140-142`, `LOG_TYPES` dài 14 (`symptom` vẫn ở vị trí 12).

- [x] **Step 1: Viết test cho G7, G8 và chạy trên mã của Task 1**

Run: `bunx vitest run lib/rules/history.test.ts lib/rules/logForm.test.ts`
Expected: xanh, kể cả G7 và G8

- [x] **Step 2: Viết test thất bại cho C9–C17 và sửa ba kỳ vọng nêu trên**

Run: `bunx vitest run lib/rules/logDetails.test.ts lib/ui/categories.test.ts lib/rules/describeLog.test.ts lib/rules/history.test.ts lib/rules/logForm.test.ts`
Expected: G7, G8 xanh; C9–C17 và ba kỳ vọng vừa sửa đỏ

- [x] **Step 3: Implement loại `reaction`**

Notes:

- `reaction` là loại ghi một lần: không thêm vào `TIMER_TYPES`. Không thêm vào `InstantType`, `QUICK_FIELDS`, `QUICK_ACTIONS` hay `MANUAL_TYPES`: phiếu ghi phản ứng và ô của nó thuộc mốc E.
- Đã thử trên một bản sao của `fe47317`: thêm `reaction` vào `LOG_TYPES` làm `tsc` báo lỗi ở đúng bốn tệp, `lib/rules/logDetails.ts`, `lib/rules/describeLog.ts`, `lib/rules/logForm.ts` và `lib/ui/categories.ts`. Trong `logForm.ts` đó là `LOG_FIELDS` và hai chỗ thu hẹp kiểu (`defaultLogValues`, `buildLogDetails`: nhánh mặc định chỉ nhận `InstantType`); thêm nhánh `reaction` trước nhánh mặc định.
- `describeLog`: món `{ id }` lấy tên từ `foodById`, món `{ own, name }` lấy `name`; dấu hiệu lấy `name` trong `WEANING.signs`; cả hai theo thứ tự đã lưu và qua `toLocaleLowerCase("vi")`; `note` giữ nguyên chữ. Phần nào rỗng thì bỏ cả dấu " · " của nó (R14).
- `note` của schema viết như `note` của `symptom` (`lib/rules/logDetails.ts:103`); tên món của nhà dài 1–40 ký tự sau khi cắt khoảng trắng.

- [x] **Step 4: Chạy test và kiểm kiểu**

Run: lệnh của Step 2, rồi `bun run typecheck`
Expected: xanh hết; `tsc` thoát 0

### Task 3: "Bản ghi" giữ nguyên `details`

**Files:**

- Modify: `lib/rules/logForm.ts` (`lockedDetails`, `valuesFromDetails`, `buildLogPatch`), `components/history/LogEditSheet.tsx`
- Test: `lib/rules/logForm.test.ts`; tạo `components/history/logedit-locked.test.tsx`

**Interfaces:**

- Consumes: `mealDetails` (Task 1), `detailsSchemas.reaction` (Task 2).
- Produces, trong `lib/rules/logForm.ts`:

```ts
// R46, R58: details mà phiếu "Bản ghi" không sửa được. Phiếu không vẽ ô nào cho chúng và lưu lại y nguyên.
export function lockedDetails(
  type: LogType,
  details: unknown,
): Record<string, unknown> | null;
```

`buildLogPatch` nhận thêm `keep?: Record<string, unknown> | null`.

**Test seams:** `logedit-locked.test.tsx` dựng như `components/history/logeditsave.test.tsx:13-30` và `77-80`: ba hook ghi của `@/lib/data/logs` được thay bằng hàm giả ghi lại tham số (`writes.save` là `mutate` của `useSaveLog`), và `pressSave()` gọi `onSubmit` của form. Thêm phần ghi lại tham số của `FieldList` như `components/history/logedit.test.tsx:31-40`. Mọi thứ khác chạy thật.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G9 | mã của Task 2; log `solids` với `CŨ`, `canModify: true` | vẽ `LogEditSheet` | `FieldList` nhận các ô có `key` lần lượt là `food`, `amount`, `isNew`, `reaction` | R105; T15 |
| G10 | mã của Task 2; `type: "solids"`, `values` là `defaultLogValues("solids")`, không có `keep`, giờ hợp lệ | `buildLogPatch` | `{ ok: false, message: "Nhập tên món" }` | R105 |
| G11 | mã của Task 2; `log` là một log `reaction` với `details` là `P`; `canModify: true` | vẽ `LogEditSheet` | `Sheet` nhận `title: "Bản ghi"`, `art: "symptom"`, `iconColor: "cat-solids"`; `FieldList` nhận `fields: []`; HTML có `"Phản ứng sau ăn · trứng · mẩn đỏ · Sau 20 phút"`, `">Lưu</button>"` và `"Xóa bản ghi"`; không có `<textarea` | R58; T15 |
| G12 | log của G11, `canModify: false` | vẽ `LogEditSheet` | HTML có `"Chỉ người ghi bản ghi này hoặc chủ gia đình mới sửa hoặc xóa được."`; không có `">Lưu</button>"` | T15 |
| C18 | `("solids", MỚI)`; `("reaction", P)` | `lockedDetails` | trả đúng đối tượng đã cho (so sánh sâu; `fresh` còn nguyên) | R46, R58 |
| C19 | `("solids", CŨ)`; `("solids", { foo: 1 })`; `("diaper", { wet: true, dirty: false })`; `("reaction", { foods: [] })` | `lockedDetails` | `null` cho cả bốn | R105 |
| C20 | `("solids", MỚI)` | `valuesFromDetails` | bằng `defaultLogValues("solids")`; không có khóa `items` | R46 |
| C21 | `type: "solids"`, `values: {}`, `keep: MỚI`, `start` là `2026-12-30T02:00:00.000Z`, `end: null`, `note` là `"bé ăn ngoan"` có thêm khoảng trắng ở hai đầu, `allowOpenEnd: false`, `now` là `2026-12-30T03:00:00.000Z` | `buildLogPatch` | `ok`; `patch.details` bằng `MỚI` (so sánh sâu); `started_at` và `ended_at` đều là `"2026-12-30T02:00:00.000Z"`; `note` là `"bé ăn ngoan"` | R46 |
| C22 | như C21 với `type: "reaction"`, `keep: P`, `note: "abc"` | `buildLogPatch` | `patch.details` bằng `P`; `note` là `null` | R58 |
| C23 | như C21 nhưng `start` muộn hơn `now` 2 phút | `buildLogPatch` | `{ ok: false, message: "Giờ bắt đầu không được ở tương lai" }` | R46 |
| C24 | `log` là một bữa `solids` với `details` là `MỚI` và `note: "bé ăn ngoan"`; `canModify: true` | vẽ `LogEditSheet` | `FieldList` nhận `fields: []`; HTML có `"Ăn dặm · cháo, thịt lợn · vừa"`, nhãn `"Lúc"`, ô "Ghi chú" chứa `"bé ăn ngoan"`, `">Lưu</button>"` và `"Xóa bản ghi"`; không có `"Món mới"` và `"Phản ứng (nếu có)"` | R46; T15 |
| C25 | phiếu của C24; gọi `onSubmit` của form, không đổi gì | tham số của `mutate` | gọi đúng một lần với `id` của log, `type: "solids"`, `patch.details` bằng `details` của log (so sánh sâu), `patch.started_at` bằng `started_at` của log, `patch.note` là `"bé ăn ngoan"` | R46; T15 |
| C26 | phiếu của G11; gọi `onSubmit` của form | tham số của `mutate` | `patch.details` bằng `P`; `patch.note` là `null` | R58 |

- [x] **Step 1: Viết test cho G9–G12 và chạy trên mã của Task 2**

Run: `bunx vitest run lib/rules/logForm.test.ts components/history/logedit-locked.test.tsx`
Expected: xanh, kể cả G9–G12

- [x] **Step 2: Viết test thất bại cho C18–C26**

Run: lệnh của Step 1
Expected: G9–G12 xanh; C18–C26 đỏ

- [x] **Step 3: Implement `lockedDetails`, trường `keep`, và phần của `LogEditSheet`**

Notes:

- `lockedDetails` khác `null` chỉ khi `type` là `solids` và `mealDetails(details)` khác `null`, hoặc `type` là `reaction` và `details` qua `detailsSchemas.reaction`. Nó trả chính `details` đã lưu, không phải bản schema trả ra.
- `valuesFromDetails` trả `defaultLogValues(type)` khi `lockedDetails` khác `null`, trước vòng lặp ở `lib/rules/logForm.ts:67-73` (vòng lặp đó sẽ biến `items` thành chuỗi `"[object Object]"`).
- `buildLogPatch`: khi `keep` có giá trị, bỏ qua `buildLogDetails` và dùng `keep`; mọi luật về giờ và ghi chú giữ nguyên.
- `LogEditSheet`: tính một lần `lockedDetails(type, log.details)` (`null` khi `log` là `null`); đưa `[]` thay cho `LOG_FIELDS[type]` khi nó khác `null`; truyền nó làm `keep`. Dòng tóm tắt (`components/history/LogEditSheet.tsx:300-305`), ô "Ghi chú" và nút xóa không đổi.
- Không ẩn ô "Ghi chú" của bữa có món (Spec Deviations). Không dựng khối chọn món: nó thuộc mốc B.

- [x] **Step 4: Chạy test và kiểm kiểu**

Run: `bunx vitest run lib/rules/logForm.test.ts components/history`, rồi `bun run typecheck`
Expected: xanh hết, kể cả mọi test hiện có của `components/history`; `tsc` thoát 0

### Task 4: Database

**Files:**

- Create: `supabase/migrations/20261230000100_weaning.sql`, `supabase/tests/020_weaning.test.sql`
- Modify: `lib/supabase/types.ts` (sinh lại), `lib/supabase/rows.ts` (thêm `export type OwnFoodRow = Tables["own_foods"]["Row"];`)

**Migration, chép đúng từng chữ:**

```sql
-- Spec 2026-12-30 R10: one more instant log type. Only widens the check on logs.type.
alter table public.logs drop constraint logs_type_check;
alter table public.logs add constraint logs_type_check
  check (type in ('breast', 'bottle', 'sleep', 'diaper', 'medicine', 'temperature', 'pump', 'tummy',
                  'solids', 'water', 'bath', 'note', 'symptom', 'reaction'));

-- Spec 2026-12-30 R16: foods of the family's own (a bought cereal, a home dish), declared once
-- with the food groups they hold and their allergens.
create table public.own_foods (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 40),
  groups text[] not null check (
    cardinality(groups) between 1 and 4
    and groups <@ array['starch', 'protein', 'veg', 'fat']
  ),
  allergens text[] not null default '{}' check (
    cardinality(allergens) <= 9
    and allergens <@ array['egg', 'milk', 'fish', 'shellfish', 'peanut', 'wheat', 'soy', 'sesame', 'treenut']
  ),
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index own_foods_baby_name_idx
  on public.own_foods (baby_id, lower(btrim(name)));

create trigger own_foods_set_updated_at before update on public.own_foods
  for each row execute function public.set_updated_at();
create trigger own_foods_immutable before update on public.own_foods
  for each row execute function public.forbid_immutable_change('id', 'baby_id', 'created_by');

alter table public.own_foods enable row level security;

-- Every member of the baby's family reads, adds, edits and deletes (like medicine_schedules).
create policy own_foods_select on public.own_foods for select to authenticated
  using (public.is_member(public.baby_family(baby_id)));
create policy own_foods_insert on public.own_foods for insert to authenticated
  with check (public.is_member(public.baby_family(baby_id)) and created_by = auth.uid());
create policy own_foods_update on public.own_foods for update to authenticated
  using (public.is_member(public.baby_family(baby_id)))
  with check (public.is_member(public.baby_family(baby_id)));
create policy own_foods_delete on public.own_foods for delete to authenticated
  using (public.is_member(public.baby_family(baby_id)));
```

**Test seams:** pgTAP trên database local, trong một giao dịch được hoàn lại, dựng như `supabase/tests/013_reminders.test.sql`: ba người dùng (A chủ gia đình, B thành viên, C người ngoài), một gia đình, hai em bé của gia đình đó; id của fixture kết thúc bằng `…0020`. Đổi vai bằng `request.jwt.claims` và `set local role authenticated` như tệp đó. Lệnh thêm chạy bằng chủ database phải ghi rõ `created_by` (id của A), vì ở vai đó `auth.uid()` là null: các lệnh thêm log viết như `supabase/tests/016_symptom_log.test.sql:13-27`.

**Cases** (mỗi dòng là một khẳng định pgTAP; `plan(27)`). Tên ở C39 chỉ khác tên ở C38 về chữ hoa của chữ cái không dấu: `lower()` của Postgres với chữ có dấu phụ thuộc locale của database và không được kiểm ở đây.

| # | Vai | Câu lệnh | Kết quả | Proves |
| --- | --- | --- | --- | --- |
| C27 | chủ database | thêm log loại `reaction` với `details` là `P` | chạy được | R10; T3 |
| C28 | chủ database | thêm log loại `reactions` | `23514` | R10 |
| C29 | chủ database | thêm log loại `note` | chạy được | R10 |
| C30 | chủ database | thêm `own_foods` với `name` chỉ gồm khoảng trắng | `23514` | R16 |
| C31 | chủ database | `name` dài 41 ký tự | `23514` | R16 |
| C32 | chủ database | `groups` là `'{}'` | `23514` | R16 |
| C33 | chủ database | `groups` là `'{starch,sweet}'` | `23514` | R16 |
| C34 | chủ database | `groups` là `'{starch,protein,veg,fat,fat}'` | `23514` | R16 |
| C35 | chủ database | `allergens` là `'{gluten}'` | `23514` | R16 |
| C36 | chủ database | `allergens` có 10 phần tử (chín mã và `egg` lần nữa) | `23514` | R16 |
| C37 | C | thêm một món cho em bé thứ nhất | `42501` | R16; T3 |
| C38 | B | thêm `'Bột gói gạo sữa'`, `'{starch,protein}'`, `'{milk}'` cho em bé thứ nhất, không ghi `created_by` | chạy được | R16 |
| C39 | B | thêm tên `bột Gói gạo sữa`, có khoảng trắng ở hai đầu, cho em bé thứ nhất | `23505` | R16, R111 |
| C40 | B | thêm `'Bột gói gạo sữa'` cho em bé thứ hai | chạy được | R16 |
| C41 | B | thêm một món với `created_by` là id của A | `42501` | R16 |
| C42 | B | thêm `'Cháo yến mạch'`, `'{starch}'`, không ghi `allergens` | chạy được | R16 |
| C43 | B | đổi `name` thành `'Bột gạo sữa'` và `groups` thành `'{starch}'` ở món của C38 (lọc theo tên và `baby_id` của em bé thứ nhất) | chạy được | R16 |
| C44 | B | đổi `baby_id` của món đó | `P0001`, `immutable_column: baby_id` | R16; T3 |
| C45 | B | đổi `created_by` của món đó | `P0001`, `immutable_column: created_by` | R16 |
| C46 | B | đổi `id` của món đó | `P0001`, `immutable_column: id` | R16 |
| C47 | chủ database | đọc `row(name, groups, allergens, created_by)::text` của món đó (lọc theo `baby_id` của em bé thứ nhất) | `("Bột gạo sữa",{starch},{milk},<id của B>)` | R16 |
| C48 | chủ database | đọc `allergens` của `'Cháo yến mạch'` | `{}` | R16 |
| C49 | C | `select id from public.own_foods` | rỗng | R16; T3 |
| C50 | C | `update public.own_foods set name = 'X' where baby_id = <em bé thứ nhất> returning id` | không trả dòng nào | R16; T3 |
| C51 | C | `delete from public.own_foods where baby_id = <em bé thứ nhất> returning id` | không trả dòng nào | R16; T3 |
| C52 | A | xóa món của C43 | chạy được | R16 |
| C53 | chủ database | tìm món `'Bột gạo sữa'` của em bé thứ nhất | rỗng | R16 |

- [x] **Step 1: Bật database local và viết `020_weaning.test.sql` theo bảng trên**

Run: `bun run db:start && bun run db:test`
Expected (not run here): `db:start` cần Docker đang chạy, lần đầu sẽ tải image, và có thể vướng nếu cổng 54321–54324 đang bận; `db:test` báo tệp `020_weaning.test.sql` đỏ (chưa có `own_foods`, chưa nhận `reaction`), 19 tệp còn lại xanh

- [x] **Step 2: Thêm migration và chạy lại**

Run: `bun run db:reset && bun run db:test`
Expected (not run here): `db:reset` áp mọi migration, kể cả tệp mới, không lỗi; `db:test` kết thúc `Result: PASS` với 20 tệp, tệp mới có 27 khẳng định

- [x] **Step 3: Sinh lại kiểu và thêm `OwnFoodRow`**

Run: `bun run db:types && git diff --stat lib/supabase/types.ts && bun run typecheck`
Expected (not run here): `git diff --stat` chỉ nêu `lib/supabase/types.ts`, chỉ có dòng thêm, và tệp có khối `"own_foods"`; `tsc` thoát 0

- [x] **Step 4: Tắt database local nếu chính phiên này đã bật nó**

Run: `bunx supabase stop`
Expected (not run here): các container của Supabase dừng; container khác trên máy không bị đụng tới

### Task 5: Kiểm cuối mốc A

**Files:** không tạo, không sửa tệp nào.

Mốc A chưa có màn nào của luồng ghi bữa. Phần chạy thật ở mốc này là ba dòng chữ in ra từ mã thật (Step 3) và màu cam trong CSS đã build (Step 4).

- [x] **Step 1: Kiểu và toàn bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc` thoát 0; vitest không có test đỏ và `Tests` lớn hơn 2995

- [x] **Step 2: Các màn không thuộc mốc A không bị đụng tới (R107, R109)**

Run: `git diff --stat main -- components/height components/health components/home lib/rules/habits.ts lib/rules/attention.ts lib/rules/dailyStats.ts lib/rules/report.ts components/report`
Expected: chỉ có hai tệp test của plan A1, Task 1 (`components/home/quickentry.test.tsx` và `components/home/stats.test.tsx`); không tệp nào khác

- [x] **Step 3: Ba dòng chữ từ mã thật**

Run: `bun -e 'import { describeLog } from "./lib/rules/describeLog"; const at = "2026-12-30T02:00:00.000Z"; const rows = [["solids", { items: [{ id: "chao" }, { id: "thit_lon" }], amount: "some" }], ["reaction", { foods: [{ id: "trung" }], signs: ["rash"] }], ["solids", { food: "Cháo bí đỏ", amount: "some", isNew: false }]]; for (const [type, details] of rows) console.log(describeLog({ type, started_at: at, ended_at: at, details }, new Date(at)));'`
Expected: đúng ba dòng dưới đây (dạng lệnh này đã chạy được tại `fe47317`, nơi nó in "Bản ghi không hợp lệ" cho hai dòng đầu)

```
Ăn dặm · cháo, thịt lợn · vừa
Phản ứng sau ăn · trứng · mẩn đỏ
Ăn dặm · Cháo bí đỏ · vừa
```

- [x] **Step 4: Build và màu cam trong CSS đã build**

Run: `bun run build && cat .next/static/chunks/*.css | grep -o 'color-cat-solids:' | wc -l && cat .next/static/chunks/*.css | grep -o 'bg-cat-solids' | wc -l`
Expected: build thoát 0 (tại `fe47317` build thoát 0 khi chạy với `NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` là một chuỗi giả; đặt hai biến đó trước lệnh nếu máy không có `.env.local`); hai con số (not run here): số thứ nhất là 7, một lần cho mỗi theme (tại `fe47317` cùng lệnh với `color-cat-bath:` cho 7); số thứ hai từ 1 trở lên. Build để lại `.next/`, `public/sw.js` và `public/content/`, cả ba đã nằm trong `.gitignore`

- [x] **Step 5: Báo cáo**

Đi hết bảng Requirement Coverage của plan A1 và plan này như luật 6. Trong báo cáo ghi rõ: M1 (`bunx supabase db push --linked`) là việc của người dùng và phải xong trước khi mốc B lên `main`; mốc A chưa lên `main` chừng nào người dùng chưa đồng ý.

---

## Execution Log

- 2026-12-30 · Cả plan: tên mỗi test mới bắt đầu bằng `A2 G…` hoặc `A2 C…` (plan A1 dùng `A1 C…`), vì hai plan của mốc A cùng đánh số từ C1 và luật 3 cần số dòng nằm trong tên test.
- 2026-12-30 · Task 2: plan bảo sửa kỳ vọng ở `lib/rules/logDetails.test.ts:140-142` (`LOG_TYPES` dài 14, `symptom` vẫn ở vị trí 12). Tên của test đó là "LOG_TYPES ends with symptom, which is not a timer", sau khi có `reaction` thì sai, nên đổi luôn tên thành "symptom is the thirteenth log type, and not a timer"; ba khẳng định của nó giữ nguyên ngoài con số 14. Tương tự, tên test bộ lọc ở `lib/rules/history.test.ts` thêm chữ "and reaction".
- 2026-12-30 · Task 4, C42 và C47: bảng Cases không nói `'Cháo yến mạch'` thuộc em bé nào, còn C47 đọc món của C43 bằng cách "lọc theo `baby_id` của em bé thứ nhất" trong một truy vấn con chỉ được trả một dòng. Vì vậy `'Cháo yến mạch'` được thêm cho em bé thứ hai; em bé thứ nhất lúc đó chỉ có đúng món của C43. Không khẳng định nào bị đổi.
- 2026-12-30 · Task 4, các dòng "not run here": chạy đúng như dự đoán. `db:start` bật được (Docker có sẵn image, không vướng cổng; database local lúc đó rỗng, đã kiểm trước khi `db:reset`). Step 1: 19 tệp cũ xanh, tệp `020` đỏ ở các khẳng định 1 và 4–20 rồi dừng ở C47 ("planned 27 tests but ran 20"); C28 và C29 xanh ngay từ đầu vì chúng là dòng canh gác. Step 2: `Result: PASS`, 20 tệp, 279 khẳng định (252 cũ và 27 mới). Step 3: `lib/supabase/types.ts` thêm 20 dòng, không bớt dòng nào. Step 4: `supabase stop` chỉ dừng các container `supabase_*_bun-kid`.
- 2026-12-30 · Task 5, Step 4, hai con số "not run here": số thứ nhất là 7 như dự đoán (`#b5490b` 1 lần, `#a3420a` 4 lần, `#ffa366` 1 lần, `#d9895c` 1 lần); số thứ hai là 3. Build thoát 0 với `.env.local` có sẵn của máy, không phải đặt hai biến giả. Build in vài dòng cảnh báo của `@supabase/supabase-js` về Node.js 20 (máy đang chạy Node 20.19.4, `package.json` ghi `22.x`); thư viện in cảnh báo theo phiên bản Node của máy, không do mã của mốc A; phiên này không build lại `main` để so.
- 2026-12-30 · Sau Task 5, soát chéo (một subagent Fable đọc diff của cả nhánh và thử làm hỏng mã): không thấy lỗi nào chạm tới dữ liệu đang có; phiếu "Bản ghi" và phần lưu của 13 loại cũ và của bữa kiểu cũ cho kết quả y như `main`. Nó chỉ ra những test vẫn xanh khi mã sai; đã siết trong commit `4a63a6b`: (a) A2 G6, C3, C10, C11: hai đầu và ký tự cuối của mẫu `^[a-z0-9_]{1,40}$`, tên dài đúng 40, ghi chú dài đúng 200, hai món của nhà khác nhau đứng cạnh nhau, và với món của nhà trong log phản ứng: khóa lạ, `own` không phải uuid, tên 41 ký tự; (b) A2 C21, C22 và một test mới "A2 C25, C26: the details go back as they are stored, spaces and all": `details` bị khóa được lưu lại đúng như đang lưu, kể cả khoảng trắng mà schema sẽ cắt. Chín kiểu làm hỏng mã chạy lại đều bị test bắt.
- 2026-12-30 · Task 4, sau soát chéo: `supabase/tests/020_weaning.test.sql` từ `plan(27)` thành `plan(32)`. 27 khẳng định của bảng Cases giữ nguyên chữ và thứ tự; 5 khẳng định mới nằm sau C53. Lý do: C50 và C51 có `where` và `returning` nên chính sách `select` đã chặn trước, chúng không chứng minh chính sách `update` và `delete`; C43 là người tạo sửa, C52 là chủ gia đình xóa, nên một chính sách "chủ hoặc người tạo" vẫn qua cả 27. Năm khẳng định mới: người ngoài `update` và `delete` không điều kiện không đụng được món nào (3 khẳng định); một thành viên sửa và xóa món do người khác thêm (2). Đã thử trên database local: nới từng chính sách thì đúng các khẳng định mới đỏ còn 27 khẳng định cũ vẫn xanh; sau đó `db:reset`, `Result: PASS`, 20 tệp, 284 khẳng định; `db:types` chạy lại không đổi `types.ts`; Supabase local đã tắt lại.
- 2026-12-30 · Task 1 và Task 2, sau soát chéo, một chỗ sửa mã (commit `4a63a6b`): luật không lặp coi cùng một `own` viết hoa và viết thường là hai món. `foodKey` trong `lib/rules/logDetails.ts` nay so `own` không kể hoa thường; A2 G6 và C11 có thêm dòng kiểm. Database luôn trả uuid chữ thường, nên lỗi này chưa thể gặp trong thực tế.
- 2026-12-30 · Chưa sửa, để người viết plan mốc B quyết: một log `solids` có khóa `items` nhưng không qua schema của bản này (21 món, một khóa lạ, nhóm lặp trong món của nhà, hay một dạng mà bản mới hơn ghi) thì `lockedDetails` trả `null`, đúng như Notes của Task 3 ("khác `null` chỉ khi `type` là `solids` và `mealDetails(details)` khác `null`"). Khi đó "Bản ghi" ghi "Bản ghi không hợp lệ" và vẽ bốn ô cũ; nếu người mở gõ một tên món rồi bấm "Lưu" thì `details` thành dạng cũ và danh sách món mất. Bữa như vậy hôm nay chưa thể có (chưa bản nào ghi bữa có món) và đó cũng là cách phiếu vốn xử mọi `details` hỏng. Soát chéo đề nghị khóa mọi `details` của `solids` có khóa `items`; đó là đổi hành vi so với plan và spec không định, nên phiên này không làm.
