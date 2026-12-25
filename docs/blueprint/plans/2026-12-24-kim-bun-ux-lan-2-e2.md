# Kim Bun — UX lần 2, plan E2: các mảnh của một bước, và thẻ kết luận Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25: R54, R55, R56, R61, D43–D45)

**Status:** approved 2026-12-25

**Goal:** Có đủ các mảnh mà màn từng bước (plan E3) ghép lại, mỗi mảnh có test riêng: lưới ô nhóm; hàng chip của một nhóm; thẻ nhiệt độ; danh sách dấu hiệu bấm cả dòng; thanh đáy có nút 115 tròn, nút chính và nút chữ. Và thẻ kết luận của kết quả được làm xong: nó in được dòng "Chưa hỏi: …" với nút "Trả lời nốt" và câu nhắc đo nhiệt độ, còn thẻ đỏ đổi sang nền hồng nhạt với nút đỏ "Gọi cấp cứu 115" ngay trong thẻ. Sau plan này người dùng thấy đúng một thay đổi, trên trang một tờ đang có: kết quả đỏ có thẻ mới, và nút 115 lớn dưới phần đầu trang không còn trên kết quả đỏ (nó nằm trong thẻ). Trang nhập chưa đổi.

**Architecture:** Năm component mới trong `components/triage/`, không có hook, nhận dữ liệu đã tính sẵn từ `lib/rules/triageSteps.ts` (plan E1): `StepTiles`, `StepChips`, `TemperatureCard`, `StepQuestions`, `StepBar`. Chưa trang nào dùng chúng. `TriageResult` nhận thêm ba prop tùy chọn (`unasked`, `onAnswerRest`, `feverUnmeasured`), thẻ đỏ của nó thành `danger-soft` với `Call115Button` bên trong. `TriageScreen` của trang một tờ đổi một dòng: không vẽ nút 115 lớn trên kết quả đỏ nữa. `ResultBar` và `SymptomChips` không bị đụng; plan E3 thay cả trang.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan E1 (6 commit trên `main` @ `2f9daa5`). Baseline: `Test Files  250 passed (250)`, `Tests  2703 passed (2703)`.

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (4 khối; một khối có thể sửa hoặc thêm nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e2.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `2f9daa5`), đã áp đúng các patch của plan E1 rồi của plan này theo thứ tự, lấy lại từ chính các tệp plan. Các dòng `×` có thể in ra theo thứ tự khác. Đường dẫn trong dòng `Error: Cannot find module …` là của máy đang chạy.
- **Next.js.** Bốn patch không đụng API nào của Next.
- **Số đo màu.** Các tỉ lệ tương phản ghi trong plan này tính bằng `contrastRatio` và `mixOver` của `lib/rules/contrast.ts` trên token của cả 7 theme; hai cặp màu mới có test (patch 1).
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan E1–E4 (untracked) và bản sửa spec (` M`) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan E4, Task 2). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan E4, Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

Một yêu cầu cần nhiều task thì ghi ở task làm xong nó.

| Task | Delivers |
| --- | --- |
| Task 1 | Phần vẽ của R48 (lưới ô nhóm), R49 (bốn trạng thái ô), R50, R51, R52 (dòng nhắc trong thẻ), R53, R56, R57; phần component của test T15 (plan E3 làm xong các yêu cầu này) |
| Task 2 | R61 (trên trang đang có; plan E3 giữ nguyên trên màn mới). Phần vẽ của R60 và của R52 trên kết quả; phần component của test T16 |
| Plan E1 | R54, R55, R82, R83; test T14; phần nội dung của R49; phần `PageHeader` của R48, R62 |
| Plan E3 | R47–R53, R56–R60, R62–R64, R81; test T15, T16 |
| Plan E4 | Phần của T20 cho mốc E; kiểm cuối mốc của §3.4; chuẩn bị M7, M8 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4). R34–R43, R45, R46, R89; T11–T13 (plan D1–D4) |
| Không ở mốc E | R69–R78, R84, R85, R90; T17–T19, T21; phần "phiếu Ghi bù" của T20; M9: plan F. M1, M3–M6 do người dùng làm trên iPhone, và cùng M7, M8 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R61 (D43): thẻ kết luận đỏ nền `danger-soft`, nút đỏ 115 trong thẻ, ở cả 7 theme | Đúng như vậy. Ở Ban đêm nút chỉ khác màu thẻ 1,2:1 (chữ của nút và của thẻ vẫn đạt từ 4,7:1), như mọi nút đỏ khác của theme đó | Hỏi người dùng ngày 2026-12-25 hai lần, có ảnh: lần đầu ba kiểu (A thẻ hồng nhạt như khung "Kết quả đỏ" của bản vẽ; B giữ thẻ đỏ, nút trắng; C giữ thẻ đỏ, nút dưới thẻ), họ chọn A; lần hai ba kiểu đó ở Ban đêm, họ chọn giữ A nguyên, không đổi nút sáng riêng cho Ban đêm | user |
| R8: trên trang hiện tại, kết quả đỏ giữ nút `Call115Button` lớn dưới phần đầu trang; R64: R8 hết hiệu lực khi mốc E xong | Task 2 bỏ nút lớn đó khỏi kết quả đỏ của trang hiện tại ngay khi thẻ có nút 115 bên trong (trang nhập vẫn giữ nút lớn cho tới plan E3). Thanh đáy đỏ của R8 giữ nguyên | Nếu để tới plan E3, giữa hai plan kết quả đỏ có hai nút 115 lớn chồng nhau cách một dòng chữ | assistant |
| R49: ô "có dấu hiệu" có nền `accent-tint`, chữ `accent-text` | Lớp `accent-tint` phủ lên một nền đặc `glass-solid` (`bg-glass-solid bg-linear-to-b from-accent-tint to-accent-tint`), cùng cách các ô của trang Lớn lên phủ màu lên nền đặc | Ô nằm thẳng trên nền trang. `accent-text` trên `accent-tint` phủ nền trang chỉ đạt 4,24:1 ở Hồng dịu và 4,29:1 ở Đào mơ, dưới mức 4,5:1 của §3.2, chưa kể đốm màu của nền. Trên nền đặc: từ 4,66:1 (Hồng dịu) tới 6,80:1, có test | gap filled — assistant |
| R49 chỉ ghi `aria-label` cho hai trạng thái | Ô đang mở và ô chưa hỏi không có `aria-label`: tên đọc là nhãn ngắn in trên ô. Ô đang mở không in con số dù nhóm đang có dấu hiệu (như khung "Bước 1: Sốt" của bản vẽ) | Theo đúng chữ của R49 và bản vẽ | theo spec |
| R51: "chip tô đậm khi chọn" | Chip giữ nguyên kiểu chip đang có của trang (đang chọn: nền `ink`, chữ `bg`, dấu "✓ " trước chữ; chưa chọn: kính). Bản vẽ tô chip đang chọn bằng màu nhấn | Spec chỉ đòi tô đậm và `aria-pressed`; đây là kiểu chip chọn của cả app (phiếu Nhiệt độ, phiếu Mốc phát triển), và dấu "✓" giữ cho trạng thái không chỉ dựa vào màu | gap filled — assistant |
| R50: nhãn và ô nhập "trên cùng một hàng" | Nhãn 15 px / 22 px đậm 600; ô nhập rộng 124 px, cao 44 px, chữ 16 px, placeholder màu `muted`; thẻ là kính bo 28 px, đệm 16 px, các phần cách nhau 10 px: các số của khung "Bước 1: Sốt". Thứ tự trong thẻ: hàng nhiệt độ, dòng "Lấy từ nhật ký trong 6 giờ qua.", câu lỗi, các chip, dòng "Bật theo nhiệt độ đã nhập.", dòng nhắc của R52 | R50 không ghi cỡ và thứ tự | gap filled — assistant |
| R53: nút rộng cả dòng, cao tối thiểu 56 px, vòng tròn 26 px | Danh sách là kính bo 28 px (bản vẽ); mỗi dòng đệm 14 px ngang và 17 px dọc (dòng một hàng chữ cao 58 px); vòng tròn chưa chọn có viền 2 px màu `muted`, đã chọn thì nền `accent` với dấu `check` màu `on-accent`. Dòng phụ của `few_wet_diapers` đổi từ `muted` sang `ink` khi dòng đang chọn | R53 không ghi đệm và màu viền. Trên nền `accent-tint` của dòng đang chọn, màu `muted` chỉ đạt 3,72:1 ở Ban đêm; `ink` đạt từ 5,17:1, có test | gap filled — assistant |
| R56: nút tròn 50 px và nút chính; nút chữ cao 44 px | Thanh đệm 8 px, các phần cách nhau 10 px; nút chính cao 50 px, chữ 16 px đậm 600, có mũi tên `chevronRight` 18 px sau chữ ở mọi bước trừ bước cuối: các số và mũi tên của bản vẽ 4A. Thanh hai hàng bo 28 px, thanh một hàng (bước cuối) bo tròn | R56 không ghi đệm, chiều cao nút chính và mũi tên | gap filled — assistant |
| R60: dòng "Chưa hỏi: …" và "nút phụ" "Trả lời nốt" ngay dưới tiêu đề kết luận | Cả hai nằm trong thẻ kết luận, giữa tiêu đề và danh sách phát hiện. Dòng chữ lấy màu chữ của thẻ. Nút cao 44 px là nút viền: viền 1 px và chữ cùng màu chữ của thẻ (`border-current`), không có nền riêng, không dùng nền kính của `Button` phụ | Tiêu đề kết luận nằm trong thẻ. Thẻ có ba màu nền; trên đó một nút nền kính hay nền đặc sáng gần như trùng màu thẻ. Viền và chữ dùng đúng cặp màu mà thẻ đã có test (`danger-ink`/`danger-soft`, `warn-ink`/`warn-soft`, `good-ink`/`good-soft`) | gap filled — assistant |
| R52: "cùng câu đó hiện trên trang kết quả, ngay dưới danh sách phát hiện" | Trên kết quả, câu đó là một dòng chữ đậm 600 trong thẻ kết luận, ngay dưới danh sách phát hiện (hoặc dưới tiêu đề khi không có phát hiện nào), màu chữ của thẻ; không có ô nền `warn-soft` như trong thẻ nhiệt độ | Thẻ kết luận vàng đã có nền `warn-soft`: ô cùng màu sẽ không thấy, và trên thẻ đỏ, xanh nó thành một mảng màu thứ hai. R52 chỉ ghi màu cho dòng trong thẻ nhiệt độ | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** plan E1: `StepTile`, `FEVER_UNMEASURED` (`lib/rules/triageSteps.ts`), đúng chữ ký ghi ở plan đó. Đã có trên `main`: `Icon`, `Glass`, `cx`, `ICON_PATHS` (`check`, `chevronRight`, `phone`), `FEVER_SYMPTOM`, `questionText`, `TabBarView`, `Call115Button`, `hostElements`, `findElements` (`components/ui/testTree.ts`), `contrastRatio`, `mixOver`.

**Produces** (plan E3 dùng đúng các tên và kiểu này):

- `components/triage/StepTiles.tsx`: `StepTiles({ tiles, onOpen }: { tiles: StepTile[]; onOpen: (code: string) => void })`. Lưới là `<div class="grid grid-cols-3 gap-2">`, mỗi ô một `<button>`.
- `components/triage/StepChips.tsx`: `StepChips({ name, chips, selected, feverLocked, onToggle }: { name: string; chips: TriageSymptom[]; selected: ReadonlySet<string>; feverLocked: boolean; onToggle: (code: string) => void })`; không có chip thì trả `null`. Các chip nằm trong `<div role="group" aria-label={name}>`.
- `components/triage/TemperatureCard.tsx`: `TemperatureCard({ value, onChange, fromDiary, error, unmeasured, children }: { value: string; onChange: (text: string) => void; fromDiary: boolean; error: boolean; unmeasured: boolean; children?: ReactNode })`. Thẻ là `<section class="glass …">`.
- `components/triage/StepQuestions.tsx`: `StepQuestions({ questions, checked, ageDays, notes, onToggle }: { questions: TriageQuestion[]; checked: ReadonlySet<string>; ageDays: number; notes?: Record<string, string>; onToggle: (code: string) => void })`; không có câu hỏi thì trả `null`. Danh sách là `<ul class="glass …">`.
- `components/triage/StepBar.tsx`: `StepBar({ main, skip, onMain, onSkip }: { main: string; skip: { label: string; locked: boolean } | null; onMain: () => void; onSkip: () => void })`. Thanh là `<div class="glass-strong fixed inset-x-4 …">`. Tệp này chưa có `RedCallBar`; plan E3 chuyển nó sang từ `ResultBar.tsx`.
- `components/triage/TriageResult.tsx`: thêm `unasked?: string | null`, `onAnswerRest?: () => void`, `feverUnmeasured?: boolean`; thẻ đỏ mang `bg-danger-soft text-danger-ink` và chứa `Call115Button label="Gọi cấp cứu 115"`. Thẻ kết luận là `<div role="alert" …>`.
- `components/triage/triageresult.test.tsx`: mọi test của `TriageResult` (9 test). Các test của `TriageResult` trong `triage.test.tsx` cũ vẫn còn đó, một test đã sửa; plan E3 xóa cả tệp cũ.
- Nhánh sau plan này: 10 commit trên `2f9daa5`; `Test Files  252 passed (252)`, `Tests  2752 passed (2752)`.

---

### Task 1: Các mảnh của một bước (phần vẽ của spec R48–R53, R56, R57; phần của test T15)

**Files:**

- Create: `components/triage/StepTiles.tsx`, `components/triage/StepChips.tsx`, `components/triage/TemperatureCard.tsx`, `components/triage/StepQuestions.tsx`, `components/triage/StepBar.tsx`
- Test: `components/triage/steps.test.tsx` (mới), `lib/ui/contrast.test.ts`

**Interfaces:**

- Consumes: `StepTile`, `FEVER_UNMEASURED` (plan E1).
- Produces: năm component với chữ ký ghi ở Contracts with Other Plans.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `6`; tsc sạch; Test Files 250 passed (250), Tests 2703 passed (2703). Xem thêm ngoài plan: dòng Status của spec và của plan này đều bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 2f9daa5..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `6`; `tsc --noEmit` không in lỗi; `Test Files  250 passed (250)`, `Tests  2703 passed (2703)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply --verbose` báo áp sạch cả `components/triage/steps.test.tsx` (tệp mới) và `lib/ui/contrast.test.ts`.

`lib/ui/contrast.test.ts`: hai test mới cho mỗi theme (14 test), đặt trước test của công tắc: chữ `accent-text` trên `accent-tint` phủ `glass-solid` (ô "có dấu hiệu"); chữ `ink` trên `accent-tint` phủ kính (dòng dấu hiệu đang chọn và dòng phụ của nó). Cả hai phải đạt 4,5:1. Đây là test canh: không token nào đổi, nên chúng xanh ngay.

`components/triage/steps.test.tsx` (mới), mỗi component một khối:

- `StepTiles` (R48, R49): lưới ba cột cách nhau 8 px; mỗi ô là nút cao 44 px, một dòng; ô đang mở có `aria-current="step"`, nền `accent`, chỉ in nhãn ngắn; ô "không có gì" nền `good-soft`, có dấu `check` và `aria-label` "`{name}`: không có dấu hiệu"; ô "có dấu hiệu" mang đủ năm lớp của nền đặc phủ `accent-tint`, chữ "`{nhãn ngắn}` · `{n}`", `aria-label` "`{name}`: `{n}` dấu hiệu" (tên đầy đủ, ví dụ "Hành vi, ăn bú: 2 dấu hiệu"); ô chưa hỏi là kính, chữ `ink`; bấm ô thì gọi `onOpen` với mã của nó.
- `StepChips` (R51): không có chip thì không vẽ gì; một hàng tự xuống dòng, các chip cao 44 px, trong `role="group"` mang tên nhóm; chip đang chọn có `aria-pressed="true"`, nền `ink`, dấu "✓ "; từ 38 °C chip `fever` bật, có `aria-disabled="true"` và dòng "Bật theo nhiệt độ đã nhập."; bấm chip bị khóa không gọi `onToggle`.
- `TemperatureCard` (R50, R52): nhãn "Nhiệt độ vừa đo (°C)" và ô nhập (placeholder "Chưa đo", `inputMode="decimal"`) trong cùng một `<label>` xếp hàng ngang; không còn dòng "Tuổi của bé"; gõ thì `onChange` nhận đúng chuỗi; thứ tự: dòng nhật ký, câu lỗi (`role="alert"`), `children`, dòng nhắc nền `warn-soft` chữ `warn-ink`; mỗi dòng chỉ hiện khi được yêu cầu.
- `StepQuestions` (R53): không có câu hỏi thì không vẽ gì; mỗi dấu hiệu là một `<button>` rộng cả dòng, cao tối thiểu 56 px, có `aria-pressed`; dòng đang chọn có nền `accent-tint` và dấu `check` trong vòng tròn 26 px nền `accent`; số nhịp thở lấy theo tuổi; dòng phụ nằm dưới dấu hiệu của nó, màu `muted`, và thành `ink` khi dòng đang chọn; không còn công tắc nào.
- `StepBar` (R56, R57): cùng chỗ với thanh tab (đọc các lớp vị trí từ markup của `TabBarView`); liên kết `tel:115` tròn 50 px có `aria-label` "Gọi cấp cứu 115", rồi nút chính cao 50 px có mũi tên; có nút chữ thì thanh hai hàng bo 28 px, nút chữ cao 44 px, rộng cả thanh, chữ `accent-text`; bước cuối (`skip` là `null`) thì một hàng bo tròn, không mũi tên; nút chữ bị khóa có `aria-disabled="true"`, mờ 50% và không có `onClick`; nút chính không bao giờ bị khóa.

```diff
diff --git a/components/triage/steps.test.tsx b/components/triage/steps.test.tsx
new file mode 100644
index 0000000..2114502
--- /dev/null
+++ b/components/triage/steps.test.tsx
@@ -0,0 +1,471 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { TabBarView } from "@/components/nav/TabBar";
+import { findElements, hostElements } from "@/components/ui/testTree";
+import { TRIAGE } from "@/lib/content/triage";
+import { FEVER_UNMEASURED, type StepTile } from "@/lib/rules/triageSteps";
+import { ICON_PATHS } from "@/lib/ui/icons";
+import { StepBar } from "./StepBar";
+import { StepChips } from "./StepChips";
+import { StepQuestions } from "./StepQuestions";
+import { StepTiles } from "./StepTiles";
+import { TemperatureCard } from "./TemperatureCard";
+
+const classes = (html: string | undefined, pattern: RegExp) =>
+  (pattern.exec(html ?? "")?.[1] ?? "").split(" ");
+// Every <button …>…</button> of the markup, whole.
+const buttons = (html: string) => html.match(/<button.*?<\/button>/g) ?? [];
+const CHECK = `d="${ICON_PATHS.check}"`;
+
+// Spec 2026-12-24 (lần 2) R48, R49 (T15).
+describe("StepTiles", () => {
+  const TILES: StepTile[] = [
+    { code: "fever", name: "Sốt", label: "Sốt", state: "none", count: 0 },
+    {
+      code: "breathing",
+      name: "Hô hấp",
+      label: "Hô hấp",
+      state: "current",
+      count: 3,
+    },
+    {
+      code: "behaviour",
+      name: "Hành vi, ăn bú",
+      label: "Hành vi",
+      state: "some",
+      count: 2,
+    },
+    { code: "other", name: "Khác", label: "Khác", state: "unasked", count: 0 },
+  ];
+  const html = renderToStaticMarkup(
+    <StepTiles tiles={TILES} onOpen={() => {}} />,
+  );
+  const [none, current, some, unasked] = buttons(html);
+
+  it("a grid of three columns, 8 px apart, of buttons 44 px high on one line", () => {
+    expect(html).toMatch(/^<div class="grid grid-cols-3 gap-2">/);
+    expect(buttons(html)).toHaveLength(4);
+    for (const tile of buttons(html)) {
+      const names = classes(tile, /class="([^"]*)"/);
+      for (const name of ["h-11", "rounded-full", "whitespace-nowrap"])
+        expect(names).toContain(name);
+      expect(names).toEqual(
+        expect.arrayContaining(["text-sm", "font-semibold"]),
+      );
+    }
+  });
+
+  it("the open step: the accent colour, aria-current, its short name alone", () => {
+    expect(current).toContain('aria-current="step"');
+    expect(current).toContain("bg-accent text-on-accent");
+    expect(current).toMatch(/>Hô hấp<\/button>$/);
+    expect(current).not.toContain("aria-label");
+    expect(html.match(/aria-current=/g)).toHaveLength(1);
+  });
+
+  it("answered with nothing: green, a check, and said in words", () => {
+    expect(none).toContain('aria-label="Sốt: không có dấu hiệu"');
+    expect(none).toContain("bg-good-soft text-good-ink");
+    expect(none).toContain(CHECK);
+    expect(none).toMatch(/<\/svg>Sốt<\/button>$/);
+    expect(html.match(new RegExp(CHECK, "g"))).toHaveLength(1);
+  });
+
+  it("with signs: the accent tint over an opaque surface, the short name and the number", () => {
+    expect(some).toContain('aria-label="Hành vi, ăn bú: 2 dấu hiệu"');
+    for (const name of [
+      "bg-glass-solid",
+      "bg-linear-to-b",
+      "from-accent-tint",
+      "to-accent-tint",
+      "text-accent-text",
+    ])
+      expect(classes(some, /class="([^"]*)"/)).toContain(name);
+    expect(some).toMatch(/>Hành vi · 2<\/button>$/);
+  });
+
+  it("not asked yet: glass and ink, its short name alone", () => {
+    expect(unasked).toContain("glass text-ink");
+    expect(unasked).toMatch(/>Khác<\/button>$/);
+    expect(unasked).not.toContain("aria-label");
+    expect(unasked).not.toContain("aria-current");
+  });
+
+  it("a press on a tile asks to open its step", () => {
+    const onOpen = vi.fn();
+    const tiles = hostElements(StepTiles({ tiles: TILES, onOpen }), "button");
+    expect(tiles).toHaveLength(4);
+    for (const tile of tiles) expect(tile.props.type).toBe("button");
+    (tiles[2].props.onClick as () => void)();
+    expect(onOpen).toHaveBeenCalledExactlyOnceWith("behaviour");
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R51 (T15).
+describe("StepChips", () => {
+  const pick = (...codes: string[]) =>
+    TRIAGE.symptoms.filter((symptom) => codes.includes(symptom.code));
+  const chips = ({
+    codes = ["runny_nose", "cough"],
+    selected = [] as string[],
+    feverLocked = false,
+  }) =>
+    renderToStaticMarkup(
+      <StepChips
+        name="Hô hấp"
+        chips={pick(...codes)}
+        selected={new Set(selected)}
+        feverLocked={feverLocked}
+        onToggle={() => {}}
+      />,
+    );
+
+  it("a step without chips draws no row", () => {
+    expect(chips({ codes: [] })).toBe("");
+  });
+
+  it("one wrapping row of 44 px chips, named after the group", () => {
+    const html = chips({});
+    expect(html).toContain(
+      '<div role="group" aria-label="Hô hấp" class="flex flex-wrap gap-2">',
+    );
+    expect(buttons(html)).toHaveLength(2);
+    for (const chip of buttons(html)) expect(chip).toContain("min-h-11");
+    expect(html).not.toContain("aria-expanded");
+  });
+
+  it("a picked chip is filled and says so; the others are glass", () => {
+    const [nose, cough] = buttons(chips({ selected: ["cough"] }));
+    expect(cough).toMatch(/aria-pressed="true"[^>]*>✓ Ho<\/button>/);
+    expect(cough).toContain("bg-ink text-bg font-semibold");
+    expect(nose).toMatch(
+      /aria-pressed="false"[^>]*>Sổ mũi, nghẹt mũi, hắt hơi<\/button>/,
+    );
+    expect(nose).toContain("glass font-medium text-ink");
+  });
+
+  it("from 38°C the fever chip is on, locked, and says why", () => {
+    const html = chips({ codes: ["fever"], feverLocked: true });
+    expect(html).toMatch(
+      /aria-pressed="true" aria-disabled="true"[^>]*>✓ Sốt hoặc sờ thấy nóng<\/button>/,
+    );
+    expect(html).toContain(">Bật theo nhiệt độ đã nhập.</p>");
+    // The lock is the fever chip's alone.
+    const other = chips({ feverLocked: true });
+    expect(other).not.toContain("aria-disabled");
+    expect(other).not.toContain("Bật theo nhiệt độ đã nhập.");
+    expect(chips({ codes: ["fever"] })).not.toContain(
+      "Bật theo nhiệt độ đã nhập.",
+    );
+  });
+
+  it("a press toggles a chip, but not the locked fever chip", () => {
+    const onToggle = vi.fn();
+    const [fever, cough] = findElements(
+      StepChips({
+        name: "x",
+        chips: pick("fever", "cough"),
+        selected: new Set(),
+        feverLocked: true,
+        onToggle,
+      }),
+      (el) => el.type === "button",
+    );
+    (fever.props.onClick as () => void)();
+    expect(onToggle).not.toHaveBeenCalled();
+    (cough.props.onClick as () => void)();
+    expect(onToggle).toHaveBeenCalledExactlyOnceWith("cough");
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R50, R52 (T15).
+describe("TemperatureCard", () => {
+  const card = (props: Partial<Parameters<typeof TemperatureCard>[0]> = {}) =>
+    renderToStaticMarkup(
+      <TemperatureCard
+        value=""
+        onChange={() => {}}
+        fromDiary={false}
+        error={false}
+        unmeasured={false}
+        {...props}
+      />,
+    );
+
+  it("a glass card: the label and the field on one row, and nothing else", () => {
+    const html = card();
+    expect(html).toMatch(/^<section class="glass rounded-\[28px\] [^"]*">/);
+    expect(html).toMatch(
+      /<label class="flex items-center justify-between gap-3"><span [^>]*>Nhiệt độ vừa đo \(°C\)<\/span><input [^>]*\/><\/label><\/section>$/,
+    );
+    expect(html).toContain('placeholder="Chưa đo"');
+    expect(html).toContain('inputMode="decimal"');
+    expect(html).toContain('value=""');
+    // The placeholder is read at the contrast of other small text.
+    expect(classes(html, /<input [^>]*class="([^"]*)"/)).toEqual(
+      expect.arrayContaining([
+        "min-h-11",
+        "text-base",
+        "placeholder:text-muted",
+      ]),
+    );
+    expect(html).not.toContain("<p");
+    expect(html).not.toContain("Tuổi của bé");
+  });
+
+  it("shows what it is given, and hands on what is typed", () => {
+    expect(card({ value: "38,5" })).toContain('value="38,5"');
+    const onChange = vi.fn();
+    const [input] = hostElements(
+      TemperatureCard({
+        value: "",
+        onChange,
+        fromDiary: false,
+        error: false,
+        unmeasured: false,
+      }).props.children,
+      "input",
+    );
+    (input.props.onChange as (event: unknown) => void)({
+      target: { value: "37,2" },
+    });
+    expect(onChange).toHaveBeenCalledExactlyOnceWith("37,2");
+  });
+
+  it("the diary line, the error, the chips, then the reminder to measure", () => {
+    const html = card({
+      fromDiary: true,
+      error: true,
+      unmeasured: true,
+      children: <b>chips</b>,
+    });
+    const order = [
+      "</label>",
+      ">Lấy từ nhật ký trong 6 giờ qua.</p>",
+      '<p role="alert" class="text-[15px] text-danger">Nhiệt độ từ 30 đến 43°C, ví dụ 38,5.</p>',
+      "<b>chips</b>",
+      `>${FEVER_UNMEASURED}</p>`,
+    ].map((part) => html.indexOf(part));
+    expect(order).not.toContain(-1);
+    expect([...order].sort((a, b) => a - b)).toEqual(order);
+    expect(
+      classes(html, /<p class="([^"]*)">Bé đang sốt mà chưa có số đo\./),
+    ).toEqual(expect.arrayContaining(["bg-warn-soft", "text-warn-ink"]));
+  });
+
+  it("each of the three lines only when asked for", () => {
+    expect(card({ fromDiary: true }).match(/<p/g)).toHaveLength(1);
+    expect(card({ error: true }).match(/<p/g)).toHaveLength(1);
+    expect(card({ unmeasured: true }).match(/<p/g)).toHaveLength(1);
+    expect(card({ fromDiary: true })).not.toContain('role="alert"');
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R53 (T15).
+describe("StepQuestions", () => {
+  const pick = (...codes: string[]) =>
+    TRIAGE.questions.filter((question) => codes.includes(question.code));
+  const QUESTIONS = pick(
+    "fast_breathing",
+    "grunting_pauses",
+    "few_wet_diapers",
+  );
+  const list = (props: Partial<Parameters<typeof StepQuestions>[0]> = {}) =>
+    renderToStaticMarkup(
+      <StepQuestions
+        questions={QUESTIONS}
+        checked={new Set()}
+        ageDays={100}
+        onToggle={() => {}}
+        {...props}
+      />,
+    );
+
+  it("a step without signs draws no list", () => {
+    expect(list({ questions: [] })).toBe("");
+  });
+
+  it("one glass list; each sign is a button as wide as the list, at least 56 px high", () => {
+    const html = list();
+    expect(html).toMatch(
+      /^<ul class="glass overflow-hidden rounded-\[28px\]">/,
+    );
+    expect(html.match(/<li /g)).toHaveLength(3);
+    expect(buttons(html)).toHaveLength(3);
+    for (const row of buttons(html)) {
+      expect(row).toMatch(/^<button type="button" aria-pressed="false"/);
+      const names = classes(row, /class="([^"]*)"/);
+      for (const name of ["min-h-14", "w-full", "text-left"])
+        expect(names).toContain(name);
+    }
+    expect(html).not.toContain('role="switch"');
+    // The age fills in the breathing rate.
+    expect(html).toContain("Bé thở từ 50 lần/phút trở lên");
+    expect(list({ ageDays: 30 })).toContain("Bé thở từ 60 lần/phút trở lên");
+  });
+
+  it("a picked sign: aria-pressed, the tinted row and a check in the 26 px mark", () => {
+    const [fast, grunting] = buttons(
+      list({ checked: new Set(["grunting_pauses"]) }),
+    );
+    expect(grunting).toContain('aria-pressed="true"');
+    expect(classes(grunting, /class="([^"]*)"/)).toContain("bg-accent-tint");
+    expect(grunting).toMatch(
+      /<span class="[^"]*\bsize-\[26px\][^"]*\brounded-full\b[^"]*\bborder-accent bg-accent text-on-accent">/,
+    );
+    expect(grunting).toContain(CHECK);
+    expect(fast).toContain('aria-pressed="false"');
+    expect(classes(fast, /class="([^"]*)"/)).not.toContain("bg-accent-tint");
+    expect(fast).toMatch(
+      /<span class="[^"]*\bsize-\[26px\][^"]*\bborder-muted">/,
+    );
+    expect(fast).not.toContain(CHECK);
+  });
+
+  it("a note is a second line under its sign; in ink once the row is tinted", () => {
+    const notes = { few_wet_diapers: "Nhật ký ghi 3 tã ướt trong 24 giờ qua." };
+    const off = list({ notes });
+    expect(off).toContain(
+      '<span class="text-[13px] text-muted">Nhật ký ghi 3 tã ướt trong 24 giờ qua.</span>',
+    );
+    expect(off.match(/Nhật ký ghi/g)).toHaveLength(1);
+    expect(buttons(off)[2]).toContain("Nhật ký ghi 3 tã ướt");
+    const on = list({ notes, checked: new Set(["few_wet_diapers"]) });
+    expect(on).toContain(
+      '<span class="text-[13px] text-ink">Nhật ký ghi 3 tã ướt trong 24 giờ qua.</span>',
+    );
+    expect(list()).not.toContain("Nhật ký");
+  });
+
+  it("a press toggles the sign", () => {
+    const onToggle = vi.fn();
+    const rows = hostElements(
+      StepQuestions({
+        questions: QUESTIONS,
+        checked: new Set(),
+        ageDays: 100,
+        onToggle,
+      }),
+      "button",
+    );
+    (rows[1].props.onClick as () => void)();
+    expect(onToggle).toHaveBeenCalledExactlyOnceWith("grunting_pauses");
+  });
+});
+
+// Spec 2026-12-24 (lần 2) R56, R57 (T15).
+describe("StepBar", () => {
+  const SKIP = { label: "Xem kết quả luôn · đã chọn 2", locked: false };
+  const bar = (props: Partial<Parameters<typeof StepBar>[0]> = {}) =>
+    renderToStaticMarkup(
+      <StepBar
+        main="Tiếp: Hô hấp"
+        skip={SKIP}
+        onMain={() => {}}
+        onSkip={() => {}}
+        {...props}
+      />,
+    );
+  const outer = (html: string) => classes(html, /^<div class="([^"]*)"/);
+
+  it("sits where the tab bar sits, a glass-strong bar", () => {
+    // The classes that place the tab bar, read from its own markup.
+    const nav = renderToStaticMarkup(<TabBarView current={null} />);
+    const place = (/<nav[^>]* class="([^"]*)"/.exec(nav)?.[1] ?? "")
+      .split(" ")
+      .filter((name) =>
+        /^(fixed|inset-|bottom-|z-|mx-auto|max-w-|print:)/.test(name),
+      );
+    expect(place).toEqual([
+      "fixed",
+      "inset-x-4",
+      "bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)]",
+      "z-10",
+      "mx-auto",
+      "max-w-md",
+      "print:hidden",
+    ]);
+    for (const html of [bar(), bar({ skip: null })])
+      for (const name of [...place, "glass-strong", "p-2", "gap-2.5"])
+        expect(outer(html)).toContain(name);
+  });
+
+  it("a round 50 px 115 link, then the main button with an arrow", () => {
+    const html = bar();
+    expect(html).toMatch(
+      /<a href="tel:115" aria-label="Gọi cấp cứu 115" class="[^"]*\bsize-\[50px\][^"]*\brounded-full\b[^"]*\bbg-danger-solid text-on-danger\b[^"]*">/,
+    );
+    expect(html.match(/href="tel:115"/g)).toHaveLength(1);
+    expect(html).toContain(`d="${ICON_PATHS.phone}"`);
+    expect(html.indexOf('href="tel:115"')).toBeLessThan(
+      html.indexOf("<button"),
+    );
+    const [main] = buttons(html);
+    for (const name of ["h-[50px]", "flex-1", "bg-accent", "text-on-accent"])
+      expect(classes(main, /class="([^"]*)"/)).toContain(name);
+    expect(main).toMatch(
+      new RegExp(`>Tiếp: Hô hấp<svg[^>]*><path d="${ICON_PATHS.chevronRight}"`),
+    );
+  });
+
+  it("two rows with the text button, 44 px high, across the bar", () => {
+    const html = bar();
+    expect(outer(html)).toEqual(
+      expect.arrayContaining(["flex-wrap", "rounded-[28px]"]),
+    );
+    const [, skip, ...rest] = buttons(html);
+    expect(rest).toEqual([]);
+    expect(skip).toMatch(/>Xem kết quả luôn · đã chọn 2<\/button>$/);
+    for (const name of [
+      "basis-full",
+      "min-h-11",
+      "text-[15px]",
+      "font-semibold",
+      "text-accent-text",
+    ])
+      expect(classes(skip, /class="([^"]*)"/)).toContain(name);
+    expect(html).not.toContain("aria-disabled");
+    expect(html).not.toContain("opacity-50");
+  });
+
+  it("the last step: one round row, the main button alone and no arrow", () => {
+    const html = bar({ main: "Không có, xem kết quả", skip: null });
+    expect(outer(html)).toContain("rounded-full");
+    expect(outer(html)).not.toContain("flex-wrap");
+    expect(buttons(html)).toHaveLength(1);
+    expect(html).toContain(">Không có, xem kết quả</button>");
+    expect(html).not.toContain(ICON_PATHS.chevronRight);
+  });
+
+  it("the presses reach the two handlers", () => {
+    const onMain = vi.fn();
+    const onSkip = vi.fn();
+    const [main, skip] = hostElements(
+      StepBar({ main: "Tiếp: Da", skip: SKIP, onMain, onSkip }),
+      "button",
+    );
+    (main.props.onClick as () => void)();
+    expect(onMain).toHaveBeenCalledOnce();
+    expect(onSkip).not.toHaveBeenCalled();
+    (skip.props.onClick as () => void)();
+    expect(onSkip).toHaveBeenCalledOnce();
+    expect(onMain).toHaveBeenCalledOnce();
+  });
+
+  it("locked, the text button says so, is half faded and answers no press", () => {
+    const onSkip = vi.fn();
+    const locked = { label: "Xem kết quả luôn", locked: true };
+    const [main, skip] = hostElements(
+      StepBar({ main: "x", skip: locked, onMain: () => {}, onSkip }),
+      "button",
+    );
+    expect(skip.props["aria-disabled"]).toBe("true");
+    expect(skip.props.onClick).toBeUndefined();
+    expect(String(skip.props.className).split(" ")).toContain("opacity-50");
+    expect(skip.props.children).toBe("Xem kết quả luôn");
+    // The main button is never locked.
+    expect(main.props["aria-disabled"]).toBeUndefined();
+    expect(String(main.props.className).split(" ")).not.toContain("opacity-50");
+    expect(onSkip).not.toHaveBeenCalled();
+  });
+});
diff --git a/lib/ui/contrast.test.ts b/lib/ui/contrast.test.ts
index 7b3b7bb..ab98a53 100644
--- a/lib/ui/contrast.test.ts
+++ b/lib/ui/contrast.test.ts
@@ -90,2 +90,15 @@ describe.each(THEME_NAMES)("theme %s", (name) => {
 
+  // Spec 2026-12-24 (lần 2) R49, R53: the symptom check. On the page colour
+  // itself the tile's pair would read at 4.2:1 in Hồng dịu, so the tint lies
+  // over the opaque surface colour.
+  it("a group tile with signs (accent-text on the accent tint over the solid surface) reads at ≥ 4.5:1", () => {
+    const tile = mixOver(t["accent-tint"], t["glass-solid"]);
+    expect(contrastRatio(t["accent-text"], tile)).toBeGreaterThanOrEqual(4.5);
+  });
+
+  it("a picked sign and its note (ink on the accent tint over glass) read at ≥ 4.5:1", () => {
+    const row = mixOver(t["accent-tint"], glassOverBg);
+    expect(contrastRatio(t.ink, row)).toBeGreaterThanOrEqual(4.5);
+  });
+
   it("the switch's on colour stands out from the page at ≥ 3:1", () => {
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: một dòng `Error: Cannot find module './StepBar' imported from …/components/triage/steps.test.tsx`; Test Files 1 failed | 1 passed (2); Tests 222 passed (222). Commit `8569c02`.

Run: `bunx vitest run components/triage/steps.test.tsx lib/ui/contrast.test.ts 2>&1 | grep -E "^ +×|Cannot find module|Test Files|^ +Tests "`
Expected: một dòng `Error: Cannot find module './StepBar' imported from …/components/triage/steps.test.tsx`, rồi `Test Files  1 failed | 1 passed (2)`, `Tests  222 passed (222)`. 222 test đó là của `contrast.test.ts`, trong đó có 14 test canh mới: hai cặp màu đã đạt trên token hiện có.

```bash
git add components/triage/steps.test.tsx lib/ui/contrast.test.ts
git commit -m "test(triage): the parts of one step of the symptom check" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết năm component (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply --verbose` báo áp sạch cả năm tệp mới (`StepBar.tsx`, `StepChips.tsx`, `StepQuestions.tsx`, `StepTiles.tsx`, `TemperatureCard.tsx`).

Không component nào có hook hay trạng thái: chúng vẽ đúng những gì được đưa, nên test gọi chúng như hàm. Ba điều dễ làm người đọc khựng lại:

- `StepBar.tsx` có một bản riêng của hàm `bar` (các lớp đặt thanh vào chỗ của thanh tab) thay vì dùng chung với `ResultBar.tsx`: tệp kia bị xóa ở plan E3, và hàm này nhận cả đệm lẫn khoảng cách vì hai thanh khác nhau ở đó.
- Ô "có dấu hiệu" dùng `bg-glass-solid bg-linear-to-b from-accent-tint to-accent-tint`: màu nền đặc ở dưới, và một dải chuyển màu có hai đầu cùng màu làm lớp phủ ở trên (xem Spec Deviations).
- `TemperatureCard` nhận các chip làm `children` vì R51 đặt chip của bước Sốt trong thẻ; ở các bước khác màn vẽ `StepChips` thẳng trên trang.

```diff
diff --git a/components/triage/StepBar.tsx b/components/triage/StepBar.tsx
new file mode 100644
index 0000000..fd6f141
--- /dev/null
+++ b/components/triage/StepBar.tsx
@@ -0,0 +1,65 @@
+import { Icon } from "@/components/ui/Icon";
+import { cx } from "@/lib/ui/cx";
+
+// The place, width and shadow of the tab bar; `shape` is its corners, its
+// padding and whether it has one row or two.
+const bar = (shape: string) =>
+  `glass-strong fixed inset-x-4 bottom-[max(calc(env(safe-area-inset-bottom)+10px),26px)] z-10 mx-auto flex max-w-md items-center ${shape} shadow-[0_10px_30px_rgb(0_0_0/0.15)] in-data-[theme=dark]:shadow-[0_10px_30px_rgb(0_0_0/0.25)] in-data-[theme=night]:shadow-none print:hidden`;
+
+const PRESS = "transition-transform duration-[120ms] active:scale-[0.97]";
+
+// Spec 2026-12-24 (lần 2) R56: the bar of a step, in the tab bar's place. The
+// round 115 button and the main button; under them, on every step but the
+// last, the text button that goes straight to the result.
+export function StepBar({
+  main,
+  skip,
+  onMain,
+  onSkip,
+}: {
+  main: string;
+  // Null on the last step, where the main button gives the result. R57:
+  // locked, the text button does nothing.
+  skip: { label: string; locked: boolean } | null;
+  onMain: () => void;
+  onSkip: () => void;
+}) {
+  return (
+    <div
+      className={bar(
+        skip
+          ? "flex-wrap gap-2.5 rounded-[28px] p-2"
+          : "gap-2.5 rounded-full p-2",
+      )}
+    >
+      <a
+        href="tel:115"
+        aria-label="Gọi cấp cứu 115"
+        className={`flex size-[50px] shrink-0 items-center justify-center rounded-full bg-danger-solid text-on-danger ${PRESS}`}
+      >
+        <Icon name="phone" size={22} />
+      </a>
+      <button
+        type="button"
+        onClick={onMain}
+        className={`flex h-[50px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-base font-semibold whitespace-nowrap text-on-accent ${PRESS}`}
+      >
+        {main}
+        {skip && <Icon name="chevronRight" size={18} strokeWidth={2.4} />}
+      </button>
+      {skip && (
+        <button
+          type="button"
+          aria-disabled={skip.locked ? "true" : undefined}
+          onClick={skip.locked ? undefined : onSkip}
+          className={cx(
+            "min-h-11 basis-full text-[15px] font-semibold text-accent-text",
+            skip.locked && "opacity-50",
+          )}
+        >
+          {skip.label}
+        </button>
+      )}
+    </div>
+  );
+}
diff --git a/components/triage/StepChips.tsx b/components/triage/StepChips.tsx
new file mode 100644
index 0000000..0a45c07
--- /dev/null
+++ b/components/triage/StepChips.tsx
@@ -0,0 +1,58 @@
+import type { TriageSymptom } from "@/lib/content/triage";
+import { FEVER_SYMPTOM } from "@/lib/rules/symptoms";
+import { cx } from "@/lib/ui/cx";
+
+// Spec 2026-12-24 (lần 2) R51: the chips of one step, above its questions. A
+// picked chip is filled; from 38°C the fever chip is locked on.
+export function StepChips({
+  name,
+  chips,
+  selected,
+  feverLocked,
+  onToggle,
+}: {
+  // The group's name, for a screen reader.
+  name: string;
+  chips: TriageSymptom[];
+  selected: ReadonlySet<string>;
+  feverLocked: boolean;
+  onToggle: (code: string) => void;
+}) {
+  if (chips.length === 0) return null;
+  const hasLockedFever =
+    feverLocked && chips.some((chip) => chip.code === FEVER_SYMPTOM);
+  return (
+    <div className="flex flex-col gap-2">
+      <div role="group" aria-label={name} className="flex flex-wrap gap-2">
+        {chips.map((chip) => {
+          const locked = feverLocked && chip.code === FEVER_SYMPTOM;
+          const on = locked || selected.has(chip.code);
+          return (
+            <button
+              key={chip.code}
+              type="button"
+              aria-pressed={on}
+              aria-disabled={locked || undefined}
+              onClick={() => {
+                if (!locked) onToggle(chip.code);
+              }}
+              className={cx(
+                "min-h-11 rounded-full px-4 text-left text-[15px]",
+                on
+                  ? "bg-ink text-bg font-semibold"
+                  : "glass font-medium text-ink",
+              )}
+            >
+              {on ? `✓ ${chip.text}` : chip.text}
+            </button>
+          );
+        })}
+      </div>
+      {hasLockedFever && (
+        <p className="px-1 text-[13px] text-muted">
+          Bật theo nhiệt độ đã nhập.
+        </p>
+      )}
+    </div>
+  );
+}
diff --git a/components/triage/StepQuestions.tsx b/components/triage/StepQuestions.tsx
new file mode 100644
index 0000000..bc9c00a
--- /dev/null
+++ b/components/triage/StepQuestions.tsx
@@ -0,0 +1,76 @@
+import { Icon } from "@/components/ui/Icon";
+import type { TriageQuestion } from "@/lib/content/triage";
+import { questionText } from "@/lib/rules/triage";
+import { cx } from "@/lib/ui/cx";
+
+// Spec 2026-12-24 (lần 2) R53: the signs of one step. A sign is a button as
+// wide as the list; the round mark on its left holds a check when it is
+// picked.
+export function StepQuestions({
+  questions,
+  checked,
+  ageDays,
+  notes = {},
+  onToggle,
+}: {
+  questions: TriageQuestion[];
+  checked: ReadonlySet<string>;
+  ageDays: number;
+  // A second line under a sign, by the sign's code.
+  notes?: Record<string, string>;
+  onToggle: (code: string) => void;
+}) {
+  if (questions.length === 0) return null;
+  return (
+    <ul className="glass overflow-hidden rounded-[28px]">
+      {questions.map((question) => {
+        const on = checked.has(question.code);
+        const note = notes[question.code];
+        return (
+          <li
+            key={question.code}
+            className="border-b border-line last:border-b-0"
+          >
+            <button
+              type="button"
+              aria-pressed={on}
+              onClick={() => onToggle(question.code)}
+              className={cx(
+                "flex min-h-14 w-full items-start gap-3 px-3.5 py-[17px] text-left",
+                on && "bg-accent-tint",
+              )}
+            >
+              <span
+                className={cx(
+                  "-mt-0.5 flex size-[26px] shrink-0 items-center justify-center rounded-full border-2",
+                  on
+                    ? "border-accent bg-accent text-on-accent"
+                    : "border-muted",
+                )}
+              >
+                {on && <Icon name="check" size={16} strokeWidth={3} />}
+              </span>
+              <span className="flex min-w-0 flex-col">
+                <span className="text-base leading-[22px] text-ink">
+                  {questionText(question, ageDays)}
+                </span>
+                {note && (
+                  // On the tint of a picked row the muted colour is too
+                  // faint in Ban đêm.
+                  <span
+                    className={cx(
+                      "text-[13px]",
+                      on ? "text-ink" : "text-muted",
+                    )}
+                  >
+                    {note}
+                  </span>
+                )}
+              </span>
+            </button>
+          </li>
+        );
+      })}
+    </ul>
+  );
+}
diff --git a/components/triage/StepTiles.tsx b/components/triage/StepTiles.tsx
new file mode 100644
index 0000000..6b23321
--- /dev/null
+++ b/components/triage/StepTiles.tsx
@@ -0,0 +1,52 @@
+import { Icon } from "@/components/ui/Icon";
+import type { StepTile } from "@/lib/rules/triageSteps";
+import { cx } from "@/lib/ui/cx";
+
+// The tint lies over an opaque surface: on the page colour itself the text
+// would read at 4.2:1 in two of the light themes.
+const LOOK: Record<StepTile["state"], string> = {
+  current: "bg-accent text-on-accent",
+  some: "bg-glass-solid bg-linear-to-b from-accent-tint to-accent-tint text-accent-text",
+  none: "bg-good-soft text-good-ink",
+  unasked: "glass text-ink",
+};
+
+function spoken(tile: StepTile): string | undefined {
+  if (tile.state === "none") return `${tile.name}: không có dấu hiệu`;
+  if (tile.state === "some") return `${tile.name}: ${tile.count} dấu hiệu`;
+  return undefined;
+}
+
+// Spec 2026-12-24 (lần 2) R48, R49: the groups as a grid of three columns.
+// It shows where the user is and what each group holds so far, and a tile
+// opens its group.
+export function StepTiles({
+  tiles,
+  onOpen,
+}: {
+  tiles: StepTile[];
+  onOpen: (code: string) => void;
+}) {
+  return (
+    <div className="grid grid-cols-3 gap-2">
+      {tiles.map((tile) => (
+        <button
+          key={tile.code}
+          type="button"
+          aria-current={tile.state === "current" ? "step" : undefined}
+          aria-label={spoken(tile)}
+          onClick={() => onOpen(tile.code)}
+          className={cx(
+            "flex h-11 min-w-0 items-center justify-center gap-[5px] rounded-full px-2 text-sm font-semibold whitespace-nowrap",
+            LOOK[tile.state],
+          )}
+        >
+          {tile.state === "none" && (
+            <Icon name="check" size={15} strokeWidth={3} />
+          )}
+          {tile.state === "some" ? `${tile.label} · ${tile.count}` : tile.label}
+        </button>
+      ))}
+    </div>
+  );
+}
diff --git a/components/triage/TemperatureCard.tsx b/components/triage/TemperatureCard.tsx
new file mode 100644
index 0000000..57d5f88
--- /dev/null
+++ b/components/triage/TemperatureCard.tsx
@@ -0,0 +1,58 @@
+import type { ReactNode } from "react";
+import { Glass } from "@/components/ui/Glass";
+import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";
+
+// Spec 2026-12-24 (lần 2) R50: the card that opens the fever step. The
+// step's chips are its children (R51).
+export function TemperatureCard({
+  value,
+  onChange,
+  fromDiary,
+  error,
+  unmeasured,
+  children,
+}: {
+  // What the field shows: typed, or filled in from the diary.
+  value: string;
+  onChange: (text: string) => void;
+  // The value is a reading of the last 6 hours the user has not touched.
+  fromDiary: boolean;
+  // R81.
+  error: boolean;
+  // R52: the fever chip is on and the field is empty.
+  unmeasured: boolean;
+  children?: ReactNode;
+}) {
+  return (
+    <Glass as="section" className="flex flex-col gap-2.5 p-4">
+      <label className="flex items-center justify-between gap-3">
+        <span className="text-[15px] leading-[22px] font-semibold text-ink">
+          Nhiệt độ vừa đo (°C)
+        </span>
+        <input
+          inputMode="decimal"
+          placeholder="Chưa đo"
+          className="glass min-h-11 w-[124px] shrink-0 rounded-[16px] px-3 text-base text-ink tabular-nums placeholder:text-muted"
+          value={value}
+          onChange={(event) => onChange(event.target.value)}
+        />
+      </label>
+      {fromDiary && (
+        <p className="text-[13px] text-muted">
+          Lấy từ nhật ký trong 6 giờ qua.
+        </p>
+      )}
+      {error && (
+        <p role="alert" className="text-[15px] text-danger">
+          Nhiệt độ từ 30 đến 43°C, ví dụ 38,5.
+        </p>
+      )}
+      {children}
+      {unmeasured && (
+        <p className="rounded-[14px] bg-warn-soft px-3 py-2 text-[13px] leading-[18px] font-semibold text-warn-ink">
+          {FEVER_UNMEASURED}
+        </p>
+      )}
+    </Glass>
+  );
+}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: lệnh đầu: không dòng × nào; Test Files 4 passed (4), Tests 286 passed (286). Lệnh thứ hai: tsc sạch; không dòng × nào; Test Files 251 passed (251), Tests 2743 passed (2743). Commit `10dae27`.

Run: `bunx vitest run components/triage lib/ui/contrast.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: không dòng `×` nào; `Test Files  4 passed (4)`, `Tests  286 passed (286)`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  251 passed (251)`, `Tests  2743 passed (2743)`.

```bash
git add components/triage/StepTiles.tsx components/triage/StepChips.tsx components/triage/TemperatureCard.tsx components/triage/StepQuestions.tsx components/triage/StepBar.tsx
git commit -m "feat(triage): the parts of one step of the symptom check" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Thẻ kết luận: dòng "Chưa hỏi", câu nhắc đo nhiệt độ, và thẻ đỏ có nút 115 (spec R61; phần vẽ của R60, R52; phần của test T16)

**Files:**

- Modify: `components/triage/TriageResult.tsx`, `components/triage/TriageScreen.tsx` (một dòng)
- Test: `components/triage/triageresult.test.tsx` (mới), `components/triage/triage.test.tsx` (hai test)

**Interfaces:**

- Consumes: `FEVER_UNMEASURED` (plan E1); `Call115Button` (đã có).
- Produces: `TriageResult` nhận `unasked?: string | null`, `onAnswerRest?: () => void`, `feverUnmeasured?: boolean`; thẻ đỏ mới.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply --verbose` báo áp sạch cả `components/triage/triage.test.tsx` và `components/triage/triageresult.test.tsx` (tệp mới).

`components/triage/triageresult.test.tsx` (mới): từ nay mọi test của `TriageResult` nằm ở đây. Hàm `alertCard` cắt đúng thẻ kết luận ra khỏi markup bằng cách đếm thẻ `div` mở và đóng; `order` đòi các mảnh có đủ và đúng thứ tự. Hai khối:

- Điều luồng từng bước thêm vào thẻ (R60, R52): có `unasked` thì trong thẻ, theo thứ tự: tiêu đề, dòng "Chưa hỏi: Da, Khác.", nút "Trả lời nốt", rồi danh sách phát hiện; nút là `<button type="button">` cao 44 px, có viền `border-current` và không có lớp nền hay màu chữ riêng, bấm thì gọi `onAnswerRest`; ở thẻ vàng và thẻ xanh cũng vậy. `unasked` là `null`, bỏ trống hoặc chuỗi rỗng thì không có dòng và không có nút. `feverUnmeasured` thì câu của R52 nằm ngay sau danh sách phát hiện, trong thẻ; không có phát hiện nào thì nó theo sau tiêu đề.
- Thẻ theo mức (R61): thẻ đỏ mang đúng `bg-danger-soft text-danger-ink`, không có emoji, và trong thẻ, sau danh sách phát hiện, là liên kết `tel:115` cao tối thiểu 64 px nền `danger-solid` chữ `on-danger` ghi "Gọi cấp cứu 115"; trang còn đúng một `tel:115` nữa là của danh bạ; khi thẻ có cả dòng "Chưa hỏi" lẫn câu nhắc đo thì nút 115 vẫn là thứ cuối cùng của thẻ. Thẻ vàng và xanh giữ màu của chúng và không có nút 115 bên trong. Ba test cuối là ba test đang có của `TriageResult` (sơ cứu rồi "Trên đường đi" rồi bệnh có thể gặp; vàng dùng chăm sóc chung; xanh), viết lại qua hàm `show`: chúng xanh trước và sau, canh phần còn lại của trang kết quả (R64).

`components/triage/triage.test.tsx` (tệp cũ của trang một tờ, sẽ bị xóa ở plan E3): hai test đổi theo thẻ mới. Test của kết quả đỏ trên màn: nút 115 nằm sau tiêu đề kết luận (trong thẻ) chứ không còn trước nó; số lần chữ "Gọi cấp cứu 115" xuất hiện vẫn là hai (thẻ và thanh đáy). Test "a solid danger card…" của `TriageResult`: thẻ mang `bg-danger-soft text-danger-ink`.

```diff
diff --git a/components/triage/triage.test.tsx b/components/triage/triage.test.tsx
index 84533d4..14772b7 100644
--- a/components/triage/triage.test.tsx
+++ b/components/triage/triage.test.tsx
@@ -519,3 +519,4 @@ describe("TriageScreen: 115 by the level of the result", () => {
 
-  it("red: the pill stays under the header, a red bar at the bottom, no tab bar", () => {
+  // Spec 2026-12-24 (lần 2) R61: the pill is inside the card now.
+  it("red: the pill is in the card, a red bar at the bottom, no tab bar", () => {
     const html = resultWith("red");
@@ -524,3 +525,3 @@ describe("TriageScreen: 115 by the level of the result", () => {
     expect(html.split(PILL)).toHaveLength(3);
-    expect(html.indexOf(PILL)).toBeLessThan(html.indexOf(RESULT_TITLE.red));
+    expect(html.indexOf(PILL)).toBeGreaterThan(html.indexOf(RESULT_TITLE.red));
     expect(html.lastIndexOf(PILL)).toBeGreaterThan(html.indexOf(">Làm lại<"));
@@ -544,3 +545,3 @@ describe("TriageScreen: 115 by the level of the result", () => {
 describe("TriageResult", () => {
-  it("a solid danger card without emoji, the call list and a large Làm lại", () => {
+  it("a soft danger card without emoji, the call list and a large Làm lại", () => {
     const result = {
@@ -558,3 +559,3 @@ describe("TriageResult", () => {
     expect(html).toContain('role="alert"');
-    expect(html).toContain("rounded-[28px] p-4 bg-danger-solid text-on-danger");
+    expect(html).toContain("rounded-[28px] p-4 bg-danger-soft text-danger-ink");
     expect(html).not.toMatch(/🔴|🟡|🟢/);
diff --git a/components/triage/triageresult.test.tsx b/components/triage/triageresult.test.tsx
new file mode 100644
index 0000000..b1f2a33
--- /dev/null
+++ b/components/triage/triageresult.test.tsx
@@ -0,0 +1,223 @@
+import type { ComponentProps } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it, vi } from "vitest";
+import { hostElements } from "@/components/ui/testTree";
+import { CONDITIONS } from "@/lib/content/conditions";
+import { TRIAGE } from "@/lib/content/triage";
+import { RESULT_TITLE, type TriageResult as Result } from "@/lib/rules/triage";
+import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";
+import { TriageResult } from "./TriageResult";
+
+// The parts are all there, in this order.
+const order = (html: string, parts: string[]) => {
+  const at = parts.map((part) => html.indexOf(part));
+  expect(at, parts.join(" | ")).not.toContain(-1);
+  expect(
+    [...at].sort((a, b) => a - b),
+    parts.join(" | "),
+  ).toEqual(at);
+};
+// The conclusion card, whole: from its opening tag to the tag that closes it.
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
+const show = (props: Partial<ComponentProps<typeof TriageResult>> = {}) =>
+  renderToStaticMarkup(
+    <TriageResult
+      result={{ level: "green", findings: [] }}
+      ageDays={200}
+      contacts={[]}
+      onRestart={() => {}}
+      {...props}
+    />,
+  );
+const RED: Result = {
+  level: "red",
+  findings: [{ level: "red", text: "Bé khó thở" }],
+};
+
+// Spec 2026-12-24 (lần 2) R60, R52 (T16): what the step-by-step check adds
+// to the conclusion card.
+describe("TriageResult: what was not asked, and a fever with no reading", () => {
+  it("the groups not asked: one line right under the title, then Trả lời nốt, then the findings", () => {
+    const onAnswerRest = vi.fn();
+    const props = {
+      result: RED,
+      unasked: "Chưa hỏi: Da, Khác.",
+      onAnswerRest,
+    };
+    order(alertCard(show(props)), [
+      `>${RESULT_TITLE.red}</p>`,
+      ">Chưa hỏi: Da, Khác.</p>",
+      ">Trả lời nốt</button>",
+      ">Bé khó thở</li>",
+    ]);
+    const [rest, other] = hostElements(
+      TriageResult({
+        ageDays: 200,
+        contacts: [],
+        onRestart: () => {},
+        ...props,
+      }),
+      "button",
+    );
+    expect(other).toBeUndefined();
+    expect(rest.props.children).toBe("Trả lời nốt");
+    expect(rest.props.type).toBe("button");
+    // An outline in the card's own ink: the pair each card already reads in.
+    const names = String(rest.props.className).split(" ");
+    for (const name of ["min-h-11", "border", "border-current"])
+      expect(names).toContain(name);
+    expect(names.filter((name) => /^(bg|text)-(?!\[)/.test(name))).toEqual([]);
+    (rest.props.onClick as () => void)();
+    expect(onAnswerRest).toHaveBeenCalledOnce();
+    // In the yellow and the green card too.
+    for (const level of ["yellow", "green"] as const)
+      order(alertCard(show({ ...props, result: { level, findings: [] } })), [
+        `>${RESULT_TITLE[level]}</p>`,
+        ">Chưa hỏi: Da, Khác.</p>",
+        ">Trả lời nốt</button>",
+      ]);
+  });
+
+  it("nothing left to ask: no line and no button", () => {
+    for (const unasked of [null, undefined, ""]) {
+      const html = show({ result: RED, unasked });
+      expect(html).not.toContain("Chưa hỏi");
+      expect(html).not.toContain("Trả lời nốt");
+    }
+  });
+
+  it("a fever with no reading: the sentence right under the findings, inside the card", () => {
+    order(alertCard(show({ result: RED, feverUnmeasured: true })), [
+      ">Bé khó thở</li></ul>",
+      `>${FEVER_UNMEASURED}</p>`,
+    ]);
+    // With no findings it follows the title.
+    const green = alertCard(show({ feverUnmeasured: true }));
+    order(green, [`>${RESULT_TITLE.green}</p>`, `>${FEVER_UNMEASURED}</p>`]);
+    expect(green).not.toContain("<ul");
+    expect(show({ result: RED })).not.toContain(FEVER_UNMEASURED);
+    expect(show()).not.toContain(FEVER_UNMEASURED);
+  });
+});
+
+describe("TriageResult", () => {
+  const TEL = 'href="tel:115"';
+
+  // Spec 2026-12-24 (lần 2) R61.
+  it("red: a soft danger card without emoji, with the red 64 px 115 button under the findings", () => {
+    const html = show({ result: RED });
+    expect(html).toContain(
+      '<div role="alert" class="flex flex-col gap-2 rounded-[28px] p-4 bg-danger-soft text-danger-ink">',
+    );
+    expect(html).not.toMatch(/🔴|🟡|🟢/);
+    const card = alertCard(html);
+    order(card, [
+      `>${RESULT_TITLE.red}</p>`,
+      ">Bé khó thở</li>",
+      '<a href="tel:115" class="flex min-h-16 ',
+      ">Gọi cấp cứu 115</span>",
+    ]);
+    expect(card).toMatch(
+      /<a href="tel:115" class="[^"]*\bbg-danger-solid\b[^"]*\btext-on-danger\b[^"]*">/,
+    );
+    expect(card.split(TEL)).toHaveLength(2);
+    // The call list still ends the page with its own pill.
+    expect(html.split(TEL)).toHaveLength(3);
+    expect(html).toContain(">Cấp cứu 115</span>");
+    expect(html).toMatch(/min-h-\[50px\][^>]*>Làm lại<\/button>/);
+  });
+
+  it("red: the 115 button is the last thing in the card, after everything else it may hold", () => {
+    order(
+      alertCard(
+        show({
+          result: RED,
+          unasked: "Chưa hỏi: Da, Khác.",
+          feverUnmeasured: true,
+        }),
+      ),
+      [
+        `>${RESULT_TITLE.red}</p>`,
+        ">Chưa hỏi: Da, Khác.</p>",
+        ">Trả lời nốt</button>",
+        ">Bé khó thở</li>",
+        `>${FEVER_UNMEASURED}</p>`,
+        ">Gọi cấp cứu 115</span></a></div></div>",
+      ],
+    );
+  });
+
+  it("yellow and green: the soft cards they had, and no 115 button in them", () => {
+    for (const level of ["yellow", "green"] as const) {
+      const html = show({ result: { level, findings: [] } });
+      expect(alertCard(html)).not.toContain(TEL);
+      expect(html).not.toContain("Gọi cấp cứu 115");
+      expect(html.split(TEL)).toHaveLength(2);
+    }
+    expect(show({ result: { level: "yellow", findings: [] } })).toContain(
+      "rounded-[28px] p-4 bg-warn-soft text-warn-ink",
+    );
+    expect(show()).toContain("rounded-[28px] p-4 bg-good-soft text-good-ink");
+  });
+
+  it("red: first aid blocks, then the way there, then the possible conditions", () => {
+    const seizure = TRIAGE.firstAid.find((b) => b.code === "seizure");
+    const sot = CONDITIONS.articles.find((a) => a.code === "sot");
+    if (!seizure || !sot) throw new Error("content");
+    const html = show({
+      result: {
+        level: "red",
+        findings: [{ level: "red", text: "Bé co giật" }],
+      },
+      firstAid: [seizure],
+      suggestions: [
+        { article: sot, matched: ["Sốt hoặc sờ thấy nóng"], score: 1 },
+      ],
+    });
+    const aid = html.indexOf(`>${seizure.title}</h2>`);
+    const way = html.indexOf(">Trên đường đi</h2>");
+    const tabs = html.indexOf('role="tablist"');
+    expect(aid).toBeGreaterThan(-1);
+    expect(way).toBeGreaterThan(aid);
+    expect(tabs).toBeGreaterThan(way);
+    expect(html).toContain("border-2");
+    expect(html).toContain("border-danger-solid");
+    expect(html).toContain(`<li>${seizure.steps[0]}</li>`);
+    expect(html).toContain(`<li>${TRIAGE.whileGoing[0]}</li>`);
+    expect(html).not.toContain("Chăm bé tại nhà");
+  });
+
+  it("yellow without first aid: Trong lúc chờ đi khám uses the general home care", () => {
+    const html = show({ result: { level: "yellow", findings: [] } });
+    expect(html).toContain(">Trong lúc chờ đi khám</h2>");
+    expect(html).toContain(`<li>${TRIAGE.homeCare[0]}</li>`);
+  });
+
+  it("green: Làm ngay tại nhà with the fever block; Chăm bé tại nhà only without suggestions", () => {
+    const fever = TRIAGE.firstAid.find((b) => b.code === "fever");
+    const sot = CONDITIONS.articles.find((a) => a.code === "sot");
+    if (!fever || !sot) throw new Error("content");
+    const withData = show({
+      firstAid: [fever],
+      suggestions: [
+        { article: sot, matched: ["Sốt hoặc sờ thấy nóng"], score: 1 },
+      ],
+    });
+    expect(withData).toContain(">Làm ngay tại nhà</h2>");
+    expect(withData).toContain(`>${fever.title}</h3>`);
+    expect(withData).not.toContain("Chăm bé tại nhà");
+    const bare = show();
+    expect(bare).toContain(">Chăm bé tại nhà</h2>");
+    expect(bare).not.toContain("Làm ngay tại nhà");
+    expect(bare).not.toContain('role="tablist"');
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: sáu dòng `×`, đúng sáu tên trong Expected (bốn của tệp mới: "the groups not asked: one line right under the title, then Trả lời nốt, then the findings", "a fever with no reading: the sentence right under the findings, inside the card", "red: a soft danger card without emoji, with the red 64 px 115 button under the findings", "red: the 115 button is the last thing in the card, after everything else it may hold"; hai của tệp cũ: "red: the pill is in the card, a red bar at the bottom, no tab bar", "a soft danger card without emoji, the call list and a large Làm lại"); Test Files 2 failed (2); Tests 6 failed | 36 passed (42). Commit `2b7e476`.

Run: `bunx vitest run components/triage/triageresult.test.tsx components/triage/triage.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: sáu dòng `×`, rồi `Test Files  2 failed (2)`, `Tests  6 failed | 36 passed (42)`. Bốn dòng của tệp mới ("the groups not asked: one line right under the title, then Trả lời nốt, then the findings", "a fever with no reading: the sentence right under the findings, inside the card", "red: a soft danger card without emoji, with the red 64 px 115 button under the findings", "red: the 115 button is the last thing in the card, after everything else it may hold") và hai dòng của tệp cũ ("red: the pill is in the card, a red bar at the bottom, no tab bar", "a soft danger card without emoji, the call list and a large Làm lại"). Năm test còn lại của tệp mới xanh từ trước: thẻ hiện tại không vẽ dòng "Chưa hỏi", thẻ vàng và xanh không đổi, và ba test canh.

```bash
git add components/triage/triageresult.test.tsx components/triage/triage.test.tsx
git commit -m "test(triage): the conclusion card names the groups not asked, and holds the 115 button" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `TriageResult`, và bỏ nút 115 lớn khỏi kết quả đỏ của trang hiện tại (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply --verbose` báo áp sạch cả `components/triage/TriageResult.tsx` và `components/triage/TriageScreen.tsx`.

`TriageResult.tsx`: ba prop mới đều tùy chọn và mặc định không vẽ gì. `CARD.red` thành `bg-danger-soft text-danger-ink`. Trong thẻ, theo thứ tự: tiêu đề; dòng `unasked` và nút "Trả lời nốt"; danh sách phát hiện; câu nhắc đo; và ở mức đỏ, `Call115Button label="Gọi cấp cứu 115"` (cao tối thiểu 64 px, nền `danger-solid`, chữ `on-danger`: cặp màu đã có test tương phản).

`TriageScreen.tsx` (trang một tờ): dòng vẽ nút 115 lớn dưới phần đầu trang đổi từ `(!outcome || red)` thành `!outcome`: nút đó chỉ còn ở trang nhập, vì trên kết quả đỏ nó đã nằm trong thẻ (xem Spec Deviations). Thanh đáy đỏ và việc ẩn thanh tab không đổi.

```diff
diff --git a/components/triage/TriageResult.tsx b/components/triage/TriageResult.tsx
index c9ff7b1..cc65d3a 100644
--- a/components/triage/TriageResult.tsx
+++ b/components/triage/TriageResult.tsx
@@ -1,2 +1,2 @@
-import { CallList } from "@/components/emergency/CallList";
+import { Call115Button, CallList } from "@/components/emergency/CallList";
 import { Button } from "@/components/ui/Button";
@@ -10,2 +10,3 @@ import {
 } from "@/lib/rules/triage";
+import { FEVER_UNMEASURED } from "@/lib/rules/triageSteps";
 import type { EmergencyContactRow } from "@/lib/supabase/rows";
@@ -13,4 +14,6 @@ import { ConditionTabs } from "./ConditionTabs";
 
+// Spec 2026-12-24 (lần 2) R61: the red card is soft, so the red 115 button
+// inside it stands out.
 const CARD = {
-  red: "bg-danger-solid text-on-danger",
+  red: "bg-danger-soft text-danger-ink",
   yellow: "bg-warn-soft text-warn-ink",
@@ -28,2 +31,5 @@ export function TriageResult({
   firstAid = [],
+  unasked = null,
+  onAnswerRest,
+  feverUnmeasured = false,
 }: {
@@ -35,2 +41,8 @@ export function TriageResult({
   firstAid?: FirstAid[];
+  // Spec 2026-12-24 (lần 2) R60: the line "Chưa hỏi: …" when the result was
+  // asked for before every group was answered, and the way back to them.
+  unasked?: string | null;
+  onAnswerRest?: () => void;
+  // R52: the fever chip was on with no reading.
+  feverUnmeasured?: boolean;
 }) {
@@ -45,2 +57,14 @@ export function TriageResult({
         </p>
+        {unasked && (
+          <div className="flex flex-col items-start gap-2 pb-1">
+            <p className="text-[15px] leading-5">{unasked}</p>
+            <button
+              type="button"
+              onClick={onAnswerRest}
+              className="min-h-11 rounded-full border border-current px-4 text-[15px] font-semibold transition-transform duration-[120ms] active:scale-[0.97]"
+            >
+              Trả lời nốt
+            </button>
+          </div>
+        )}
         {result.findings.length > 0 && (
@@ -52,2 +76,12 @@ export function TriageResult({
         )}
+        {feverUnmeasured && (
+          <p className="text-[15px] leading-5 font-semibold">
+            {FEVER_UNMEASURED}
+          </p>
+        )}
+        {result.level === "red" && (
+          <div className="flex flex-col pt-1">
+            <Call115Button label="Gọi cấp cứu 115" />
+          </div>
+        )}
       </div>
diff --git a/components/triage/TriageScreen.tsx b/components/triage/TriageScreen.tsx
index 9b7c64d..a8275aa 100644
--- a/components/triage/TriageScreen.tsx
+++ b/components/triage/TriageScreen.tsx
@@ -172,3 +172,3 @@ export function TriageScreen({
       <p className="px-1 text-[13px] text-muted">{TRIAGE.disclaimer}</p>
-      {(!outcome || red) && <Call115Button label="Gọi cấp cứu 115" />}
+      {!outcome && <Call115Button label="Gọi cấp cứu 115" />}
       {outcome ? (
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: lệnh đầu: không dòng × nào; Test Files 4 passed (4), Tests 73 passed (73). Lệnh thứ hai: tsc sạch; không dòng × nào; Test Files 252 passed (252), Tests 2752 passed (2752). Commit `d36c2e2`. Chưa xem thẻ đỏ mới trong trình duyệt nào (plan E4 làm việc đó).

Run: `bunx vitest run components/triage 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: không dòng `×` nào; `Test Files  4 passed (4)`, `Tests  73 passed (73)`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  252 passed (252)`, `Tests  2752 passed (2752)`. Đây cũng là kiểm cuối của plan này. Thẻ đỏ mới trên trang đang có và các mảnh của bước được đo trong một trình duyệt thật ở plan E4, sau khi plan E3 ghép chúng vào màn; giữa hai plan không có lần triển khai nào (không push trước plan E4, Task 2).

```bash
git add components/triage/TriageResult.tsx components/triage/TriageScreen.tsx
git commit -m "feat(triage): the conclusion card names the groups not asked, and holds the 115 button" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```
