# Kim Bun — Ăn dặm, plan E2: trang Bé đã thử, hộp nhỏ của một món, sửa món của nhà, kiểm cuối mốc E Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, trang Ăn dặm có dòng "Bé đã thử" mở ra một trang cho thấy chín nhóm dễ dị ứng đang ở trạng thái nào và mọi món theo bốn nhóm chất, món nào đã thử, món nào từng gây phản ứng. Bấm một món thì thấy lần đầu ăn, số lần, phản ứng gần nhất; từ đó ghi được phản ứng, và sửa hoặc xóa được món của nhà. Cuối plan, cả mốc E được build và đi thử trên trình duyệt.

**Architecture:** Luật thuần ở một tệp mới, `lib/rules/triedFoods.ts`, dựng trên `foodHistory`, `latestReactions` và `allergenStates` có sẵn: nó trả đúng những gì trang vẽ. Trang có component gác theo pha như `RoadPage`, đọc danh sách cả đời của R18 và danh sách món của nhà. Hộp nhỏ là `Popup` có sẵn; "Ghi phản ứng" gọi `openReaction` của plan E1. Sửa món của nhà là một phiếu riêng dùng chung phần thân với phiếu thêm món, ghi thẳng lên server như phiếu đó.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-e`, làm tiếp ngay sau plan E1 trên cùng nhánh. Nhánh chưa gộp vào `main`, chưa đẩy.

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

- Tên mỗi test mới bắt đầu bằng `E2/G…` hoặc `E2/C…`, ví dụ `E2/C7: …`. Số dòng chạy liền qua cả plan: G1, C1–C33.
- Dữ liệu giả lấy từ `lib/rules/testMeals.ts`, như plan E1 (`NOW` là 10:00 ngày 30/12/2026 giờ Việt Nam). "Bữa [a, b] ngày 23/12" là `mealOn` của ngày đó với `bowl(a, b)`; `bowl` chỉ nhận mã món của danh mục, nên bữa có món của nhà thì viết `details` tại chỗ; "phản ứng [a]" là `logOn` loại `reaction` với `{ foods: [{ id: a }], signs: ["rash"] }`, món của nhà thì là `{ own, name }`; `TUẦN` là `weekOfMeals(TODAY)`.
- Ba món của nhà dùng trong bảng, là các dòng của `own_foods`: `GÓI` (`PACK.own`, "Bột gói gạo sữa", Tinh bột và Đạm, Sữa bò), `BÁNH` ("Bánh ăn dặm", Tinh bột, Lúa mì), `SÚP` ("Súp bí đỏ hộp", Rau quả và Chất béo, Sữa bò), như `lib/data/ownFoods.test.ts:71-89`.
- Ngày sinh dùng với `NOW`: "2026-06-01" (212 ngày tuổi), "2026-06-30" (183), "2026-07-30" (153), "2026-07-31" (152), "2026-08-20" (132). "Khóa xem thử bật" như `turnTryOutOn` của `components/weaning/weaningpage.test.tsx:90-97`.
- Các lớp ghi trong Notes lấy từ bản vẽ (khung "5A · Lưới theo nhóm chất"). Viết mỗi lớp thành chuỗi nguyên trong mã.
- Plan này không đụng schema: bảng `own_foods` và quyền sửa, xóa của mọi thành viên đã có từ mốc A. Không chạy lệnh `supabase` nào, không đọc tệp `.env*` nào.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Trang Bé đã thử | Từ trang Ăn dặm bấm "Bé đã thử" mở được trang có chín nhóm dễ dị ứng, dòng "Hồ sơ dị ứng" và mọi món theo bốn nhóm chất | R50, R51, R52, R53, R75 (dòng "Bé đã thử"); phần trang này của R2, R3, R7, R18, R70, R119, R123; T2, T21 và T31 cho trang này; T16; T17 (trừ hộp nhỏ) |
| 2 — Hộp nhỏ của một món | Bấm một món thấy lần đầu, số lần, phản ứng gần nhất, và ghi được phản ứng cho món đó | R54 (trừ nút "Sửa món"), R57 (nút "Ghi phản ứng"); T17 (hộp nhỏ) |
| 3 — Sửa, xóa món của nhà | Từ hộp nhỏ của một món của nhà, sửa tên, nhóm, chất dễ dị ứng, hoặc xóa món; các bữa đã ghi giữ nguyên | R41, R54 (nút "Sửa món"); T14 (sửa và xóa) |
| 4 — Món của nhà vừa sửa | Sửa chất dễ dị ứng của một món của nhà thì chín nhóm và "Tuần này nên thử" theo ngay, kể cả với các bữa và phản ứng đã ghi | phần của R51 cho món của nhà (xem Spec Deviations) |
| 5 — Kiểm cuối mốc E | Kiểu sạch, mọi test xanh, build thoát 0; đi thử cả plan E1 và plan này trên trang fixture, ở cả hai bề rộng điện thoại | §5.4 |
| Not in this plan |  | R55–R57, R59–R61, R117, R122, T9, T18, T19: plan E1. T20, T30: mốc F. M4, M6: người dùng, sau khi mốc E lên `main`. Mọi R, T, M còn lại: mốc A–D (đã dựng) hoặc F |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R53: `y` là số món danh mục cộng "số món của nhà thuộc hàng đó"; món của nhà đã xóa mà còn trong bữa vẫn hiện | `y` là số chip của hàng, kể cả các món đã xóa đó; `x` là số chip đã thử | Đếm khác số chip đang thấy thì `x` có thể lớn hơn `y` | gap filled — assistant |
| R53 nói màu của món từng phản ứng và của món đã thử; không nói món có cả hai | Món từng phản ứng luôn vẽ "! " và vẫn được đếm là đã thử khi có trong một bữa | Phản ứng là điều cần thấy trước | gap filled — assistant |
| R53 không nói tới món của nhà chỉ còn tên trong một phản ứng (món và mọi bữa có nó đã bị xóa) | Không có chip cho món đó; dòng phụ của trang vẫn đếm nó | Phản ứng không giữ nhóm chất, không biết đặt món vào hàng nào | gap filled — assistant |
| R54: món chưa thử ghi "{Tên bé} chưa thử món này."; không nói khi món đó từng phản ứng (bữa có nó đã bị xóa) | Có cả câu đó lẫn dòng "Phản ứng …" | Không giấu một phản ứng đã ghi | gap filled — assistant |
| R52: dòng "Hồ sơ dị ứng" dẫn tới `/khan-cap` | Dẫn tới `/khan-cap?tu=da-thu`: nút quay lại ở đó là "Bé đã thử" | Không có `tu` thì quay lại rơi vào Chăm sóc | gap filled — assistant |
| R115 nói phiếu chỉ có món danh mục khi `own_foods` chưa tải; không nói tới trang này | Trang vẫn hiện; món của nhà nào có trong bữa thì hiện theo bản chụp của bữa, và chưa có nút "Sửa món" | Danh sách bữa đã đủ để vẽ phần lớn trang | gap filled — assistant |
| R51 nói "`allergens` của món của nhà"; R41 nói sửa món không đổi log nào. Không nói chín nhóm theo dòng vừa sửa hay theo bản chụp trong bữa (mã hôm nay: theo bản chụp) | Món còn trong danh sách thì theo dòng hiện tại, cả ở "Tuần này nên thử"; món đã xóa thì theo bản chụp của bữa. Log vẫn không đổi. Làm ở một task riêng (Task 4) để bỏ ra được | Ba mẹ sửa món để thêm "Sữa bò" sau một lần phản ứng mà app vẫn gợi ý sữa chua thì hại bé; cùng hướng với hai quyết của người dùng ngày 2026-12-31 về gợi ý | gap filled — assistant |
| R41 không nói khi món vừa bị máy khác xóa | "Lưu món" báo "Món này vừa bị xóa trên máy khác."; "Xóa món" coi như xong | Câu lỗi chung nói về quyền, sai chuyện | gap filled — assistant |
| R41 không nói lúc mất mạng | Như R40: cả "Lưu món" và "Xóa món" bị khóa, có dòng "Cần có mạng để lưu món của nhà." | "Cùng các ô và các câu của R40" | gap filled — assistant |
| T20: đo ở 375 và 390 px, 7 theme; §5.4: trang fixture | Bước đi thử đo hai bề rộng trong theme đang dùng và nhìn thêm Ban đêm; cả 7 theme là việc của mốc F. Bản build của bước đó trỏ Supabase tới một địa chỉ không ai nghe, và trang fixture tự trả lời các yêu cầu tới `own_foods` | Bắt lỗi bố cục sớm; không yêu cầu nào được tới database thật | assistant |

## Contracts with Other Plans

**Consumes, từ plan E1:** `lib/rules/reaction.ts` (`type ReactionChoice`), `openReaction({ food })` của context; `components/home/ReactionAskCard.tsx` và phiếu phản ứng chỉ được đi thử ở Task 5. `foodTips(logs, profile)` được Task 4 thêm một tham số.

**Consumes, đã trên `main`:** `lib/rules/weaningHistory.ts` (`foodHistory`, `latestReactions`, `allergenStates`, `triedCount`), `lib/rules/meal.ts` (`catalogueChoices`, `ownChoices`, `type OwnFoodLike`), `lib/content/foods.ts` (`FOODS`, `foodById`, `foodGroupName`), `lib/data/weaning.ts` (`useWeaningLogs`), `lib/data/ownFoods.ts`, `components/weaning/OwnFoodSheet.tsx`, `components/ui/Popup.tsx`, `components/ui/Sheet.tsx`, `components/weaning/RoadPage.tsx` (mẫu gác theo pha).

**Produces, cho mốc F:** `/an-dam/da-thu`, `lib/nav.ts`: `WEANING_TRIED`. Sau plan này mọi trang và phiếu mà T20 đo đều đã có.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Trang Bé đã thử

**Files:**

- Create: `app/an-dam/da-thu/page.tsx`, `components/weaning/TriedPage.tsx`, `components/weaning/TriedScreen.tsx`, `components/weaning/TriedFoods.tsx`, `lib/rules/triedFoods.ts`
- Modify: `components/weaning/WeaningScreen.tsx`, `lib/nav.ts`, `sw/sw.template.js`
- Test: `lib/rules/triedFoods.test.ts` (mới), `components/weaning/triedpage.test.tsx` (mới), `components/weaning/triedscreen.test.tsx` (mới), `components/weaning/triedfoods.test.tsx` (mới), `components/weaning/weaningscreen.test.tsx`, `lib/nav.test.ts`, `components/nav/backlinks.test.tsx`, `scripts/sw.test.ts`

**Interfaces:**

- Consumes: `allergenStates`, `foodHistory`, `latestReactions`, `triedCount`, `catalogueChoices`, `ownChoices`, `useWeaningLogs`, `useOwnFoods`, `useWeaningPhase`, `StatusChip`, `ListGroup`, `ListRow`.
- Produces:

```ts
// lib/rules/triedFoods.ts. logs: the whole-life list of R18, of any type and in any order.
// R51: one of the nine rows of "Nhóm dễ dị ứng", in the order of allergenStates.
export type AllergenRow = {
  code: Allergen; name: string; detail: string | null;
  chip: { text: "Có phản ứng" | "Ổn" | "Chưa thử"; tone: "danger" | "good" | "neutral" };
};
export function allergenRows(logs: readonly LogLike[]): AllergenRow[];
// R53: a chip of "Theo nhóm chất", and the four rows of chips. own: a food of the family's own.
export type BookFood = { key: string; name: string; own: boolean; state: "reacted" | "tried" | "untried" };
export type BookRow = { group: FoodGroup; tried: number; foods: BookFood[] };
// ownFoods: the family's list; [] while it has not loaded.
export function bookRows(logs: readonly LogLike[], ownFoods: readonly OwnFoodLike[]): BookRow[];

// lib/nav.ts. R70, R75. "/an-dam/da-thu" is a BackPage: back to "Ăn dặm". backFor("/khan-cap") knows tu=da-thu.
// label "Bé đã thử", href "/an-dam/da-thu", icon "star", color "cat-solids".
export const WEANING_TRIED: NavItem;

// components/weaning/TriedFoods.tsx. No hook.
export function AllergenList({ rows }: { rows: AllergenRow[] }): ReactElement;
export function BookRows(props: { rows: BookRow[]; onPick: (key: string) => void }): ReactElement;
// components/weaning/TriedScreen.tsx: the page. components/weaning/TriedPage.tsx: that page where the phase is
// open; in preview it goes to /an-dam, in closed to /suc-khoe (R2, R3).
export function TriedScreen({ baby }: { baby: Baby }): ReactElement;
export function TriedPage({ baby, member }: { baby: Baby; member: FamilyMember }): ReactElement;
```

**Test seams:** `triedpage.test.tsx` như `components/weaning/roadpage.test.tsx`, với `./TriedScreen` là một bản ghi lại props. `triedscreen.test.tsx`: `@/lib/data/weaning` (`useWeaningLogs`) và `@/lib/data/ownFoods` (`useOwnFoods`) ghi lại tham số và trả `state.logs`, `state.own`; `@/components/actions/QuickActions` có `openReaction` là hàm theo dõi; `react` qua `withKeptState`; `BookRows` được ghi lại props mà vẫn được vẽ. Luật thuần và `TriedFoods`: không thay gì.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | danh sách rỗng | `allergenRows` | chín dòng theo thứ tự "Trứng", "Sữa bò", "Cá", "Tôm, cua", "Đậu phộng", "Lúa mì", "Đậu nành", "Mè", "Hạt cây"; mọi dòng `detail` `null`, `chip` `{ text: "Chưa thử", tone: "neutral" }` | R51, R119; T16, T17 |
| C2 | bữa [trung] 23/12, bữa [trung, chao] 24/12, bữa [sua_chua] 25/12; phản ứng [sua_chua] 25/12 với `signs` `["vomit", "rash"]`; rồi cùng log đó với `signs` `["la_lam"]` | `allergenRows` | dòng đầu "Sữa bò", `detail` "Sữa chua 25/12: nôn", `chip` "Có phản ứng" (`danger`); dòng hai "Trứng", "Đã ăn 2 lần", "Ổn" (`good`); bảy dòng sau "Chưa thử". Lần sau `detail` của dòng đầu là "Sữa chua 25/12" | R51; T16, T17 |
| C3 | danh sách rỗng, không món của nhà | `bookRows` | bốn hàng theo R20 có 10, 12, 18, 9 món đúng thứ tự danh mục, mọi món "untried", `tried` 0 | R53, R119; T17 |
| C4 | `TUẦN` thêm phản ứng [sua_chua] ngày 30/12 | `bookRows` | `tried` là 1, 5, 1, 1; "Cháo", "Thịt lợn" là "tried", "Sữa chua" là "reacted", "Ngô" là "untried" | R53; T17 |
| C5 | món của nhà `GÓI`, `BÁNH`, `SÚP`; một bữa có Cháo và bản chụp của `GÓI`; hai bữa có một món của nhà không còn trong danh sách (nhóm Đạm), bữa mới ghi tên "Cháo tươi SG" và đứng trước bữa cũ ghi "Cháo tươi"; một phản ứng [khoai_lang] | `bookRows` | `tried` của Tinh bột là 2, "Khoai lang" là "reacted"; sau các món danh mục: hàng Tinh bột có "Bánh ăn dặm" ("untried") rồi "Bột gói gạo sữa" ("tried"), hàng Đạm có "Cháo tươi SG" ("tried"), hàng Rau quả có "Súp bí đỏ hộp" ("untried"); cả bốn có `own` `true` | R53; T17 |
| C6 | như C5 nhưng danh sách món của nhà là `[]` | `bookRows` | vẫn có "Bột gói gạo sữa" và "Cháo tươi SG", không có hai món kia | R53, R115 |
| C7 | `BookRows` với hàng Tinh bột của C5 | vẽ; bấm "Ngô" | nhãn "Tinh bột" có chấm `bg-cat-diaper` và "· đã thử 2 trên 12 món"; "✓ Cháo" có `bg-ink text-bg`; "! Khoai lang" có `bg-danger-soft text-danger-ink`; "Ngô" có `glass`; hai món của nhà có nhãn "của nhà"; mỗi chip là `<button type="button"` có `aria-haspopup="dialog"`; `onPick` được gọi một lần với "id ngo" | R53; T17 |
| C8 | `AllergenList` với kết quả của C2 | vẽ | chín `<li`, không `<a`, không `<button`; "Sữa chua 25/12: nôn" có `font-semibold text-danger`, "Đã ăn 2 lần" có `text-muted`; ba kiểu nhãn có `bg-danger-soft`, `bg-good-soft`, `bg-line` | R51; T17 |
| C9 | `TriedScreen`, danh sách là của C4, `allergies` "Đậu phộng"; rồi `allergies` `null` | vẽ | tiêu đề "Bé đã thử", dòng "8 món · 1 món có phản ứng", nút quay lại "Ăn dặm" tới `/an-dam`; theo thứ tự: "Nhóm dễ dị ứng", câu `allergenNote`, liên kết `href="/khan-cap?tu=da-thu"` với "Hồ sơ dị ứng" và "Đậu phộng", "Theo nhóm chất". Lần sau dòng đó ghi "Chưa ghi". `useWeaningLogs` và `useOwnFoods` được hỏi với ("b1", `true`) | R18, R50, R52; T17 |
| C10 | `TriedScreen`, danh sách rỗng | vẽ | dòng "Chưa thử món nào"; chín nhãn "Chưa thử"; không chip nào có "✓" hay "!" | R50, R119; T17 |
| C11 | `state.logs` là: đang tải; chờ mạng; lỗi mà chưa có dữ liệu; lỗi nhưng còn giữ danh sách của C4; đã tải nhưng `state.own` lỗi | vẽ | lần lượt: khung chờ (`kb-pulse`); "Cần mạng để tải các món bé đã thử. Trang sẽ tự tải khi có mạng lại."; thẻ `role="alert"` có nút "Thử lại" gọi `refetch`; trang đầy đủ của C9; trang đầy đủ. Ba lần đầu không có dòng phụ và không có "Theo nhóm chất"; tiêu đề luôn có | R115, R123, R127; T17 |
| C12 | trang `/an-dam/da-thu`: bé "2026-07-31" (152), "2026-07-30" (153), "2026-06-30" (183); bé "2026-08-20" với khóa xem thử bật, `role` "member", rồi "owner" | vẽ | `RedirectTo` tới `/suc-khoe`; tới `/an-dam`; `TriedScreen`; `RedirectTo` tới `/suc-khoe`; `TriedScreen` | R2, R3, R5; T2 |
| C13 | — | `activeTab("/an-dam/da-thu")`; `backFor("/an-dam/da-thu")`; `backFor("/khan-cap", tu=da-thu)` | "health"; `{ href: "/an-dam", label: "Ăn dặm" }`; `{ href: "/an-dam/da-thu", label: "Bé đã thử" }` | R70, R52; T21 |
| C14 | service worker như test "C1/C3" của `scripts/sw.test.ts` | cài | kho có "/an-dam/da-thu" | R7; T31 |
| C15 | `WeaningScreen`: danh sách cả đời là của C4; danh sách đó chưa tải | vẽ | khối cuối trang có "Bé đã thử" (`/an-dam/da-thu`, icon `star`, `bg-cat-solids`) rồi "Lộ trình", cùng một danh sách; dòng phụ của "Bé đã thử" là "8 món · 1 món có phản ứng"; lần sau không có dòng phụ. `useWeaningLogs` được hỏi với ("b1", `true`) | R18, R75, R123; T21 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/nav.test.ts scripts/sw.test.ts lib/rules/triedFoods.test.ts components/nav components/weaning`
Expected: C1–C15 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Đọc hướng dẫn, rồi dựng trang**

Notes:

- Đọc `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` trước khi viết trang. Trang theo mẫu `app/an-dam/lo-trinh/page.tsx`, component gác theo mẫu `components/weaning/RoadPage.tsx`.
- Kỳ vọng có sẵn đổi theo: bảng `tab` ở `lib/nav.test.ts:390-410` thêm `"/an-dam/da-thu": "health"` và 14 thành 15; `BACK_FOR` ở `components/nav/backlinks.test.tsx:31` thêm `["components/weaning/TriedScreen.tsx", "/an-dam/da-thu"]`; test "C1/C9" (`components/weaning/weaningscreen.test.tsx:212-218`) nay thấy `useWeaningLogs` được hỏi đúng một lần với ("b1", `true`).
- `bookRows`: món của nhà trong `ownFoods` lấy tên và nhóm của dòng đó; món của nhà chỉ còn trong bữa lấy bản chụp của bữa gần nhất và đứng ở hàng của nhóm đầu tiên của nó theo R20. Cả hai loại xếp chung theo tên như `ownChoices` (`lib/rules/meal.ts:169`), sau các món danh mục.
- Danh sách cả đời có thể tới vài nghìn log: `TriedScreen` và `WeaningScreen` tính những gì đọc từ nó trong `useMemo`.
- `BookRows`: mỗi hàng `flex flex-col gap-2`; nhãn `flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-muted`, chấm `size-2 rounded-full` cộng `FOOD_GROUP_DOT`, phần đếm `font-medium`; chip `inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-[15px] whitespace-nowrap` trong `flex flex-wrap gap-2`. Kiểu của từng trạng thái và nhãn "của nhà" như chip của `components/weaning/FoodChooser.tsx:166-203`. Chip ở đây mở hộp nhỏ chứ không bật tắt, nên không có `aria-pressed`.
- `AllergenList`: `glass overflow-hidden rounded-[22px]`, mỗi dòng `flex min-h-[52px] items-center gap-3 border-b border-line px-4 py-1.5 last:border-b-0`, tên `text-base text-ink`, dòng phụ 13 px, rồi `StatusChip`.
- Trang: khung như `RoadScreen`; hai mục cách nhau 22 px, hàng nhóm cách nhau 14 px; trạng thái chưa có dữ liệu theo thứ tự của `components/stats/StatsScreen.tsx:149-160`.

- [x] **Step 3: Chạy cả bộ test, rồi build**

Run: `bun run typecheck && bun run test && bun run build > "${TMPDIR:-/tmp}/kb-e2-build.log" 2>&1; echo "exit $?"; grep "/an-dam" "${TMPDIR:-/tmp}/kb-e2-build.log"`
Expected (các dòng của build: not run here): `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; `exit 0`; ba dòng có `○ /an-dam`, `○ /an-dam/da-thu`, `○ /an-dam/lo-trinh`. Đặt `TMPDIR` là thư mục nháp của phiên.

---

### Task 2: Hộp nhỏ của một món

**Files:**

- Create: `components/weaning/FoodPopup.tsx`
- Modify: `lib/rules/triedFoods.ts`, `components/weaning/TriedScreen.tsx`
- Test: `lib/rules/triedFoods.test.ts`, `components/weaning/foodpopup.test.tsx` (mới), `components/weaning/triedscreen.test.tsx`

**Interfaces:**

- Consumes: Task 1 `type BookFood`; plan E1 `type ReactionChoice`, `openReaction`; `Popup`, `Button`, `formatDayFull`, `formatDayShort`.
- Produces:

```ts
// lib/rules/triedFoods.ts
// R54: what the popup of a food says. tried: whether a meal of the list has it. lines: one a paragraph. note: the
// note of its latest reaction, as written.
export type FoodFacts = { tried: boolean; lines: string[]; note: string | null };
export function foodFacts(key: string, logs: readonly LogLike[], babyName: string): FoodFacts;

// components/weaning/FoodPopup.tsx. A button whose callback is null is not drawn.
export function FoodPopup(props: {
  name: string; facts: FoodFacts;
  onReaction: (() => void) | null; onEdit: (() => void) | null; onClose: () => void;
}): ReactElement;
```

**Test seams:** như Task 1; `triedscreen.test.tsx` ghi lại props của `FoodPopup` mà vẫn vẽ nó.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C16 | các bữa và phản ứng của C2, phản ứng có `signs` `["rash", "swelling"]` và `note` "quanh miệng"; thêm phản ứng [thit_bo] 26/12 với `signs` `["la_lam"]`, không bữa nào có Thịt bò | `foodFacts` của "id trung", "id sua_chua", "id ngo", "id thit_bo" với "Bun" | `{ tried: true, lines: ["Lần đầu 23/12/2026", "Đã ăn 2 lần"], note: null }`; `{ tried: true, lines: ["Lần đầu 25/12/2026", "Đã ăn 1 lần", "Phản ứng 25/12: mẩn đỏ; sưng mặt, môi, lưỡi hoặc họng"], note: "quanh miệng" }`; `{ tried: false, lines: ["Bun chưa thử món này."], note: null }`; `{ tried: false, lines: ["Bun chưa thử món này.", "Phản ứng 26/12"], note: null }` | R54, R13; T17 |
| C17 | `FoodPopup` "Sữa chua" với kết quả thứ hai của C16, có `onReaction`, `onEdit` `null` | vẽ; bấm "Ghi phản ứng" | hộp có tiêu đề "Sữa chua", ba dòng theo thứ tự rồi "quanh miệng" trên một dòng riêng, rồi nút "Ghi phản ứng" (`bg-accent`, `w-full`), rồi "Đã hiểu"; không có "Sửa món"; `onReaction` được gọi một lần | R54; T17 |
| C18 | `FoodPopup` "Súp bí đỏ hộp" chưa thử, `onReaction` `null`, có `onEdit` | vẽ | có "Sửa món" (`glass`, `w-full`) trên "Đã hiểu"; không có "Ghi phản ứng" | R54; T17 |
| C19 | `TriedScreen` với C5 và món của nhà của C5 | gọi `onPick` mà `BookRows` nhận với "id chao"; gọi `onClose` của hộp; `onPick` với khóa của `GÓI`, rồi `onReaction` của hộp; `onPick` với khóa của "Cháo tươi SG"; `onPick` với khóa của `SÚP`; mỗi lần vẽ lại | hộp "Cháo" có "Đã ăn 1 lần", có `onReaction`, không có `onEdit`; sau `onClose` không còn hộp; hộp "Bột gói gạo sữa" có cả hai, và sau `onReaction` hộp mất, `openReaction` được gọi một lần với `{ food: { key: khóa của GÓI, food: { own: PACK.own, name: "Bột gói gạo sữa" }, name: "Bột gói gạo sữa" } }`; hộp "Cháo tươi SG" chỉ có `onReaction`; hộp "Súp bí đỏ hộp" có "Bun chưa thử món này." và chỉ có `onEdit` | R54, R57; T17 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/triedFoods.test.ts components/weaning`
Expected: C16–C19 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết hộp nhỏ và nối vào trang**

Notes:

- `FoodPopup` dùng `Popup` nguyên vẹn (giữ nút "Đã hiểu" của nó). Hai nút nằm cuối phần nội dung, `mt-4 flex flex-col gap-2`, cỡ mặc định, `block`. "Đã hiểu" cách nút trên nó đúng như `Popup` đang đặt.
- Đóng hộp trước rồi mới mở phiếu, trong cùng một lần bấm: hộp và phiếu đều là `dialog` mở bằng `showModal()`, hộp còn mở thì nó nằm trên phiếu.
- Hộp giữ khóa của món, không giữ dữ liệu: ghi xong một phản ứng thì chip và lần mở hộp sau tự đúng, vì danh sách cả đời nhận log mới ngay.
- `onEdit` có khi món còn trong `own_foods`; nó được nối ở Task 3. Trong task này nó chỉ đóng hộp.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 3: Sửa và xóa món của nhà

**Files:**

- Create: `components/weaning/OwnFoodEditSheet.tsx`, `components/weaning/OwnFoodForm.tsx` (phần thân chung của hai phiếu; chữ ký tùy người dựng)
- Modify: `components/weaning/OwnFoodSheet.tsx`, `components/weaning/TriedScreen.tsx`, `components/ui/Sheet.tsx`, `lib/data/ownFoods.ts`, `lib/data/errors.ts`
- Test: `components/weaning/ownfoodeditsheet.test.tsx` (mới), `components/weaning/ownfoodsheet.test.tsx`, `components/weaning/triedscreen.test.tsx`, `components/ui/sheet.test.tsx`, `lib/data/ownFoods.test.ts`, `lib/data/errors.test.ts`

**Interfaces:**

- Consumes: `ownFoodDraftError`, `ownFoodInput`, `useOnline`, `type OwnFoodRow`; Task 2 `FoodPopup`.
- Produces:

```ts
// lib/data/ownFoods.ts. R17, R41: written on the server, online only, like useAddOwnFood.
export function useUpdateOwnFood(babyId: string): UseMutationResult<OwnFoodRow, unknown, { id: string; input: OwnFoodInput }>;
export function useDeleteOwnFood(babyId: string): UseMutationResult<void, unknown, string>;

// components/ui/Sheet.tsx: SheetAsk has one more key, optional: body?: string, the line under the question.

// components/weaning/OwnFoodEditSheet.tsx. R41: the sheet "Món của nhà" for a food that is there already.
// taken: the names of the other foods. onDone: saved, deleted or closed.
export function OwnFoodEditSheet(props: {
  babyId: string; food: OwnFoodRow; taken: readonly string[]; onDone: () => void;
}): ReactElement;
```

**Test seams:** `ownfoodeditsheet.test.tsx` theo `components/weaning/ownfoodsheet.test.tsx:16-49`, với `useUpdateOwnFood` và `useDeleteOwnFood` là hàm theo dõi. `ownFoods.test.ts` thêm `update`, `delete` vào các tên của `chain` (`:30-42`).

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `OwnFoodSheet` (thêm món) | vẽ | không có "Xóa món"; các ô trống; và mọi test có sẵn của `ownfoodsheet.test.tsx`, `mealsheet.test.tsx`, `components/history/logedit-meal.test.tsx` xanh mà không sửa seam nào | R39, R40 |
| C20 | server trả `GÓI` đã đổi tên; server trả lỗi 23505; server trả lỗi PGRST116 (không còn dòng nào) | `mutationFn` của `useUpdateOwnFood` với `{ id, input }` | gọi `own_foods`: `update` với `{ name, groups, allergens }`, `eq("id", id)`, `select`, `single`; trả dòng mới; hai lần sau ném đúng lỗi đó | R41, R111; T14 |
| C21 | danh sách đang giữ [`GÓI`, `BÁNH`] | `onSuccess` của `useUpdateOwnFood` với `GÓI` đã đổi tên; của `useDeleteOwnFood` với mã của `BÁNH` | danh sách thành [`GÓI` mới, `BÁNH`]; rồi [`GÓI`]; mỗi lần danh sách bị đánh dấu đọc lại, và không chờ lần đọc đó | R41; T14 |
| C22 | server trả không lỗi (kể cả khi dòng đã mất từ trước); server trả lỗi | `mutationFn` của `useDeleteOwnFood` | gọi `own_foods`: `delete`, `eq("id", id)`, không đụng bảng nào khác; xong; lần sau ném đúng lỗi | R41; T14 |
| C23 | lỗi có `code` "PGRST116"; "23505"; lỗi mạng | `ownFoodErrorText` | "Món này vừa bị xóa trên máy khác."; "Đã có món tên này"; "Mất kết nối mạng, thử lại sau." | R41, R111 |
| C24 | `Sheet` với `ask` có `body` "Các bữa đã ghi vẫn giữ nguyên."; `ask` không có `body` | vẽ | bảng hỏi có dòng đó và `aria-describedby`; lần sau như hôm nay | R41 |
| C25 | `OwnFoodEditSheet` với `GÓI`, `taken` ["Bánh ăn dặm"] | vẽ | phiếu "Món của nhà" với "Bột gói gạo sữa" trong ô tên, "✓ Tinh bột", "✓ Đạm", "✓ Sữa bò" đang chọn; `dirty` `false`; nút "Lưu món" và nút chữ "Xóa món" (`text-danger!`) | R41; T14 |
| C26 | như C25 | đổi tên thành "Bột gói", bỏ "✓ Đạm", "Lưu món"; rồi ở bốn phiếu khác: giữ nguyên mọi ô; tên " bánh ĂN dặm "; tên trống; lần ghi lỗi | `dirty` thành `true`, ghi `{ id: PACK.own, input: { name: "Bột gói", groups: ["starch"], allergens: ["milk"] } }`, xong thì `onDone`; giữ nguyên thì vẫn ghi, không báo trùng tên; "Đã có món tên này" và "Nhập tên món", đều không ghi; lần ghi lỗi thì có dòng lỗi và phiếu không đóng | R40, R41; T14 |
| C27 | như C25 | "Xóa món"; "Giữ lại"; "Xóa món" lần nữa rồi "Xóa món" trong bảng hỏi | bảng hỏi "Xóa món này?" với "Các bữa đã ghi vẫn giữ nguyên.", nút "Xóa món" và "Giữ lại"; "Giữ lại" thì bảng mất, không xóa gì; lần sau xóa đúng `PACK.own` một lần, xong thì `onDone`; khi lỗi thì có dòng lỗi và phiếu không đóng | R41; T14 |
| C28 | như C25, mất mạng; rồi có mạng nhưng một lần ghi đang chạy | vẽ; gọi `onSubmit` của form | "Lưu món" và "Xóa món" bị khóa, có "Cần có mạng để lưu món của nhà."; lần sau cả hai bị khóa, không có dòng đó; cả hai lần không ghi gì | R40, R41; T14 |
| C29 | `TriedScreen` của C19, hộp "Bột gói gạo sữa" đang mở | gọi `onEdit` của hộp; gọi `onDone` mà `OwnFoodEditSheet` nhận | hộp mất, `OwnFoodEditSheet` nhận `food` là `GÓI` và `taken` là tên của `BÁNH` và `SÚP`; sau `onDone` không còn phiếu | R41, R54; T14 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/data components/ui/sheet.test.tsx components/weaning components/history/logedit-meal.test.tsx`
Expected: G1 xanh; C20–C29 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết hai lần ghi, phiếu sửa, rồi nối vào trang**

Notes:

- Hai phiếu là hai component, mỗi cái gọi hook ghi của mình rồi vẽ `OwnFoodForm`: phiếu thêm món đang được `MealSheet` và `LogEditSheet` vẽ trong các test thay `@/lib/data/ownFoods` bằng đúng một hook, nên nó không được gọi hai hook mới (G1). Khi tách phần thân, giữ thứ tự các `useState` như hôm nay: `mealsheet.test.tsx` phân biệt state theo thứ tự gọi.
- `dirty` so với những gì phiếu mở ra đã có, không so với ô trống. Thứ tự nhóm và chất dễ dị ứng không tính là khác.
- Chỉ `ConfirmPanelProps` đang có `body` (`components/ui/Sheet.tsx:257-259`): chuyển nó lên `SheetAsk` (`:27-33`). "Xóa món" theo cách của "Xóa bản ghi" (`components/history/LogEditSheet.tsx:486-528`).
- `useDeleteOwnFood` không coi "không còn dòng nào" là lỗi: món đã được xóa từ máy khác, đúng điều người dùng muốn. `useUpdateOwnFood` thì để `single()` báo lỗi PGRST116.
- Không ghi hay sửa log nào: các bữa giữ bản chụp của chúng (R41). "Bát gần đây" có món đã xóa tự mất theo R120.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Chín nhóm và gợi ý theo món của nhà vừa sửa

**Files:**

- Modify: `lib/rules/weaningHistory.ts`, `lib/rules/triedFoods.ts`, `lib/rules/foodTips.ts`, `components/weaning/TriedScreen.tsx`, `components/weaning/RoadScreen.tsx`
- Test: `lib/rules/weaningHistory.test.ts`, `lib/rules/foodTips.test.ts`, `components/weaning/triedscreen.test.tsx`, `components/weaning/roadscreen.test.tsx`

**Interfaces:**

- Consumes: `ownChoices`, `type OwnFoodLike`, `useOwnFoods`; plan E1 `foodTips(logs, profile)`.
- Produces: một tham số nữa ở cuối ba hàm:

```ts
// ownFoods: the family's list. A food still in it carries the allergens, and in a row the name, the list gives it
// now; one that is not carries what its latest meal kept. Left out or []: all three answer as before.
export function allergenStates(logs: readonly LogLike[], ownFoods?: readonly OwnFoodLike[]): AllergenState[];
export function allergenRows(logs: readonly LogLike[], ownFoods?: readonly OwnFoodLike[]): AllergenRow[];
export function foodTips(logs: readonly LogLike[], profile?: string | null, ownFoods?: readonly OwnFoodLike[]): FoodTip[];
```

**Test seams:** như các tệp test có sẵn; `roadscreen.test.tsx` thêm `@/lib/data/ownFoods` (`useOwnFoods`) ghi lại tham số và trả `state.own`, mặc định chưa tải.

**Cases** (`GÓI CŨ` là bản chụp của `GÓI` trong một bữa ghi trước khi sửa: cùng mã và tên, `allergens` rỗng):

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C30 | bữa [`GÓI CŨ`] 23/12 và 24/12; phản ứng [`GÓI CŨ`] 24/12 với `signs` `["vomit"]` | `allergenStates` với danh sách [`GÓI`]; không có danh sách | dòng đầu `{ code: "milk", state: "reacted", food: "Bột gói gạo sữa", day: "24/12", sign: "nôn" }`, tám dòng sau "untried"; lần sau cả chín "untried" | R51 |
| C31 | một bữa [`PACK`] 23/12; danh sách có dòng cùng mã, tên "Bột gói", `allergens` `["wheat"]`; rồi danh sách `[]`; rồi chỉ có phản ứng [`GÓI CŨ`] của C30, với dòng "Bột gói" đó | `allergenStates` | "wheat" "tried" 1 bữa và "milk" "untried"; "milk" "tried" 1 bữa và "wheat" "untried"; "wheat" "reacted" với `food` "Bột gói" | R41, R51 |
| C32 | `TUẦN` thêm bữa [`GÓI CŨ`] và phản ứng [`GÓI CŨ`] 24/12; danh sách `[]`, rồi danh sách có dòng cùng mã với `allergens` `["wheat"]` | `foodTips(logs, null, danh sách)` | `id`: "thit_ga", "mi_nui", "ca_rot"; rồi "thit_ga", "ca", "ca_rot" | quyết của người dùng về gợi ý (R78, plan D) |
| C33 | `TriedScreen` với log của C30 và danh sách [`GÓI`]; `RoadScreen` ở pha mở với log và dòng "wheat" của C32, rồi khi danh sách chưa tải; `RoadScreen` ở pha đọc trước | vẽ | dòng đầu của chín nhóm là "Sữa bò", "Bột gói gạo sữa 24/12: nôn"; gợi ý "Thịt gà", "Cá", "Cà rốt"; rồi "Thịt gà", "Mì, nui", "Cà rốt"; `useOwnFoods` được hỏi với ("b1", `true`), ở pha đọc trước là ("b1", `false`) | R51 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/weaningHistory.test.ts lib/rules/foodTips.test.ts components/weaning`
Expected: C30–C33 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Thêm tham số, rồi đưa danh sách vào hai trang**

Notes:

- Đọc danh sách qua `ownChoices` (`lib/rules/meal.ts:169`): nó đã cắt tên, xếp chất theo R21 và bỏ mã lạ. `meal.ts` chỉ nhập kiểu từ `weaningHistory.ts`, nên nhập ngược lại không thành vòng lúc chạy.
- Số bữa của một nhóm cũng theo dòng hiện tại (C31), không chỉ trạng thái.
- Hai trang đưa danh sách vào `useMemo` cùng danh sách bữa. Danh sách chưa tải thì truyền `[]`, không chờ: gợi ý và chín nhóm vẫn hiện như hôm nay.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 5: Kiểm cuối mốc E

**Files:**

- Create rồi xóa, không commit: `app/fixture-e/page.tsx`, chép từ `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-e2-fixture.tsx.txt` (tệp đi kèm plan này)

- [x] **Step 1: Kiểu và test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn con số ở cuối plan E1.

- [x] **Step 2: Đặt trang fixture**

Chép tệp đi kèm plan, không gõ lại và không sửa: màn thật của Bé đã thử, Hôm nay, trang Ăn dặm hoặc Lộ trình (`?v=`) cho một em bé giả đã thử chín món, trong đó Trứng là món mới của bữa 20 phút trước, và từng phản ứng với Sữa chua. Trang tự trả lời các yêu cầu tới `own_foods` và ghi chúng vào `window.kb.calls`.

Run: `mkdir -p app/fixture-e && cp docs/blueprint/plans/2026-12-31-kim-bun-an-dam-e2-fixture.tsx.txt app/fixture-e/page.tsx && wc -l < app/fixture-e/page.tsx && bun run typecheck`
Expected (not run here với mã của hai plan): `138`; `tsc --noEmit` không in lỗi. Lúc viết plan, trang này đã qua `tsc` trên một bản sao của `main` có một `TriedPage` rỗng đúng chữ ký.

- [x] **Step 3: Build với địa chỉ Supabase giả, rồi chạy bản production ở cổng 3917**

Run: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:59999 NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture-anon-key-0123456789 bun run build > "${TMPDIR:-/tmp}/kb-e2-build2.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-e2-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-e2-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-e && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-e`
Expected (not run here): `exit 0`; một số từ 1 trở lên; `200`. Các phiên dựng mốc B, C, D đã chạy đúng cách này. Số tệp là `0` nghĩa là bản build không dùng địa chỉ giả: dừng, không mở trang, báo người dùng. Nếu công cụ shell dừng tiến trình nền khi lệnh kết thúc: chạy `next start` như một lệnh nền riêng và ghi số của chính tiến trình `node` vào tệp pid.

- [x] **Step 4: Đi thử trên trình duyệt**

Dùng Claude in Chrome (yêu cầu của người dùng). Không nối được thì hỏi người dùng có cho dùng khung Browser của app không, đừng tự chuyển. Không bấm "Gọi 115" (máy sẽ mở app gọi điện), và không bấm liên kết tới `/khan-cap`, `/an-dam`, `/an-dam/da-thu`, `/an-dam/lo-trinh`: đó là trang thật, cần đăng nhập. "N ngày trước" tính từ hôm chạy. Mọi kết quả dưới đây là dự đoán (not run here).

1. `http://localhost:3917/fixture-e?v=home`: ngay trên thẻ trạng thái của bé có thẻ "Bun vừa thử trứng lần đầu", "Lúc {giờ của 20 phút trước}. Từ đó đến giờ bé có nổi mẩn, nôn hay gì lạ không?", nút "Không có gì" và "Ghi phản ứng".
2. Bấm "Ghi phản ứng": phiếu "Phản ứng sau ăn" với "✓ Trứng" và "Cháo". "Lưu": "Chọn ít nhất một dấu hiệu". Bấm "Khó thở": thẻ đỏ có "Gọi 115". Bỏ "✓ Khó thở", bấm "Mẩn đỏ", "Lưu": phiếu đóng, toast "Đã ghi Phản ứng sau ăn · trứng · mẩn đỏ lúc …" kèm "Hoàn tác", thẻ hỏi lại mất; script A trả `[["insert","reaction",{"foods":[{"id":"trung"}],"signs":["rash"]}]]`. Bấm "Hoàn tác" (hoặc tải lại trang nếu toast đã đóng): thẻ hiện lại.
3. Nút cộng (`aria-label="Ghi lại"`): nhóm "Khác" có "Triệu chứng", "Phản ứng", "Nhiệt độ", "Uống nước", "Ghi chú". Bấm "Phản ứng": "Trứng", "Cháo", "Thịt bò", chưa món nào được chọn; "Mẩn đỏ" rồi "Lưu": "Chọn món". Đóng phiếu: "Bỏ thay đổi?", bấm "Bỏ thay đổi".
4. `?v=home&meals=none`: không có thẻ hỏi lại; nút cộng, "Phản ứng": "Chưa có bữa ăn dặm nào trong 2 ngày qua.", nút "Lưu" bị khóa; bấm "Khó thở": vẫn có "Gọi 115". `?v=home&age=170`: không có thẻ hỏi lại; nhóm "Khác" có bốn ô, không có "Phản ứng".
5. `/fixture-e`: nút quay lại "Ăn dặm", "Bé đã thử", "9 món · 1 món có phản ứng"; chín dòng bắt đầu bằng "Sữa bò" ("Sữa chua {5 ngày trước}: mẩn đỏ", "Có phản ứng") và "Trứng" ("Đã ăn 1 lần", "Ổn"), bảy dòng còn lại "Chưa thử"; "Hồ sơ dị ứng" ghi "Chưa ghi"; bốn nhãn "Tinh bột · đã thử 2 trên 11 món", "Đạm · đã thử 5 trên 13 món", "Rau quả · đã thử 1 trên 19 món", "Chất béo · đã thử 1 trên 9 món"; "của nhà" ở "✓ Bột gói gạo sữa", "✓ Cháo tươi SG", "Súp bí đỏ hộp".
6. Bấm từng chip rồi "Đã hiểu": "✓ Cháo" có "Lần đầu {9 ngày trước}", "Đã ăn 5 lần", "Ghi phản ứng"; "! Sữa chua" thêm "Phản ứng {5 ngày trước}: mẩn đỏ; nôn" và "Nổi quanh miệng sau 20 phút"; "✓ Bột gói gạo sữa" có "Ghi phản ứng" rồi "Sửa món"; "✓ Cháo tươi SG" chỉ có "Ghi phản ứng"; "Súp bí đỏ hộp" có "Bun chưa thử món này." và "Sửa món".
7. "✓ Cháo", "Ghi phản ứng": hộp mất, phiếu hiện phía trước với đúng một món "✓ Cháo"; "Nôn", "Lưu": chip thành "! Cháo", dòng phụ "9 món · 2 món có phản ứng". "Hoàn tác" (hoặc tải lại trang): về như mục 5.
8. "✓ Bột gói gạo sữa", "Sửa món": phiếu "Món của nhà" điền sẵn tên, "✓ Tinh bột", "✓ Đạm", "✓ Sữa bò". Đổi tên thành "súp BÍ đỏ hộp", "Lưu món": "Đã có món tên này". Đổi thành "Bột gói", bấm "Lúa mì", "Lưu món": phiếu đóng, chip là "✓ Bột gói", dòng "Lúa mì" của chín nhóm là "Đã ăn 1 lần" với "Ổn"; `window.kb.calls` có "PATCH Bột gói gạo sữa", ngay sau đó là "GET" (có thể có "GET" ở trước: danh sách cũ quá một phút thì app tự đọc lại).
9. "✓ Bột gói", "Sửa món", "Xóa món": "Xóa món này?", "Các bữa đã ghi vẫn giữ nguyên."; "Giữ lại": phiếu còn nguyên. "Xóa món" lần nữa rồi "Xóa món" trong bảng hỏi: phiếu đóng, chip là "✓ Bột gói gạo sữa" (bản chụp của bữa), hộp của nó không còn "Sửa món", "Lúa mì" lại "Chưa thử"; `calls` có thêm "DELETE Bột gói", "GET".
10. `?meals=none`: "Chưa thử món nào", chín nhãn "Chưa thử", bốn nhãn "đã thử 0 trên 10", "12", "18", "9 món", không chip nào có dấu. `?age=170` và `?age=132`: rời khỏi trang fixture (tới `/an-dam` và `/suc-khoe`, rồi trang đăng nhập vì không ai đăng nhập).
11. `?v=weaning`: khối cuối trang là "Bé đã thử" ("9 món · 1 món có phản ứng") rồi "Lộ trình". `?v=road`: gợi ý "Thịt gà", "Mì, nui", "Cà rốt", không có dòng "Hồ sơ dị ứng". `?v=road&allergies=Thịt gà, lúa mì`: "Gan", "Cá", "Cà rốt", dòng cuối của mục "Hồ sơ dị ứng: Thịt gà, lúa mì".
12. `?frames=1`, rồi thêm lần lượt `&meals=none`, `&v=home`, `&v=weaning`, `&v=road&allergies=Thịt gà, lúa mì`: chạy script B. Rồi bấm bằng script C, tới dấu "▸" thì chạy script B: ở `?frames=1`, "Sữa chua" ▸ "Đã hiểu", "Bột gói gạo sữa", "Sửa món" ▸ "Xóa món" ▸; ở `?v=home&frames=1`, "Ghi phản ứng", "Khó thở" ▸. Kỳ vọng: hai phần tử, `sideways` 0 và `cut` rỗng ở cả hai khung, mọi lần.
13. Ở mục 5, ở hộp "! Sữa chua", và ở phiếu của mục 2 đang có thẻ "Gọi 115", chạy `document.documentElement.dataset.theme = "night"` ngay trước khi nhìn: ba kiểu chip và ba kiểu nhãn phân biệt được, mọi chữ đọc được.
14. `?v=home`, bấm "Không có gì": thẻ mất; tải lại trang: vẫn không có thẻ.

Script A (outbox của trang) và Script B (chữ tràn khỏi khối chứa nó trong hai khung) là hai khối `js` cùng tên ở Task 5, Step 4 của `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2.md` (dòng 405–411 và 415–432). Script A chép nguyên; trong script B thay `doc.querySelector("main")` bằng `(doc.querySelector("dialog[open]") ?? doc.querySelector("main"))`.

Script C, bấm cùng một nút trong cả hai khung (đổi chữ ở dòng cuối); kỳ vọng `[true,true]`:

```js
((text) => JSON.stringify([...document.querySelectorAll("iframe")].map(({ contentDocument: doc }) => {
  const buttons = [...(doc.querySelector("dialog[open]") ?? doc).querySelectorAll("button")];
  const button = buttons.find((one) => one.textContent.includes(text));
  button?.click();
  return button !== undefined;
})))("Sữa chua")
```

Ghi vào Execution Log bước nào khác kỳ vọng và khác ra sao; nếu chỗ khác là do mã sai thì sửa mã, không sửa kỳ vọng. Nếu không nối được trình duyệt nào: ghi "Step 4 chưa chạy", để Status của plan là `approved`, và nêu trong báo cáo.

- [x] **Step 5: Dọn**

Trong tab của trang fixture chạy script dưới, rồi đóng tab. Phần lệnh shell chạy cả khi Step 4 không chạy được.

```js
await (async () => {
  const { db, userId } = window.kb;
  const mine = await db.outbox.where("userId").equals(userId).toArray();
  await db.outbox.bulkDelete(mine.map((entry) => entry.id));
  await db.kv.delete("react-query");
  localStorage.removeItem("kb.weaning.reactionAskedAt.e-today");
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((worker) => worker.unregister()));
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
  return JSON.stringify({ removed: mine.length, workers: workers.length, caches: names.length });
})()
```

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-e2-start.pid")"; rm -rf app/fixture-e .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-e2-build3.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; git status --short | grep -c "fixture-e/"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected (not run here): `tsc --noEmit` không in lỗi; `exit 0`; `0`; `0`; `000`: bản build cuối là bản thường, không còn tệp nào của trang fixture, cổng 3917 đã trống. Phải xóa cả `.next/types`: bản build có trang fixture để lại ở đó một tệp trỏ tới trang.

- [x] **Step 6: Soát hai bảng Requirement Coverage, đặt Status, báo cáo**

Theo luật 6, cho cả plan E1 lẫn plan này. Báo cáo nêu riêng: bước nào của Step 4 khác kỳ vọng; và những gì của mốc E chưa ai xem trên điện thoại hay trên server thật: phiếu phản ứng, thẻ hỏi lại và trang Bé đã thử (M4), lần sửa và xóa một món trong `own_foods` thật (M6). Gộp nhánh vào `main` và đẩy lên cần lời đồng ý riêng của người dùng. Status của spec để nguyên: mốc F chưa dựng.

---

## Execution Log

- 2026-12-31 · Task 1: Step 1 và Step 3 đúng như Expected (Step 1: C1–C15 đỏ, cùng test "C1/C9" mà Notes bảo đổi kỳ vọng; Step 3: `tsc` sạch, 307 tệp / 3515 test, build thoát 0 với ba dòng `/an-dam`). Nhãn mỗi hàng nhóm chất là `h3` (bản vẽ không nói thẻ nào). C5 có thêm một test: món còn trong danh sách thì theo dòng ở đó, không theo bản chụp của bữa.
- 2026-12-31 · Task 2: Step 1 và Step 3 đúng như Expected (Step 1: C16–C19 đỏ; Step 3: `tsc` sạch, 308 tệp / 3523 test). Ngoài các tệp plan kể: phép nối tên dấu hiệu bằng "; " được tách từ `describeLog` thành `signNames` trong cùng tệp để hộp nhỏ dùng chung; chữ của Nhật ký không đổi (mọi test cũ xanh).
- 2026-12-31 · Task 3: Step 1 và Step 3 như Expected, trừ C24 (Step 1: G1 xanh, C20–C23 và C25–C29 đỏ; Step 3: `tsc` sạch, 309 tệp / 3542 test). C24 xanh ngay từ đầu khi chạy: `Sheet` đã đưa cả `ask` cho bảng hỏi, chỉ kiểu của `SheetAsk` chưa có `body`; trước khi viết mã nó là một lỗi của `tsc`. Phần thân chung giữ luôn câu hỏi "Xóa món này?" (một `useState` nữa, đứng sau bốn cái cũ). `ownFoodInput` nhận thêm một dòng của `own_foods` (mã là chữ thường), để phiếu sửa mở ra bằng chính phép đó.
- 2026-12-31 · Task 4: Step 1 và Step 3 đúng như Expected (Step 1: C30–C33 đỏ; Step 3: `tsc` sạch, 309 tệp / 3547 test).
- 2026-12-31 · Sau Task 4, trước Task 5: tự làm hỏng mã của plan E1 và plan này theo 170 kiểu, mỗi lần một kiểu, trên các bản chép ngoài repo. 160 kiểu bị test bắt. Bảy kiểu lọt nay đã ghim (commit `3328c1e`): từng thay đổi đơn lẻ làm phiếu phản ứng hỏi trước khi đóng, phiếu trống được gửi bằng phím Enter, chữ của hồ sơ dị ứng chỉ giống ở phần cuối, một dòng rỗng dưới nhóm dễ dị ứng, câu lỗi cũ còn đứng khi đã bấm xóa. Một kiểu chỉ ra một điều kiện thừa trong `allergyProfile.ts`, đã bỏ. Hai kiểu còn lại không đổi hành vi: log loại khác không đọc được thành bữa ăn. Không khởi động subagent nào.
- 2026-12-31 · Task 5, Step 1–3: Step 1: `tsc` sạch, 309 tệp / 3549 test (cuối plan E1 là 3495). Step 2 và Step 3, các dòng "not run here": đúng như dự đoán (trang fixture 138 dòng, giống hệt tệp đi kèm, qua `tsc`; build với địa chỉ giả thoát 0, 1 tệp của `.next/static` có `127.0.0.1:59999`, cổng 3917 trả 200). Một lần `tsc` chạy cùng lúc với build báo hai lỗi ở `.next/types/validator.ts` vì build đang ghi lại tệp đó; chạy riêng thì sạch.
- 2026-12-31 · Task 5, Step 4: chạy trong Chrome của người dùng qua Claude in Chrome, nối được ngay lần đầu; không dùng tới khung Browser của app. Cửa sổ rộng 2796 px, theme Tối theo máy, lúc 12:51–12:58. 13 trên 14 mục đúng từng chữ. Mục 4 khác một con số, do plan đoán sai: ở pha đọc trước nhóm "Khác" có năm ô chứ không phải bốn (Ăn dặm vẫn nằm đó, R6), và đúng là không có "Phản ứng". Mục 12: mọi trang và phiếu ở 390 và 375 px đều trượt ngang 0, không chữ nào bị cắt. Mục 7 và mục 14 bấm thêm bằng chuột thật. Console không có lỗi.
- 2026-12-31 · Task 5, tìm thấy khi đi thử và đã sửa (commit `0428e4d`): thẻ hỏi lại thường là khối đầu tiên của Hôm nay nên nằm đè lên chân bức tranh; với lớp `glass` mà Notes của plan E1 ghi, dòng chữ nhỏ chỉ đạt 3,80:1 ở Tối và 3,32:1 ở Ban đêm (đo trên ảnh chụp, đã ẩn chữ), dưới mức 4,5:1 của §5.3. Đổi sang `glass-strong` như thẻ trạng thái, đo lại cả bảy theme: thấp nhất 4,89:1 (Ban đêm). Build lại rồi xem lại các mục 1, 2, 13, 14. Cùng commit: nhãn mỗi nhóm chất có dấu cách trước "· đã thử" cho trình đọc màn hình. Hai thẻ đợt ốm có sẵn dùng cùng lớp `glass` ở cùng chỗ; chưa đo, ngoài phạm vi plan này.
- 2026-12-31 · Task 5, Step 5–6: đã dọn (6 mục outbox giả, 1 service worker, 1 kho cache; tab đã đóng); build thường thoát 0, không còn địa chỉ giả, không còn tệp nào của trang fixture, cổng 3917 trống. Cả 30 dòng của plan E1 và 34 dòng của plan này đều có test mang số của nó và xanh. Đo thêm với 3000 log trên máy bàn: trang Bé đã thử tính một lần 21 ms, hộp nhỏ 7 ms, "Tuần này nên thử" 17 ms, thẻ hỏi lại dưới 0,1 ms mỗi giây.
