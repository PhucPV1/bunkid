# Kim Bun — UX lần 2, plan E1: nền của luồng kiểm tra triệu chứng từng bước (tên ngắn của nhóm, luật thuần, phần đầu trang) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25: R54, R55, R56, R61, D43–D45)

**Status:** approved 2026-12-25

**Goal:** Mọi quyết định của luồng "Kiểm tra triệu chứng" từng bước nằm trong hàm thuần có test, trước khi có màn nào vẽ nó: các bước là các nhóm của nội dung (nhóm trống theo tuổi thì bỏ), số dấu hiệu của một nhóm (kể cả một nhiệt độ dưới 35,5 °C), nhóm nào "đã trả lời", chữ của nút chính và nút chữ, lúc nào nút chữ bị khóa, danh sách "Chưa hỏi", và mỗi lần bấm đưa màn sang trạng thái nào. Nhóm "Hành vi, ăn bú" có tên ngắn "Hành vi". Phần đầu trang nhận được một nút quay lại ở lại trang và một tiêu đề cỡ 30 px. Sau plan này người dùng chưa thấy gì đổi.

**Architecture:** `content/triage.vi.json` thêm `short` cho nhóm `behaviour`; schema của nhóm thành `TriageGroupSchema` (có `short` tùy chọn) với kiểu `TriageGroup`. Tệp mới `lib/rules/triageSteps.ts`: `triageSteps` dựng danh sách bước từ nội dung và tuổi của bé; `TriageState` là toàn bộ trạng thái của màn (bước đang mở, chip, câu hỏi, chữ đã gõ ở ô nhiệt độ, các bước đã bấm nút chính, cờ lỗi nhiệt độ, kết quả đang hiện); `triageMove(state, action, { steps, celsius })` là reducer cho mọi lần bấm; các hàm đọc (`stepCount`, `totalCount`, `stepAnswered`, `stepTiles`, `mainLabel`, `skipLabel`, `skipLocked`, `unaskedSteps`, `unaskedLine`, `feverUnmeasured`, `feverLocked`, `coldReading`) cho màn biết vẽ gì. `PageHeader` nhận `back` ở hai dạng (`href` như cũ, hoặc `onClick`) và prop `small`. Không tệp nào của màn triệu chứng bị đụng.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Zod 4.6.7, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, đang bằng `main` @ `2f9daa5` (mốc A, B, C, D đã ở đó). Baseline: `Test Files  249 passed (249)`, `Tests  2667 passed (2667)`.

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

- **Patch.** Mọi thay đổi là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; mỗi khối có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e1.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `2f9daa5`), đã áp đúng các patch của plan này theo thứ tự, lấy lại từ chính tệp plan. Các dòng `×` có thể in ra theo thứ tự khác. Đường dẫn trong dòng `Error: Cannot find module …` là của máy đang chạy.
- **Next.js.** Patch 6 sửa `PageHeader`, component đã dùng `next/link`; trước khi áp, đọc `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md` (yêu cầu của `AGENTS.md`). Nút quay lại dạng `onClick` là một `<button>` thường, không qua `Link`. Năm patch còn lại không đụng API nào của Next.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan E1–E4 (untracked) và bản sửa spec (R54, R55, R56, R61, D43–D45; `git status` thấy tệp spec là ` M`) chưa commit. Chỉ commit chúng khi người dùng đồng ý (plan E4, Task 2). Vì vậy mỗi bước chỉ `git add` đúng các đường dẫn ghi ở bước đó.
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan E4, Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

Một yêu cầu cần nhiều task thì ghi ở task làm xong nó; phần lớn yêu cầu của mốc E xong ở plan E3, khi màn dùng các luật này.

| Task | Delivers |
| --- | --- |
| Task 1 | Phần nội dung của R49: nhóm `behaviour` có `short: "Hành vi"`, schema nhận `short` tùy chọn |
| Task 2 | R54, R55, R82, R83; test T14. Phần luật của R47, R49, R51, R52, R56, R57, R58, R60, R62, R81 (plan E3 làm xong các yêu cầu này) |
| Task 3 | Phần `PageHeader` của R48 (tiêu đề 30 px / 36 px) và của R62 (nút quay lại có `onClick`) |
| Plan E2 | R61; phần vẽ của R48–R53, R56, R57, R60; phần component của T15, T16 |
| Plan E3 | R47–R53, R56–R60, R62–R64, R81; test T15, T16 |
| Plan E4 | Phần của T20 cho mốc E (các bước triệu chứng, kết quả đỏ); kiểm cuối mốc của §3.4; chuẩn bị M7, M8 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4). R34–R43, R45, R46, R89; T11–T13 (plan D1–D4) |
| Không ở mốc E | R69–R78, R84, R85, R90; T17–T19, T21; phần "phiếu Ghi bù" của T20; M9: plan F. M1, M3–M6 do người dùng làm trên iPhone, và cùng M7, M8 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R55: "Chip `fever` bị khóa bật bởi một nhiệt độ app điền sẵn từ nhật ký không làm nhóm thành 'đã trả lời'; nhiệt độ người dùng tự gõ thì có." | Đọc vế sau theo đúng chữ: người dùng tự gõ một nhiệt độ bất kỳ (không chỉ từ 38 °C hay dưới 35,5 °C) thì nhóm Sốt là "đã trả lời". Chỉ gõ dấu cách thì không tính, như `triageLocked` của mốc A | Cách đọc kia (chỉ tính khi số đo bật một dấu hiệu) cho ra kết quả ghi "Chưa hỏi: Sốt" ngay sau khi ba mẹ vừa gõ 37 °C | cách đọc — assistant; báo người dùng ở plan E4 |
| R49 có bốn trạng thái ô; R55 nói thứ mà số đo từ nhật ký tự bật không làm nhóm "đã trả lời" | Ô có `n_g > 0` là "có dấu hiệu" kể cả khi nhóm chưa "đã trả lời". Với một cơn sốt (hoặc một nhiệt độ dưới 35,5 °C) lấy từ nhật ký, ô ghi "Sốt · 1" (R54 đếm nó), trong khi kết quả vẫn ghi "Chưa hỏi: Sốt" nếu ba mẹ chưa bấm nút chính ở bước đó | Hai yêu cầu cùng đúng thì ra như vậy; ô nói về dấu hiệu đang bật, dòng "Chưa hỏi" nói về câu trả lời của ba mẹ | gap filled — assistant; báo người dùng ở plan E4 |
| R54 (D44): nhiệt độ dưới 35,5 °C là một dấu hiệu của nhóm Sốt | Chỉ con số đổi: ô nhóm, chữ của nút chính, và "· đã chọn n". Ở bước Sốt không có chip hay dòng chữ nào mới cho nhiệt độ thấp | Người dùng chọn đếm nó; D44 không đòi chữ mới, và câu chữ y khoa mới là ngoài phạm vi (Non-Goal: không đổi nội dung câu hỏi) | gap filled — assistant; báo người dùng ở plan E4 |
| R54: ngưỡng 35,5 °C là của phát hiện "Thân nhiệt dưới 35,5°C" | `coldReading` trong `lib/rules/triageSteps.ts` viết lại ngưỡng `< 35.5`; `lib/rules/triage.ts` (nơi `temperatureFindings` giữ luật y khoa) không đổi. Một test so hai hàm ở chín nhiệt độ và ba tuổi | Không đụng tệp luật y khoa (Non-Goal); test giữ hai chỗ khớp nhau | cách làm — assistant |
| R54: "Tổng `n` = tổng `n_g` của mọi nhóm" | `totalCount` cộng `stepCount` của mọi bước. `triageAnswerCount` (cách tính tổng của trang một tờ) không còn ai dùng sau plan E3, nơi nó bị xóa cùng trang đó | Một nguồn cho con số | cách làm — assistant |
| R81: rời bước `fever` với nhiệt độ không hợp lệ thì ở lại bước, hiện câu lỗi | Câu lỗi còn hiện cho tới lần rời bước thành công kế tiếp, như trang hiện tại. Nếu trạng thái đang ở một bước khác mà ô nhiệt độ không hợp lệ (không xảy ra được: không rời được bước Sốt với số sai, và số lấy từ nhật ký luôn nằm trong 34–43 °C), reducer mở lại bước Sốt | R50 ghi "như hiện tại"; trường hợp thứ hai chỉ là chốt an toàn của hàm thuần, có test | gap filled — assistant |
| R57: nút chữ bị khóa thì "bấm không làm gì" | Ngoài việc màn không gắn `onClick` (plan E2), `triageMove` cũng bỏ qua hành động `result` khi `skipLocked` đúng | §3.4: phần tương tác là hàm thuần để test được | cách làm — assistant |
| R60: "Trả lời nốt" mở nhóm chưa trả lời đầu tiên | Khi không còn nhóm nào chưa trả lời, hành động `rest` không làm gì (màn cũng không vẽ nút lúc đó) | Spec không nói trường hợp này | gap filled — assistant |
| R59: kết quả tính "như hiện tại" | Trạng thái giữ lại nhiệt độ đã đọc lúc bấm xem kết quả (`result: { celsius }`); một lần đo mới rơi vào nhật ký trong lúc đang xem kết quả không đổi kết quả đang hiện | Trang hiện tại cũng tính một lần lúc bấm | theo spec |
| R50 gọi "bước của nhóm `fever`" | Hằng `TEMPERATURE_STEP = "fever"`: ô nhiệt độ thuộc bước có mã đó; nhiệt độ tự gõ chỉ làm bước đó "đã trả lời", nhiệt độ thấp chỉ được đếm ở bước đó | Tên nhóm lấy từ nội dung, mã thì cố định | cách làm — assistant |
| R48: tiêu đề "Kiểm tra triệu chứng" 30 px / 36 px ở đầu mỗi bước | `PageHeader` có prop `small`; không có `small` thì tiêu đề vẫn 34 px / 41 px như mọi trang khác, markup không đổi một ký tự. Thanh tiêu đề thu gọn (hiện khi cuộn) không đổi | R62 đã bảo dùng `PageHeader`; cỡ chữ là một lựa chọn của trang gọi | cách làm — assistant |

## Contracts with Other Plans

**Consumes:** đã có trên `main`: `TRIAGE` và các kiểu `TriageSymptom`, `TriageQuestion` (`lib/content/triage.ts`); `visibleSymptoms`, `pickedSymptomCount`, `toggled`, `FEVER_SYMPTOM` (`lib/rules/symptoms.ts`); `visibleQuestions`, `hasFever`, `temperatureFindings`, `parseCelsius` (`lib/rules/triage.ts`); `hostElements` (`components/ui/testTree.ts`). Plan D3: `TRIAGE.title` là "Kiểm tra triệu chứng".

**Produces** (plan E2 và E3 dùng đúng các tên và kiểu này):

- `lib/content/triage.ts`: `TriageGroupSchema`, `TriageGroup = { code: string; name: string; short?: string }`; `TRIAGE.groups` có `short: "Hành vi"` ở nhóm `behaviour`, năm nhóm còn lại không có `short`.
- `lib/rules/triageSteps.ts`:
  - `TriageStep = { code: string; name: string; label: string; chips: TriageSymptom[]; questions: TriageQuestion[] }`; `triageSteps(input: { groups: TriageGroup[]; symptoms: TriageSymptom[]; questions: TriageQuestion[]; ageDays: number }): TriageStep[]` (gọi được bằng `triageSteps({ ...TRIAGE, ageDays })`).
  - `TEMPERATURE_STEP = "fever"`; `FEVER_UNMEASURED = "Bé đang sốt mà chưa có số đo. Đo và nhập nhiệt độ để có kết quả đúng."`.
  - `TriageState = { step: number; symptoms: ReadonlySet<string>; checked: ReadonlySet<string>; typed: string | null; passed: ReadonlySet<string>; badTemperature: boolean; result: { celsius: number | null } | null }`; `TRIAGE_START: TriageState`.
  - `Reading = number | null | "bad"` (ô nhiệt độ đang hiện gì, đã qua `parseCelsius`); `feverLocked(celsius: Reading): boolean`; `coldReading(celsius: Reading): boolean`.
  - `stepCount(step: TriageStep, state: Pick<TriageState, "symptoms" | "checked">, celsius: Reading): number`; `totalCount(steps: TriageStep[], state: Pick<TriageState, "symptoms" | "checked">, celsius: Reading): number`; `stepAnswered(step, state: Pick<TriageState, "symptoms" | "checked" | "typed" | "passed">): boolean`.
  - `StepTile = { code: string; name: string; label: string; state: "current" | "some" | "none" | "unasked"; count: number }`; `stepTiles(steps: TriageStep[], state: TriageState, celsius: Reading): StepTile[]`.
  - `mainLabel(steps: TriageStep[], index: number, count: number): string`; `skipLabel(total: number, locked: boolean): string`; `skipLocked(steps: TriageStep[], state: TriageState): boolean`.
  - `unaskedSteps(steps: TriageStep[], state: TriageState): TriageStep[]`; `unaskedLine(steps: TriageStep[]): string`.
  - `feverUnmeasured(state: Pick<TriageState, "symptoms">, temperature: string | number | null): boolean`.
  - `TriageAction = { type: "chip"; code: string } | { type: "question"; code: string } | { type: "temperature"; text: string } | { type: "next" } | { type: "open"; code: string } | { type: "result" } | { type: "rest" } | { type: "edit" } | { type: "restart" }`; `triageMove(state: TriageState, action: TriageAction, context: { steps: TriageStep[]; celsius: Reading }): TriageState`.
- `components/ui/PageHeader.tsx`: `HeaderBack = { href: string; label: string } | { onClick: () => void; label: string }`; `PageHeader` và `PageHeaderView` nhận `back?: HeaderBack` và `small?: boolean`.
- Nhánh sau plan này: 6 commit trên `2f9daa5`; `Test Files  250 passed (250)`, `Tests  2703 passed (2703)`.

---

### Task 1: Tên ngắn của nhóm "Hành vi, ăn bú" (spec R49, phần nội dung)

**Files:**

- Modify: `content/triage.vi.json`, `lib/content/triage.ts`
- Test: `lib/content/triage.test.ts`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `TriageGroupSchema`, kiểu `TriageGroup` (Task 2 dùng); `TRIAGE.groups[4].short === "Hành vi"`.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `0`; tsc sạch; Test Files 249 passed (249), Tests 2667 passed (2667). Hai dòng Status: spec `**Status:** approved 2026-12-25 (revised; first approved 2026-12-24, see §9)`, plan `**Status:** approved 2026-12-25`.

Run: `git branch --show-current && git log --oneline 2f9daa5..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `0`; `tsc --noEmit` không in lỗi; `Test Files  249 passed (249)`, `Tests  2667 passed (2667)`. Khác đi thì dừng và hỏi. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `sed -n 3p docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md; sed -n 7p docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e1.md`
Expected (not run here): hai dòng, cả hai bắt đầu bằng `**Status:** approved`. Nếu một trong hai còn ghi `draft` thì dừng và hỏi người dùng: bản sửa spec ngày 2026-12-25 (R54, R55, R56, R61, D43–D45) hoặc plan này chưa được duyệt, mà test và các `Expected` của cả mốc E đã viết theo bản sửa đó. (Lúc viết plan cả hai dòng còn ghi `draft`.)

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 lấy bằng `kb_patch 1`, `git apply --verbose` báo `Applied patch lib/content/triage.test.ts cleanly.`

`lib/content/triage.test.ts`: một test mới ngay sau test "keeps the six groups of spec §6.6 in order": chỉ nhóm `behaviour` có `short`, và nó là "Hành vi". Tên đầy đủ của sáu nhóm không đổi (test đứng trước nó vẫn giữ điều đó).

```diff
diff --git a/lib/content/triage.test.ts b/lib/content/triage.test.ts
index 0e254b8..3d6dea6 100644
--- a/lib/content/triage.test.ts
+++ b/lib/content/triage.test.ts
@@ -35,2 +35,15 @@ describe("content/triage.vi.json (spec §6.6, §10.2)", () => {
 
+  // Spec 2026-12-24 (lần 2) R49: where the room is small a group goes by its
+  // short name. Only the one long name has one.
+  it("Hành vi, ăn bú has the short name Hành vi; the other groups have none", () => {
+    expect(TRIAGE.groups.map((g) => [g.code, g.short])).toEqual([
+      ["fever", undefined],
+      ["breathing", undefined],
+      ["digestion", undefined],
+      ["skin", undefined],
+      ["behaviour", "Hành vi"],
+      ["other", undefined],
+    ]);
+  });
+
   it("has a red question for every mandatory danger sign that is not a temperature", () => {
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: một dòng `×` ("Hành vi, ăn bú has the short name Hành vi; the other groups have none"); Test Files 1 failed (1); Tests 1 failed | 9 passed (10). Commit `d26ff13`.

Run: `bunx vitest run lib/content/triage.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: một dòng `×` ("Hành vi, ăn bú has the short name Hành vi; the other groups have none"), `Test Files  1 failed (1)`, `Tests  1 failed | 9 passed (10)`.

```bash
git add lib/content/triage.test.ts
git commit -m "test(triage): the group Hành vi, ăn bú has a short name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Thêm `short` vào nội dung và schema (patch 2)**

Kết quả khi thực thi: patch 2 lấy bằng `kb_patch 2`, `git apply --verbose` báo áp sạch cả `content/triage.vi.json` và `lib/content/triage.ts`.

`content/triage.vi.json`: nhóm `behaviour` thành `{"code": "behaviour", "name": "Hành vi, ăn bú", "short": "Hành vi"}`. `lib/content/triage.ts`: schema của một nhóm tách ra thành `TriageGroupSchema` (vẫn `.strict()`, thêm `short` tùy chọn, không rỗng), và kiểu `TriageGroup` được xuất cạnh `TriageQuestion`. Không nơi nào đang đọc `TRIAGE.groups` phải đổi: `SymptomPicker` và `SymptomChips` chỉ dùng `code` và `name`.

```diff
diff --git a/content/triage.vi.json b/content/triage.vi.json
index 71f5f81..3a2a858 100644
--- a/content/triage.vi.json
+++ b/content/triage.vi.json
@@ -9,3 +9,3 @@
     {"code": "skin", "name": "Da"},
-    {"code": "behaviour", "name": "Hành vi, ăn bú"},
+    {"code": "behaviour", "name": "Hành vi, ăn bú", "short": "Hành vi"},
     {"code": "other", "name": "Khác"}
diff --git a/lib/content/triage.ts b/lib/content/triage.ts
index 778b5bd..ee985bc 100644
--- a/lib/content/triage.ts
+++ b/lib/content/triage.ts
@@ -49,2 +49,13 @@ export const FirstAidSchema = z
 
+// Spec 2026-12-24 (lần 2) R49: `short` is the name of the group where the
+// room is small (its tile, the button that leads to it); without one the
+// name itself is short enough.
+export const TriageGroupSchema = z
+  .object({
+    code: z.string(),
+    name: z.string(),
+    short: z.string().min(1).optional(),
+  })
+  .strict();
+
 export const TriageContentSchema = z
@@ -54,3 +65,3 @@ export const TriageContentSchema = z
     reviewedAt: isoDate,
-    groups: z.array(z.object({ code: z.string(), name: z.string() }).strict()),
+    groups: z.array(TriageGroupSchema),
     homeCare: z.array(z.string().min(1)).min(1),
@@ -66,2 +77,3 @@ export const TriageContentSchema = z
 export type TriageQuestion = z.infer<typeof TriageQuestionSchema>;
+export type TriageGroup = z.infer<typeof TriageGroupSchema>;
 export type TriageContent = z.infer<typeof TriageContentSchema>;
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 249 passed (249), Tests 2668 passed (2668). Commit `eef33b1`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  249 passed (249)`, `Tests  2668 passed (2668)`.

```bash
git add content/triage.vi.json lib/content/triage.ts
git commit -m "feat(triage): the group Hành vi, ăn bú has a short name" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 2: Luật của luồng từng bước (spec R54, R55, R82, R83; test T14)

**Files:**

- Create: `lib/rules/triageSteps.ts`
- Test: `lib/rules/triageSteps.test.ts`

**Interfaces:**

- Consumes: `TriageGroup` (Task 1). Đã có: `visibleSymptoms`, `pickedSymptomCount`, `toggled`, `FEVER_SYMPTOM` (`lib/rules/symptoms.ts`); `visibleQuestions`, `hasFever`, `temperatureFindings` (`lib/rules/triage.ts`).
- Produces: mọi tên của `lib/rules/triageSteps.ts` liệt kê ở Contracts with Other Plans, đúng chữ ký ghi ở đó.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 lấy bằng `kb_patch 3`, `git apply --verbose` báo `Applied patch lib/rules/triageSteps.test.ts cleanly.` (tệp mới, 565 dòng).

Tệp test mới dựng một nội dung nhỏ bằng tay (ba nhóm: Sốt có chip `fever` và một câu hỏi; Hô hấp có hai chip, hai câu hỏi; "Hành vi, ăn bú" có tên ngắn, một chip từ 90 ngày tuổi và một câu hỏi tới 59 ngày tuổi) và chạy cả nội dung thật ở 12 tuổi khác nhau. Nó giữ các điều sau:

- `triageSteps` (R47, R83): mỗi nhóm một bước, theo thứ tự của nội dung, chỉ gồm chip và câu hỏi hợp tuổi; nhãn là `short ?? name`; nhóm không còn gì ở tuổi đó thì không thành bước (nhóm "Hành vi" của nội dung thử biến mất từ ngày 60 tới ngày 89); nội dung thật cho đúng sáu bước "Sốt, Hô hấp, Tiêu hóa, Da, Hành vi, Khác" ở mọi tuổi, và không chip hay câu hỏi nào nằm ở hai bước.
- `feverLocked`, `coldReading` (R51, R54): từ 38 °C thì khóa chip sốt; dưới 35,5 °C là một dấu hiệu, đúng ở những nhiệt độ mà `temperatureFindings` trả về phát hiện "Thân nhiệt dưới 35,5°C" (so ở chín nhiệt độ, ba tuổi); ô trống và ô không phải nhiệt độ thì không.
- `stepCount`, `totalCount` (R54): chip đang chọn của bước, cộng chip `fever` đang bị nhiệt độ khóa bật (chip vừa được chọn vừa bị khóa chỉ đếm một lần), cộng câu hỏi đang chọn của bước; riêng bước Sốt cộng 1 khi ô đọc dưới 35,5 °C; tổng là tổng của mọi bước.
- `stepAnswered` (R55): một chip hoặc một câu hỏi của bước, hoặc bước đã được bấm nút chính; nhiệt độ tự gõ làm bước Sốt "đã trả lời", nhiệt độ từ nhật ký (`typed` là `null`) và chuỗi chỉ có dấu cách thì không; nhiệt độ không nói gì về bước khác.
- `stepTiles` (R49): bước đang mở là `current` dù nó có gì; bước khác là `some` khi `n_g > 0`, `none` khi đã trả lời mà không có gì, còn lại `unasked`; cơn sốt hay nhiệt độ thấp lấy từ nhật ký làm ô Sốt thành `some`; bước Sốt đã bấm nút chính với 35 °C là `some`, với 36,8 °C là `none`.
- `mainLabel`, `skipLabel`, `skipLocked` (R56, R57): đủ bốn câu của nút chính, với tên ngắn của bước sau; nút chữ có "· đã chọn n" khi `n > 0` và nút không khóa, đang khóa thì chỉ "Xem kết quả luôn"; khóa cho tới khi một bước được trả lời hoặc có nhiệt độ tự gõ.
- `unaskedSteps`, `unaskedLine` (R60, R82): các bước chưa trả lời, theo thứ tự, in bằng tên ngắn: "Chưa hỏi: Sốt, Hô hấp, Hành vi."; bấm nút chính qua mọi bước mà không chọn gì thì không còn bước nào chưa hỏi.
- `feverUnmeasured` (R52): chip `fever` do người dùng bật và ô nhiệt độ trống.
- `triageMove`: chip và câu hỏi bật tắt; từ 38 °C chip `fever` không bật tắt được (R51); nút chính đánh dấu bước và mở bước sau, ở bước cuối thì ra kết quả kèm nhiệt độ đọc lúc đó (R58); ô nhóm mở bước mà không đánh dấu gì (R49); "Xem kết quả luôn" không làm gì khi còn khóa, kể cả khi ô đang hiện một cơn sốt lấy từ nhật ký (R57); nhiệt độ không hợp lệ giữ nguyên bước Sốt và bật cờ lỗi với cả ba cách rời bước, sửa xong thì đi tiếp và cờ tắt, và từ một bước khác thì mở lại bước Sốt (R81); "Trả lời nốt" mở bước chưa trả lời đầu tiên và giữ mọi câu trả lời (R60); "Sửa câu trả lời" về đúng bước đã bấm xem kết quả (R62); "Làm lại" trả về đúng `TRIAGE_START` (R62).

```diff
diff --git a/lib/rules/triageSteps.test.ts b/lib/rules/triageSteps.test.ts
new file mode 100644
index 0000000..a85722b
--- /dev/null
+++ b/lib/rules/triageSteps.test.ts
@@ -0,0 +1,565 @@
+import { describe, expect, it } from "vitest";
+import {
+  TRIAGE,
+  type TriageQuestion,
+  type TriageSymptom,
+} from "@/lib/content/triage";
+import { temperatureFindings } from "./triage";
+import {
+  coldReading,
+  FEVER_UNMEASURED,
+  feverLocked,
+  feverUnmeasured,
+  mainLabel,
+  type Reading,
+  skipLabel,
+  skipLocked,
+  stepAnswered,
+  stepCount,
+  stepTiles,
+  totalCount,
+  TRIAGE_START,
+  type TriageAction,
+  triageMove,
+  type TriageState,
+  triageSteps,
+  unaskedLine,
+  unaskedSteps,
+} from "./triageSteps";
+
+const chip = (
+  code: string,
+  group: string,
+  extra: Partial<TriageSymptom> = {},
+): TriageSymptom => ({
+  code,
+  group,
+  short: code,
+  text: code,
+  suggests: ["x"],
+  ...extra,
+});
+
+const question = (
+  code: string,
+  group: string,
+  extra: Partial<TriageQuestion> = {},
+): TriageQuestion => ({
+  code,
+  group,
+  level: "red",
+  text: code,
+  short: code,
+  source: "https://example.org",
+  reviewedAt: "2026-11-17",
+  ...extra,
+});
+
+// Three groups: fever (the chip "fever" and one question), breathing (two
+// chips, two questions), and behaviour, which has a short name.
+const GROUPS = [
+  { code: "fever", name: "Sốt" },
+  { code: "breathing", name: "Hô hấp" },
+  { code: "behaviour", name: "Hành vi, ăn bú", short: "Hành vi" },
+];
+const SYMPTOMS = [
+  chip("fever", "fever"),
+  chip("cough", "breathing"),
+  chip("wheeze", "breathing"),
+  chip("teething", "behaviour", { minAgeDays: 90 }),
+];
+const QUESTIONS = [
+  question("fever_rash", "fever"),
+  question("fast", "breathing"),
+  question("blue", "breathing"),
+  question("weak", "behaviour", { maxAgeDays: 59 }),
+];
+const stepsAt = (ageDays: number) =>
+  triageSteps({
+    groups: GROUPS,
+    symptoms: SYMPTOMS,
+    questions: QUESTIONS,
+    ageDays,
+  });
+const STEPS = stepsAt(100);
+const [FEVER, BREATHING, BEHAVIOUR] = STEPS;
+
+const state = (over: Partial<TriageState> = {}): TriageState => ({
+  ...TRIAGE_START,
+  ...over,
+});
+const set = (...codes: string[]) => new Set(codes);
+// A run of presses, with the temperature field reading `celsius` throughout.
+const run = (
+  from: TriageState,
+  actions: TriageAction[],
+  celsius: Reading = null,
+  steps = STEPS,
+) =>
+  actions.reduce(
+    (now, action) => triageMove(now, action, { steps, celsius }),
+    from,
+  );
+
+// Spec 2026-12-24 (lần 2), T14.
+describe("triageSteps (R47, R83)", () => {
+  it("one step per group, in the order of the content, with what the age shows", () => {
+    expect(STEPS.map((step) => step.code)).toEqual([
+      "fever",
+      "breathing",
+      "behaviour",
+    ]);
+    expect(BREATHING.chips.map((item) => item.code)).toEqual([
+      "cough",
+      "wheeze",
+    ]);
+    expect(BREATHING.questions.map((item) => item.code)).toEqual([
+      "fast",
+      "blue",
+    ]);
+    // At 100 days the behaviour group has its chip and not its question.
+    expect(BEHAVIOUR.chips.map((item) => item.code)).toEqual(["teething"]);
+    expect(BEHAVIOUR.questions).toEqual([]);
+  });
+
+  it("the short name of a group is its label; without one, its name", () => {
+    expect(STEPS.map((step) => [step.name, step.label])).toEqual([
+      ["Sốt", "Sốt"],
+      ["Hô hấp", "Hô hấp"],
+      ["Hành vi, ăn bú", "Hành vi"],
+    ]);
+  });
+
+  it("a group with no chip and no question at this age is no step", () => {
+    // Between day 60 and day 89 the behaviour group shows nothing.
+    expect(stepsAt(59).map((step) => step.code)).toEqual([
+      "fever",
+      "breathing",
+      "behaviour",
+    ]);
+    expect(stepsAt(60).map((step) => step.code)).toEqual([
+      "fever",
+      "breathing",
+    ]);
+    expect(stepsAt(89)).toHaveLength(2);
+    expect(stepsAt(90)).toHaveLength(3);
+  });
+
+  it("the content gives six steps at every age, and Hành vi as a short name", () => {
+    for (const ageDays of [0, 1, 6, 59, 60, 90, 91, 180, 181, 364, 365, 800]) {
+      const steps = triageSteps({ ...TRIAGE, ageDays });
+      expect(
+        steps.map((step) => step.label),
+        String(ageDays),
+      ).toEqual(["Sốt", "Hô hấp", "Tiêu hóa", "Da", "Hành vi", "Khác"]);
+      expect(steps[4].name).toBe("Hành vi, ăn bú");
+      // Every chip and every question the age shows is in exactly one step.
+      const all = steps.flatMap((step) => [...step.chips, ...step.questions]);
+      expect(new Set(all.map((item) => item.code)).size).toBe(all.length);
+    }
+  });
+});
+
+describe("what the temperature field reads (R51, R54)", () => {
+  it("from 38°C the fever chip is locked on", () => {
+    expect([37.9, 38, 41].map(feverLocked)).toEqual([false, true, true]);
+    expect(feverLocked(null)).toBe(false);
+    expect(feverLocked("bad")).toBe(false);
+  });
+
+  it("under 35,5°C it is a sign, exactly when the result has that finding", () => {
+    expect([34, 35.4, 35.5, 36.8, 38.5].map(coldReading)).toEqual([
+      true,
+      true,
+      false,
+      false,
+      false,
+    ]);
+    expect(coldReading(null)).toBe(false);
+    expect(coldReading("bad")).toBe(false);
+    for (const celsius of [30, 34, 35.4, 35.49, 35.5, 36, 38, 40, 43])
+      for (const ageDays of [10, 100, 400])
+        expect(coldReading(celsius), `${celsius} at ${ageDays}`).toBe(
+          temperatureFindings(celsius, ageDays).some(
+            (finding) => finding.text === "Thân nhiệt dưới 35,5°C",
+          ),
+        );
+  });
+});
+
+describe("stepCount and stepAnswered (R54, R55)", () => {
+  it("n of a step: its picked chips, the locked fever chip, its ticked questions", () => {
+    const picked = state({
+      symptoms: set("cough", "wheeze"),
+      checked: set("fast", "fever_rash"),
+    });
+    expect(stepCount(BREATHING, picked, null)).toBe(3);
+    expect(stepCount(FEVER, picked, null)).toBe(1);
+    expect(stepCount(FEVER, picked, 37.9)).toBe(1);
+    expect(stepCount(FEVER, picked, 38)).toBe(2);
+    // A field that is no temperature locks nothing.
+    expect(stepCount(FEVER, picked, "bad")).toBe(1);
+    // The lock is the fever chip's: it adds nothing to another step.
+    expect(stepCount(BREATHING, picked, 38)).toBe(3);
+    expect(stepCount(BEHAVIOUR, picked, 38)).toBe(0);
+    // A chip the user picked and the temperature then locks counts once.
+    expect(stepCount(FEVER, state({ symptoms: set("fever") }), 39)).toBe(1);
+  });
+
+  it("a reading under 35,5°C is one sign of the fever step, and of no other", () => {
+    expect(stepCount(FEVER, state(), 35.4)).toBe(1);
+    expect(stepCount(FEVER, state(), 35.5)).toBe(0);
+    expect(stepCount(FEVER, state({ checked: set("fever_rash") }), 35)).toBe(2);
+    expect(stepCount(BREATHING, state(), 35)).toBe(0);
+    expect(stepCount(BEHAVIOUR, state(), 35)).toBe(0);
+  });
+
+  it("the n of all steps is the sum of theirs", () => {
+    const picked = state({ symptoms: set("cough"), checked: set("blue") });
+    expect(totalCount(STEPS, picked, null)).toBe(2);
+    expect(totalCount(STEPS, picked, 38.5)).toBe(3);
+    expect(totalCount(STEPS, picked, 35)).toBe(3);
+    expect(totalCount(STEPS, state(), null)).toBe(0);
+    // Without a fever step the reading counts nowhere.
+    expect(totalCount(STEPS.slice(1), picked, 35)).toBe(2);
+    expect(totalCount(STEPS.slice(1), picked, 38.5)).toBe(2);
+  });
+
+  it("answered: a chip or a question of the step, or its main button", () => {
+    expect(stepAnswered(BREATHING, state())).toBe(false);
+    expect(stepAnswered(BREATHING, state({ symptoms: set("cough") }))).toBe(
+      true,
+    );
+    expect(stepAnswered(BREATHING, state({ checked: set("blue") }))).toBe(true);
+    expect(stepAnswered(BREATHING, state({ passed: set("breathing") }))).toBe(
+      true,
+    );
+    // Another step's answers say nothing about this one.
+    expect(
+      stepAnswered(
+        BREATHING,
+        state({ symptoms: set("fever"), passed: set("fever") }),
+      ),
+    ).toBe(false);
+  });
+
+  it("a typed temperature answers the fever step; one from the diary does not", () => {
+    // `typed` is null while the field shows what the app filled in: whatever
+    // that reading turns on (stepCount above), the step is not answered.
+    expect(stepAnswered(FEVER, state({ typed: null }))).toBe(false);
+    expect(stepAnswered(FEVER, state({ typed: "" }))).toBe(false);
+    expect(stepAnswered(FEVER, state({ typed: "  " }))).toBe(false);
+    expect(stepAnswered(FEVER, state({ typed: "38,5" }))).toBe(true);
+    expect(stepAnswered(FEVER, state({ typed: "36,8" }))).toBe(true);
+    expect(stepAnswered(FEVER, state({ typed: "35" }))).toBe(true);
+    // The field belongs to the fever step alone.
+    expect(stepAnswered(BREATHING, state({ typed: "38,5" }))).toBe(false);
+  });
+});
+
+describe("stepTiles (R49)", () => {
+  it("the open step, then some / none / unasked for the others", () => {
+    const now = state({
+      step: 1,
+      symptoms: set("teething"),
+      passed: set("fever"),
+    });
+    expect(stepTiles(STEPS, now, null)).toEqual([
+      { code: "fever", name: "Sốt", label: "Sốt", state: "none", count: 0 },
+      {
+        code: "breathing",
+        name: "Hô hấp",
+        label: "Hô hấp",
+        state: "current",
+        count: 0,
+      },
+      {
+        code: "behaviour",
+        name: "Hành vi, ăn bú",
+        label: "Hành vi",
+        state: "some",
+        count: 1,
+      },
+    ]);
+    expect(
+      stepTiles(STEPS, state({ step: 2 }), null).map((tile) => tile.state),
+    ).toEqual(["unasked", "unasked", "current"]);
+  });
+
+  it("the open step is current whatever it holds", () => {
+    const [tile] = stepTiles(STEPS, state({ checked: set("fever_rash") }), 38);
+    expect(tile).toMatchObject({ state: "current", count: 2 });
+  });
+
+  it("what a reading turns on shows as a sign of the fever step, from the diary too", () => {
+    // `typed` is null: the readings below are the diary's.
+    for (const celsius of [38.5, 35]) {
+      const [tile] = stepTiles(STEPS, state({ step: 1 }), celsius);
+      expect(tile, String(celsius)).toMatchObject({ state: "some", count: 1 });
+    }
+    // Passed with a low reading: a sign, not "nothing".
+    const [passed] = stepTiles(
+      STEPS,
+      state({ step: 1, typed: "35", passed: set("fever") }),
+      35,
+    );
+    expect(passed).toMatchObject({ state: "some", count: 1 });
+    const [normal] = stepTiles(
+      STEPS,
+      state({ step: 1, typed: "36,8", passed: set("fever") }),
+      36.8,
+    );
+    expect(normal).toMatchObject({ state: "none", count: 0 });
+  });
+});
+
+describe("the two buttons of the bar (R56, R57)", () => {
+  it("the main button names the next step, or the result on the last one", () => {
+    expect(mainLabel(STEPS, 0, 0)).toBe("Không có, sang Hô hấp");
+    expect(mainLabel(STEPS, 0, 2)).toBe("Tiếp: Hô hấp");
+    // The short name of the next step.
+    expect(mainLabel(STEPS, 1, 0)).toBe("Không có, sang Hành vi");
+    expect(mainLabel(STEPS, 1, 1)).toBe("Tiếp: Hành vi");
+    expect(mainLabel(STEPS, 2, 0)).toBe("Không có, xem kết quả");
+    expect(mainLabel(STEPS, 2, 1)).toBe("Xem kết quả");
+  });
+
+  it("the text button says how many are picked once there are some, but not while it is locked", () => {
+    expect(skipLabel(0, false)).toBe("Xem kết quả luôn");
+    expect(skipLabel(1, false)).toBe("Xem kết quả luôn · đã chọn 1");
+    expect(skipLabel(12, false)).toBe("Xem kết quả luôn · đã chọn 12");
+    // Locked, the only n there can be is what the diary's reading turned on.
+    expect(skipLabel(0, true)).toBe("Xem kết quả luôn");
+    expect(skipLabel(1, true)).toBe("Xem kết quả luôn");
+  });
+
+  it("the text button is locked until a step is answered or a temperature is typed", () => {
+    expect(skipLocked(STEPS, state())).toBe(true);
+    expect(skipLocked(STEPS, state({ typed: "  " }))).toBe(true);
+    expect(skipLocked(STEPS, state({ typed: "36,8" }))).toBe(false);
+    expect(skipLocked(STEPS, state({ symptoms: set("cough") }))).toBe(false);
+    expect(skipLocked(STEPS, state({ checked: set("blue") }))).toBe(false);
+    expect(skipLocked(STEPS, state({ passed: set("fever") }))).toBe(false);
+    // Without a fever step a typed temperature still opens it.
+    expect(skipLocked(STEPS.slice(1), state({ typed: "36,8" }))).toBe(false);
+  });
+});
+
+describe("the steps the result did not ask about (R60, R82)", () => {
+  it("lists the unanswered steps in order, by their short names", () => {
+    const now = state({ passed: set("fever"), symptoms: set("cough") });
+    expect(unaskedSteps(STEPS, now).map((step) => step.code)).toEqual([
+      "behaviour",
+    ]);
+    expect(unaskedLine(unaskedSteps(STEPS, state()))).toBe(
+      "Chưa hỏi: Sốt, Hô hấp, Hành vi.",
+    );
+    expect(unaskedLine([BEHAVIOUR])).toBe("Chưa hỏi: Hành vi.");
+  });
+
+  it("every step passed with nothing picked: nothing is left to ask", () => {
+    const done = run(state(), [
+      { type: "next" },
+      { type: "next" },
+      { type: "next" },
+    ]);
+    expect(done.result).toEqual({ celsius: null });
+    expect(unaskedSteps(STEPS, done)).toEqual([]);
+  });
+});
+
+describe("feverUnmeasured (R52)", () => {
+  it("the fever chip is on by hand and the field is empty", () => {
+    const on = state({ symptoms: set("fever") });
+    expect(feverUnmeasured(on, "")).toBe(true);
+    expect(feverUnmeasured(on, "  ")).toBe(true);
+    expect(feverUnmeasured(on, null)).toBe(true);
+    expect(feverUnmeasured(on, "37")).toBe(false);
+    expect(feverUnmeasured(on, 37)).toBe(false);
+    expect(feverUnmeasured(state(), "")).toBe(false);
+    expect(feverUnmeasured(state({ symptoms: set("cough") }), "")).toBe(false);
+    expect(FEVER_UNMEASURED).toBe(
+      "Bé đang sốt mà chưa có số đo. Đo và nhập nhiệt độ để có kết quả đúng.",
+    );
+  });
+});
+
+describe("triageMove", () => {
+  it("chips and questions toggle; the typed temperature is kept as typed", () => {
+    const now = run(state(), [
+      { type: "chip", code: "cough" },
+      { type: "chip", code: "wheeze" },
+      { type: "chip", code: "cough" },
+      { type: "question", code: "blue" },
+      { type: "question", code: "fast" },
+      { type: "question", code: "blue" },
+      { type: "temperature", text: " 37,2" },
+    ]);
+    expect([...now.symptoms]).toEqual(["wheeze"]);
+    expect([...now.checked]).toEqual(["fast"]);
+    expect(now.typed).toBe(" 37,2");
+    expect(now.step).toBe(0);
+    // The start is never written to.
+    expect(TRIAGE_START.symptoms.size).toBe(0);
+    expect(TRIAGE_START.checked.size).toBe(0);
+  });
+
+  it("from 38°C the fever chip cannot be toggled; other chips can (R51)", () => {
+    const picked = state({ symptoms: set("fever") });
+    expect(run(picked, [{ type: "chip", code: "fever" }], 38).symptoms).toBe(
+      picked.symptoms,
+    );
+    expect([
+      ...run(picked, [{ type: "chip", code: "fever" }], 37.9).symptoms,
+    ]).toEqual([]);
+    expect([
+      ...run(state(), [{ type: "chip", code: "cough" }], 39).symptoms,
+    ]).toEqual(["cough"]);
+    // A field that reads as no temperature locks nothing.
+    expect([
+      ...run(picked, [{ type: "chip", code: "fever" }], "bad").symptoms,
+    ]).toEqual([]);
+  });
+
+  it("the main button marks the step answered and opens the next one (R58)", () => {
+    const one = run(state(), [{ type: "next" }]);
+    expect(one.step).toBe(1);
+    expect([...one.passed]).toEqual(["fever"]);
+    expect(one.result).toBeNull();
+    const two = run(one, [{ type: "chip", code: "cough" }, { type: "next" }]);
+    expect(two.step).toBe(2);
+    expect([...two.passed]).toEqual(["fever", "breathing"]);
+  });
+
+  it("on the last step the main button gives the result, with the temperature read then", () => {
+    const done = run(state({ step: 2 }), [{ type: "next" }], 38.5);
+    expect(done.result).toEqual({ celsius: 38.5 });
+    expect(done.step).toBe(2);
+    expect([...done.passed]).toEqual(["behaviour"]);
+    expect(unaskedSteps(STEPS, done).map((step) => step.code)).toEqual([
+      "fever",
+      "breathing",
+    ]);
+  });
+
+  it("a group tile opens its step and marks nothing (R49)", () => {
+    const now = run(state(), [{ type: "open", code: "behaviour" }]);
+    expect(now.step).toBe(2);
+    expect(now.passed.size).toBe(0);
+    expect(run(now, [{ type: "open", code: "fever" }]).step).toBe(0);
+    // A code that is no step changes nothing.
+    expect(run(now, [{ type: "open", code: "skin" }])).toBe(now);
+  });
+
+  it("Xem kết quả luôn gives the result from any step, once it is not locked (R56, R57)", () => {
+    const locked = state({ step: 1 });
+    expect(run(locked, [{ type: "result" }])).toBe(locked);
+    const now = run(locked, [
+      { type: "chip", code: "cough" },
+      { type: "result" },
+    ]);
+    expect(now.result).toEqual({ celsius: null });
+    expect(now.step).toBe(1);
+    // It marks nothing: the open step is answered by its chip alone.
+    expect(now.passed.size).toBe(0);
+    expect(unaskedLine(unaskedSteps(STEPS, now))).toBe(
+      "Chưa hỏi: Sốt, Hành vi.",
+    );
+  });
+
+  it("a reading from the diary alone does not open Xem kết quả luôn; a typed one does", () => {
+    // The field reads 38.5 from the diary: `typed` is still null.
+    const diary = state({ step: 1 });
+    expect(run(diary, [{ type: "result" }], 38.5)).toBe(diary);
+    const typed = run(
+      diary,
+      [{ type: "temperature", text: "38,5" }, { type: "result" }],
+      38.5,
+    );
+    expect(typed.result).toEqual({ celsius: 38.5 });
+  });
+
+  it("no way out of the fever step with a temperature that is not one (R81)", () => {
+    const typed = state({ typed: "abc", symptoms: set("cough") });
+    for (const action of [
+      { type: "next" },
+      { type: "open", code: "breathing" },
+      { type: "result" },
+    ] as TriageAction[]) {
+      const stuck = run(typed, [action], "bad");
+      expect(stuck, action.type).toEqual({ ...typed, badTemperature: true });
+    }
+    // Should the field ever read as no temperature on another step, the
+    // fever step opens again to show the error.
+    expect(
+      run(state({ step: 2, typed: "abc" }), [{ type: "next" }], "bad"),
+    ).toMatchObject({ step: 0, badTemperature: true, result: null });
+    // Once the field reads as a temperature the same press goes through and
+    // the error is gone.
+    const stuck = run(typed, [{ type: "next" }], "bad");
+    const moved = run(stuck, [{ type: "next" }], 37);
+    expect(moved).toMatchObject({ step: 1, badTemperature: false });
+    expect(run(stuck, [{ type: "open", code: "behaviour" }], 37)).toMatchObject(
+      { step: 2, badTemperature: false },
+    );
+    expect(run(stuck, [{ type: "result" }], 37)).toMatchObject({
+      result: { celsius: 37 },
+      badTemperature: false,
+    });
+  });
+
+  it("Trả lời nốt opens the first unanswered step and keeps every answer (R60)", () => {
+    const shown = run(state(), [
+      { type: "next" },
+      { type: "open", code: "behaviour" },
+      { type: "chip", code: "teething" },
+      { type: "result" },
+    ]);
+    expect(shown.result).not.toBeNull();
+    const back = run(shown, [{ type: "rest" }]);
+    expect(back).toEqual({ ...shown, step: 1, result: null });
+    // With nothing left to ask it does nothing.
+    const all = run(back, [{ type: "next" }, { type: "next" }]);
+    expect(all.result).not.toBeNull();
+    expect(run(all, [{ type: "rest" }])).toBe(all);
+  });
+
+  it("Sửa câu trả lời goes back to the step the result was asked from, with every answer (R62)", () => {
+    const shown = run(state({ step: 1 }), [
+      { type: "question", code: "blue" },
+      { type: "result" },
+    ]);
+    expect(run(shown, [{ type: "edit" }])).toEqual({ ...shown, result: null });
+    expect(run(shown, [{ type: "edit" }]).step).toBe(1);
+    const last = run(state({ step: 2 }), [{ type: "next" }]);
+    expect(run(last, [{ type: "edit" }])).toMatchObject({
+      step: 2,
+      result: null,
+    });
+  });
+
+  it("Làm lại forgets everything (R62)", () => {
+    const shown = run(
+      state(),
+      [
+        { type: "temperature", text: "39" },
+        { type: "chip", code: "cough" },
+        { type: "question", code: "blue" },
+        { type: "next" },
+        { type: "result" },
+      ],
+      39,
+    );
+    expect(shown.result).toEqual({ celsius: 39 });
+    expect(run(shown, [{ type: "restart" }])).toBe(TRIAGE_START);
+    expect(TRIAGE_START).toEqual({
+      step: 0,
+      symptoms: new Set(),
+      checked: new Set(),
+      typed: null,
+      passed: new Set(),
+      badTemperature: false,
+      result: null,
+    });
+  });
+});
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: một dòng `Error: Cannot find module './triageSteps' imported from …/lib/rules/triageSteps.test.ts`; Test Files 1 failed (1); Tests no tests. Commit `8d1efc9`.

Run: `bunx vitest run lib/rules/triageSteps.test.ts 2>&1 | grep -E "^ +×|Cannot find module|Test Files|^ +Tests "`
Expected: một dòng `Error: Cannot find module './triageSteps' imported from …/lib/rules/triageSteps.test.ts`, rồi `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add lib/rules/triageSteps.test.ts
git commit -m "test(triage): the rules of the symptom check, one group at a time" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết `lib/rules/triageSteps.ts` (patch 4)**

Kết quả khi thực thi: patch 4 lấy bằng `kb_patch 4`, `git apply --verbose` báo `Applied patch lib/rules/triageSteps.ts cleanly.` (tệp mới, 299 dòng).

Ba điều dễ làm người đọc khựng lại:

- Các hàm nhận `celsius: Reading` từ bên ngoài (chuỗi của ô nhiệt độ đã qua `parseCelsius`) thay vì tự đọc `state.typed`: ô có thể đang hiện số app điền sẵn từ nhật ký, lúc đó `typed` là `null` và các hàm này không biết nhật ký. Màn (plan E3) tính `celsius` từ đúng chuỗi ô đang hiện.
- `stepAnswered` gọi `stepCount(step, state, null)`: tham số `null` bỏ những gì một số đo tự bật (chip sốt bị khóa, dấu hiệu nhiệt độ thấp) ra khỏi phép đếm, vì chúng không phải câu trả lời của ba mẹ khi số đo đến từ nhật ký (R55); số đo tự gõ được tính riêng ở dòng dưới. `stepTiles` và nút chính thì đếm cả những thứ đó (R54).
- `result` giữ `{ celsius }` chứ không giữ cả kết quả: màn tính lại `evaluateTriage` từ `checked` và con số này mỗi lần vẽ, nên kết quả không đổi khi nhật ký có lần đo mới trong lúc đang xem.

```diff
diff --git a/lib/rules/triageSteps.ts b/lib/rules/triageSteps.ts
new file mode 100644
index 0000000..e8b2643
--- /dev/null
+++ b/lib/rules/triageSteps.ts
@@ -0,0 +1,299 @@
+import type {
+  TriageGroup,
+  TriageQuestion,
+  TriageSymptom,
+} from "@/lib/content/triage";
+import {
+  FEVER_SYMPTOM,
+  pickedSymptomCount,
+  toggled,
+  visibleSymptoms,
+} from "./symptoms";
+import { hasFever, visibleQuestions } from "./triage";
+
+// Spec 2026-12-24 (lần 2) R47: one step of the symptom check is one group of
+// the content, with the chips and the questions shown at the baby's age.
+export type TriageStep = {
+  code: string;
+  name: string;
+  // R49: the short name, on the group's tile and on the button that leads to it.
+  label: string;
+  chips: TriageSymptom[];
+  questions: TriageQuestion[];
+};
+
+// R50: the step that holds the temperature field.
+export const TEMPERATURE_STEP = "fever";
+
+// R52: said in the temperature card and again under the result.
+export const FEVER_UNMEASURED =
+  "Bé đang sốt mà chưa có số đo. Đo và nhập nhiệt độ để có kết quả đúng.";
+
+// R47, R83: the groups in the order of the content; a group with no chip and
+// no question at this age is no step.
+export function triageSteps(input: {
+  groups: TriageGroup[];
+  symptoms: TriageSymptom[];
+  questions: TriageQuestion[];
+  ageDays: number;
+}): TriageStep[] {
+  const chips = visibleSymptoms(input.symptoms, input.ageDays);
+  const questions = visibleQuestions(input.questions, input.ageDays);
+  return input.groups
+    .map((group) => ({
+      code: group.code,
+      name: group.name,
+      label: group.short ?? group.name,
+      chips: chips.filter((chip) => chip.group === group.code),
+      questions: questions.filter((item) => item.group === group.code),
+    }))
+    .filter((step) => step.chips.length + step.questions.length > 0);
+}
+
+// Everything the screen keeps while the page is open.
+export type TriageState = {
+  // The step that is open: an index into the steps.
+  step: number;
+  // The chips picked and the questions ticked, by code.
+  symptoms: ReadonlySet<string>;
+  checked: ReadonlySet<string>;
+  // What the user typed into the temperature field; null while they have not
+  // touched it (the field may then show a reading from the diary).
+  typed: string | null;
+  // R55: the steps whose main button was pressed.
+  passed: ReadonlySet<string>;
+  // R81: the user tried to leave the fever step with a temperature that is
+  // not one.
+  badTemperature: boolean;
+  // The result page is showing, worked out with this temperature.
+  result: { celsius: number | null } | null;
+};
+
+export const TRIAGE_START: TriageState = {
+  step: 0,
+  symptoms: new Set(),
+  checked: new Set(),
+  typed: null,
+  passed: new Set(),
+  badTemperature: false,
+  result: null,
+};
+
+// What the user typed, if anything: only spaces is nothing.
+function typedSomething(state: Pick<TriageState, "typed">): boolean {
+  return (state.typed ?? "").trim() !== "";
+}
+
+// What the temperature field reads now (typed, or filled in from the diary),
+// parsed: null when it is empty, "bad" when it is no temperature.
+export type Reading = number | null | "bad";
+
+// R51: from 38°C the fever chip is locked on.
+export function feverLocked(celsius: Reading): boolean {
+  return celsius !== "bad" && hasFever(celsius);
+}
+
+// R54: a reading under 35,5°C is a red finding of the result
+// (temperatureFindings), so it is a sign of the step that holds the field.
+export function coldReading(celsius: Reading): boolean {
+  return typeof celsius === "number" && celsius < 35.5;
+}
+
+// R54: n of one step, its picked chips (the fever chip a temperature locked
+// on included) plus its ticked questions; for the step that holds the
+// temperature field, one more when the field reads under 35,5°C.
+export function stepCount(
+  step: TriageStep,
+  state: Pick<TriageState, "symptoms" | "checked">,
+  celsius: Reading,
+): number {
+  return (
+    pickedSymptomCount(step.chips, state.symptoms, feverLocked(celsius)) +
+    step.questions.filter((item) => state.checked.has(item.code)).length +
+    (step.code === TEMPERATURE_STEP && coldReading(celsius) ? 1 : 0)
+  );
+}
+
+// R54: n of all steps.
+export function totalCount(
+  steps: TriageStep[],
+  state: Pick<TriageState, "symptoms" | "checked">,
+  celsius: Reading,
+): number {
+  return steps.reduce((sum, step) => sum + stepCount(step, state, celsius), 0);
+}
+
+// R55: the user picked something of the step, or pressed its main button.
+// What a reading turns on by itself (the locked fever chip, the sign of a low
+// temperature) is not an answer when the app took the reading from the
+// diary; a temperature the user typed is one, for the step that holds the
+// field.
+export function stepAnswered(
+  step: TriageStep,
+  state: Pick<TriageState, "symptoms" | "checked" | "typed" | "passed">,
+): boolean {
+  return (
+    state.passed.has(step.code) ||
+    stepCount(step, state, null) > 0 ||
+    (step.code === TEMPERATURE_STEP && typedSomething(state))
+  );
+}
+
+// R49: a group tile. `current` is the open step; `some` has n > 0; `none` was
+// answered with nothing; `unasked` is the rest.
+export type StepTile = {
+  code: string;
+  name: string;
+  label: string;
+  state: "current" | "some" | "none" | "unasked";
+  count: number;
+};
+
+export function stepTiles(
+  steps: TriageStep[],
+  state: TriageState,
+  celsius: Reading,
+): StepTile[] {
+  return steps.map((step, index) => {
+    const count = stepCount(step, state, celsius);
+    return {
+      code: step.code,
+      name: step.name,
+      label: step.label,
+      state:
+        index === state.step
+          ? "current"
+          : count > 0
+            ? "some"
+            : stepAnswered(step, state)
+              ? "none"
+              : "unasked",
+      count,
+    };
+  });
+}
+
+// R56: the main button of step `index`, whose n is `count`.
+export function mainLabel(
+  steps: TriageStep[],
+  index: number,
+  count: number,
+): string {
+  const next = steps[index + 1];
+  if (!next) return count > 0 ? "Xem kết quả" : "Không có, xem kết quả";
+  return count > 0 ? `Tiếp: ${next.label}` : `Không có, sang ${next.label}`;
+}
+
+// R56: the text button under it; `total` is n of all steps. Locked (R57), it
+// shows no number: what counts then is only what a reading from the diary
+// turned on, nothing the user chose.
+export function skipLabel(total: number, locked: boolean): string {
+  return total > 0 && !locked
+    ? `Xem kết quả luôn · đã chọn ${total}`
+    : "Xem kết quả luôn";
+}
+
+// R57: nothing answered and no temperature typed, so there is no result to
+// jump to.
+export function skipLocked(steps: TriageStep[], state: TriageState): boolean {
+  return (
+    !steps.some((step) => stepAnswered(step, state)) && !typedSomething(state)
+  );
+}
+
+// R60: the steps the result did not ask about, in order.
+export function unaskedSteps(
+  steps: TriageStep[],
+  state: TriageState,
+): TriageStep[] {
+  return steps.filter((step) => !stepAnswered(step, state));
+}
+
+export function unaskedLine(steps: TriageStep[]): string {
+  return `Chưa hỏi: ${steps.map((step) => step.label).join(", ")}.`;
+}
+
+// R52: the fever chip is on by hand and there is no reading. `temperature` is
+// what the field shows, or the reading the result was worked out with.
+export function feverUnmeasured(
+  state: Pick<TriageState, "symptoms">,
+  temperature: string | number | null,
+): boolean {
+  return (
+    state.symptoms.has(FEVER_SYMPTOM) &&
+    (temperature === null || String(temperature).trim() === "")
+  );
+}
+
+export type TriageAction =
+  | { type: "chip"; code: string }
+  | { type: "question"; code: string }
+  | { type: "temperature"; text: string }
+  // R58: the main button.
+  | { type: "next" }
+  // R49: a group tile.
+  | { type: "open"; code: string }
+  // R56: "Xem kết quả luôn".
+  | { type: "result" }
+  // R60: "Trả lời nốt".
+  | { type: "rest" }
+  // R62: "Sửa câu trả lời" and "Làm lại".
+  | { type: "edit" }
+  | { type: "restart" };
+
+// Every press on the screen. `celsius` is the temperature field as it reads
+// now.
+export function triageMove(
+  state: TriageState,
+  action: TriageAction,
+  context: { steps: TriageStep[]; celsius: Reading },
+): TriageState {
+  const { steps, celsius } = context;
+  switch (action.type) {
+    case "chip": {
+      if (feverLocked(celsius) && action.code === FEVER_SYMPTOM) return state;
+      return { ...state, symptoms: toggled(state.symptoms, action.code) };
+    }
+    case "question":
+      return { ...state, checked: toggled(state.checked, action.code) };
+    case "temperature":
+      return { ...state, typed: action.text };
+    case "rest": {
+      const first = steps.findIndex((step) => !stepAnswered(step, state));
+      return first < 0 ? state : { ...state, step: first, result: null };
+    }
+    case "edit":
+      return { ...state, result: null };
+    case "restart":
+      return TRIAGE_START;
+  }
+  // The other three leave the open step. R81: not with a temperature that is
+  // not one; the step that holds the field stays open and shows the error.
+  if (celsius === "bad") {
+    const field = steps.findIndex((step) => step.code === TEMPERATURE_STEP);
+    return {
+      ...state,
+      step: field < 0 ? state.step : field,
+      badTemperature: true,
+    };
+  }
+  const moved = { ...state, badTemperature: false };
+  switch (action.type) {
+    case "open": {
+      const index = steps.findIndex((step) => step.code === action.code);
+      return index < 0 ? state : { ...moved, step: index };
+    }
+    case "result":
+      return skipLocked(steps, state)
+        ? state
+        : { ...moved, result: { celsius } };
+    case "next": {
+      const open = steps[state.step];
+      if (!open) return state;
+      const passed = new Set(state.passed).add(open.code);
+      return state.step + 1 < steps.length
+        ? { ...moved, passed, step: state.step + 1 }
+        : { ...moved, passed, result: { celsius } };
+    }
+  }
+}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: lệnh đầu: không dòng × nào; Test Files 1 passed (1), Tests 31 passed (31). Lệnh thứ hai: tsc sạch; không dòng × nào; Test Files 250 passed (250), Tests 2699 passed (2699). Commit `5a36697`.

Run: `bunx vitest run lib/rules/triageSteps.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: không dòng `×` nào; `Test Files  1 passed (1)`, `Tests  31 passed (31)`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  250 passed (250)`, `Tests  2699 passed (2699)`.

```bash
git add lib/rules/triageSteps.ts
git commit -m "feat(triage): the rules of the symptom check, one group at a time" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: `PageHeader`: nút quay lại ở lại trang, và tiêu đề nhỏ (phần của spec R48, R62)

**Files:**

- Modify: `components/ui/PageHeader.tsx`
- Test: `components/ui/pageheader.test.tsx`

**Interfaces:**

- Consumes: không có gì mới.
- Produces: `HeaderBack`; `back?: HeaderBack`; `small?: boolean`.

- [x] **Step 1: Viết test (patch 5)**

Kết quả khi thực thi: patch 5 lấy bằng `kb_patch 5`, `git apply --verbose` báo `Applied patch components/ui/pageheader.test.tsx cleanly.`

Bốn test mới trong `describe("PageHeaderView")`, đặt trước khối "with a pending pill". Ba test về nút quay lại có `onClick`: nó là một `<button type="button">` mang đúng các lớp của liên kết quay lại (so lớp của hai markup với nhau), không còn thẻ `<a>` nào, vẫn có mũi tên `chevronLeft`; bấm thì gọi `onClick`; viên chờ đồng bộ đứng cùng hàng với nó như với liên kết. Một test về `small`: tiêu đề mang `text-[30px] leading-9`, và ngoài hai lớp đó markup giống hệt bản không có `small` (thay hai lớp rồi so cả chuỗi). 13 test cũ của tệp là test canh: chúng phải xanh trước và sau.

```diff
diff --git a/components/ui/pageheader.test.tsx b/components/ui/pageheader.test.tsx
index 7e4f2e5..5e89c11 100644
--- a/components/ui/pageheader.test.tsx
+++ b/components/ui/pageheader.test.tsx
@@ -1,5 +1,6 @@
 import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
+import { describe, expect, it, vi } from "vitest";
 import { ICON_PATHS } from "@/lib/ui/icons";
 import { COMPACT_AFTER_PX, PageHeader, PageHeaderView } from "./PageHeader";
+import { hostElements } from "./testTree";
 
@@ -77,2 +78,86 @@ describe("PageHeaderView", () => {
 
+  // Spec 2026-12-24 (lần 2) R62: a back button that stays on the page.
+  describe("a back button with onClick in place of href", () => {
+    const TITLE = "Kiểm tra triệu chứng";
+    const classOf = (html: string, tag: string) =>
+      new RegExp(`<${tag} [^>]*class="([^"]*)"[^>]*>`).exec(
+        html.slice(html.indexOf("<header")),
+      )?.[1];
+
+    it("is a button with the look of the link, and no link", () => {
+      const html = renderToStaticMarkup(
+        <PageHeaderView
+          title={TITLE}
+          back={{ label: "Sửa câu trả lời", onClick: () => {} }}
+          compact={false}
+        />,
+      );
+      const link = renderToStaticMarkup(
+        <PageHeaderView
+          title={TITLE}
+          back={{ href: "/tien-ich", label: "Chăm sóc" }}
+          compact={false}
+        />,
+      );
+      expect(html).not.toContain("<a ");
+      expect(link).not.toContain("<button");
+      expect(html).toMatch(
+        /<header[^>]*><div class="flex items-center justify-between gap-3"><button type="button" class="[^"]*"><svg[^>]*>.*?<\/svg>Sửa câu trả lời<\/button><\/div>/,
+      );
+      expect(html).toContain(`d="${ICON_PATHS.chevronLeft}"`);
+      expect(classOf(html, "button")).toBe(classOf(link, "a"));
+      expect(classOf(html, "button")?.split(" ")).toContain("min-h-11");
+    });
+
+    it("a press calls onClick", () => {
+      const onClick = vi.fn();
+      const [button, ...rest] = hostElements(
+        PageHeaderView({
+          title: TITLE,
+          back: { label: "Sửa câu trả lời", onClick },
+          compact: false,
+        }),
+        "button",
+      );
+      expect(rest).toEqual([]);
+      expect(button.props.type).toBe("button");
+      (button.props.onClick as () => void)();
+      expect(onClick).toHaveBeenCalledOnce();
+    });
+
+    it("the pending pill stands on its row as beside a link", () => {
+      const html = renderToStaticMarkup(
+        <PageHeaderView
+          title={TITLE}
+          back={{ label: "Sửa câu trả lời", onClick: () => {} }}
+          compact={false}
+          pill={() => <p>pill</p>}
+        />,
+      );
+      expect(html).toContain("Sửa câu trả lời</button><p>pill</p></div>");
+      expect(html.match(/<p>pill<\/p>/g)).toHaveLength(1);
+    });
+  });
+
+  // Spec 2026-12-24 (lần 2) R48.
+  it("a small title is 30 px on a 36 px line; nothing else changes", () => {
+    const view = (small: boolean) =>
+      renderToStaticMarkup(
+        <PageHeaderView
+          title="Kiểm tra triệu chứng"
+          subtitle="Bun"
+          back={{ href: "/tien-ich", label: "Chăm sóc" }}
+          small={small}
+          compact={false}
+        />,
+      );
+    expect(view(true)).toContain(
+      '<h1 class="text-[30px] leading-9 font-bold text-ink">Kiểm tra triệu chứng</h1>',
+    );
+    expect(view(true)).not.toContain("text-[34px]");
+    expect(
+      view(true).replace("text-[30px] leading-9", "text-[34px] leading-[41px]"),
+    ).toBe(view(false));
+  });
+
   // Spec 2026-12-24 (lần 2) R29 and R30: the pill "n mục chờ đồng bộ" sits in
```

- [x] **Step 2: Chạy test để thấy đỏ, rồi commit test**

Kết quả khi thực thi: bốn dòng `×` ("is a button with the look of the link, and no link", "a press calls onClick", "the pending pill stands on its row as beside a link", "a small title is 30 px on a 36 px line; nothing else changes"); Test Files 1 failed (1); Tests 4 failed | 13 passed (17). Commit `4e96c59`.

Run: `bunx vitest run components/ui/pageheader.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: bốn dòng `×` ("is a button with the look of the link, and no link", "a press calls onClick", "the pending pill stands on its row as beside a link", "a small title is 30 px on a 36 px line; nothing else changes"), `Test Files  1 failed (1)`, `Tests  4 failed | 13 passed (17)`.

```bash
git add components/ui/pageheader.test.tsx
git commit -m "test(header): a back button that stays on the page, and a small title" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `PageHeader` (patch 6)**

Kết quả khi thực thi: đã đọc `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md` (phần Reference: `href` bắt buộc, `className` chuyển xuống thẻ `<a>`; không có ghi chú ngừng dùng nào chạm tới cách `PageHeader` gọi `Link`). patch 6 lấy bằng `kb_patch 6`, `git apply --verbose` báo `Applied patch components/ui/PageHeader.tsx cleanly.`

Kiểu `HeaderBack` có hai dạng; `"href" in back` chọn `Link` hay `<button>`, cả hai dùng chung hằng lớp `BACK` (chính là chuỗi lớp đang có của liên kết). Tiêu đề chọn một trong hai chuỗi lớp viết sẵn: chuỗi của bản thường giữ nguyên thứ tự lớp, nên markup của mọi trang khác không đổi.

```diff
diff --git a/components/ui/PageHeader.tsx b/components/ui/PageHeader.tsx
index a0231f6..be11467 100644
--- a/components/ui/PageHeader.tsx
+++ b/components/ui/PageHeader.tsx
@@ -11,2 +11,7 @@ export const COMPACT_AFTER_PX = 40;
 
+// Spec 2026-12-24 (lần 2) R62: a back button that stays on the page has
+// `onClick` in place of `href`.
+export type HeaderBack =
+  { href: string; label: string } | { onClick: () => void; label: string };
+
 type HeaderProps = {
@@ -16,6 +21,12 @@ type HeaderProps = {
   subtitle?: string;
-  back?: { href: string; label: string };
+  back?: HeaderBack;
   action?: ReactNode;
+  // Spec 2026-12-24 (lần 2) R48: the large title at 30 px, for a title that
+  // would not fit one line at 34.
+  small?: boolean;
 };
 
+const BACK =
+  "glass inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3.5 pl-2 text-base font-medium text-accent-text";
+
 // Spec 2026-12-24 (lần 2) R29 and R30: `pill` draws "n mục chờ đồng bộ" in
@@ -30,2 +41,3 @@ export function PageHeaderView({
   action,
+  small = false,
   compact,
@@ -50,9 +62,13 @@ export function PageHeaderView({
           <div className="flex items-center justify-between gap-3">
-            <Link
-              href={back.href}
-              className="glass inline-flex min-h-11 items-center gap-0.5 rounded-full pr-3.5 pl-2 text-base font-medium text-accent-text"
-            >
-              <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
-              {back.label}
-            </Link>
+            {"href" in back ? (
+              <Link href={back.href} className={BACK}>
+                <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
+                {back.label}
+              </Link>
+            ) : (
+              <button type="button" onClick={back.onClick} className={BACK}>
+                <Icon name="chevronLeft" size={18} strokeWidth={2.4} />
+                {back.label}
+              </button>
+            )}
             {Pill && <Pill />}
@@ -61,3 +77,9 @@ export function PageHeaderView({
         <div className="flex items-end justify-between gap-3 px-1">
-          <h1 className="text-[34px] leading-[41px] font-bold text-ink">
+          <h1
+            className={
+              small
+                ? "text-[30px] leading-9 font-bold text-ink"
+                : "text-[34px] leading-[41px] font-bold text-ink"
+            }
+          >
             {title}
```

- [x] **Step 4: Chạy lại, rồi commit**

Kết quả khi thực thi: tsc sạch; không dòng × nào; Test Files 250 passed (250), Tests 2703 passed (2703). Commit `17e4ebe`.

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  250 passed (250)`, `Tests  2703 passed (2703)`. Đây cũng là kiểm cuối của plan này: chưa có màn nào dùng các hàm mới và hai prop mới, nên chưa có gì để xem trên trình duyệt; plan E4 đi hết luồng trong một trình duyệt thật.

```bash
git add components/ui/PageHeader.tsx
git commit -m "feat(header): a back button that stays on the page, and a small title" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```
