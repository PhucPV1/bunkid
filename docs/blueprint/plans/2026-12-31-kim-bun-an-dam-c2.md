# Kim Bun — Ăn dặm, plan C2: Lớn lên, "Cần chú ý", Chiều cao, thẻ Dinh dưỡng, kiểm cuối mốc C Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, trên máy đang ở pha `open`: Lớn lên có thẻ "Ăn dặm" với ba con số của tuần và giai đoạn của bé; "Cần chú ý" nhắc khi ba ngày ăn gần nhất không có thịt, cá, trứng; trang Chiều cao có thêm hai thói quen "Thịt, cá, trứng" và "Đủ 4 nhóm" cạnh giấc ngủ và vitamin D. Ở mọi pha, thẻ Dinh dưỡng ghi số bữa theo Bộ Y tế. Cuối plan, cả mốc C được build và đi thử trên trình duyệt.

**Architecture:** Mọi con số đã có từ plan C1: `weaningToday` và `weaningWeek` đọc danh sách 14 ngày mà Lớn lên và Chiều cao đang tải sẵn, với ngày bắt đầu tập ăn từ `useLearningFrom`. Plan này chỉ đưa chúng vào ba chỗ có sẵn: một thẻ mới giữa thẻ Tăng trưởng và bốn ô; một nguồn nữa cho `attentionItems`; hai dòng nữa cho `HabitsCard`. Danh sách cả đời của R18 chỉ có thẻ ở Lớn lên đọc, cho ô "Đã thử". Thẻ Dinh dưỡng chỉ đổi tệp nội dung.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-c`, làm tiếp ngay sau plan C1 trên cùng nhánh. Nhánh chưa gộp vào `main`, chưa đẩy.

**Các plan của mốc C** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh, lên `main` cùng một lần):

| Plan | Nội dung | File |
| --- | --- | --- |
| Plan C1 | Trang `/an-dam` ở pha `open`; thẻ "Ăn dặm hôm nay" ở trang đó và ở Hôm nay; bảng 7 ngày | `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c1.md` |
| Plan C2 | Thẻ Ăn dặm ở Lớn lên; dòng "Cần chú ý"; hai thói quen ở Chiều cao; hai câu của thẻ Dinh dưỡng; kiểm cuối của cả mốc C | `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2.md`, trang fixture ở `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2-fixture.tsx.txt` |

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

- Tên mỗi test mới bắt đầu bằng `C2/G…` hoặc `C2/C…`, ví dụ `C2/C7: …`. Số dòng chạy liền qua cả plan: G1–G3, C1–C31.
- Dữ liệu dùng chung của các bảng Cases:
  - Hai tệp `components/health/health.test.tsx` và `components/height/heightscreen.test.tsx` đặt đồng hồ ở 12:00 thứ Sáu 20/11/2026 giờ Việt Nam. Ở mọi dòng về hai màn đó "ngày 0" là 20/11 và "ngày −1" là 19/11.
  - "Bữa [a, b]", `BÁT_ĐỦ`, "bữa kiểu cũ" và `TUẦN` như ở plan C1, tính theo "ngày 0" của tệp test. Với `TUẦN` và một ngày bắt đầu tập ăn đủ xa thì `c` là 5, `a` là 3, `b` là 3, và bé đã thử 8 món.
  - `TỪ_LÂU` là "2026-10-01T02:00:00.000Z": câu trả lời của `useFirstSolidsAt` khiến không ngày nào của `TUẦN` thuộc tập ăn.
  - `W("xxo..ox")` là một `WeaningWeek` dựng tay từ bảy ký tự, ngày cũ nhất đứng trước: `x` là ngày tính có thịt cá trứng, `o` là ngày tính không có, `.` là ngày không tính. `counted` và `animal` đếm theo đó; `full` là số cho riêng, mặc định 0.
  - Ngày sinh dùng ở hai màn: "2026-05-01" (203 ngày tuổi lúc đó, giai đoạn 6–8 tháng), "2026-08-01" (111 ngày, giai đoạn "Trước 6 tháng"), "2024-11-20" (730 ngày, không giai đoạn nào).
- Hai màn lấy pha từ `useQuickActions().weaningOpen`, không từ ngày sinh: test đặt pha bằng seam của `@/components/actions/QuickActions`.
- Các lớp ghi trong Notes lấy từ bản vẽ (khung "Lớn lên: thêm thẻ Ăn dặm" và "Chiều cao: thêm hai thói quen"), đã đổi `#b0520c` thành token `cat-solids`. Viết mỗi lớp thành chuỗi nguyên trong mã.
- Plan này không đụng database, không chạy lệnh `supabase` nào và không đọc tệp `.env*` nào.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Thẻ Ăn dặm ở Lớn lên | Ở pha `open`, Lớn lên có thẻ "Ăn dặm" nói hôm nay mấy bữa, tuần này đủ nhóm mấy ngày, đã thử bao nhiêu món và bé ở giai đoạn nào; bấm thì mở trang Ăn dặm | R84; phần thẻ này của R18, R28, R114, R118, R119, R123, R129; T24 (pha `open` và `closed`) |
| 2 — Dòng "Cần chú ý" | Lớn lên nhắc khi ba ngày ăn gần nhất không có thịt, cá, trứng, và dẫn tới trang Ăn dặm | R95; T28 |
| 3 — Hai thói quen ở Chiều cao | Trang Chiều cao có "Thịt, cá, trứng" và "Đủ 4 nhóm" sau Vitamin D | R94; phần hai hàng này của R109, R114; T27 (hai hàng, trang không gọi R18), T29 (phần Chiều cao) |
| 4 — Số bữa của thẻ Dinh dưỡng | Thẻ Dinh dưỡng và hộp "Giai đoạn kế" ghi số bữa theo Bộ Y tế, và nêu nguồn đó | R125; T7 (hai câu của R125), T27 (thẻ Dinh dưỡng) |
| 5 — Kiểm cuối mốc C | Kiểu sạch, mọi test xanh, build thoát 0; đi thử bốn màn trên trang fixture, ở cả hai bề rộng điện thoại | §5.4 |
| Not in this plan |  | Trang `/an-dam`, thẻ "Ăn dặm hôm nay", bảng tuần: plan C1. R85, phần `preview` của T24, R75–R78: mốc D. R41, R50–R61: mốc E. T20, T30: mốc F. M5: người dùng, sau khi mốc C lên `main`. Mọi R, T, M còn lại: mốc A, B (đã dựng) hoặc D–F |

## Đối chiếu nguồn của hai câu trong R125 (R24, T7)

Đối chiếu ngày 2026-12-31 trên bản chữ của tệp PDF "Hướng dẫn ăn bổ sung cho trẻ em từ 6 tháng tuổi đến 23 tháng tuổi" (Quyết định 318/QĐ-BYT, 30/1/2026), tải ngày 2026-12-30 với sự đồng ý của người dùng; lần này không tải lại. Cột "Nguồn nói gì" là lời tóm lại.

| # | Câu mới | Nguồn nói gì | Mục | Kết quả |
| --- | --- | --- | --- | --- |
| 1 | "Tăng dần độ đặc và số bữa: 1 bữa lúc 6 tháng, 2 bữa lúc 7–8 tháng, 3 bữa lúc 9–11 tháng." | Tăng dần số bữa theo tuổi: 1 bữa lúc 6 tháng, 2 bữa lúc 7–8 tháng, 3 bữa lúc 9–11 tháng (có thể thêm 1 bữa phụ). Số bữa, lượng và độ đặc hợp lứa tuổi, tăng dần theo sự phát triển của trẻ | 3.2.2; phần II, mục 1 | Khớp |
| 2 | "Ăn 3 bữa chính và 2 bữa phụ mỗi ngày." | 12–23 tháng: 3 bữa mỗi ngày, thêm 2 bữa phụ | 3.2.2 | Khớp |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R84 không nói thẻ ra sao khi danh sách 14 ngày chưa tải | Thẻ vẫn có tranh, tên, mũi tên và dòng giai đoạn; không có dòng phụ; hai ô đầu ghi "—"; ô "Đã thử" theo danh sách của R18 | Thẻ Tăng trưởng và bốn ô bên cạnh cũng đã ở đó trong lúc dữ liệu của chúng đang tải. Hàng đầu cao theo tranh 44 px nên trang không nhích khi dòng phụ tới | gap filled — assistant |
| R84: dòng cuối là "Giai đoạn {title}: {summary}." | Đúng chữ đó ở mọi tuổi: lúc chủ nhà xem thử trước 6 tháng, dòng ghi "Giai đoạn Trước 6 tháng: Bú mẹ hoặc sữa công thức, chưa ăn dặm." | Theo đúng mẫu của spec; chỉ máy đang bật xem thử thấy câu này | gap filled — assistant |
| R94, R95 không nói gì khi danh sách 14 ngày chưa tải | Như hôm nay: thẻ "Thói quen 7 ngày qua" chưa hiện, và "Cần chú ý" không có dòng nào từ danh sách đó | Hai hàng mới và dòng mới đi cùng dữ liệu của các hàng có sẵn | gap filled — assistant |
| R125: `reviewedAt` là ngày đối chiếu lại hai câu | "2026-12-31", ngày của bảng đối chiếu ở trên, không phải ngày dựng | Đó là ngày hai câu được so với nguồn | assistant |
| T20: đo trên trang fixture ở 375 và 390 px, 7 theme | Bước đi thử đo chữ bị cắt ở hai bề rộng cho bốn màn của mốc C, trong theme đang dùng, và nhìn thêm theme Ban đêm. Cả 7 theme là việc của mốc F | Bắt lỗi bố cục sớm; mốc F đo lại tất cả một lần | assistant |
| §5.4: trạng thái cần dữ liệu giả thì dùng trang fixture | Bản build của bước đi thử trỏ Supabase tới một địa chỉ không ai nghe, như ở plan B3 và B4b | Không yêu cầu nào được tới database thật | assistant |

## Contracts with Other Plans

**Consumes, từ plan C1:**

- `lib/rules/weaningDays.ts`: `type WeaningToday`, `weaningToday`, `type WeaningWeek`, `weaningWeek`, `type WeaningChip`, `weekChips`. `lib/content/weaning.ts`: `weaningStage`. `lib/hooks/useLearningFrom.ts`. `lib/nav.ts`: `HEALTH_WEANING`. `components/weaning/WeaningPage.tsx` (trang fixture).

**Consumes, từ mốc B:** `lib/data/weaning.ts`: `useWeaningLogs(babyId, enabled)`. `lib/rules/weaningHistory.ts`: `triedCount`. Context của `QuickActionsProvider`: `weaningOpen`.

**Produces, cho mốc D và E:**

- `components/weaning/WeaningCard.tsx`: `WeaningCard`. Mốc D thêm thẻ đọc trước của R85 vào đúng chỗ đó ở pha `preview`.
- `lib/rules/weaningDays.ts`: `lacksAnimal`. `lib/rules/attention.ts`: `weaningAttention`, trường tùy chọn `weaning` của `attentionItems`. `lib/rules/habits.ts`: `weaningHabits`, hai `HabitKey` mới.
- `HealthScreen` và `HeightScreen` gọi `useQuickActions()`: test nào vẽ chúng phải có seam `@/components/actions/QuickActions` và `@/lib/data/weaning`.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Thẻ Ăn dặm ở Lớn lên

**Files:**

- Create: `components/weaning/WeaningCard.tsx`
- Modify: `components/health/HealthScreen.tsx`, `lib/data/weaning.ts` (chỉ lời chú thích ở `:9-15`: thêm thẻ này vào các nơi được dùng danh sách)
- Test: `components/health/health.test.tsx`

**Interfaces:**

- Consumes: plan C1 `weaningToday`, `weaningWeek`, `weekChips`, `weaningStage`, `useLearningFrom`, `HEALTH_WEANING`; mốc B `useWeaningLogs`, `triedCount`, `weaningOpen` của context.
- Produces:

```ts
// components/weaning/WeaningCard.tsx. No hook.
// R84: the card "Ăn dặm" of the Lớn lên page, one link to /an-dam.
// today, week: null while the 14-day list has not loaded.
// tried: how many foods the baby has had; null while the whole-life list has not loaded (R123).
export function WeaningCard({ today, week, tried, ageDays }: {
  today: WeaningToday | null;
  week: WeaningWeek | null;
  tried: number | null;
  ageDays: number;
}): ReactElement;
```

**Test seams:** `components/health/health.test.tsx` thêm hai seam vào các seam đang có (`:77-82`): `@/components/actions/QuickActions`, với `useQuickActions` trả `{ weaningOpen: state.weaningOpen }` (mặc định `false`); `@/lib/data/weaning`, với `useFirstSolidsAt` và `useWeaningLogs` ghi lại tham số và trả `state.first`, `state.weaning` (mặc định cả hai là `{ data: undefined }`). Một `beforeEach` mới đặt lại chúng, để mọi test có trước vẽ như khi pha chưa mở. Khi một dòng ghi "pha mở": `state.weaningOpen` là `true`, bé sinh "2026-05-01", danh sách 14 ngày và danh sách cả đời đều là `TUẦN`, `state.first.data` là `TỪ_LÂU`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | hai seam mới, `state.weaningOpen` `false`; danh sách 14 ngày là `TUẦN` | vẽ `HealthScreen` | không có ">Ăn dặm<", không có chuỗi "/an-dam" nào; ngay sau thẻ Tăng trưởng là lưới bốn ô: `</a><div class="grid grid-cols-2 gap-2.5">` | R107; T24 |
| C1 | như G1, và cả hai truy vấn của ăn dặm vẫn trả dữ liệu (bản máy đang giữ) | vẽ | `useFirstSolidsAt` và `useWeaningLogs` được hỏi với ("b1", `false`); vẫn không có thẻ | R2, R18, R28; T24 |
| C2 | pha mở | vẽ | trong liên kết `href="/an-dam"`: "Ăn dặm"; "Hôm nay 1 bữa"; nhãn "Đủ 4 nhóm" trong một phần tử có `bg-good-soft`, không có mũi tên; ba ô theo thứ tự "Đủ 4 nhóm" với "3/5 ngày", "Thịt, cá, trứng" với "3/5 ngày", "Đã thử" với "8 món"; một icon `flag` và "Giai đoạn 6–8 tháng: Bột hoặc cháo nghiền mịn, 1–2 bữa mỗi ngày." | R84; T24 |
| C3 | pha mở | vẽ | thẻ đứng sau thẻ Tăng trưởng và trước lưới bốn ô, trong cùng khối `flex flex-col gap-2.5`; mang `from-cat-solids/10 to-cat-solids/10` và `border-edge`; tranh `solids` rộng 44; trong thẻ không có lớp `text-cat-solids`; cả trang có sáu tranh rộng 44 | R84, §5.3; T24 |
| C4 | pha mở; ngày 0 chỉ có bữa [chao]; rồi thêm `state.first.data` là "2026-11-10T02:00:00.000Z" | vẽ | lần đầu nhãn "Còn thiếu" (`bg-warn-soft`); lần sau nhãn "Đang tập ăn" (`bg-line`) | R84, R91; T24 |
| C5 | pha mở; ngày 0 không có bữa nào | vẽ | "Hôm nay chưa ghi bữa nào"; không có nhãn, có mũi tên `chevronRight` | R84; T24 |
| C6 | pha mở; `state.first.data` là "2026-11-02T02:00:00.000Z" (chỉ ngày −2 và −1 được tính) | vẽ | hai ô đầu ghi "—", ô sau "8 món" | R84, §7.0; T24 |
| C7 | pha mở; cả hai danh sách rỗng, `state.first.data` là `null` | vẽ | "Hôm nay chưa ghi bữa nào"; ba ô "—", "—", "0 món"; có mũi tên; vẫn có dòng giai đoạn | R119; T24 |
| C8 | pha mở; danh sách cả đời chưa tải | vẽ | ô "Đã thử" ghi "—"; hai ô đầu vẫn "3/5 ngày" | R123; T24 |
| C9 | pha mở; `state.first` là `{ data: undefined }` | vẽ | hai ô đầu "—"; không có nhãn, có mũi tên; vẫn "Hôm nay 1 bữa" | R114; T24 |
| C10 | pha mở; danh sách 14 ngày chưa tải | vẽ | "Ăn dặm", mũi tên, "—", "—", "8 món" và dòng giai đoạn; không có chữ "Hôm nay" trong thẻ | R84 (xem Spec Deviations) |
| C11 | pha mở; bé sinh "2024-11-20"; rồi "2026-08-01" | vẽ | lần đầu trong thẻ không có icon `flag` và không có chữ "Giai đoạn"; lần sau có "Giai đoạn Trước 6 tháng: Bú mẹ hoặc sữa công thức, chưa ăn dặm." | R84, R118; T24 |
| C12 | pha mở; danh sách cả đời là `TUẦN` thêm một log `bottle`, một bữa kiểu cũ và một log `reaction` có `foods` `[{ id: "tom" }]` | vẽ | ô "Đã thử" vẫn "8 món" | R84, R129 |
| C13 | pha mở | vẽ | `useFirstSolidsAt` và `useWeaningLogs` được hỏi với ("b1", `true`); `useStatsLogs` vẫn được gọi đúng một lần | R18, R28 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/health`
Expected: G1 xanh; C1–C13 đỏ; mọi test có trước vẫn xanh với hai seam mới.

- [x] **Step 2: Viết thẻ và đặt nó vào trang**

Notes:

- Thẻ dựng như `GrowthCard` (`components/health/HealthScreen.tsx:80-145`): `flex flex-col gap-3.5 rounded-[26px] border border-edge p-4 text-ink` cộng `CATEGORY_TINT["cat-solids"]`; hàng đầu có `<ArtIcon name="solids" size={44} className="shrink-0" />`, tên `text-base font-bold`, dòng phụ `text-[13px] leading-[18px] text-muted`, rồi `StatusChip` hoặc mũi tên; ba ô `grid grid-cols-3 gap-2`, mỗi ô tên `text-xs whitespace-nowrap text-muted` và số `text-xl leading-[26px] font-bold whitespace-nowrap tabular-nums`; dòng cuối cùng lớp với dòng mục tiêu của `GrowthCard`, icon `flag`. Trên nền này chỉ có chữ màu `ink` và `muted` (§5.3), trừ nhãn vì nhãn có nền riêng.
- Hai ô đầu ghi số khi `weekChips(week)` khác `null` (từ 3 ngày tính), không thì "—".
- `HealthScreen`: `const { weaningOpen } = useQuickActions()`; `useLearningFrom(baby.id, weaningOpen, logs.data ?? [])`; `useWeaningLogs(baby.id, weaningOpen)`; số món là `triedCount(danh sách).tried`, tính trong `useMemo` theo danh sách: với vài nghìn bữa, tính lại ở mỗi lần vẽ sẽ thấy khựng. `today` và `week` tính từ cùng `logs` mà trang đang đọc cho thói quen; không gọi `useStatsLogs` lần thứ hai.
- Vẽ thẻ khi `weaningOpen`, giữa `GrowthCard` và lưới (`:280-289`).

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Dòng "Cần chú ý"

**Files:**

- Modify: `lib/rules/weaningDays.ts`, `lib/rules/attention.ts`, `components/health/HealthScreen.tsx`
- Test: `lib/rules/weaningDays.test.ts`, `lib/rules/attention.test.ts`, `components/health/health.test.tsx`

**Interfaces:**

- Consumes: Task 1 (`HealthScreen` đã có `week`); plan C1 `type WeaningWeek`, `HEALTH_WEANING`.
- Produces:

```ts
// lib/rules/weaningDays.ts
// R95: at least 3 counted days, and none of the latest 3 of them had meat, fish or egg.
export function lacksAnimal(week: WeaningWeek): boolean;

// lib/rules/attention.ts
// R95: the row that says so; null when the week is fine, or not known (the logs have not loaded, the phase is not open).
export function weaningAttention(week: WeaningWeek | null): AttentionItem | null;
// attentionItems takes one more field, optional: weaning?: WeaningWeek | null
```

**Test seams:** luật thuần: không thay gì. `components/health/health.test.tsx` như Task 1.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C14 | `W("xxo..ox")`, `W("xxo..oo")`, `W("..o.o.o")`, `W("o....o.")`, `W("oooooox")`, `W("xxxxooo")`, `W(".......")` | `lacksAnimal` | `false`, `true`, `true`, `false` (chỉ hai ngày tính), `false`, `true`, `false` | R95; T28 |
| C15 | `W("xxo..oo")`; `W("xxo..ox")`; `null` | `weaningAttention` | `{ key: "weaning", icon: "bowl", color: "cat-solids", title: "Thiếu thịt, cá, trứng", detail: "3 ngày ăn gần nhất chưa có · nên mỗi ngày", tone: "warn", href: "/an-dam" }`; `null`; `null` | R95, R114; T28 |
| C16 | một cảnh báo tăng trưởng, một mũi quá hạn, `measure` `null`, `weaning` `W("xxo..oo")`, `habits` thiếu cả ngủ lẫn nằm sấp | `attentionItems` | khóa theo thứ tự "growth-wfa", "vaccine", "weaning", "sleep" (bốn dòng) | R95; T28 |
| C17 | như C16, `measure` đến kỳ | `attentionItems` | "growth-wfa", "vaccine", "measure", "weaning" | R95; T28 |
| C18 | không có gì khác ngoài `weaning` `W("xxo..oo")` và `habits` thiếu cả hai | `attentionItems` | "weaning", "sleep", "tummy" | R95; T28 |
| C19 | `HealthScreen`, pha mở; `TUẦN` với bữa của ngày −1 đổi thành [chao, dau_phu] | vẽ | trong "Cần chú ý", trước thẻ Tăng trưởng, có một dòng `href="/an-dam"` với "Thiếu thịt, cá, trứng", `<span class="text-[13px] font-semibold text-warn">3 ngày ăn gần nhất chưa có · nên mỗi ngày</span>`, icon `bowl` trên nền `bg-cat-solids` | R95; T28 |
| C20 | như C19 nhưng `state.first` là `{ data: undefined }`; rồi như C19 nhưng `state.weaningOpen` `false`; rồi pha mở với đúng `TUẦN` | vẽ | cả ba lần không có "Thiếu thịt, cá, trứng" | R95, R107, R114; T28 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/weaningDays.test.ts lib/rules/attention.test.ts components/health`
Expected: C14–C20 đỏ, trừ phần của C20 đúng sẵn khi chưa có mã: viết C20 chung một test với C19 làm đối chứng để nó đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm luật và nguồn mới**

Notes:

- "Ba ngày tính gần nhất" là ba phần tử cuối của các ngày có `counted` `true`; ngày không tính nằm giữa bị bỏ qua.
- Thứ tự (R95): tăng trưởng, tiêm chủng, đến kỳ đo, dòng này, ngủ, nằm sấp; phép cắt còn bốn dòng giữ nguyên (`lib/rules/attention.ts:135-145`). Trường `weaning` là tùy chọn, nên các lời gọi có sẵn trong `lib/rules/attention.test.ts` không phải sửa.
- `HealthScreen` đưa `week` khi `weaningOpen`, không thì `null`. `href` lấy từ `HEALTH_WEANING.href`, không kèm `tu`: nút quay lại của trang Ăn dặm mặc định đã về Lớn lên.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Hai thói quen ở Chiều cao

**Files:**

- Modify: `lib/rules/habits.ts`, `components/height/HabitsCard.tsx`, `components/height/HeightScreen.tsx`
- Test: `lib/rules/habits.test.ts`, `components/height/habitscard.test.tsx`, `components/height/heightscreen.test.tsx`

**Interfaces:**

- Consumes: plan C1 `weaningWeek`, `weekChips`, `useLearningFrom`.
- Produces:

```ts
// lib/rules/habits.ts
export type HabitKey = "sleep" | "tummy" | "vitaminD" | "animal" | "groups";
// R94: the two rows of Ăn dặm, "Thịt, cá, trứng" then "Đủ 4 nhóm".
export function weaningHabits(week: WeaningWeek): HabitRow[];
```

**Test seams:** luật thuần và `HabitsCard`: không thay gì. `components/height/heightscreen.test.tsx` thêm hai seam như Task 1; `useWeaningLogs` là hàm theo dõi. "Pha mở" ở đây: `state.weaningOpen` `true`, bé sinh "2026-05-01", danh sách 14 ngày là `TUẦN`, `state.first.data` là `TỪ_LÂU`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G2 | `HeightScreen` với hai seam mới, `state.weaningOpen` `false`, danh sách 14 ngày là `TUẦN` | vẽ | "Thói quen 7 ngày qua" có đúng ba hàng "Giấc ngủ", "Nằm sấp", "Vitamin D"; không có "Thịt, cá, trứng", không có "WHO 2023." | R107, R109; T27, T29 |
| G3 | `HeightScreen`, `state.weaningOpen` `true` rồi `false` | vẽ | `useWeaningLogs` không được gọi | R18, §5.1; T27 |
| C21 | `W("xxo..ox")` với `full` 3 | `weaningHabits` | `[{ key: "animal", title: "Thịt, cá, trứng", line: "Có trong 3 trên 5 ngày có ghi · nên mỗi ngày", chip: { text: "Còn thiếu", tone: "warn" }, progress: 0.6 }, { key: "groups", title: "Đủ 4 nhóm", line: "Đủ trong 3 trên 5 ngày có ghi", chip: { text: "Sót 2 ngày", tone: "neutral" }, progress: 0.6 }]` | R94; T27 |
| C22 | `W("xxxxxxx")` với `full` 7; rồi `W("ooo....")` với `full` 0 | `weaningHabits` | lần đầu hai `chip` `{ text: "Đều", tone: "good" }`, hai `progress` 1; lần sau `chip` là "Còn thiếu" (`warn`) và "Sót 3 ngày" (`neutral`), hai `progress` 0 | R94; T27 |
| C23 | `W("x....x.")` | `weaningHabits` | hai hàng, cùng `line` "Chưa đủ dữ liệu ăn dặm 7 ngày", `chip` `null`, `progress` `null` | R94; T27 |
| C24 | `HabitsCard` với ba hàng của test có sẵn (`components/height/habitscard.test.tsx:8-29`) rồi hai hàng của C21 | vẽ | năm `<li`; hai hàng cuối có icon `bowl` và `grid` trong vòng `bg-cat-solids/15 text-cat-solids`, thanh `bg-cat-solids` rộng 60%; dòng chú thích là `>Chuẩn giấc ngủ như trang Thống kê. <span class="whitespace-nowrap">Nằm sấp: WHO 2019.</span> <span class="whitespace-nowrap">Thịt, cá, trứng: WHO 2023.</span></p>` | R94; T27 |
| C25 | `HabitsCard` với hàng ngủ và hai hàng của C23 (trẻ từ 2 tuổi) | vẽ | ba `<li`; `>Chuẩn giấc ngủ như trang Thống kê. <span class="whitespace-nowrap">Thịt, cá, trứng: WHO 2023.</span></p>` | R94 |
| C26 | `HeightScreen`, pha mở | vẽ | năm hàng theo thứ tự "Giấc ngủ", "Nằm sấp", "Vitamin D", "Thịt, cá, trứng", "Đủ 4 nhóm"; có "Có trong 3 trên 5 ngày có ghi · nên mỗi ngày" và "Đủ trong 3 trên 5 ngày có ghi"; `useFirstSolidsAt` được hỏi với ("b1", `true`) | R28, R94; T27 |
| C27 | `HeightScreen`, `state.weaningOpen` `false`, `state.first.data` vẫn là `TỪ_LÂU` | vẽ | `useFirstSolidsAt` được hỏi với ("b1", `false`); vẫn ba hàng | R28, R107; T27 |
| C28 | `HeightScreen`, pha mở, `state.first` là `{ data: undefined }` | vẽ | "Chưa đủ dữ liệu ăn dặm 7 ngày" có đúng hai lần | R114; T27 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/habits.test.ts components/height`
Expected: G2, G3 xanh; C21–C28 đỏ; mọi test có trước vẫn xanh với hai seam mới.

- [x] **Step 2: Thêm hai hàng**

Notes:

- `habitStats` không đổi: `HealthScreen` cũng gọi nó, và ba hàng cũ phải giữ nguyên từng chữ (R109). `HeightScreen` ghép `[...habits.rows, ...weaningHabits(week)]` khi `weaningOpen` và danh sách đã tải.
- Hai nhãn là đúng hai nhãn của `weekChips`; `weekChips` là `null` thì hàng theo C23. Đừng viết ngưỡng 3 ngày lần thứ hai.
- `HabitsCard`: `LOOK` thêm `animal` (icon `bowl`) và `groups` (icon `grid`), cả hai token `cat-solids`, thanh `bg-cat-solids`. Câu " Thịt, cá, trứng: WHO 2023." theo cách của câu nằm sấp (`components/height/HabitsCard.tsx:80-89`): có khi hàng `animal` có, và không ngắt giữa câu.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Số bữa của thẻ Dinh dưỡng

**Files:**

- Modify: `content/nutrition.vi.json`
- Test: `lib/content/nutrition.test.ts`, `components/height/nutritioncard.test.tsx`

**Interfaces:** không có gì mới; schema ở `lib/content/nutrition.ts` không đổi.

**Test seams:** không thay gì.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C29 | test có sẵn "says when it was checked and names three sources…" (`lib/content/nutrition.test.ts:6-16`), sửa kỳ vọng và tên | đọc `NUTRITION` | `reviewedAt` "2026-12-31"; bốn nguồn; tên miền `["www.who.int", "www.who.int", "viendinhduong.vn", "viendinhduong.vn"]`; nguồn cuối tên "Bộ Y tế (QĐ 318/2026)", và `url` của nó bằng `url` của nguồn cùng tên trong `WEANING.sources` | R125; T27 |
| C30 | test có sẵn "holds the lines of the spec, word for word" (`:34-59`), chỉ đổi hai câu | đọc `NUTRITION.stages` | câu thứ ba của `6-12m` là "Tăng dần độ đặc và số bữa: 1 bữa lúc 6 tháng, 2 bữa lúc 7–8 tháng, 3 bữa lúc 9–11 tháng."; câu đầu của `1-2y` là "Ăn 3 bữa chính và 2 bữa phụ mỗi ngày."; mọi câu khác như cũ | R109, R125; T27 |
| C31 | test có sẵn "names the sources under the group, separated by commas" (`components/height/nutritioncard.test.tsx:58-63`), sửa kỳ vọng; rồi `NextStagePopup` của giai đoạn `6-12m`; rồi `NutritionCard` với tuổi 400 | vẽ | ">Nguồn: WHO – Infant and young child feeding, WHO – Guideline for complementary feeding 6–23 months (2023), Viện Dinh dưỡng Quốc gia, Bộ Y tế (QĐ 318/2026).</p>"; hộp có câu mới thứ nhất; thẻ có câu mới thứ hai | R125; T27 |

- [x] **Step 1: Sửa ba test, xem chúng đỏ**

Run: `bunx vitest run lib/content/nutrition.test.ts components/height/nutritioncard.test.tsx`
Expected: đúng ba test C29–C31 đỏ.

- [x] **Step 2: Sửa tệp nội dung**

Bốn chỗ, không chỗ nào khác: `reviewedAt` thành "2026-12-31"; câu thứ ba của `6-12m`; câu đầu của `1-2y`; một nguồn thêm vào cuối `sources`, chép `name` và `url` từ nguồn đầu tiên của `content/weaning.vi.json`. Hai câu đã được đối chiếu ở bảng đầu plan này: nếu muốn sửa thêm chữ nào thì dừng và hỏi người dùng (R24). Sửa bằng công cụ không dàn lại tệp.

- [x] **Step 3: Chạy cả bộ test, xem đúng bốn chỗ đã đổi**

Run: `bun run typecheck && bun run test && git diff --numstat -- content/nutrition.vi.json`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; `7	3	content/nutrition.vi.json` (đã thử trên một bản sao của `main`).

---

### Task 5: Kiểm cuối mốc C

**Files:**

- Create rồi xóa, không commit: `app/fixture-c/page.tsx`, chép từ `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2-fixture.tsx.txt` (tệp đi kèm plan này)

- [x] **Step 1: Kiểu và test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3337.

- [x] **Step 2: Đặt trang fixture**

Chép tệp đi kèm plan, không gõ lại và không sửa: màn thật của Hôm nay, trang Ăn dặm, Lớn lên hoặc Chiều cao (`?v=`) cho một em bé giả 212 ngày tuổi, có `TUẦN` của plan C1 (riêng hôm nay là bữa "cháo, thịt lợn, bí đỏ" và một bữa kiểu cũ) và một lần đo.

Run: `mkdir -p app/fixture-c && cp docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2-fixture.tsx.txt app/fixture-c/page.tsx && wc -l < app/fixture-c/page.tsx && bun run typecheck`
Expected (not run here với mã của hai plan): `129`; `tsc --noEmit` không in lỗi. Lúc viết plan, trang này đã qua `tsc` trên một bản sao của `main` có một `WeaningPage` rỗng đúng chữ ký.

- [x] **Step 3: Build với địa chỉ Supabase giả, rồi chạy bản production ở cổng 3917**

Run: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:59999 NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture-anon-key-0123456789 bun run build > "${TMPDIR:-/tmp}/kb-c2-build.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-c2-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-c2-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-c && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-c`
Expected (not run here): `exit 0`; một số từ 1 trở lên; `200`. Phiên dựng plan B3 và phiên dựng plan B4b đã chạy đúng cách này. Đặt `TMPDIR` là thư mục nháp của phiên. Số tệp là `0` nghĩa là bản build không dùng địa chỉ giả: dừng, không mở trang, báo người dùng. Nếu công cụ shell dừng tiến trình nền khi lệnh kết thúc: chạy `next start` như một lệnh nền riêng và ghi số của chính tiến trình `node` vào tệp pid.

- [x] **Step 4: Đi thử trên trình duyệt**

Dùng Claude in Chrome (yêu cầu của người dùng). Không nối được thì hỏi người dùng có cho dùng khung Browser của app không, đừng tự chuyển. Mở trang sau 02:00 giờ Việt Nam: bữa giả của hôm nay cách lúc mở tới 90 phút. Không bấm vào liên kết tới `/an-dam` và `/thong-ke`: đó là trang thật, cần đăng nhập. Mọi kết quả dưới đây là dự đoán (not run here).

1. `http://localhost:3917/fixture-c`: giữa nút "Ghi Vitamin D hôm nay" và "24 giờ qua" có thẻ "Ăn dặm hôm nay" với "Đã ăn 2 bữa · nên 1–2 bữa", nhãn "Còn thiếu", ba ô có "✓", ô "Chất béo" viền đứt, dòng "Bữa sau nên có chất béo."; cả thẻ nằm trong một liên kết `/an-dam?tu=hom-nay`.
2. `?v=weaning`: tiêu đề "Ăn dặm", nút quay lại "Lớn lên", nút "Ghi bữa", thẻ của mục 1 (không bấm được); hai dòng bữa: "Cháo, thịt lợn, bí đỏ · vừa" với "Thiếu chất béo · bí đỏ là món mới", rồi "Cháo bí đỏ · ít" không có dòng hai; "7 ngày qua" có 15 chấm và 5 vòng (`document.querySelectorAll('[aria-label="có"]').length`, `'[aria-label="không có"]'`), "3 trên 5 ngày có ghi" với "Sót 2 ngày", "3 trên 5 ngày có ghi · nên mỗi ngày" với "Còn thiếu".
3. Bấm dòng bữa đầu: phiếu "Bản ghi" với các chip "✓ Cháo", "✓ Thịt lợn", "✓ Bí đỏ". Đóng phiếu.
4. Bấm "Ghi bữa", chọn "Dầu ăn", "Lưu": phiếu đóng, có toast kèm "Hoàn tác"; danh sách có thêm dòng đầu "Dầu ăn · vừa"; thẻ thành "Đã ăn 3 bữa · nên 1–2 bữa" với nhãn "Đủ 4 nhóm" và không còn dòng "Bữa sau nên có…". Script A trả `[["insert","solids",{"items":[{"id":"dau_an"}],"amount":"some"}]]`. Bấm "Hoàn tác" (hoặc tải lại trang nếu toast đã đóng): thẻ và danh sách về như mục 2.
5. `?v=health`: giữa thẻ Tăng trưởng và bốn ô có thẻ "Ăn dặm": "Hôm nay 2 bữa", "Còn thiếu", "3/5 ngày", "3/5 ngày", "8 món", "Giai đoạn 6–8 tháng: Bột hoặc cháo nghiền mịn, 1–2 bữa mỗi ngày."; không có "Cần chú ý". `?v=health&meat=none`: "Cần chú ý" có "Thiếu thịt, cá, trứng" với "3 ngày ăn gần nhất chưa có · nên mỗi ngày"; ô giữa của thẻ thành "2/5 ngày", ô cuối "7 món".
6. `?v=height`: "Thói quen 7 ngày qua" có năm hàng, hai hàng cuối "Thịt, cá, trứng" ("Có trong 3 trên 5 ngày có ghi · nên mỗi ngày", "Còn thiếu") và "Đủ 4 nhóm" ("Đủ trong 3 trên 5 ngày có ghi", "Sót 2 ngày"), dòng chú thích kết thúc bằng "Thịt, cá, trứng: WHO 2023."; "Dinh dưỡng 6–12 tháng" có "Tăng dần độ đặc và số bữa: 1 bữa lúc 6 tháng, 2 bữa lúc 7–8 tháng, 3 bữa lúc 9–11 tháng." và dòng nguồn kết thúc bằng "Bộ Y tế (QĐ 318/2026)."; bấm "Giai đoạn kế: 1–2 tuổi": hộp có "Ăn 3 bữa chính và 2 bữa phụ mỗi ngày.".
7. `&first=10` ở ba địa chỉ của mục 2, 5, 6 (đang tập ăn): trang Ăn dặm có nhãn "Đang tập ăn", "14 ngày đầu Kim Bun chưa chấm thiếu chất.", lưới trống và "Chưa đủ dữ liệu 7 ngày."; Lớn lên có "—", "—", "8 món"; Chiều cao có hai lần "Chưa đủ dữ liệu ăn dặm 7 ngày".
8. `?v=weaning&meals=none`: "Chưa ghi bữa nào · nên 1–2 bữa", bốn ô viền đứt, không danh sách, không "7 ngày qua". `?v=health&meals=none`: "Hôm nay chưa ghi bữa nào", "—", "—", "0 món".
9. Pha `closed`, `&age=132`: Hôm nay không có thẻ; Lớn lên không có thẻ; Chiều cao có ba hàng thói quen, còn dòng nguồn của thẻ Dinh dưỡng vẫn có Bộ Y tế; `?v=weaning&age=132` rời khỏi trang fixture (tới `/suc-khoe`, rồi trang đăng nhập vì không ai đăng nhập).
10. `?v=home&frames=1`, rồi `weaning`, `health`, `height`: ở mỗi địa chỉ chạy script B. Kỳ vọng: hai phần tử, `sideways` 0 và `cut` rỗng ở cả hai khung.
11. Ở `?v=weaning` và `?v=health`, chạy `document.documentElement.dataset.theme = "night"` ngay trước khi nhìn: vòng rỗng và chấm đặc phân biệt được, ô thiếu có viền đứt, mọi chữ đọc được.

Script A, outbox của trang:

```js
await (async () => {
  const { db, userId } = window.kb;
  const mine = (await db.outbox.where("userId").equals(userId).toArray()).sort((a, b) => a.createdAt - b.createdAt);
  return JSON.stringify(mine.map((entry) => [entry.op, entry.row && entry.row.type, entry.row && entry.row.details]));
})()
```

Script B, chữ tràn khỏi khối chứa nó trong hai khung:

```js
JSON.stringify([...document.querySelectorAll("iframe")].map((frame) => {
  const doc = frame.contentDocument, win = frame.contentWindow, cut = [];
  const walk = doc.createTreeWalker(doc.querySelector("main"), 4);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (!node.textContent.trim()) continue;
    const range = doc.createRange();
    range.selectNodeContents(node);
    const text = range.getBoundingClientRect();
    if (!text.width) continue;
    let box = node.parentElement;
    while (win.getComputedStyle(box).display === "inline") box = box.parentElement;
    const { left, right } = box.getBoundingClientRect();
    if (text.left < left - 1 || text.right > right + 1) cut.push(node.textContent.trim());
  }
  return { frame: frame.title, width: win.innerWidth, sideways: doc.documentElement.scrollWidth - doc.documentElement.clientWidth, cut };
}))
```

Ghi vào Execution Log bước nào khác kỳ vọng và khác ra sao; nếu chỗ khác là do mã sai thì sửa mã, không sửa kỳ vọng. Nếu không nối được trình duyệt nào: ghi "Step 4 chưa chạy", để Status của plan là `approved`, và nêu trong báo cáo.

- [x] **Step 5: Dọn**

Trong tab của trang fixture chạy script dưới, rồi đóng tab. Phần lệnh shell chạy cả khi Step 4 không chạy được.

```js
await (async () => {
  const { db, userId } = window.kb;
  const mine = await db.outbox.where("userId").equals(userId).toArray();
  await db.outbox.bulkDelete(mine.map((entry) => entry.id));
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((worker) => worker.unregister()));
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
  return JSON.stringify({ removed: mine.length, workers: workers.length, caches: names.length });
})()
```

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-c2-start.pid")"; rm -rf app/fixture-c .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-c2-build2.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; git status --short | grep -c "fixture-c/"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected (not run here): `tsc --noEmit` không in lỗi; `exit 0`; `0`; `0`; `000`: bản build cuối là bản thường, không còn tệp nào của trang fixture, cổng 3917 đã trống. Phải xóa cả `.next/types`: bản build có trang fixture để lại ở đó một tệp trỏ tới trang.

- [x] **Step 6: Soát hai bảng Requirement Coverage, đặt Status, báo cáo**

Theo luật 6, cho cả plan C1 lẫn plan này. Báo cáo nêu riêng: bước nào của Step 4 khác kỳ vọng; và những gì của mốc C chưa ai xem trên điện thoại (M5 là việc của người dùng, sau khi mốc C lên `main` và mọi máy trong nhà đã mở app hai lần). Gộp nhánh vào `main` và đẩy lên cần lời đồng ý riêng của người dùng. Status của spec để nguyên: các mốc D–F chưa dựng.

---

## Execution Log

- 2026-12-31 · Task 1: Step 1 và Step 3 đúng như Expected (Step 1: G1 xanh, C1–C13 đỏ, mọi test có trước xanh với hai seam mới; Step 3: `tsc` sạch, 292 tệp / 3403 test). Step 2, một điều plan để ngỏ: số món đã thử chỉ được tính khi pha là `open`, kể cả khi máy còn giữ danh sách cả đời.
- 2026-12-31 · Task 2: Step 1 và Step 3 đúng như Expected (Step 1: C14–C20 đỏ; Step 3: `tsc` sạch, 292 tệp / 3410 test). C20 là một test riêng bắt đầu bằng chính các bữa của C19 làm đối chứng, nên nó đỏ khi chưa có mã. Hàm dựng `W("xxo..ox")` nằm ở `lib/rules/testMeals.ts` (`weekOf`).
- 2026-12-31 · Task 3: Step 1 và Step 3 đúng như Expected (Step 1: G2, G3 xanh, C21–C28 đỏ; Step 3: `tsc` sạch, 292 tệp / 3421 test). C21 có thêm một test với tuần mà hai con số khác nhau, để số của hàng này không lẫn sang hàng kia.
- 2026-12-31 · Task 4: Step 1 và Step 3 đúng như Expected (Step 1: đúng ba test C29–C31 đỏ; Step 3: `tsc` sạch, 292 tệp / 3421 test, `7	3	content/nutrition.vi.json`). Hai câu mới còn khớp với dòng 10, 14 và 17 của bảng đối chiếu ở plan A1 (cùng mục 3.2.2). Tệp sửa bằng `python3`, không dàn lại.
- 2026-12-31 · Sau Task 4, trước Task 5: tự làm hỏng mã của plan này theo 39 kiểu, mỗi lần một kiểu, trên một bản chép ngoài repo. 37 kiểu bị test bắt. Hai kiểu lọt là một: hai ô "Đủ 4 nhóm" và "Thịt, cá, trứng" của thẻ ở Lớn lên lấy nhầm số của nhau, vì `TUẦN` có `a` bằng `b`. Đã ghim bằng một test C2 thứ hai (commit `a46cdf0`, chỉ đổi tệp test; chạy lại hai kiểu đó thì đỏ). Không khởi động subagent nào.
- 2026-12-31 · Task 5, Step 1–3: Step 1: `tsc` sạch, 292 tệp / 3422 test. Step 2 và Step 3, các dòng "not run here": đúng như dự đoán (trang fixture 129 dòng, giống hệt tệp đi kèm, qua `tsc`; build với địa chỉ giả thoát 0, `/fixture-c` là trang tĩnh, 1 tệp của `.next/static` có `127.0.0.1:59999`, cổng 3917 trả 200; không chuỗi nào trong bản build có dạng tên một project Supabase thật). Server là một lệnh nền riêng, tệp pid giữ pid của chính tiến trình node.
- 2026-12-31 · Task 5, Step 4: chạy trong Chrome của người dùng qua Claude in Chrome, nối được ngay lần đầu; không dùng tới khung Browser của app. Cửa sổ rộng 2796 px, theme Tối theo máy, lúc 10:37–10:41. Cả 11 mục đúng kỳ vọng, không mục nào khác. Mục 1: thẻ nằm giữa nút Vitamin D và "24 giờ qua", cả thẻ là một liên kết `/an-dam?tu=hom-nay`. Mục 2: 15 chấm, 5 vòng. Mục 3: phiếu "Bản ghi" với ba chip đang chọn. Mục 4: lần bấm đầu theo tọa độ trượt ra ngoài phiếu vì cửa sổ Chrome vừa đổi chiều cao (phiếu đóng, không ghi gì); bấm lại theo phần tử thì đúng: script A trả đúng chuỗi của plan, "Đã ăn 3 bữa · nên 1–2 bữa", "Đủ 4 nhóm", toast "Đã ghi Ăn dặm · dầu ăn · vừa lúc 10:38" kèm "Hoàn tác"; bấm "Hoàn tác" thì trang về như mục 2. Mục 5: 3/5, 3/5, 8 món; với `meat=none` là 3/5, 2/5, 7 món và có dòng "Cần chú ý". Mục 6: năm hàng, hai thanh 60%; hộp "Dinh dưỡng 1–2 tuổi" có câu mới. Mục 7, 8: đúng từng chữ. Mục 9: `?v=weaning&age=132` tới `/dang-nhap`. Mục 10: ở cả bốn địa chỉ, hai khung đều `sideways` 0 và `cut` rỗng. Mục 11: ở theme Ban đêm chấm và vòng phân biệt được, ô thiếu có viền đứt, chữ đọc được.
- 2026-12-31 · Task 5, Step 4, thấy thêm ngoài 11 mục: (a) Chrome trên máy này luôn hiện thanh cuộn rộng 15 px, nên phần nội dung của hai khung thật ra rộng 375 và 360 px; ở 360 px dòng "Đã ăn 2 bữa · nên 1–2 bữa" xuống hai dòng, không bị cắt; (b) hai theme sáng (Trắng ở Lớn lên, Hồng dịu ở trang Ăn dặm và Chiều cao): mọi chữ đọc được; (c) ở theme Ban đêm, nền của nhãn "Còn thiếu" trên thẻ Ăn dặm ở Lớn lên gần như trùng màu với nền thẻ, chữ vẫn rõ: để T20 của mốc F xem; (d) console chỉ có lỗi của tiện ích Chrome trên máy, không có lỗi của app.
- 2026-12-31 · Task 5, Step 5: đúng như dự đoán. Script dọn trả `{"removed":2,"workers":1,"caches":1}`; bảng `kv` của cổng 3917 còn một bản chép bộ nhớ đệm rỗng do chính bước đi thử ghi ra, đã xóa nốt; kiểm lại: `kv` và `outbox` 0 dòng, không còn service worker, không còn cache; đã đóng tab. Server dừng bằng `kill` theo tệp pid; đã xóa `app/fixture-c` và `.next/types`; `tsc` sạch, build thường thoát 0, 0 tệp có địa chỉ giả, `git status` không còn tệp fixture nào trong `app/`, cổng 3917 trả `000`. Chạy lại sau cùng: 292 tệp / 3422 test.
- 2026-12-31 · Task 5, Step 6: đã soát hai bảng Requirement Coverage. Plan C1: 50 dòng, 52 test. Plan này: 34 dòng (G1–G3, C1–C31), 36 test (C2 và C21 mỗi dòng hai test). Cả 88 test xanh ở lần chạy cuối. Test chứng minh từng yêu cầu được liệt kê trong báo cáo của phiên dựng (tệp `moc-c-bao-cao.md` trong thư mục ghi chú của nhóm phiên). Năm commit của plan này trên nhánh `feat/kim-bun-an-dam-c`, chưa gộp, chưa đẩy: `40fe0bd` (Task 1), `580426d` (Task 2), `07794cf` (Task 3), `e898874` (Task 4), `a46cdf0` (chỉ test). Status của plan này: implemented 2026-12-31; Status của spec để nguyên vì các mốc D–F chưa dựng. Mốc C dựng xong ở đây. Chưa ai xem trên điện thoại (M5 là việc của người dùng, sau khi mốc C lên `main` và mọi máy trong nhà đã mở app hai lần); trang `/an-dam` thật chưa ai mở khi đã đăng nhập; chưa lần ghi nào của mã này chạm tới server thật.
- 2026-12-31 · Sau Task 5: người dùng trả lời "Gộp và đẩy". `main` được kéo thẳng (fast-forward) từ `98e889c` lên `a46cdf0` (9 commit) và đẩy lúc 10:48; Vercel báo "Deployment has completed" lúc 10:49. Hai tệp plan và tệp fixture của mốc C được commit và đẩy ngay sau đó, theo lời người dùng ("Đẩy tài liệu"). Còn chờ người dùng: mở app hai lần trên mọi máy trong nhà, rồi M5.
