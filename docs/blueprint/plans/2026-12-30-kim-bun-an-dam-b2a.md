# Kim Bun — Ăn dặm, plan B2a: phiếu biết bé đã ăn gì (hai truy vấn, tập ăn, nhãn "mới", `fresh`) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 1)

**Status:** implemented 2026-12-30

**Goal:** Sau plan này phiếu Ăn dặm đọc được các bữa bé đã ăn: dòng kết luận đủ năm trường hợp (trong 14 ngày đầu là "Đang tập ăn, chưa chấm thiếu."), món chưa ăn bao giờ có nhãn "mới", món hay dùng đứng trước, và bữa được lưu đánh dấu món mới (`fresh`). Khi không phiếu nào mở, app không tải danh sách cả đời.

**Architecture:** Hai truy vấn trong `lib/data/weaning.ts`. Một là danh sách mọi log `solids` và `reaction` của bé, khóa `["logs", bé, "weaning"]`, đọc từng trang 1000 dòng và phủ thêm các mục chưa gửi của máy. Hai là ngày của bữa đầu tiên, khóa `["first-solids", bé]`, một dòng, được làm mới ở mọi chỗ `["first-log", bé]` được làm mới. Chỉ `MealSheet` gọi chúng, và phiếu chỉ tồn tại ở pha `open`. Luật thuần trong `lib/rules/weaningHistory.ts` rút từ danh sách đó: mỗi món đã vào bao nhiêu bữa và lần đầu khi nào, phản ứng gần nhất của mỗi món, ngày bắt đầu tập ăn. `lib/rules/meal.ts` dùng sổ đó để xếp chip, gắn nhãn "mới" và đánh dấu `fresh`; `FoodChooser` nhận thêm một prop tùy chọn.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Supabase JS 2.118.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-b`, làm tiếp ngay sau plan B1 trên cùng nhánh.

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

- Tên mỗi test mới bắt đầu bằng `B2a G…` hoặc `B2a C…`.
- `U`, `CŨ`, `MỚI`, `P`, `LẠ`, `NOW`, `AT` và ba ngày sinh như ở plan B1. Một "log" trong các bảng là `{ id, baby_id: "b1", type, started_at, ended_at, details, note: null, created_by: "u1", created_at, updated_at }` với `ended_at` bằng `started_at`. Bốn log dùng nhiều lần:
  - `BỮA1`: `solids`, 2026-12-20T02:00:00.000Z, `{ items: [{ id: "chao" }, { id: "thit_lon" }], amount: "some" }`.
  - `BỮA2`: `solids`, 2026-12-28T02:00:00.000Z, `{ items: [{ id: "chao" }, { id: "bi_do" }], amount: "some" }`.
  - `PƯ1`: `reaction`, 2026-12-21T02:00:00.000Z, `{ foods: [{ id: "trung" }], signs: ["rash"] }`.
  - `PƯ2`: `reaction`, 2026-12-27T02:00:00.000Z, `{ foods: [{ id: "trung" }, { id: "sua_chua" }], signs: ["hives", "vomit"], note: "Sau 20 phút" }`.
- `BỮA3`: một log `solids` lúc 2026-12-29T02:00:00.000Z với `{ items: [{ id: "ngo" }], amount: "some" }`.
- Danh sách của R18 có thể chứa log của mọi loại: outbox đặt mỗi log vừa ghi vào mọi danh sách đang có dưới `["logs", bé]` (`lib/data/outbox.ts:58-76`). Mọi luật đọc danh sách đó phải tự lọc theo loại.
- Plan này chưa có món của nhà (plan B3): các hàng và `fresh` chỉ nói về món danh mục. "Bát gần đây" và món từng phản ứng trên phiếu là của plan B2b. Sáu ô ở Hôm nay, Nhật ký và "Bản ghi" là của plan B4.
- Plan này không đụng database và không chạy lệnh `supabase` nào. Không có bước trình duyệt: kiểm cuối nằm ở task cuối của plan B2b.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Hai truy vấn | App đọc được mọi log ăn dặm của bé và ngày của bữa đầu tiên; ngày đó được làm mới cùng lúc với `first-log` | R18, R28 (phần truy vấn); T32 (trừ phần trang Nhật ký) |
| 2 — Sổ món và tập ăn | Từ danh sách log, luật thuần cho biết mỗi món đã vào bao nhiêu bữa, lần đầu khi nào, phản ứng gần nhất, và ngày nào còn là tập ăn | §7.0; T16 (phần món đã thử và món từng phản ứng); T25 (phần ngày bắt đầu và 14 ngày) |
| 3 — Phiếu biết bé đã ăn gì | Mở phiếu: món hay dùng đứng trước, món chưa ăn có nhãn "mới", dòng kết luận đủ năm trường hợp; bữa lưu đánh dấu món mới | R33, R35, R114, R123; R34 (nhãn "mới"); R38 (`fresh`); T10, T11, T13; T19 (phần không gọi R18 khi không phiếu nào mở) |
| Not in this plan |  | R36, R37, phần món từng phản ứng của R34, T12, kiểm cuối và T22: plan B2b. R17, R39, R40, R111, R115, R120 và phần món của nhà của R33, R38: plan B3. R30, R31, R42–R45, R121, T15, phần trang Nhật ký của T32, phần trang Hôm nay có thẻ của T19, phần chín nhóm dễ dị ứng của T16 (R50, R51): plan B4. Mọi R, T, M còn lại: mốc C–F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R28 không nêu `staleTime` của truy vấn bữa đầu tiên | 10 phút, như `useFirstLogAt` | Hai truy vấn được làm mới ở cùng các chỗ | gap filled — assistant |
| R18 không nêu khi nào danh sách cả đời được đọc lại | `useWeaningLogs` không đặt `staleTime`: mỗi lần phiếu mở, bản đã lưu hiện ngay và danh sách được đọc lại ở nền | Nhãn "mới" và `fresh` phải thấy bữa ghi từ máy khác; vài trang 1000 dòng là rẻ | gap filled — assistant |
| R35: "ngày của bữa (theo giờ đang chọn)", không nói khi giờ đang chọn không hợp lệ | Khi "Giờ khác" đang trống hoặc sai, phiếu chấm theo lúc hiện tại | "Lưu" sẽ từ chối giờ đó; dòng kết luận không nên biến mất vì vậy | gap filled — assistant |

## Contracts with Other Plans

**Consumes, từ plan B1:**

- `lib/rules/logDetails.ts`: `foodKey`, `mealDetails`, `detailsSchemas.reaction`.
- `lib/rules/meal.ts`: `mealGroups`, `mealVerdict`, `type FoodChoice`, `catalogueChoices`, `choiceRows`, `type MealAmount`, `buildMeal`.
- `components/weaning/FoodChooser.tsx`: `FoodChooser` với các prop `rows`, `selected`, `onToggle`, `present`, `verdict`.
- `components/weaning/MealSheet.tsx`: `MealSheet` với các prop `babyId`, `userId`, `onSaved`, `onClose`.

**Produces, cho plan B2b, B3, B4 và các mốc C–E:**

- `lib/data/weaning.ts`: `weaningLogsKey`, `firstSolidsKey`, `fetchWeaningLogs`, `fetchFirstSolidsAt`, `useWeaningLogs(babyId, enabled)`, `useFirstSolidsAt(babyId, enabled)`.
- `lib/rules/weaningHistory.ts`: `type FoodHistory`, `foodHistory`, `type LatestReaction`, `latestReactions`, `solidsTimes`, `learningStart`, `isLearningDay`.
- `lib/rules/meal.ts`: `orderedRows`, `newKeys`, `buildMeal` với trường `history`.
- `FoodChooser` nhận thêm prop tùy chọn `newKeys`. Chữ ký của `MealSheet` không đổi.
- `components/weaning/mealsheet.test.tsx` có seam `@/lib/data/weaning` (hai hàm trả `state.logs`, `state.first`).

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Hai truy vấn

**Files:**

- Create: `lib/data/weaning.ts`
- Modify: `lib/data/outbox.ts` (`REFRESH_AFTER_FLUSH`, dòng 334–341), `lib/data/realtime.ts` (`listenToLogs`, dòng 14–17)
- Test: `lib/data/weaning.test.ts`, `lib/data/outboxEpisodesQueue.test.ts`, `lib/data/realtime.test.ts`, `lib/data/restoredCache.test.ts`

**Interfaces:**

- Consumes: `logsKey`, `withPending` (`lib/data/outbox.ts:173-187`), `supabase()` (`lib/supabase/client.ts`), `type LogRow`.
- Produces:

```ts
// lib/data/weaning.ts ("use client")
export const weaningLogsKey: (babyId: string) => readonly ["logs", string, "weaning"];
export const firstSolidsKey: (babyId: string) => readonly ["first-solids", string];
// Every solids and reaction log of the baby, read 1000 rows at a time, with the unsent ones of this device.
export function fetchWeaningLogs(babyId: string): Promise<LogRow[]>;
// started_at of the baby's earliest solids log, or null when there is none.
export function fetchFirstSolidsAt(babyId: string): Promise<string | null>;
export function useWeaningLogs(babyId: string, enabled: boolean): UseQueryResult<LogRow[]>;
export function useFirstSolidsAt(babyId: string, enabled: boolean): UseQueryResult<string | null>;
```

**Test seams:** như `lib/data/logsRange.test.ts:9-44`: Supabase thay bằng một chuỗi gọi giả ghi lại `[bảng, tên hàm, ...đối số]` và trả lời từ một hàng đợi các trang (thêm `in` và `limit` vào danh sách tên hàm của nó); `@tanstack/react-query` thay sao cho mỗi hook trả lại các tùy chọn của nó; `./outbox` thay sao cho `withPending` là hàm theo dõi trả lại các dòng nó nhận.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | mã như hiện tại; một bộ nhớ đệm đã lưu có truy vấn khóa `["logs", "b1", "weaning"]` giữ một mảng hai log | `tidyRestored` | truy vấn đó còn nguyên, dữ liệu không đổi | R18, A4 (danh sách sống qua lần mở app sau) |
| C1 | hàng đợi có một trang 2 dòng | `fetchWeaningLogs("b1")` | các lời gọi theo thứ tự: `select("*")`, `eq("baby_id", "b1")`, `in("type", ["solids", "reaction"])`, `order("started_at", { ascending: true })`, `order("id")`, `range(0, 999)`; trả 2 dòng đó | R18 |
| C2 | trang một có đúng 1000 dòng, trang hai có 3 dòng | `fetchWeaningLogs("b1")` | hai lượt đọc, `range(0, 999)` rồi `range(1000, 1999)`; trả 1003 dòng | R18 |
| C3 | trang một có 1000 dòng, trang hai trả lỗi `E` | `fetchWeaningLogs("b1")` | lời hứa bị từ chối bằng đúng `E` | R18 |
| C4 | một trang 1 dòng | `fetchWeaningLogs("b1")` | `withPending` được gọi với "b1", các dòng đã đọc và một hàm lọc; hàm lọc trả `true` cho dòng có `type` "solids" và "reaction", `false` cho "bottle" và "water" | R18; D31 (bữa ghi lúc mất mạng có ngay) |
| C5 | hàng đợi lần lượt trả `[{ started_at: "2026-12-20T02:00:00.000Z" }]`, `[]`, rồi lỗi `E` | `fetchFirstSolidsAt("b1")` ba lần | lần một: các lời gọi `select("started_at")`, `eq("baby_id", "b1")`, `eq("type", "solids")`, `order("started_at", { ascending: true })`, `limit(1)`, và trả "2026-12-20T02:00:00.000Z"; lần hai trả `null`; lần ba bị từ chối bằng `E` | R28 |
| C6 | — | `useWeaningLogs("b1", true)`; `useWeaningLogs("b1", false)` | `queryKey` là `["logs", "b1", "weaning"]`; `enabled` lần lượt `true`, `false`; gọi `queryFn` thì Supabase giả nhận các lời gọi của C1 | R18 |
| C7 | — | `useFirstSolidsAt("b1", true)`; `useFirstSolidsAt("b1", false)` | `queryKey` là `["first-solids", "b1"]`; `enabled` lần lượt `true`, `false`; `staleTime` là 600000 | R28; T32 |
| C8 | — | `REFRESH_AFTER_FLUSH` | phần tử đầu của từng khóa, theo thứ tự: "logs", "first-log", "first-solids", "vaccine-doses", "growth", "milestones", "illness-episodes" | R28; T32 |
| C9 | `listenToLogs(queryClient, "b1")` đang nghe (cách dựng của `lib/data/realtime.test.ts:60-69`) | một INSERT của máy khác | `invalidateQueries` được gọi cho ba khóa có phần tử đầu "logs", "first-log", "first-solids", theo thứ tự đó; khóa thứ ba là `["first-solids", "b1"]` | R28; T32 |

Hai kỳ vọng có sẵn đổi theo: danh sách ở `lib/data/outboxEpisodesQueue.test.ts:116-123` thêm "first-solids" sau "first-log" (đó là C8; thêm ", B2a C8" vào cuối tên test); `BOTH` ở `lib/data/realtime.test.ts:69` thành `["logs", "first-log", "first-solids"]`, nên bốn test có sẵn của tệp đó cùng chứng minh C9, và một test mới kiểm khóa thứ ba.

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/data/weaning.test.ts lib/data/outboxEpisodesQueue.test.ts lib/data/realtime.test.ts lib/data/restoredCache.test.ts`
Expected: G1 xanh; C1–C9 đỏ (`weaning.test.ts` đỏ vì chưa có module; C8 và các test dùng `BOTH` đỏ vì chưa có "first-solids"); các test có sẵn khác vẫn xanh.

- [x] **Step 2: Viết `lib/data/weaning.ts`, thêm khóa vào hai chỗ làm mới**

Notes:

- `fetchWeaningLogs` theo vòng lặp của `fetchLogsBetween` (`lib/data/logs.ts:261-288`), trang 1000 dòng; hằng số trang ở đó là riêng của tệp, nên tệp mới có hằng số của nó.
- `fetchFirstSolidsAt` theo `fetchFirstLogAt` (`lib/data/logs.ts:66-75`). Không phủ outbox: bữa chưa gửi được tính ở chỗ dùng (spec §7.0, Task 2).
- `useWeaningLogs` không đặt `staleTime`. Danh sách nằm dưới `["logs", bé]` nên một lần ghi vào ngay trong nó (`lib/data/outbox.ts:58-76`) và một lần gửi làm mới nó (D31).
- `lib/data/restoredCache.ts:41-49` giữ nguyên một khóa dưới "logs" có phần tử thứ ba là "weaning": không sửa gì ở đó (G1 canh việc này).
- Ràng buộc dễ vỡ ở task này: trang Hôm nay, Nhật ký và Chiều cao không dùng danh sách cả đời. Task này chỉ thêm hai hook; chưa nơi nào gọi chúng.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Sổ món và tập ăn

**Files:**

- Create: `lib/rules/weaningHistory.ts`
- Test: `lib/rules/weaningHistory.test.ts`

**Interfaces:**

- Consumes: `type LogLike` (`lib/rules/describeLog.ts:13`), `mealDetails`, `detailsSchemas.reaction`, `foodKey`, `vnDateString` (`lib/rules/time.ts:18`), `addDays` (`lib/rules/days.ts:24`).
- Produces:

```ts
// lib/rules/weaningHistory.ts: every function reads a list that may hold logs of any type.
export type FoodHistory = { meals: number; firstAt: string };
// By foodKey: how many meals with foods had the food, and when the first of them started.
export function foodHistory(logs: readonly LogLike[]): Map<string, FoodHistory>;
export type LatestReaction = { at: string; signs: string[]; note?: string };
// By foodKey: the latest reaction log that names the food.
export function latestReactions(logs: readonly LogLike[]): Map<string, LatestReaction>;
// started_at of every solids log, typed by hand or with foods.
export function solidsTimes(logs: readonly LogLike[]): string[];
// The Vietnam day ("YYYY-MM-DD") the 14 learning days start on, or null when it is not known (spec §7.0).
// firstSolidsAt: what the first-solids query answered; undefined while it has no answer.
export function learningStart(firstSolidsAt: string | null | undefined, inHand: readonly string[]): string | null;
// Whether `day` is one of the 14 days that start on `start`.
export function isLearningDay(day: string, start: string): boolean;
```

**Test seams:** luật thuần gọi thẳng.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | danh sách `[BỮA2, BỮA1]` (mới trước), rồi `[BỮA1, BỮA2]` | `foodHistory` | cả hai lần, đúng ba khóa: "id chao" là `{ meals: 2, firstAt: "2026-12-20T02:00:00.000Z" }`; "id thit_lon" là `{ meals: 1, firstAt: "2026-12-20T02:00:00.000Z" }`; "id bi_do" là `{ meals: 1, firstAt: "2026-12-28T02:00:00.000Z" }` | §7.0 (món đã thử); R54 (lần đầu, số lần); T16 |
| C2 | danh sách của C1 thêm: một bữa kiểu cũ (`CŨ`), một log `bottle`, `PƯ1`, và một log `solids` có `details` là `LẠ` | `foodHistory` | kết quả y như C1 | §7.0; Non-Goals (bữa kiểu cũ không vào sổ); R124 |
| C3 | một bữa có món của nhà `{ own: U, name: "Bột gói", groups: ["starch"], allergens: [] }` | `foodHistory` | có khóa "own " cộng `U` viết thường, với `meals` là 1 | §7.0 |
| C4 | danh sách `[PƯ2, PƯ1]` | `latestReactions` | đúng hai khóa: "id trung" và "id sua_chua", cả hai là `{ at: "2026-12-27T02:00:00.000Z", signs: ["hives", "vomit"], note: "Sau 20 phút" }` | §7.0 (món từng phản ứng); R37 |
| C5 | danh sách `[PƯ1, PƯ2]` (cũ trước) | `latestReactions` | y như C4 | R37 (log gần nhất, không phụ thuộc thứ tự) |
| C6 | danh sách có `BỮA1`, một log `bottle`, và một log `reaction` có `details` là `{ foods: [] }` | `latestReactions` | Map rỗng | R126 |
| C7 | danh sách có `BỮA1`, một bữa kiểu cũ lúc 2026-12-22T02:00:00.000Z, `PƯ1`, một log `bottle` | `solidsTimes` | đúng hai giờ: của `BỮA1` và của bữa kiểu cũ | §7.0 (bữa: cả hai dạng) |
| C8 | `firstSolidsAt` là `undefined`; `inHand` có một giờ | `learningStart` | `null` | §7.0; R114 |
| C9 | `firstSolidsAt` là `null`; `inHand` rỗng | `learningStart` | `null` | §7.0 |
| C10 | `firstSolidsAt` là `null`; `inHand` là `["2026-12-30T02:00:00.000Z"]` | `learningStart` | "2026-12-30" | §7.0 (bữa đang ghi trên phiếu); M2 |
| C11 | `firstSolidsAt` là "2026-12-20T02:00:00.000Z"; `inHand` rỗng, rồi `["2026-12-25T02:00:00.000Z"]` | `learningStart` | "2026-12-20" cả hai | §7.0 |
| C12 | `firstSolidsAt` là "2026-12-20T02:00:00.000Z"; `inHand` là `["2026-12-18T23:30:00.000Z"]` (06:30 ngày 19 giờ Việt Nam) | `learningStart` | "2026-12-19" | §7.0 (bữa trong tay sớm hơn); T25 |
| C13 | `firstSolidsAt` là "2026-12-19T17:30:00.000Z" (00:30 ngày 20 giờ Việt Nam); `inHand` rỗng | `learningStart` | "2026-12-20" | §7.0 (ngày theo giờ Việt Nam) |
| C14 | `start` là "2026-12-20" | `isLearningDay` với "2026-12-20", "2027-01-02", "2027-01-03", "2026-12-19" | `true`, `true`, `false`, `false` | §7.0; D15; T25 (ngày thứ 14 còn, ngày thứ 15 hết) |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/weaningHistory.test.ts`
Expected: đỏ cả tệp (chưa có module).

- [x] **Step 2: Viết `lib/rules/weaningHistory.ts`**

Notes:

- Chỉ một log `solids` mà `mealDetails` nhận mới vào `foodHistory`; chỉ một log `reaction` mà schema nhận mới vào `latestReactions`. Mọi log khác bị bỏ qua, không lỗi.
- Khóa của Map là `foodKey`, nên món danh mục và món của nhà không bao giờ trùng khóa.
- So ngày bằng `vnDateString`; ngày thứ 14 là `addDays(start, 13)`.
- `learningStart`: `undefined` là "truy vấn chưa trả lời" và luôn cho `null`, kể cả khi `inHand` có bữa; chỉ khi truy vấn đã trả lời (một giờ, hoặc `null`) thì mới lấy ngày sớm nhất giữa nó và `inHand`.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Phiếu biết bé đã ăn gì

**Files:**

- Modify: `lib/rules/meal.ts`, `components/weaning/FoodChooser.tsx`, `components/weaning/MealSheet.tsx`
- Test: `lib/rules/meal.test.ts`, `components/weaning/foodchooser.test.tsx`, `components/weaning/mealsheet.test.tsx`, `components/actions/quickactionsweaning.test.tsx`

**Interfaces:**

- Consumes: Task 1 `useWeaningLogs`, `useFirstSolidsAt`; Task 2 `foodHistory`, `solidsTimes`, `learningStart`, `isLearningDay`; B1 `catalogueChoices`, `mealVerdict`, `buildMeal`.
- Produces:

```ts
// lib/rules/meal.ts
// The rows of the chooser in the order of R33: foods the baby has had come first, most meals first. A null history keeps the order given.
export function orderedRows(history: ReadonlyMap<string, FoodHistory> | null, choices: readonly FoodChoice[]): Record<FoodGroup, FoodChoice[]>;
// Keys of the foods no meal with foods has had; empty while the history is not loaded.
export function newKeys(history: ReadonlyMap<string, FoodHistory> | null, choices: readonly FoodChoice[]): Set<string>;
// buildMeal takes one more field. A chosen food the history does not have is saved with fresh: true; without a history no food is.
export function buildMeal(input: { selected: readonly string[]; choices: readonly FoodChoice[]; amount: MealAmount; history?: ReadonlyMap<string, FoodHistory> | null }): MealDetails | null;

// components/weaning/FoodChooser.tsx: one more prop, optional.
newKeys?: ReadonlySet<string>; // the chips that carry the tag "mới"
```

**Test seams:** luật thuần gọi thẳng. `mealsheet.test.tsx` thêm một seam vào cách dựng của plan B1: `@/lib/data/weaning` thay bằng hai hàm ghi lại đối số và trả `state.logs`, `state.first`; mặc định cả hai là `{ data: undefined }`, nên các test của B1 giữ nguyên ý nghĩa (danh sách chưa tải). Ngày của "Giờ khác" đổi bằng `onPick` của `DayLine` trong `TimeChips`, tìm theo cách `typeTime()` của `components/home/quickentrytime.test.tsx:56-60` tìm `ClockInput`. Dòng canh gác G1 nằm trong tệp mới `components/actions/quickactionsweaning.test.tsx`: `@/lib/data/weaning` thay bằng hai hàm theo dõi, `QuickActionsProvider` vẽ trong `QueryClientProvider` và `ToastProvider` như `components/actions/quickactions.test.tsx:47-62`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `QuickActionsProvider` không có phiếu nào mở | vẽ | `useWeaningLogs` và `useFirstSolidsAt` không được gọi lần nào | §5.1 (không dùng danh sách cả đời ngoài phiếu); T19. Canh cách làm lười: gọi hai truy vấn trong provider để dùng chung |
| G2 | `selected` là "id chao" và "id thit_lon"; `amount` "some"; không đưa `history`, rồi `history` là `null` | `buildMeal` | `items` là `[{ id: "chao" }, { id: "thit_lon" }]` cả hai lần | R38, R123; T13 (danh sách chưa tải thì không món nào mang `fresh`) |
| G3 | `MealSheet`: `state.logs.data` là `[BỮA1, BỮA2]`; `state.first.data` là `undefined`; chọn "id chao" | vẽ lại | không có `<p` kết luận nào | R114; T11 |
| G4 | `MealSheet`: danh sách chưa tải; chọn "id chao" và "id thit_bo" | bấm "Lưu" | `mutate` nhận `details.items` là `[{ id: "chao" }, { id: "thit_bo" }]` | R38, R123; T13 |
| C1 | `history` là `null` | `orderedRows(null, catalogueChoices())`; `newKeys(null, catalogueChoices())` | bằng `choiceRows(catalogueChoices())`; tập rỗng | R123; T10 |
| C2 | `history` có "id chao" 3 bữa, "id ngo" 3 bữa, "id khoai_lang" 1 bữa, "id thit_bo" 2 bữa | `orderedRows` | hàng `starch`: Cháo, Ngô, Khoai lang, rồi Bột gạo, Cơm nát, Khoai tây, "Bún, phở", "Mì, nui", Bánh mì, Yến mạch; hàng `protein` bắt đầu bằng Thịt bò, Thịt lợn, Thịt gà; hàng `veg` và `fat` như danh mục | R33; T10 |
| C3 | như C2 | `newKeys` | 45 khóa; không có "id chao", "id ngo", "id khoai_lang", "id thit_bo" | R34; T10 |
| C4 | `history` có "id chao"; `selected` là "id chao" và "id thit_lon"; `amount` "some" | `buildMeal` với `history` | `{ items: [{ id: "chao" }, { id: "thit_lon", fresh: true }], amount: "some" }` | R38, R11; T13 |
| C5 | `history` là một Map rỗng (đã tải, chưa có bữa nào); chọn "id chao" | `buildMeal` | `items` là `[{ id: "chao", fresh: true }]` | R38 (bữa đầu tiên) |
| C6 | `FoodChooser` với `newKeys` có "id ngo"; rồi thêm "id ngo" vào `selected` | vẽ | nút "Ngô" có chữ "Ngô" rồi một `<span` ghi "mới"; nút "Cháo" không có `<span` nào; khi đang chọn, nút ghi "✓ Ngô" và vẫn có "mới" | R34; T10 |
| C7 | `MealSheet` với `babyId` "b1" | vẽ | `useWeaningLogs` và `useFirstSolidsAt` đều được gọi với ("b1", `true`) | R18, R28 |
| C8 | danh sách và bữa đầu tiên đều chưa tải; chọn "id chao", "id thit_lon" | vẽ lại | `FoodChooser` nhận `rows` theo thứ tự danh mục, `newKeys` là một tập rỗng (prop có mặt), `verdict.kind` "unknown" | R114, R123; T10, T11 |
| C9 | `state.logs.data` là `[BỮA1, BỮA2, BỮA3]`; `state.first.data` là "2026-12-01T02:00:00.000Z"; chọn "id chao", "id thit_lon", "id bi_do" | vẽ lại | có `<p` ghi "Thiếu chất béo." với `text-warn`; hàng Tinh bột bắt đầu bằng Cháo, Ngô, Bột gạo; nút "Bột gạo" có "mới", nút "Cháo" và nút "Ngô" không có | R33, R34, R35; T10, T11 |
| C10 | như C9 nhưng `state.first.data` là "2026-12-20T02:00:00.000Z" (`NOW` là ngày thứ 11) | vẽ lại | "Đang tập ăn, chưa chấm thiếu." với `text-muted` | R35; D15; T11 |
| C11 | `state.logs.data` là `[]`; `state.first.data` là `null`; chọn "id chao" | vẽ lại | "Đang tập ăn, chưa chấm thiếu." | R35; §7.0; M2 |
| C12 | `state.first.data` là `null`; `state.logs.data` có một bữa lúc 2026-12-10T02:00:00.000Z; chọn "id chao" | vẽ lại | "Thiếu đạm, rau quả và chất béo." (ngày bắt đầu là 10/12, `NOW` là ngày thứ 21) | §7.0 (bữa trong tay); R35; T25 |
| C13 | `state.logs.data` là `[]`; `state.first.data` là "2026-12-10T02:00:00.000Z"; chọn "id chao"; rồi chọn "Giờ khác" và đổi ngày thành 2026-12-22 | vẽ lại trước và sau khi đổi ngày | trước: "Thiếu đạm, rau quả và chất béo."; sau: "Đang tập ăn, chưa chấm thiếu." | R35 (ngày của bữa theo giờ đang chọn) |
| C14 | `state.logs.data` là `[BỮA1, BỮA2]`; chọn "id chao" và "id thit_bo" | bấm "Lưu" | `mutate` nhận `details.items` là `[{ id: "chao" }, { id: "thit_bo", fresh: true }]` | R38; T13 |
| C15 | `state.logs.data` là `[BỮA1, BỮA2, BỮA3]` thêm một log `bottle` và một bữa kiểu cũ; `state.first.data` như C9 | vẽ | không lỗi; `rows` và `newKeys` y như ở C9 | D31 (danh sách nhận log mọi loại) |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/meal.test.ts components/weaning components/actions/quickactionsweaning.test.tsx`
Expected: G1–G4 xanh; C1–C15 đỏ; mọi test của plan B1 trong các tệp đó vẫn xanh.

- [x] **Step 2: Cho luật và phiếu dùng sổ món**

Notes:

- `orderedRows`: sắp ổn định theo số bữa giảm dần; món chưa có trong sổ coi là 0 bữa, nên chúng giữ thứ tự danh mục và đứng sau.
- Trong `MealSheet`: `history` là `foodHistory(danh sách)` khi danh sách đã tải, không thì `null`. Giờ để chấm là `timeChipToDate(chip, now, custom.text)`; khi nó không hợp lệ thì dùng `now`. Ngày bắt đầu là `learningStart(first.data, [...solidsTimes(danh sách), giờ đó])`; `learning` là `null` khi ngày bắt đầu là `null`, không thì `isLearningDay(vnDateString(giờ đó), ngày bắt đầu)`.
- `first.data` là `undefined` cả khi đang tải lẫn khi lỗi mà chưa có dữ liệu: cả hai là "chưa biết" (R114).
- Nhãn "mới" là chữ, đứng sau tên trong nút, cùng màu chữ của nút (không dùng độ mờ: chữ phải đạt 4,5:1).
- `FoodChooser` vẫn không giữ state, không gọi hook.
- Tính `history`, `rows` và `newKeys` trong `useMemo` theo `logs.data`: với danh sách vài nghìn dòng, tính lại ở mỗi lần bấm chip sẽ vượt 16 ms (T22, đo ở plan B2b). Test không thấy được việc này; `learning` thì tính lại mỗi lần vẽ.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

## Execution Log

- 2026-12-30 · Task 3, nhãn "mới": Notes ghi nhãn là chữ, cùng màu chữ của nút, không dùng độ mờ. Bản vẽ (khung "1A · Chọn nguyên liệu theo nhóm") lại vẽ nhãn là một viên nhỏ nền `accent-tint`, chữ `accent-text`. Spec (R34) chỉ nói "nhãn nhỏ", nên dựng theo Notes: viên nhỏ 11/14 đậm có viền `border-current`, chữ và viền lấy đúng màu chữ của chip ở cả hai trạng thái, không có nền riêng. Giữa tên món và nhãn có một dấu cách để trình đọc màn hình đọc "Ngô mới", không dính chữ. Chỗ khác bản vẽ này nêu ở báo cáo để người dùng chọn.
- 2026-12-30 · Task 3, `FoodChooser` và `MealSheet`: cùng lần mở bản vẽ (hai khung "1A"), sửa vài lớp của phần đã dựng ở plan B1 mà plan và spec không ghi: bốn ô nhóm bo `rounded-full`, ô thiếu thêm `font-medium`, dòng kết luận thêm `px-1`, khoảng cách trong khối kết luận và trong mỗi hàng nhóm là `gap-1.5`, chip là `inline-flex items-center`, và các khối của phiếu cách nhau `gap-4`. Giữ theo spec và Cases ở chỗ bản vẽ khác: ô cao đúng `h-8`, viền đứt màu `muted` đủ đậm, dấu "✓" là chữ. Không dòng Cases nào của B1 hay B2a đổi kết quả.
- 2026-12-30 · Sau kiểm cuối (plan B2b, Task 3), soát chéo chỉ ra hai dòng của bảng Spec Deviations ở plan này chưa lường tới bản lưu cũ trong bộ nhớ đệm: `useWeaningLogs` không có `staleTime` (bản đã lưu hiện ngay và được dùng để gắn `fresh` trong lúc đọc lại) và `useFirstSolidsAt` giữ 10 phút (bản cũ được dùng để chấm trong lúc đọc lại). Mã của plan này vẫn đúng như plan viết; chi tiết, kịch bản và ba điểm chưa sửa nằm ở Execution Log của plan B2b, và hai test ghim thêm cho Task 3 nằm ở commit `da0101f`.
