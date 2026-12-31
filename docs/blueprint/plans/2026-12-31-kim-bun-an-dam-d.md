# Kim Bun — Ăn dặm, plan D: Lộ trình, "Tuần này nên thử", trang đọc trước từ 5 tháng Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, trang Ăn dặm có dòng "Lộ trình" mở ra bốn giai đoạn ăn dặm, những thứ chưa nên cho ăn và tối đa ba món nên thử tuần này; bấm một món thì phiếu Ăn dặm mở với món đó đã chọn. Từ ngày tuổi 153 tới 182, `/an-dam` là một trang để đọc (dấu hiệu sẵn sàng, số ngày còn lại) và Lớn lên có thẻ dẫn tới đó.

**Architecture:** Luật thuần ở hai tệp mới: `lib/rules/weaningRoad.ts` (giai đoạn nào đã qua, đang ở, sắp tới; mốc nào mở sẵn) và `lib/rules/foodTips.ts` (ba món nên thử, đọc từ danh sách cả đời của R18). Trang `/an-dam/lo-trinh` có component gác theo pha như `WeaningPage`, và dòng thời gian dùng chung nút tròn với `MilestoneTimeline`. `WeaningPage` ở pha `preview` vẽ trang đọc trước thay cho chỗ chuyển hướng. Món chọn sẵn đi qua `openInstant("solids", …)` có sẵn, tới một prop mới của `MealSheet`.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, zod 4.6.7, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-an-dam-d`, tạo từ `main` tại `cbb1c33` (292 tệp test, 3422 test, `tsc` sạch). Mốc D gồm một plan này (spec §7.9).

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

- Tên mỗi test mới bắt đầu bằng `D/G…` hoặc `D/C…`, ví dụ `D/C7: …`. Số dòng chạy liền qua cả plan: G1–G3, C1–C35.
- Dữ liệu giả lấy từ `lib/rules/testMeals.ts` (`NOW` là 10:00 ngày 30/12/2026 giờ Việt Nam, `TODAY`, `bowl`, `mealOn`, `logOn`, `weekOfMeals`, `PACK`, `TYPED_MEAL`, `UNREADABLE_MEAL`). "Bữa [a, b]" là `mealOn` của một ngày đã qua với `bowl(a, b)`; "phản ứng [a]" là `logOn` loại `reaction` với `{ foods: [{ id: a }], signs: ["rash"] }`; `TUẦN` là `weekOfMeals(TODAY)`.
- Ngày sinh dùng với `NOW`: "2026-03-05" (300 ngày tuổi), "2026-06-01" (212, "6 tháng 29 ngày"), "2026-06-30" (183), "2026-07-01" (182), "2026-07-20" (163, "5 tháng 10 ngày"), "2026-07-30" (153), "2026-07-31" (152), "2026-08-20" (132), "2024-10-01" (820).
- "Khóa xem thử bật" là `localStorage` giả trả "1" cho `kb.weaning.tryOut`, và `react` thay `useSyncExternalStore`, như `components/weaning/weaningpage.test.tsx:46-53` và `:107-113`.
- Các lớp ghi trong Notes lấy từ bản vẽ (khung "6B · Dòng thời gian", "Trước 6 tháng", "Trang Ăn dặm"). Viết mỗi lớp thành chuỗi nguyên trong mã.
- Plan này không đụng database, không chạy lệnh `supabase` nào và không đọc tệp `.env*` nào.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại).

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Trang Lộ trình | Từ trang Ăn dặm bấm "Lộ trình" mở được trang có dòng thời gian bốn giai đoạn, "Chưa nên cho ăn" và nguồn; quay lại thì về trang Ăn dặm | R75 (dòng "Lộ trình"), R77; phần trang này của R2, R3, R7, R70, R118; T2, T31 và T21 cho `/an-dam/lo-trinh`; T23 (dòng thời gian, "Chưa nên cho ăn") |
| 2 — "Tuần này nên thử" | Ở pha `open`, trang Lộ trình gợi ý tối đa ba món chưa thử; bấm một món thì phiếu Ăn dặm mở với món đó đã chọn | R23 (`newFoodNote`), R78; phần này của R3, R18, R123; T6 và T7 (`newFoodNote`), T23 (gợi ý) |
| 3 — Trang đọc trước | Từ ngày tuổi 153, `/an-dam` mở trang có dấu hiệu sẵn sàng, số ngày còn lại, nguồn và hai lối vào | R76; phần `/an-dam` của R3 (thay chỗ R8 đã dựng tạm); T2 và T21 ở pha `preview` |
| 4 — Thẻ ở Lớn lên | Từ ngày tuổi 153, Lớn lên có thẻ "Ăn dặm" đếm ngày, dẫn tới trang đọc trước | R85; phần `preview` của R107; T24 (pha `preview`) |
| 5 — Kiểm cuối mốc D | Kiểu sạch, mọi test xanh, build thoát 0; đi thử trên trang fixture, ở cả hai bề rộng điện thoại | §5.4 |
| Not in this plan |  | R75 (dòng "Bé đã thử"), R41, R50–R61, R117, R122 cho R60, T16–T19: mốc E. T20, T30: mốc F. M5, M7: người dùng. Mọi R, T, M còn lại: mốc A, B, C (đã dựng) hoặc E, F |

## Đối chiếu nguồn của câu `newFoodNote` (R24, T7, A8)

Câu: "Mỗi lần một món mới, cách nhau 3–5 ngày." Đối chiếu ngày 2026-12-31. A8 đã kiểm: câu đúng với nguồn đứng đầu của tệp.

| Nguồn | Nguồn nói gì | Đọc bằng cách nào | Kết quả |
| --- | --- | --- | --- |
| Bộ Y tế, Quyết định 318/QĐ-BYT, mục 5.2 | Giai đoạn 6–8 tháng: cho làm quen từng loại, theo nguyên tắc "1 loại thực phẩm mới trong 3-5 ngày", để theo dõi dị ứng | Bản chữ của tệp PDF tải ngày 2026-12-30 với sự đồng ý của người dùng | Khớp |
| AAP HealthyChildren, "When Can Babies Start Solid Foods?" (https://www.healthychildren.org/English/ages-stages/baby/feeding-nutrition/Pages/Starting-Solid-Foods.aspx) | Mỗi 3–5 ngày giới thiệu một món mới chỉ có một nguyên liệu, và để ý phản ứng | Đọc thẳng trang | Khớp |
| CDC, "When, What, and How to Introduce Solid Foods" (URL có sẵn trong `content/weaning.vi.json`) | Mỗi lần một món, chờ 3–5 ngày giữa hai món mới | Chỉ qua tóm tắt kết quả tìm kiếm: trang từ chối công cụ đọc | Khớp theo tóm tắt, chưa đọc nguyên văn |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R78 chọn "món đầu tiên theo danh mục" mà không xét phản ứng cũ | Không bao giờ gợi ý một món từng gây phản ứng, và không gợi ý món nào mang nhóm dễ dị ứng đang ở trạng thái "có phản ứng" (R51). Bước đó lấy món kế tiếp trong danh mục; hết món thì bỏ qua | Theo đúng chữ của R78 thì bé phản ứng với vừng có thể được gợi ý dầu mè, phản ứng với sữa chua thì được gợi ý bơ lạt (đã chạy thử trên danh mục) | user, 2026-12-31 |
| R78, bước 3: "nhóm có ít món đã thử nhất", không nói món của nhà tính ra sao | Món của nhà đã thử được đếm vào mỗi nhóm của nó, theo bản chụp ở bữa gần nhất có nó | "Món đã thử" của §7.0 gồm cả món của nhà | gap filled — assistant |
| R78: "bấm mở phiếu Ăn dặm với món đó chọn sẵn" | Phiếu mở ra đã chọn món đó; đóng ngay thì không hỏi "Bỏ thay đổi?"; hàng chip cuộn sẵn tới món đó | Người dùng chưa sửa gì. Món dễ dị ứng thường nằm ngoài khung nhìn của hàng: không cuộn thì không thấy đang chọn món nào | gap filled — assistant |
| R75 không nói dòng "Lộ trình" ra sao khi danh sách bữa chưa tải, mất mạng hoặc lỗi | Dòng luôn có, ở cuối trang | Trang Lộ trình đọc được cả khi mất mạng | gap filled — assistant |
| R77: "bấm đầu một mốc khác thì mở mốc đó"; không nói bấm mốc đang mở | Bấm mốc đang mở thì đóng nó | Như `MilestoneTimeline` | gap filled — assistant |
| R77 phân biệt giai đoạn hiện tại bằng kiểu nút | Thêm `aria-current="step"` cho mốc đó | Nút tròn bị ẩn với trình đọc màn hình; trên màn hình không đổi gì | gap filled — assistant |
| R85: "dòng cuối", không nói có icon | Như dòng cuối của R84: icon `flag`, vạch ngăn phía trên | "Cùng chỗ, cùng nền và tranh" | gap filled — assistant |
| R24: ngày đối chiếu ghi vào `reviewedAt` | `content/weaning.vi.json` đổi `reviewedAt` thành "2026-12-31", ngày của bảng đối chiếu ở trên | Đó là ngày câu mới được so với nguồn | assistant |
| T20: đo ở 375 và 390 px, 7 theme; §5.4: trang fixture | Bước đi thử đo hai bề rộng trong theme đang dùng và nhìn thêm Ban đêm; cả 7 theme là việc của mốc F. Bản build của bước đó trỏ Supabase tới một địa chỉ không ai nghe, như ở plan B3, B4b và C2 | Bắt lỗi bố cục sớm; không yêu cầu nào được tới database thật | assistant |

## Contracts with Other Plans

**Consumes, đã trên `main`:**

- Mốc A, B: `lib/content/weaning.ts` (`WEANING`, `weaningStage`, `type WeaningStage`), `lib/content/foods.ts` (`FOODS`, `foodById`, `foodGroupName`), `lib/rules/weaningHistory.ts` (`foodHistory`, `latestReactions`, `allergenStates`), `lib/rules/logDetails.ts` (`foodKey`, `mealDetails`), `lib/rules/weaning.ts` (`FOOD_GROUPS`, `weaningPhase`), `lib/data/weaning.ts` (`useWeaningLogs`), `lib/hooks/useWeaningPhase.ts`, context của `QuickActionsProvider` (`openInstant`, `weaningOpen`).
- Mốc C: `components/weaning/WeaningPage.tsx`, `components/weaning/WeaningScreen.tsx`, `lib/nav.ts` (`HEALTH_WEANING`), `lib/rules/testMeals.ts`.

**Produces, cho mốc E và F:**

- `lib/nav.ts`: `WEANING_ROAD`. Mốc E thêm dòng "Bé đã thử" vào trước dòng "Lộ trình" trong cùng khối cuối trang của `WeaningScreen`.
- `lib/content/weaning.ts`: `WEANING_SOURCES`; khóa `newFoodNote` của tệp nội dung. `components/weaning/PointList.tsx`. `lib/rules/foodTips.ts`: `foodTips`.
- `openInstant("solids", { chosen })` mở phiếu Ăn dặm với một món chọn sẵn; `chosen` là `foodKey` của món.

Chữ ký đầy đủ nằm ở mục Interfaces của từng task.

---

### Task 1: Trang Lộ trình

**Files:**

- Create: `app/an-dam/lo-trinh/page.tsx`, `components/weaning/RoadPage.tsx`, `components/weaning/RoadScreen.tsx`, `components/weaning/RoadTimeline.tsx`, `components/weaning/PointList.tsx`, `lib/rules/weaningRoad.ts`
- Modify: `components/milestones/MilestoneTimeline.tsx`, `components/weaning/WeaningScreen.tsx`, `lib/content/weaning.ts`, `lib/nav.ts`, `sw/sw.template.js`
- Test: `lib/rules/weaningRoad.test.ts` (mới), `components/weaning/roadpage.test.tsx` (mới), `components/weaning/roadscreen.test.tsx` (mới), `components/weaning/weaningscreen.test.tsx`, `lib/nav.test.ts`, `components/nav/backlinks.test.tsx`, `scripts/sw.test.ts`

**Interfaces:**

- Consumes: `WEANING`, `weaningStage`, `type StepKind` của `lib/rules/milestones.ts`, `useWeaningPhase`, `RedirectTo`, `PageHeader`, `ListGroup`, `ListRow`, `backFor`.
- Produces:

```ts
// lib/rules/weaningRoad.ts
// R77: a stage of the road and how its node is drawn; the kinds are those of the milestone timeline.
export type RoadStep = { stage: WeaningStage; kind: Exclude<StepKind, "past-missing"> };
export function roadSteps(ageDays: number): RoadStep[];
// R77, R118: the id of the stage that is open when the page opens: the baby's own, or the next one when that
// has no items; null past the last stage.
export function openStage(ageDays: number): string | null;
// R75: "Đang ở giai đoạn {title}", or "Xem các giai đoạn" when no stage holds that age.
export function roadDetail(ageDays: number): string;

// lib/content/weaning.ts. R76, R77: "Nguồn: {the names of the sources, joined by ", "}."
export const WEANING_SOURCES: string;

// lib/nav.ts. R70, R75. "/an-dam/lo-trinh" is a BackPage: back to "Ăn dặm" (/an-dam), whatever the address says.
// label "Lộ trình", href "/an-dam/lo-trinh", icon "flag", color "cat-tummy".
export const WEANING_ROAD: NavItem;

// components/milestones/MilestoneTimeline.tsx: its round node, now shared. label: what a node with no icon reads.
export function TimelineNode({ kind, label }: { kind: StepKind; label: string | number }): ReactElement;

// components/weaning/RoadTimeline.tsx. No hook.
export function RoadTimeline(props: { steps: RoadStep[]; openId: string | null; onToggle: (id: string) => void }): ReactElement;
// components/weaning/PointList.tsx. No hook. One line of text a row, each after its icon.
export function PointList({ items, icon }: { items: readonly string[]; icon: "check" | "alert" }): ReactElement;

// components/weaning/RoadScreen.tsx: the page. components/weaning/RoadPage.tsx: that page in the phases preview
// and open; in the phase closed it goes to /suc-khoe (R2, R3).
export function RoadScreen({ baby }: { baby: Baby }): ReactElement;
export function RoadPage({ baby, member }: { baby: Baby; member: FamilyMember }): ReactElement;
```

**Test seams:** `roadpage.test.tsx` vẽ trang của `app/an-dam/lo-trinh/page.tsx` theo cách của `components/weaning/weaningpage.test.tsx:9-80`, với `./RoadScreen` là một bản ghi lại props. `roadscreen.test.tsx` đặt đồng hồ ở `NOW`, thay `react` qua `withKeptState`, và ghi lại props của `RoadTimeline` mà vẫn vẽ nó. Luật thuần, `RoadTimeline` và `PointList`: không thay gì.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C1 | tuổi 150, 183, 300, 400, 800 | `roadSteps` | `kind` của bốn giai đoạn: current, next, later, later; past-done, current, next, later; past-done, past-done, current, next; past-done ba lần rồi current; past-done bốn lần | R77, R118; T23 |
| C2 | tuổi 150, 182, 183, 300, 400, 729, 730 | `openStage` | "6-8m", "6-8m", "6-8m", "9-11m", "12-23m", "12-23m", `null` | R77, R118; T23 |
| C3 | tuổi 212, 132, 820 | `roadDetail` | "Đang ở giai đoạn 6–8 tháng"; "Đang ở giai đoạn Trước 6 tháng"; "Xem các giai đoạn" | R75; T21 |
| C4 | `RoadTimeline` với `roadSteps(183)`, `openId` "6-8m" | vẽ | bốn mốc theo thứ tự, mốc nào cũng có `title` và `summary` của nó. Nút 1 có `bg-good text-bg` và icon `check`; nút 2 có `bg-accent text-on-accent ring-5 ring-accent-tint` và chữ "6"; nút 3, 4 có `border-2 border-muted/50 bg-glass-solid text-muted` và chữ "9", "12". Tiêu đề 1, 2, 3 có `text-ink`, tiêu đề 4 có `text-muted`. Chỉ `<li` của mốc 2 có `aria-current="step"`. Mốc 1 không có `<button` và không có mũi tên; mốc 2 `aria-expanded="true"`, mốc 3 và 4 `aria-expanded="false"`. Chỉ có bốn `items` của mốc 2, mỗi dòng một icon `check` có `text-good` | R77; T23 |
| C5 | `RoadTimeline` với `roadSteps(150)`, `openId` "6-8m" | vẽ | nút 1 nền `bg-accent`, chữ "0", `<li` của nó có `aria-current="step"`, không có `<button`; nút 2 viền, chữ "6", tiêu đề `text-ink`, đang mở với bốn `items`; tiêu đề 3 và 4 có `text-muted` | R77; T23 |
| C6 | `RoadTimeline` với `roadSteps(800)`, `openId` `null` | vẽ | bốn nút `bg-good`; không có `aria-current`; ba `<button`, cả ba `aria-expanded="false"` | R118; T23 |
| C7 | `RoadTimeline` gọi như một hàm thường | bấm nút của mốc "9–11 tháng" | `onToggle` được gọi một lần với "9-11m" | R77 |
| C8 | `RoadScreen`, bé sinh "2026-06-01"; rồi, với state mới, bé sinh "2026-03-05" | vẽ; gọi `onToggle("9-11m")` mà `RoadTimeline` nhận; vẽ lại; gọi lần nữa; vẽ lại; rồi vẽ bé thứ hai | `RoadTimeline` nhận `openId` lần lượt "6-8m", "9-11m", `null`; với bé thứ hai nhận "9-11m" và `steps` của tuổi 300 | R77; T23 |
| C9 | `RoadScreen`, bé sinh "2026-06-01" | vẽ | tiêu đề "Lộ trình", dòng "Bun · 6 tháng 29 ngày", nút quay lại "Ăn dặm" tới `/an-dam`; theo thứ tự: dòng thời gian; "Chưa nên cho ăn" với đúng ba dòng `avoid`, mỗi dòng một icon `alert` có `text-warn`; "Nguồn: Bộ Y tế (QĐ 318/2026), Viện Dinh dưỡng Quốc gia, WHO, CDC, NHS, AAP." | R70, R77; T21, T23 |
| C10 | trang `/an-dam/lo-trinh`: bé "2026-07-31" (152), "2026-07-30" (153), "2026-06-01"; rồi bé "2026-08-20" với khóa xem thử bật, `role` "member", rồi "owner" | vẽ | lần 1 và lần 4: `RedirectTo` được vẽ một lần với `{ href: "/suc-khoe" }`, `RoadScreen` không được vẽ; lần 2, 3, 5: ngược lại | R2, R3, R5; T2 |
| C11 | — | `activeTab("/an-dam/lo-trinh")`; `backFor("/an-dam/lo-trinh")` không tham số và với `tu=hom-nay` | "health"; cả hai lần `{ href: "/an-dam", label: "Ăn dặm" }` | R70; T21 |
| C12 | service worker như test "C1/C3" của `scripts/sw.test.ts` | cài | kho có "/an-dam/lo-trinh" | R7; T31 |
| C13 | `WeaningScreen` với `TUẦN`; với danh sách rỗng; với ba trạng thái chưa có dữ liệu của test "C1/C33"; với `TUẦN` và bé sinh "2024-10-01" | vẽ | mọi lần đều có đúng một `href="/an-dam/lo-trinh"`, là phần tử bấm được cuối cùng của trang, với "Lộ trình" và "Đang ở giai đoạn 6–8 tháng"; lần sau cùng dòng phụ là "Xem các giai đoạn". Với `TUẦN`, dòng đứng sau "7 ngày qua" | R75; T21 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/nav.test.ts scripts/sw.test.ts lib/rules/weaningRoad.test.ts components/nav components/weaning`
Expected: C1–C13 đỏ (`roadpage.test.tsx`, `roadscreen.test.tsx`, `weaningRoad.test.ts` đỏ cả tệp vì chưa có module); mọi test có trước vẫn xanh.

- [x] **Step 2: Đọc hướng dẫn, rồi dựng trang**

Notes:

- Đọc `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` trước khi viết trang. Trang không đọc địa chỉ, nên chỉ cần `AuthGate need="baby"` như `app/phat-trien/page.tsx`, không cần `BackFromAddress`.
- Kỳ vọng có sẵn đổi theo: bảng `tab` ở `lib/nav.test.ts:382-401` thêm `"/an-dam/lo-trinh": "health"` và 13 thành 14; `BACK_FOR` ở `components/nav/backlinks.test.tsx:30` thêm `["components/weaning/RoadScreen.tsx", "/an-dam/lo-trinh"]`. Trong `components/weaning/weaningscreen.test.tsx`, dòng lối vào là một danh sách nữa: test "C1/C10" (`:271`) nay có hai danh sách; test "C1/C12" (`:313`) và test "C1/C29" (`:362`) chỉ còn danh sách đó; test "C1/C29" (`:358`, `:363`) cấm `href="/an-dam"` thay cho mọi "/an-dam".
- `MilestoneTimeline`: đổi tên `Node` (`:27-47`) thành `TimelineNode`, export, `months` thành `label`; không đổi một lớp nào. Các test có sẵn của nó là lưới đỡ: không sửa chúng.
- `RoadTimeline` theo khung của `MilestoneTimeline` (`:68-155`): cột nút có vạch dọc, đầu mốc `flex min-h-11 w-full items-center gap-2 text-left`, tên `text-base font-bold`, `summary` `text-[13px] text-muted`, mũi tên `chevronUp` hoặc `chevronDown` 18. Mốc không có `items` có cùng khung đó nhưng là một `<div`.
- `PointList`: `<ul` `glass overflow-hidden rounded-[22px]`; mỗi dòng `flex items-start gap-3 border-b border-line px-4 py-3 last:border-b-0` với icon 18, `strokeWidth` 2.4, `mt-px shrink-0` cộng `text-good` hoặc `text-warn`, rồi chữ `text-[15px] leading-5 text-ink`. Icon không có tên đọc: "Chưa nên cho ăn" đã nằm ở tiêu đề mục.
- `RoadScreen`: khung trang như `WeaningScreen` (`mx-auto flex max-w-md flex-col gap-[22px] px-4 pt-2`); tiêu đề mục `mx-1 text-xl leading-[26px] font-bold text-ink`, cách danh sách 10 px; dòng nguồn `px-1 text-[13px] leading-[18px] text-muted`. Tuổi tính như ở `components/health/HealthScreen.tsx:202`; mốc đang mở là một state khởi từ `openStage`.
- `WeaningScreen`: dòng lối vào là `ListGroup` với một `ListRow` dựng từ `WEANING_ROAD`, đứng sau khối nội dung và trước `LogSheets` (`:120-123`), ngoài mọi điều kiện về danh sách bữa.

- [x] **Step 3: Chạy cả bộ test, rồi build**

Run: `bun run typecheck && bun run test && bun run build > "${TMPDIR:-/tmp}/kb-d-build.log" 2>&1; echo "exit $?"; grep "/an-dam" "${TMPDIR:-/tmp}/kb-d-build.log"`
Expected (các dòng của build: not run here): `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; `exit 0`; hai dòng có `○ /an-dam` và `○ /an-dam/lo-trinh`. Đặt `TMPDIR` là thư mục nháp của phiên.

---

### Task 2: "Tuần này nên thử"

**Files:**

- Create: `lib/rules/foodTips.ts`, `components/weaning/FoodTips.tsx`
- Modify: `content/weaning.vi.json`, `lib/content/weaning.ts`, `components/weaning/RoadPage.tsx`, `components/weaning/RoadScreen.tsx`, `components/weaning/MealSheet.tsx`, `components/actions/QuickActions.tsx`
- Test: `lib/content/weaning.test.ts`, `lib/rules/foodTips.test.ts` (mới), `components/weaning/foodtips.test.tsx` (mới), `components/weaning/roadpage.test.tsx`, `components/weaning/roadscreen.test.tsx`, `components/weaning/mealsheet.test.tsx`, `components/actions/instantsheet.test.tsx`

**Interfaces:**

- Consumes: Task 1 `RoadScreen`, `RoadPage`; `FOODS`, `foodById`, `foodGroupName`, `foodHistory`, `latestReactions`, `allergenStates`, `mealDetails`, `foodKey`, `useWeaningLogs`, `openInstant`.
- Produces:

```ts
// lib/rules/foodTips.ts
// R78: a food of the catalogue to try this week, and why. reason: "Thịt, cá, trứng", "Nhóm dễ dị ứng", or the
// name of the food group.
export type FoodTip = { id: string; name: string; why: "animal" | "allergen" | "group"; reason: string };
// logs: the whole-life list of R18, of any type and in any order. At most three tips, one for each `why`.
export function foodTips(logs: readonly LogLike[]): FoodTip[];

// components/weaning/FoodTips.tsx. No hook. onPick gets the id of the food.
export function FoodTips(props: { tips: FoodTip[]; babyName: string; onPick: (id: string) => void }): ReactElement;

// components/weaning/RoadScreen.tsx: one more prop. Foods are suggested only where the phase is open.
export function RoadScreen({ baby, open }: { baby: Baby; open: boolean }): ReactElement;

// components/weaning/MealSheet.tsx: one more prop, optional. The foodKey of the food the sheet opens with, chosen.
//   chosen?: string;
// openInstant("solids", { chosen: foodKey({ id }) }) opens it so.

// lib/content/weaning.ts: WeaningContent has one more key, after allergenNote: newFoodNote: string.
```

**Test seams:** luật thuần, `FoodTips`: không thay gì. `roadscreen.test.tsx` thêm seam `@/lib/data/weaning` (`useWeaningLogs` ghi lại tham số, trả `state.logs`) và `@/components/actions/QuickActions` (`openInstant` là hàm theo dõi), và ghi lại props của `FoodTips` mà vẫn vẽ nó. `mealsheet.test.tsx` và `instantsheet.test.tsx` theo các seam có sẵn của chúng.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `InstantSheet` ở pha `open` với `sheet` không có `initial`: test có sẵn "B1 C18" (`components/actions/instantsheet.test.tsx:80-94`) | thêm ", D/G1" vào tên | vẫn xanh: `MealSheet` nhận đúng bốn prop như hôm nay | R32 |
| C14 | danh sách rỗng; rồi danh sách chỉ có `TYPED_MEAL`, `UNREADABLE_MEAL` và một log `bottle` | `foodTips` | cả hai lần: `[{ id: "thit_lon", name: "Thịt lợn", why: "animal", reason: "Thịt, cá, trứng" }, { id: "mi_nui", name: "Mì, nui", why: "allergen", reason: "Nhóm dễ dị ứng" }, { id: "chao", name: "Cháo", why: "group", reason: "Tinh bột" }]` | R78, R129; T23 |
| C15 | `TUẦN` | `foodTips` | `id` "thit_ga", "mi_nui", "bot_gao"; `reason` của món thứ ba là "Tinh bột" (Tinh bột, Rau quả và Chất béo cùng có một món đã thử) | R78; T23 |
| C16 | một bữa chỉ có `PACK` (món của nhà, nhóm Tinh bột và Đạm) | `foodTips` | `id` "thit_lon", "mi_nui", "bi_do"; `reason` của món thứ ba là "Rau quả" | R78, D11 |
| C17 | một bữa [chao, bot_gao, com_nat, thit_lon, thit_bo, thit_ga, bi_do, ca_rot, rau_ngot, dau_an, vung]; rồi thêm phản ứng [vung] | `foodTips` | lần đầu "gan", "mi_nui", "dau_me"; lần sau "gan", "mi_nui", "dau_o_liu"; `reason` của món thứ ba cả hai lần là "Chất béo" | quyết của người dùng (xem Spec Deviations) |
| C18 | bữa [banh_mi] và phản ứng [banh_mi] | `foodTips` | "thit_lon"; "ca" (không phải "mi_nui"); "thit_bo" với `reason` "Đạm": ba nhóm cùng chưa có món nào, Đạm đứng trước theo R20, và "thit_lon" đã được chọn ở bước 1 | R78; T23 |
| C19 | chỉ có phản ứng [thit_lon] (bữa có nó đã bị xóa) | `foodTips` | món đầu là "thit_bo" | quyết của người dùng |
| C20 | bữa [thit_lon, thit_bo, thit_ga, gan]; bữa [mi_nui, ca, tom, trung, dau_phu, sua_chua, dau_me, lac, hat_xay]; các bữa có đủ 49 món; các bữa có mọi món trừ "dua_hau" | `foodTips` | "mi_nui", "chao"; "thit_lon", "bi_do"; `[]`; `[]` (nhóm ít món đã thử nhất là Chất béo, đã hết món) | R78 ("Bước nào không có món thì bỏ qua"); T23 |
| C21 | tệp nội dung | đọc `WEANING`; rồi đưa schema một bản thiếu `newFoodNote`, một bản có `newFoodNote` rỗng | `newFoodNote` là "Mỗi lần một món mới, cách nhau 3–5 ngày.", `reviewedAt` là "2026-12-31"; hai bản kia bị từ chối | R23, R24; T6, T7 |
| C22 | `FoodTips` với kết quả của C14, `babyName` "Bun" | vẽ | tiêu đề mục "Tuần này nên thử"; ba `<button`, theo thứ tự: "Thịt lợn" và "Thịt, cá, trứng · Bun chưa thử"; "Mì, nui" và "Nhóm dễ dị ứng · Bun chưa thử"; "Cháo" và "Tinh bột · Bun chưa thử"; dưới danh sách là câu `newFoodNote`, rồi câu `allergenNote` | R78; T23 |
| C23 | `FoodTips` với "thit_lon" và "bi_do" của C20 | vẽ | có câu `newFoodNote`, không có câu `allergenNote` | R78; T23 |
| C24 | `FoodTips` gọi như một hàm thường với kết quả của C14 | gọi `onClick` của dòng thứ hai | `onPick` được gọi một lần với "mi_nui" | R78 |
| C25 | `RoadScreen` với `open` `true`, `state.logs.data` là `TUẦN` | vẽ; gọi `onPick("mi_nui")` mà `FoodTips` nhận | `useWeaningLogs` được hỏi với ("b1", `true`); theo thứ tự: "Chưa nên cho ăn", "Tuần này nên thử", "Thịt gà", "Nguồn:"; `openInstant` được gọi một lần với ("solids", `{ chosen: "id mi_nui" }`) | R18, R78; T23 |
| C26 | `RoadScreen`: `open` `true` và danh sách chưa tải; `open` `true` và đủ 49 món; `open` `false` và `state.logs.data` vẫn là `TUẦN` (bản máy đang giữ) | vẽ | cả ba lần không có "Tuần này nên thử" và không có câu `newFoodNote`; lần thứ ba `useWeaningLogs` được hỏi với ("b1", `false`) | R3, R78, R123; T23 |
| C27 | trang `/an-dam/lo-trinh`: bé "2026-07-20"; bé "2026-06-01"; bé "2026-08-20" với khóa xem thử bật, `role` "owner" | vẽ | `RoadScreen` nhận `open` lần lượt `false`, `true`, `true` | R3, R5, R78 |
| C28 | `MealSheet` với `chosen` "id thit_bo" | vẽ; gọi `onToggle("id thit_bo")` mà `FoodChooser` nhận; vẽ lại; gọi lần nữa; vẽ lại; gọi `onToggle("id chao")`; vẽ lại | `selected` lần lượt `["id thit_bo"]`, `[]`, `["id thit_bo"]`, rồi có thêm "id chao"; `present` lần đầu `["protein"]`; `Sheet` nhận `dirty` lần lượt `false`, `true`, `false`, `true` | R78 (xem Spec Deviations) |
| C29 | như C28, danh sách cả đời đã tải và rỗng | vẽ rồi "Lưu" | một lần ghi `{ type: "solids", details: { items: [{ id: "thit_bo", fresh: true }], amount: "some" }, at: NOW }` | R38, R78 |
| C30 | `InstantSheet` ở pha `open` với `sheet` `{ type: "solids", initial: { chosen: "id thit_bo" } }` | vẽ | `MealSheet` nhận `chosen` "id thit_bo" | R78 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run lib/content/weaning.test.ts lib/rules/foodTips.test.ts components/weaning components/actions/instantsheet.test.tsx`
Expected: G1 xanh; C14–C30 đỏ; mọi test có trước vẫn xanh, trừ "A1 C21" đỏ cùng C21 (nó ghim cả tệp nội dung, và khối `APPROVED` ở `lib/content/weaning.test.ts:8-154` đổi theo).

- [x] **Step 2: Thêm câu, viết luật, rồi nối tới phiếu**

Notes:

- `content/weaning.vi.json`: hai chỗ, `reviewedAt` và khóa `newFoodNote` ở cuối; sửa bằng công cụ không dàn lại tệp. Câu đã được đối chiếu ở bảng đầu plan này: muốn sửa chữ nào thì dừng và hỏi người dùng (R24).
- `foodTips`: món còn được chọn là món danh mục không có trong `foodHistory`, không có trong `latestReactions`, và không mang nhóm mà `allergenStates` nói là "reacted". Bước 2 chỉ lấy nhóm ở trạng thái "untried". Bước 3 đếm món đã thử theo nhóm: món danh mục vào nhóm của nó, món của nhà vào mọi nhóm của bản chụp ở bữa gần nhất.
- Danh sách của R18 có thể tới vài nghìn log: `RoadScreen` tính `foodTips` trong `useMemo` theo danh sách. Khi `open` là `false`, truy vấn tắt vẫn trả bản máy đang giữ: đừng đọc nó.
- `open` là prop bắt buộc: các test của Task 1 vẽ `RoadScreen` (C8, C9) thêm `open={false}`, kỳ vọng giữ nguyên.
- Mỗi gợi ý là một `ListRow` có `onClick`, không icon. Hai câu lưu ý `px-1 text-[13px] leading-[18px] text-muted`.
- `InstantSheet` (`components/actions/QuickActions.tsx:98-107`) chỉ đưa `chosen` cho `MealSheet` khi `sheet.initial` có một chuỗi `chosen`; không có thì đừng đưa prop đó, kể cả với giá trị `undefined` (G1).
- `MealSheet`: `chosen` là giá trị đầu của `selected` (`:88`); `dirty` (`:125`) so tập món đang chọn với tập lúc mở.
- Cuộn tới món chọn sẵn: một effect chạy một lần lúc phiếu mở, đặt `scrollLeft` của chính hàng chip chứa chip có `aria-pressed="true"` để chip nằm giữa hàng (hiệu của hai `getBoundingClientRect`). Đừng gọi `scrollIntoView` hay `focus()`: lúc đó phiếu còn đang trượt lên, và iOS Safari sẽ cuộn cả phiếu (`components/ui/Sheet.tsx:150-151`). Test ở môi trường `node` không thấy effect: Task 5 đo việc này.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test && git diff --numstat -- content/weaning.vi.json`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; `3	2	content/weaning.vi.json` (đã thử trên một bản sao của `main`).

---

### Task 3: Trang đọc trước ở pha `preview`

**Files:**

- Create: `components/weaning/WeaningPreview.tsx`
- Modify: `components/weaning/WeaningPage.tsx`, `lib/rules/weaning.ts`
- Test: `lib/rules/weaning.test.ts`, `components/weaning/weaningpreview.test.tsx` (mới), `components/weaning/weaningpage.test.tsx`

**Interfaces:**

- Consumes: Task 1 `PointList`, `WEANING_SOURCES`, `WEANING_ROAD`.
- Produces:

```ts
// lib/rules/weaning.ts. R76, R85: how many days until the phase opens by age, for a baby not there yet.
export function daysToOpen(ageDays: number): number;
// components/weaning/WeaningPreview.tsx: what /an-dam is in the phase preview. back as on WeaningScreen.
export function WeaningPreview({ baby, back }: { baby: Baby; back?: Back }): ReactElement;
```

**Test seams:** `weaningpage.test.tsx` thêm `./WeaningPreview` là một bản ghi lại props, cạnh bản của `./WeaningScreen`. `weaningpreview.test.tsx`: đồng hồ ở `NOW`, không thay gì khác.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C31 | tuổi 153, 163, 182 | `daysToOpen` | 30, 20, 1 | R76, R85 |
| C32 | `WeaningPreview`, bé sinh "2026-07-20"; rồi bé sinh "2026-07-01" | vẽ | tiêu đề "Ăn dặm", dòng "Bun · 5 tháng 10 ngày", nút quay lại "Lớn lên"; tiêu đề mục "Bun sắp ăn dặm"; "Còn 20 ngày nữa Kim Bun mở phần ghi bữa ăn dặm. Bé sẵn sàng khi có các dấu hiệu này:"; đúng năm dòng `readiness`, mỗi dòng một icon `check` có `text-good`; dòng `WEANING_SOURCES`; rồi hai liên kết theo thứ tự: `/phat-trien` với "Mốc phát triển" và "Các mốc 6 tháng", `/an-dam/lo-trinh` với "Lộ trình" và "Xem trước giai đoạn 6–8 tháng". Không có "Ghi bữa", không có "Ăn dặm hôm nay". Với bé thứ hai: "Còn 1 ngày nữa …" | R76; T21 |
| C33 | trang `/an-dam`: bé "2026-07-31" (152), "2026-07-30" (153), "2026-07-01" (182), "2026-06-30" (183) | vẽ | lần 1 chỉ có `RedirectTo` với `{ href: "/suc-khoe" }`; lần 2 và 3 chỉ có `WeaningPreview`; lần 4 chỉ có `WeaningScreen` | R1, R2, R3, R76; T2 |
| C34 | trang `/an-dam`, bé "2026-07-20": không `tu`; `tu=hom-nay`; khóa xem thử bật với `role` "member", rồi "owner" | vẽ | `WeaningPreview` nhận `back` "Lớn lên" (`/suc-khoe`), rồi "Hôm nay" (`/`); với "member" vẫn là `WeaningPreview`; với "owner" là `WeaningScreen` | R5, R70, R76; T2, T21 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/weaning.test.ts components/weaning`
Expected: C31–C34 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết trang và nối vào `WeaningPage`**

Notes:

- `WeaningPage`: `open` thì `WeaningScreen`, `preview` thì `WeaningPreview`, còn lại chuyển hướng như hôm nay. Kỳ vọng có sẵn đổi theo: bé "2026-07-20" trong test "C1/C5" (`components/weaning/weaningpage.test.tsx:102-105`) không còn bị đưa đi; dòng đó chuyển thành C34, phần còn lại của test giữ nguyên.
- `daysToOpen` dùng `OPEN_FROM_DAY` có sẵn (`lib/rules/weaning.ts:23`).
- Đoạn đếm ngày `mx-1 text-[15px] leading-5 text-muted`. Hai lối vào là một `ListGroup`: "Mốc phát triển" với icon `star`, màu `cat-diaper`; "Lộ trình" dựng từ `WEANING_ROAD`.
- Trang không đọc truy vấn nào và không nghe gì: nó mở được khi mất mạng.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 4: Thẻ ở Lớn lên từ ngày tuổi 153

**Files:**

- Create: `components/weaning/WeaningPreviewCard.tsx`
- Modify: `components/health/HealthScreen.tsx`
- Test: `components/health/health.test.tsx`

**Interfaces:**

- Consumes: Task 3 `daysToOpen`; `weaningPhase`, `HEALTH_WEANING`, `CATEGORY_TINT`.
- Produces:

```ts
// components/weaning/WeaningPreviewCard.tsx. No hook. R85: the card of the phase preview, one link to /an-dam.
export function WeaningPreviewCard({ daysLeft }: { daysLeft: number }): ReactElement;
```

**Test seams:** như `components/health/health.test.tsx` hiện có; đồng hồ của tệp là 12:00 ngày 20/11/2026. Ở mọi dòng dưới, `state.weaningOpen` là `false` trừ khi dòng nói khác.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G2 | bé sinh "2026-06-21" (152 ngày tuổi) | vẽ `HealthScreen` | không có chuỗi "/an-dam" nào; ngay sau thẻ Tăng trưởng là lưới bốn ô: `</a><div class="grid grid-cols-2 gap-2.5">` | R2, R107; T24 |
| G3 | bé sinh "2026-06-10" (163), `state.weaningOpen` `true` (đang xem thử) | vẽ | có thẻ của R84 ("Đã thử", "Đủ 4 nhóm"), không có "Mở phần ghi bữa sau": bắt lỗi xét tuổi trước khi xét context | R5, R84 |
| C35 | bé sinh "2026-06-10" (163); "2026-06-20" (153); "2026-05-22" (182) | vẽ | giữa thẻ Tăng trưởng và lưới bốn ô có đúng một liên kết `href="/an-dam"`, với "Ăn dặm" và "Mở phần ghi bữa sau 20 ngày nữa", "… 30 ngày nữa", "… 1 ngày nữa". Trong thẻ: tranh `solids` rộng 44, một mũi tên `chevronRight`, icon `flag` với "Xem dấu hiệu sẵn sàng và lộ trình.", nền `from-cat-solids/10 to-cat-solids/10`; không có "Đã thử", không có "Hôm nay", không có lớp `text-cat-solids`. `useFirstSolidsAt` và `useWeaningLogs` được hỏi với ("b1", `false`) | R85, R107, §5.3; T24 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/health`
Expected: G2, G3 xanh; C35 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Viết thẻ và đặt nó vào trang**

Notes:

- `HealthScreen` biết pha `open` từ context; pha `preview` là khi context nói chưa `open` và `weaningPhase(age)` là "preview" (`age` đã có ở `components/health/HealthScreen.tsx:202`). Đừng gọi `useWeaningPhase` ở đây: trang không nhận `member`.
- Thẻ có khung, hàng đầu và dòng cuối như `components/weaning/WeaningCard.tsx:44-95`, bỏ ba ô số. Tách phần khung chung của hai thẻ hay viết lại là tùy người dựng; nếu tách thì các test "C2/C2" tới "C2/C13" phải xanh mà không sửa.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 5: Kiểm cuối mốc D

**Files:**

- Create rồi xóa, không commit: `app/fixture-d/page.tsx`, chép từ `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-d-fixture.tsx.txt` (tệp đi kèm plan này)

- [x] **Step 1: Kiểu và test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; số test lớn hơn 3422.

- [x] **Step 2: Đặt trang fixture**

Chép tệp đi kèm plan, không gõ lại và không sửa: màn thật của Lộ trình, trang Ăn dặm hoặc Lớn lên (`?v=`) cho một em bé giả đã thử tám món (Cháo; Thịt lợn, Thịt bò, Đậu phụ, Sữa chua, Trứng; Bí đỏ; Dầu ăn).

Run: `mkdir -p app/fixture-d && cp docs/blueprint/plans/2026-12-31-kim-bun-an-dam-d-fixture.tsx.txt app/fixture-d/page.tsx && wc -l < app/fixture-d/page.tsx && bun run typecheck`
Expected (not run here với mã của plan này): `125`; `tsc --noEmit` không in lỗi. Lúc viết plan, trang này đã qua `tsc` trên một bản sao của `main` có một `RoadPage` rỗng đúng chữ ký.

- [x] **Step 3: Build với địa chỉ Supabase giả, rồi chạy bản production ở cổng 3917**

Run: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:59999 NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture-anon-key-0123456789 bun run build > "${TMPDIR:-/tmp}/kb-d-build2.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-d-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-d-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-d && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-d`
Expected (not run here): `exit 0`; một số từ 1 trở lên; `200`. Các phiên dựng plan B3, B4b và C2 đã chạy đúng cách này. Số tệp là `0` nghĩa là bản build không dùng địa chỉ giả: dừng, không mở trang, báo người dùng. Nếu công cụ shell dừng tiến trình nền khi lệnh kết thúc: chạy `next start` như một lệnh nền riêng và ghi số của chính tiến trình `node` vào tệp pid.

- [x] **Step 4: Đi thử trên trình duyệt**

Dùng Claude in Chrome (yêu cầu của người dùng). Không nối được thì hỏi người dùng có cho dùng khung Browser của app không, đừng tự chuyển. Không bấm liên kết tới `/an-dam`, `/an-dam/lo-trinh`, `/phat-trien`: đó là trang thật, cần đăng nhập. Mọi kết quả dưới đây là dự đoán (not run here).

1. `http://localhost:3917/fixture-d` (212 ngày tuổi): nút quay lại "Ăn dặm", tiêu đề "Lộ trình"; bốn mốc: nút có dấu tích, nút "6" nền màu nhấn có vòng, nút "9", nút "12"; "6–8 tháng" đang mở với bốn dòng; "12–23 tháng" chữ mờ hơn; "Trước 6 tháng" không có mũi tên.
2. Bấm "9–11 tháng": nó mở với bốn dòng của nó và "6–8 tháng" đóng. Bấm lại: không mốc nào mở. Bấm "Trước 6 tháng": không gì đổi.
3. "Chưa nên cho ăn" có ba dòng; "Tuần này nên thử" có "Thịt gà" ("Thịt, cá, trứng · Bun chưa thử"), "Mì, nui" ("Nhóm dễ dị ứng · Bun chưa thử"), "Bột gạo" ("Tinh bột · Bun chưa thử"), rồi câu "Mỗi lần một món mới, cách nhau 3–5 ngày." và câu hỏi bác sĩ; cuối trang là dòng "Nguồn: …" đủ sáu tên.
4. Bấm "Mì, nui": phiếu Ăn dặm mở với ô "✓ Tinh bột"; script C trả `{"chip":"✓ Mì, nui mới","inside":true}`. Bấm "Đóng": phiếu đóng ngay, không hỏi "Bỏ thay đổi?".
5. Bấm "Mì, nui" lần nữa, "Lưu": có toast kèm "Hoàn tác"; ba gợi ý thành "Thịt gà", "Cá" ("Nhóm dễ dị ứng · Bun chưa thử"), "Cà rốt" ("Rau quả · Bun chưa thử"). Script A trả `[["insert","solids",{"items":[{"id":"mi_nui","fresh":true}],"amount":"some"}]]`. Bấm "Hoàn tác" (hoặc tải lại trang nếu toast đã đóng): gợi ý về như mục 3.
6. `?reacted=banh_mi` (từng phản ứng với bánh mì, nhóm Lúa mì): gợi ý là "Thịt gà", "Cá", "Cà rốt", không có "Mì, nui".
7. `?age=170` (pha đọc trước): nút đầu nền màu nhấn chữ "0"; "6–8 tháng" đang mở; không có "Tuần này nên thử". `?age=800`: bốn nút có dấu tích, không mốc nào mở.
8. `?v=weaning`: cuối trang có dòng "Lộ trình", "Đang ở giai đoạn 6–8 tháng". `?v=weaning&age=170`: "Bun sắp ăn dặm", "Còn 13 ngày nữa Kim Bun mở phần ghi bữa ăn dặm. …", năm dấu hiệu, dòng nguồn, hai lối vào; không có nút "Ghi bữa".
9. `?v=health&age=170`: giữa thẻ Tăng trưởng và bốn ô có thẻ "Ăn dặm" với "Mở phần ghi bữa sau 13 ngày nữa" và "Xem dấu hiệu sẵn sàng và lộ trình.". `?v=health&age=132`: không có thẻ. `?age=132`: rời khỏi trang fixture (tới `/suc-khoe`, rồi trang đăng nhập vì không ai đăng nhập).
10. `?frames=1`, rồi thêm lần lượt `&age=170`, `&v=weaning`, `&v=weaning&age=170`, `&v=health&age=170`: ở mỗi địa chỉ chạy script B. Kỳ vọng: hai phần tử, `sideways` 0 và `cut` rỗng ở cả hai khung.
11. Ở địa chỉ của mục 1 và của mục 8 (170 ngày), chạy `document.documentElement.dataset.theme = "night"` ngay trước khi nhìn: bốn kiểu nút phân biệt được, icon cảnh báo và mọi chữ đọc được.

Script A (outbox của trang) và Script B (chữ tràn khỏi khối chứa nó trong hai khung) là hai khối `js` cùng tên ở Task 5, Step 4 của `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-c2.md` (dòng 405–411 và 415–432): chép nguyên, chúng không nhắc tới trang fixture nào.

Script C, món chọn sẵn có nằm trong khung nhìn của hàng chip không:

```js
(() => {
  const chip = document.querySelector('dialog[open] [role="group"] [aria-pressed="true"]');
  const row = chip.parentElement.getBoundingClientRect(), box = chip.getBoundingClientRect();
  return JSON.stringify({ chip: chip.textContent, inside: box.left >= row.left && box.right <= row.right });
})()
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
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((worker) => worker.unregister()));
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
  return JSON.stringify({ removed: mine.length, workers: workers.length, caches: names.length });
})()
```

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-d-start.pid")"; rm -rf app/fixture-d .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-d-build3.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; git status --short | grep -c "fixture-d/"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected (not run here): `tsc --noEmit` không in lỗi; `exit 0`; `0`; `0`; `000`: bản build cuối là bản thường, không còn tệp nào của trang fixture, cổng 3917 đã trống. Phải xóa cả `.next/types`: bản build có trang fixture để lại ở đó một tệp trỏ tới trang.

- [x] **Step 6: Soát bảng Requirement Coverage, đặt Status, báo cáo**

Theo luật 6. Báo cáo nêu riêng: bước nào của Step 4 khác kỳ vọng; và những gì của mốc D chưa ai xem trên điện thoại: pha đọc trước tự mở ở ngày tuổi 153, công tắc xem thử chỉ mở pha `open`, nên trước ngày đó không máy thật nào thấy được trang đọc trước và thẻ đếm ngày (M7). Gộp nhánh vào `main` và đẩy lên cần lời đồng ý riêng của người dùng. Status của spec để nguyên: mốc E và F chưa dựng.

---

## Execution Log

- 2026-12-31 · Trước Task 1: nền đúng như plan ghi (`cbb1c33`: 292 tệp / 3422 test, `tsc` sạch); nhánh `feat/kim-bun-an-dam-d` tạo từ `main`. Người dùng chọn mỗi task một commit; tệp plan và tệp fixture không commit. Không nối được Claude in Chrome ở bước trình duyệt thì được dùng khung Browser của app.
- 2026-12-31 · Task 1: Step 1 và Step 3 đúng như Expected (Step 1: C1–C13 đỏ, 188 test có trước của các thư mục đó xanh; Step 3: `tsc` sạch, 295 tệp / 3436 test, build thoát 0, `○ /an-dam` và `○ /an-dam/lo-trinh` là trang tĩnh). Kỳ vọng có sẵn chỉ đổi ở những chỗ plan nêu. Điều plan để ngỏ: danh sách `items` của mốc đang mở vẽ bằng chính `PointList` (cùng khung kính với danh sách "Chưa nên cho ăn"), nằm trong một khối có `id` để nút của mốc trỏ tới bằng `aria-controls`, như `MilestoneTimeline`.
- 2026-12-31 · Task 2: Step 1 và Step 3 đúng như Expected (Step 1: G1 xanh, C14–C30 đỏ, trong các test có trước chỉ "A1 C21" đỏ cùng C21; Step 3: `tsc` sạch, 297 tệp / 3453 test, `3	2	content/weaning.vi.json`; tệp nội dung sửa bằng `python3`, không dàn lại). Ba điều plan để ngỏ: (a) `isMeatFishEgg` của `lib/rules/weaningDays.ts` nay được export và `foodTips` dùng lại nó, để chỉ có một định nghĩa "thịt cá trứng"; tệp đó không có trong mục Files; (b) `lib/rules/testMeals.ts` thêm `allFoodsBut` (các bữa có đủ 49 món, trừ những món nêu tên) cho C20 và C26; (c) đã đo `foodTips` với 3000 log giả trên máy tính: trung vị 12 ms, mỗi danh sách tính một lần nhờ `useMemo`. Việc cuộn hàng chip chưa được kiểm: chờ Task 5.
- 2026-12-31 · Task 3: Step 1 và Step 3 đúng như Expected (Step 1: C31–C34 đỏ, 113 test có trước xanh; Step 3: `tsc` sạch, 298 tệp / 3457 test). Trong test "C1/C5", dòng của bé "2026-07-20" nay nằm ở C34 và tên test nói "in the closed phase" thay cho "in any other phase". Điều plan để ngỏ: dòng "Nguồn: …" của trang đọc trước cách danh sách dấu hiệu 10 px, như dòng nguồn dưới danh sách ở khung "6B · Dòng thời gian" của bản vẽ (đã mở bản vẽ để xem); ở trang Lộ trình dòng đó nói cho cả trang nên cách 22 px như các mục khác.
- 2026-12-31 · Task 4: Step 1 và Step 3 đúng như Expected (Step 1: G2, G3 xanh, C35 đỏ, mọi test có trước xanh; Step 3: `tsc` sạch, 298 tệp / 3460 test). Điều plan để ngỏ: khung chung của hai thẻ được tách ra thành `WeaningCardFrame` trong `components/weaning/WeaningCard.tsx`; các test "C2/C2" tới "C2/C13" xanh mà không sửa, và một phép so tạm (đã xóa) cho thấy thẻ của pha `open` vẽ ra giống hệt trước, từng thẻ HTML, ở 180 tổ hợp dữ liệu.
- 2026-12-31 · Sau Task 4, trước Task 5: tự làm hỏng mã của plan này theo 119 kiểu, mỗi lần một kiểu, trên một bản chép ngoài repo (chỉ các tệp đã commit). Lần đầu 102 kiểu bị test bắt. 15 kiểu lọt đã được ghim, chạy lại thì đỏ: mũi tên và `aria-controls` của mốc (C4), tên bé ở dòng gợi ý (C25), icon và màu của ba dòng lối vào (C13, C32), món của nhà lấy theo bản chụp ở bữa gần nhất, danh sách theo thứ tự nào cũng vậy (thêm một test C16), và đổi món chọn sẵn lấy đúng một món khác (C28). Hai kiểu còn lại: một kiểu không đổi được gì (coi món từ sữa là thịt cá trứng: món nào từ sữa cũng mang nhóm Sữa bò nên bước 1 vẫn bỏ qua), và effect cuộn hàng chip, chỉ trình duyệt mới thấy (Task 5). Không khởi động subagent nào.
- 2026-12-31 · Task 5, Step 1–3: Step 1: `tsc` sạch, 298 tệp / 3461 test. Step 2 và Step 3, các dòng "not run here": đúng như dự đoán (trang fixture 125 dòng, giống hệt tệp đi kèm, qua `tsc`; build với địa chỉ giả thoát 0, `/fixture-d` là trang tĩnh, 1 tệp của `.next/static` có `127.0.0.1:59999`, cổng 3917 trả 200; không chuỗi nào trong bản build có dạng tên một project Supabase thật). Server là một lệnh nền riêng, tệp pid giữ pid của chính tiến trình node.
- 2026-12-31 · Task 5, Step 4: chạy trong Chrome của người dùng qua Claude in Chrome, nối được ngay lần đầu; không dùng tới khung Browser của app. Cửa sổ rộng 2796 px, theme Tối theo máy, lúc 11:30–11:35. Cả 11 mục đúng kỳ vọng, không mục nào khác. Mục 4: script C trả đúng chuỗi của plan; hàng Tinh bột cuộn 667 px, chip nằm đúng giữa hàng, không cuộn thì chip ở ngoài khung nhìn; các hàng khác và chính phiếu không bị cuộn; đóng phiếu ngay thì không bị hỏi. Mục 5: script A trả đúng chuỗi của plan, toast "Đã ghi Ăn dặm · mì, nui · vừa lúc 11:31" kèm "Hoàn tác"; lần đầu toast đã tự đóng trước khi bấm nên tải lại trang như plan cho phép; sau đó lưu lại một lần nữa rồi bấm "Hoàn tác" ngay: ba gợi ý trở về như mục 3 (outbox có thêm một mục `delete`). Mục 9: `?age=132` tới `/dang-nhap`. Mục 10: ở cả năm địa chỉ, hai khung đều `sideways` 0 và `cut` rỗng. Mục 11: ở theme Ban đêm nút có dấu tích, nút hiện tại có vòng và nút viền phân biệt được, icon cảnh báo và mọi chữ đọc được.
- 2026-12-31 · Task 5, Step 4, xem thêm ngoài 11 mục: (a) trong hai khung điện thoại, phiếu mở từ "Mì, nui" có chip nằm trong khung nhìn ở cả hai bề rộng, lệch giữa 7 px vì Chrome trên máy này luôn hiện thanh cuộn 15 px (nên phần nội dung của hai khung thật ra rộng 375 và 360 px); (b) hai theme sáng: Hồng dịu ở trang Lộ trình, Trắng ở trang đọc trước và ở Lớn lên, thêm Ban đêm ở thẻ đếm ngày: mọi chữ đọc được, vạch ngăn của thẻ nhìn thấy được; (c) kho của service worker trong trình duyệt có `/an-dam` và `/an-dam/lo-trinh`; (d) console chỉ có lỗi của tiện ích Chrome trên máy, không có lỗi của app.
- 2026-12-31 · Task 5, Step 5: đúng như dự đoán. Script dọn trả `{"removed":3,"workers":1,"caches":1}`; kiểm lại: `kv` và `outbox` 0 dòng, không còn service worker, không còn cache; đã đóng tab. Server dừng bằng `kill` theo tệp pid; đã xóa `app/fixture-d` và `.next/types`; `tsc` sạch, build thường thoát 0, 0 tệp có địa chỉ giả, `git status` không còn tệp fixture nào trong `app/`, cổng 3917 trả `000`. Chạy lại sau cùng: 298 tệp / 3461 test.
- 2026-12-31 · Task 5, Step 6: đã soát bảng Requirement Coverage: 38 dòng (G1–G3, C1–C35), 39 test (C16 có hai), xanh cả ở lần chạy cuối. Test chứng minh từng yêu cầu được liệt kê trong báo cáo của phiên dựng (tệp `moc-d-bao-cao.md` trong thư mục ghi chú của nhóm phiên). Năm commit trên nhánh `feat/kim-bun-an-dam-d`, chưa gộp, chưa đẩy: `102979e` (Task 1), `1cebaf3` (Task 2), `0ea3456` (Task 3), `606c2e1` (Task 4), `7269f0c` (chỉ test). Status của plan này: implemented 2026-12-31; Status của spec để nguyên vì mốc E và F chưa dựng. Một điều cần biết trước khi mốc D có ích: luật "không gợi ý món từng gây phản ứng, không gợi ý món cùng nhóm dị ứng" chỉ đọc log `reaction`, mà tới mốc E app mới có chỗ ghi log đó; nên mốc E cần lên app trước khi pha tự mở ở ngày tuổi 183. Chưa ai xem trên điện thoại (M5, M7 là việc của người dùng); công tắc xem thử chỉ mở pha `open`, nên trước ngày tuổi 153 không máy thật nào thấy được trang đọc trước và thẻ đếm ngày.
- 2026-12-31 · Sau khi xong plan: người dùng trả lời "Merge and push". `main` kéo thẳng từ `cbb1c33` lên `7269f0c` và được đẩy lúc 11:44; Vercel "Deployment has completed" lúc 11:44. Bản đang chạy mang đúng commit đó (`sw.js`), `/an-dam/lo-trinh` trả 200, không có trang fixture. Những chỗ ở trên ghi "chưa gộp, chưa đẩy" là nói về lúc viết.
