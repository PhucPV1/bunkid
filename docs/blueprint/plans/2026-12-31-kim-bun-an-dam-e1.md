# Kim Bun — Ăn dặm, plan E1: ghi phản ứng sau ăn, thẻ hỏi lại, gợi ý đọc hồ sơ dị ứng Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, ở pha `open`: bảng nút cộng có ô "Phản ứng" mở phiếu chọn món và dấu hiệu, với thẻ đỏ "Gọi 115" khi có dấu hiệu nặng; trong 24 giờ sau một bữa có món mới, Hôm nay hỏi bé có gì lạ không; và "Tuần này nên thử" bỏ các món mà hồ sơ dị ứng của bé nhắc tới. Từ đây luật "không gợi ý món cùng nhóm với món từng gây phản ứng" của mốc D mới có dữ liệu để chạy: mốc E phải lên app trước ngày tuổi 183.

**Architecture:** Luật thuần ở hai tệp mới, `lib/rules/reaction.ts` (món ứng viên, dựng `details`, bữa cần hỏi lại) và `lib/rules/allergyProfile.ts` (đọc chữ tự do của hồ sơ). Phiếu nằm trong `QuickActionsProvider` như mọi phiếu ghi nhanh: context có thêm `openReaction`, nhận nơi mở phiếu và tự tìm ứng viên trong danh sách 72 giờ nó đang có. Bảng nút cộng có thêm một loại hành động; `InstantType` không đổi, nên không phiếu cũ nào phải biết tới phản ứng. Không nơi nào trong plan này gọi danh sách cả đời của R18.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-e`, tạo từ `main` tại `4587a09` (298 tệp test, 3461 test, `tsc` sạch).

**Các plan của mốc E** (spec §7.9; một unit, chạy lần lượt trên cùng nhánh, lên `main` cùng một lần):

| Plan | Nội dung | File |
| --- | --- | --- |
| Plan E1 | Phiếu "Phản ứng sau ăn" và ô "Phản ứng"; thẻ hỏi lại ở Hôm nay; "Tuần này nên thử" đọc hồ sơ dị ứng | `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-e1.md` |
| Plan E2 | Trang Bé đã thử; hộp nhỏ của một món; sửa và xóa món của nhà; kiểm cuối của cả mốc E | `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-e2.md`, trang fixture ở `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-e2-fixture.tsx.txt` |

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

- Tên mỗi test mới bắt đầu bằng `E1/G…` hoặc `E1/C…`, ví dụ `E1/C7: …`. Số dòng chạy liền qua cả plan: G1, C1–C29.
- Dữ liệu giả lấy từ `lib/rules/testMeals.ts` (`NOW` là 10:00 ngày 30/12/2026 giờ Việt Nam, `TODAY`, `bowl`, `logAt`, `mealOn`, `logOn`, `weekOfMeals`, `PACK`, `TYPED_MEAL`, `UNREADABLE_MEAL`). "Bữa [a, b*]" là một log `solids` có món `a` và `b`, dấu `*` là món mang `fresh: true`; `bowl` chỉ nhận mã món của danh mục, nên bữa có món mang `fresh` hay món của nhà thì viết `details` tại chỗ. "Phản ứng [a]" là một log `reaction` với `{ foods: [{ id: a }], signs: ["rash"] }`. "id chao" và "own {uuid}" là `foodKey` của món.
- `components/home/homescreen.test.tsx` có đồng hồ riêng, không phải `NOW`: giờ của các bữa trong tệp đó tính từ đồng hồ của nó; pha đặt bằng `state.weaningOpen`.
- Các lớp ghi trong Notes lấy từ bản vẽ (khung "Ghi phản ứng sau ăn" và "4A · Hỏi lại sau món mới"). Viết mỗi lớp thành chuỗi nguyên trong mã.
- Plan này không đụng database (loại log `reaction` đã có từ mốc A), không chạy lệnh `supabase` nào, không đọc tệp `.env*` nào và không có bước trình duyệt: phần đi thử nằm ở Task 5 của plan E2.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Phiếu "Phản ứng sau ăn" và ô "Phản ứng" | Bấm nút cộng, "Phản ứng": chọn món của 48 giờ qua, chọn dấu hiệu, lưu được; dấu hiệu nặng thì có thẻ "Gọi 115"; Nhật ký có bản ghi đó | R55, R56, R61, R117; R57 (ô của bảng nút cộng, và cách mở từ một bữa hoặc một món); T9 (ô "Phản ứng"), T18 |
| 2 — Thẻ hỏi lại ở Hôm nay | Sau một bữa có món mới, Hôm nay hỏi "Bun vừa thử trứng lần đầu…"; "Không có gì" tắt thẻ trên máy đó, "Ghi phản ứng" mở phiếu với món mới chọn sẵn | R59, R60, R57 (thẻ hỏi lại); phần của R60 trong R122; T19 |
| 3 — Gợi ý đọc hồ sơ dị ứng | "Tuần này nên thử" bỏ nhóm và món mà hồ sơ dị ứng nhắc tới, và in lại chữ của hồ sơ dưới danh sách | quyết của người dùng 2026-12-31 (xem Spec Deviations) |
| Not in this plan |  | R41, R50–R54, R57 (nút "Ghi phản ứng" của R54), R75 (dòng "Bé đã thử"), phần `/an-dam/da-thu` của R2, R3, R7, R70, T14 (sửa, xóa), T16, T17, T31, đi thử trên trình duyệt: plan E2. T20, T30: mốc F. M4, M6: người dùng. Mọi R, T, M còn lại: mốc A–D (đã dựng) hoặc F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R78 không nhắc tới hồ sơ dị ứng (`babies.allergies`, chữ tự do) | Khi hồ sơ có chữ: gợi ý không lấy món thuộc nhóm dễ dị ứng mà hồ sơ nhắc tới, và dưới danh sách in nguyên văn chữ của hồ sơ | Hồ sơ ghi "dị ứng đạm sữa bò" mà app vẫn gợi ý sữa chua là sai. Chữ không dấu hoặc chữ lạ thì app không nhận ra, nên vẫn cần dòng nhắc | user, 2026-12-31 |
| Như trên | Món có tên trong hồ sơ cũng bị bỏ, kể cả món không thuộc nhóm nào ("thịt bò", "bí đỏ"). Không hiểu câu phủ định: "không dị ứng sữa" vẫn làm mất nhóm sữa | Cùng một ý với quyết ở trên; nhầm về phía bỏ bớt thì không hại | gap filled — assistant |
| R12 cho một log phản ứng tối đa 10 món; R55 không nói chọn nhiều hơn thì sao | "Lưu" báo "Chọn tối đa 10 món" và không ghi gì | Lưu quá số đó ra một log mà mọi màn ghi "Bản ghi không hợp lệ" (như R130 với bữa ăn) | gap filled — assistant |
| R59: thẻ hiện khi bữa có món mới; không nói khi không món mới nào còn trong danh mục | Không có thẻ | Không còn tên nào để hỏi | gap filled — assistant |
| R60 không nói thẻ ra sao ở pha khác | Thẻ chỉ có ở pha `open` | Mục 7.5 là của pha đó; R107 giữ nguyên Hôm nay ở pha khác | gap filled — assistant |
| R57: "phiếu theo trường hợp trống" khi bữa vừa bị xóa | Ứng viên được tìm trong danh sách 72 giờ của máy vào lúc phiếu mở, theo mã của bữa; phiếu đang mở thì không đổi nữa | Phản ứng của bé có thật dù bữa bị xóa trong lúc đang ghi | gap filled — assistant |
| §5.4: hết mỗi mốc có kiểm trên trang fixture | Plan này kết thúc bằng kiểu, test và build; đi thử làm một lần cho cả mốc ở Task 5 của plan E2 | Hai plan chạy liền nhau trên một nhánh | assistant |

## Contracts with Other Plans

**Consumes, đã trên `main`:** `lib/rules/logDetails.ts` (`mealDetails`, `foodKey`, `detailsSchemas`, `type ReactionFood`, `type ReactionDetails`), `lib/content/foods.ts` (`FOODS`, `foodById`), `lib/content/weaning.ts` (`WEANING`: `signs`, `severeTitle`, `severeBody`), `lib/rules/undo.ts` (`instantToast`), `lib/data/logs.ts` (`useAddInstant`), `lib/data/storedTime.ts`, `lib/hooks/useStoredTime.ts`, `lib/rules/foodTips.ts`, `components/weaning/FoodTips.tsx`, `components/weaning/RoadScreen.tsx`, `lib/ui/categories.ts` (`CATEGORIES.reaction`).

**Produces, cho plan E2:** `lib/rules/reaction.ts`: `type ReactionChoice`. Context của `QuickActionsProvider`: `openReaction(from?)`, với `from` là `{ meal }` hoặc `{ food }`. Test nào thay `@/components/actions/QuickActions` mà vẽ Hôm nay phải có `openReaction`.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Phiếu "Phản ứng sau ăn" và ô "Phản ứng"

**Files:**

- Create: `lib/rules/reaction.ts`, `components/weaning/ReactionSheet.tsx`
- Modify: `lib/rules/quickActions.ts`, `components/actions/ActionSheet.tsx`, `components/actions/QuickActions.tsx`
- Test: `lib/rules/reaction.test.ts` (mới), `components/weaning/reactionsheet.test.tsx` (mới), `components/actions/quickactionsreaction.test.tsx` (mới), `lib/rules/quickActions.test.ts`, `components/actions/actionsheet.test.tsx`

**Interfaces:**

- Consumes: `mealDetails`, `foodKey`, `type ReactionFood`, `type ReactionDetails`, `foodById`, `WEANING`, `useAddInstant`, `TimeChips`, `timeChipError`, `instantToast`, `CATEGORIES.reaction`.
- Produces:

```ts
// lib/rules/reaction.ts
// R57: a food the sheet offers: its key (foodKey), what is saved of it, and its name.
export type ReactionChoice = { key: string; food: ReactionFood; name: string };
// The foods of one meal, in its order, and the keys of its new ones. A food the catalogue no longer has is left
// out; a meal typed by hand, or one that cannot be read, has none.
export function foodsOfMeal(details: unknown): { foods: ReactionChoice[]; fresh: string[] };
// R57: the foods of the meals that started in the last 48 hours, the newest meal first, each food once.
export function recentFoods(logs: readonly LogLike[], now: Date): ReactionChoice[];
// R55: what "Lưu" writes, or the one line that stops it. chosen: keys; signs: codes, in any order.
export function buildReaction(input: {
  foods: readonly ReactionChoice[]; chosen: readonly string[]; signs: readonly string[]; note: string;
}): { ok: true; details: ReactionDetails } | { ok: false; message: string };

// components/weaning/ReactionSheet.tsx. chosen: the keys chosen when the sheet opens.
export function ReactionSheet(props: {
  babyId: string; userId: string; foods: readonly ReactionChoice[]; chosen: readonly string[];
  onSaved: (saved: { id: string; type: "reaction"; details: ReactionDetails; at: Date }) => void;
  onClose: () => void;
}): ReactElement;

// lib/rules/quickActions.ts: QuickAction has one more kind, with no field of its own: kind: "reaction".

// components/actions/QuickActions.tsx: one more function in the context.
// R57: where the sheet is asked for: a meal by its log id (its new foods are chosen), or one food (chosen).
// Without it: the meals of the last 48 hours, nothing chosen.
export type ReactionFrom = { meal: string } | { food: ReactionChoice };
//   openReaction: (from?: ReactionFrom) => void;
```

**Test seams:** `reactionsheet.test.tsx` theo `components/weaning/mealsheet.test.tsx`: `useAddInstant` là hàm theo dõi, `react` qua `withKeptState`, `Sheet` và `TimeChips` thật, đồng hồ ở `NOW`. `quickactionsreaction.test.tsx` dùng các seam của `components/actions/quickactionsundo.test.tsx:16-37` (danh sách 72 giờ là `state.rows`), thêm `react` qua `withKeptState` và `@/components/weaning/ReactionSheet` là một bản ghi lại props; test gọi hàm của context rồi vẽ lại provider.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | `details` của: bữa [chao, bi_do*, mon_da_bo]; bữa chỉ có `PACK` mang `fresh`; `TYPED_MEAL`; `UNREADABLE_MEAL` | `foodsOfMeal` | `{ foods: [{ key: "id chao", food: { id: "chao" }, name: "Cháo" }, { key: "id bi_do", food: { id: "bi_do" }, name: "Bí đỏ" }], fresh: ["id bi_do"] }`; một món có `food` `{ own: PACK.own, name: "Bột gói gạo sữa" }` và `fresh` là khóa của nó; hai lần sau `{ foods: [], fresh: [] }` | R57, R12, R13 |
| C2 | theo thứ tự này: bữa [trung, chao] bắt đầu 47 giờ trước `NOW`; bữa [chao, bi_do] 2 giờ trước; bữa [ca] đúng 48 giờ trước; bữa [tom] 48 giờ 1 phút trước; bữa kiểu cũ, một log `bottle` và phản ứng [cua] 1 giờ trước | `recentFoods` | tên lần lượt "Cháo", "Bí đỏ", "Trứng", "Cá" | R57; T18 |
| C3 | ba món, chưa chọn gì; chọn một món, chưa có dấu hiệu; chưa chọn món, có "rash"; chọn cả 11 món của một danh sách 11 món, có "rash" | `buildReaction` | `message` lần lượt "Chọn món", "Chọn ít nhất một dấu hiệu", "Chọn món", "Chọn tối đa 10 món" | R55; T18 |
| C4 | ứng viên [Cháo, `PACK`, Bí đỏ]; `chosen` `["id bi_do", "id chao"]`; `signs` `["swelling", "rash"]`; `note` "  quanh miệng "; rồi `note` "   " | `buildReaction` | `details` là `{ foods: [{ id: "chao" }, { id: "bi_do" }], signs: ["rash", "swelling"], note: "quanh miệng" }`; lần sau không có khóa `note`; cả hai qua `detailsSchemas.reaction` | R55, R12; T18 |
| C5 | — | `quickActionsFor(true)`, `quickActionsFor(false)` | nhóm "Khác" của lần đầu là "Triệu chứng", "Phản ứng", "Nhiệt độ", "Uống nước", "Ghi chú", và mục thứ hai là `{ key: "reaction", label: "Phản ứng", kind: "reaction", group: "other", category: "reaction" }`; lần sau vẫn là chính `QUICK_ACTIONS`, không có mục đó | R61, R107; T9 |
| C6 | `QuickActionGrid` với `weaningOpen`, rồi không có prop đó | vẽ; bấm ô thứ hai của "Khác" | "Khác" có năm ô, ô thứ hai là "Phản ứng" với tranh `symptom` trong vòng `bg-cat-solids/15 text-cat-solids`, và `onPick` nhận mục `reaction`; lần sau không có "Phản ứng" | R61, R107; T9 |
| C7 | `ActionSheet` vẽ trong provider thật, `state.rows` như C14 | gọi `onPick` của `QuickActionGrid` (đọc từ `children` mà `Sheet` nhận) với mục `reaction`; vẽ lại | `onClose` được gọi một lần; có đúng một `ReactionSheet`, với `foods` là "Trứng", "Cháo", "Bí đỏ" và `chosen` `[]`; không có `QuickEntrySheet` | R57, R61 |
| C8 | `ReactionSheet` với ứng viên [Cháo, Bí đỏ], `chosen` `["id bi_do"]` | vẽ | phiếu "Phản ứng sau ăn", `art` "symptom", `iconColor` "cat-solids", `dirty` `false`; "Món nào?" có "Cháo" (`aria-pressed="false"`) và "✓ Bí đỏ" (`"true"`); "Bé bị gì?" có đúng bảy chip theo thứ tự `WEANING.signs`; ô "Ghi chú" có `maxLength` 200; "Lúc nào?"; nút "Lưu" không bị khóa; không có "Gọi 115" | R55, R57; T18 |
| C9 | như C8 | bấm "Mẩn đỏ"; bấm "Khó thở"; bấm "✓ Khó thở" | sau lần 1 không có "Gọi 115", `dirty` `true`; sau lần 2 có một khối `role="alert"` với `bg-danger-soft`, `severeTitle`, `severeBody` và `<a href="tel:115"` "Gọi 115" có `bg-danger-solid`, `text-on-danger`, `min-h-11`, nút "Lưu" không bị khóa; sau lần 3 khối đó mất | R56; T18 |
| C10 | như C8 | bỏ "✓ Bí đỏ" rồi "Lưu"; chọn lại "Bí đỏ" rồi "Lưu" | dòng lỗi `role="alert"` "Chọn món", rồi "Chọn ít nhất một dấu hiệu"; không lần nào ghi | R55; T18 |
| C11 | như C8, đã chọn "Mẩn đỏ", gõ ghi chú "quanh miệng" | "Lưu"; lần ghi xong với mã "r1"; ở một phiếu khác lần ghi lỗi | một lần ghi `{ type: "reaction", details: { foods: [{ id: "bi_do" }], signs: ["rash"], note: "quanh miệng" }, at: NOW }`; `onSaved` nhận `{ id: "r1", type: "reaction", details: như trên, at: NOW }`, rồi `onClose` được gọi; khi lỗi thì có dòng lỗi của `toVietnameseError` và phiếu không đóng | R55, R113; T18 |
| C12 | như C11, "Giờ khác" là một giờ sau `NOW` | "Lưu" | "Giờ ghi không được ở tương lai"; không ghi | R116; T18 |
| C13 | `ReactionSheet` với ứng viên rỗng | vẽ; bấm "Khó thở" | "Chưa có bữa ăn dặm nào trong 2 ngày qua." thay cho các chip món; nút "Lưu" bị khóa trước và sau lần bấm; sau lần bấm vẫn có "Gọi 115" | R56, R57, R117; T18 |
| C14 | provider với `role` "member" và `state.rows`: bữa m1 [trung*, chao] 3 giờ trước, `created_by` người khác; bữa m2 [bi_do] 30 giờ trước | `openReaction()`; `openReaction({ meal: "m1" })`; `openReaction({ meal: "da_xoa" })`; `openReaction({ food: Trứng })`; rồi gọi `onSaved` mà `ReactionSheet` nhận, rồi `onClose` | `ReactionSheet` nhận lần lượt: tên "Trứng", "Cháo", "Bí đỏ" và `chosen` `[]`; "Trứng", "Cháo" và `["id trung"]`; `[]` và `[]`; "Trứng" và `["id trung"]`. `onSaved` với log của C11 hiện toast "Đã ghi Phản ứng sau ăn · bí đỏ · mẩn đỏ · quanh miệng lúc 10:00" có nút "Hoàn tác" xóa đúng "r1". Sau `onClose` không còn phiếu | R55, R57, R117; T18 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/reaction.test.ts lib/rules/quickActions.test.ts components/actions components/weaning/reactionsheet.test.tsx`
Expected: C1–C14 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết luật, phiếu, rồi nối vào bảng nút cộng**

Notes:

- Kỳ vọng có sẵn đổi theo: test "B4a C6" (`lib/rules/quickActions.test.ts:137-158`): 14 thành 15, "Khác" có thêm "Phản ứng", và vòng lặp cuối bỏ qua cả khóa "reaction". Test "B4a C7" (`components/actions/actionsheet.test.tsx:267-282`): "Khác" có năm ô, cả bảng 15 nút; test "B4a C9" (`:315-321`): năm ô.
- `QUICK_ACTIONS` không đổi: nhiều test ghim vị trí trong mảng đó. Mục mới chỉ có trong danh sách của `quickActionsFor(true)` (`lib/rules/quickActions.ts:186-194`), đứng ngay sau `symptom`.
- `ActionSheet` (`components/actions/ActionSheet.tsx:218-222`) gọi `openReaction()` không tham số.
- `openReaction` tính ứng viên và món chọn sẵn từ `rows` của provider ngay lúc được gọi rồi giữ chúng trong state: một log mới tới trong lúc phiếu đang mở không làm chip nhảy chỗ. Từ một `onClick` phải gọi `() => openReaction()`: sự kiện bấm sẽ thành `from`.
- Phiếu dựng như `MealSheet`: `form` `flex flex-col gap-4 pt-1`, nhãn `FIELD_LABEL`, dòng lỗi và nút "Lưu" ở chân phiếu. Hai bộ chip xuống dòng được (`flex flex-wrap gap-2`, `role="group"` có `aria-label`), chip như các chip chất dễ dị ứng của `components/weaning/OwnFoodSheet.tsx`. Ô "Ghi chú" là `textarea` hai dòng như `components/quick/NoteFields.tsx`.
- Thẻ nặng: `flex flex-col gap-3 rounded-[22px] bg-danger-soft p-4 text-danger-ink`; tiêu đề `text-base leading-[22px] font-bold`; câu dưới `text-[15px] leading-5`; liên kết `inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-danger-solid px-5 text-[15px] font-semibold text-on-danger` với icon `phone` 18.
- `dirty` khi tập món đang chọn khác lúc mở, có dấu hiệu, có ghi chú, hoặc giờ khác "Bây giờ".
- Phản ứng ghi qua outbox như mọi log ghi nhanh (`useAddInstant`): không cần mạng.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Thẻ hỏi lại ở Hôm nay

**Files:**

- Create: `components/home/ReactionAskCard.tsx`
- Modify: `lib/rules/reaction.ts`, `lib/data/storedTime.ts`, `components/home/HomeScreen.tsx`
- Test: `lib/rules/reaction.test.ts`, `lib/data/storedTime.test.ts`, `components/home/reactionask.test.tsx` (mới), `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: Task 1 `foodsOfMeal`, `openReaction`; `useStoredTime`, `detailsSchemas.reaction`.
- Produces:

```ts
// lib/rules/reaction.ts
// R59: the meal Hôm nay asks about: of the meals with a new food that started in the last 24 hours, the latest;
// null when there is none, or when a reaction to one of its new foods has started since. foods: the names of its
// new foods in lower case, joined by ", ".
export type ReactionAsk = { mealId: string; startedAt: string; foods: string };
export function reactionAsk(logs: readonly (LogLike & { id: string })[], now: Date): ReactionAsk | null;
// R60: the two lines of the card.
export function reactionAskText(ask: ReactionAsk, babyName: string, now: Date): { title: string; sub: string };

// lib/data/storedTime.ts. R59: "kb.weaning.reactionAskedAt.{id of the meal's log}".
export function reactionAskedKey(logId: string): string;

// components/home/ReactionAskCard.tsx. No hook.
export function ReactionAskCard(props: { title: string; sub: string; onNothing: () => void; onReaction: () => void }): ReactElement;
```

**Test seams:** luật thuần và thẻ: không thay gì. `homescreen.test.tsx`: context giả (`:94-111`) thêm `openReaction` là hàm theo dõi; `useStoredTime` giả (`:83-88`) ghi lại khóa được hỏi, và trả đúng giá trị của khóa có trong `state.stored`, kể cả `undefined`; khóa không có thì `null` như hôm nay.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | test có sẵn "B4b G4, C1/G4" của `components/home/homescreen.test.tsx:672-679`, danh sách trong ngày thêm một bữa [trung*] | thêm ", E1/G1" vào tên | vẫn xanh: ở mọi pha `useWeaningLogs` không được gọi | R18, §5.1; T19 |
| C15 | bữa a [trung*, chao] 3 giờ trước `NOW`; bữa b [bi_do*] 5 giờ trước; bữa c [chao] 1 giờ trước | `reactionAsk` | `{ mealId: "a", startedAt: giờ của a, foods: "trứng" }` | R59; T19 |
| C16 | một bữa [trung*] đúng 24 giờ trước; rồi 24 giờ 1 phút trước | `reactionAsk` | có; `null` | R59; T19 |
| C17 | các bữa của C15, thêm: phản ứng [trung] cùng giờ với a; phản ứng [chao] sau a; phản ứng [trung] trước a; một log `reaction` không đọc được sau a | `reactionAsk`, mỗi lần một log thêm | `null` (b không được hỏi thay); còn lại đều vẫn hỏi về a | R59; T19 |
| C18 | bữa [trung*, `PACK`*, mon_da_bo*]; bữa chỉ có [mon_da_bo*] | `reactionAsk` | `foods` "trứng, bột gói gạo sữa"; `null` | R60, R13 |
| C19 | bữa [trung*] lúc 09:10 hôm nay; lúc 20:30 hôm qua | `reactionAskText` với "Bun" | "Bun vừa thử trứng lần đầu" cả hai lần; "Lúc 09:10. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?"; "Lúc 20:30 hôm qua. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?" | R60; T19 |
| C20 | — | `reactionAskedKey("m1")` | "kb.weaning.reactionAskedAt.m1" | R59 |
| C21 | `ReactionAskCard` với hai dòng của C19 | vẽ; bấm từng nút | tranh `solids` trong vòng `bg-cat-solids/15`; tiêu đề là `h2`; hai nút cạnh nhau, "Không có gì" rồi "Ghi phản ứng" (`bg-accent`); mỗi nút gọi đúng hàm của nó một lần | R60; T19 |
| C22 | `HomeScreen`, pha mở, có đợt ốm đang mở kèm lời nhắc đóng, và một bữa [trung*] trong ngày | vẽ | thẻ đứng sau `CloseReminder` và trước `StatusCardView`, đúng một thẻ | R60; T19 |
| C23 | như C22 | bấm "Không có gì"; bấm "Ghi phản ứng" | thời điểm được lưu dưới `kb.weaning.reactionAskedAt.{id của bữa}` với giờ của trang; `openReaction` được gọi một lần với `{ meal: id của bữa }` | R57, R59, R60; T19 |
| C24 | như C22: khóa đó đã có thời điểm; khóa đó chưa đọc xong (`at` `undefined`) | vẽ | cả hai lần không có thẻ | R59, R122; T19 |
| C25 | như C22: `state.weaningOpen` `false`; pha mở nhưng danh sách chưa tải | vẽ | cả hai lần không có thẻ, và `useStoredTime` không được hỏi với khóa nào bắt đầu bằng "kb.weaning" | R107 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/rules/reaction.test.ts lib/data/storedTime.test.ts components/home`
Expected: G1 xanh; C15–C25 đỏ (dòng nào chỉ nói "không có thẻ" thì viết chung một test với C22 làm đối chứng để nó đỏ); mọi test có trước vẫn xanh.

- [x] **Step 2: Viết luật, thẻ, rồi đặt thẻ vào Hôm nay**

Notes:

- Chỉ xét bữa có món mới muộn nhất (R59): bữa đó đã được trả lời thì không có thẻ, không lùi về bữa trước.
- `HomeScreen` tính `reactionAsk` từ `rows` khi `actions.weaningOpen`, không thì `null`; gọi `useStoredTime` ở mọi lần vẽ, với khóa `null` khi không có bữa nào để hỏi, và chỉ vẽ thẻ khi `at` là `null`. localStorage bị chặn thì `mark` vẫn giữ câu trả lời tới khi trang được tải lại (R122): hook có sẵn làm việc đó.
- Vị trí: giữa `CloseReminder` và nhánh `failed` (`components/home/HomeScreen.tsx:141-150`).
- Thẻ: `glass flex flex-col gap-3 rounded-[26px] p-4`; hàng đầu `flex items-start gap-3` với vòng `flex size-10 shrink-0 items-center justify-center rounded-full` cộng `CATEGORY_CHIP["cat-solids"]`, `ArtIcon` 26; tiêu đề `text-base leading-[22px] font-bold text-ink`; dòng dưới `text-[13px] leading-[18px] text-muted`; hai `Button` cỡ `md` trong `grid grid-cols-2 gap-2`, "Không có gì" kiểu `secondary`.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: "Tuần này nên thử" đọc hồ sơ dị ứng

**Files:**

- Create: `lib/rules/allergyProfile.ts`
- Modify: `lib/rules/foodTips.ts`, `components/weaning/FoodTips.tsx`, `components/weaning/RoadScreen.tsx`
- Test: `lib/rules/allergyProfile.test.ts` (mới), `lib/rules/foodTips.test.ts`, `components/weaning/foodtips.test.tsx`, `components/weaning/roadscreen.test.tsx`

**Interfaces:**

- Consumes: `ALLERGENS`, `type Allergen`, `FOODS`, `baby.allergies`.
- Produces:

```ts
// lib/rules/allergyProfile.ts. text: babies.allergies, typed by the family. It is read as whole words, upper and
// lower case alike, however its accents were typed; words without their accents are not recognised.
// The groups of common allergens it names, in the order of ALLERGENS.
export function profileAllergens(text: string | null): Allergen[];
// Whether it names that food of the catalogue. A name with a comma ("Mì, nui") counts by either part.
export function profileNamesFood(text: string | null, foodName: string): boolean;

// The words of each group: this list, as it stands.
const WORDS: Record<Allergen, readonly string[]> = {
  egg: ["trứng"],
  milk: ["sữa", "phô mai", "lactose"],
  fish: ["cá", "hải sản"],
  shellfish: ["tôm", "cua", "ghẹ", "hải sản"],
  peanut: ["đậu phộng", "lạc"],
  wheat: ["lúa mì", "bột mì", "mì", "gluten"],
  soy: ["đậu nành", "đậu tương", "đậu phụ", "đậu hũ"],
  sesame: ["mè", "vừng"],
  treenut: ["hạt", "óc chó", "hạnh nhân"],
};

// lib/rules/foodTips.ts: one more argument. Left out, null or blank: the tips are what they were.
export function foodTips(logs: readonly LogLike[], profile?: string | null): FoodTip[];
// components/weaning/FoodTips.tsx: one more prop, profile: string | null.
```

**Test seams:** như các tệp test có sẵn của ba nơi đó; luật thuần không thay gì.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C26 | "Dị ứng đạm sữa bò"; cùng câu đó ở dạng NFD; "đậu phộng, trứng"; "HẢI SẢN"; "các loại hạt"; "Sữa đậu nành"; "cà chua"; "nổi mề đay"; "mẹ dị ứng"; "di ung sua bo"; "Không có"; `null` | `profileAllergens` | `["milk"]`; `["milk"]`; `["egg", "peanut"]`; `["fish", "shellfish"]`; `["treenut"]`; `["milk", "soy"]`; rồi `[]` ở cả sáu lần sau | quyết của người dùng (xem Spec Deviations) |
| C27 | không có bữa nào, hồ sơ lần lượt là: "Dị ứng đạm sữa bò, lúa mì"; "thịt lợn, cháo"; "hải sản, trứng, sữa, lạc, mì, đậu nành, mè, hạt"; "Không có"; "  "; `null`. Rồi `weekOfMeals(TODAY)` với hồ sơ "sữa, mì, cá" | `foodTips` | `id`: "thit_lon", "ca", "chao"; "thit_bo", "mi_nui", "bot_gao"; "thit_lon", "chao"; ba lần sau "thit_lon", "mi_nui", "chao"; lần cuối "thit_ga", "tom", "bot_gao" | như C26 |
| C28 | `FoodTips` với ba gợi ý, `profile` "Dị ứng đạm sữa bò"; rồi `null`; rồi "  " | vẽ | dòng cuối của mục là "Hồ sơ dị ứng: Dị ứng đạm sữa bò" (`font-semibold text-warn`), sau hai câu lưu ý; hai lần sau không có "Hồ sơ dị ứng" | như C26 |
| C29 | `RoadScreen` ở pha mở, danh sách rỗng, bé có `allergies` "lúa mì"; rồi `allergies` `null` | vẽ | gợi ý là "Thịt lợn", "Cá", "Cháo" và có "Hồ sơ dị ứng: lúa mì"; lần sau "Thịt lợn", "Mì, nui", "Cháo" và không có dòng đó | như C26 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/allergyProfile.test.ts lib/rules/foodTips.test.ts components/weaning`
Expected: C26–C29 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết phép đọc hồ sơ và nối vào gợi ý**

Notes:

- So từ: đưa cả hai bên về NFC, chữ thường (`toLocaleLowerCase("vi")`), thay mọi chuỗi ký tự không phải chữ hay số bằng một dấu cách, thêm dấu cách hai đầu, rồi tìm cụm từ có dấu cách hai đầu. Nhờ vậy "cá" không khớp "cà chua" hay "các", "mè" không khớp "mề đay" hay "mẹ".
- `foodTips` (`lib/rules/foodTips.ts:55-58`): thêm hai điều kiện vào phép lọc các món còn chọn được, cạnh điều kiện về phản ứng. Đó là chuyện an toàn của bé: đừng lọc ở component.
- `RoadScreen` (`components/weaning/RoadScreen.tsx:32-35`) đưa `baby.allergies` cho cả luật lẫn `FoodTips`; nó vào danh sách phụ thuộc của `useMemo`.
- Mục không có gợi ý nào thì vẫn không hiện, kể cả dòng hồ sơ.

- [x] **Step 3: Chạy cả bộ test và build, soát bảng Requirement Coverage, đặt Status**

Run: `bun run typecheck && bun run test && bun run build > "${TMPDIR:-/tmp}/kb-e1-build.log" 2>&1; echo "exit $?"`
Expected (dòng của build: not run here): `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3461; `exit 0`. Đặt `TMPDIR` là thư mục nháp của phiên.

Theo luật 6: với từng yêu cầu và từng test của bảng, nêu test đã chứng minh nó và kết quả. Báo cáo nêu rõ rằng chưa có gì của plan này được xem trên trình duyệt (việc đó ở Task 5 của plan E2) và nhánh chưa gộp, chưa đẩy. Status của spec để nguyên.

---

## Execution Log

- 2026-12-31 · Task 1: Step 1 và Step 3 đúng như Expected (Step 1: C1–C14 đỏ, cùng ba test cũ mà Notes bảo đổi kỳ vọng; Step 3: `tsc` sạch, 301 tệp / 3476 test). C14 có thêm một test: log mới tới trong lúc phiếu đang mở không làm chip nhảy chỗ. Giới hạn 10 món do schema phán, như `MealSheet` làm với 20 món.
- 2026-12-31 · Task 2: Step 1 và Step 3 đúng như Expected (Step 1: G1 xanh với bữa có món mới thêm vào danh sách, C15–C25 đỏ; Step 3: `tsc` sạch, 302 tệp / 3488 test). Thẻ có `text-balance` ở tiêu đề và `gap-0.5` giữa hai dòng, như thẻ nhắc đóng đợt ốm ngay trên nó.
- 2026-12-31 · Task 3: Step 1 và Step 3 đúng như Expected (Step 1: C26–C29 đỏ; Step 3: `tsc` sạch, 303 tệp / 3495 test, build thoát 0 với `/an-dam` và `/an-dam/lo-trinh`). `profileNamesFood` có test riêng, mang số C27.
