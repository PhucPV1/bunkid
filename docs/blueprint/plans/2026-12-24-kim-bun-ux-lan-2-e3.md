# Kim Bun — UX lần 2, plan E3: trang Kiểm tra triệu chứng thành luồng từng bước Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25: R54, R55, R56, R61, D43–D45)

**Status:** approved 2026-12-25

**Goal:** Trang `/trieu-chung` hỏi từng nhóm một. Mỗi bước có lưới ô nhóm (vừa cho biết đang ở đâu, vừa để tới thẳng một nhóm), tên nhóm với "Nhóm i trên N", các chip và các dấu hiệu của riêng nhóm đó, và một thanh đáy với nút 115 tròn, nút chính ("Không có, sang …" hoặc "Tiếp: …") và nút chữ "Xem kết quả luôn". Kết quả ghi rõ nhóm chưa hỏi kèm nút "Trả lời nốt"; nút quay lại trên kết quả là "Sửa câu trả lời". Trang một tờ cũ, cùng thanh "Xem kết quả" và các nhóm chip mở ra đóng vào của nó, không còn.

**Architecture:** `TriageScreen` giữ một `useState(TRIAGE_START)` duy nhất và đưa mọi lần bấm qua `triageMove` (plan E1); kết quả được tính lại từ trạng thái mỗi lần vẽ bằng `evaluateTriage` với nhiệt độ đã chụp lúc bấm. Nó ghép các mảnh của plan E1 và E2: `PageHeader` (`small`, và nút quay lại `onClick` trên kết quả), `StepTiles`, `TemperatureCard` (chỉ ở bước `fever`), `StepChips`, `StepQuestions`, `StepBar`, `TriageResult`. `RedCallBar` chuyển sang `StepBar.tsx`. Bị xóa: `ResultBar.tsx`, `SymptomChips.tsx`, `triageLocked` và `triageAnswerCount` (R7 và R8 hết hiệu lực theo R64). Một task: test trước, mã sau; commit `feat` để lại cả bộ test xanh.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), TanStack Query 5.105.0, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan E1 và E2 (10 commit trên `main` @ `2f9daa5`). Baseline: `Test Files  252 passed (252)`, `Tests  2752 passed (2752)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1, A2 | A (§5.1) | Thuốc hạ sốt nhận theo tên; hai lỗi của trang triệu chứng. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md`, `…-a2.md` |
| B | B (§5.2) | Đồng hồ đang chạy có chữ. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md` |
| C1–C4 | C (§5.3) | Hôm nay gọn: tranh 390×244, nút chữ "Quên…", viên chờ đồng bộ vẽ nổi. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c1.md` tới `…-c4.md` |
| D1–D4 | D (§5.4) | Tab "Chăm sóc"; nút quay lại theo `tu`; tên "Kiểm tra triệu chứng"; "đồng hồ", "mất mạng"; cân nặng bằng kg. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d1.md` tới `…-d4.md` |
| E1 | E (§5.5), nền | Tên ngắn của nhóm "Hành vi, ăn bú"; luật thuần của luồng từng bước (`lib/rules/triageSteps.ts`); `PageHeader` có nút quay lại tại chỗ và tiêu đề nhỏ. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e1.md` |
| E2 | E, các mảnh của màn | Ô nhóm, chip, thẻ nhiệt độ, dòng dấu hiệu, thanh đáy; thẻ kết luận có dòng "Chưa hỏi", câu nhắc đo, và thẻ đỏ mới với nút 115 bên trong. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e2.md` |
| E3 | E, màn | `/trieu-chung` thành luồng từng bước; trang một tờ cũ bị xóa. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e3.md` |
| E4 | E, kiểm cuối | Kiểu, test, build; trang fixture; phần của T20; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e4.md` |
| F | F (§5.6) | Ghi bù, nhãn "Dừng", hoàn tác sửa và xóa; Bước 45. | chưa viết |

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Không migration, không đổi RLS, không thêm thư viện.
- Mọi lần ghi `logs` vẫn đi qua outbox (`enqueueLogChange`). Spec này không thêm cột hay trường nào vào `details`.
- Mục outbox lưu trên máy có thêm một trường tùy chọn `holdUntil` (R75); mục không có trường này được xử lý như hiện tại.
- Bản ghi đã có không bị đọc lại theo luật mới (R6).

### 3.2 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px. Ở bề rộng 375 px và 390 px: không chữ nào trong nút, nhãn hoặc ô bị cắt hay đè lên nhau, không có thanh cuộn ngang.
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét từ `lib/ui/icons.ts`; icon màu qua `ArtIcon`. Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh; ngoại lệ duy nhất, do người dùng chọn, là nút chữ của R25 trên đốm màu của nền trang (D42).
- Chạy được trên iOS 16.3 (browserslist `safari 16`). Thuộc tính mask viết cả `-webkit-mask-image` và `mask-image`.
- Không thêm chuyển động mới.
- Mọi phần tử bấm được là `<button>` hoặc `<a>` có tên đọc được; trạng thái chọn có `aria-pressed` hoặc `aria-current`, không chỉ bằng màu.
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.3 Tranh nguồn

- 24 tệp cảnh `{pose}-{period}-{family}.svg` giữ nguyên tên; khung nhìn đổi từ `0 0 390 340` thành `0 0 390 244` (R17).
- `docs/blueprint/art-src/build2.py` và `art_base.py` được sửa để sinh khung mới (`python3 build2.py <thư mục ra>`). Thư mục `docs/blueprint/art-src/app/scenes/` và `public/art/scenes/` giữ giống nhau từng byte.
- 42 tệp icon màu không đổi.

### 3.4 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không có DOM). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có. Vì vậy phần tương tác và phần hẹn giờ của toast (R2–R4, R54–R58, R72–R78) viết thành hàm thuần hoặc reducer để test được.
- Mốc làm việc gọi bằng chữ A–F (§5.7); M1–M9 là các bước kiểm thủ công (§7.2). Hết mỗi mốc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0. Mỗi mốc để app ở trạng thái dùng được.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.
- Đẩy lên `main` là triển khai: mỗi lần đẩy cần lời đồng ý của người dùng.

### 3.5 Chỗ bản vẽ khác spec

- Khung 1A chỉ cắt tranh cũ nên trăng bị cắt và mây nằm dưới lời chào; spec vẽ lại 24 cảnh (R17, R18).
- Khung 2A ghi nhãn "ĐANG NGỦ ĐƯỢC"; spec giữ nhãn hiện có ("ĐANG NGỦ"), vì nhãn dài nhất ("ĐANG NẰM SẤP ĐƯỢC") không vừa hàng có nhãn tuổi (R13).
- Khung 2A ghi "Đang ngủ" trên ô đồng hồ của thanh tab; spec ghi "Ngủ" (`timerLabel`), vì "Đang bú trái +1" không vừa ô (R14).
- Khung 3A ghi "Gọi 115, bác sĩ, nhóm máu và dị ứng"; spec giữ câu hiện có của thẻ Khẩn cấp (R35).
- Các khung 4A không vẽ dòng "Tuổi của bé", dòng miễn trừ và dòng "Lấy từ nhật ký trong 6 giờ qua."; xem R50, R63.
- Các khung "Hiện tại", 1B, 1C, 2B, 3B, 4B là để so sánh, không được chọn.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Patch.** Hai khối `diff`, đánh số theo thứ tự trong file này (mỗi khối sửa và thêm nhiều tệp, có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell).

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e3.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Xóa tệp trước khi áp patch.** Hai tệp được viết lại gần như toàn bộ (`components/triage/triage.test.tsx`, `components/triage/TriageScreen.tsx`). Để khối `diff` không phải chép lại mấy trăm dòng bị bỏ, mỗi patch được làm ra từ trạng thái *đã xóa* các tệp ghi ở bước đó: phải chạy lệnh `git rm` của bước trước rồi mới `git apply`, nếu không `git apply` báo tệp đã tồn tại và không áp gì. Trong patch, hai tệp ấy hiện là "new file"; trong commit, git vẫn ghi chúng là tệp được sửa. Nếu `git apply` hỏng sau khi đã `git rm` (ví dụ quên dán hàm `kb_patch`: "No valid patches in input"), chạy lại đúng hai dòng của bước; lệnh `git rm` lần hai báo lỗi vô hại. Muốn về trạng thái của commit gần nhất: `git restore --staged --worktree components lib`.
- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `2f9daa5`), đã áp đúng các patch của plan E1, E2 rồi của plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác.
- **Next.js.** `TriageScreen` vẫn là client component (`"use client"`) nhận `back` từ `BackFromAddress` như sau plan D2; trang `app/trieu-chung/page.tsx` không đổi. Patch không đụng API nào của Next.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan E1–E4 (untracked) và bản sửa spec (` M`) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan E4, Task 2). Vì vậy ở Step 2 và Step 4 chỉ `git add` đúng các đường dẫn ghi ở đó, không `git add -A` cả repo.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan E4, Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R47, R48, R49, R50, R51, R52, R53, R56, R57, R58, R59, R60, R62, R63, R64, R81; test T15, T16 |
| Plan E1 | R54, R55, R82, R83; test T14 |
| Plan E2 | R61 (thẻ đỏ và nút 115 trong thẻ; task này giữ nguyên nó trên màn mới, có test); các mảnh mà task này ghép lại |
| Plan E4 | Phần của T20 cho mốc E; kiểm cuối mốc của §3.4 (`bun run build`); chuẩn bị M7, M8 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2; R7 và R8 hết hiệu lực ở task này, theo R64). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4). R34–R43, R45, R46, R89; T11–T13 (plan D1–D4) |
| Không ở mốc E | R69–R78, R84, R85, R90; T17–T19, T21; phần "phiếu Ghi bù" của T20; M9: plan F. M1, M3–M6 do người dùng làm trên iPhone, và cùng M7, M8 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R48: tiêu đề 30 px / 36 px "đầu mỗi bước" | Trang kết quả cũng dùng tiêu đề 30 px | Để tiêu đề không đổi cỡ khi đi từ bước sang kết quả và ngược lại | gap filled — assistant |
| R48 và bản vẽ 4A (các khối cách nhau 14 px) | Các khối của trang cách nhau 18 px, như trang này đang có và như trang kết quả | Giữ nhịp sẵn có của trang; spec không ghi khoảng cách | gap filled — assistant |
| R63: dòng miễn trừ "trên trang kết quả như hiện tại" | Trang kết quả giữ dòng đó ở cả hai chỗ đang có: dưới phần đầu trang và cuối `TriageResult` | "Như hiện tại" | theo spec |
| R58: bấm nút chính thì cuộn về đầu trang | Trang cuộn về đầu mỗi khi bước đang mở đổi (nút chính, ô nhóm, "Trả lời nốt", "Làm lại"), khi vào hoặc rời kết quả, và khi câu lỗi nhiệt độ của R81 vừa hiện (để thấy câu lỗi trong thẻ ở đầu bước). Chọn chip, chọn dấu hiệu và gõ nhiệt độ không cuộn | R58 chỉ nói về nút chính; các lần đổi bước khác cũng thay toàn bộ nội dung | gap filled — assistant |
| Spec không nói khoảng trống cuối trang dưới thanh đáy | Ở các bước, `main` có `pb-14` (56 px): cộng 120 px của `AuthGate`, dòng cuối trang nằm trên thanh hai hàng (122 px) 10 px cả khi thanh cách đáy 44 px trên iPhone có tai thỏ (đo ở plan E4). Trang kết quả giữ `pb-4` | Thanh khóa 122 px của mốc A che 6 px cuối trang trên iPhone có tai thỏ (đã báo người dùng ở mốc A); mốc này sửa luôn | gap filled — assistant |
| R62: nút quay lại trên kết quả là "Sửa câu trả lời" | Trên kết quả không còn nút về trang trước (R40): từ kết quả vàng hoặc xanh ra bằng thanh tab; từ kết quả đỏ (thanh tab ẩn theo R61) ra bằng "Sửa câu trả lời" rồi nút quay lại của bước, hoặc "Làm lại" | Đúng chữ của R62; ghi ra để người dùng biết | theo spec |
| R47: nhóm trống theo tuổi bị bỏ | Nếu không còn bước nào (không xảy ra với nội dung hiện có: sáu nhóm đều có chip ở mọi tuổi), màn không vẽ gì | Chốt kiểu của TypeScript | gap filled — assistant |

## Contracts with Other Plans

**Consumes:**

- Plan E1, `lib/rules/triageSteps.ts`: `triageSteps`, `TRIAGE_START`, `triageMove`, `TriageAction`, `stepCount`, `totalCount`, `stepTiles`, `mainLabel`, `skipLabel`, `skipLocked`, `unaskedSteps`, `unaskedLine`, `feverUnmeasured`, `feverLocked`, `TEMPERATURE_STEP`, `FEVER_UNMEASURED`, đúng chữ ký ghi ở plan đó; `HeaderBack` và prop `small` của `PageHeader`.
- Plan E2: `StepTiles`, `StepChips`, `TemperatureCard`, `StepQuestions`, `StepBar`; `TriageResult` với `unasked`, `onAnswerRest`, `feverUnmeasured` và thẻ đỏ mới.
- Plan D2: `backFor("/trieu-chung")`, kiểu `Back`, và `components/nav/backlinks.test.tsx`, test đòi `TriageScreen.tsx` chứa đúng chuỗi `backFor("/trieu-chung")` và không chứa `back={{`.
- Đã có trên `main`: `evaluateTriage`, `parseCelsius`, `recentCelsius`, `suggestConditions`, `effectiveSymptoms`, `firstAidFor`, `wetDiapersInWindow`, `useRecentLogs`, `useEmergencyContacts` (khóa truy vấn `["emergency-contacts", familyId]`), `useHideChrome`, `keptState` và `withKeptState` (`components/ui/testState.ts`).

**Produces:**

- `TriageScreen({ baby, back }: { baby: Baby; back?: Back })`: chữ ký không đổi; trang `app/trieu-chung/page.tsx` không đổi.
- `components/triage/StepBar.tsx` xuất thêm `RedCallBar()`. `components/triage/ResultBar.tsx` và `components/triage/SymptomChips.tsx` không còn; `lib/rules/symptoms.ts` không còn `triageLocked` và `triageAnswerCount`.
- Cho plan E4: trên một bước, thanh đáy là `main .fixed.inset-x-4`, lưới ô là `main .grid.grid-cols-3`, chip là `main [role=group] > button`, dấu hiệu là `main ul.glass > li > button`, thẻ nhiệt độ là `main section.glass`; trên kết quả, thẻ kết luận là `[role=alert]`.
- Nhánh sau plan này: 12 commit trên `2f9daa5`; `Test Files  252 passed (252)`, `Tests  2739 passed (2739)`; `git diff --shortstat 2f9daa5..HEAD` in ` 22 files changed, 3004 insertions(+), 1139 deletions(-)`.

---

### Task 1: Màn từng bước (spec R47–R53, R56–R60, R62–R64, R81; test T15, T16)

**Files:**

- Rewrite: `components/triage/TriageScreen.tsx`
- Modify: `components/triage/StepBar.tsx`, `lib/rules/symptoms.ts`
- Delete: `components/triage/ResultBar.tsx`, `components/triage/SymptomChips.tsx`
- Test: `components/triage/triage.test.tsx` (viết lại), `components/triage/steps.test.tsx`, `lib/rules/symptoms.test.ts`

**Interfaces:**

- Consumes: mọi thứ ghi ở Contracts with Other Plans.
- Produces: `TriageScreen` mới; `RedCallBar` trong `StepBar.tsx`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `10`; tsc sạch; Test Files 252 passed (252), Tests 2752 passed (2752). Xem thêm ngoài plan: dòng Status của spec và của plan này đều bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 2f9daa5..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `10`; `tsc --noEmit` không in lỗi; `Test Files  252 passed (252)`, `Tests  2752 passed (2752)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Xóa tệp test cũ của màn, rồi viết test mới (patch 1)**

Kết quả khi thực thi: đã chạy `git rm -q components/triage/triage.test.tsx` rồi `kb_patch 1 | git apply --verbose`: ba dòng "Applied patch … cleanly" (`components/triage/steps.test.tsx`, `components/triage/triage.test.tsx`, `lib/rules/symptoms.test.ts`).

```bash
git rm -q components/triage/triage.test.tsx
kb_patch 1 | git apply --verbose
```

Expected: `git apply` in ba dòng "Applied patch … cleanly" (`steps.test.tsx`, `triage.test.tsx`, `symptoms.test.ts`).

Tệp cũ `triage.test.tsx` thử trang một tờ, `ResultBar`, `SymptomChips` và `TriageResult`: ba thứ đầu bị thay ở task này, còn test của `TriageResult` đã có tệp riêng từ plan E2, nên tệp bị xóa và viết lại. Patch 1 gồm ba tệp:

`components/triage/triage.test.tsx` (mới, chỉ còn test của `TriageScreen`). Cách thử giữ như tệp cũ: `renderToStaticMarkup` với `useState` giữ lại giá trị giữa các lần vẽ (`withKeptState`), và mỗi mảnh của màn được bọc lại để ghi props mà màn đưa cho nó trong lần vẽ cuối (`state.tiles`, `state.card`, `state.chips`, `state.questions`, `state.bar`, `state.result`, `state.header`; hàm `noted` bọc các mảnh không có hook, còn `PageHeader` có hook nên được vẽ như một phần tử). Test bấm bằng cách gọi các hàm trong props đó (ví dụ `state.bar?.onMain()`), rồi vẽ lại qua `renderScreen`. Em bé thử 105 ngày tuổi tính từ ngày chạy test, để cả sáu nhóm đều có chip lẫn dấu hiệu; danh bạ thử có một số điện thoại bịa. `window.scrollTo` là hàm giả. Hai khối:

- "a step" (T15): bước đầu từ trên xuống đúng thứ tự của R48, R50, R51, R63 (nút quay lại "Chăm sóc", tiêu đề 30 px, lưới ô, tên nhóm 17 px với "Nhóm 1 trên 6", thẻ nhiệt độ chứa chip, danh sách dấu hiệu, dòng miễn trừ, thanh đáy); không còn dòng tuổi, nút 115 lớn, công tắc, nhóm mở ra đóng vào (R50, R64), và `tel:115` duy nhất là nút tròn của thanh; thanh tab ẩn, `main` có `pb-14`; bước khác không có thẻ nhiệt độ và chip nằm ngay trên danh sách (R51); bước "Hành vi, ăn bú" in tên đầy đủ còn ô in "Hành vi" (R49); nhiệt độ từ nhật ký điền sẵn, có dòng ghi chú, khóa bật chip sốt, nút chính thành "Tiếp: Hô hấp" nhưng nút chữ vẫn khóa và không ghi số, nhìn từ bước khác ô Sốt ghi một dấu hiệu, tự gõ đúng số đó thì mở (R50, R51, R54, R56, R57); xóa số điền sẵn được; nhiệt độ dưới 35,5 °C là một dấu hiệu của nhóm Sốt, tự gõ hay từ nhật ký, còn đúng 35,5 °C thì không (R54); bật chip sốt khi ô trống thì có dòng nhắc, gõ số thì mất (R52); dòng phụ về tã ướt lấy từ nhật ký (R53); chọn và gõ không cuộn trang.
- "moving on" (T16): nút chính đánh dấu nhóm, mở nhóm sau và cuộn về đầu, và nút chữ đếm mọi nhóm trong khi nút chính đếm nhóm của nó (R54, R58); ô nhóm mở nhóm mà không đánh dấu, nhóm cuối không có nút chữ (R49, R56); "Xem kết quả luôn" không làm gì khi còn khóa (R57); nhiệt độ sai giữ bước Sốt và hiện câu lỗi với cả ba cách rời bước, trang cuộn về đầu đúng một lần, sửa xong thì đi tiếp (R81); kết quả đúng bằng `evaluateTriage` của các dấu hiệu đang chọn và nhiệt độ, danh bạ tới được danh sách gọi, nhiệt độ một mình cũng tới được phần sơ cứu và gợi ý, kết quả giữ nhiệt độ lúc bấm dù nhật ký có số mới, chip không đổi mức (R59); xem kết quả sớm thì có dòng "Chưa hỏi: Tiêu hóa, Da, Hành vi, Khác." và "Trả lời nốt" mở nhóm Tiêu hóa, giữ mọi câu trả lời (R60); đi hết sáu nhóm mà không chọn gì thì "Theo dõi tại nhà", không có dòng "Chưa hỏi" (R82); câu nhắc đo lặp lại trên kết quả (R52); kết quả đỏ có `tel:115` trong thẻ, trong danh bạ và trên thanh đỏ, không có cái nào giữa phần đầu trang và thẻ, thanh tab vẫn ẩn (R61, R64); vàng và xanh thì không có thanh riêng, thanh tab hiện lại (R61); trên kết quả nút quay lại là `<button>` "Sửa câu trả lời", bấm thì về đúng bước cũ với mọi lựa chọn (R62), dòng miễn trừ có ở hai chỗ (R63); "Làm lại" xóa hết và ô nhiệt độ lại hiện số của nhật ký (R62).

`components/triage/steps.test.tsx`: thêm khối `describe("RedCallBar")` (chuyển từ tệp vừa xóa): cùng chỗ và cùng dáng với `StepBar` một hàng, một liên kết đỏ `tel:115` rộng hết thanh.

`lib/rules/symptoms.test.ts`: bỏ hai khối `describe("triageAnswerCount …")` và `describe("triageLocked")` cùng hai dòng import của chúng.

```diff
diff --git a/components/triage/steps.test.tsx b/components/triage/steps.test.tsx
index 2114502..c8ae721 100644
--- a/components/triage/steps.test.tsx
+++ b/components/triage/steps.test.tsx
@@ -3,2 +3,3 @@ import { describe, expect, it, vi } from "vitest";
 import { TabBarView } from "@/components/nav/TabBar";
+import { Icon } from "@/components/ui/Icon";
 import { findElements, hostElements } from "@/components/ui/testTree";
@@ -7,3 +8,3 @@ import { FEVER_UNMEASURED, type StepTile } from "@/lib/rules/triageSteps";
 import { ICON_PATHS } from "@/lib/ui/icons";
-import { StepBar } from "./StepBar";
+import { RedCallBar, StepBar } from "./StepBar";
 import { StepChips } from "./StepChips";
@@ -471 +472,28 @@ describe("StepBar", () => {
 });
+
+// Spec 2026-12-24 (lần 2) R61 (T16).
+describe("RedCallBar", () => {
+  it("the bar in the tab bar's place, with one red 115 link across it", () => {
+    const html = renderToStaticMarkup(<RedCallBar />);
+    const step = renderToStaticMarkup(
+      <StepBar main="x" skip={null} onMain={() => {}} onSkip={() => {}} />,
+    );
+    const place = (markup: string) =>
+      classes(markup, /^<div class="([^"]*)"/).filter((name) =>
+        /^(glass-strong|fixed|inset-|bottom-|z-|mx-auto|max-w-|rounded-|print:)/.test(
+          name,
+        ),
+      );
+    expect(place(html)).toEqual(place(step));
+    expect(place(html)).toContain("rounded-full");
+    const link = /<a href="tel:115" class="([^"]*)">(.*)<\/a><\/div>$/.exec(
+      html,
+    );
+    for (const name of ["h-14", "flex-1", "bg-danger-solid", "text-on-danger"])
+      expect(link?.[1].split(" ")).toContain(name);
+    expect(link?.[2]).toBe(
+      `${renderToStaticMarkup(<Icon name="phone" size={22} />)}<span>Gọi cấp cứu 115</span>`,
+    );
+    expect(html).not.toContain("<button");
+  });
+});
diff --git a/components/triage/triage.test.tsx b/components/triage/triage.test.tsx
new file mode 100644
index 0000000..435ecab
--- /dev/null
+++ b/components/triage/triage.test.tsx
@@ -0,0 +1,872 @@
+import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
+import type { ComponentProps } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+import type { PageHeader } from "@/components/ui/PageHeader";
+import { keptState } from "@/components/ui/testState";
+import { TRIAGE } from "@/lib/content/triage";
+import { logsKey } from "@/lib/data/logs";
+import {
+  evaluateTriage,
+  questionText,
+  RESULT_TITLE,
+  visibleQuestions,
+} from "@/lib/rules/triage";
+import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";
+import { ageDays } from "@/lib/rules/time";
+import type { Baby, EmergencyContactRow, LogRow } from "@/lib/supabase/rows";
+import type { StepBar } from "./StepBar";
+import type { StepChips } from "./StepChips";
+import type { StepQuestions } from "./StepQuestions";
+import type { StepTiles } from "./StepTiles";
+import type { TemperatureCard } from "./TemperatureCard";
+import type { TriageResult } from "./TriageResult";
+import { TriageScreen } from "./TriageScreen";
+
+// What TriageScreen asks of the chrome, and what it hands each of its parts
+// in the last render. A part that was not drawn is null.
+const { state, noted } = vi.hoisted(() => {
+  const state = {
+    hideChrome: undefined as boolean | undefined,
+    header: null as ComponentProps<typeof PageHeader> | null,
+    tiles: null as ComponentProps<typeof StepTiles> | null,
+    card: null as ComponentProps<typeof TemperatureCard> | null,
+    chips: null as ComponentProps<typeof StepChips> | null,
+    questions: null as ComponentProps<typeof StepQuestions> | null,
+    bar: null as ComponentProps<typeof StepBar> | null,
+    result: null as ComponentProps<typeof TriageResult> | null,
+  };
+  // A module with one of its hook-free components wrapped: the wrapper notes
+  // the props it is given under `part`, then draws as the component does.
+  const noted = <M extends object>(
+    actual: M,
+    name: keyof M,
+    part: Exclude<keyof typeof state, "hideChrome">,
+  ): M => ({
+    ...actual,
+    [name]: (props: never) => {
+      state[part] = props;
+      return (actual[name] as (props: never) => unknown)(props);
+    },
+  });
+  return { state, noted };
+});
+vi.mock("react", async (importOriginal) => {
+  const { withKeptState } = await import("@/components/ui/testState");
+  return withKeptState(await importOriginal<typeof import("react")>());
+});
+vi.mock("@/components/actions/ChromeVisibility", () => ({
+  useHideChrome: (hide: boolean) => {
+    state.hideChrome = hide;
+  },
+}));
+// PageHeader has hooks, so it is drawn as an element, not called.
+vi.mock("@/components/ui/PageHeader", async (importOriginal) => {
+  const actual =
+    await importOriginal<typeof import("@/components/ui/PageHeader")>();
+  return {
+    ...actual,
+    PageHeader: (props: ComponentProps<typeof PageHeader>) => {
+      state.header = props;
+      return <actual.PageHeader {...props} />;
+    },
+  };
+});
+vi.mock("./StepTiles", async (original) =>
+  noted(await original<typeof import("./StepTiles")>(), "StepTiles", "tiles"),
+);
+vi.mock("./TemperatureCard", async (original) =>
+  noted(
+    await original<typeof import("./TemperatureCard")>(),
+    "TemperatureCard",
+    "card",
+  ),
+);
+vi.mock("./StepChips", async (original) =>
+  noted(await original<typeof import("./StepChips")>(), "StepChips", "chips"),
+);
+vi.mock("./StepQuestions", async (original) =>
+  noted(
+    await original<typeof import("./StepQuestions")>(),
+    "StepQuestions",
+    "questions",
+  ),
+);
+vi.mock("./StepBar", async (original) =>
+  noted(await original<typeof import("./StepBar")>(), "StepBar", "bar"),
+);
+vi.mock("./TriageResult", async (original) =>
+  noted(
+    await original<typeof import("./TriageResult")>(),
+    "TriageResult",
+    "result",
+  ),
+);
+
+const scrollTo = vi.fn();
+beforeEach(() => {
+  keptState.reset();
+  state.hideChrome = undefined;
+  scrollTo.mockClear();
+  vi.stubGlobal("window", { scrollTo });
+});
+afterEach(() => {
+  vi.unstubAllGlobals();
+});
+
+// 105 days old on the day the test runs: every group has chips and signs.
+const baby = {
+  id: "b1",
+  family_id: "f1",
+  name: "Bun",
+  dob: new Date(Date.now() - 105 * 86_400_000).toISOString().slice(0, 10),
+} as Baby;
+const AGE = ageDays(baby.dob, new Date());
+
+// The family's own number, for the call list of a result.
+const CONTACTS: EmergencyContactRow[] = [
+  {
+    id: "c1",
+    family_id: "f1",
+    label: "Bác sĩ Lan",
+    phone: "0900000000",
+    sort: 0,
+    created_by: "u1",
+    created_at: "2026-11-01T00:00:00Z",
+  },
+];
+
+// Every render goes through here: it rewinds the kept state and forgets what
+// the last render handed out.
+function renderScreen(
+  logs: LogRow[] | null = [],
+  back?: { href: string; label: string },
+) {
+  keptState.rewind();
+  Object.assign(state, {
+    header: null,
+    tiles: null,
+    card: null,
+    chips: null,
+    questions: null,
+    bar: null,
+    result: null,
+  });
+  const client = new QueryClient();
+  if (logs) client.setQueryData(logsKey("b1"), logs);
+  client.setQueryData(["emergency-contacts", "f1"], CONTACTS);
+  return renderToStaticMarkup(
+    <QueryClientProvider client={client}>
+      <TriageScreen baby={baby} back={back} />
+    </QueryClientProvider>,
+  );
+}
+
+const log = (type: string, details: object): LogRow => {
+  // An hour ago.
+  const at = new Date(Date.now() - 3_600_000).toISOString();
+  return {
+    id: `${type}1`,
+    baby_id: "b1",
+    type,
+    started_at: at,
+    ended_at: at,
+    details,
+    note: null,
+    created_by: "u1",
+    created_at: at,
+    updated_at: at,
+  } as LogRow;
+};
+const loggedTemperature = (celsius: number) =>
+  log("temperature", { celsius, method: "nach" });
+
+const DISCLAIMER = ">Thông tin tham khảo, không thay thế bác sĩ.</p>";
+const FIXED_BAR = "fixed inset-x-4";
+const TEL = 'href="tel:115"';
+const ERROR = "Nhiệt độ từ 30 đến 43°C, ví dụ 38,5.";
+// The first sign of a level the baby's age shows, as the list words it.
+const sign = (level: "red" | "yellow", group?: string) => {
+  const found = visibleQuestions(TRIAGE.questions, AGE).find(
+    (question) =>
+      question.level === level && (!group || question.group === group),
+  );
+  if (!found) throw new Error("content");
+  return { ...found, shown: questionText(found, AGE) };
+};
+const order = (html: string, parts: string[]) => {
+  const at = parts.map((part) => html.indexOf(part));
+  expect(at, parts.join(" | ")).not.toContain(-1);
+  expect(
+    [...at].sort((a, b) => a - b),
+    parts.join(" | "),
+  ).toEqual(at);
+};
+const tileStates = () => state.tiles?.tiles.map((tile) => tile.state);
+// The conclusion card of a result, whole: from its opening tag to the tag
+// that closes it.
+const alertCard = (html: string) => {
+  const from = html.indexOf('<div role="alert"');
+  let depth = 0;
+  for (const tag of html.slice(from).matchAll(/<div\b|<\/div>/g)) {
+    depth += tag[0] === "</div>" ? -1 : 1;
+    if (depth === 0) return html.slice(from, from + tag.index + 6);
+  }
+  throw new Error("no card");
+};
+
+// Spec 2026-12-24 (lần 2) §5.5 (T15): what one step draws.
+describe("TriageScreen: a step", () => {
+  // R39.
+  it("draws the back button it is given", () => {
+    const html = renderScreen([], {
+      href: "/dot-om/chi-tiet?id=e1",
+      label: "Đợt ốm",
+    });
+    expect(html).toMatch(
+      /<a[^>]*href="\/dot-om\/chi-tiet\?id=e1"[^>]*>.*Đợt ốm<\/a>/,
+    );
+    expect(html).not.toContain('href="/tien-ich"');
+  });
+
+  // R48, R50, R51, R63.
+  it("the first step, top to bottom: back, title, tiles, the group's name, the temperature card with its chip, the signs, the disclaimer, the bar", () => {
+    const html = renderScreen();
+    order(html, [
+      'href="/tien-ich"',
+      '<h1 class="text-[30px] leading-9 font-bold text-ink">Kiểm tra triệu chứng</h1>',
+      '<div class="grid grid-cols-3 gap-2">',
+      '<h2 class="text-[17px] leading-[22px] font-semibold text-ink">Sốt</h2>',
+      ">Nhóm 1 trên 6</span>",
+      "Nhiệt độ vừa đo (°C)",
+      ">Sốt hoặc sờ thấy nóng</button>",
+      "</section><ul ",
+      sign("yellow", "fever").shown,
+      `</ul><p class="px-1 text-[13px] text-muted"${DISCLAIMER}`,
+      FIXED_BAR,
+    ]);
+    // R38: the default way back.
+    expect(html).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
+    expect(html).toMatch(
+      /<span class="[^"]*\btext-\[13px\][^"]*\btext-muted\b[^"]*">Nhóm /,
+    );
+    // One tile per group, by its short name.
+    expect(state.tiles?.tiles.map((tile) => tile.label)).toEqual([
+      "Sốt",
+      "Hô hấp",
+      "Tiêu hóa",
+      "Da",
+      "Hành vi",
+      "Khác",
+    ]);
+    expect(tileStates()).toEqual([
+      "current",
+      "unasked",
+      "unasked",
+      "unasked",
+      "unasked",
+      "unasked",
+    ]);
+    // The signs and the chips are those of the fever group alone.
+    expect(state.questions?.questions.map((item) => item.group)).toEqual(
+      Array(state.questions?.questions.length).fill("fever"),
+    );
+    expect(state.chips?.chips.map((chip) => chip.code)).toEqual(["fever"]);
+    expect(html.split(DISCLAIMER)).toHaveLength(2);
+  });
+
+  // R50, R64, and what the one-page form had that the steps do not.
+  it("no age line, no large 115 pill, no switches and no accordion", () => {
+    const html = renderScreen();
+    expect(html).not.toContain("Tuổi của bé");
+    expect(html).not.toContain("Nhiệt độ gần nhất");
+    expect(html).not.toContain("Bé đang có gì?");
+    expect(html).not.toContain("Có dấu hiệu nào dưới đây?");
+    expect(html).not.toContain('role="switch"');
+    expect(html).not.toContain("aria-expanded");
+    // 115 is the round button of the bar, and nothing else.
+    expect(html.split(TEL)).toHaveLength(2);
+    expect(html.indexOf(TEL)).toBeGreaterThan(html.indexOf(FIXED_BAR));
+    expect(html).not.toContain(">Gọi cấp cứu 115</span>");
+    expect(html).toContain('aria-label="Gọi cấp cứu 115"');
+  });
+
+  // R56.
+  it("hides the tab bar, and leaves room for the bar's two rows", () => {
+    const html = renderScreen();
+    expect(state.hideChrome).toBe(true);
+    const main = (/<main class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");
+    expect(main).toContain("pb-14");
+    expect(main).not.toContain("pb-4");
+    expect(html.split(FIXED_BAR)).toHaveLength(2);
+  });
+
+  // R51: every step but the fever step.
+  it("another step: no temperature card, the chips right above the signs", () => {
+    renderScreen();
+    state.tiles?.onOpen("breathing");
+    const html = renderScreen();
+    expect(state.card).toBeNull();
+    expect(html).not.toContain("Nhiệt độ vừa đo");
+    order(html, [
+      ">Hô hấp</h2>",
+      ">Nhóm 2 trên 6</span>",
+      '<div role="group" aria-label="Hô hấp" class="flex flex-wrap gap-2">',
+      "</div></div><ul ",
+      `</ul><p class="px-1 text-[13px] text-muted"${DISCLAIMER}`,
+    ]);
+    expect(state.chips?.chips.map((chip) => chip.group)).toEqual(
+      Array(state.chips?.chips.length).fill("breathing"),
+    );
+    expect(html).not.toContain("Sốt hoặc sờ thấy nóng");
+    expect(tileStates()?.slice(0, 2)).toEqual(["unasked", "current"]);
+  });
+
+  // R49: the long name over the list, the short one on the tile.
+  it("Hành vi, ăn bú is the name of its step and Hành vi its tile", () => {
+    renderScreen();
+    state.tiles?.onOpen("behaviour");
+    const html = renderScreen();
+    expect(html).toContain(">Hành vi, ăn bú</h2>");
+    expect(html).toContain('aria-current="step"');
+    expect(html).toMatch(/aria-current="step"[^>]*>Hành vi<\/button>/);
+  });
+
+  // R50, R51, R54, R56, R57.
+  it("a reading from the diary fills the field, says so and locks the fever chip on; it opens nothing", () => {
+    const html = renderScreen([loggedTemperature(38.5)]);
+    expect(state.card).toMatchObject({
+      value: "38,5",
+      fromDiary: true,
+      error: false,
+      unmeasured: false,
+    });
+    expect(html).toContain('value="38,5"');
+    expect(html).toContain(">Lấy từ nhật ký trong 6 giờ qua.</p>");
+    expect(html).toMatch(
+      /aria-pressed="true" aria-disabled="true"[^>]*>✓ Sốt hoặc sờ thấy nóng<\/button>/,
+    );
+    expect(html).toContain(">Bật theo nhiệt độ đã nhập.</p>");
+    // The locked chip counts in n; it is no answer, and a locked text button
+    // shows no number.
+    expect(state.bar?.main).toBe("Tiếp: Hô hấp");
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn",
+      locked: true,
+    });
+    // Seen from another step, the fever tile shows the sign the reading
+    // turned on.
+    state.tiles?.onOpen("breathing");
+    renderScreen([loggedTemperature(38.5)]);
+    expect(state.tiles?.tiles[0]).toMatchObject({ state: "some", count: 1 });
+    state.tiles?.onOpen("fever");
+    renderScreen([loggedTemperature(38.5)]);
+    // The same reading typed by hand is one.
+    state.card?.onChange("38,5");
+    const typed = renderScreen([loggedTemperature(38.5)]);
+    expect(state.card).toMatchObject({ value: "38,5", fromDiary: false });
+    expect(typed).not.toContain("Lấy từ nhật ký trong 6 giờ qua.");
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn · đã chọn 1",
+      locked: false,
+    });
+  });
+
+  it("the field can be cleared of what the diary put there", () => {
+    renderScreen([loggedTemperature(38.5)]);
+    state.card?.onChange("");
+    const html = renderScreen([loggedTemperature(38.5)]);
+    expect(state.card).toMatchObject({ value: "", fromDiary: false });
+    expect(html).not.toContain("Bật theo nhiệt độ đã nhập.");
+    expect(state.bar?.main).toBe("Không có, sang Hô hấp");
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn",
+      locked: true,
+    });
+  });
+
+  // R54: a reading under 35,5°C is a red finding of the result, so the steps
+  // do not call it nothing.
+  it("a temperature under 35,5°C is a sign of the fever group", () => {
+    renderScreen();
+    state.card?.onChange("35");
+    const html = renderScreen();
+    expect(state.bar).toMatchObject({
+      main: "Tiếp: Hô hấp",
+      skip: { label: "Xem kết quả luôn · đã chọn 1", locked: false },
+    });
+    // No chip is turned on for it.
+    expect(html).not.toContain('aria-pressed="true"');
+    expect(html).not.toContain("Bật theo nhiệt độ đã nhập.");
+    state.bar?.onMain();
+    const next = renderScreen();
+    expect(state.tiles?.tiles[0]).toMatchObject({ state: "some", count: 1 });
+    expect(next).toContain('aria-label="Sốt: 1 dấu hiệu"');
+    expect(next).not.toContain('aria-label="Sốt: không có dấu hiệu"');
+    // The other groups count their own picks only.
+    expect(state.bar).toMatchObject({
+      main: "Không có, sang Tiêu hóa",
+      skip: { label: "Xem kết quả luôn · đã chọn 1", locked: false },
+    });
+    state.bar?.onSkip();
+    expect(renderScreen()).toContain(">Thân nhiệt dưới 35,5°C</li>");
+    expect(state.result?.result.level).toBe("red");
+
+    // From the diary it counts too, and answers nothing.
+    keptState.reset();
+    renderScreen([loggedTemperature(35)]);
+    expect(state.card).toMatchObject({ value: "35", fromDiary: true });
+    expect(state.bar).toMatchObject({
+      main: "Tiếp: Hô hấp",
+      skip: { label: "Xem kết quả luôn", locked: true },
+    });
+    // At 35,5°C there is no such sign.
+    keptState.reset();
+    renderScreen();
+    state.card?.onChange("35,5");
+    renderScreen();
+    expect(state.bar?.main).toBe("Không có, sang Hô hấp");
+  });
+
+  // R52.
+  it("the fever chip on with an empty field asks for a reading", () => {
+    const before = renderScreen();
+    expect(before).not.toContain(FEVER_UNMEASURED);
+    state.chips?.onToggle("fever");
+    const html = renderScreen();
+    expect(state.card?.unmeasured).toBe(true);
+    expect(html.split(FEVER_UNMEASURED)).toHaveLength(2);
+    order(html, [
+      ">✓ Sốt hoặc sờ thấy nóng</button>",
+      FEVER_UNMEASURED,
+      "<ul ",
+    ]);
+    expect(state.bar?.main).toBe("Tiếp: Hô hấp");
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn · đã chọn 1",
+      locked: false,
+    });
+    state.card?.onChange("37,5");
+    expect(renderScreen()).not.toContain(FEVER_UNMEASURED);
+    expect(state.card?.unmeasured).toBe(false);
+  });
+
+  // R53.
+  it("the sign about wet diapers keeps its line from the diary", () => {
+    const open = (logs: LogRow[] | null) => {
+      keptState.reset();
+      renderScreen(logs);
+      state.tiles?.onOpen("digestion");
+      return renderScreen(logs);
+    };
+    expect(open([])).toContain(
+      ">Nhật ký chưa ghi tã nào trong 24 giờ qua.</span>",
+    );
+    expect(state.questions?.notes).toEqual({
+      few_wet_diapers: "Nhật ký chưa ghi tã nào trong 24 giờ qua.",
+    });
+    expect(open([log("diaper", { wet: true, dirty: false })])).toContain(
+      ">Nhật ký ghi 1 tã ướt trong 24 giờ qua.</span>",
+    );
+    // While the diary has not loaded there is nothing to say.
+    expect(open(null)).not.toContain("Nhật ký");
+    expect(state.questions?.notes).toBeUndefined();
+  });
+
+  it("picking and typing never scroll the page", () => {
+    renderScreen();
+    state.chips?.onToggle("fever");
+    renderScreen();
+    state.questions?.onToggle(sign("yellow", "fever").code);
+    renderScreen();
+    state.card?.onChange("38");
+    renderScreen();
+    expect(state.questions?.checked.has(sign("yellow", "fever").code)).toBe(
+      true,
+    );
+    expect(scrollTo).not.toHaveBeenCalled();
+  });
+});
+
+// Spec 2026-12-24 (lần 2) §5.5 (T16): from step to step and to the result.
+describe("TriageScreen: moving on", () => {
+  // R58.
+  it("the main button marks the group answered and opens the next one, from the top", () => {
+    renderScreen();
+    expect(state.bar?.main).toBe("Không có, sang Hô hấp");
+    state.bar?.onMain();
+    const html = renderScreen();
+    expect(html).toContain(">Hô hấp</h2>");
+    expect(tileStates()?.slice(0, 3)).toEqual(["none", "current", "unasked"]);
+    expect(html).toContain('aria-label="Sốt: không có dấu hiệu"');
+    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
+    expect(state.bar?.main).toBe("Không có, sang Tiêu hóa");
+    // Something picked: the button reads on.
+    state.chips?.onToggle("cough");
+    renderScreen();
+    expect(state.bar?.main).toBe("Tiếp: Tiêu hóa");
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn · đã chọn 1",
+      locked: false,
+    });
+    state.bar?.onMain();
+    const next = renderScreen();
+    expect(next).toContain(">Tiêu hóa</h2>");
+    expect(next).toContain('aria-label="Hô hấp: 1 dấu hiệu"');
+    expect(next).toMatch(/>Hô hấp · 1<\/button>/);
+    // The main button counts its own group, the text button every group.
+    expect(state.bar).toMatchObject({
+      main: "Không có, sang Da",
+      skip: { label: "Xem kết quả luôn · đã chọn 1", locked: false },
+    });
+    expect(scrollTo).toHaveBeenCalledTimes(2);
+  });
+
+  // R49.
+  it("a tile opens its group and marks nothing; the last group has no text button", () => {
+    renderScreen();
+    state.tiles?.onOpen("other");
+    const html = renderScreen();
+    expect(html).toContain(">Khác</h2>");
+    expect(html).toContain(">Nhóm 6 trên 6</span>");
+    expect(tileStates()).toEqual([
+      "unasked",
+      "unasked",
+      "unasked",
+      "unasked",
+      "unasked",
+      "current",
+    ]);
+    expect(state.bar).toMatchObject({
+      main: "Không có, xem kết quả",
+      skip: null,
+    });
+    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
+    state.questions?.onToggle(sign("red", "other").code);
+    renderScreen();
+    expect(state.bar).toMatchObject({ main: "Xem kết quả", skip: null });
+  });
+
+  // R57.
+  it("Xem kết quả luôn does nothing until something is answered", () => {
+    renderScreen();
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn",
+      locked: true,
+    });
+    state.bar?.onSkip();
+    renderScreen();
+    expect(state.result).toBeNull();
+    expect(state.bar?.skip?.locked).toBe(true);
+    expect(scrollTo).not.toHaveBeenCalled();
+    // A temperature typed by hand opens it.
+    state.card?.onChange("36,8");
+    renderScreen();
+    expect(state.bar?.skip?.locked).toBe(false);
+  });
+
+  // R81.
+  it("a temperature that is not one holds the fever step and shows the error, whichever way out is pressed", () => {
+    renderScreen();
+    state.card?.onChange("abc");
+    renderScreen();
+    expect(state.card?.error).toBe(false);
+    const ways = [
+      () => state.bar?.onMain(),
+      () => state.tiles?.onOpen("skin"),
+      () => state.bar?.onSkip(),
+    ];
+    for (const leave of ways) {
+      leave();
+      const html = renderScreen();
+      expect(html).toContain(">Sốt</h2>");
+      expect(state.card?.error).toBe(true);
+      expect(html).toContain(
+        `<p role="alert" class="text-[15px] text-danger">${ERROR}</p>`,
+      );
+      expect(state.result).toBeNull();
+    }
+    // The page went to the top once, to show the error.
+    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
+    state.card?.onChange("37,2");
+    renderScreen();
+    state.bar?.onMain();
+    const html = renderScreen();
+    expect(html).toContain(">Hô hấp</h2>");
+    expect(html).not.toContain(ERROR);
+    // Back on the fever step the error is gone.
+    state.tiles?.onOpen("fever");
+    renderScreen();
+    expect(state.card).toMatchObject({ value: "37,2", error: false });
+  });
+
+  // R59.
+  it("the result is what evaluateTriage makes of the ticked signs and the temperature; chips change nothing", () => {
+    const yellow = sign("yellow", "fever");
+    renderScreen();
+    state.card?.onChange("40");
+    renderScreen();
+    state.questions?.onToggle(yellow.code);
+    renderScreen();
+    state.bar?.onSkip();
+    const html = renderScreen();
+    expect(state.result?.result).toEqual(
+      evaluateTriage({
+        questions: TRIAGE.questions,
+        checked: new Set([yellow.code]),
+        celsius: 40,
+        ageDays: AGE,
+      }),
+    );
+    expect(state.result?.result.level).toBe("red");
+    expect(html).toContain(">Sốt từ 40°C trở lên</li>");
+    expect(html).toContain(`>${yellow.shown}</li>`);
+    // The steps are gone, and so is their bar.
+    expect(state.tiles).toBeNull();
+    expect(state.bar).toBeNull();
+    expect(html).not.toContain("Nhóm ");
+    // The family's contacts reach the call list.
+    expect(state.result?.contacts).toEqual(CONTACTS);
+    expect(html).toContain('href="tel:0900000000"');
+
+    // The temperature alone reaches the first aid and the suggestions too.
+    keptState.reset();
+    renderScreen();
+    state.card?.onChange("40");
+    renderScreen();
+    state.bar?.onSkip();
+    renderScreen();
+    expect(state.result?.result).toEqual({
+      level: "red",
+      findings: [{ level: "red", text: "Sốt từ 40°C trở lên" }],
+    });
+    expect(state.result?.firstAid?.map((block) => block.code)).toEqual([
+      "fever",
+    ]);
+    expect(
+      state.result?.suggestions?.map((item) => item.article.code),
+    ).toContain("sot");
+
+    // The result keeps the temperature it was asked with: a reading that
+    // reaches the diary while it shows changes nothing.
+    keptState.reset();
+    renderScreen([loggedTemperature(38.5)]);
+    state.bar?.onMain();
+    renderScreen([loggedTemperature(38.5)]);
+    state.bar?.onSkip();
+    renderScreen([loggedTemperature(38.5)]);
+    const asked = state.result;
+    expect(asked?.result.level).toBe("yellow");
+    renderScreen([loggedTemperature(37)]);
+    expect(state.result?.result).toEqual(asked?.result);
+    expect(state.result?.firstAid).toEqual(asked?.firstAid);
+    expect(state.result?.suggestions).toEqual(asked?.suggestions);
+
+    // Chips alone: green, with what they suggest.
+    keptState.reset();
+    renderScreen();
+    state.tiles?.onOpen("breathing");
+    renderScreen();
+    state.chips?.onToggle("cough");
+    renderScreen();
+    state.bar?.onSkip();
+    renderScreen();
+    expect(state.result?.result).toEqual({ level: "green", findings: [] });
+    expect(state.result?.suggestions?.length).toBeGreaterThan(0);
+  });
+
+  // R60.
+  it("asked for early, the result names the groups not asked; Trả lời nốt opens the first of them with every answer kept", () => {
+    const red = sign("red", "breathing");
+    renderScreen();
+    state.bar?.onMain();
+    renderScreen();
+    state.questions?.onToggle(red.code);
+    renderScreen();
+    state.bar?.onSkip();
+    const html = renderScreen();
+    const line = "Chưa hỏi: Tiêu hóa, Da, Hành vi, Khác.";
+    expect(state.result?.unasked).toBe(line);
+    // The ticked sign reaches the first aid.
+    expect(state.result?.firstAid?.map((block) => block.code)).toEqual([
+      "breathing",
+    ]);
+    order(html, [
+      `>${RESULT_TITLE.red}</p>`,
+      `>${line}</p>`,
+      ">Trả lời nốt</button>",
+      `>${red.shown}</li>`,
+    ]);
+    scrollTo.mockClear();
+    state.result?.onAnswerRest?.();
+    const back = renderScreen();
+    expect(state.result).toBeNull();
+    expect(back).toContain(">Tiêu hóa</h2>");
+    expect(back).toContain(">Nhóm 3 trên 6</span>");
+    expect(tileStates()).toEqual([
+      "none",
+      "some",
+      "current",
+      "unasked",
+      "unasked",
+      "unasked",
+    ]);
+    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
+    // The sign is still ticked.
+    state.tiles?.onOpen("breathing");
+    renderScreen();
+    expect(state.questions?.checked.has(red.code)).toBe(true);
+  });
+
+  // R82.
+  it("every group passed with nothing: Theo dõi tại nhà, and no group left to ask", () => {
+    renderScreen();
+    for (let i = 0; i < 6; i += 1) {
+      state.bar?.onMain();
+      renderScreen();
+    }
+    const html = renderScreen();
+    expect(state.result?.result).toEqual({ level: "green", findings: [] });
+    expect(state.result?.unasked).toBeNull();
+    expect(html).toContain(`>${RESULT_TITLE.green}</p>`);
+    expect(html).not.toContain("Chưa hỏi");
+    expect(html).not.toContain("Trả lời nốt");
+    expect(scrollTo).toHaveBeenCalledTimes(6);
+  });
+
+  // R52.
+  it("the result repeats that the fever has no reading", () => {
+    renderScreen();
+    state.chips?.onToggle("fever");
+    renderScreen();
+    state.bar?.onSkip();
+    const html = renderScreen();
+    expect(state.result?.feverUnmeasured).toBe(true);
+    expect(html.split(FEVER_UNMEASURED)).toHaveLength(2);
+    // A reading that reaches the diary afterwards does not take it away.
+    expect(renderScreen([loggedTemperature(37)])).toContain(FEVER_UNMEASURED);
+    expect(state.result?.feverUnmeasured).toBe(true);
+    // With a reading there is nothing to repeat.
+    keptState.reset();
+    renderScreen();
+    state.chips?.onToggle("fever");
+    renderScreen();
+    state.card?.onChange("37,8");
+    renderScreen();
+    state.bar?.onSkip();
+    expect(renderScreen()).not.toContain(FEVER_UNMEASURED);
+    expect(state.result?.feverUnmeasured).toBe(false);
+  });
+
+  // R61, R64.
+  it("red: 115 inside the card and on a red bar, none under the header, no tab bar", () => {
+    const red = sign("red", "fever");
+    renderScreen();
+    state.questions?.onToggle(red.code);
+    renderScreen();
+    state.bar?.onSkip();
+    const html = renderScreen();
+    expect(html).toContain(`>${RESULT_TITLE.red}</p>`);
+    expect(state.hideChrome).toBe(true);
+    // The card's button, the call list's, the bar's.
+    expect(html.split(TEL)).toHaveLength(4);
+    const card = alertCard(html);
+    order(card, [`>${red.shown}</li>`, TEL, ">Gọi cấp cứu 115</span>"]);
+    expect(html.slice(0, html.indexOf('role="alert"'))).not.toContain(TEL);
+    expect(html.split(FIXED_BAR)).toHaveLength(2);
+    expect(html.lastIndexOf(">Gọi cấp cứu 115</span>")).toBeGreaterThan(
+      html.indexOf(">Làm lại<"),
+    );
+    const main = (/<main class="([^"]*)"/.exec(html)?.[1] ?? "").split(" ");
+    expect(main).toContain("pb-4");
+  });
+
+  // R61.
+  it("yellow and green: no bar of the page's own, the tab bar is back", () => {
+    for (const level of ["yellow", "green"] as const) {
+      keptState.reset();
+      renderScreen();
+      if (level === "yellow") {
+        state.questions?.onToggle(sign("yellow", "fever").code);
+        renderScreen();
+      } else state.card?.onChange("36,8");
+      renderScreen();
+      state.bar?.onSkip();
+      const html = renderScreen();
+      expect(html).toContain(`>${RESULT_TITLE[level]}</p>`);
+      expect(state.hideChrome).toBe(false);
+      expect(html).not.toContain(FIXED_BAR);
+      expect(html).not.toContain(">Gọi cấp cứu 115</span>");
+      // The call list's own 115 pill is all there is.
+      expect(html.split(TEL)).toHaveLength(2);
+    }
+  });
+
+  // R62, R63.
+  it("on the result the back button is Sửa câu trả lời: back to the step it was asked from, with every answer", () => {
+    const yellow = sign("yellow", "breathing");
+    renderScreen();
+    state.tiles?.onOpen("breathing");
+    renderScreen();
+    state.questions?.onToggle(yellow.code);
+    renderScreen();
+    state.chips?.onToggle("cough");
+    renderScreen();
+    state.bar?.onSkip();
+    const html = renderScreen();
+    expect(state.header?.back).toMatchObject({ label: "Sửa câu trả lời" });
+    expect(html).toMatch(
+      /<header[^>]*><div[^>]*><button type="button"[^>]*>.*?Sửa câu trả lời<\/button>/,
+    );
+    expect(html).not.toContain('href="/tien-ich"');
+    expect(html).toContain(">Kiểm tra triệu chứng</h1>");
+    // The disclaimer under the header and at the end, as before.
+    expect(html.split(DISCLAIMER)).toHaveLength(3);
+    scrollTo.mockClear();
+    const back = state.header?.back;
+    if (!back || !("onClick" in back)) throw new Error("no onClick");
+    back.onClick();
+    const step = renderScreen();
+    expect(state.result).toBeNull();
+    expect(step).toContain(">Hô hấp</h2>");
+    expect(state.questions?.checked.has(yellow.code)).toBe(true);
+    expect(state.chips?.selected.has("cough")).toBe(true);
+    expect(step).toMatch(/<a[^>]*href="\/tien-ich"[^>]*>.*Chăm sóc<\/a>/);
+    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
+  });
+
+  // R62.
+  it("Làm lại forgets every answer and starts at the first group", () => {
+    renderScreen([loggedTemperature(37)]);
+    state.card?.onChange("39,5");
+    renderScreen([loggedTemperature(37)]);
+    state.bar?.onMain();
+    renderScreen([loggedTemperature(37)]);
+    state.questions?.onToggle(sign("red", "breathing").code);
+    renderScreen([loggedTemperature(37)]);
+    state.bar?.onSkip();
+    renderScreen([loggedTemperature(37)]);
+    expect(state.result?.result.level).toBe("red");
+    scrollTo.mockClear();
+    state.result?.onRestart();
+    const html = renderScreen([loggedTemperature(37)]);
+    expect(state.result).toBeNull();
+    expect(html).toContain(">Sốt</h2>");
+    expect(tileStates()).toEqual([
+      "current",
+      "unasked",
+      "unasked",
+      "unasked",
+      "unasked",
+      "unasked",
+    ]);
+    // The field shows the diary's reading again.
+    expect(state.card).toMatchObject({ value: "37", fromDiary: true });
+    expect(state.questions?.checked.size).toBe(0);
+    expect(state.bar?.skip).toEqual({
+      label: "Xem kết quả luôn",
+      locked: true,
+    });
+    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
+  });
+});
diff --git a/lib/rules/symptoms.test.ts b/lib/rules/symptoms.test.ts
index c00c264..6589e7d 100644
--- a/lib/rules/symptoms.test.ts
+++ b/lib/rules/symptoms.test.ts
@@ -13,4 +13,2 @@ import {
   toggled,
-  triageAnswerCount,
-  triageLocked,
   visibleSymptoms,
@@ -204,49 +202 @@ describe("toggled", () => {
 });
-
-describe("triageAnswerCount (spec 2026-11-19 §6)", () => {
-  const chips = [s("fever", []), s("cough", [])];
-  const questions = [q("convulsion"), q("blue_lips")];
-  const count = (
-    selected: string[],
-    feverLocked: boolean,
-    checked: string[],
-  ) =>
-    triageAnswerCount({
-      chips,
-      selected: new Set(selected),
-      feverLocked,
-      questions,
-      checked: new Set(checked),
-    });
-
-  it("is 0 with nothing picked", () => {
-    expect(count([], false, [])).toBe(0);
-  });
-
-  it("adds the picked chips, the locked fever chip and the switches on", () => {
-    expect(count(["cough"], false, [])).toBe(1);
-    expect(count([], true, [])).toBe(1);
-    expect(count([], false, ["convulsion", "blue_lips"])).toBe(2);
-    expect(count(["cough"], true, ["convulsion"])).toBe(3);
-  });
-
-  it("ignores codes that are not among the chips or questions shown", () => {
-    expect(count(["rash"], false, ["infant_hot"])).toBe(0);
-  });
-});
-
-// Spec 2026-12-24 (lần 2) R7 (T4). `typed` is what the user typed into the
-// temperature field; null while the field still shows what the app filled in.
-describe("triageLocked", () => {
-  it("is locked with no answer and no temperature typed by hand", () => {
-    expect(triageLocked({ answers: 0, typed: null })).toBe(true);
-    expect(triageLocked({ answers: 0, typed: "" })).toBe(true);
-    expect(triageLocked({ answers: 0, typed: "  " })).toBe(true);
-  });
-
-  it("a typed temperature or one answer opens it", () => {
-    expect(triageLocked({ answers: 0, typed: "36,8" })).toBe(false);
-    expect(triageLocked({ answers: 1, typed: null })).toBe(false);
-    expect(triageLocked({ answers: 2, typed: "" })).toBe(false);
-  });
-});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: 24 dòng `×` (một của `RedCallBar` trong `steps.test.tsx`: "the bar in the tab bar's place, with one red 115 link across it"; 23 của `triage.test.tsx`; test "draws the back button it is given" không nằm trong số đó); Test Files 2 failed | 3 passed (5); Tests 24 failed | 53 passed (77). Không chạy `tsc` ở bước này (plan không ghi lệnh). Commit `a20240e`.

Run: `bunx vitest run components/triage lib/rules/symptoms.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests " | sed -E 's/ [0-9]+ms$//'`
Expected: 24 dòng `×`, rồi `Test Files  2 failed | 3 passed (5)`, `Tests  24 failed | 53 passed (77)`. 24 dòng đó là test của `RedCallBar` trong `steps.test.tsx` ("the bar in the tab bar's place, with one red 115 link across it": `StepBar.tsx` chưa xuất `RedCallBar`) và 23 trong 24 test của `triage.test.tsx`. Test duy nhất của tệp đó đã xanh là "draws the back button it is given" (trang cũ cũng vẽ nút quay lại được đưa cho). `tsc` lúc này báo một lỗi (`RedCallBar` chưa có trong `StepBar.tsx`); hết ở Step 3.

```bash
git add components/triage/triage.test.tsx components/triage/steps.test.tsx lib/rules/symptoms.test.ts
git commit -m "test(triage): the symptom check asks one group at a time" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Xóa ba tệp của trang một tờ, rồi viết màn mới (patch 2)**

Kết quả khi thực thi: đã chạy `git rm -q components/triage/TriageScreen.tsx components/triage/ResultBar.tsx components/triage/SymptomChips.tsx` rồi `kb_patch 2 | git apply --verbose`: ba dòng "Applied patch … cleanly" (`components/triage/StepBar.tsx`, `components/triage/TriageScreen.tsx`, `lib/rules/symptoms.ts`).

```bash
git rm -q components/triage/TriageScreen.tsx components/triage/ResultBar.tsx components/triage/SymptomChips.tsx
kb_patch 2 | git apply --verbose
```

Expected: `git apply` in ba dòng "Applied patch … cleanly" (`StepBar.tsx`, `TriageScreen.tsx`, `symptoms.ts`).

Patch 2 gồm ba tệp:

`components/triage/TriageScreen.tsx` (viết lại). Trạng thái là một `useState(TRIAGE_START)`. Mỗi lần vẽ: `steps = triageSteps({ ...TRIAGE, ageDays })`; chuỗi của ô nhiệt độ là `state.typed`, hoặc số của nhật ký trong 6 giờ qua khi `typed` còn `null`; `celsius = parseCelsius(chuỗi đó)`. Hàm `press(action)` gọi `triageMove` với `{ steps, celsius }`, lưu trạng thái mới, và cuộn về đầu trang khi bước, kết quả hoặc cờ lỗi vừa đổi (xem Spec Deviations). Khi `state.result` khác `null`, màn vẽ trang kết quả: `evaluateTriage`, `suggestConditions`, `firstAidFor` tính từ `state.checked`, `state.symptoms` và `state.result.celsius`; `TriageResult` nhận `unaskedLine(unaskedSteps(…))` hoặc `null`, `onAnswerRest`, `feverUnmeasured(state, celsius của kết quả)`, `onRestart`. Ngược lại màn vẽ bước `steps[state.step]`. Mấy điều dễ làm người đọc khựng lại:

- Nút quay lại của kết quả được đặt vào một hằng `edit: HeaderBack` rồi truyền `back={result ? edit : back}`. Không viết `back={{ … }}` thẳng trong JSX: `backlinks.test.tsx` cấm chuỗi `back={{` trong tệp này và đòi có `backFor("/trieu-chung")`.
- `useHideChrome(result === null || red)`: thanh tab ẩn ở mọi bước và dưới kết quả đỏ (R56, R61).
- Số của nút chính là `stepCount` của bước đang mở; số của nút chữ là `totalCount` của mọi bước, và `skipLabel` bỏ con số khi nút đang khóa (R54, R56). Cả hai nhận `celsius`, nên chip sốt bị khóa và nhiệt độ dưới 35,5 °C đều được đếm.
- Dòng phụ của `few_wet_diapers` được tính ở màn (cần nhật ký) và đưa cho `StepQuestions` qua `notes`; khi nhật ký chưa tải xong thì không có `notes`.
- `evaluateTriage` nhận `new Set(state.checked)` vì tham số của nó là `Set`, còn trạng thái giữ `ReadonlySet`.

`components/triage/StepBar.tsx`: thêm `RedCallBar` (chuyển nguyên từ `ResultBar.tsx`: một liên kết đỏ `tel:115` cao 56 px rộng hết thanh; thanh giữ đệm 6 px của nó).

`lib/rules/symptoms.ts`: bỏ `triageLocked` và `triageAnswerCount` (chỉ trang một tờ dùng).

```diff
diff --git a/components/triage/StepBar.tsx b/components/triage/StepBar.tsx
index fd6f141..9799f73 100644
--- a/components/triage/StepBar.tsx
+++ b/components/triage/StepBar.tsx
@@ -65 +65,16 @@ export function StepBar({
 }
+
+// Spec 2026-12-24 (lần 2) R61: the bar under a red result.
+export function RedCallBar() {
+  return (
+    <div className={bar("gap-2 rounded-full p-1.5")}>
+      <a
+        href="tel:115"
+        className={`flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-danger-solid px-5 text-base font-semibold whitespace-nowrap text-on-danger ${PRESS}`}
+      >
+        <Icon name="phone" size={22} />
+        <span>Gọi cấp cứu 115</span>
+      </a>
+    </div>
+  );
+}
diff --git a/components/triage/TriageScreen.tsx b/components/triage/TriageScreen.tsx
new file mode 100644
index 0000000..f686285
--- /dev/null
+++ b/components/triage/TriageScreen.tsx
@@ -0,0 +1,218 @@
+"use client";
+
+import { useState } from "react";
+import { useHideChrome } from "@/components/actions/ChromeVisibility";
+import { type HeaderBack, PageHeader } from "@/components/ui/PageHeader";
+import { CONDITIONS } from "@/lib/content/conditions";
+import { TRIAGE } from "@/lib/content/triage";
+import { useEmergencyContacts } from "@/lib/data/emergency";
+import { useRecentLogs } from "@/lib/data/logs";
+import { type Back, backFor } from "@/lib/nav";
+import { wetDiapersInWindow } from "@/lib/rules/ratings";
+import {
+  effectiveSymptoms,
+  firstAidFor,
+  suggestConditions,
+} from "@/lib/rules/symptoms";
+import { ageDays } from "@/lib/rules/time";
+import {
+  evaluateTriage,
+  parseCelsius,
+  recentCelsius,
+} from "@/lib/rules/triage";
+import {
+  feverLocked,
+  feverUnmeasured,
+  mainLabel,
+  skipLabel,
+  skipLocked,
+  stepCount,
+  stepTiles,
+  TEMPERATURE_STEP,
+  totalCount,
+  TRIAGE_START,
+  type TriageAction,
+  triageMove,
+  triageSteps,
+  unaskedLine,
+  unaskedSteps,
+} from "@/lib/rules/triageSteps";
+import type { Baby } from "@/lib/supabase/rows";
+import { RedCallBar, StepBar } from "./StepBar";
+import { StepChips } from "./StepChips";
+import { StepQuestions } from "./StepQuestions";
+import { StepTiles } from "./StepTiles";
+import { TemperatureCard } from "./TemperatureCard";
+import { TriageResult } from "./TriageResult";
+
+// Spec 2026-12-24 (lần 2) §5.5: one group of the content per step.
+export function TriageScreen({
+  baby,
+  back = backFor("/trieu-chung"),
+}: {
+  baby: Baby;
+  // Spec 2026-12-24 (lần 2) R39: where the address says the user came from.
+  back?: Back;
+}) {
+  const now = new Date();
+  const age = ageDays(baby.dob, now);
+  const logs = useRecentLogs(baby.id);
+  const contacts = useEmergencyContacts(baby.family_id);
+  const logged = recentCelsius(logs.data ?? [], now);
+  const [state, setState] = useState(TRIAGE_START);
+  const steps = triageSteps({ ...TRIAGE, ageDays: age });
+  // R50: prefilled from a temperature logged in the last 6 hours, editable.
+  const temperature =
+    state.typed ?? (logged === null ? "" : String(logged).replace(".", ","));
+  const celsius = parseCelsius(temperature);
+  const shown = state.result;
+  const result = shown
+    ? evaluateTriage({
+        questions: TRIAGE.questions,
+        checked: new Set(state.checked),
+        celsius: shown.celsius,
+        ageDays: age,
+      })
+    : null;
+  // R56, R61: a bar of the page's own takes the tab bar's place on every
+  // step and under a red result; leaving the page shows the tab bar again.
+  const red = result?.level === "red";
+  useHideChrome(result === null || red);
+
+  function press(action: TriageAction) {
+    const next = triageMove(state, action, { steps, celsius });
+    setState(next);
+    // R58: a new step, the result, or the error of R81 starts at the top.
+    if (
+      next.step !== state.step ||
+      next.result !== state.result ||
+      (next.badTemperature && !state.badTemperature)
+    )
+      window.scrollTo({ top: 0 });
+  }
+
+  // R62: on the result the back button returns to the answers.
+  const edit: HeaderBack = {
+    label: "Sửa câu trả lời",
+    onClick: () => press({ type: "edit" }),
+  };
+  const step = steps[state.step];
+  const header = (
+    <PageHeader title={TRIAGE.title} small back={result ? edit : back} />
+  );
+
+  // Bottom room for the page's bar: AuthGate gives 120 px. The red bar is
+  // 70 px and pb-4 clears it. The bar of a step is 122 px with its text
+  // button, also 44 px above the bottom on a notched phone: pb-14.
+  if (result && shown) {
+    const unasked = unaskedSteps(steps, state);
+    return (
+      <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-4">
+        {header}
+        <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
+        <TriageResult
+          result={result}
+          suggestions={suggestConditions({
+            symptoms: TRIAGE.symptoms,
+            articles: CONDITIONS.articles,
+            selected: effectiveSymptoms(state.symptoms, shown.celsius),
+            ageDays: age,
+          })}
+          firstAid={firstAidFor({
+            blocks: TRIAGE.firstAid,
+            checked: state.checked,
+            celsius: shown.celsius,
+            ageDays: age,
+            questions: TRIAGE.questions,
+          })}
+          ageDays={age}
+          contacts={contacts.data ?? []}
+          unasked={unasked.length > 0 ? unaskedLine(unasked) : null}
+          onAnswerRest={() => press({ type: "rest" })}
+          feverUnmeasured={feverUnmeasured(state, shown.celsius)}
+          onRestart={() => press({ type: "restart" })}
+        />
+        {red && <RedCallBar />}
+      </main>
+    );
+  }
+  if (!step) return null;
+
+  const count = stepCount(step, state, celsius);
+  const locked = skipLocked(steps, state);
+  const last = state.step === steps.length - 1;
+  const wet = wetDiapersInWindow(logs.data ?? [], now);
+  const diapersLogged = (logs.data ?? []).some(
+    (log) =>
+      log.type === "diaper" &&
+      now.getTime() - Date.parse(log.started_at) <= 24 * 3_600_000,
+  );
+  const chips = (
+    <StepChips
+      name={step.name}
+      chips={step.chips}
+      selected={state.symptoms}
+      feverLocked={feverLocked(celsius)}
+      onToggle={(code) => press({ type: "chip", code })}
+    />
+  );
+  return (
+    <main className="mx-auto flex max-w-md flex-col gap-[18px] px-4 pt-2 pb-14">
+      {header}
+      <StepTiles
+        tiles={stepTiles(steps, state, celsius)}
+        onOpen={(code) => press({ type: "open", code })}
+      />
+      <div className="flex items-baseline justify-between gap-3 px-1">
+        <h2 className="text-[17px] leading-[22px] font-semibold text-ink">
+          {step.name}
+        </h2>
+        <span className="text-[13px] leading-[18px] whitespace-nowrap text-muted">
+          {`Nhóm ${state.step + 1} trên ${steps.length}`}
+        </span>
+      </div>
+      {step.code === TEMPERATURE_STEP ? (
+        <TemperatureCard
+          value={temperature}
+          onChange={(text) => press({ type: "temperature", text })}
+          fromDiary={logged !== null && state.typed === null}
+          error={state.badTemperature}
+          unmeasured={feverUnmeasured(state, temperature)}
+        >
+          {chips}
+        </TemperatureCard>
+      ) : (
+        chips
+      )}
+      <StepQuestions
+        questions={step.questions}
+        checked={state.checked}
+        ageDays={age}
+        notes={
+          logs.data
+            ? {
+                few_wet_diapers: diapersLogged
+                  ? `Nhật ký ghi ${wet} tã ướt trong 24 giờ qua.`
+                  : "Nhật ký chưa ghi tã nào trong 24 giờ qua.",
+              }
+            : undefined
+        }
+        onToggle={(code) => press({ type: "question", code })}
+      />
+      <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
+      <StepBar
+        main={mainLabel(steps, state.step, count)}
+        skip={
+          last
+            ? null
+            : {
+                label: skipLabel(totalCount(steps, state, celsius), locked),
+                locked,
+              }
+        }
+        onMain={() => press({ type: "next" })}
+        onSkip={() => press({ type: "result" })}
+      />
+    </main>
+  );
+}
diff --git a/lib/rules/symptoms.ts b/lib/rules/symptoms.ts
index 900eacc..ced3d49 100644
--- a/lib/rules/symptoms.ts
+++ b/lib/rules/symptoms.ts
@@ -61,29 +61,2 @@ export function pickedSymptomCount(
 
-// Spec 2026-11-19 §6: n on the result bar, the picked chips (the locked fever
-// chip included) plus the switches that are on, among those shown.
-export function triageAnswerCount(input: {
-  chips: TriageSymptom[];
-  selected: ReadonlySet<string>;
-  feverLocked: boolean;
-  questions: TriageQuestion[];
-  checked: ReadonlySet<string>;
-}): number {
-  const { chips, selected, feverLocked, questions, checked } = input;
-  return (
-    pickedSymptomCount(chips, selected, feverLocked) +
-    questions.filter((question) => checked.has(question.code)).length
-  );
-}
-
-// Spec 2026-12-24 (lần 2) R7: nothing has been answered yet, so "Xem kết quả"
-// is locked. A temperature the app filled in from the diary is not an answer;
-// `typed` is what the user typed into the field, null while they have not.
-// `answers` counts what the user picked: not a fever chip a temperature locked on.
-export function triageLocked(input: {
-  answers: number;
-  typed: string | null;
-}): boolean {
-  return input.answers === 0 && (input.typed ?? "").trim() === "";
-}
-
 // A copy of the set with the item added, or removed if it was there.
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: lệnh đầu: không dòng × nào; Test Files 8 passed (8), Tests 142 passed (142). Lệnh thứ hai: `grep` không in gì; tsc sạch; không dòng × nào; Test Files 252 passed (252), Tests 2739 passed (2739). Commit `c6d71f9` (gồm cả hai lần xóa `ResultBar.tsx`, `SymptomChips.tsx`). Lệnh thứ ba: lệnh đầu không in gì; `12`; ` 22 files changed, 3004 insertions(+), 1139 deletions(-)`. Chưa đi luồng trong trình duyệt nào và chưa chạy `bun run build` (việc của plan E4).

Run: `bunx vitest run components/triage lib/rules/symptoms.test.ts lib/rules/triageSteps.test.ts components/nav/backlinks.test.tsx components/nav/backpages.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: không dòng `×` nào; `Test Files  8 passed (8)`, `Tests  142 passed (142)`. Hai tệp `components/nav/…` canh nút quay lại của plan D2: màn mới vẫn lấy nút từ `backFor("/trieu-chung")` và trang vẫn đưa `back` đọc từ địa chỉ.

Run: `grep -rnE "ResultBar|SymptomChips|triageLocked|triageAnswerCount" app components lib; bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `grep` không in gì (không nơi nào còn nhắc bốn tên đã xóa); `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  252 passed (252)`, `Tests  2739 passed (2739)`. Số test giảm 13 so với baseline của plan này: tệp cũ có 33 test, và năm test của `triageLocked` và `triageAnswerCount` bị bỏ; bộ mới có 24 test cho màn và 1 cho `RedCallBar`.

```bash
git add components/triage/TriageScreen.tsx components/triage/StepBar.tsx lib/rules/symptoms.ts
git commit -m "feat(triage): the symptom check asks one group at a time" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

`git rm` ở Step 3 đã đưa việc xóa `ResultBar.tsx` và `SymptomChips.tsx` vào index, nên commit này gồm cả hai lần xóa đó.

Run: `git status --short | grep -v "docs/blueprint/"; git log --oneline 2f9daa5..HEAD | wc -l; git diff --shortstat 2f9daa5..HEAD`
Expected: lệnh đầu không in gì (không còn gì chưa commit ngoài các file plan và bản sửa spec); `12`; rồi ` 22 files changed, 3004 insertions(+), 1139 deletions(-)`.

Đi hết luồng trong một trình duyệt thật (đi qua sáu nhóm, kết quả đỏ, "Trả lời nốt", "Sửa câu trả lời", "Làm lại"), `bun run build` và các số đo ở 375 và 390 px là việc của plan E4, chạy ngay sau plan này.
