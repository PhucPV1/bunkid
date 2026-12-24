# Kim Bun — UX lần 2, plan C1: 24 cảnh vẽ lại cho khung 390×244, khung tranh thấp và màn đầu siết 24 px Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Tranh đầu trang Hôm nay thấp lại còn 390×244 với 24 cảnh vẽ lại (đầu em bé nằm gọn giữa dải tên và thẻ, mặt trời và mặt trăng trọn khung), thẻ trạng thái bắt đầu ở 75% chiều cao tranh, và các khoảng cách của màn đầu siết lại 24 px, để hàng "Bấm giờ" và hàng "Ghi nhanh" cùng nằm trên màn đầu của iPhone.

**Architecture:** Tranh do `docs/blueprint/art-src/build2.py` sinh ra: plan sửa bộ sinh, chạy nó rồi chép 24 tệp vào hai thư mục; `scripts/art-scenes.test.ts` đọc chính các tệp đó để canh khung, dải trống sau lời chào, mặt trời, mặt trăng, đầu và tay em bé. `HomeScene` và `HomeFrame` đổi tỉ lệ, mặt nạ và lề. Khoảng cách đổi bằng lớp Tailwind ở `HomeFrame`, `StatusCard`, `TimerButtons`, `QuickLogGrid`, `HomeSkeleton` và màn chờ của `AuthGate`. Nội dung màn đầu (nút "Quên…", dòng Vitamin D) là việc của plan C2; viên chờ đồng bộ của plan C3.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào. Bộ sinh tranh là Python 3, chỉ thư viện chuẩn.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, hiện bằng `main` @ `549e215` (đã có mốc A và B). Baseline: `Test Files  246 passed (246)`, `Tests  2595 passed (2595)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1, A2 | A (§5.1) | Thuốc hạ sốt nhận theo tên; hai lỗi của trang triệu chứng. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md`, `…-a2.md` |
| B | B (§5.2) | Đồng hồ đang chạy có chữ. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md` |
| C1 | C (§5.3), tranh và hình học | 24 cảnh vẽ lại cho khung 390×244; khung tranh và chỗ bắt đầu của thẻ; màn đầu siết 24 px. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c1.md` |
| C2 | C, nội dung màn đầu | Dòng Vitamin D xuống "24 giờ qua"; một nút chữ "Quên dừng?" / "Quên bấm?". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c2.md` |
| C3 | C, viên chờ đồng bộ | Viên "n mục chờ đồng bộ" vẽ nổi trên Hôm nay và trong phần đầu của các trang khác. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c3.md` |
| C4 | C, kiểm cuối | Kiểu, test, build; trang fixture; đo R31 và phần của T20; M2; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c4.md` |
| D–F | D, E, F | Tab Chăm sóc; kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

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

- **Patch.** Mọi thay đổi mã là các khối `diff`, đánh số theo thứ tự trong file này (6 khối; một khối có thể sửa nhiều tệp, và có một dòng ngữ cảnh). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c1.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo (nhánh cắt từ `main` @ `549e215`), đã áp đúng các patch của plan C1 tới plan này theo thứ tự, lấy lại từ chính các tệp plan. Bước chưa chạy được thì ghi `Expected (not run here)`. Các dòng `×` có thể in ra theo thứ tự khác.
- **Tranh.** Khối diff thứ hai chỉ sửa bộ sinh `build2.py`. 48 tệp SVG (24 cảnh ở hai thư mục) không nằm trong plan: Task 1, Step 4 chạy bộ sinh, chép kết quả, rồi so mã băm SHA-256 với số đo của bản dựng thử. Bộ sinh chỉ dùng thư viện chuẩn của Python 3 (đo với Python 3.13.7); `python3 -B` để nó không để lại `__pycache__`. `rsvg-convert` (đo với bản 2.61.3) chỉ dùng để xuất ảnh ghép xem bằng mắt ở Step 6; thiếu nó thì mở tệp `_sheet.svg` bằng trình duyệt.
- **Next.js.** Sáu patch không đụng API nào của Next: chỉ đổi lớp CSS, chú thích và thuộc tính `height` của một thẻ `<img>` thường (không phải `next/image`).
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Bốn file plan C1–C4 chưa commit (`git status` thấy chúng là untracked), và file spec đang có phần sửa chưa commit (dòng Status; mục 3.2; D34, D37, D41, D42; câu về số R nhảy cách; R25, R27, R31, R33; T8, T20, M3; hai dòng mới ở mục 9). Chỉ commit chúng khi người dùng đồng ý (plan C4, Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở plan C4, Task 2. `main` được triển khai tự động khi có push. Theo R20, mã của mốc C chỉ được gộp sau khi người dùng xem ảnh ghép 24 cảnh và đồng ý (M2).

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R17, R18, R19; test T7 |
| Task 2 | R21, R22, R86, R32 (phần khung tranh và lề của test T8) |
| Task 3 | R27, R33 (phần `HomeSkeleton` và khoảng cách của test T8) |
| Plan C2 | R23, R24, R25, R26, R87; test T9 |
| Plan C3 | R28, R29, R30, R88; test T10 |
| Plan C4 | R20, R31; phần của T20 cho mốc C (kể cả R18 (c) đo bằng trình duyệt); M2; chuẩn bị M3, M5 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B) |
| Không ở mốc C | R34–R78, R81–R85, R89, R90; T11–T19, T21; phần còn lại của T20; M6–M9: các plan D–F. M1 (mốc A) và M4 (mốc B) do người dùng làm trên iPhone, và cùng M3, M5 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

Spec đã được sửa ngày 2026-12-24 theo hai lựa chọn của người dùng khi viết plan này (mục 9 của spec: D41 siết 24 px, R27 thành 199 px, R31 thêm đích (b), R33 mới; D42 giữ màu nút chữ). Bảng dưới chỉ ghi những chỗ plan này còn khác hoặc thêm vào spec đã sửa.

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| §3.3: "`build2.py` và `art_base.py` được sửa" | Chỉ `build2.py` được sửa; `art_base.py` giữ nguyên | Kích thước khung và mọi vị trí nằm trong `build2.py`; `art_base.py` chỉ có các hình vẽ (đầu, mây, sao, thỏ, icon), không hình nào đổi | gap filled — assistant |
| R18 (e): bé thức thu nhỏ 0,8–1,0; R18 không cho con số cụ thể nào khác | Bé thức thu nhỏ 0,9 quanh tâm đầu, tâm đầu ở y = 133 (đầu kể cả lọn tóc từ 72,1 tới 174,4; tay xuống tới 138,4). Bé ngủ giữ cỡ, cả giường dời lên 84 (đầu từ 80,2 tới 178,0). Mặt trời buổi sáng ở (62, 95), buổi chiều ở (344, 97); buổi trưa và mặt trăng giữ chỗ cũ. Ban ngày 3 mây, buổi tối 2 mây và 7 sao. Đồi và hoa dời lên 80. Thỏ của cảnh thức ở (306, 164) | Đây là bộ vẽ người dùng đã xem trên ảnh ghép 24 cảnh ngày 2026-12-24 và trả lời "Duyệt bộ tranh này" (để viết plan; M2 trước khi gộp vẫn giữ) | gap filled — assistant; người dùng đã xem |
| R18 (e): "màu và nét vẽ không đổi" | Ba chữ "Z" của cảnh ngủ được xếp lại thoải hơn (cùng nét, cùng màu), vì ở chỗ cũ hai chữ nhỏ rơi vào dải sau lời chào | Giữ đúng R18 (a) | gap filled — assistant; người dùng đã xem |
| R18 không nói gì về cấu trúc tệp | Nhân vật của mỗi tệp nằm trong một nhóm `<g id="figure" …>`, vẽ sau phần trời | Để test tách được phần trời (mây, sao, mặt trời, mặt trăng) khỏi nhân vật mà không đoán. Không đổi gì trên hình | gap filled — assistant |
| R18 (c): đầu trong dải `64 ≤ y ≤ 183`; R18 (a): vùng `y < 66` bên trái `x = 240` không có nhân vật | Test đòi đỉnh đầu (kể cả lọn tóc) từ y = 66 trở xuống | Hai câu của R18 lệch nhau 2 đơn vị; lấy mức chặt hơn | gap filled — assistant |
| T7 chứng minh R18 (a, b, d); R18 (c) để cho T20 đo trên trang fixture | Test T7 kiểm thêm R18 (c), hệ số thu nhỏ của R18 (e), và ba chữ Z cùng con thỏ cho R18 (a), tính từ số trong tệp; plan C4 vẫn đo R18 (c) bằng trình duyệt | Kiểm được ngay bằng vitest thì không để tới bước trình duyệt mới biết | gap filled — assistant |
| R18 (a) chỉ kể mây, sao, mặt trời, mặt trăng, nhân vật | Quầng sáng quanh mặt trời buổi sáng (một vòng mờ dần, bán kính 72,8) lấn vào dải sau lời chào | Quầng là nền mờ, không phải đĩa. Đo trên điểm ảnh của cả 24 cảnh: lời chào thấp nhất 4,87:1 (theme Ban đêm, cảnh buổi sáng), tên bé thấp nhất 6,10:1; bản tranh cũ là 4,97:1 và 7,26:1 | gap filled — assistant |
| R33: "màn chờ của `AuthGate` dùng cùng các khoảng cách đó" | Màn chờ đổi khoảng cách giữa các khối (14 → 10 px) qua `GateLoading`, và các khối của `HomeSkeleton` bên trong nó theo R33; thanh giả tiêu đề 44 px của màn chờ giữ nguyên | Màn chờ không có tranh nên không có gì khác để siết | gap filled — assistant |
| R33: "từ tiêu đề tới hàng nút 8 px" chỉ nói hai hàng nút | Mục "24 giờ qua" và "Gần đây" giữ 10 px từ tiêu đề tới nội dung | Hai mục đó nằm dưới màn đầu; R33 ghi "các trang khác không đổi" và chỉ kể hai hàng nút | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** nhánh và baseline (xem trên), tức mọi thứ plan A1, A2, B đã đưa lên `main`. Đã có sẵn: `SCENE_PATHS`, `SKY_TOP`, `sceneBarColor` (`lib/rules/art.ts`); `HomeSceneView`, `HomeScene`, `HomeFrame`, `HomeSkeleton`, `StatusCardView`, `TimerButtons`, `QuickLogGrid` (`components/home/`); `GateLoading` (`components/AuthGate.tsx`).

**Produces:**

- 24 tệp `{pose}-{period}-{family}.svg` với `viewBox="0 0 390 244"`, giống nhau từng byte ở `docs/blueprint/art-src/app/scenes/` và `public/art/scenes/`; nối 24 tệp theo thứ tự tên, mã băm SHA-256 là `2c15be984ea34886a91827281d04c69d90fffaabbbe3ee37bb25f20980fee5ec`. Mỗi tệp: phần trời, rồi `<g id="figure" transform="translate(…)[ scale(…)]">`.
- `docs/blueprint/art-src/build2.py`: các hằng `W`, `H`, `CARD` (183), `BAND_X` (240), `BAND_Y` (66), `AWAKE_SCALE` (0.9), `AWAKE_HEAD_Y` (133), `SLEEP_UP` (84), `CLOUDS`; lệnh `python3 -B build2.py <thư mục ra>` còn ghi `_sheet.svg`, ảnh ghép 24 cảnh mà plan C4 dùng cho M2.
- `HomeSceneView`: khối `aspect-[390/244]`, ảnh `width={390} height={244}`, mặt nạ 75%. `HomeFrame`: cột `-mt-[calc((100%+32px)*0.156)] flex flex-col gap-2.5`; prop không đổi (plan C3 thêm prop `pill`).
- Thẻ trạng thái đang chạy cao 199 px (đang thức và trễ cữ bú: 193 px). `HomeSkeleton`: khối thẻ `h-[199px]`. Hai hàng nút: `gap-2` dưới tiêu đề, `gap-1` giữa ô và nhãn.
- `TimerButtons` vẫn nhận `onLate` và `MainActions` vẫn có hai nút phụ: plan C2 đổi.
- Nhánh sau plan này: 6 commit trên `549e215`; `Test Files  246 passed (246)`, `Tests  2600 passed (2600)`.

---

### Task 1: 24 cảnh vẽ lại cho khung 390×244 (spec R17, R18, R19)

**Files:**

- Modify: `docs/blueprint/art-src/build2.py`
- Sinh lại bằng bộ sinh, không sửa tay: 24 tệp trong `docs/blueprint/art-src/app/scenes/` và 24 tệp trong `public/art/scenes/`
- Test: `scripts/art-scenes.test.ts`

**Interfaces:**

- Consumes: `SCENE_PATHS`, `SKY_TOP`, `ART_FAMILIES`, `DAY_PERIODS`, `SCENE_POSES` (`lib/rules/art.ts`, không đổi); `art_base.py` (không đổi).
- Produces: 24 tệp cảnh mới (xem Contracts); nhóm `<g id="figure" …>` trong mỗi tệp.

- [x] **Step 0: Kiểm nhánh, baseline và công cụ**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `git diff --stat` không in gì; tsc sạch; Test Files 246 passed (246), Tests 2595 passed (2595); Python 3.13.7; `git status --short` chỉ có file spec (` M`) và bốn file plan (`??`); dòng Status của spec: `**Status:** approved 2026-12-25 (revised; first approved 2026-12-24, see §9)`.

Run: `git branch --show-current && git diff --stat 549e215 HEAD -- app components lib scripts public docs/blueprint/art-src | tail -1; bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; lệnh `git diff --stat` không in gì (mã và tranh chưa đổi kể từ `549e215`); `tsc --noEmit` không in lỗi; `Test Files  246 passed (246)`, `Tests  2595 passed (2595)`. Khác đi thì dừng và hỏi: các patch được sinh trên đúng commit đó. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

Run: `python3 --version && git status --short`
Expected: `Python 3.…` (đo với 3.13.7); `git status --short` chỉ có file spec đang sửa (` M docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`) và các file plan chưa commit (`??`), không có tệp nào khác.

Run: `grep -m1 "Status:" docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`
Expected: `**Status:** approved 2026-12-25 (revised; first approved 2026-12-24, see §9)` (người dùng duyệt bản sửa của spec cùng bốn plan C1–C4 ngày 2026-12-25). Còn chữ `draft` thì dừng và hỏi người dùng: plan này làm theo bản spec đã sửa (R27, R31, R33).

- [x] **Step 1: Viết test (patch 1)**

Kết quả khi thực thi: patch 1 áp sạch (`git apply`: 1 tệp "Applied … cleanly").

Tệp test được viết lại gần hết. Nó cắt mỗi tệp cảnh làm hai phần tại nhóm `<g id="figure"`: phần trời (nền, mặt trời hoặc mặt trăng, sao, mây) và phần nhân vật (em bé và thứ bé nằm hoặc ngồi lên). Chín test: (1) thư mục có đúng 24 tệp; (2) mỗi tệp có `viewBox="0 0 390 244"` và không có dải mờ đáy; (3) thư mục nguồn `docs/blueprint/art-src/app/scenes/` giống từng byte; (4) phần trời có ít nhất 2 mây, không mây và không sao nào trong dải `x < 240`, `y < 66`; (5) đĩa mặt trời hoặc mặt trăng nằm trọn trong khung và ngoài dải đó (tâm đĩa mặt trăng tính từ cung tròn trong thuộc tính `d`); (6) đầu em bé, kể cả lọn tóc (cao hơn tâm đầu 1,47 lần bán kính), nằm giữa y = 66 và y = 183, hai bàn tay của bé thức cũng không xuống quá 183, bé thức được thu nhỏ 0,8–1,0 còn bé ngủ thì không; (7) ba chữ Z của cảnh ngủ và con thỏ cũng không vào dải đó; (8) `SKY_TOP`; (9) danh sách precache của service worker. Test (1), (3), (8), (9) là test canh: xanh cả trước lẫn sau.

```diff
diff --git a/scripts/art-scenes.test.ts b/scripts/art-scenes.test.ts
index f5d0ac0..84cd2a6 100644
--- a/scripts/art-scenes.test.ts
+++ b/scripts/art-scenes.test.ts
@@ -11,2 +11,25 @@ import {
 const DIR = "public/art/scenes";
+// The files build2.py wrote; the app's copies are these, byte for byte.
+const SOURCE = "docs/blueprint/art-src/app/scenes";
+
+// Spec 2026-12-24 (lần 2) R17 and R18: a scene is 390 by 244. The status
+// card of the home page starts at 75% of its height, and the greeting and the
+// baby's name are read over its top left corner (the band).
+const WIDTH = 390;
+const HEIGHT = 244;
+const CARD = 183;
+const BAND = { right: 240, bottom: 66 };
+const inBand = (left: number, top: number) =>
+  left < BAND.right && top < BAND.bottom;
+
+const NAMES = readdirSync(DIR).sort();
+const read = (name: string) => readFileSync(`${DIR}/${name}`, "utf8");
+// The sky (with its sun or moon, stars and clouds) is drawn first; the baby
+// and what it lies or sits on come after, from the group marked "figure".
+function parts(name: string) {
+  const svg = read(name);
+  const cut = svg.indexOf('<g id="figure"');
+  expect(cut, name).toBeGreaterThan(-1);
+  return { sky: svg.slice(0, cut), figure: svg.slice(cut) };
+}
 
@@ -16,3 +39,3 @@ describe("scene files", () => {
   it("public/art/scenes holds exactly the 24 scenes", () => {
-    expect(readdirSync(DIR).sort()).toEqual(
+    expect(NAMES).toEqual(
       SCENE_PATHS.map((path) => path.replace("/art/scenes/", "")).sort(),
@@ -21,8 +44,10 @@ describe("scene files", () => {
 
-  it("every scene is an SVG drawn on 390 by 340, with no bottom fade", () => {
-    for (const name of readdirSync(DIR)) {
-      const svg = readFileSync(`${DIR}/${name}`, "utf8");
+  it("every scene is an SVG drawn on 390 by 244, with no bottom fade", () => {
+    for (const name of NAMES) {
+      const svg = read(name);
       expect(svg.startsWith("<svg"), name).toBe(true);
-      expect(svg, name).toContain('viewBox="0 0 390 340"');
-      // The app fades the bottom with a CSS mask (spec R17).
+      expect(svg, name).toContain(
+        `viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}"`,
+      );
+      // The app fades the bottom with a CSS mask (spec R21).
       expect(svg, name).not.toContain('id="bottom"');
@@ -31,14 +56,19 @@ describe("scene files", () => {
 
-  // The greeting and the baby's name lie over the top of the scene (spec
-  // 2026-12-24 R20), so no cloud and no star may sit there: the top 66 of the
-  // 340, left of the three round buttons (x < 240).
+  it("the art source holds the same 24 files, byte for byte", () => {
+    expect(readdirSync(SOURCE).sort()).toEqual(NAMES);
+    for (const name of NAMES)
+      expect(readFileSync(`${SOURCE}/${name}`, "utf8"), name).toBe(read(name));
+  });
+
+  // R18 (a) and (d): at least two clouds in the sky, and no cloud and no
+  // star in the band behind the header.
   it("keeps clouds and stars out of the band behind the header", () => {
-    for (const name of readdirSync(DIR)) {
-      const svg = readFileSync(`${DIR}/${name}`, "utf8");
+    for (const name of NAMES) {
+      const { sky } = parts(name);
       // A cloud: a group at (x, y) scaled by s, 42·s tall above its centre.
       const clouds = [
-        ...svg.matchAll(
+        ...sky.matchAll(
           /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"[^>]*><ellipse cx="0" cy="0" rx="46" ry="20"\/>/g,
         ),
-      ].map((m) => ({ x: +m[1], top: +m[2] - 42 * +m[3], half: 46 * +m[3] }));
+      ].map((m) => ({ left: +m[1] - 46 * +m[3], top: +m[2] - 42 * +m[3] }));
       expect(clouds.length, name).toBeGreaterThanOrEqual(2);
@@ -46,7 +76,7 @@ describe("scene files", () => {
         expect(
-          cloud.top >= 66 || cloud.x - cloud.half >= 240,
-          `${name}: cloud at x ${cloud.x}, top ${cloud.top}`,
-        ).toBe(true);
+          inBand(cloud.left, cloud.top),
+          `${name}: cloud from x ${cloud.left}, top ${cloud.top}`,
+        ).toBe(false);
       // A four-point star: its path starts at its top point.
-      const stars = [...svg.matchAll(/<path d="M([\d.]+) ([\d.]+)Q/g)].map(
+      const stars = [...sky.matchAll(/<path d="M([\d.]+) ([\d.]+)Q/g)].map(
         (m) => ({ x: +m[1], top: +m[2] }),
@@ -55,5 +85,126 @@ describe("scene files", () => {
         expect(
-          star.top >= 66 || star.x >= 240,
+          inBand(star.x, star.top),
           `${name}: star at x ${star.x}, top ${star.top}`,
-        ).toBe(true);
+        ).toBe(false);
+    }
+  });
+
+  // R18 (a) and (b): the disc of the sun or of the moon is whole inside the
+  // frame and out of the band.
+  it("draws the whole sun or moon, clear of the band", () => {
+    for (const name of NAMES) {
+      const { sky } = parts(name);
+      const sun =
+        /fill="url\(#glow\)"\/><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" fill="#[0-9A-F]{6}"\/>/.exec(
+          sky,
+        );
+      // The moon: an arc of radius r from (x, y) to (x + dx, y + dy), the
+      // long way round and anticlockwise, then the inner arc back.
+      const moon =
+        /fill="url\(#glow\)"\/><path d="M([\d.]+) ([\d.]+)a([\d.]+) \3 0 1 0 ([-\d.]+) ([-\d.]+)a/.exec(
+          sky,
+        );
+      expect(Boolean(sun) !== Boolean(moon), name).toBe(true);
+      expect(Boolean(moon), name).toBe(name.includes("-toi-"));
+      let disc: { x: number; y: number; r: number };
+      if (sun) disc = { x: +sun[1], y: +sun[2], r: +sun[3] };
+      else {
+        // The centre of that arc's circle (SVG 1.1, appendix F.6.5).
+        const [x, y, r, dx, dy] = (moon ?? []).slice(1).map(Number);
+        const k = Math.sqrt((4 * r * r) / (dx * dx + dy * dy) - 1) / 2;
+        disc = { x: x + dx / 2 - k * dy, y: y + dy / 2 + k * dx, r };
+      }
+      const where = `${name}: disc at ${disc.x}, ${disc.y}, radius ${disc.r}`;
+      expect(disc.x - disc.r, where).toBeGreaterThanOrEqual(0);
+      expect(disc.x + disc.r, where).toBeLessThanOrEqual(WIDTH);
+      expect(disc.y - disc.r, where).toBeGreaterThanOrEqual(0);
+      expect(disc.y + disc.r, where).toBeLessThanOrEqual(HEIGHT);
+      expect(inBand(disc.x - disc.r, disc.y - disc.r), where).toBe(false);
+    }
+  });
+
+  // R18 (c) and (e): the head, with its curl of hair, lies between the band
+  // and the card; so do the hands of the awake baby. Only the awake baby is
+  // drawn smaller, by a factor from 0.8 to 1.
+  it("fits the baby's head between the band and the card", () => {
+    for (const name of NAMES) {
+      const { figure } = parts(name);
+      const group =
+        /^<g id="figure" transform="translate\(([-\d.]+) ([-\d.]+)\)(?: scale\(([\d.]+)\))?">/.exec(
+          figure,
+        );
+      expect(group, name).not.toBeNull();
+      const up = Number(group?.[2]);
+      const scale = Number(group?.[3] ?? 1);
+      // The head: two ears, then the face, a circle of radius r around the
+      // group's own origin. The curl of hair ends 1.47·r above the centre.
+      const head =
+        /<g transform="translate\([\d.]+ ([\d.]+)\) rotate\(-?[\d.]+\)"><circle [^>]*\/><circle [^>]*\/><circle cx="0" cy="0" r="([\d.]+)"/.exec(
+          figure,
+        );
+      expect(head, name).not.toBeNull();
+      const y = Number(head?.[1]);
+      const r = Number(head?.[2]);
+      expect(up + scale * (y - 1.47 * r), name).toBeGreaterThanOrEqual(
+        BAND.bottom,
+      );
+      expect(up + scale * (y + r), name).toBeLessThanOrEqual(CARD);
+      // An arm: a round-capped stroke that ends at the hand.
+      const hands = [
+        ...figure.matchAll(
+          /<path d="M[\d.]+ [\d.]+Q[\d.]+ [\d.]+ [\d.]+ ([\d.]+)" fill="none" stroke="#[0-9A-F]{6}" stroke-width="([\d.]+)" stroke-linecap="round"\/>/g,
+        ),
+      ].map((m) => up + scale * (+m[1] + +m[2] / 2));
+      if (name.startsWith("awake")) {
+        expect(scale, name).toBeGreaterThanOrEqual(0.8);
+        expect(scale, name).toBeLessThanOrEqual(1);
+        expect(hands, name).toHaveLength(2);
+        for (const bottom of hands)
+          expect(bottom, name).toBeLessThanOrEqual(CARD);
+      } else {
+        expect(scale, name).toBe(1);
+        expect(r, name).toBe(40);
+        expect(hands, name).toHaveLength(0);
+      }
+    }
+  });
+
+  // R18 (a), for what else the figure brings: the three Z over the sleeping
+  // baby and the toy bunny stay out of the band too.
+  it("keeps the three Z and the bunny out of the band", () => {
+    for (const name of NAMES) {
+      const { figure } = parts(name);
+      const asleep = name.startsWith("sleep");
+      // The whole bed of the sleeping scene is moved up as one group; the
+      // awake scene's bunny stands outside its group.
+      const up = asleep
+        ? Number(
+            /^<g id="figure" transform="translate\([-\d.]+ ([-\d.]+)\)/.exec(
+              figure,
+            )?.[1],
+          )
+        : 0;
+      // A Z: across, down to the left, across again.
+      const zs = [
+        ...figure.matchAll(
+          /<path d="M([\d.]+) ([\d.]+)h[\d.]+l-[\d.]+ [\d.]+h[\d.]+"/g,
+        ),
+      ].map((m) => ({ left: +m[1], top: +m[2] + up }));
+      expect(zs, name).toHaveLength(asleep ? 3 : 0);
+      for (const z of zs)
+        expect(inBand(z.left, z.top), `${name}: Z at ${z.left}, ${z.top}`).toBe(
+          false,
+        );
+      // The bunny: a group at (x, y) scaled by s; its ears reach 54·s above
+      // that point and 20·s to its left.
+      const bunny =
+        /<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"><ellipse cx="-9" cy="-34"/.exec(
+          figure,
+        );
+      expect(bunny, name).not.toBeNull();
+      const [x, y, scale] = (bunny ?? []).slice(1).map(Number);
+      expect(
+        inBand(x - 20 * scale, y - 54 * scale + up),
+        `${name}: bunny at ${x}, ${y}`,
+      ).toBe(false);
     }
@@ -66,6 +217,5 @@ describe("scene files", () => {
           const name = `${pose}-${period}-${family}.svg`;
-          const svg = readFileSync(`${DIR}/${name}`, "utf8");
           const top =
             /id="sky"[^>]*><stop offset="0" stop-color="(#[0-9A-F]{6})"/.exec(
-              svg,
+              read(name),
             )?.[1];
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: năm dòng × đúng năm tên ở dưới, Test Files 1 failed (1), Tests 5 failed | 4 passed (9). Commit ede1229.

Run: `bunx vitest run scripts/art-scenes.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` ("every scene is an SVG drawn on 390 by 244, …", "keeps clouds and stars out of the band behind the header", "draws the whole sun or moon, clear of the band", "fits the baby's head between the band and the card", "keeps the three Z and the bunny out of the band"), `Test Files  1 failed (1)`, `Tests  5 failed | 4 passed (9)`.

```bash
git add scripts/art-scenes.test.ts
git commit -m "test(art): the 24 scenes on the 390 by 244 frame" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa bộ sinh tranh (patch 2)**

Kết quả khi thực thi: patch 2 áp sạch (1 tệp).

Bộ sinh có thêm các hằng của khung mới ở đầu tệp: `W, H = 390, 244`; `CARD = 183` (thẻ trạng thái bắt đầu ở đó, 75% chiều cao); `BAND_X, BAND_Y = 240, 66` (dải sau lời chào và tên bé); `AWAKE_SCALE = 0.9`, `AWAKE_HEAD_Y = 133`, `SLEEP_UP = 84`. Phần trời: nền cao 244; mặt trời buổi sáng dời từ (78, 132) tới (62, 95), buổi chiều từ (322, 138) tới (344, 97); buổi trưa (318, 70) và mặt trăng giữ nguyên (ở khung mới mặt trăng nằm trọn, y từ 43 tới 120). Mây ban ngày lấy từ bảng `CLOUDS` (ba đám mỗi buổi); buổi tối có bảy sao và hai mây ở chỗ mới. Cảnh thức: hai dải đồi và bốn bông hoa dời lên 80; em bé được vẽ y như cũ quanh tâm đầu (195, 168) rồi cả nhóm được thu nhỏ 0,9 quanh điểm đó và đặt tâm đầu ở y = 133, bằng `transform="translate(19.5 -18.2) scale(0.9)"` trên nhóm `<g id="figure">` (thay cho `translate(0 -28)`); con thỏ dời tới (306, 164). Cảnh ngủ: cả giường (hai đám mây lớn, nền trắng, chăn, gối, đầu, tay, thỏ, ba chữ Z) nằm trong `<g id="figure" transform="translate(0 -84)">`, các số bên trong giữ nguyên trừ ba chữ Z được xếp lại thoải hơn để không chữ nào lên tới dải sau lời chào. Bản xem thử có dải mờ đáy (`scene-*.svg`, chỉ dùng cho ảnh ghép) mờ từ `CARD` tới đáy; ảnh ghép `_sheet.svg` xếp ô theo khổ mới. Phần icon không đổi.

```diff
diff --git a/docs/blueprint/art-src/build2.py b/docs/blueprint/art-src/build2.py
index 1021547..c7ac275 100644
--- a/docs/blueprint/art-src/build2.py
+++ b/docs/blueprint/art-src/build2.py
@@ -16,2 +16,16 @@ THEMES = ["light", "dark", "night"]
 
+# The frame of a scene (spec 2026-12-24 lần 2, R17). The status card of the
+# home page starts at CARD, 75% of the height; what lies below it is under the
+# card. The greeting and the baby's name are read over the band left of BAND_X
+# and above BAND_Y, so nothing but sky may be drawn there (R18).
+W, H = 390, 244
+CARD = 183
+BAND_X, BAND_Y = 240, 66
+# The awake baby is drawn smaller so that its head fits between the band and
+# the card (R18: a factor from 0.8 to 1.0); the sleeping baby keeps its size
+# and the whole bed moves up by SLEEP_UP.
+AWAKE_SCALE = 0.9
+AWAKE_HEAD_Y = 133
+SLEEP_UP = 84
+
 # Page colour under the scene, per theme (lavender stands in for the 5 light themes).
@@ -36,5 +50,11 @@ SKY = {
 BODY = {
-    "sang": (78, 132, 26, "#FFD27A"),
+    "sang": (62, 95, 26, "#FFD27A"),
     "trua": (318, 70, 30, "#FFD764"),
-    "chieu": (322, 138, 30, "#FFB25C"),
+    "chieu": (344, 97, 30, "#FFB25C"),
+}
+# Three clouds per daytime sky, as (x, y, scale, opacity).
+CLOUDS = {
+    "sang": [(326, 114, 0.9, 0.9), (254, 94, 0.5, 0.8), (20, 134, 0.42, 0.85)],
+    "trua": [(64, 114, 0.9, 0.9), (252, 100, 0.5, 0.8), (366, 126, 0.42, 0.85)],
+    "chieu": [(62, 116, 0.9, 0.9), (262, 94, 0.5, 0.8), (16, 148, 0.42, 0.85)],
 }
@@ -89,3 +109,3 @@ def sky_part(period, theme):
     defs = grad("sky", top, bottom)
-    b = '<rect width="390" height="340" fill="url(#sky)"/>'
+    b = f'<rect width="{W}" height="{H}" fill="url(#sky)"/>'
     fig = ""
@@ -98,5 +118,5 @@ def sky_part(period, theme):
         # greeting and the baby's name are read there, in every theme.
-        for x, y, r, o in [(52, 98, 7, 0.95), (150, 84, 4, 0.8), (252, 84, 5, 0.9), (250, 30, 3.5, 0.7), (30, 128, 4, 0.7), (228, 122, 4, 0.75), (366, 150, 4, 0.7)]:
+        for x, y, r, o in [(52, 96, 7, 0.95), (24, 76, 4, 0.7), (102, 82, 3.5, 0.75), (150, 74, 4, 0.8), (238, 72, 4, 0.9), (250, 30, 3.5, 0.7), (372, 132, 4, 0.7)]:
             fig += star(x, y, r, "#FFFFFF", o)
-        fig += cloud(70, 150, 0.9, "#FFFFFF", 0.5) + cloud(300, 176, 0.7, "#FFFFFF", 0.45)
+        fig += cloud(72, 124, 0.62, "#FFFFFF", 0.5) + cloud(266, 104, 0.5, "#FFFFFF", 0.45)
     else:
@@ -106,5 +126,4 @@ def sky_part(period, theme):
         # The clouds stay below the header band, like the stars above.
-        cx = 318 if period == "sang" else 70
-        fig += cloud(cx, 112, 0.9, "#FFFFFF", 0.9) + cloud(236, 94, 0.55, "#FFFFFF", 0.8)
-        fig += cloud(350 if period != "chieu" else 60, 176, 0.6, "#FFFFFF", 0.85)
+        for cx, cy, s, o in CLOUDS[period]:
+            fig += cloud(cx, cy, s, "#FFFFFF", o)
     glow_def = (
@@ -119,5 +138,5 @@ def awake_part(period):
     defs = grad("hill1", h1a, h1b) + grad("hill2", h2, h1a) + grad("suit", "#FFE08A", "#FFD064")
-    b = '<path d="M-10 250Q90 180 210 236T400 214V340H-10Z" fill="url(#hill2)"/>'
-    b += '<path d="M-10 286Q120 226 240 272T400 262V340H-10Z" fill="url(#hill1)"/>'
-    for x, y in [(40, 300), (332, 292), (300, 318), (92, 318)]:
+    b = f'<path d="M-10 170Q90 100 210 156T400 134V{H}H-10Z" fill="url(#hill2)"/>'
+    b += f'<path d="M-10 206Q120 146 240 192T400 182V{H}H-10Z" fill="url(#hill1)"/>'
+    for x, y in [(40, 220), (332, 212), (300, 236), (92, 236)]:
         b += f'<g transform="translate({x} {y})">'
@@ -126,3 +145,6 @@ def awake_part(period):
         b += '<circle r="3.4" fill="#FFD764"/></g>'
-    b += '<g transform="translate(0 -28)">'
+    # The baby, drawn as before around its head at (195, 168), then scaled
+    # about that point and moved so the head sits at AWAKE_HEAD_Y.
+    s = AWAKE_SCALE
+    b += f'<g id="figure" transform="translate({round(195 * (1 - s), 2)} {round(AWAKE_HEAD_Y - 168 * s, 2)}) scale({s})">'
     b += f'<path d="M158 214Q132 176 124 164" fill="none" stroke="{SKIN}" stroke-width="20" stroke-linecap="round"/>'
@@ -136,3 +158,3 @@ def awake_part(period):
     b += head(195, 168, 46, False) + "</g>"
-    b += bunny(316, 262, 0.7)
+    b += bunny(306, 164, 0.7)
     return defs, b
@@ -142,3 +164,6 @@ def sleep_part():
     defs = grad("blanket", "#F7B6C6", "#EE94AC")
-    b = cloud(120, 276, 2.3, "#FFFFFF", 0.95) + cloud(292, 290, 2.0, "#FFFFFF", 0.95)
+    # The bed as before, moved up as one piece; only the three Z differ, laid
+    # flatter so that none reaches the header band.
+    b = f'<g id="figure" transform="translate(0 {-SLEEP_UP})">'
+    b += cloud(120, 276, 2.3, "#FFFFFF", 0.95) + cloud(292, 290, 2.0, "#FFFFFF", 0.95)
     b += '<rect x="0" y="286" width="390" height="54" fill="#FFFFFF" opacity="0.95"/>'
@@ -152,4 +177,4 @@ def sleep_part():
     b += '<g fill="none" stroke="#7B66D9" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.85">'
-    b += '<path d="M176 168h12l-12 14h12"/><path d="M198 142h9l-9 10h9" stroke-width="2.6"/><path d="M214 124h6l-6 7h6" stroke-width="2.2"/></g>'
-    return defs, b
+    b += '<path d="M178 176h12l-12 14h12"/><path d="M200 164h9l-9 10h9" stroke-width="2.6"/><path d="M218 156h6l-6 7h6" stroke-width="2.2"/></g>'
+    return defs, b + "</g>"
 
@@ -164,3 +189,2 @@ def scene(pose, period, theme, fade_out=True):
     )
-    start = 284 if pose == "awake" else 280
     figures = remap(fig_body, theme)
@@ -170,5 +194,5 @@ def scene(pose, period, theme, fade_out=True):
         # The app fades the bottom with a CSS mask, so one file serves every theme of a family.
-        return svg(390, 340, sky_body + figures, sky_defs + remap(fig_defs, theme))
-    body = sky_body + figures + f'<rect x="0" y="{start}" width="390" height="{340 - start}" fill="url(#bottom)"/>'
-    return svg(390, 340, body, sky_defs + remap(fig_defs, theme) + fade)
+        return svg(W, H, sky_body + figures, sky_defs + remap(fig_defs, theme))
+    body = sky_body + figures + f'<rect x="0" y="{CARD}" width="{W}" height="{H - CARD}" fill="url(#bottom)"/>'
+    return svg(W, H, body, sky_defs + remap(fig_defs, theme) + fade)
 
@@ -295,5 +319,5 @@ for theme in THEMES:
         for col, period in enumerate(PERIODS):
-            cells.append(f'<image href="scene-{pose}-{period}-{theme}.svg" x="{col * 200}" y="{row * 180}" width="195" height="170"/>')
+            cells.append(f'<image href="scene-{pose}-{period}-{theme}.svg" x="{col * 200}" y="{row * 132}" width="195" height="122"/>')
         row += 1
-y0 = row * 180 + 10
+y0 = row * 132 + 10
 for i, name in enumerate(ICONS):
```

- [x] **Step 4: Chạy bộ sinh, chép 24 tệp vào hai thư mục, so mã băm**

Kết quả khi thực thi: `49 files`, `app: 24 scenes, 42 icon files`, `icons unchanged`; hai mã băm đều là `2c15be984ea34886a91827281d04c69d90fffaabbbe3ee37bb25f20980fee5ec`; `49 M`. Phiên thực thi đặt `TMPDIR` vào thư mục tạm riêng của nó, nên `$OUT` là `/private/tmp/claude-501/s/671488399852/scratchpad/tmp/kb-art-c1`.

```bash
OUT="${TMPDIR:-/tmp}/kb-art-c1" && mkdir -p "$OUT" && (cd docs/blueprint/art-src && python3 -B build2.py "$OUT") \
  && cp "$OUT"/app/scenes/*.svg docs/blueprint/art-src/app/scenes/ \
  && cp "$OUT"/app/scenes/*.svg public/art/scenes/ \
  && diff -rq "$OUT/app/icons" docs/blueprint/art-src/app/icons && echo "icons unchanged"
```
Expected: `49 files`, `app: 24 scenes, 42 icon files`, `icons unchanged` (42 tệp icon màu sinh ra giống hệt bản trong repo; nếu `diff` in ra tên tệp nào thì dừng lại: icon không được đổi).

Run: `cat docs/blueprint/art-src/app/scenes/*.svg | shasum -a 256; cat public/art/scenes/*.svg | shasum -a 256; git status --short docs/blueprint/art-src public/art | awk '{print $1}' | sort | uniq -c`
Expected: hai dòng mã băm giống nhau, `2c15be984ea34886a91827281d04c69d90fffaabbbe3ee37bb25f20980fee5ec  -` (24 tệp nối theo thứ tự tên); rồi `  49 M` (48 tệp cảnh và `build2.py`; không có dòng `??` nào: bộ sinh không để lại tệp lạ trong hai thư mục). Mã băm khác đi nghĩa là tranh không phải bộ người dùng đã xem: dừng và hỏi, không sửa tay tệp SVG.

- [x] **Step 5: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 1 passed (1), Tests 9 passed (9). Commit 5eee009.

Run: `bunx vitest run scripts/art-scenes.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  9 passed (9)`.

```bash
git add docs/blueprint/art-src/build2.py docs/blueprint/art-src/app/scenes public/art/scenes
git commit -m "feat(art): the 24 scenes redrawn for the 390 by 244 frame" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 6: Xuất ảnh ghép và nhìn**

Kết quả khi thực thi: `(1600, 2564)`. Đã mở ảnh và nhìn cả sáu hàng cảnh cùng phần icon: đúng như tả ở dưới (góc trên bên trái của mọi cảnh trống; mặt trời, mặt trăng tròn đủ; ba chữ Z bên phải đầu bé ngủ; icon như cũ). Ảnh nằm ở `$OUT/24-canh.png` (thư mục tạm, có thể bị dọn); một bản chép để dùng cho M2 ở thư mục ghi chú của nhóm phiên: `moc-c1-thuc-thi-24-canh.png`.

Run: `rsvg-convert -w 1600 -o "${TMPDIR:-/tmp}/kb-art-c1/24-canh.png" "${TMPDIR:-/tmp}/kb-art-c1/_sheet.svg" && python3 -c "import struct,sys; d=open(sys.argv[1],'rb').read(24); print(struct.unpack('>II', d[16:24]))" "${TMPDIR:-/tmp}/kb-art-c1/24-canh.png"`
Expected: `(1600, 2564)` (ảnh PNG rộng 1600 px). Mở ảnh: nửa trên là 24 cảnh, bốn cột sáng, trưa, chiều, tối và sáu hàng (thức rồi ngủ, lần lượt cho 5 theme sáng, theme Tối, theme Ban đêm); nửa dưới là các icon, không đổi. Trên bản dựng thử đã thấy: không cảnh nào có mây, sao hay nhân vật ở góc trên bên trái (chỗ lời chào và tên bé); mặt trăng và mặt trời tròn đủ; đầu bé thức và bé ngủ nằm dưới dải đó và trên một phần tư đáy tranh (chỗ thẻ trạng thái sẽ đè lên); ba chữ Z nằm bên phải đầu bé ngủ. Giữ tệp `24-canh.png` cho plan C4 (M2); nếu thư mục tạm bị dọn thì chạy lại lệnh của Step 4 (chỉ phần sinh ra `$OUT`) rồi lệnh này.

---

### Task 2: Khung tranh 390:244 và thẻ bắt đầu ở 75% (spec R21, R22, R86, R32)

**Files:**

- Modify: `components/home/HomeScene.tsx`, `components/home/HomeFrame.tsx`
- Test: `components/home/homescene.test.tsx`, `components/home/homescreen.test.tsx`

**Interfaces:**

- Consumes: 24 tệp cảnh 390×244 của Task 1.
- Produces: khối tranh `aspect-[390/244]`; ảnh `width={390} height={244}`; mặt nạ `linear-gradient(to bottom, black 75%, transparent 100%)`; lề của cột `-mt-[calc((100%+32px)*0.156)]`.

- [x] **Step 1: Viết test (patch 3)**

Kết quả khi thực thi: patch 3 áp sạch (2 tệp).

`homescene.test.tsx` đổi tỉ lệ khối (ba chỗ), chiều cao ảnh và mặt nạ (và đòi cả hai cách viết `-webkit-mask-image` rồi `mask-image` đứng liền nhau, theo §3.2; câu cũ chỉ cần một trong hai là qua); hai test "keeps the block, without a picture, …" và "draws no picture while the logs load" là phần của R86 (khối tranh giữ đúng hình khi chưa có ảnh hoặc ảnh lỗi). `homescreen.test.tsx` đổi lề của cột từ `0.157` thành `0.156`: cột bắt đầu ở 75% chiều cao tranh, tức lùi lên 25% × 244/390 = 15,6% bề rộng tranh.

```diff
diff --git a/components/home/homescene.test.tsx b/components/home/homescene.test.tsx
index ebd39bf..1491840 100644
--- a/components/home/homescene.test.tsx
+++ b/components/home/homescene.test.tsx
@@ -6,3 +6,5 @@ import { HomeScene, HomeSceneView } from "./HomeScene";
 const SRC = "/art/scenes/sleep-toi-light.svg";
-const FADE = "linear-gradient(to bottom, black 82%, transparent 100%)";
+// Spec 2026-12-24 (lần 2) R21: the scene is 390 by 244 and its bottom quarter
+// fades out; the status card starts where the fade starts.
+const FADE = "linear-gradient(to bottom, black 75%, transparent 100%)";
 
@@ -18,3 +20,3 @@ describe("HomeSceneView", () => {
       /<div data-scene="true"[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";
-    expect(block).toContain("aspect-[390/340]");
+    expect(block).toContain("aspect-[390/244]");
     expect(block).toContain("-mx-4");
@@ -35,5 +37,7 @@ describe("HomeSceneView", () => {
     expect(html).toContain('width="390"');
-    expect(html).toContain('height="340"');
-    expect(html).toContain(`-webkit-mask-image:${FADE}`);
-    expect(html).toContain(`mask-image:${FADE}`);
+    expect(html).toContain('height="244"');
+    expect(html).not.toContain("340");
+    // Both spellings (spec §3.2): the prefixed one for iOS 16.3, then the
+    // plain one.
+    expect(html).toContain(`-webkit-mask-image:${FADE};mask-image:${FADE}`);
     expect(html).toContain("animate-[kb-fade-in_200ms_ease-out]");
@@ -45,3 +49,3 @@ describe("HomeSceneView", () => {
     );
-    expect(html).toContain("aspect-[390/340]");
+    expect(html).toContain("aspect-[390/244]");
     expect(html).not.toContain("<img");
@@ -75,3 +79,3 @@ describe("HomeScene", () => {
     );
-    expect(html).toContain("aspect-[390/340]");
+    expect(html).toContain("aspect-[390/244]");
     expect(html).not.toContain("<img");
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 5343ac7..d69e2a4 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -343,5 +343,6 @@ describe("HomeScreen with logs", () => {
     // On paper the scene is hidden, so the column and the header drop the
-    // offsets that lay them over it (spec R108).
+    // offsets that lay them over it (spec R108). Spec lần 2 R22: the column
+    // starts at 75% of the scene's height, 0.25 × 244/390 of its width.
     expect(html).toContain(
-      '<div class="relative -mt-[calc((100%+32px)*0.157)] flex flex-col gap-3.5 print:mt-0">',
+      '<div class="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-3.5 print:mt-0">',
     );
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: năm dòng × đúng năm tên ở dưới, Test Files 2 failed (2), Tests 5 failed | 23 passed (28). Commit 77d1fb3.

Run: `bunx vitest run components/home/homescene.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` (bốn của `homescene.test.tsx`: "is a decorative block of the scene's shape …", "draws the picture with an empty alt, its size, …", "keeps the block, without a picture, …", "draws no picture while the logs load"; một của `homescreen.test.tsx`: "stacks the blocks 14 px apart, in the spec's order"), `Test Files  2 failed (2)`, `Tests  5 failed | 23 passed (28)`.

```bash
git add components/home/homescene.test.tsx components/home/homescreen.test.tsx
git commit -m "test(home): the scene block is 390 by 244 and the card starts at 75%" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Đổi khung tranh, mặt nạ và lề (patch 4)**

Kết quả khi thực thi: patch 4 áp sạch (2 tệp).

`HomeSceneView`: khối tranh thành `aspect-[390/244]`, ảnh `height={244}`, mặt nạ mờ từ 75% (một phần tư đáy tranh, chỗ thẻ trạng thái đè lên). `HomeFrame`: lề trên của cột thành `-mt-[calc((100%+32px)*0.156)]`. Không đổi: `sceneBarColor`, `IntersectionObserver` với ngưỡng 0,5 và mọi thứ khác của `HomeScene` (R32).

```diff
diff --git a/components/home/HomeFrame.tsx b/components/home/HomeFrame.tsx
index 260eb2d..2cfb4e0 100644
--- a/components/home/HomeFrame.tsx
+++ b/components/home/HomeFrame.tsx
@@ -4,7 +4,7 @@ import type { ReactNode } from "react";
 // first and reaches the top of the screen; the header lies over its top; the
-// column carries the 14 px gap and its first block starts at 82% of the
-// scene's height (the scene is 32 px wider than the column and 340/390 as
-// tall as wide, so 18% of its height is 15.7% of its width). On paper the
-// scene is not there (spec R108), so the header and the column go back into
-// the normal flow.
+// column carries the 14 px gap and its first block starts at 75% of the
+// scene's height (spec 2026-12-24 lần 2, R22: the scene is 32 px wider than
+// the column and 244/390 as tall as wide, so 25% of its height is 15.6% of
+// its width). On paper the scene is not there (spec R108), so the header and
+// the column go back into the normal flow.
 export function HomeFrame({
@@ -22,3 +22,3 @@ export function HomeFrame({
       <div className="absolute inset-x-4 top-4 z-10 print:static">{header}</div>
-      <div className="relative -mt-[calc((100%+32px)*0.157)] flex flex-col gap-3.5 print:mt-0">
+      <div className="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-3.5 print:mt-0">
         {children}
diff --git a/components/home/HomeScene.tsx b/components/home/HomeScene.tsx
index e6bc464..a2e1695 100644
--- a/components/home/HomeScene.tsx
+++ b/components/home/HomeScene.tsx
@@ -14,6 +14,7 @@ import {
 // Spec 2026-12-24 R17: the bottom of the scene melts into the page, whatever
-// the theme's page colour.
-const FADE = "linear-gradient(to bottom, black 82%, transparent 100%)";
+// the theme's page colour. Spec 2026-12-24 (lần 2) R21: the fade takes the
+// bottom quarter, where the status card lies over the scene.
+const FADE = "linear-gradient(to bottom, black 75%, transparent 100%)";
 
-// The block always keeps the scene's 390:340 shape, so nothing under it moves
+// The block always keeps the scene's 390:244 shape, so nothing under it moves
 // when the picture arrives, fails or changes. `src` null draws no picture.
@@ -33,3 +34,3 @@ export function HomeSceneView({
       aria-hidden="true"
-      className="pointer-events-none -mx-4 -mt-[calc(env(safe-area-inset-top)+16px)] aspect-[390/340] print:hidden"
+      className="pointer-events-none -mx-4 -mt-[calc(env(safe-area-inset-top)+16px)] aspect-[390/244] print:hidden"
     >
@@ -40,3 +41,3 @@ export function HomeSceneView({
           width={390}
-          height={340}
+          height={244}
           decoding="async"
```

- [x] **Step 4: Chạy để thấy test xanh, và kiểm R32**

Kết quả khi thực thi: Test Files 2 passed (2), Tests 28 passed (28), tsc sạch; `git diff --stat` không in gì; `lib/rules/art.test.ts`: Test Files 1 passed (1), Tests 17 passed (17). Commit 878efc9.

Run: `bunx vitest run components/home/homescene.test.tsx components/home/homescreen.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  2 passed (2)`, `Tests  28 passed (28)`, `tsc --noEmit` không in lỗi.

Run: `git diff --stat 549e215 HEAD -- lib/rules/art.ts lib/rules/art.test.ts lib/hooks sw | tail -1; bunx vitest run lib/rules/art.test.ts 2>&1 | grep -E "Test Files|^ +Tests "`
Expected: lệnh `git diff --stat` không in gì (luật màu thanh trạng thái, hook theme và danh sách precache của service worker không đổi: R32, R17); `Test Files  1 passed (1)`, `Tests  17 passed (17)`.

```bash
git add components/home/HomeFrame.tsx components/home/HomeScene.tsx
git commit -m "feat(home): the scene block is 390 by 244; the card starts at 75% of it" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

---

### Task 3: Màn đầu siết 24 px (spec R33, R27)

**Files:**

- Modify: `components/home/HomeFrame.tsx`, `components/home/StatusCard.tsx`, `components/home/TimerButtons.tsx`, `components/home/QuickLogGrid.tsx`, `components/home/HomeSkeleton.tsx`, `components/AuthGate.tsx`
- Test: `components/home/homescreen.test.tsx`, `components/home/statuscard.test.tsx`, `components/home/buttons.test.tsx`, `components/auth/gate.test.tsx`

**Interfaces:**

- Consumes: `HomeFrame` của Task 2.
- Produces: cột `gap-2.5` (10 px); thẻ trạng thái `gap-2.5` (thẻ đang chạy cao 199 px); hai hàng nút `gap-2` dưới tiêu đề và `gap-1` giữa ô và nhãn; `HomeSkeleton` với khối thẻ `h-[199px]`, khối ô `h-[78px]`; `GateLoading` `gap-2.5`.

- [x] **Step 1: Viết test (patch 5)**

Kết quả khi thực thi: patch 5 áp sạch (4 tệp).

Người dùng chọn mức siết này ngày 2026-12-24 (spec D41): app cài ra màn hình chính trên iPhone rộng 390/393 px mất chỗ cho thanh giờ và vạch Home, nên với khoảng cách cũ chữ nhãn hàng "Ghi nhanh" nằm dưới thanh tab. Test mới trong `buttons.test.tsx` ("the spacing of the two button rows") kiểm cả hai hàng nút; `homescreen.test.tsx` kiểm các khối chờ (`expectHomeShapes`: khối thẻ 199 px, 8 px dưới tiêu đề hàng, khối ô 78 px, các khối cách nhau 10 px) và lớp của cột; `statuscard.test.tsx` kiểm khoảng cách trong thẻ; `gate.test.tsx` kiểm màn chờ. Test "stacks the blocks 14 px apart, …" được đổi tên thành "… 10 px apart, …".

```diff
diff --git a/components/auth/gate.test.tsx b/components/auth/gate.test.tsx
index e50c3f1..764fcf1 100644
--- a/components/auth/gate.test.tsx
+++ b/components/auth/gate.test.tsx
@@ -9,3 +9,5 @@ describe("AuthGate states", () => {
     const html = renderToStaticMarkup(<GateLoading />);
-    expect(html).toMatch(/^<main aria-busy="true" class="[^"]*\bgap-3\.5\b/);
+    // Spec 2026-12-24 (lần 2) R33: the home page's 10 px gap.
+    expect(html).toMatch(/^<main aria-busy="true" class="[^"]*\bgap-2\.5\b/);
+    expect(html).not.toContain("gap-3.5");
     expect(html).not.toContain("gap-[18px]");
@@ -14,3 +16,3 @@ describe("AuthGate states", () => {
     expect(html.indexOf("h-11 w-48 rounded-full")).toBeLessThan(
-      html.indexOf("h-[180px] rounded-[32px]"),
+      html.indexOf("h-[199px] rounded-[32px]"),
     );
diff --git a/components/home/buttons.test.tsx b/components/home/buttons.test.tsx
index 43f9f72..375863b 100644
--- a/components/home/buttons.test.tsx
+++ b/components/home/buttons.test.tsx
@@ -74,2 +74,25 @@ describe("TimerButtons", () => {
 
+// Spec 2026-12-24 (lần 2) R33: both button rows of the home page are tighter,
+// so that the "Ghi nhanh" labels clear the tab bar of an installed iPhone.
+describe("the spacing of the two button rows", () => {
+  it("8 px from the title to the tiles, 4 px from a tile to its label", () => {
+    const rows = [
+      renderToStaticMarkup(
+        <TimerButtons running={[]} busy={false} onTimer={() => {}} />,
+      ),
+      renderToStaticMarkup(
+        <QuickLogGrid onInstant={() => {}} onMore={() => {}} />,
+      ),
+    ];
+    for (const html of rows) {
+      expect(html).toMatch(/^<section class="flex flex-col gap-2">/);
+      expect(
+        html.match(/<button[^>]*class="flex flex-col items-center gap-1 /g),
+      ).toHaveLength(5);
+      expect(html).not.toContain("gap-1.5");
+      expect(html).not.toContain("gap-2.5");
+    }
+  });
+});
+
 describe("TimerButtons next-side hint (spec 2026-11-17 §5.3)", () => {
@@ -215,3 +238,3 @@ describe("TimerButtons 'Ghi sau' button", () => {
     expect(html).toMatch(
-      /^<section class="flex flex-col gap-2\.5"><h2 class="[^"]*">Bấm giờ<\/h2><div class="grid grid-cols-5 gap-1">/,
+      /^<section class="flex flex-col gap-2"><h2 class="[^"]*">Bấm giờ<\/h2><div class="grid grid-cols-5 gap-1">/,
     );
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index d69e2a4..d421c13 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -240,12 +240,15 @@ beforeEach(() => {
 
-// The loading shapes follow the page of spec 2026-12-24 R26: the status card
-// 180, the main button 56, two rows of five 58 px tiles under a label, then
-// two sections with a 44 px title row each: three 96 px stat tiles, and four
-// list rows. 23 pulsing blocks in all.
+// The loading shapes follow the page of spec 2026-12-24 R26, at the sizes
+// of spec 2026-12-24 (lần 2) R27 and R33: the status card 199, the main
+// button 56, two rows of five 58 px tiles under a label (8 px under the
+// label, 78 px for a tile with its label), then two sections with a 44 px
+// title row each: three 96 px stat tiles, and four list rows. The blocks are
+// 10 px apart. 23 pulsing blocks in all.
 function expectHomeShapes(html: string) {
   expect(html).toContain(
-    '<div aria-busy="true" class="flex flex-col gap-3.5">',
+    '<div aria-busy="true" class="flex flex-col gap-2.5">',
   );
   expect(html).not.toContain("h-[300px]");
-  expect(html.match(/h-\[180px\] rounded-\[32px\]/g)).toHaveLength(1);
+  expect(html.match(/h-\[199px\] rounded-\[32px\]/g)).toHaveLength(1);
+  expect(html).not.toContain("h-[180px]");
   expect(html.match(/h-14 rounded-full/g)).toHaveLength(1);
@@ -255,2 +258,10 @@ function expectHomeShapes(html: string) {
   expect(html.match(/grid grid-cols-5 gap-1/g)).toHaveLength(2);
+  expect(
+    html.match(
+      /<div class="flex flex-col gap-2"><div[^>]*h-\[18px\][^>]*><\/div><div class="grid grid-cols-5 gap-1">/g,
+    ),
+  ).toHaveLength(2);
+  expect(
+    html.match(/<div class="flex h-\[78px\] justify-center">/g),
+  ).toHaveLength(10);
   expect(html).not.toContain("h-[92px]");
@@ -268,3 +279,3 @@ function expectHomeShapes(html: string) {
   expectInOrder(html, [
-    "h-[180px]",
+    "h-[199px]",
     "h-14 rounded-full",
@@ -334,3 +345,3 @@ describe("HomeScreen", () => {
 describe("HomeScreen with logs", () => {
-  it("stacks the blocks 14 px apart, in the spec's order", () => {
+  it("stacks the blocks 10 px apart, in the spec's order", () => {
     state.actionError = new Error("boom");
@@ -338,3 +349,4 @@ describe("HomeScreen with logs", () => {
     // Spec 2026-12-24 R19: the scene, the header over it, then the column,
-    // which carries the 14 px gap and starts over the bottom of the scene.
+    // which carries the gap (10 px: spec lần 2 R33) and starts over the
+    // bottom of the scene.
     expect(html).toContain(
@@ -346,3 +358,3 @@ describe("HomeScreen with logs", () => {
     expect(html).toContain(
-      '<div class="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-3.5 print:mt-0">',
+      '<div class="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-2.5 print:mt-0">',
     );
diff --git a/components/home/statuscard.test.tsx b/components/home/statuscard.test.tsx
index 8206e54..dec55f0 100644
--- a/components/home/statuscard.test.tsx
+++ b/components/home/statuscard.test.tsx
@@ -70,6 +70,6 @@ const classOf = (out: string, text: string) =>
 describe("StatusCardView", () => {
-  it("is a strong glass card with 32 px corners, 16 px padding and parts 12 px apart; no button in it", () => {
+  it("is a strong glass card with 32 px corners, 16 px padding and parts 10 px apart; no button in it", () => {
     const out = html(props(running({})));
     expect(out).toMatch(
-      /^<section class="glass-strong rounded-\[32px\] flex flex-col gap-3 p-4 /,
+      /^<section class="glass-strong rounded-\[32px\] flex flex-col gap-2\.5 p-4 /,
     );
```

- [x] **Step 2: Chạy để thấy test đỏ**

Kết quả khi thực thi: sáu dòng × đúng sáu tên ở dưới, Test Files 4 failed (4), Tests 6 failed | 48 passed (54). Commit 8a66aa3.

Run: `bunx vitest run components/home/homescreen.test.tsx components/home/statuscard.test.tsx components/home/buttons.test.tsx components/auth/gate.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: sáu dòng `×` ("8 px from the title to the tiles, 4 px from a tile to its label", "keeps the plain title without onLate", "is a strong glass card with 32 px corners, 16 px padding and parts 10 px apart; …", "loading draws the home page's shapes, not text", "while logs load: the scene's block without a picture, header, sync line, …", "stacks the blocks 10 px apart, in the spec's order"), `Test Files  4 failed (4)`, `Tests  6 failed | 48 passed (54)`.

```bash
git add components/auth/gate.test.tsx components/home/buttons.test.tsx components/home/homescreen.test.tsx components/home/statuscard.test.tsx
git commit -m "test(home): the first screen is 24 px tighter" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Siết khoảng cách (patch 6)**

Kết quả khi thực thi: patch 6 áp sạch (6 tệp).

Sáu tệp, chỉ đổi lớp khoảng cách: cột của `HomeFrame` `gap-3.5` → `gap-2.5` (14 → 10 px); thẻ trạng thái `gap-3` → `gap-2.5` (12 → 10 px, hai khoảng, nên thẻ thấp đi 4 px); `TimerButtons` và `QuickLogGrid`: `gap-2.5` → `gap-2` dưới tiêu đề (10 → 8 px) và `gap-1.5` → `gap-1` giữa ô và nhãn (6 → 4 px); `HomeSkeleton` theo đúng các số đó (khối thẻ 180 → 199 px, khối ô 80 → 78 px, 8 px dưới thanh tiêu đề của hai hàng nút); `GateLoading` `gap-3.5` → `gap-2.5`. Tổng cộng từ đầu cột tới nhãn hàng "Ghi nhanh": 3 × 4 + 4 + 2 × 2 + 2 × 2 = 24 px. Cỡ nút, cỡ chữ không đổi; mục "24 giờ qua", "Gần đây" và bảng nút cộng không đổi.

```diff
diff --git a/components/AuthGate.tsx b/components/AuthGate.tsx
index d5f3215..408604c 100644
--- a/components/AuthGate.tsx
+++ b/components/AuthGate.tsx
@@ -21,3 +21,3 @@ export type GateState = { session: Session | null; ctx: FamilyContext };
 // Spec §10: the gate waits with the home page's shapes under a header-sized
-// bar, with the home page's 14 px gap.
+// bar, with the home page's 10 px gap.
 export function GateLoading() {
@@ -26,3 +26,3 @@ export function GateLoading() {
       aria-busy="true"
-      className="mx-auto flex max-w-md flex-col gap-3.5 p-4"
+      className="mx-auto flex max-w-md flex-col gap-2.5 p-4"
     >
diff --git a/components/home/HomeFrame.tsx b/components/home/HomeFrame.tsx
index 2cfb4e0..f17ca23 100644
--- a/components/home/HomeFrame.tsx
+++ b/components/home/HomeFrame.tsx
@@ -4,7 +4,7 @@ import type { ReactNode } from "react";
 // first and reaches the top of the screen; the header lies over its top; the
-// column carries the 14 px gap and its first block starts at 75% of the
-// scene's height (spec 2026-12-24 lần 2, R22: the scene is 32 px wider than
-// the column and 244/390 as tall as wide, so 25% of its height is 15.6% of
-// its width). On paper the scene is not there (spec R108), so the header and
-// the column go back into the normal flow.
+// column carries the gap between the blocks (10 px: spec 2026-12-24 lần 2,
+// R33) and its first block starts at 75% of the scene's height (R22: the
+// scene is 32 px wider than the column and 244/390 as tall as wide, so 25%
+// of its height is 15.6% of its width). On paper the scene is not there
+// (spec R108), so the header and the column go back into the normal flow.
 export function HomeFrame({
@@ -22,3 +22,3 @@ export function HomeFrame({
       <div className="absolute inset-x-4 top-4 z-10 print:static">{header}</div>
-      <div className="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-3.5 print:mt-0">
+      <div className="relative -mt-[calc((100%+32px)*0.156)] flex flex-col gap-2.5 print:mt-0">
         {children}
diff --git a/components/home/HomeSkeleton.tsx b/components/home/HomeSkeleton.tsx
index a4af245..c141bd0 100644
--- a/components/home/HomeSkeleton.tsx
+++ b/components/home/HomeSkeleton.tsx
@@ -3,18 +3,19 @@ import { Skeleton } from "@/components/ui/Skeleton";
 // The loading shapes of the home page (spec 2026-12-24 R26), at its sizes so
-// little moves when the data lands: the status card, the main button, the
+// little moves when the data lands (spec 2026-12-24 lần 2, R27 and R33): the
+// status card (199 px, its height with a running timer), the main button, the
 // Bấm giờ and Ghi nhanh rows of five 58 px tiles under their labels, then
 // "24 giờ qua" and "Gần đây", each a 44 px title row over its stat tiles or
-// list rows.
+// list rows. The blocks are 10 px apart, like the page's.
 export function HomeSkeleton() {
   return (
-    <div aria-busy="true" className="flex flex-col gap-3.5">
-      <Skeleton className="h-[180px] rounded-[32px]" />
+    <div aria-busy="true" className="flex flex-col gap-2.5">
+      <Skeleton className="h-[199px] rounded-[32px]" />
       <Skeleton className="h-14 rounded-full" />
       {[0, 1].map((row) => (
-        <div key={row} className="flex flex-col gap-2.5">
+        <div key={row} className="flex flex-col gap-2">
           <Skeleton className="mx-1 h-[18px] w-24 rounded-full" />
           <div className="grid grid-cols-5 gap-1">
-            {/* 80 px: the tile, its gap and the one-line label under it. */}
+            {/* 78 px: the tile, its gap and the one-line label under it. */}
             {[0, 1, 2, 3, 4].map((i) => (
-              <div key={i} className="flex h-20 justify-center">
+              <div key={i} className="flex h-[78px] justify-center">
                 <Skeleton className="size-[58px] rounded-[20px]" />
diff --git a/components/home/QuickLogGrid.tsx b/components/home/QuickLogGrid.tsx
index 0d3e5f5..5a15bf6 100644
--- a/components/home/QuickLogGrid.tsx
+++ b/components/home/QuickLogGrid.tsx
@@ -15,3 +15,3 @@ const INSTANTS: { type: InstantType; label: string }[] = [
 const BUTTON =
-  "flex flex-col items-center gap-1.5 transition-transform duration-[120ms] active:scale-[0.97]";
+  "flex flex-col items-center gap-1 transition-transform duration-[120ms] active:scale-[0.97]";
 // Spec 2026-12-24 R10: 58 px tiles with 20 px corners.
@@ -31,3 +31,3 @@ export function QuickLogGrid({
   return (
-    <section className="flex flex-col gap-2.5">
+    <section className="flex flex-col gap-2">
       <h2 className={GROUP_LABEL}>Ghi nhanh</h2>
diff --git a/components/home/StatusCard.tsx b/components/home/StatusCard.tsx
index 5a9eacc..699d805 100644
--- a/components/home/StatusCard.tsx
+++ b/components/home/StatusCard.tsx
@@ -167,3 +167,3 @@ export function StatusCardView({
       className={cx(
-        "flex flex-col gap-3 p-4 shadow-[0_10px_40px_rgb(0_0_0/0.10)] in-data-[theme=dark]:shadow-[0_10px_40px_rgb(0_0_0/0.40)] in-data-[theme=night]:shadow-none",
+        "flex flex-col gap-2.5 p-4 shadow-[0_10px_40px_rgb(0_0_0/0.10)] in-data-[theme=dark]:shadow-[0_10px_40px_rgb(0_0_0/0.40)] in-data-[theme=night]:shadow-none",
         state.kind === "overdue" && "border-warn!",
diff --git a/components/home/TimerButtons.tsx b/components/home/TimerButtons.tsx
index 779fe3f..d9e684c 100644
--- a/components/home/TimerButtons.tsx
+++ b/components/home/TimerButtons.tsx
@@ -39,3 +39,3 @@ export function TimerButtons({
   return (
-    <section className="flex flex-col gap-2.5">
+    <section className="flex flex-col gap-2">
       {onLate ? (
@@ -63,3 +63,3 @@ export function TimerButtons({
               onClick={() => onTimer(action.button)}
-              className="flex flex-col items-center gap-1.5 transition-transform duration-[120ms] active:scale-[0.97] disabled:opacity-50"
+              className="flex flex-col items-center gap-1 transition-transform duration-[120ms] active:scale-[0.97] disabled:opacity-50"
             >
```

- [x] **Step 4: Chạy để thấy test xanh**

Kết quả khi thực thi: Test Files 4 passed (4), Tests 54 passed (54), tsc sạch. Commit 2f647ae.

Run: `bunx vitest run components/home/homescreen.test.tsx components/home/statuscard.test.tsx components/home/buttons.test.tsx components/auth/gate.test.tsx 2>&1 | grep -E "^ +×|Test Files|^ +Tests " && bun run typecheck`
Expected: `Test Files  4 passed (4)`, `Tests  54 passed (54)`, `tsc --noEmit` không in lỗi.

```bash
git add components/AuthGate.tsx components/home/HomeFrame.tsx components/home/HomeSkeleton.tsx components/home/QuickLogGrid.tsx components/home/StatusCard.tsx components/home/TimerButtons.tsx
git commit -m "feat(home): the first screen is 24 px tighter, for an installed iPhone" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm cuối plan C1**

Kết quả khi thực thi: không dòng × nào; Test Files 246 passed (246), Tests 2600 passed (2600); `6`; `git status` chỉ in dòng của file spec. Thêm ngoài plan: cả 62 tệp đã đổi so với `549e215` giống từng tệp với bản dựng thử của plan ở cùng chỗ (sau commit thứ sáu). Thực thi ngày 2026-12-25, người dùng bảo "Chạy plan C1"; chưa push, chưa đụng `main`.

Run: `bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "; git log --oneline 549e215..HEAD | wc -l; git status --short | grep -v "^??"`
Expected: không dòng `×` nào; `Test Files  246 passed (246)`, `Tests  2600 passed (2600)`; `6` (sáu commit trên `549e215`); lệnh `git status` cuối chỉ in dòng của file spec đang sửa (` M docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`), hoặc không in gì nếu spec đã được commit.

Sau plan này app dùng được: Hôm nay có tranh thấp, thẻ đè lên một phần tư đáy tranh, các khối sát nhau hơn; hai nút phụ dưới nút chính, dòng Vitamin D trong thẻ và viên chờ đồng bộ vẫn như cũ cho tới plan C2 và C3. Chưa nhìn trên trình duyệt ở plan này: việc đo và nhìn nằm ở plan C4. Không push (xem Ghi chú khi thực thi).
