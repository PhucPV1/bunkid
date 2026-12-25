# Kim Bun — UX lần 2, plan E4: kiểm cuối mốc E (kiểu, test, build, trang fixture, hỏi người dùng) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md` (bản sửa ngày 2026-12-25: R54, R55, R56, R61, D43–D45)

**Status:** approved 2026-12-25

**Goal:** Chứng minh mốc E chạy được như một khối trước khi nó lên `main`: kiểu sạch, mọi test xanh, `next build` thoát 0; luồng "Kiểm tra triệu chứng" đi được từ nhóm đầu tới kết quả trong một trình duyệt thật, bằng chính các nút của nó; ở 390×844 và 375×812, cả 7 theme, không chữ nào bị cắt hay tràn khỏi nút, không nút nào thấp hơn 44 px, không cuộn ngang; dòng cuối của mỗi bước không bị thanh đáy che, kể cả khi thanh đứng ở chỗ của app cài ra màn hình chính. Rồi dừng lại hỏi người dùng có gộp và push không.

**Architecture:** Không sửa mã của app. Một trang fixture tạm (`app/fixture-e/page.tsx`, không commit) vẽ `TriageScreen` thật cho một em bé giả 105 ngày tuổi, trong một `QueryClient` riêng đã có sẵn nhật ký giả (không đọc và không ghi máy chủ nào), dưới `ChromeVisibilityProvider` thật và một thanh tab hiện hay ẩn theo cờ đó như `ActionChrome` làm. Script thứ nhất đi hết luồng trong mọi khung cùng lúc bằng cách bấm nút thật, và ở mỗi điểm dừng đo trang bằng hình học của trình duyệt; script thứ hai đo bước đầu khi nhật ký có một lần đo nhiệt độ. Cỡ điện thoại lấy bằng các `iframe` cùng nguồn, nên đo được cả trong Chrome, vốn không thu cửa sổ xuống dưới 455 px.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), TanStack Query 5.105.0, Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan E1, E2, E3 (12 commit trên `main` @ `2f9daa5`). Baseline: `Test Files  252 passed (252)`, `Tests  2739 passed (2739)`.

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

- **Không có patch.** Plan này chỉ có lệnh kiểm, một trang fixture tạm và hai đoạn script đo. Lấy một khối mã ra khỏi file này bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell): `kb_block tsx 1` là trang fixture; `kb_block js 1` đi hết luồng và đo; `kb_block js 2` đo bước đầu khi nhật ký có nhiệt độ; `kb_block json 1` tới `kb_block json 5` là năm khối Expected, theo thứ tự trong file.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-e4.md
}
mkdir -p app/fixture-e && kb_block tsx 1 > app/fixture-e/page.tsx
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo đã áp đủ 12 patch của plan E1–E3 (lấy lại từ chính các tệp plan). Các số đo trình duyệt lấy bằng Claude in Chrome ngày 2026-12-25 (cửa sổ rộng 2845 px, cổng 3917 của bản sao, không có service worker và không có cache), với trang fixture và hai đoạn script của chính file này. Bước chưa chạy được thì ghi `Expected (not run here)`. Số lẻ có thể lệch vài phần mười nếu máy dùng phông khác.
- **Chạy script.** Hai đoạn `js` bắt đầu bằng `await (async () => {`: dán thẳng vào công cụ chạy JavaScript của trình duyệt (nó nhận `await` ở ngoài cùng). Nếu nạp bằng `eval` thì bỏ chữ `await` đầu và `await` kết quả trả về. Script thứ nhất mất chừng 6 giây cho mọi số khung (các khung được đi cùng lúc). Công cụ của Claude in Chrome cắt chuỗi trả về ở 1.000 ký tự: đặt tạm script và khối Expected vào một thư mục dưới `public/` (không commit) rồi so ngay trong trang, hoặc so từng khóa của kết quả.
- **Trình duyệt.** Theo luật của người dùng, dùng Claude in Chrome trước (thử lại một lần nếu lần đầu báo chưa nối); nếu vẫn không nối được thì hỏi người dùng trước khi dùng khung Browser của app. Trang fixture không cần đăng nhập. Phần "xem trang thật" của Step 6 thì cần phiên đã đăng nhập.
- **Next.js.** Trang fixture là một `page.tsx` có `"use client"` và một default export; nó đọc `window.location.search` trong `useEffect`, nên không cần ranh giới `Suspense`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng các khối mã. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại). Trang fixture cũng lấy bằng `kb_block`, không gõ lại.
- Bốn file plan E1–E4 (untracked) và bản sửa spec (` M`) chưa commit. Chỉ commit chúng khi người dùng đồng ý (Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần của T20 cho mốc E: các bước triệu chứng và kết quả đỏ ở 390×844 và 375×812, cả 7 theme, không có chữ bị cắt hay đè, không cuộn ngang; kiểm cuối mốc của §3.4 (`typecheck`, vitest, `build`) |
| Task 2 | Lời đồng ý của người dùng trước khi lên `main` (§3.4); chuẩn bị M7, M8 |
| Plan E1 | R54, R55, R82, R83; test T14 |
| Plan E2 | R61; các mảnh của màn (phần vẽ của R48–R53, R56, R57, R60) |
| Plan E3 | R47–R53, R56–R60, R62–R64, R81; test T15, T16 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4). R34–R43, R45, R46, R89; T11–T13 (plan D1–D4) |
| Không ở mốc E | R69–R78, R84, R85, R90; T17–T19, T21; phần "phiếu Ghi bù" của T20; M9: plan F. M1, M3–M6 do người dùng làm trên iPhone, và cùng M7, M8 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| T20: "chữ trên tranh đạt 4,5:1" | Không đo tương phản trên trình duyệt ở mốc này | Trang triệu chứng không có tranh. Hai cặp màu mới của mốc E (ô "có dấu hiệu", dòng đang chọn) có test ở cả 7 theme (`lib/ui/contrast.test.ts`, plan E2); các cặp còn lại (`on-accent` trên `accent`, `good-ink` trên `good-soft`, `danger-ink` trên `danger-soft`, `warn-ink` trên `warn-soft`, `on-danger` trên `danger-solid`) đã có test từ trước | theo spec |
| T20: đo ở 390×844 và 375×812 | Đo thêm ở 390×797 và 393×793 với các thanh đáy cách đáy 44 px (app cài ra màn hình chính trên iPhone 12–14 và 15–16, như R31 b của mốc C). Hai chiều cao đó là tính ra (màn hình trừ thanh giờ), và vị trí thanh là ép bằng CSS vì trình duyệt không đặt được `env(safe-area-inset-bottom)`; chưa đo trên điện thoại | Thanh đáy của một bước cao 122 px, cao hơn thanh tab; phải biết dòng cuối trang có bị che không trên máy của nhà (390/393 px, spec D41) | gap filled — assistant |
| §3.4: kiểm trình duyệt trên dữ liệu thật là chỉ xem | Phần "xem trang thật" của Step 6 ghi `Expected (not run here)`: bản sao dùng khóa Supabase giả nên không đăng nhập được. Phiên thực thi làm phần này nếu trình duyệt đã đăng nhập; nếu không thì ghi lại là chưa xem, và M7, M8 của người dùng là lần xem thật | Không có cách nào xem trang sau cổng đăng nhập trên bản sao | assistant |

## Contracts with Other Plans

**Consumes:** mọi thứ plan E1–E3 tạo ra: `TriageScreen`, và các chỗ bám để đo ghi ở plan E3 (thanh đáy `main .fixed.inset-x-4`, lưới ô `main .grid.grid-cols-3`, chip `main [role=group] > button`, dấu hiệu `main ul.glass > li > button`, thẻ nhiệt độ `main section.glass`, thẻ kết luận `[role=alert]`). Đã có trên `main`: `ChromeVisibilityProvider`, `useChromeHidden`, `TabBarView`, `logsKey`, `THEME_NAMES`, kiểu `Baby`, `LogRow`; khóa truy vấn của danh bạ khẩn cấp là `["emergency-contacts", familyId]` (`lib/data/emergency.ts`).

**Produces:**

- Các số đo của phần T20 thuộc mốc E, ghi trong file này.
- Câu trả lời của người dùng về việc gộp, ghi trong file này.
- Cho plan F: trang fixture này là mẫu cho trang fixture của phiếu Ghi bù (cùng cách dùng `iframe`, cùng cách giữ theme, cùng cách đi luồng bằng script).

---

### Task 1: Kiểm tự động và đo trên trang fixture (phần của T20; §3.4)

**Files:**

- Create rồi xóa, không commit: `app/fixture-e/page.tsx`

**Interfaces:**

- Consumes: mọi thứ plan E1–E3 tạo ra.
- Produces: các số đo của phần T20 thuộc mốc E.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `12`; tsc sạch; không dòng × nào; Test Files 252 passed (252), Tests 2739 passed (2739). Xem thêm ngoài plan: dòng Status của spec và của plan này đều bắt đầu bằng `**Status:** approved`.

Run: `git branch --show-current && git log --oneline 2f9daa5..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `12`; `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  252 passed (252)`, `Tests  2739 passed (2739)`. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Build, và những chỗ không được đổi**

Kết quả khi thực thi: lệnh đầu: `exit 0`; `1`; `0` (log build không có dòng error hay warn nào). Lệnh thứ hai: phần đầu không in gì; rồi ` 22 files changed, 3004 insertions(+), 1139 deletions(-)`.

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; grep -cE "○ /trieu-chung$" "${TMPDIR:-/tmp}/kb-build.log"; grep -ciE "error|warn" "${TMPDIR:-/tmp}/kb-build.log"`
Expected: `exit 0`; `1` (trang `/trieu-chung` vẫn là trang tĩnh, `○`); `0` (log build không có dòng error hay warn nào). (Trên bản sao, build được chạy với hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả đặt ngay trên dòng lệnh; trong repo thật các biến đó đã có sẵn.)

Run: `git diff --stat 2f9daa5..HEAD -- package.json bun.lock supabase sw public docs/blueprint/art-src lib/ui/tokens.ts app/globals.css next.config.ts | tail -1; git diff --shortstat 2f9daa5..HEAD`
Expected: lệnh đầu không in gì (không gói mới, không migration, service worker, tranh, token màu, CSS chung và cấu hình Next không đổi: §3.1, §3.2, §3.3); rồi ` 22 files changed, 3004 insertions(+), 1139 deletions(-)`.

- [x] **Step 2: Dựng trang fixture tạm**

Kết quả khi thực thi: `113`; tsc sạch. Trang lấy bằng `kb_block tsx 1`, không gõ lại. Thêm: hai script (`kb_block js 1`, `js 2`) và năm khối Expected (`kb_block json 1` tới `5`) đặt tạm ở `public/kb-e4/` (không commit) để so ngay trong trang.

Trang có ba kiểu xem, chọn bằng tham số `v` trên địa chỉ: `screen` (mặc định: `TriageScreen` thật, với khoảng trống 120 px dưới trang như cổng đăng nhập vẽ, và thanh tab thật hiện lại khi màn cho phép; `age=<ngày tuổi>` đổi tuổi của em bé giả, mặc định 105; `t=<°C>` đặt vào nhật ký giả một lần đo nhiệt độ cách đây một giờ; `theme` giữ một theme; `home=1` nâng các thanh đáy lên cách đáy 44 px, như trong app cài ra màn hình chính trên iPhone có tai thỏ); `frames` (các khung `iframe` chứa kiểu `screen`, mặc định 390×844 và 375×812, đổi bằng `sizes`); `themes` (bảy khung, mỗi khung một theme, mặc định 390×844, đổi bằng `size`). Kiểu `screen` ẩn thanh cuộn của khung, vì trình duyệt máy bàn lấy 15 px bề rộng của khung cho nó còn điện thoại thì không. Em bé, nhật ký và danh bạ đều là dữ liệu giả nằm trong `QueryClient` riêng của trang, đặt `enabled: false` cho mọi truy vấn: hai hook `useRecentLogs` và `useEmergencyContacts` của màn đọc đúng dữ liệu giả đó và không bao giờ gọi máy chủ, kể cả lần tự tải lại mỗi 30 giây của `useRecentLogs` (trong repo thật, lần tải đó sẽ hỏi Supabase thật và thay nhật ký giả bằng một danh sách rỗng). Màn triệu chứng không ghi gì.

`app/fixture-e/page.tsx` (lấy bằng `kb_block tsx 1`, xem Ghi chú khi thực thi):

```tsx
"use client";

// Temporary page for the visual check of milestone E. Never committed.
// ?v=screen (default): the real TriageScreen for a made-up baby, with the tab bar that comes back when the screen lets it
//   &age=<ngày tuổi> (default 105); &t=<°C> puts a temperature in the diary, an hour ago; &theme=<tên theme> holds a theme;
//   &home=1 lifts the bars to 44 px above the bottom, as in the app installed on a notched iPhone
// ?v=frames: two iframes of v=screen; &sizes=390x844,375x812 (default), and the parameters above
// ?v=themes: seven iframes of v=screen, one per theme; &size=390x844 (default), and the parameters above
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ChromeVisibilityProvider, useChromeHidden } from "@/components/actions/ChromeVisibility";
import { TabBarView } from "@/components/nav/TabBar";
import { TriageScreen } from "@/components/triage/TriageScreen";
import { logsKey } from "@/lib/data/logs";
import type { Baby, LogRow } from "@/lib/supabase/rows";
import { THEME_NAMES } from "@/lib/ui/tokens";

const noop = () => {};

// What ActionChrome does with the flag: no tab bar while the page hides it.
function Chrome() {
  return useChromeHidden() ? null : <TabBarView current="tools" onPlus={noop} />;
}

// A made-up baby and, with &t=, one temperature in the diary. The page's own
// QueryClient holds them and never fetches (`enabled: false`), so nothing is
// read from or written to a server.
function make(q: URLSearchParams) {
  const baby = {
    id: "00000000-0000-4000-8000-00000000000b",
    family_id: "00000000-0000-4000-8000-00000000000f",
    name: "Bun",
    dob: new Date(Date.now() - Number(q.get("age") ?? 105) * 86_400_000).toISOString().slice(0, 10),
  } as unknown as Baby;
  const at = new Date(Date.now() - 3_600_000).toISOString();
  const reading = { id: "00000000-0000-4000-8000-00000000000c", baby_id: baby.id, type: "temperature", started_at: at, ended_at: at, details: { celsius: Number(q.get("t")), method: "nach" }, note: null, created_by: "u", created_at: at, updated_at: at } as unknown as LogRow;
  const client = new QueryClient({ defaultOptions: { queries: { enabled: false } } });
  client.setQueryData(logsKey(baby.id), q.get("t") ? [reading] : []);
  client.setQueryData(["emergency-contacts", baby.family_id], []);
  return { baby, client };
}

// The page as AuthGate draws it: 120 px of room under it. A phone draws its
// scroll bar over the page; a desktop browser would take 15 px of the frame's
// width for it, so the frame hides it.
function Screen({ q }: { q: URLSearchParams }) {
  const [made] = useState(() => make(q));
  return (
    <QueryClientProvider client={made.client}>
      <ChromeVisibilityProvider>
        <style>{`html{scrollbar-width:none}${q.get("home") ? ".fixed.inset-x-4{bottom:44px!important}" : ""}`}</style>
        <div className="pb-[120px]">
          <TriageScreen baby={made.baby} />
        </div>
        <Chrome />
      </ChromeVisibilityProvider>
    </QueryClientProvider>
  );
}

// The parameters a frame hands on to the page it holds.
const inner = (q: URLSearchParams, theme: string | null) =>
  ["v=screen", ...(theme ? [`theme=${theme}`] : []), ...["age", "t", "home"].flatMap((key) => (q.get(key) ? [`${key}=${q.get(key)}`] : []))].join("&");

function Frames({ q }: { q: URLSearchParams }) {
  const sizes = (q.get("sizes") ?? "390x844,375x812").split(",").map((size) => size.split("x").map(Number));
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {sizes.map(([width, height]) => (
        <iframe key={`${width}x${height}`} id={`f-${width}x${height}`} title={`${width}x${height}`} src={`/fixture-e?${inner(q, q.get("theme"))}`} width={width} height={height} className="shrink-0 outline outline-line" />
      ))}
    </main>
  );
}

function Themes({ q }: { q: URLSearchParams }) {
  const [width, height] = (q.get("size") ?? "390x844").split("x").map(Number);
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {THEME_NAMES.map((theme) => (
        <iframe key={theme} id={`t-${theme}`} title={theme} src={`/fixture-e?${inner(q, theme)}`} width={width} height={height} className="shrink-0 outline outline-line" />
      ))}
    </main>
  );
}

export default function Page() {
  // Read in the browser only: no Suspense boundary needed for this page.
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const theme = params.get("theme");
    setQ(params);
    if (!theme) return;
    // The app puts Ban đêm back after 21:00; keep the asked theme on this page.
    const html = document.documentElement;
    const hold = () => {
      if (html.dataset.theme !== theme) html.dataset.theme = theme;
    };
    hold();
    const observer = new MutationObserver(hold);
    observer.observe(html, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  if (!q) return null;
  const view = q.get("v") ?? "screen";
  if (view === "frames") return <Frames q={q} />;
  if (view === "themes") return <Themes q={q} />;
  return <Screen q={q} />;
}
```

Run: `mkdir -p app/fixture-e && kb_block tsx 1 > app/fixture-e/page.tsx && wc -l < app/fixture-e/page.tsx && bun run typecheck`
Expected: `113` (số dòng của tệp vừa lấy ra), rồi `tsc --noEmit` không in lỗi.

- [x] **Step 3: Đi hết luồng và đo ở 390×844 và 375×812, 7 theme (T20; R47–R64)**

Kết quả khi thực thi: Claude in Chrome nối ngay lần đầu; dev server ở cổng 3000 (cửa sổ rộng 2845 px; trang không do service worker nào điều khiển, dù nguồn này còn một service worker đã đăng ký và hai cache từ trước). Hai khung đúng 390×844 và 375×812, theme lavender. `?v=frames&theme=lavender`: kết quả 11.012 ký tự, giống từng ký tự với khối Expected (0 chỗ lệch), chạy 5,8 giây. `?v=themes`: bảy khóa (`390x844 light`, `rose`, `peach`, `lavender`, `sea`, `dark`, `night`), giá trị của cả bảy giống giá trị của `390x844 lavender`. `?v=themes&size=375x812`: bảy khóa, cả bảy giống `375x812 lavender`. Script và khối Expected lấy bằng `kb_block`, so ngay trong trang.

Chạy `bun run dev`. Mở `http://localhost:3000/fixture-e?v=frames&theme=lavender` trong một cửa sổ rộng từ 860 px, rồi chạy đoạn dưới. Trong mỗi khung nó làm đúng một lượt, bằng cách bấm các nút thật của màn: đo bước Sốt; bật chip "Sốt hoặc sờ thấy nóng" rồi đo; bấm nút chính sang Hô hấp rồi đo; bấm nút chính sang Tiêu hóa, chọn dấu hiệu "Bé có dưới 4 tã ướt trong 24 giờ qua" rồi đo; bấm "Xem kết quả luôn" và đo kết quả đỏ; bấm "Trả lời nốt" (mở Da) rồi đo; bấm ô "Hành vi" rồi đo; bấm ô "Khác" (bước cuối) rồi đo; bấm nút chính ra kết quả, bấm "Sửa câu trả lời" và ghi lại bước vừa về; ra kết quả lần nữa, bấm "Làm lại", rồi bấm nút chính sáu lần mà không chọn gì và đo kết quả xanh; cuối cùng bấm "Làm lại", chọn mọi chip và mọi dấu hiệu của cả sáu nhóm, và đo bước Sốt lúc các ô và nút chữ dài nhất. Script không bấm liên kết `tel:115` nào.

```js
// Run on /fixture-e?v=frames or ?v=themes (any parameters). In every frame it
// walks the symptom check by pressing its real buttons, and at each stop
// measures the page with the browser's own geometry. With &home=1 in the
// address it reports only what that view is for: the room above the bars.
// The frames are walked side by side, so seven of them take as long as one.
await (async () => {
  const brief = new URLSearchParams(location.search).has("home");
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const walk = async (frame) => {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    for (let i = 0; i < 100 && !doc.querySelector("main .fixed.inset-x-4"); i += 1) await sleep(50);
    await sleep(300);
    const all = (selector, root = doc) => [...root.querySelectorAll(selector)];
    const box = (el) => el.getBoundingClientRect();
    // The box of an element's own text, and how many lines it takes.
    const text = (el) => {
      const range = doc.createRange();
      range.selectNodeContents(el);
      return range;
    };
    // Lines of words only: an icon beside the words is not a line.
    const lines = (el) => {
      const tops = new Set();
      const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const range = doc.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) tops.add(Math.round(r.top));
      }
      return tops.size;
    };
    // The text of `el` lies inside the padding box of `outer`.
    const inside = (el, outer = el) => {
      const t = text(el).getBoundingClientRect();
      const style = win.getComputedStyle(outer);
      const o = box(outer);
      const left = o.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const right = o.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      return t.left >= left - 0.5 && t.right <= right + 0.5 && t.top >= o.top - 0.5 && t.bottom <= o.bottom + 0.5;
    };
    const press = async (el, wait = 120) => {
      el.click();
      await sleep(wait);
    };
    const bar = () => doc.querySelector("main .fixed.inset-x-4");
    const tiles = () => all("main .grid.grid-cols-3 > button");
    const chips = () => all("main [role=group] > button");
    const signs = () => all("main ul.glass > li > button");
    const tile = (label) => tiles().find((t) => t.textContent.startsWith(label));
    // What is wrong on the page as it stands; "ok" when nothing is.
    const faults = () => {
      const bad = [];
      // Anything that cuts off what it holds (a row that scrolls does not).
      for (const el of all("main *")) {
        const style = win.getComputedStyle(el);
        const clips = [style.overflowX, style.overflowY].some((value) => value === "hidden" || value === "clip");
        if (clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) bad.push(`CLIPPED ${el.textContent.slice(0, 20)}`);
      }
      // A button or link under 44 px, or whose words leave it.
      for (const el of all("main button, main a")) {
        const b = box(el);
        if (b.height < 43.5) bad.push(`LOW ${r1(b.height)} ${el.textContent.slice(0, 20)}`);
        if (!inside(el)) bad.push(`TEXT OUTSIDE ${el.textContent.slice(0, 20)}`);
      }
      if (doc.documentElement.scrollWidth > win.innerWidth) bad.push("SIDEWAYS SCROLL");
      return bad.length ? bad.join("; ") : "ok";
    };
    // One step, as drawn.
    const step = () => {
      const h1 = doc.querySelector("h1");
      const h2 = doc.querySelector("main h2");
      const card = doc.querySelector("main section.glass");
      const b = bar();
      const [main, skip] = all("button", b);
      const rows = signs().map((s) => box(s).height);
      const row = {
        head: `${doc.querySelector("header a, header button").textContent} / ${h1.textContent} ${win.getComputedStyle(h1).fontSize}, ${lines(h1)} line / ${h2.textContent} ${win.getComputedStyle(h2).fontSize} / ${h2.nextElementSibling.textContent}`,
        tiles: tiles()
          .map((t) => `${t.querySelector("svg") ? "✓ " : ""}${t.textContent}${t.getAttribute("aria-current") ? "*" : ""} ${r1(box(t).width)}x${r1(box(t).height)}${lines(t) > 1 ? " WRAPS" : ""}`)
          .join(" | "),
        chips: `${chips().length} chips on ${new Set(chips().map((c) => Math.round(box(c).top))).size} rows, ${chips().filter((c) => lines(c) > 1).length} of two lines, picked: ${chips().filter((c) => c.getAttribute("aria-pressed") === "true").map((c) => c.textContent).join(", ") || "none"}`,
        signs: `${rows.length} signs, ${r1(Math.min(...rows))} to ${r1(Math.max(...rows))} high, picked ${signs().filter((s) => s.getAttribute("aria-pressed") === "true").length}`,
        bar: `${r1(box(b).width)}x${r1(box(b).height)}, 115 ${r1(box(b.querySelector("a")).width)}x${r1(box(b.querySelector("a")).height)}, [${main.textContent}] ${r1(box(main).width)}x${r1(box(main).height)} ${lines(main)} line${skip ? `, [${skip.textContent}]${skip.getAttribute("aria-disabled") ? " locked" : ""} ${r1(box(skip).width)}x${r1(box(skip).height)}` : ", no text button"}`,
        faults: faults(),
      };
      if (card) {
        const label = card.querySelector("label span");
        const input = card.querySelector("input");
        row.card = `${r1(box(card).width)}x${r1(box(card).height)}, label ${lines(label)} line, field ${r1(box(input).width)}x${r1(box(input).height)} "${input.value}", lines: ${all("p", card).map((p) => `${p.textContent.slice(0, 18)}… ${lines(p)}`).join(" + ") || "none"}`;
      }
      // At the very end of the page: how far the last line stays above the bar.
      win.scrollTo(0, doc.documentElement.scrollHeight);
      const last = all("main > p").pop();
      row.end = `page ${doc.documentElement.scrollHeight} high; at its end "${last.textContent.slice(0, 20)}…" ends ${r1(box(bar()).top - box(last).bottom)} above the bar`;
      win.scrollTo(0, 0);
      return brief ? `${row.end.split("ends ")[1]} (${r1(box(b).height)} high), ${row.faults}` : row;
    };
    const result = () => {
      const card = doc.querySelector("[role=alert]");
      const h1 = doc.querySelector("h1");
      const call = card.querySelector('a[href="tel:115"]');
      const rest = card.querySelector("button");
      const fixed = bar();
      const row = {
        head: `${doc.querySelector("header a, header button").textContent} (${doc.querySelector("header a, header button").tagName.toLowerCase()}) / ${h1.textContent}, ${lines(h1)} line`,
        card: `${r1(box(card).width)}x${r1(box(card).height)}: ${all(":scope > p, :scope > div > p, :scope > ul > li", card).map((p) => `${p.textContent.slice(0, 24)}… ${lines(p)}`).join(" + ")}`,
        buttons: `${rest ? `[${rest.textContent}] ${r1(box(rest).width)}x${r1(box(rest).height)}` : "no Trả lời nốt"}, ${call ? `[${call.textContent}] ${r1(box(call).width)}x${r1(box(call).height)}` : "no 115 in the card"}`,
        bar: fixed ? `${fixed.tagName.toLowerCase()} ${r1(box(fixed).width)}x${r1(box(fixed).height)} [${fixed.textContent.slice(0, 20)}]` : "none",
        tel: all('a[href="tel:115"]').length,
        faults: faults(),
      };
      win.scrollTo(0, doc.documentElement.scrollHeight);
      const again = all("main button").pop();
      const low = doc.querySelector(".fixed.inset-x-4");
      row.end = `page ${doc.documentElement.scrollHeight} high; at its end [${again.textContent}] ends ${r1(box(low).top - box(again).bottom)} above the ${low.tagName === "NAV" ? "tab bar" : "bar"}`;
      win.scrollTo(0, 0);
      return brief ? `${row.end.split("ends ")[1]} (${r1(box(low).height)} high), ${row.faults}` : row;
    };
    const stops = {};
    stops["1 Sốt"] = step();
    await press(chips()[0]);
    stops["1 Sốt, chip on"] = step();
    await press(all("button", bar())[0]);
    stops["2 Hô hấp"] = step();
    await press(all("button", bar())[0]);
    await press(signs().find((s) => s.textContent.startsWith("Bé có dưới 4 tã ướt")));
    stops["3 Tiêu hóa, one sign"] = step();
    await press(all("button", bar())[1]);
    stops["result, red"] = result();
    await press(doc.querySelector("[role=alert] button"));
    stops["4 Da"] = step();
    await press(tile("Hành vi"));
    stops["5 Hành vi"] = step();
    await press(tile("Khác"));
    stops["6 Khác"] = step();
    // Green, by way of Sửa câu trả lời and Làm lại.
    await press(all("button", bar())[0]);
    await press(doc.querySelector("header button"));
    stops["back from the result"] = `${doc.querySelector("main h2").textContent} / ${doc.querySelector("main h2").nextElementSibling.textContent} / ${tiles().map((t) => `${t.querySelector("svg") ? "✓ " : ""}${t.textContent}`).join(" | ")}`;
    await press(all("button", bar())[0]);
    await press(all("main button").pop());
    for (let i = 0; i < 6; i += 1) await press(all("button", bar())[0]);
    stops["result, green"] = result();
    // The widest the tiles and the text button can get: after Làm lại, every
    // chip and every sign of every group picked, seen from the first step.
    await press(all("main button").pop());
    for (const label of ["Hô hấp", "Tiêu hóa", "Da", "Hành vi", "Khác", "Sốt"]) {
      await press(tile(label));
      for (const el of [...chips(), ...signs()]) if (el.getAttribute("aria-pressed") === "false") await press(el, 40);
    }
    await sleep(120);
    stops["everything picked"] = step();
    return [`${win.innerWidth}x${win.innerHeight} ${doc.documentElement.dataset.theme}`, stops];
  };
  const rows = await Promise.all([...document.querySelectorAll("iframe")].map(walk));
  return JSON.stringify(Object.fromEntries(rows), null, 1);
})()
```

Expected:

```json
{
 "390x844 lavender": {
  "1 Sốt": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Sốt 17px / Nhóm 1 trên 6",
   "tiles": "Sốt* 114x44 | Hô hấp 114x44 | Tiêu hóa 114x44 | Da 114x44 | Hành vi 114x44 | Khác 114x44",
   "chips": "1 chips on 1 rows, 0 of two lines, picked: none",
   "signs": "3 signs, 58 to 78 high, picked 0",
   "bar": "358x122, 115 50x50, [Không có, sang Hô hấp] 280x50 1 line, [Xem kết quả luôn] locked 340x44",
   "faults": "ok",
   "card": "358x132, label 1 line, field 124x44 \"\", lines: none",
   "end": "page 844 high; at its end \"Thông tin tham khảo,…\" ends 36.5 above the bar"
  },
  "1 Sốt, chip on": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Sốt 17px / Nhóm 1 trên 6",
   "tiles": "Sốt* 114x44 | Hô hấp 114x44 | Tiêu hóa 114x44 | Da 114x44 | Hành vi 114x44 | Khác 114x44",
   "chips": "1 chips on 1 rows, 0 of two lines, picked: ✓ Sốt hoặc sờ thấy nóng",
   "signs": "3 signs, 58 to 78 high, picked 0",
   "bar": "358x122, 115 50x50, [Tiếp: Hô hấp] 280x50 1 line, [Xem kết quả luôn · đã chọn 1] 340x44",
   "faults": "ok",
   "card": "358x194, label 1 line, field 124x44 \"\", lines: Bé đang sốt mà chư… 2",
   "end": "page 897 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "2 Hô hấp": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Hô hấp 17px / Nhóm 2 trên 6",
   "tiles": "Sốt · 1 114x44 | Hô hấp* 114x44 | Tiêu hóa 114x44 | Da 114x44 | Hành vi 114x44 | Khác 114x44",
   "chips": "4 chips on 3 rows, 0 of two lines, picked: none",
   "signs": "6 signs, 58 to 78 high, picked 0",
   "bar": "358x122, 115 50x50, [Không có, sang Tiêu hóa] 280x50 1 line, [Xem kết quả luôn · đã chọn 1] 340x44",
   "faults": "ok",
   "end": "page 1088 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "3 Tiêu hóa, one sign": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Tiêu hóa 17px / Nhóm 3 trên 6",
   "tiles": "Sốt · 1 114x44 | ✓ Hô hấp 114x44 | Tiêu hóa* 114x44 | Da 114x44 | Hành vi 114x44 | Khác 114x44",
   "chips": "5 chips on 4 rows, 0 of two lines, picked: none",
   "signs": "10 signs, 58 to 78 high, picked 1",
   "bar": "358x122, 115 50x50, [Tiếp: Da] 280x50 1 line, [Xem kết quả luôn · đã chọn 2] 340x44",
   "faults": "ok",
   "end": "page 1454 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "result, red": {
   "head": "Sửa câu trả lời (button) / Kiểm tra triệu chứng, 1 line",
   "card": "358x298: Đi cấp cứu ngay… 1 + Chưa hỏi: Da, Hành vi, K… 1 + Bé có dưới 4 tã ướt tron… 1 + Bé đang sốt mà chưa có s… 2",
   "buttons": "[Trả lời nốt] 105x44, [Gọi cấp cứu 115] 326x64",
   "bar": "div 358x70 [Gọi cấp cứu 115]",
   "tel": 3,
   "faults": "ok",
   "end": "page 2725 high; at its end [Làm lại] ends 40 above the bar"
  },
  "4 Da": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Da 17px / Nhóm 4 trên 6",
   "tiles": "Sốt · 1 114x44 | ✓ Hô hấp 114x44 | Tiêu hóa · 1 114x44 | Da* 114x44 | Hành vi 114x44 | Khác 114x44",
   "chips": "6 chips on 6 rows, 1 of two lines, picked: none",
   "signs": "3 signs, 78 to 100 high, picked 0",
   "bar": "358x122, 115 50x50, [Không có, sang Hành vi] 280x50 1 line, [Xem kết quả luôn · đã chọn 2] 340x44",
   "faults": "ok",
   "end": "page 1072 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "5 Hành vi": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Hành vi, ăn bú 17px / Nhóm 5 trên 6",
   "tiles": "Sốt · 1 114x44 | ✓ Hô hấp 114x44 | Tiêu hóa · 1 114x44 | Da 114x44 | Hành vi* 114x44 | Khác 114x44",
   "chips": "3 chips on 3 rows, 1 of two lines, picked: none",
   "signs": "6 signs, 58 to 78 high, picked 0",
   "bar": "358x122, 115 50x50, [Không có, sang Khác] 280x50 1 line, [Xem kết quả luôn · đã chọn 2] 340x44",
   "faults": "ok",
   "end": "page 1091 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "6 Khác": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Khác 17px / Nhóm 6 trên 6",
   "tiles": "Sốt · 1 114x44 | ✓ Hô hấp 114x44 | Tiêu hóa · 1 114x44 | Da 114x44 | Hành vi 114x44 | Khác* 114x44",
   "chips": "4 chips on 4 rows, 1 of two lines, picked: none",
   "signs": "3 signs, 58 to 78 high, picked 0",
   "bar": "358x68, 115 50x50, [Không có, xem kết quả] 280x50 1 line, no text button",
   "faults": "ok",
   "end": "page 906 high; at its end \"Thông tin tham khảo,…\" ends 82 above the bar"
  },
  "back from the result": "Khác / Nhóm 6 trên 6 / Sốt · 1 | ✓ Hô hấp | Tiêu hóa · 1 | Da | Hành vi | Khác",
  "result, green": {
   "head": "Sửa câu trả lời (button) / Kiểm tra triệu chứng, 1 line",
   "card": "358x58: Theo dõi tại nhà… 1",
   "buttons": "no Trả lời nốt, no 115 in the card",
   "bar": "none",
   "tel": 1,
   "faults": "ok",
   "end": "page 1218 high; at its end [Làm lại] ends 48 above the tab bar"
  },
  "everything picked": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Sốt 17px / Nhóm 1 trên 6",
   "tiles": "Sốt* 114x44 | Hô hấp · 10 114x44 | Tiêu hóa · 15 114x44 | Da · 9 114x44 | Hành vi · 9 114x44 | Khác · 7 114x44",
   "chips": "1 chips on 1 rows, 0 of two lines, picked: ✓ Sốt hoặc sờ thấy nóng",
   "signs": "3 signs, 58 to 78 high, picked 3",
   "bar": "358x122, 115 50x50, [Tiếp: Hô hấp] 280x50 1 line, [Xem kết quả luôn · đã chọn 54] 340x44",
   "faults": "ok",
   "card": "358x194, label 1 line, field 124x44 \"\", lines: Bé đang sốt mà chư… 2",
   "end": "page 897 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  }
 },
 "375x812 lavender": {
  "1 Sốt": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Sốt 17px / Nhóm 1 trên 6",
   "tiles": "Sốt* 109x44 | Hô hấp 109x44 | Tiêu hóa 109x44 | Da 109x44 | Hành vi 109x44 | Khác 109x44",
   "chips": "1 chips on 1 rows, 0 of two lines, picked: none",
   "signs": "3 signs, 58 to 78 high, picked 0",
   "bar": "343x122, 115 50x50, [Không có, sang Hô hấp] 265x50 1 line, [Xem kết quả luôn] locked 325x44",
   "faults": "ok",
   "card": "343x132, label 1 line, field 124x44 \"\", lines: none",
   "end": "page 835 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "1 Sốt, chip on": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Sốt 17px / Nhóm 1 trên 6",
   "tiles": "Sốt* 109x44 | Hô hấp 109x44 | Tiêu hóa 109x44 | Da 109x44 | Hành vi 109x44 | Khác 109x44",
   "chips": "1 chips on 1 rows, 0 of two lines, picked: ✓ Sốt hoặc sờ thấy nóng",
   "signs": "3 signs, 58 to 78 high, picked 0",
   "bar": "343x122, 115 50x50, [Tiếp: Hô hấp] 265x50 1 line, [Xem kết quả luôn · đã chọn 1] 325x44",
   "faults": "ok",
   "card": "343x194, label 1 line, field 124x44 \"\", lines: Bé đang sốt mà chư… 2",
   "end": "page 897 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "2 Hô hấp": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Hô hấp 17px / Nhóm 2 trên 6",
   "tiles": "Sốt · 1 109x44 | Hô hấp* 109x44 | Tiêu hóa 109x44 | Da 109x44 | Hành vi 109x44 | Khác 109x44",
   "chips": "4 chips on 3 rows, 0 of two lines, picked: none",
   "signs": "6 signs, 58 to 78 high, picked 0",
   "bar": "343x122, 115 50x50, [Không có, sang Tiêu hóa] 265x50 1 line, [Xem kết quả luôn · đã chọn 1] 325x44",
   "faults": "ok",
   "end": "page 1088 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "3 Tiêu hóa, one sign": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Tiêu hóa 17px / Nhóm 3 trên 6",
   "tiles": "Sốt · 1 109x44 | ✓ Hô hấp 109x44 | Tiêu hóa* 109x44 | Da 109x44 | Hành vi 109x44 | Khác 109x44",
   "chips": "5 chips on 4 rows, 0 of two lines, picked: none",
   "signs": "10 signs, 58 to 78 high, picked 1",
   "bar": "343x122, 115 50x50, [Tiếp: Da] 265x50 1 line, [Xem kết quả luôn · đã chọn 2] 325x44",
   "faults": "ok",
   "end": "page 1474 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "result, red": {
   "head": "Sửa câu trả lời (button) / Kiểm tra triệu chứng, 1 line",
   "card": "343x298: Đi cấp cứu ngay… 1 + Chưa hỏi: Da, Hành vi, K… 1 + Bé có dưới 4 tã ướt tron… 1 + Bé đang sốt mà chưa có s… 2",
   "buttons": "[Trả lời nốt] 105x44, [Gọi cấp cứu 115] 311x64",
   "bar": "div 343x70 [Gọi cấp cứu 115]",
   "tel": 3,
   "faults": "ok",
   "end": "page 2797 high; at its end [Làm lại] ends 40 above the bar"
  },
  "4 Da": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Da 17px / Nhóm 4 trên 6",
   "tiles": "Sốt · 1 109x44 | ✓ Hô hấp 109x44 | Tiêu hóa · 1 109x44 | Da* 109x44 | Hành vi 109x44 | Khác 109x44",
   "chips": "6 chips on 6 rows, 1 of two lines, picked: none",
   "signs": "3 signs, 78 to 100 high, picked 0",
   "bar": "343x122, 115 50x50, [Không có, sang Hành vi] 265x50 1 line, [Xem kết quả luôn · đã chọn 2] 325x44",
   "faults": "ok",
   "end": "page 1072 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "5 Hành vi": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Hành vi, ăn bú 17px / Nhóm 5 trên 6",
   "tiles": "Sốt · 1 109x44 | ✓ Hô hấp 109x44 | Tiêu hóa · 1 109x44 | Da 109x44 | Hành vi* 109x44 | Khác 109x44",
   "chips": "3 chips on 3 rows, 1 of two lines, picked: none",
   "signs": "6 signs, 58 to 78 high, picked 0",
   "bar": "343x122, 115 50x50, [Không có, sang Khác] 265x50 1 line, [Xem kết quả luôn · đã chọn 2] 325x44",
   "faults": "ok",
   "end": "page 1111 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  },
  "6 Khác": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Khác 17px / Nhóm 6 trên 6",
   "tiles": "Sốt · 1 109x44 | ✓ Hô hấp 109x44 | Tiêu hóa · 1 109x44 | Da 109x44 | Hành vi 109x44 | Khác* 109x44",
   "chips": "4 chips on 4 rows, 1 of two lines, picked: none",
   "signs": "3 signs, 58 to 78 high, picked 0",
   "bar": "343x68, 115 50x50, [Không có, xem kết quả] 265x50 1 line, no text button",
   "faults": "ok",
   "end": "page 926 high; at its end \"Thông tin tham khảo,…\" ends 82 above the bar"
  },
  "back from the result": "Khác / Nhóm 6 trên 6 / Sốt · 1 | ✓ Hô hấp | Tiêu hóa · 1 | Da | Hành vi | Khác",
  "result, green": {
   "head": "Sửa câu trả lời (button) / Kiểm tra triệu chứng, 1 line",
   "card": "343x58: Theo dõi tại nhà… 1",
   "buttons": "no Trả lời nốt, no 115 in the card",
   "bar": "none",
   "tel": 1,
   "faults": "ok",
   "end": "page 1266 high; at its end [Làm lại] ends 48 above the tab bar"
  },
  "everything picked": {
   "head": "Chăm sóc / Kiểm tra triệu chứng 30px, 1 line / Sốt 17px / Nhóm 1 trên 6",
   "tiles": "Sốt* 109x44 | Hô hấp · 10 109x44 | Tiêu hóa · 15 109x44 | Da · 9 109x44 | Hành vi · 9 109x44 | Khác · 7 109x44",
   "chips": "1 chips on 1 rows, 0 of two lines, picked: ✓ Sốt hoặc sờ thấy nóng",
   "signs": "3 signs, 58 to 78 high, picked 3",
   "bar": "343x122, 115 50x50, [Tiếp: Hô hấp] 265x50 1 line, [Xem kết quả luôn · đã chọn 54] 325x44",
   "faults": "ok",
   "card": "343x194, label 1 line, field 124x44 \"\", lines: Bé đang sốt mà chư… 2",
   "end": "page 897 high; at its end \"Thông tin tham khảo,…\" ends 28 above the bar"
  }
 }
}
```

Cách đọc. Mỗi khung một khóa, mỗi điểm dừng một mục. Ở một bước: `head` là nút quay lại / tiêu đề với cỡ chữ và số dòng / tên nhóm với cỡ chữ / "Nhóm i trên N"; `tiles` là sáu ô với chữ và cỡ của chúng (`*` là ô đang mở, `✓` là ô "không có gì"); `chips` và `signs` đếm chip và dấu hiệu của bước; `bar` là cỡ của thanh, của nút 115, rồi chữ và cỡ của nút chính và nút chữ; `card` (chỉ ở bước Sốt) là thẻ nhiệt độ; `end` là chiều cao trang và, khi đã cuộn tới cuối trang, dòng miễn trừ nằm trên mép thanh bao nhiêu px. **Điều phải đúng:** mọi `faults` là `ok` (không phần tử nào cắt mất nội dung, không nút hay liên kết nào thấp hơn 44 px, không chữ nào tràn khỏi nút của nó, không cuộn ngang); tiêu đề 30 px trên một dòng; mọi ô cao 44 px và không ô nào có chữ `WRAPS`; mọi dấu hiệu cao từ 58 px; nút 115 của thanh 50×50, nút chính cao 50 px trên một dòng, nút chữ cao 44 px; thanh hai hàng cao 122 px, thanh của bước cuối cao 68 px và ghi `no text button`; mọi con số của `end` là số dương.

Lượt đi cũng cho thấy luồng chạy đúng trong trình duyệt: ở "1 Sốt" nút chữ `locked` và nút chính ghi "Không có, sang Hô hấp"; bật chip thì thẻ có thêm dòng nhắc hai dòng, nút chính thành "Tiếp: Hô hấp" và nút chữ thành "Xem kết quả luôn · đã chọn 1" (R52, R56, R57); sang Hô hấp ô Sốt ghi "Sốt · 1"; ở Tiêu hóa ô Hô hấp thành "✓ Hô hấp"; kết quả đỏ có nút quay lại là `button` "Sửa câu trả lời", thẻ có dòng "Chưa hỏi: Da, Hành vi, Khác.", nút "Trả lời nốt" cao 44 px, nút "Gọi cấp cứu 115" cao 64 px trong thẻ, thanh đỏ cao 70 px, và ba liên kết `tel:115` (R60, R61, R62); "Trả lời nốt" mở "Da" là "Nhóm 4 trên 6" với ô Tiêu hóa ghi "Tiêu hóa · 1" (mọi câu trả lời còn nguyên); `back from the result` cho thấy "Sửa câu trả lời" về đúng bước Khác với các ô như trước; kết quả xanh sau "Làm lại" không có dòng "Chưa hỏi", không có nút 115 trong thẻ, không có thanh riêng (`none`), và `end` đo tới thanh tab đã hiện lại (R61, R62, R82); ở `everything picked` ô dài nhất là "Tiêu hóa · 15" và nút chữ ghi "· đã chọn 54", vẫn `ok` ở cả hai bề rộng.

Rồi mở `http://localhost:3000/fixture-e?v=themes` (bảy khung 390×844, mỗi khung một theme; cửa sổ hẹp thì các khung xuống hàng, script vẫn đo được) và chạy lại đúng đoạn trên; rồi `http://localhost:3000/fixture-e?v=themes&size=375x812`.

Expected: mỗi lần bảy khóa (`… light`, `rose`, `peach`, `lavender`, `sea`, `dark`, `night`); giá trị của cả bảy giống từng ký tự giá trị của `390x844 lavender` (lần đầu) và của `375x812 lavender` (lần hai) ở khối Expected trên: bố cục không phụ thuộc theme.

- [x] **Step 4: Dòng cuối trang và thanh đáy trong app cài ra màn hình chính**

Kết quả khi thực thi: hai khung đúng 390×797 và 393×793; hai khóa, mỗi khóa mười một mục; kết quả giống từng ký tự với khối Expected (0 chỗ lệch): mọi con số trước `above` là số dương, mọi mục kết thúc bằng `ok`.

Mở `http://localhost:3000/fixture-e?v=frames&sizes=390x797,393x793&home=1&theme=lavender` và chạy lại đoạn `js 1`. Với `home` trên địa chỉ, script chỉ báo điều kiểu xem này dùng để đo: ở cuối trang của mỗi điểm dừng, dòng cuối nằm trên mép thanh bao nhiêu px, chiều cao của thanh, và `faults`.

Expected:

```json
{
 "390x797 lavender": {
  "1 Sốt": "10 above the bar (122 high), ok",
  "1 Sốt, chip on": "10 above the bar (122 high), ok",
  "2 Hô hấp": "10 above the bar (122 high), ok",
  "3 Tiêu hóa, one sign": "10 above the bar (122 high), ok",
  "result, red": "22 above the bar (70 high), ok",
  "4 Da": "10 above the bar (122 high), ok",
  "5 Hành vi": "10 above the bar (122 high), ok",
  "6 Khác": "64 above the bar (68 high), ok",
  "back from the result": "Khác / Nhóm 6 trên 6 / Sốt · 1 | ✓ Hô hấp | Tiêu hóa · 1 | Da | Hành vi | Khác",
  "result, green": "30 above the tab bar (62 high), ok",
  "everything picked": "10 above the bar (122 high), ok"
 },
 "393x793 lavender": {
  "1 Sốt": "10 above the bar (122 high), ok",
  "1 Sốt, chip on": "10 above the bar (122 high), ok",
  "2 Hô hấp": "10 above the bar (122 high), ok",
  "3 Tiêu hóa, one sign": "10 above the bar (122 high), ok",
  "result, red": "22 above the bar (70 high), ok",
  "4 Da": "10 above the bar (122 high), ok",
  "5 Hành vi": "10 above the bar (122 high), ok",
  "6 Khác": "64 above the bar (68 high), ok",
  "back from the result": "Khác / Nhóm 6 trên 6 / Sốt · 1 | ✓ Hô hấp | Tiêu hóa · 1 | Da | Hành vi | Khác",
  "result, green": "30 above the tab bar (62 high), ok",
  "everything picked": "10 above the bar (122 high), ok"
 }
}
```

Cách đọc. Hai khung giả màn hình của app đã cài (iPhone 12–14: 390×797; iPhone 15–16: 393×793), với mọi thanh đáy bị ép lên cách đáy 44 px. **Điều phải đúng:** mọi con số trước chữ `above` là số dương, và mọi mục kết thúc bằng `ok`. Ở các bước có thanh hai hàng (122 px), dòng miễn trừ cách mép thanh 10 px; ở bước cuối 64 px; nút "Làm lại" của kết quả đỏ cách thanh đỏ 22 px, của kết quả xanh cách thanh tab 30 px. Hai chiều cao khung và vị trí 44 px là tính ra, chưa đo trên điện thoại (xem Spec Deviations).

- [x] **Step 5: Nhiệt độ lấy từ nhật ký (R50, R51, R54, R56, R57)**

Kết quả khi thực thi: ba lần chạy `js 2` (`t=38.5`, `t=36.9`, `t=35`), mỗi lần hai khóa `390x844` và `375x812`; cả ba kết quả giống từng ký tự với ba khối Expected (0 chỗ lệch); `outside` là `none` ở cả sáu khung.

Mở `http://localhost:3000/fixture-e?v=frames&t=38.5&theme=lavender` và chạy:

```js
// Run on /fixture-e?v=frames&t=38.5 (a fever in the diary, an hour ago), on
// ?v=frames&t=36.9 and on ?v=frames&t=35. Measures the first step as it opens.
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  for (const frame of document.querySelectorAll("iframe")) {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    for (let i = 0; i < 100 && !doc.querySelector("main .fixed.inset-x-4"); i += 1) await sleep(50);
    await sleep(300);
    const box = (el) => el.getBoundingClientRect();
    const card = doc.querySelector("main section.glass");
    const input = card.querySelector("input");
    const chip = card.querySelector("[role=group] > button");
    const [main, skip] = doc.querySelectorAll("main .fixed.inset-x-4 button");
    const tile = doc.querySelector("main .grid.grid-cols-3 > button");
    // Words that leave the card on either side.
    const wide = [...card.querySelectorAll("p, span, button")].filter((el) => box(el).right > box(card).right - 16 + 0.5 || box(el).left < box(card).left + 16 - 0.5);
    out[`${win.innerWidth}x${win.innerHeight}`] = {
      card: `${r1(box(card).width)}x${r1(box(card).height)}, field "${input.value}", lines: ${[...card.querySelectorAll("p")].map((p) => p.textContent).join(" + ") || "none"}`,
      chip: `[${chip.textContent}] pressed ${chip.getAttribute("aria-pressed")}, locked ${chip.getAttribute("aria-disabled") ?? "no"}`,
      tile: `${tile.textContent} ${tile.getAttribute("aria-current")}`,
      bar: `[${main.textContent}], [${skip.textContent}]${skip.getAttribute("aria-disabled") ? " locked" : ""}`,
      outside: wide.length ? wide.map((el) => el.textContent.slice(0, 20)).join("; ") : "none",
    };
  }
  return JSON.stringify(out, null, 1);
})()
```

Expected:

```json
{
 "390x844": {
  "card": "358x189, field \"38,5\", lines: Lấy từ nhật ký trong 6 giờ qua. + Bật theo nhiệt độ đã nhập.",
  "chip": "[✓ Sốt hoặc sờ thấy nóng] pressed true, locked true",
  "tile": "Sốt step",
  "bar": "[Tiếp: Hô hấp], [Xem kết quả luôn] locked",
  "outside": "none"
 },
 "375x812": {
  "card": "343x189, field \"38,5\", lines: Lấy từ nhật ký trong 6 giờ qua. + Bật theo nhiệt độ đã nhập.",
  "chip": "[✓ Sốt hoặc sờ thấy nóng] pressed true, locked true",
  "tile": "Sốt step",
  "bar": "[Tiếp: Hô hấp], [Xem kết quả luôn] locked",
  "outside": "none"
 }
}
```

Rồi mở `http://localhost:3000/fixture-e?v=frames&t=36.9&theme=lavender` và chạy lại đoạn `js 2`.

Expected:

```json
{
 "390x844": {
  "card": "358x161.5, field \"36,9\", lines: Lấy từ nhật ký trong 6 giờ qua.",
  "chip": "[Sốt hoặc sờ thấy nóng] pressed false, locked no",
  "tile": "Sốt step",
  "bar": "[Không có, sang Hô hấp], [Xem kết quả luôn] locked",
  "outside": "none"
 },
 "375x812": {
  "card": "343x161.5, field \"36,9\", lines: Lấy từ nhật ký trong 6 giờ qua.",
  "chip": "[Sốt hoặc sờ thấy nóng] pressed false, locked no",
  "tile": "Sốt step",
  "bar": "[Không có, sang Hô hấp], [Xem kết quả luôn] locked",
  "outside": "none"
 }
}
```

Rồi mở `http://localhost:3000/fixture-e?v=frames&t=35&theme=lavender` và chạy lại đoạn `js 2`.

Expected:

```json
{
 "390x844": {
  "card": "358x161.5, field \"35\", lines: Lấy từ nhật ký trong 6 giờ qua.",
  "chip": "[Sốt hoặc sờ thấy nóng] pressed false, locked no",
  "tile": "Sốt step",
  "bar": "[Tiếp: Hô hấp], [Xem kết quả luôn] locked",
  "outside": "none"
 },
 "375x812": {
  "card": "343x161.5, field \"35\", lines: Lấy từ nhật ký trong 6 giờ qua.",
  "chip": "[Sốt hoặc sờ thấy nóng] pressed false, locked no",
  "tile": "Sốt step",
  "bar": "[Tiếp: Hô hấp], [Xem kết quả luôn] locked",
  "outside": "none"
 }
}
```

Cách đọc. Với 38,5 °C trong nhật ký: ô điền sẵn "38,5", thẻ có dòng "Lấy từ nhật ký trong 6 giờ qua." và, dưới chip, dòng "Bật theo nhiệt độ đã nhập."; chip sốt đang bật và bị khóa; nút chính ghi "Tiếp: Hô hấp" (chip bị khóa được đếm, R54) nhưng nút chữ vẫn `locked` và không ghi số (số của nhật ký không phải câu trả lời, R56, R57). Với 36,9 °C: ô điền sẵn, chỉ có dòng nhật ký, chip không bật, nút chính ghi "Không có, sang Hô hấp", nút chữ `locked`. Với 35 °C: chip không bật, nhưng nút chính ghi "Tiếp: Hô hấp" (nhiệt độ dưới 35,5 °C là một dấu hiệu của nhóm Sốt, R54), nút chữ `locked` và không ghi số. `outside` phải là `none` ở cả sáu khung: không chữ nào của thẻ tràn ra ngoài.

- [x] **Step 6: Nhìn ở cỡ điện thoại, rồi xem trang thật**

Kết quả khi thực thi: phần fixture (Claude in Chrome, cổng 3000, đã xóa `nextjs-portal` trước khi chụp; bấm bằng script trong từng khung, không bấm `tel:115` nào): cả bảy hàng của bảng đầu đúng như cột "Phải thấy". Hàng một tới năm ở cả hai khung 390 và 375 px, theme Oải hương (bước Sốt lúc mở; bật chip thì chip nền đậm có ✓, dòng nhắc nền vàng nhạt, "Tiếp: Hô hấp", "Xem kết quả luôn · đã chọn 1"; hai lần bấm nút chính trang về đầu, ô "Sốt · 1", "✓ Hô hấp", "Tiêu hóa" đang mở, chip nằm ngay trên danh sách; dòng tã ướt đang chọn có nền nhấn nhạt, vòng tròn đặc có ✓, dòng phụ "Nhật ký chưa ghi tã nào trong 24 giờ qua." đọc rõ; kết quả đỏ có nút `button` "Sửa câu trả lời", thẻ hồng nhạt với "Chưa hỏi: Da, Hành vi, Khác.", "Trả lời nốt", câu nhắc đo, nút đỏ 115 trong thẻ, thanh đỏ ở đáy, không có thanh tab, ba liên kết `tel:115`). Hàng sáu ở cả hai khung (gõ 35 bằng script: nút chính thành "Tiếp: Hô hấp" ngay, sang Hô hấp ô Sốt ghi "Sốt · 1", không có ✓). Hàng bảy: bảy khung 390×844 cùng bố cục ở kết quả đỏ; ở Tối và Ban đêm thẻ kết luận đọc rõ, rồi bấm "Sửa câu trả lời" và xem bước Tiêu hóa (ô nhóm, chip đang chọn, dấu hiệu) ở hai theme đó, đọc rõ; ở Ban đêm nút 115 trong thẻ là đỏ sẫm gần màu thẻ như plan ghi. Phần "xem trang thật": ĐÃ XEM, Chrome đang đăng nhập app thật ở cổng 3000 (cửa sổ máy bàn, cột trang rộng 448 px, theme Tối; không phải cỡ điện thoại). Cả năm hàng đúng như cột "Phải thấy": vào từ tab "Chăm sóc" ra bước Sốt, nút quay lại "Chăm sóc", thanh tab ẩn, thanh đáy hai hàng cao 122 px (ô nhiệt độ để trống, không có dòng "Lấy từ nhật ký trong 6 giờ qua."); hai lần nút chính tới Tiêu hóa, chọn "Bé có dưới 4 tã ướt trong 24 giờ qua", "Xem kết quả luôn · đã chọn 1" ra kết quả có "Chưa hỏi: Da, Hành vi, Khác." và "Trả lời nốt"; "Sửa câu trả lời" về Tiêu hóa, dấu hiệu vẫn được chọn; chọn "Bé thở rên, hoặc có lúc ngừng thở" ở Hô hấp rồi xem kết quả: nút "Gọi cấp cứu 115" trong thẻ (cao 64 px) và trên thanh đỏ (cao 70 px), thanh tab ẩn; "Làm lại" về bước Sốt với mọi ô chưa hỏi, nút "Chăm sóc" về trang Chăm sóc, thanh tab hiện lại. Không bấm liên kết gọi nào, không bấm gì ở trang khác ngoài đường dẫn vào trang này. Bốn ảnh cho Task 2 nằm ở thư mục ghi chú của nhóm phiên: `moc-e4-1-buoc-sot-bat-chip-390-va-375.png`, `moc-e4-2-buoc-tieu-hoa-mot-dau-hieu-390-va-375.png`, `moc-e4-3-ket-qua-do-390-va-375.png`, `moc-e4-4-ket-qua-do-ban-dem-390.png`.

Trên trang fixture, vào `http://localhost:3000/fixture-e?v=frames&theme=lavender`. Xóa phần tử `nextjs-portal` (huy hiệu của Next dev) khỏi hai khung trước khi chụp, vì nó che góc trái của thanh đáy. Bấm bằng tay hoặc bằng script; không bấm liên kết `tel:115`.

| Làm | Phải thấy |
| --- | --- |
| Mở trang | Nút "Chăm sóc"; tiêu đề "Kiểm tra triệu chứng" một dòng; sáu ô nhóm hai hàng, ô "Sốt" nền màu nhấn; hàng "Sốt" với "Nhóm 1 trên 6" bên phải; thẻ kính có "Nhiệt độ vừa đo (°C)" và ô "Chưa đo" cùng hàng, dưới là chip "Sốt hoặc sờ thấy nóng"; ba dấu hiệu, mỗi dòng có vòng tròn rỗng bên trái; dòng miễn trừ; thanh đáy hai hàng: nút tròn đỏ có ống nghe, nút "Không có, sang Hô hấp" có mũi tên, và "Xem kết quả luôn" mờ |
| Bấm chip "Sốt hoặc sờ thấy nóng" | Chip thành nền đậm có dấu ✓; dưới chip có dòng nền vàng nhạt "Bé đang sốt mà chưa có số đo. Đo và nhập nhiệt độ để có kết quả đúng."; nút chính thành "Tiếp: Hô hấp"; nút chữ rõ lại và ghi "· đã chọn 1" |
| Bấm "Tiếp: Hô hấp", rồi "Không có, sang Tiêu hóa" | Trang về đầu mỗi lần; ô "Sốt · 1" nền nhấn nhạt, ô "Hô hấp" nền xanh nhạt có dấu ✓, ô "Tiêu hóa" nền màu nhấn; các chip của Tiêu hóa nằm ngay trên danh sách dấu hiệu |
| Chọn "Bé có dưới 4 tã ướt trong 24 giờ qua" | Dòng đó có nền nhấn nhạt, vòng tròn đặc có dấu ✓, dòng phụ "Nhật ký chưa ghi tã nào trong 24 giờ qua." đọc rõ |
| Bấm "Xem kết quả luôn · đã chọn 2" | Nút quay lại ghi "Sửa câu trả lời"; thẻ hồng nhạt "Đi cấp cứu ngay" với "Chưa hỏi: Da, Hành vi, Khác.", nút viền "Trả lời nốt", dấu hiệu đã chọn, câu nhắc đo nhiệt độ, và nút đỏ đặc "Gọi cấp cứu 115"; thanh đáy là một nút đỏ "Gọi cấp cứu 115"; không có thanh tab |
| Mở `?v=frames&theme=lavender` lại, gõ 35 vào ô nhiệt độ, bấm "Tiếp: Hô hấp" | Nút chính ở bước Sốt đã ghi "Tiếp: Hô hấp" ngay khi gõ; sang Hô hấp, ô Sốt ghi "Sốt · 1" (nền nhấn nhạt), không phải dấu ✓ |
| Mở `?v=themes`, đi cùng các bước tới kết quả đỏ | Bảy khung cùng bố cục; ở Tối và Ban đêm chữ của ô nhóm, chip, dấu hiệu và thẻ kết luận vẫn đọc rõ. Ở Ban đêm nút 115 trong thẻ là màu đỏ sẫm của theme đó, gần màu thẻ (người dùng đã xem và chọn giữ, D43) |

Đã thấy khi viết plan (Claude in Chrome, trang fixture trên bản sao, cổng 3917): năm dòng đầu ở theme Oải hương, cả hai khung; dòng thứ sáu ở khung 390 px; kết quả đỏ ở cả bảy theme (390×844); bước Tiêu hóa đã chọn một dấu hiệu ở bốn theme sáng (Trắng, Hồng dịu, Đào mơ, Oải hương); bước Sốt ở Biển sương, Tối và Ban đêm.

Rồi, nếu trình duyệt đang đăng nhập vào app thật ở `http://localhost:3000`, xem trang thật `/trieu-chung`. Trang này không ghi gì (nó chỉ đọc nhật ký và danh bạ khẩn cấp), nên được bấm ô nhóm, chip, dấu hiệu và các nút của thanh đáy. **Không bấm liên kết `tel:115` nào; ở các trang khác chỉ xem, không bấm Lưu, Dừng, Xóa, không bấm ô bấm giờ.**

| Làm | Phải thấy |
| --- | --- |
| Tab "Chăm sóc" → "Kiểm tra triệu chứng" | Bước Sốt; nút quay lại "Chăm sóc"; thanh tab ẩn, thanh đáy hai hàng thay chỗ nó. Nếu nhật ký thật có một lần đo nhiệt độ trong 6 giờ qua: ô điền sẵn số đó, có dòng "Lấy từ nhật ký trong 6 giờ qua." |
| Bấm nút chính hai lần để tới Tiêu hóa; chọn một dấu hiệu; bấm "Xem kết quả luôn · đã chọn …" | Kết quả có dòng "Chưa hỏi: Da, Hành vi, Khác." và nút "Trả lời nốt" (M7). (Nút chính ghi "Không có, sang …"; nếu nhật ký thật đang có một cơn sốt hoặc một nhiệt độ dưới 35,5 °C thì ở bước Sốt nó ghi "Tiếp: Hô hấp" và con số của nút chữ lớn hơn 1) |
| Bấm "Sửa câu trả lời" | Về bước Tiêu hóa, dấu hiệu vẫn được chọn (M7) |
| Chọn "Bé thở rên, hoặc có lúc ngừng thở" ở Hô hấp, rồi xem kết quả | Nút "Gọi cấp cứu 115" nằm trong thẻ kết luận và trên thanh đáy; thanh tab ẩn (M8). Không bấm gọi |
| Bấm "Làm lại", rồi nút quay lại "Chăm sóc" | Về bước Sốt với mọi ô chưa hỏi; rồi về trang Chăm sóc, thanh tab hiện lại |

Expected (not run here): cả năm dòng đúng như cột "Phải thấy". Chưa chạy khi viết plan vì bản sao không đăng nhập được. Nếu trình duyệt chưa đăng nhập thì ghi lại là chưa xem; đừng đăng nhập thay người dùng.

Chưa nhìn được trên trình duyệt khi viết plan, chỉ có test hoặc chỉ có fixture: trang thật sau cổng đăng nhập (năm dòng trên), với nhật ký thật và danh bạ thật; em bé ở tuổi khác 105 ngày (các test của `triageSteps` chạy nội dung thật ở 12 tuổi, trang fixture nhận `age=`); mở trang từ băng sốt của Hôm nay, từ một đợt ốm và từ Bệnh thường gặp (nút quay lại theo `tu` đã đo ở plan D4, màn mới nhận `back` y như trước); viên chờ đồng bộ đứng cạnh nút "Sửa câu trả lời" (có test ở plan E1); máy rộng dưới 375 px hoặc từ 414 px; iPhone thật, Safari, iOS 16.3; app cài ra màn hình chính (Step 4 là giả lập); bàn phím số của iPhone khi gõ nhiệt độ (bàn phím che nút là Non-Goal của spec); trình đọc màn hình (khi đổi bước, tiêu điểm ở lại nút chính và không có vùng thông báo nào đọc tên nhóm mới).

- [x] **Step 7: Dọn trang fixture**

Kết quả khi thực thi: dev server đã dừng (cổng 3000 trống), tab của Chrome đã đóng. Đã xóa `app/fixture-e`, `.next/dev/types` và thư mục tạm `public/kb-e4`; tsc sạch; `git status --short` chỉ còn bản sửa spec (` M`) và bốn file plan E1–E4 (`??`).

Dừng dev server, rồi:

Run: `rm -rf app/fixture-e .next/dev/types && bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status --short` chỉ còn bản sửa spec (` M docs/blueprint/specs/…`) và bốn file plan E1–E4 (`??`), nếu chúng chưa được commit. (Phải xóa `.next/dev/types`: sau khi dev server đã phục vụ trang fixture, thư mục sinh tự động đó còn trỏ tới trang vừa xóa và làm `tsc` lẫn `bun run build` báo lỗi. Nếu đã đặt tạm script vào một thư mục dưới `public/` thì xóa cả thư mục đó.)

---

### Task 2: Câu hỏi trước khi lên `main` (§3.4)

**Files:**

- Không sửa mã. Ghi kết quả vào bốn file plan bằng script.

**Interfaces:**

- Consumes: nhánh đã qua Task 1.
- Produces: câu trả lời của người dùng về việc gộp.

- [x] **Step 1: Dừng lại, hỏi người dùng**

Kết quả khi thực thi: ngày 2026-12-25 đã gửi người dùng bốn ảnh của Step 6 (bước Sốt đã bật chip; bước Tiêu hóa đã chọn một dấu hiệu; kết quả đỏ, mỗi ảnh hai khung 390 và 375 px; kết quả đỏ ở theme Ban đêm) và hỏi một lần hai câu của bước này, kèm M7, M8, năm chỗ khác các khung 4A, sáu điều (a)–(f), danh sách chưa nhìn được trên trình duyệt và kết quả của phần "xem trang thật" (đã xem, ở bề rộng máy bàn). Hai câu hỏi: "Có commit bốn file plan E1 tới E4 (đã ghi kết quả) và bản sửa spec vào nhánh feat/kim-bun-ux-lan-2 cùng lúc không?" và "Gộp nhánh feat/kim-bun-ux-lan-2 vào main và push ngay sau mốc E không?". Người dùng trả lời cùng ngày: "Gộp, push, kèm tài liệu" (đồng ý cả hai). Theo đó làm đúng ba việc: commit bốn file plan E1–E4 (đã ghi kết quả) và bản sửa spec vào nhánh `feat/kim-bun-ux-lan-2`; rồi đưa `main` lên đầu nhánh (`git fetch . HEAD:main`, fast-forward, không đổi nhánh đang mở) và push `main`. Hai việc sau làm ngay sau commit tài liệu này, nên kết quả của chúng (và trạng thái triển khai của Vercel) không ghi được vào chính commit này. M7 và M8 chờ người dùng trên iPhone sau khi triển khai; trang thật ở cỡ điện thoại, Safari và app cài ra màn hình chính vẫn chưa ai xem.

Không gộp, không push trước khi hỏi. Gửi người dùng bốn ảnh chụp của Step 6 (bước Sốt đã bật chip; bước Tiêu hóa đã chọn một dấu hiệu; kết quả đỏ; mỗi ảnh hai khung 390 và 375 px; và kết quả đỏ ở theme Ban đêm), rồi hỏi, một lần:

1. Gộp nhánh `feat/kim-bun-ux-lan-2` vào `main` và push (push là triển khai) ngay sau mốc E, hay đợi plan F.
2. Có commit bốn file plan E1–E4 (đã ghi kết quả) và bản sửa spec cùng lúc không.

Kèm theo, để họ biết trước khi trả lời:

- M7 và M8, hai bước họ sẽ làm trên iPhone sau khi triển khai (đóng hẳn app rồi mở lại một lần để nhận bản mới). M7: Kiểm tra triệu chứng: ở Hô hấp bấm "Không có, sang Tiêu hóa"; chọn một dấu hiệu ở Tiêu hóa; bấm "Xem kết quả luôn": kết quả có dòng "Chưa hỏi: …" và "Trả lời nốt"; "Sửa câu trả lời" giữ lựa chọn. M8: chọn một dấu hiệu đỏ (ví dụ "Bé thở rên, hoặc có lúc ngừng thở"): nút "Gọi cấp cứu 115" nằm ngay trong thẻ kết luận và trên thanh đáy; không bấm gọi.
- Chỗ màn khác các khung 4A của bản vẽ: chip đang chọn có nền đậm màu chữ với dấu ✓ (bản vẽ: nền màu nhấn), là kiểu chip chọn sẵn có của app; các khối cách nhau 18 px (bản vẽ: 14 px); danh sách dấu hiệu có dòng phụ về tã ướt và mỗi bước kết thúc bằng dòng miễn trừ (spec R53, R63; bản vẽ không vẽ); trang kết quả vẫn có tiêu đề "Kiểm tra triệu chứng" và danh sách phát hiện (khung "Kết quả đỏ" vẽ một câu "Vì bé…" và không có tiêu đề trang); nút "Trả lời nốt" là nút viền theo màu chữ của thẻ.
- Sáu điều thấy khi viết plan, chưa ai quyết khác đi: (a) khi ô nhiệt độ điền sẵn một cơn sốt (hoặc một nhiệt độ dưới 35,5 °C) từ nhật ký, ô nhóm ghi "Sốt · 1" nhưng kết quả vẫn ghi "Chưa hỏi: Sốt" nếu ba mẹ không bấm nút chính ở bước Sốt (spec R54 và R55 cùng đúng thì ra vậy); (b) plan đọc R55 là: tự gõ một nhiệt độ bất kỳ, kể cả 37 °C, thì nhóm Sốt tính là đã trả lời; (c) nhiệt độ dưới 35,5 °C chỉ làm đổi con số (ô "Sốt · 1", nút "Tiếp: …", "· đã chọn n"); ở bước Sốt không có dòng chữ nào nói vì sao; (d) nút quay lại ở mọi bước là nút về trang trước (spec R48), nên bấm nó ở bước 3 là rời trang và mất các câu trả lời (giữ câu trả lời sau khi rời trang là Non-Goal của spec); các bước chuyển qua lại bằng ô nhóm; (e) ô "có dấu hiệu" ở hai theme Hồng dịu và Đào mơ đạt tương phản 4,66:1 và 4,69:1, sát mức 4,5:1; (f) trình đọc màn hình không được báo khi đổi bước.
- Những gì chưa nhìn được trên trình duyệt (danh sách cuối Step 6), và kết quả của phần "xem trang thật" nếu đã làm.

Nếu họ đồng ý gộp: đưa `main` lên đầu nhánh mà không đổi nhánh đang mở (`git fetch . HEAD:main`, chỉ chạy được khi là fast-forward), rồi `git push origin main`; sau đó xem trạng thái triển khai của Vercel (`gh api repos/<chủ>/<repo>/commits/<sha>/status`). Nếu họ đồng ý commit tài liệu: commit bốn file plan và tệp spec vào nhánh trước khi đưa `main` lên, với thông điệp `docs: UX lần 2, plans E1 to E4 of milestone E with their check results`.

Expected: câu trả lời của người dùng được ghi lại vào file plan này (bằng script), và chỉ làm đúng những việc họ đồng ý.
