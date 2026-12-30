# Kim Bun — Ăn dặm, plan A1: màu cam, nội dung đã đối chiếu nguồn, cổng theo tuổi Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30)

**Status:** implemented 2026-12-30

**Goal:** Sau plan này Ăn dặm có màu cam riêng ở cả 7 theme (ô trong bảng nút cộng, vòng icon của phiếu, dòng của bữa ăn ở Nhật ký và "Gần đây"); app có hai tệp nội dung của ăn dặm mà từng dòng đã được đối chiếu với nguồn (49 món theo bốn nhóm chất và chín nhóm dễ dị ứng; bốn giai đoạn, thứ chưa nên cho ăn, dấu hiệu sẵn sàng, dấu hiệu phản ứng); và một luật trả pha của tính năng theo ngày tuổi của bé.

**Architecture:** Token `cat-solids` thêm vào `lib/ui/tokens.ts` và bảy khối của `app/globals.css`, rồi vào mọi bảng theo `CategoryToken`. Hai tệp `content/*.vi.json` được đọc bằng schema zod `.strict()` lúc import, như `content/nutrition.vi.json`. Các mã nhóm chất, mã chất dễ dị ứng và `weaningPhase` nằm trong `lib/rules/weaning.ts`, để cả tệp nội dung lẫn schema của log (plan A2) dùng chung.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, Vitest (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** tạo `feat/kim-bun-an-dam` từ `main` @ `fe47317`. Baseline tại commit đó: `Tests  2995 passed (2995)` (đã chạy trên một bản sao của nó).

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

- Thư mục làm việc có thể chưa có `node_modules`: chạy `bun install --frozen-lockfile` trước Task 1. Lệnh này chỉ cài trong dự án.
- Chữ của hai tệp `content/*.vi.json` lấy đúng từ mục "Nội dung đã chốt" của plan này. Khi thực thi không sửa chữ nào của chúng; thấy một dòng lệch nguồn thì dừng và hỏi người dùng (R24).
- `public/content/` được sinh ra lúc build (`scripts/copy-content.ts`) và đã nằm trong `.gitignore`: không chép tay tệp nào vào đó.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Màu cam của Ăn dặm | Ô Ăn dặm của bảng nút cộng, vòng icon của phiếu Ăn dặm và dòng của bữa ăn ở Nhật ký có màu cam, đủ tương phản ở 7 theme | R25, R26, R27; T8 (phần màu) |
| 2 — Danh mục món | `FOODS` có 49 món theo bốn nhóm chất, chín nhóm dễ dị ứng, nguồn và ngày đối chiếu; `foodById` tìm được món theo `id` | R19, R20, R21, R22 |
| 3 — Lộ trình, dấu hiệu và cổng theo tuổi | `WEANING` có bốn giai đoạn, thứ chưa nên cho ăn, dấu hiệu sẵn sàng, dấu hiệu phản ứng và hai câu của thẻ nặng; `weaningPhase` trả `closed`, `preview`, `open` đúng ngày tuổi | R1, R23, R24; T1 (phần `weaningPhase`), T6, T7 |
| Not in this plan |  | R10–R16, R46, R58, R105–R109, R112, T3, T4, T5, T15, T29, T8 (phần `CATEGORIES.reaction`): plan A2. T1 (phần khóa thử trước, R5, R122): mốc B. Mọi R, T, M còn lại: mốc B–F |

## Spec Deviations

Chữ của R22 và R23 trong spec là bản nháp phải đối chiếu (R24). Các dòng dưới đây là chỗ bản đã chốt khác bản nháp đó, và ai chốt.

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R23: sáu dấu hiệu, "Sưng môi hoặc mặt" và "Khó thở" là nặng; `severeTitle` "Sưng môi, sưng mặt hoặc khó thở là dấu hiệu nặng"; `severeBody` "Gọi cấp cứu ngay, đừng chờ xem thêm." | Bảy dấu hiệu: bốn dấu hiệu thường như cũ, rồi ba dấu hiệu nặng "Sưng mặt, môi, lưỡi hoặc họng", "Khó thở", "Tím tái, lừ đừ hoặc mềm oặt"; `severeTitle` "Đây là dấu hiệu của phản ứng nặng"; `severeBody` "Gọi cấp cứu 115 hoặc đưa bé đến cơ sở y tế ngay." | Hướng dẫn của Bộ Y tế xếp sưng mặt, môi, họng, khó thở, ngất vào dấu hiệu nghiêm trọng; NHS thêm lưỡi, tím tái, lừ đừ, trẻ mềm oặt. Hai câu của thẻ nặng nằm ngay trong lựa chọn người dùng đã bấm. Vì vậy R55 ("sáu chip"), §5.5 mục 10 và M4 ("Sưng môi hoặc mặt") phải đọc theo tệp nội dung | user, 2026-12-30 |
| R23: `allergenNote` kết thúc bằng "trước khi cho thử trứng, đậu phộng" | "Bé bị chàm nặng hoặc từng phản ứng với thức ăn: hỏi bác sĩ trước khi cho thử các món dễ dị ứng." | Trang của AAP nói điều này cho mọi món dễ dị ứng | user, 2026-12-30 |
| R23: số bữa theo WHO (6–8 tháng 2–3 bữa; 9–11 tháng 3–4; 12–23 tháng 3–4, thêm 1–2 bữa phụ khi cần) | Số bữa theo hướng dẫn của Bộ Y tế: 6 tháng 1 bữa, 7–8 tháng 2 bữa; 9–11 tháng 3 bữa, có thể thêm 1 bữa phụ; 12–23 tháng 3 bữa và 2 bữa phụ. Các câu `summary` và `items` có số bữa đổi theo | Người dùng chọn số bữa của hướng dẫn trong nước, hợp với kiểu truyền thống (D10), và đã xem các số này trước khi chọn | user, 2026-12-30 |
| R23: `meals` là `{ min, max }`, bản nháp ghi 2–3, 3–4, 3–4 | `{ 1, 2 }`, `{ 3, 4 }`, `{ 3, 5 }`: `max` tính cả bữa phụ | App coi mỗi lần ghi là một bữa (spec §7.0), nên thẻ của R90 sẽ ghi "nên 1–2 bữa", "nên 3–4 bữa", "nên 3–5 bữa" | user, 2026-12-30 |
| R23: ba dòng "Nuốt thức ăn thay vì đẩy ra bằng lưỡi.", "Bắt đầu với lượng nhỏ, tăng dần theo sức ăn của bé.", "Bột loãng rồi đặc dần; cháo nghiền mịn." | "Nuốt thức ăn thay vì đẩy ra ngoài.", "Bắt đầu với lượng nhỏ, tăng dần khi bé lớn hơn.", "Bột loãng vài ngày đầu rồi đặc dần; cháo nghiền mịn." | Cho khớp chữ của CDC, WHO và Viện Dinh dưỡng | user, 2026-12-30 |
| R22: `lac` "Lạc", `vung` "Vừng" | "Lạc giã nhỏ", "Vừng giã nhỏ" | Hạt nguyên dễ hóc (Bộ Y tế, AAP, NHS, CDC) | user, 2026-12-30 |
| R24 gán danh sách nhóm dễ dị ứng cho NHS | Nguồn của chín nhóm (R21) là AAP | NHS liệt kê 12 nhóm; AAP liệt kê đúng chín nhóm của R21 | gap filled — assistant |
| R24: "ghi URL thật vào `sources`" | `sources` ghi mỗi tổ chức một dòng, tên ngắn, với trang chính đã dùng; URL của từng trang nằm trong bảng đối chiếu của plan này | Tên nguồn hiện nguyên văn trên dòng "Nguồn: …" của R76, R77 | gap filled — assistant |
| R24 không nêu hướng dẫn của Bộ Y tế | Quyết định 318/QĐ-BYT ngày 30/1/2026 là nguồn đầu tiên của cả hai tệp. Bản đầy đủ là một tệp PDF; người dùng đã cho phép tải và đọc. Tệp đó không nằm trong repo | Đây là hướng dẫn chính thức mới nhất trong nước, do Viện Dinh dưỡng soạn | user, 2026-12-30 |
| R109 và Non-Goals: thẻ "Dinh dưỡng {giai đoạn}" của trang Chiều cao không đổi | Plan không đụng `content/nutrition.vi.json`. Thẻ đó vẫn ghi số bữa của WHO ("2–3 bữa lúc 6–8 tháng, 3–4 bữa lúc 9–11 tháng"), khác Lộ trình mới | Sửa thẻ đó là sửa spec. Ở mốc A chưa màn nào hiện số bữa mới | chưa quyết; đã báo người dùng 2026-12-30, cần quyết trước mốc C |

## Contracts with Other Plans

**Consumes:** không có.

**Produces, cho plan A2 và các mốc B–E:**

- `lib/ui/tokens.ts`: token `cat-solids`, một `CategoryToken`.
- `lib/rules/weaning.ts`: `FOOD_GROUPS`, `type FoodGroup`, `ALLERGENS`, `type Allergen`, `type WeaningPhase`, `weaningPhase(ageDays)`.
- `lib/content/foods.ts`: `FOODS`, `type Food`, `foodById(id)`.
- `lib/content/weaning.ts`: `WEANING`, `type WeaningStage`, `type ReactionSign`.
- `lib/ui/categories.ts`: `FOOD_GROUP_TOKEN`.

Chữ ký đầy đủ nằm ở mục Interfaces của Task 2 và Task 3.

## Nội dung đã chốt và bảng đối chiếu (R24, T7)

Đối chiếu ngày 2026-12-30. Viết tắt trong bảng: **QĐ 318** là "Hướng dẫn ăn bổ sung cho trẻ em từ 6 tháng tuổi đến 23 tháng tuổi" của Bộ Y tế (Quyết định 318/QĐ-BYT, 30/1/2026).

### `content/foods.vi.json`

Hình dạng theo R19. `groups` là bốn cặp của R20, `allergens` là chín cặp của R21, `foods` là 49 món của bảng R22 trong spec, đúng thứ tự, đúng `id`, nhóm, `animal` và `allergen`, với hai tên đổi: `lac` là "Lạc giã nhỏ", `vung` là "Vừng giã nhỏ". Phần đầu tệp:

```json
{
  "reviewedAt": "2026-12-30",
  "sources": [
    {"name": "Bộ Y tế (QĐ 318/2026)", "url": "https://viendinhduong.vn/vi/professional-activities/tin-tuc-su-kien-hoi-thao-khoa-hoc/bo-y-te-ban-hanh-huong-dan-an-bo-sung-cho-tre-em-tu-6-thang-den-23-thang-tuoi-69a69db7295245a452071b94"},
    {"name": "AAP", "url": "https://www.healthychildren.org/English/healthy-living/nutrition/Pages/Food-Allergies-in-Children.aspx"},
    {"name": "WHO", "url": "https://www.who.int/publications/i/item/9789240081864"}
  ]
}
```

### `content/weaning.vi.json`

Chép đúng từng giá trị (cách xuống dòng của tệp theo công cụ định dạng của dự án):

```json
{
  "reviewedAt": "2026-12-30",
  "sources": [
    {"name": "Bộ Y tế (QĐ 318/2026)", "url": "https://viendinhduong.vn/vi/professional-activities/tin-tuc-su-kien-hoi-thao-khoa-hoc/bo-y-te-ban-hanh-huong-dan-an-bo-sung-cho-tre-em-tu-6-thang-den-23-thang-tuoi-69a69db7295245a452071b94"},
    {"name": "Viện Dinh dưỡng Quốc gia", "url": "https://viendinhduong.vn/vi/article/tin-tuc/67e7c8e9c862b932c34afdde"},
    {"name": "WHO", "url": "https://www.who.int/news-room/fact-sheets/detail/infant-and-young-child-feeding"},
    {"name": "CDC", "url": "https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/when-what-and-how-to-introduce-solid-foods.html"},
    {"name": "NHS", "url": "https://www.nhs.uk/conditions/anaphylaxis/"},
    {"name": "AAP", "url": "https://www.healthychildren.org/English/healthy-living/nutrition/Pages/when-to-introduce-egg-peanut-butter-and-other-common-food-allergens-to-your-baby-food-allergy-prevention-tips.aspx"}
  ],
  "stages": [
    {"id": "truoc-6m", "fromDay": 0, "toDay": 182, "mark": "0", "title": "Trước 6 tháng", "summary": "Bú mẹ hoặc sữa công thức, chưa ăn dặm", "items": []},
    {"id": "6-8m", "fromDay": 183, "toDay": 273, "mark": "6", "title": "6–8 tháng", "summary": "Bột hoặc cháo nghiền mịn, 1–2 bữa mỗi ngày", "meals": {"min": 1, "max": 2}, "items": ["Bắt đầu với lượng nhỏ, tăng dần khi bé lớn hơn.", "1 bữa mỗi ngày lúc 6 tháng, 2 bữa lúc 7–8 tháng.", "Bột loãng vài ngày đầu rồi đặc dần; cháo nghiền mịn.", "Vẫn bú mẹ hoặc sữa công thức."]},
    {"id": "9-11m", "fromDay": 274, "toDay": 364, "mark": "9", "title": "9–11 tháng", "summary": "Cháo đặc, thức ăn băm nhỏ, 3 bữa mỗi ngày", "meals": {"min": 3, "max": 4}, "items": ["3 bữa mỗi ngày, có thể thêm 1 bữa phụ.", "Cháo đặc hơn, thức ăn băm nhỏ.", "Cho bé tập bốc thức ăn mềm.", "Vẫn bú mẹ hoặc sữa công thức."]},
    {"id": "12-23m", "fromDay": 365, "toDay": 729, "mark": "12", "title": "12–23 tháng", "summary": "Cơm nát, ăn cùng gia đình, 3 bữa và 2 bữa phụ", "meals": {"min": 3, "max": 5}, "items": ["3 bữa mỗi ngày và 2 bữa phụ.", "Cháo đặc hoặc cơm nát, thức ăn cắt nhỏ.", "Ăn cùng bữa với gia đình.", "Tiếp tục bú mẹ nếu có thể."]}
  ],
  "avoid": ["Mật ong trước 1 tuổi.", "Muối, đường thêm vào thức ăn.", "Hạt nguyên, nho nguyên quả và thức ăn cứng, tròn: dễ hóc."],
  "readiness": ["Ngồi được khi có đỡ hoặc tự ngồi.", "Giữ vững đầu và cổ.", "Há miệng khi được đưa thức ăn.", "Nuốt thức ăn thay vì đẩy ra ngoài.", "Đưa đồ vật lên miệng."],
  "signs": [
    {"code": "rash", "name": "Mẩn đỏ", "severe": false},
    {"code": "hives", "name": "Nổi mề đay", "severe": false},
    {"code": "vomit", "name": "Nôn", "severe": false},
    {"code": "diarrhea", "name": "Tiêu chảy", "severe": false},
    {"code": "swelling", "name": "Sưng mặt, môi, lưỡi hoặc họng", "severe": true},
    {"code": "breathing", "name": "Khó thở", "severe": true},
    {"code": "floppy", "name": "Tím tái, lừ đừ hoặc mềm oặt", "severe": true}
  ],
  "severeTitle": "Đây là dấu hiệu của phản ứng nặng",
  "severeBody": "Gọi cấp cứu 115 hoặc đưa bé đến cơ sở y tế ngay.",
  "allergenNote": "Bé bị chàm nặng hoặc từng phản ứng với thức ăn: hỏi bác sĩ trước khi cho thử các món dễ dị ứng."
}
```

### Bảng đối chiếu

Cột "Nguồn nói gì" là lời tóm lại, không phải trích nguyên văn. Mọi trang được đọc ngày 2026-12-30.

| # | Dòng nội dung | Nguồn nói gì | Trang | Kết quả |
| --- | --- | --- | --- | --- |
| 1 | Bốn nhóm chất và tên của chúng (R20) | Mỗi bữa nên có đủ 4 nhóm: chất bột đường, chất đạm, chất béo, rau và trái cây; phần nói về 9–11 tháng gọi nhóm đầu là nhóm giàu tinh bột. Viện Dinh dưỡng: bữa ăn cần đủ 4 nhóm đạm, béo, tinh bột, vitamin và khoáng chất | QĐ 318, mục 3.1.1 và 5.2; Viện Dinh dưỡng (trang trong `sources` của `weaning.vi.json`) | Khớp |
| 2 | Món của nhóm Tinh bột (R22) | Gạo, ngô, khoai, sắn; mỳ, phở, bún; bánh mì và mì, nui mềm cho trẻ từ 12 tháng | QĐ 318, mục 3.1.1, 4.3.3 và 5.2 | Khớp |
| 3 | Món của nhóm Đạm | Thịt các loại, cá và hải sản, trứng, sữa và chế phẩm từ sữa, đậu, đỗ; đậu phụ là một trong các món đạm đầu tiên | QĐ 318, mục 3.1.1 và 4.3.1 | Khớp |
| 4 | Món của nhóm Rau quả | Rau lá, rau củ, trái cây; ưu tiên rau lá xanh thẫm và củ quả màu vàng, đỏ. Quả bơ không được nêu tên | QĐ 318, mục 3.1.1 | Khớp; quả bơ xếp theo loại của nó (trái cây) |
| 5 | Món của nhóm Chất béo | Dầu ăn, mỡ, lạc, vừng, các loại hạt. Bơ lạt không được nêu tên | QĐ 318, mục 3.1.1 | Khớp; bơ lạt xếp theo loại của nó |
| 6 | Tên "Lạc giã nhỏ", "Vừng giã nhỏ" | Tránh cho trẻ ăn các loại hạt vì dễ hóc; lạc và hạt cho ăn dạng nghiền mịn hoặc bơ hạt, không cho ăn nguyên hạt | QĐ 318, mục 3.2.4 và 4.3.3; AAP (trang chính); NHS (trang ở dòng 23) | Đổi tên theo lời người dùng |
| 7 | Món có `animal` là `flesh`, `egg` (luật "thịt, cá, trứng mỗi ngày") | Thực phẩm nguồn động vật (thịt, cá, trứng, sữa) nên là những món đầu tiên và nên cho ăn hàng ngày. Bản tóm tắt hướng dẫn WHO 2023: nên ăn hàng ngày thực phẩm nguồn động vật gồm thịt, cá hoặc trứng | QĐ 318, mục 3.1.3; bản hướng dẫn của WHO (trang trong `sources` của `foods.vi.json`), đọc qua bản tóm tắt của ENN, Field Exchange 72 (https://www.ennonline.net/fex/72/who-guideline-complementary-feeding-infants-and-young-children-6-23-months-age) | Khớp (giả định A1 của spec) |
| 8 | Chín nhóm dễ dị ứng (R21) | AAP kể trứng, lạc và các loại hạt, sữa, lúa mì, mè, đậu nành, cá, động vật có vỏ: đủ chín nhóm này. QĐ 318 kể bảy trong số đó (không có mè và hạt cây). NHS kể 12 nhóm; trang CDC hiện nay chỉ kể bốn | AAP (trang chính, và trang trong `sources` của `foods.vi.json`); QĐ 318, mục 5.4.2 | Khớp với AAP |
| 9 | "Bú mẹ hoặc sữa công thức, chưa ăn dặm" | Bú mẹ hoàn toàn đến 6 tháng; tròn 6 tháng (180 ngày) là lúc bắt đầu ăn bổ sung; sữa công thức là cho trẻ không bú mẹ | QĐ 318, mục 3.2.1; WHO | Khớp; mốc ngày 183 là quyết định D6 của spec |
| 10 | "1–2 bữa mỗi ngày"; "1 bữa mỗi ngày lúc 6 tháng, 2 bữa lúc 7–8 tháng." | 6–8 tháng: từ 1 bữa (6 tháng) đến 2 bữa (7–8 tháng) mỗi ngày | QĐ 318, mục 3.2.2 | Theo lời người dùng (WHO ghi 2–3 bữa) |
| 11 | "Bắt đầu với lượng nhỏ, tăng dần khi bé lớn hơn." | Bắt đầu với lượng nhỏ và tăng dần khi trẻ lớn hơn | WHO; QĐ 318, mục 3.2.3 | Khớp sau khi sửa chữ |
| 12 | "Bột hoặc cháo nghiền mịn"; "Bột loãng vài ngày đầu rồi đặc dần; cháo nghiền mịn." | 6 tháng: bột loãng, cháo nghiền nhuyễn; 7–8 tháng: bột đặc, cháo rây. Bột quá loãng làm trẻ chóng no mà thiếu chất. Viện Dinh dưỡng: bột loãng chỉ 2–3 ngày đầu | QĐ 318, mục 4.2.1, 4.3.1 và bảng theo giai đoạn ở mục 6.1; Viện Dinh dưỡng (trang trong `sources`) | Khớp sau khi sửa chữ |
| 13 | "Vẫn bú mẹ hoặc sữa công thức."; "Tiếp tục bú mẹ nếu có thể." | Tiếp tục bú mẹ đến 24 tháng hoặc lâu hơn | QĐ 318, mục 3.2.2 và 5.2; WHO | Khớp |
| 14 | "3 bữa mỗi ngày"; "3 bữa mỗi ngày, có thể thêm 1 bữa phụ." | 9–11 tháng: 3 bữa mỗi ngày, có thể thêm 1 bữa phụ | QĐ 318, mục 3.2.2 | Theo lời người dùng (WHO ghi 3–4 bữa) |
| 15 | "Cháo đặc, thức ăn băm nhỏ"; "Cháo đặc hơn, thức ăn băm nhỏ." | 9–11 tháng: từ cháo đặc đến cơm nát, rau củ băm nhỏ, thịt băm | QĐ 318, mục 5.2 và bảng theo giai đoạn ở mục 6.1 | Khớp |
| 16 | "Cho bé tập bốc thức ăn mềm." | Khoảng 8 tháng trẻ ăn được thức ăn cầm bằng tay; 9–11 tháng tập ăn bằng tay với thực phẩm mềm | QĐ 318, mục 3.2.4 và 5.2; WHO (https://www.who.int/health-topics/complementary-feeding) | Khớp |
| 17 | "3 bữa và 2 bữa phụ"; "3 bữa mỗi ngày và 2 bữa phụ." | 12–23 tháng: 3 bữa mỗi ngày, thêm 2 bữa phụ | QĐ 318, mục 3.2.2 | Theo lời người dùng (WHO ghi 3–4 bữa và 1–2 bữa phụ) |
| 18 | "Cơm nát, ăn cùng gia đình"; "Cháo đặc hoặc cơm nát, thức ăn cắt nhỏ."; "Ăn cùng bữa với gia đình." | Từ 12 tháng trẻ ăn được hầu hết món của gia đình, nấu mềm; tập ăn cơm nát, thức ăn mềm và cắt nhỏ | QĐ 318, mục 4.3.3 và 5.2 | Khớp |
| 19 | "Mật ong trước 1 tuổi." | Không cho trẻ dưới một tuổi ăn mật ong, để phòng ngộ độc | QĐ 318, mục 4.1.2; CDC (https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/foods-and-drinks-to-avoid-or-limit.html) | Khớp |
| 20 | "Muối, đường thêm vào thức ăn." | Tránh thêm đường vào thức ăn và nước uống; hạn chế nước mắm và gia vị mặn cho trẻ dưới 1 tuổi; nêm muối, đường, nước mắm sớm là một sai lầm thường gặp | QĐ 318, mục 3.1.7, 4.2.1 và 5.3; WHO (https://www.who.int/news-room/fact-sheets/detail/healthy-diet) | Khớp |
| 21 | "Hạt nguyên, nho nguyên quả và thức ăn cứng, tròn: dễ hóc." | Tránh các loại hạt, quả tròn trơn như nho, củ quả cứng; thức ăn cứng, nhỏ và tròn dễ gây sặc, nghẹn | QĐ 318, mục 3.2.4 và 4.3.3; CDC (https://www.cdc.gov/infant-toddler-nutrition/foods-and-drinks/choking-hazards.html) | Khớp |
| 22 | Năm dấu hiệu sẵn sàng | CDC nêu cả năm (dòng 4: nuốt thức ăn thay vì đẩy ra lại). QĐ 318 nêu: giữ đầu vững; ngồi có hỗ trợ; đưa tay hay đồ chơi vào miệng; mở miệng và ít dùng lưỡi đẩy ra khi được đút thìa; quan tâm khi người lớn ăn | CDC (trang chính); QĐ 318, mục 3.2.1 | Khớp; dòng 4 đã sửa chữ |
| 23 | Bốn dấu hiệu thường: mẩn đỏ, nổi mề đay, nôn, tiêu chảy | Trên da: mẩn đỏ, phát ban, nổi mề đay; tiêu hóa: nôn, tiêu chảy | QĐ 318, mục 5.4.2; NHS (https://www.nhs.uk/conditions/baby/weaning-and-feeding/food-allergies-in-babies-and-young-children/) | Khớp |
| 24 | Ba dấu hiệu nặng và hai câu của thẻ nặng | QĐ 318: sưng mặt, môi hoặc họng, khó thở, choáng váng hoặc ngất là dấu hiệu nghiêm trọng, cần đưa trẻ đến cơ sở y tế ngay. NHS: gọi cấp cứu khi môi, miệng, họng hoặc lưỡi sưng đột ngột, khó thở, da hoặc môi tím tái, lừ đừ, ngất, trẻ mềm oặt | QĐ 318, mục 5.4.2; NHS (trang chính) | Theo lời người dùng |
| 25 | `allergenNote` | Trẻ bị chàm nặng kéo dài, hoặc từng phản ứng tức thì với một thức ăn: nói chuyện với bác sĩ trước khi cho ăn các món dễ dị ứng | AAP (trang chính) | Khớp sau khi sửa chữ |

"Trang chính" là URL ghi trong `sources` của tệp. QĐ 318 được đọc từ tệp PDF mà trang trong `sources` dẫn tới.

---

### Task 1: Màu cam của Ăn dặm

**Files:**

- Modify: `lib/ui/tokens.ts` (`TOKEN_NAMES` và bảy khối của `THEMES`), `app/globals.css` (bảy khối màu), `lib/ui/categories.ts` (`CATEGORY_CHIP`, `CATEGORY_TINT`, `CATEGORY_RING`, `CATEGORIES.solids`), `components/ui/Sheet.tsx` (`CHIP`), `components/ui/ListGroup.tsx` (`CHIP_BG`)
- Test: `lib/ui/tokens.test.ts` (C1, C2), `lib/ui/contrast.test.ts`, `lib/ui/categories.test.ts`, `components/ui/sheet.test.tsx`, `components/ui/lists.test.tsx`, `components/home/quickentry.test.tsx`, `components/home/stats.test.tsx`, `components/actions/actionsheet.test.tsx`, `components/history/historylist.test.tsx`

**Interfaces:**

- Produces: token `cat-solids`, một `TokenName` và một `CategoryToken`; khóa `"cat-solids"` trong `CATEGORY_CHIP`, `CATEGORY_TINT`, `CATEGORY_RING`, `CHIP` của `Sheet` và `CHIP_BG` của `ListGroup`.

**Test seams:** không giả gì; component vẽ bằng `renderToStaticMarkup` như các test hiện có của chúng.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | mã chưa sửa | chạy các tệp test nêu ở Files | xanh | R26 (mọi loại khác giữ màu cũ) |
| C1 | — | `THEMES[theme]["cat-solids"]` với `theme` là `light`, `rose`, `peach`, `lavender`, `sea`, `dark`, `night` | `#B5490B`, `#A3420A`, `#A3420A`, `#A3420A`, `#A3420A`, `#FFA366`, `#D9895C` | R25 |
| C2 | — | đọc bảy khối màu của `app/globals.css`, theo cách của `lib/ui/tokens.test.ts:18-26` | mỗi khối khai `--color-cat-solids` với đúng giá trị của C1 cho theme đó, không kể chữ hoa hay thường | R25; T8 |
| C3 | mỗi theme | thêm `cat-solids` vào danh sách `TEXT` của `lib/ui/contrast.test.ts:6-22` | tương phản từ 4,5 trở lên trên nền trang và trên kính (đo lúc viết spec: thấp nhất 4,68 và 5,10) | R27; T8 |
| C4 | mỗi theme | thêm `cat-solids` vào danh sách nền 10% của `lib/ui/contrast.test.ts:82-88` | `ink` và `muted` từ 4,5 trở lên trên nền đó (thấp nhất đo được: 4,68) | R27; T8 |
| C5 | — | `CATEGORIES.solids` | `{ token: "cat-solids", icon: "bowl", art: "solids", label: "Ăn dặm" }` | R26; T8 |
| C6 | — | giá trị của khóa `"cat-solids"` trong `CATEGORY_CHIP`, `CATEGORY_TINT`, `CATEGORY_RING`; số khóa của mỗi bảng | `"bg-cat-solids/15 text-cat-solids"`, `"bg-bg bg-linear-to-b from-cat-solids/10 to-cat-solids/10"`, `"ring-[3px] ring-cat-solids/45"`; 10 | R25; T8 |
| C7 | `Sheet` với `iconColor="cat-solids"` (dựng như `components/ui/sheet.test.tsx:28`); `ListRow` với `icon="bowl"` và `iconColor="cat-solids"` (dựng như `components/ui/lists.test.tsx:31`) | vẽ | HTML của phiếu có `bg-cat-solids/15 text-cat-solids`; HTML của dòng có `bg-cat-solids` | R25 |
| C8 | `QuickEntrySheet` loại `solids` (test hiện có ở `components/home/quickentry.test.tsx:116-125`) | vẽ | có `bg-cat-solids/15 text-cat-solids`; không có `bg-cat-bottle/15 text-cat-bottle` | R26 |
| C9 | bảng nút cộng, dựng như `components/actions/actionsheet.test.tsx` | vẽ | ô có nhãn `Ăn dặm` mang `bg-cat-solids/15 text-cat-solids` | R26 |
| C10 | `HistoryList`, và thẻ "Gần đây" (dựng như test "Gần đây" của `components/home/stats.test.tsx`), với một log `solids` kiểu cũ (`{ food: "Cháo bí đỏ", amount: "some", isNew: false }`) | vẽ | ở cả hai nơi, dòng của log đó mang `bg-cat-solids/15 text-cat-solids` | R26 |

Các kỳ vọng hiện có đổi theo yêu cầu, không vì lý do nào khác: `lib/ui/categories.test.ts:36` (token của `solids`), ba chỗ `toHaveLength(9)` của tệp đó (dòng 90, 96, 106) thành 10, và `components/home/quickentry.test.tsx:124`.

- [x] **Step 1: Chạy các tệp test trên mã chưa sửa (G1)**

Run: `bunx vitest run lib/ui components/ui components/home/quickentry.test.tsx components/home/stats.test.tsx components/actions components/history/historylist.test.tsx`
Expected: xanh hết

- [x] **Step 2: Viết test thất bại cho C1–C10 và sửa các kỳ vọng nêu trên**

Run: lệnh của Step 1
Expected: C1–C10 và các kỳ vọng vừa sửa đỏ; phần còn lại xanh

- [x] **Step 3: Implement token và các bảng**

Notes:

- `TOKEN_NAMES`: thêm `"cat-solids"` sau `"cat-bath"` (`lib/ui/tokens.ts:49`); mỗi khối của `THEMES` thêm một dòng sau `cat-bath`.
- `app/globals.css`: thêm `--color-cat-solids` sau `--color-cat-bath` trong khối `@theme` và trong sáu khối `:root[data-theme="…"]`, viết mã màu bằng chữ thường như các dòng bên cạnh. Không thêm vào khối `@media print`.
- Tên lớp phải nằm trong mã nguồn dưới dạng chuỗi đầy đủ, như chín dòng hiện có của mỗi bảng: Tailwind chỉ sinh lớp nó đọc thấy nguyên chữ, không sinh từ chuỗi ghép.
- `CATEGORIES.solids` chỉ đổi token; icon, tranh và nhãn giữ nguyên. Không đổi dòng nào của 12 loại còn lại.
- Cột "Bữa ăn dặm" của Thống kê (`components/stats/StatsScreen.tsx:96`) giữ `var(--color-cat-bottle)`: trang Thống kê nằm ngoài spec (Non-Goals, R106). Đừng đổi nó.

- [x] **Step 4: Chạy test và kiểm kiểu**

Run: lệnh của Step 1, rồi `bun run typecheck`
Expected: xanh hết; `tsc` thoát 0, không in gì

### Task 2: Danh mục món

**Files:**

- Create: `lib/rules/weaning.ts`, `lib/rules/weaning.test.ts`, `content/foods.vi.json`, `lib/content/foods.ts`, `lib/content/foods.test.ts`
- Modify: `lib/ui/categories.ts` (thêm `FOOD_GROUP_TOKEN`), `lib/ui/categories.test.ts`

**Interfaces:**

- Produces:

```ts
// lib/rules/weaning.ts
export const FOOD_GROUPS = ["starch", "protein", "veg", "fat"] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];
export const ALLERGENS = [
  "egg",
  "milk",
  "fish",
  "shellfish",
  "peanut",
  "wheat",
  "soy",
  "sesame",
  "treenut",
] as const;
export type Allergen = (typeof ALLERGENS)[number];

// lib/content/foods.ts
export type Food = {
  id: string;
  name: string;
  group: FoodGroup;
  animal?: "flesh" | "egg" | "dairy";
  allergen?: Allergen;
};
export type FoodsContent = {
  reviewedAt: string;
  sources: { name: string; url: string }[];
  groups: { code: FoodGroup; name: string }[];
  allergens: { code: Allergen; name: string }[];
  foods: Food[];
};
export const FoodsContentSchema: z.ZodType<FoodsContent>;
export const FOODS: FoodsContent;
export function foodById(id: string): Food | undefined;

// lib/ui/categories.ts
export const FOOD_GROUP_TOKEN: Record<FoodGroup, CategoryToken>;
```

**Test seams:** không giả gì; test đọc tệp JSON thật qua `FOODS`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C11 | — | `FOOD_GROUPS`; `ALLERGENS` | `["starch", "protein", "veg", "fat"]`; `["egg", "milk", "fish", "shellfish", "peanut", "wheat", "soy", "sesame", "treenut"]` | R20, R21 |
| C12 | — | `FOODS.groups`; `FOODS.allergens` | bốn cặp theo thứ tự: `starch` "Tinh bột", `protein` "Đạm", `veg` "Rau quả", `fat` "Chất béo"; chín cặp theo thứ tự: `egg` "Trứng", `milk` "Sữa bò", `fish` "Cá", `shellfish` "Tôm, cua", `peanut` "Đậu phộng", `wheat` "Lúa mì", `soy` "Đậu nành", `sesame` "Mè", `treenut` "Hạt cây" | R20, R21; T6 |
| C13 | — | `FOODS.foods.map((f) => f.id)` | 49 `id` của bảng R22 trong spec, đúng thứ tự của bảng: 10 món Tinh bột, 12 món Đạm, 18 món Rau quả, 9 món Chất béo | R22; T6 |
| C14 | — | `name`, `group`, `animal`, `allergen` của từng món | đúng bảng R22, trừ hai tên: `lac` là `"Lạc giã nhỏ"`, `vung` là `"Vừng giã nhỏ"` | R22; T6 |
| C15 | — | các món có `animal` | `flesh`: `thit_lon`, `thit_bo`, `thit_ga`, `gan`, `ca`, `tom`, `cua`; `egg`: `trung`; `dairy`: `sua_chua`, `pho_mai`; 39 món còn lại không có `animal` | R22 |
| C16 | — | kiểm trên `FOODS` | không `id` nào lặp; `group` của mọi món có trong `groups`; `allergen` của mọi món có trong `allergens`; mỗi mã trong chín mã có ít nhất một món mang nó | R19; T6 |
| C17 | — | `FOODS.reviewedAt`; host của từng URL trong `FOODS.sources`; tên của chúng | `"2026-12-30"`; `["viendinhduong.vn", "www.healthychildren.org", "www.who.int"]`; `["Bộ Y tế (QĐ 318/2026)", "AAP", "WHO"]` | R24; T6 |
| C18 | bản sao dữ liệu của tệp, mỗi lần sửa một chỗ: thêm một khóa lạ ở tầng ngoài; thêm một khóa lạ vào một món; một món có `group: "sweet"`; một món có `id: "Cháo"`; một món có `animal: "plant"`; một món có `allergen: "gluten"`; bỏ `sources` | `FoodsContentSchema.safeParse` | thất bại ở từng trường hợp | R19 |
| C19 | — | `foodById("thit_lon")`; `foodById("mon_da_bo")` | món có `name` là `"Thịt lợn"` và `animal` là `"flesh"`; `undefined` | R13 |
| C20 | — | `FOOD_GROUP_TOKEN` | `{ starch: "cat-diaper", protein: "cat-med", veg: "cat-tummy", fat: "cat-bath" }` | R20 |

- [x] **Step 1: Viết test thất bại cho C11–C20**

Run: `bunx vitest run lib/rules/weaning.test.ts lib/content/foods.test.ts lib/ui/categories.test.ts`
Expected: C11–C20 đỏ (các tệp chưa có); các test hiện có của `categories.test.ts` xanh

- [x] **Step 2: Implement các mã, tệp nội dung, schema và `FOOD_GROUP_TOKEN`**

Notes:

- `lib/content/foods.ts` viết theo `lib/content/nutrition.ts`: schema `.strict()` ở mọi tầng, `reviewedAt` dạng `YYYY-MM-DD`, `sources` có ít nhất một dòng với `url` hợp lệ, và `FOODS` được parse một lần lúc import để tệp sai dạng làm test và build lỗi ngay.
- `group` và `allergen` của schema là enum của `FOOD_GROUPS` và `ALLERGENS`; `id` khớp `^[a-z0-9_]{1,40}$`.
- Tệp JSON: phần đầu lấy từ mục "Nội dung đã chốt"; 49 món chép từ bảng R22 của spec, mỗi món chỉ ghi `animal` và `allergen` khi bảng có. Không tự thêm, bớt hay đổi tên món nào khác.
- `scripts/copy-content.ts` tự chép mọi `content/*.vi.json` lúc build: không sửa script.

- [x] **Step 3: Chạy test và kiểm kiểu**

Run: lệnh của Step 1, rồi `bun run typecheck`
Expected: xanh hết; `tsc` thoát 0

### Task 3: Lộ trình, dấu hiệu và cổng theo tuổi

**Files:**

- Create: `content/weaning.vi.json`, `lib/content/weaning.ts`, `lib/content/weaning.test.ts`
- Modify: `lib/rules/weaning.ts` (thêm `weaningPhase`), `lib/rules/weaning.test.ts`

**Interfaces:**

- Produces:

```ts
// lib/content/weaning.ts
export type WeaningStage = {
  id: string;
  fromDay: number; // ngày tuổi, tính cả hai đầu
  toDay: number;
  mark: string;
  title: string;
  summary: string;
  meals?: { min: number; max: number };
  items: string[];
};
export type ReactionSign = { code: string; name: string; severe: boolean };
export type WeaningContent = {
  reviewedAt: string;
  sources: { name: string; url: string }[];
  stages: WeaningStage[];
  avoid: string[];
  readiness: string[];
  signs: ReactionSign[];
  severeTitle: string;
  severeBody: string;
  allergenNote: string;
};
export const WeaningContentSchema: z.ZodType<WeaningContent>;
export const WEANING: WeaningContent;

// lib/rules/weaning.ts
export type WeaningPhase = "closed" | "preview" | "open";
export function weaningPhase(ageDays: number): WeaningPhase;
```

**Test seams:** không giả gì; test đọc tệp JSON thật qua `WEANING`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C21 | — | `WEANING` | bằng đúng khối JSON `content/weaning.vi.json` của mục "Nội dung đã chốt" (so sánh sâu, từng chữ) | R23; T6, T7 |
| C22 | — | `[id, fromDay, toDay, mark, title]` của từng giai đoạn | `["truoc-6m", 0, 182, "0", "Trước 6 tháng"]`, `["6-8m", 183, 273, "6", "6–8 tháng"]`, `["9-11m", 274, 364, "9", "9–11 tháng"]`, `["12-23m", 365, 729, "12", "12–23 tháng"]`; mỗi giai đoạn bắt đầu ngay sau ngày cuối của giai đoạn trước | R23; T6 |
| C23 | — | `WEANING.signs` | bảy mã theo thứ tự `rash`, `hives`, `vomit`, `diarrhea`, `swelling`, `breathing`, `floppy`; bốn mã đầu có `severe: false`, ba mã sau `severe: true`; không mã nào lặp; mọi mã khớp `^[a-z0-9_]{1,40}$` | R23; T6 |
| C24 | bản sao dữ liệu của tệp, mỗi lần sửa một chỗ: thêm một khóa lạ ở tầng ngoài; một giai đoạn thiếu `summary`; `meals: { min: 2 }`; `fromDay: -1`; một dấu hiệu thiếu `severe`; `avoid` là một chuỗi thay vì mảng; bỏ `severeBody` | `WeaningContentSchema.safeParse` | thất bại ở từng trường hợp | R23 |
| C25 | ngày tuổi −5, 0, 152; rồi 153, 182; rồi 183, 2000 | `weaningPhase` | `"closed"` cho ba số đầu; `"preview"` cho hai số giữa; `"open"` cho hai số cuối | R1; T1 |

- [x] **Step 1: Viết test thất bại cho C21–C25**

Run: `bunx vitest run lib/content/weaning.test.ts lib/rules/weaning.test.ts`
Expected: C21–C25 đỏ; C11 của Task 2 xanh

- [x] **Step 2: Implement tệp nội dung, schema và `weaningPhase`**

Notes:

- `content/weaning.vi.json` chép đúng từng giá trị của khối JSON ở mục "Nội dung đã chốt". Dấu gạch trong "6–8", "1–2" là "–" (U+2013), không phải dấu trừ.
- `lib/content/weaning.ts` viết theo `lib/content/nutrition.ts`, `.strict()` ở mọi tầng. `items` được phép rỗng; `meals` có thể vắng; `fromDay`, `toDay`, `min`, `max` là số nguyên không âm.
- `weaningPhase` chỉ nhận ngày tuổi (R1): `closed` khi dưới 153, `preview` khi 153–182, `open` khi từ 183. Khóa thử trước của R5 không thuộc mốc A; đừng đọc `localStorage` ở đây.
- Không nối hai tệp nội dung vào màn nào: người dùng đầu tiên của chúng là `describeLog` ở plan A2.

- [x] **Step 3: Chạy test của task và kiểm kiểu**

Run: lệnh của Step 1, rồi `bun run typecheck`
Expected: xanh hết; `tsc` thoát 0

- [x] **Step 4: Toàn bộ test trước khi sang plan A2**

Run: `bun run test`
Expected: không test nào đỏ; dòng `Tests` lớn hơn 2995. Bước kiểm cuối của mốc A (build, CSS đã build) nằm ở plan A2, Task 5

---

## Execution Log

- 2026-12-30 · Cả plan: tên mỗi test mới bắt đầu bằng `A1 C…` (plan A2 dùng `A2 …`), vì hai plan của mốc A cùng đánh số từ C1 và luật 3 cần số dòng nằm trong tên test.
- 2026-12-30 · Task 1, C3 và C4: dòng Cases bảo thêm `cat-solids` vào hai danh sách có sẵn của `lib/ui/contrast.test.ts`, mà hai danh sách đó sinh tên test từ một mẫu chung, nên tên test của C3 là `cat-solids reads at ≥ 4.5:1 on the page and on glass` và của C4 là `ink and muted read at ≥ 4.5:1 on the 10% tint of cat-solids` (mỗi cái 7 lần, một lần cho mỗi theme), không mang số dòng; ghi chú ngay trên mỗi phần tử nêu `plan A1, C3` và `C4`. Không viết thêm test trùng.
- 2026-12-30 · Task 2 và Task 3: hai tệp `content/*.vi.json` được dựng bằng script đọc thẳng khối JSON của mục "Nội dung đã chốt" và bảng R20, R21, R22 của spec (hai tên `lac`, `vung` đổi theo Spec Deviations), không gõ lại bằng tay; khối so sánh của C21 trong `lib/content/weaning.test.ts` cũng lấy từ khối JSON đó. Bảng 49 món trong `lib/content/foods.test.ts` thì gõ tay từ spec, và khớp với tệp ngay lần chạy đầu. Không chữ nào của nội dung bị sửa.
- 2026-12-30 · Sau khi xong cả mốc A, soát chéo (một subagent Fable đọc diff của cả nhánh và thử làm hỏng mã): A1 C18 và C24 không bắt được một schema quên `.strict()` ở tầng giữa (giai đoạn, dấu hiệu, `meals`, nguồn, cặp nhóm, cặp chất dễ dị ứng) hay sai hai đầu của mẫu `id`. Đã thêm khẳng định vào đúng hai test đó (commit `4a63a6b`). Không dòng Cases nào bị đổi hay nới; hai tệp nội dung khớp khối đã chốt và bảng R22 (subagent so lại bằng script).
