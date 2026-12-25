# Kim Bun — UX lần 2, plan D4: kiểm cuối mốc D (kiểu, test, build, trang fixture, hỏi người dùng) Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-ux-lan-2-design.md`

**Status:** approved 2026-12-25

**Goal:** Chứng minh mốc D chạy được như một khối trước khi nó lên `main`: kiểu sạch, mọi test xanh, `next build` chấp nhận các trang mới đọc địa chỉ; trang Chăm sóc và thanh tab không có chữ nào bị cắt, đè hay rớt dòng ở 375 và 390 px; nút quay lại đọc đúng `tu` trong một trình duyệt thật. Rồi dừng lại hỏi người dùng có gộp và push không.

**Architecture:** Không sửa mã của app. Một trang fixture tạm (`app/fixture-d/page.tsx`, không commit) vẽ trang Chăm sóc thật dưới thanh tab thật (có hoặc không có ô đồng hồ), các phần đầu trang của mốc D với viên chờ đồng bộ, và một phần đầu trang lấy nút quay lại qua `BackFromAddress` thật. Bốn đoạn script chạy trong trang đo bằng hình học của trình duyệt. Cỡ điện thoại lấy bằng các `iframe` cùng nguồn (390×844 và 375×812), nên đo được cả trong Chrome, vốn không thu cửa sổ xuống dưới 455 px.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4.3.3, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** làm tiếp trên `feat/kim-bun-ux-lan-2`, sau plan D1, D2, D3 (18 commit trên `main` @ `a6c3354`). Baseline: `Test Files  249 passed (249)`, `Tests  2667 passed (2667)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.7; chạy lần lượt trên cùng nhánh):

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A1, A2 | A (§5.1) | Thuốc hạ sốt nhận theo tên; hai lỗi của trang triệu chứng. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-a1.md`, `…-a2.md` |
| B | B (§5.2) | Đồng hồ đang chạy có chữ. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-b.md` |
| C1–C4 | C (§5.3) | Hôm nay gọn: tranh 390×244, nút chữ "Quên…", viên chờ đồng bộ vẽ nổi. Đã chạy, trên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-c1.md` tới `…-c4.md` |
| D1 | D (§5.4), tab và trang | Tab thứ tư thành "Chăm sóc"; trang Chăm sóc có "Khi bé ốm" và "Dỗ bé"; Lớn lên bỏ mục "Khi bé ốm". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d1.md` |
| D2 | D, nút quay lại | Hàm `backFor`; bảy trang đích đọc `tu`; tám trang dưới Chăm sóc quay về "Chăm sóc". | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d2.md` |
| D3 | D, liên kết và chữ | Mười liên kết mang `tu`; tên "Kiểm tra triệu chứng"; "đồng hồ", "mất mạng"; cân nặng bằng kg. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d3.md` |
| D4 | D, kiểm cuối | Kiểu, test, build; trang fixture; phần của T20; hỏi người dùng trước khi lên `main`. | `docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d4.md` |
| E, F | E, F | Kiểm tra triệu chứng từng bước; Ghi bù và hoàn tác; Bước 45. | chưa viết |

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

- **Không có patch.** Plan này chỉ có lệnh kiểm, một trang fixture tạm và bốn đoạn script đo. Lấy một khối mã ra khỏi file này bằng hàm dưới (dán cả hàm và lệnh vào cùng một lần gọi shell): `kb_block tsx 1` là trang fixture; `kb_block js 1` đo trang Chăm sóc, `kb_block js 2` đo thanh tab khi có đồng hồ, `kb_block js 3` đo phần đầu trang, `kb_block js 4` đọc nút quay lại.

```bash
kb_block() {
  awk -v lang="$1" -v n="$2" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f lang { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-ux-lan-2-d4.md
}
mkdir -p app/fixture-d && kb_block tsx 1 > app/fixture-d/page.tsx
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo đã áp đủ 18 patch của plan D1–D3 (lấy lại từ chính các tệp plan). Các số đo trình duyệt lấy bằng Claude in Chrome ngày 2026-12-25 (cửa sổ rộng 2845 px, cổng 3917 của bản sao, không có service worker và không có cache), với trang fixture và bốn đoạn script của chính file này. Bước chưa chạy được thì ghi `Expected (not run here)`. Số lẻ có thể lệch vài phần mười nếu máy dùng phông khác.
- **Chạy script.** Bốn đoạn `js` bắt đầu bằng `await (async () => {`: dán thẳng vào công cụ chạy JavaScript của trình duyệt (nó nhận `await` ở ngoài cùng). Nếu nạp bằng `eval` thì bỏ chữ `await` đầu và `await` kết quả trả về. Công cụ của Claude in Chrome cắt chuỗi trả về ở 1.000 ký tự: so từng khóa của kết quả, hoặc so ngay trong trang.
- **Trình duyệt.** Theo luật của người dùng, dùng Claude in Chrome trước (thử lại một lần nếu lần đầu báo chưa nối); nếu vẫn không nối được thì hỏi người dùng trước khi dùng khung Browser của app. Trang fixture không cần đăng nhập. Phần "xem trang thật" của Step 7 thì cần phiên đã đăng nhập: chỉ xem.
- **Next.js.** Trang fixture là một `page.tsx` có `"use client"` và một default export; nó đọc `window.location.search` trong `useEffect`, nên tự nó không cần ranh giới `Suspense`. Kiểu xem `back` của nó dùng `BackFromAddress` thật, thứ có `Suspense` bên trong.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng các khối mã. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại). Trang fixture cũng lấy bằng `kb_block`, không gõ lại.
- Bốn file plan D1–D4 chưa commit (`git status` thấy chúng là untracked). Chỉ commit chúng khi người dùng đồng ý (Task 2).
- **Không push, không đụng `main`** trước khi người dùng trả lời ở Task 2. `main` được triển khai tự động khi có push.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | Phần của T20 cho mốc D: trang Chăm sóc và thanh tab ở 390×844 và 375×812, cả 7 theme, không có chữ bị cắt, đè hay rớt dòng, không cuộn ngang; kiểm cuối mốc của §3.4 (`typecheck`, vitest, `build`) |
| Task 2 | Lời đồng ý của người dùng trước khi lên `main` (§3.4); chuẩn bị M6 |
| Plan D1 | R34, R35, R36, R37; phần `TABS`, `activeTab` của T11; phần `ToolsScreen`, `HealthScreen` của T12 |
| Plan D2 | R38, R40, R41, R89; phần `backFor` của T11 |
| Plan D3 | R39, R42, R43, R45, R46; test T12 (mười liên kết), T13 |
| Đã xong | R1–R8, R80; T1–T4 (plan A1, A2). R10–R16; T5, T6 (plan B). R17–R33, R86–R88; T7–T10; M2 (plan C1–C4) |
| Không ở mốc D | R47–R78, R81–R85, R90; T14–T19, T21; phần còn lại của T20 (ba bước triệu chứng, kết quả đỏ, phiếu Ghi bù); M7–M9: plan E, F. M1, M3, M4, M5 do người dùng làm trên iPhone, và cùng M6 được ghi vào Bước 45 (R90) ở plan cuối |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| T20: "chữ trên tranh đạt 4,5:1" | Không đo tương phản ở mốc này | Trang Chăm sóc không có tranh. Chữ của ô là `ink` và `muted` trên kính, hai cặp màu đã có test ở cả 7 theme (`lib/ui/contrast.test.ts`); thẻ Khẩn cấp không đổi | theo spec |
| §3.4: kiểm trình duyệt trên dữ liệu thật là chỉ xem | Phần "xem trang thật" của Step 7 ghi `Expected (not run here)`: bản sao dùng khóa Supabase giả nên không đăng nhập được. Phiên thực thi làm phần này nếu trình duyệt đã đăng nhập; nếu không thì ghi lại là chưa xem, và M6 của người dùng là lần xem thật | Không có cách nào xem trang sau cổng đăng nhập trên bản sao | assistant |
| T20 liệt kê "Hôm nay, Chăm sóc, ba bước triệu chứng, kết quả đỏ, phiếu thuốc, phiếu Ghi bù" | Mốc này đo trang Chăm sóc và thanh tab. Ba câu dài ra ở plan D3 ("Nhắc đồng hồ chạy quá lâu", "Đang có đồng hồ bú chạy", dòng "… · lúc sinh … kg" của thẻ bé trong Cài đặt) không được đo: chúng nằm trong các phần tử cho phép xuống dòng (không `truncate`, không `whitespace-nowrap`), nên dài ra thì xuống dòng chứ không bị cắt | Ba chỗ đó nằm sau cổng đăng nhập hoặc trong phiếu cần dữ liệu; Step 7 nhìn hai trong ba chỗ trên trang thật | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** mọi thứ plan D1–D3 tạo ra: `ToolsScreen`, `TabBarView` (với `timer`), `PageHeaderView` với prop `pill`, `PageHeader`, `SyncPillView({ count, short })`, `BackFromAddress`, `backFor`, `BackPage`, `THEME_NAMES`, `IconButton`, kiểu `LogRow`.

**Produces:**

- Các số đo của phần T20 thuộc mốc D, ghi trong file này.
- Câu trả lời của người dùng về việc gộp, ghi trong file này.
- Cho plan E: trang fixture này là mẫu cho trang fixture của các bước triệu chứng (cùng cách dùng `iframe` và cùng cách giữ theme).

---

### Task 1: Kiểm tự động và đo trên trang fixture (phần của T20; §3.4)

**Files:**

- Create rồi xóa, không commit: `app/fixture-d/page.tsx`

**Interfaces:**

- Consumes: mọi thứ plan D1–D3 tạo ra.
- Produces: các số đo của phần T20 thuộc mốc D.

- [x] **Step 0: Kiểm nhánh và baseline**

Kết quả khi thực thi: `feat/kim-bun-ux-lan-2`; `18`; tsc sạch; không dòng × nào; Test Files 249 passed (249), Tests 2667 passed (2667).

Run: `git branch --show-current && git log --oneline a6c3354..HEAD | wc -l && bun run typecheck && bunx vitest run 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: `feat/kim-bun-ux-lan-2`; `18`; `tsc --noEmit` không in lỗi; không dòng `×` nào; `Test Files  249 passed (249)`, `Tests  2667 passed (2667)`. (Tên nhánh là của repo thật; phần còn lại đo trên bản sao.)

- [x] **Step 1: Build, và những chỗ không được đổi**

Kết quả khi thực thi: lệnh đầu: `exit 0`; `8`; `1` (log build không có dòng error hay warn nào). Lệnh thứ hai: phần đầu không in gì; rồi ` 91 files changed, 1475 insertions(+), 506 deletions(-)`.

Run: `bun run build > "${TMPDIR:-/tmp}/kb-build.log" 2>&1; echo "exit $?"; grep -cE "○ /(tien-ich|khan-cap|trieu-chung|thong-ke|tang-truong/chieu-cao|cai-app|dot-om/chi-tiet|bao-cao)$" "${TMPDIR:-/tmp}/kb-build.log"; grep -o "Quay lại</a>" .next/server/app/cai-app.html | wc -l`
Expected: `exit 0`; `8` (tám trang đó vẫn là trang tĩnh, `○`); `1` (HTML tĩnh của `/cai-app` vẫn có trang hướng dẫn với nút "Quay lại"). Thiếu một ranh giới `Suspense` thì build hỏng với lỗi "useSearchParams() should be wrapped in a suspense boundary". (Trên bản sao, build được chạy với hai biến `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả đặt ngay trên dòng lệnh; trong repo thật các biến đó đã có sẵn.)

Run: `git diff --stat a6c3354..HEAD -- package.json bun.lock supabase sw public docs/blueprint/art-src lib/ui/tokens.ts app/globals.css next.config.ts | tail -1; git diff --stat a6c3354..HEAD | tail -1`
Expected: lệnh đầu không in gì (không gói mới, không migration, service worker, tranh, token màu, CSS chung và cấu hình Next không đổi: §3.1, §3.2, §3.3); rồi ` 91 files changed, 1475 insertions(+), 506 deletions(-)`.

- [x] **Step 2: Dựng trang fixture tạm**

Kết quả khi thực thi: `155`; tsc sạch. Trang lấy bằng `kb_block tsx 1`, không gõ lại.

Trang có năm kiểu xem, chọn bằng tham số `v` trên địa chỉ: `care` (mặc định: trang Chăm sóc thật, với khoảng trống 120 px và thanh tab thật như cổng đăng nhập vẽ; `theme` giữ một theme; `t=<phút>` đặt lên thanh tab ô đồng hồ của một giấc ngủ đã chạy chừng đó phút, `more=<n>` thêm "+n"); `frames` (hai khung `iframe` chứa kiểu `care`, mặc định 390×844 và 375×812, đổi bằng `sizes`); `themes` (bảy khung, mỗi khung một theme, mặc định 390×844, đổi bằng `size`); `headers` (tám kiểu phần đầu trang của mốc D, mỗi kiểu ở 375 và 390 px với 0, 3, 12 và 120 mục chờ; nhãn nút quay lại lấy từ `backFor` thật); `back` (một phần đầu trang lấy nút quay lại qua `BackFromAddress` thật, từ `page` và `tu` trên địa chỉ). Kiểu `care` ẩn thanh cuộn của khung, vì trình duyệt máy bàn lấy 15 px bề rộng của khung cho nó còn điện thoại thì không. Trang không đọc và không ghi dữ liệu nào.

`app/fixture-d/page.tsx` (lấy bằng `kb_block tsx 1`, xem Ghi chú khi thực thi):

```tsx
"use client";

// Temporary page for the visual check of milestone D. Never committed.
// ?v=care (default): the Chăm sóc page over the tab bar; &theme=<tên theme> holds a theme;
//   &t=<phút> puts a sleep timer that has run that long on the tab bar, &more=<n> adds "+n"
// ?v=frames: two iframes of v=care; &sizes=390x844,375x812 (default), &theme=…, &t=…, &more=…
// ?v=themes: seven iframes of v=care, one per theme; &size=390x844 (default), &t=…
// ?v=headers: the page headers of milestone D, at 375 and 390 px, with 0, 3, 12 and 120 pending entries
// ?v=back&page=/khan-cap&tu=hom-nay: a header whose back button is read from this address
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { BackFromAddress } from "@/components/nav/BackFromAddress";
import { TabBarView } from "@/components/nav/TabBar";
import { SyncPillView } from "@/components/sync/SyncBar";
import { ToolsScreen } from "@/components/tools/ToolsScreen";
import { IconButton } from "@/components/ui/IconButton";
import { PageHeader, PageHeaderView } from "@/components/ui/PageHeader";
import { backFor, type BackPage } from "@/lib/nav";
import type { LogRow } from "@/lib/supabase/rows";
import { THEME_NAMES } from "@/lib/ui/tokens";

const noop = () => {};

// The page as AuthGate draws it: 120 px of room under it, then the tab bar.
// A phone draws its scroll bar over the page; a desktop browser would take
// 15 px of the frame's width for it, so the frame hides it.
function Care({ q }: { q: URLSearchParams }) {
  // &t=21.5: the wider timer tile of the Hôm nay tab, which leaves the other
  // three tabs less room. The tile ticks; the widths do not change within a
  // clock form ("5p 07s", "21p 30s", "1g 05p").
  const minutes = Number(q.get("t") ?? 0);
  const started = new Date(Date.now() - minutes * 60_000).toISOString();
  const log = { id: "s1", baby_id: "b", type: "sleep", started_at: started, ended_at: null, details: {}, note: null, created_by: "u", created_at: started, updated_at: started } as LogRow;
  return (
    <>
      <style>{"html{scrollbar-width:none}"}</style>
      <div className="pb-[120px]">
        <ToolsScreen />
      </div>
      <TabBarView current="tools" onPlus={noop} timer={minutes > 0 ? { log, more: Number(q.get("more") ?? 0) } : null} />
    </>
  );
}

// The parameters a frame hands on to the page it holds.
const inner = (q: URLSearchParams, theme: string | null) =>
  ["v=care", ...(theme ? [`theme=${theme}`] : []), ...["t", "more"].flatMap((key) => (q.get(key) ? [`${key}=${q.get(key)}`] : []))].join("&");

function Frames({ q }: { q: URLSearchParams }) {
  const sizes = (q.get("sizes") ?? "390x844,375x812").split(",").map((size) => size.split("x").map(Number));
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {sizes.map(([width, height]) => (
        <iframe
          key={`${width}x${height}`}
          id={`f-${width}`}
          title={`${width}x${height}`}
          src={`/fixture-d?${inner(q, q.get("theme"))}`}
          width={width}
          height={height}
          className="shrink-0 outline outline-line"
        />
      ))}
    </main>
  );
}

function Themes({ q }: { q: URLSearchParams }) {
  const [width, height] = (q.get("size") ?? "390x844").split("x").map(Number);
  return (
    <main className="flex flex-wrap items-start gap-4 p-4">
      {THEME_NAMES.map((theme) => (
        <iframe key={theme} id={`t-${theme}`} title={theme} src={`/fixture-d?${inner(q, theme)}`} width={width} height={height} className="shrink-0 outline outline-line" />
      ))}
    </main>
  );
}

// The transform makes each box the containing block of the header's fixed bar.
const BOX: CSSProperties = { transform: "translateZ(0)" };
const PENCIL = <IconButton label="Sửa" icon="pencil" onClick={noop} />;
// id, title, the page (null: a tab's own page, no back button), the query of its address, a button of the title row.
const HEADERS: [string, string, BackPage | null, string, ReactNode?][] = [
  ["d1", "Chăm sóc", null, ""],
  ["d2", "Kiểm tra triệu chứng", "/trieu-chung", "tu=benh"],
  ["d3", "Kiểm tra triệu chứng", "/trieu-chung", ""],
  ["d4", "Kiểm tra triệu chứng", "/trieu-chung", "tu=dot-om&dot=e1"],
  ["d5", "Khẩn cấp", "/khan-cap", "tu=hom-nay"],
  ["d6", "Báo cáo cho bác sĩ", "/bao-cao", "tu=tang-truong"],
  ["d7", "Chiều cao", "/tang-truong/chieu-cao", "tu=lon-len", PENCIL],
  ["d8", "Cài Kim Bun", "/cai-app", "tu=cai-dat"],
];
const COUNTS = [0, 3, 12, 120];

function Headers() {
  return (
    <main className="flex flex-col gap-6 p-4">
      {HEADERS.map(([id, title, page, query, action]) => (
        <section key={id} className="flex flex-wrap items-start gap-4">
          {[375, 390].flatMap((width) =>
            COUNTS.map((count) => (
              <div key={`${width}-${count}`} id={`${id}-${width}-${count}`} className="flex shrink-0 flex-col px-4 outline outline-line" style={{ ...BOX, width }}>
                <PageHeaderView
                  title={title}
                  compact={false}
                  back={page ? backFor(page, new URLSearchParams(query)) : undefined}
                  action={action}
                  pill={({ short }) => <SyncPillView count={count} short={short} />}
                />
              </div>
            )),
          )}
        </section>
      ))}
    </main>
  );
}

// The real reader of the address (useSearchParams under Suspense).
function Back({ page }: { page: BackPage }) {
  return (
    <main className="mx-auto flex max-w-md flex-col px-4 pt-2">
      <BackFromAddress page={page}>{(back) => <PageHeader title={page} back={back} />}</BackFromAddress>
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
  const view = q.get("v") ?? "care";
  if (view === "frames") return <Frames q={q} />;
  if (view === "themes") return <Themes q={q} />;
  if (view === "headers") return <Headers />;
  if (view === "back") return <Back page={(q.get("page") ?? "/khan-cap") as BackPage} />;
  return <Care q={q} />;
}
```

Run: `mkdir -p app/fixture-d && kb_block tsx 1 > app/fixture-d/page.tsx && wc -l < app/fixture-d/page.tsx && bun run typecheck`
Expected: `155` (số dòng của tệp vừa lấy ra), rồi `tsc --noEmit` không in lỗi.

- [x] **Step 3: Đo trang Chăm sóc ở 390×844 và 375×812, 7 theme (T20; R34, R35)**

Kết quả khi thực thi: Claude in Chrome nối ngay lần đầu; dev server ở cổng 3000 (cửa sổ rộng 2845 px, trang không do service worker nào điều khiển). Hai khung đúng 390×844 và 375×812. Kết quả của `?v=frames&theme=lavender` giống từng ký tự với khối Expected. `?v=themes`: bảy khóa (`390x844 light`, `rose`, `peach`, `lavender`, `sea`, `dark`, `night`), giá trị của cả bảy giống giá trị của `390x844 lavender`. `?v=themes&size=375x812`: bảy khóa, cả bảy giống `375x812 lavender`. Script và khối Expected lấy bằng `kb_block`, đặt tạm ở `public/kb-d4/` (không commit) và so ngay trong trang, vì công cụ cắt chuỗi trả về ở 1.000 ký tự.

Chạy `bun run dev`. Mở `http://localhost:3000/fixture-d?v=frames&theme=lavender` trong một cửa sổ rộng từ 860 px, rồi chạy:

```js
// Run on /fixture-d?v=frames (add &theme=… or &sizes=… for other cases).
// Measures the Chăm sóc page in every frame, with the browser's own geometry.
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  for (const frame of document.querySelectorAll("iframe")) {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    for (let i = 0; i < 100 && !doc.querySelector("nav li a"); i += 1) await sleep(50);
    await sleep(300);
    // The box of an element's own text, and how many lines it takes.
    const text = (el) => {
      const range = doc.createRange();
      range.selectNodeContents(el);
      return range;
    };
    const lines = (el) => new Set([...text(el).getClientRects()].map((r) => Math.round(r.top))).size;
    const box = (el) => el.getBoundingClientRect();
    const inside = (el, outer) => {
      const t = text(el).getBoundingClientRect();
      const style = win.getComputedStyle(outer);
      const o = box(outer);
      const left = o.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft);
      const right = o.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight);
      return t.left >= left - 0.5 && t.right <= right + 0.5 && t.top >= o.top && t.bottom <= o.bottom;
    };
    const main = doc.querySelector("main");
    const tiles = [...main.querySelectorAll("a.glass")].map((tile) => {
      const [name, detail] = [...tile.querySelectorAll(":scope > span")].slice(-2);
      const b = box(tile);
      const ok = inside(name, tile) && inside(detail, tile);
      return `${name.textContent} ${r1(b.width)}x${r1(b.height)}, name ${lines(name)}, detail ${lines(detail)}${ok ? "" : ", TEXT OUTSIDE THE TILE"}`;
    });
    const card = main.querySelector('a[href="/khan-cap"]');
    const [cardName, cardDetail] = card.querySelectorAll("span > span");
    // A plain tab holds its name as one text node under the icon; the timer
    // tile of the Hôm nay tab holds its clock and its name in spans.
    const tabs = [...doc.querySelectorAll("nav li")].map((li) => {
      const a = li.querySelector("a");
      const lit = a.getAttribute("aria-current") ? " (lit)" : "";
      const words = [...a.childNodes].filter((node) => node.nodeType === 3).pop();
      if (!words) return `[${[...a.querySelectorAll("span > span")].map((s) => s.textContent).join(" / ")}] ${r1(box(li).width)}${lit}`;
      const range = doc.createRange();
      range.selectNodeContents(words);
      const t = range.getBoundingClientRect();
      const rows = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      const fits = t.left >= box(a).left - 0.5 && t.right <= box(a).right + 0.5;
      return `${a.textContent} ${r1(box(li).width)}${lit}, name ${r1(t.width)} wide${rows > 1 ? `, ON ${rows} LINES` : ""}${fits ? "" : ", WIDER THAN THE TAB"}`;
    });
    // Anything that clips what it holds, or holds text cut with an ellipsis.
    const cut = [...doc.querySelectorAll("main *, nav *")]
      .filter((el) => {
        const style = win.getComputedStyle(el);
        const clips = style.overflowX !== "visible" || style.overflowY !== "visible";
        return clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
      })
      .map((el) => el.textContent.slice(0, 24));
    // Two tiles, or a tile and the red card, that share any area.
    const boxes = [card, ...main.querySelectorAll("a.glass")].map(box);
    const overlap = boxes.some((a, i) => boxes.slice(i + 1).some((b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5));
    const h1 = doc.querySelector("h1");
    const last = boxes.reduce((bottom, b) => Math.max(bottom, b.bottom), 0);
    const nav = box(doc.querySelector("nav"));
    out[`${win.innerWidth}x${win.innerHeight} ${doc.documentElement.dataset.theme}`] = {
      title: `${h1.textContent}, ${lines(h1)} line, sections ${[...doc.querySelectorAll("h2")].map((h) => `${h.textContent} at ${r1(box(h).top)}`).join(", ")}`,
      card: `${r1(box(card).width)}x${r1(box(card).height)}, ${cardName.textContent} ${lines(cardName)}, detail ${lines(cardDetail)}`,
      tiles,
      tabs: tabs.join(" | "),
      page: `last tile ends at ${r1(last)}, tab bar starts at ${r1(nav.top)}, page ${doc.documentElement.scrollHeight} high`,
      cut: cut.length ? cut : "none",
      overlap,
      sideways: doc.documentElement.scrollWidth > win.innerWidth,
    };
  }
  return JSON.stringify(out, null, 1);
})()
```

Expected:

```json
{
 "390x844 lavender": {
  "title": "Chăm sóc, 1 line, sections Khi bé ốm at 79, Dỗ bé at 538.5",
  "card": "358x100.5, Khẩn cấp 1, detail 2",
  "tiles": [
   "Kiểm tra triệu chứng 174x160, name 2, detail 2",
   "Đợt ốm 174x160, name 1, detail 2",
   "Bệnh thường gặp 174x121, name 1, detail 1",
   "Báo cáo cho bác sĩ 174x121, name 1, detail 1",
   "Ồn trắng 112.7x121, name 1, detail 1",
   "Nhạc 112.7x121, name 1, detail 1",
   "Bồng bế 112.7x121, name 1, detail 1"
  ],
  "tabs": "Hôm nay 69, name 43.9 wide | Nhật ký 69, name 38.6 wide | Lớn lên 69, name 36.2 wide | Chăm sóc 69 (lit), name 49.4 wide",
  "page": "last tile ends at 695.5, tab bar starts at 756, page 844 high",
  "cut": "none",
  "overlap": false,
  "sideways": false
 },
 "375x812 lavender": {
  "title": "Chăm sóc, 1 line, sections Khi bé ốm at 79, Dỗ bé at 559.5",
  "card": "343x100.5, Khẩn cấp 1, detail 2",
  "tiles": [
   "Kiểm tra triệu chứng 166.5x160, name 2, detail 2",
   "Đợt ốm 166.5x160, name 1, detail 2",
   "Bệnh thường gặp 166.5x142, name 1, detail 1",
   "Báo cáo cho bác sĩ 166.5x142, name 2, detail 1",
   "Ồn trắng 107.7x121, name 1, detail 1",
   "Nhạc 107.7x121, name 1, detail 1",
   "Bồng bế 107.7x121, name 1, detail 1"
  ],
  "tabs": "Hôm nay 65.3, name 43.9 wide | Nhật ký 65.3, name 38.6 wide | Lớn lên 65.3, name 36.2 wide | Chăm sóc 65.3 (lit), name 49.4 wide",
  "page": "last tile ends at 716.5, tab bar starts at 724, page 836 high",
  "cut": "none",
  "overlap": false,
  "sideways": false
 }
}
```

Cách đọc. `title`: tiêu đề một dòng, và hai mục theo đúng thứ tự. `card`: thẻ Khẩn cấp, tên một dòng, dòng phụ hai dòng (như trên trang Lớn lên trước đây). `tiles`: bảy ô theo thứ tự của R35, mỗi ô với bề rộng × chiều cao và số dòng của tên và của dòng phụ. **Điều phải đúng: không ô nào có chữ `TEXT OUTSIDE THE TILE`, mọi ô cao từ 112 px, `cut` là `none`, `overlap` và `sideways` là `false`**: không chữ nào bị cắt hay đè, không có thanh cuộn ngang (§3.2). Hai ô cùng hàng cao bằng nhau. Ở 375 px tên "Báo cáo cho bác sĩ" xuống hai dòng; ở cả hai bề rộng tên "Kiểm tra triệu chứng" và hai dòng phụ đầu xuống hai dòng: đó là xuống dòng, không phải cắt. `tabs`: bốn tab rộng bằng nhau, tab thứ tư ghi "Chăm sóc" và đang sáng, tên nó rộng 49,4 px; không tab nào có chữ `ON 2 LINES` hay `WIDER THAN THE TAB`. `page`: ô cuối cùng nằm trên thanh tab ở cả hai cỡ khi chưa cuộn (cách 60,5 px ở 390×844 và 7,5 px ở 375×812).

Rồi mở `http://localhost:3000/fixture-d?v=themes`, chạy lại đúng đoạn script trên; rồi `http://localhost:3000/fixture-d?v=themes&size=375x812`, chạy lần nữa.

Expected: mỗi lần bảy khóa, một khóa mỗi theme (`… light`, `… rose`, `… peach`, `… lavender`, `… sea`, `… dark`, `… night`). Lần đầu, giá trị của cả bảy giống từng ký tự với giá trị của khóa `390x844 lavender` ở trên; lần sau, với khóa `375x812 lavender`.

Cũng đã đo khi viết plan, không cần làm lại: cùng trang đó trước khi tên và dòng phụ của ô có `text-balance` cho ra đúng các số dòng và chiều cao ô ở trên, tức là trên Safari trước 17.5, nơi không có `text-wrap: balance`, bố cục vẫn vậy; chỉ chỗ ngắt dòng khác ("Kiểm tra triệu / chứng").

- [x] **Step 4: Đo thanh tab khi có ô đồng hồ (T20; R34)**

Kết quả khi thực thi: mười dòng, giống từng ký tự với khối Expected; không dòng nào có `ON 2 LINES`, `WIDER THAN THE TAB`, `UNDER 44` hay `OVERFLOWS`.

Ô đồng hồ của tab Hôm nay chiếm 2,2 phần của thanh, nên đây là lúc tên của ba tab còn lại ít chỗ nhất; và đây là cách trang Chăm sóc hay được mở (bé đang ngủ, đồng hồ ngủ đang chạy). Mở lại `http://localhost:3000/fixture-d?v=frames&theme=lavender`, rồi chạy:

```js
// Run on /fixture-d?v=frames&theme=lavender. Puts a sleep timer of several
// lengths on the tab bar of both frames and measures the four tabs: the timer
// tile takes 2.2 shares, so this is where a tab's name has least room.
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};
  // 5 minutes, 21 minutes, the same with a second timer, 1 hour, 10 hours.
  for (const query of ["t=5.1", "t=21.5", "t=21.5&more=1", "t=65", "t=605"])
    for (const frame of document.querySelectorAll("iframe")) {
      await new Promise((done) => {
        frame.onload = done;
        frame.src = `/fixture-d?v=care&theme=lavender&${query}`;
      });
      const doc = frame.contentDocument;
      for (let i = 0; i < 100 && !doc.querySelector("nav li a span span"); i += 1) await sleep(50);
      await sleep(300);
      const ul = doc.querySelector("nav ul");
      const tabs = [...ul.querySelectorAll("li")].map((li) => {
        const a = li.querySelector("a");
        const width = r1(li.getBoundingClientRect().width);
        const words = [...a.childNodes].filter((node) => node.nodeType === 3).pop();
        // The tile: its clock with the seconds left out (they tick), and its name.
        if (!words) return `[${[...a.querySelectorAll("span > span")].map((s) => s.textContent.replace(/ \d\ds$/, "")).join(" / ")}] ${width}`;
        const range = doc.createRange();
        range.selectNodeContents(words);
        const t = range.getBoundingClientRect();
        const rows = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        const box = a.getBoundingClientRect();
        const fits = t.left >= box.left - 0.5 && t.right <= box.right + 0.5;
        return `${a.textContent} ${width}${rows > 1 ? ` ON ${rows} LINES` : ""}${fits ? "" : " WIDER THAN THE TAB"}${width < 44 ? " UNDER 44" : ""}`;
      });
      out[`${query} at ${frame.contentWindow.innerWidth}`] = `${tabs.join(" | ")}; bar ${ul.scrollWidth > ul.clientWidth ? "OVERFLOWS" : "fits"}`;
    }
  return JSON.stringify(out, null, 1);
})()
```

Expected:

```json
{
 "t=5.1 at 390": "[5p / Ngủ] 116.8 | Nhật ký 53.1 | Lớn lên 53.1 | Chăm sóc 53.1; bar fits",
 "t=5.1 at 375": "[5p / Ngủ] 110.4 | Nhật ký 50.2 | Lớn lên 50.2 | Chăm sóc 50.2; bar fits",
 "t=21.5 at 390": "[21p / Ngủ] 117.6 | Nhật ký 52.8 | Lớn lên 52.8 | Chăm sóc 52.8; bar fits",
 "t=21.5 at 375": "[21p / Ngủ] 117.6 | Nhật ký 47 | Lớn lên 47 | Chăm sóc 49.4; bar fits",
 "t=21.5&more=1 at 390": "[21p / Ngủ +1] 117.6 | Nhật ký 52.8 | Lớn lên 52.8 | Chăm sóc 52.8; bar fits",
 "t=21.5&more=1 at 375": "[21p / Ngủ +1] 117.6 | Nhật ký 47 | Lớn lên 47 | Chăm sóc 49.4; bar fits",
 "t=65 at 390": "[1g 05p / Ngủ] 116.8 | Nhật ký 53.1 | Lớn lên 53.1 | Chăm sóc 53.1; bar fits",
 "t=65 at 375": "[1g 05p / Ngủ] 110.4 | Nhật ký 50.2 | Lớn lên 50.2 | Chăm sóc 50.2; bar fits",
 "t=605 at 390": "[10g 05p / Ngủ] 119 | Nhật ký 52.3 | Lớn lên 52.3 | Chăm sóc 52.3; bar fits",
 "t=605 at 375": "[10g 05p / Ngủ] 119 | Nhật ký 46.3 | Lớn lên 46.3 | Chăm sóc 49.4; bar fits"
}
```

Cách đọc. Mỗi dòng là một độ dài của đồng hồ ở một bề rộng: ô đồng hồ (trong ngoặc vuông, giây đã bỏ) rồi ba tab thường với bề rộng của chúng. **Điều phải đúng: không dòng nào có chữ `ON 2 LINES`, `WIDER THAN THE TAB`, `UNDER 44` hay `OVERFLOWS`.** Ở 375 px, khi đồng hồ có hai chữ số phút hoặc quá 10 giờ, tab Chăm sóc rộng đúng bằng tên nó (49,4 px) và hai tab kia hẹp lại (47 và 46,3 px): đó là việc của lớp `whitespace-nowrap` mà plan D1 thêm. Đã đo khi viết plan, trước khi có lớp đó: ở dòng `t=21.5 at 375` cả ba tab rộng 47,8 px và tên "Chăm sóc" nằm trên hai dòng.

- [x] **Step 5: Đo các phần đầu trang của mốc D với viên chờ đồng bộ (R29, R30 của mốc C với tiêu đề và nhãn mới)**

Kết quả khi thực thi: mười sáu dòng, giống từng ký tự với khối Expected; không dòng nào có `CUT OR OVERFLOW`.

Mở `http://localhost:3000/fixture-d?v=headers`, rồi chạy:

```js
// Run on /fixture-d?v=headers. One line per header and width: the header with
// 0, 3, 12 and 120 pending entries (parted by "|").
await (async () => {
  const r1 = (n) => Math.round(n * 10) / 10;
  // The lines its words take: the text alone, not the icon before it.
  const lines = (el) => {
    const range = document.createRange();
    range.selectNodeContents([...el.childNodes].filter((node) => node.nodeType === 3).pop());
    return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
  };
  const out = {};
  for (const id of ["d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8"])
    for (const width of [375, 390]) {
      const parts = [0, 3, 12, 120].map((count) => {
        const box = document.getElementById(`${id}-${width}-${count}`);
        const header = box.querySelector("header");
        const back = header.querySelector("a");
        const h1 = header.querySelector("h1");
        const pill = header.querySelector('[role="status"]');
        const cut = [...header.querySelectorAll("*")].some((el) => el.scrollWidth > el.clientWidth + 1) || header.scrollWidth > box.clientWidth;
        return [
          `${r1(header.getBoundingClientRect().height)} high`,
          back ? `back "${back.textContent}" ${lines(back)} line(s)` : "no back",
          `title ${lines(h1)} line(s)`,
          pill ? `pill "${pill.textContent}" ${r1(pill.getBoundingClientRect().width)}` : "no pill",
          ...(cut ? ["CUT OR OVERFLOW"] : []),
        ].join(", ");
      });
      out[`${id} ${width}`] = parts.join(" | ");
    }
  return JSON.stringify(out, null, 1);
})()
```

Expected:

```json
{
 "d1 375": "49 high, no back, title 1 line(s), no pill | 49 high, no back, title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 90 high, no back, title 2 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 90 high, no back, title 2 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d1 390": "49 high, no back, title 1 line(s), no pill | 49 high, no back, title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 49 high, no back, title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 90 high, no back, title 2 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d2 375": "99 high, back \"Bệnh thường gặp\" 1 line(s), title 1 line(s), no pill | 105 high, back \"Bệnh thường gặp\" 2 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 105 high, back \"Bệnh thường gặp\" 2 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 105 high, back \"Bệnh thường gặp\" 2 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d2 390": "99 high, back \"Bệnh thường gặp\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Bệnh thường gặp\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Bệnh thường gặp\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 105 high, back \"Bệnh thường gặp\" 2 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d3 375": "99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d3 390": "99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Chăm sóc\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d4 375": "99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d4 390": "99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Đợt ốm\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d5 375": "99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d5 390": "99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Hôm nay\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d6 375": "99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d6 390": "99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Tăng trưởng\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d7 375": "102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), no pill | 102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d7 390": "102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), no pill | 102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 102 high, back \"Lớn lên\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d8 375": "99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8",
 "d8 390": "99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), no pill | 99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), pill \"3 mục chờ đồng bộ\" 165.2 | 99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), pill \"12 mục chờ đồng bộ\" 173.5 | 99 high, back \"Cài đặt\" 1 line(s), title 1 line(s), pill \"120 mục chờ đồng bộ\" 181.8"
}
```

Cách đọc. Mỗi dòng là một kiểu phần đầu trang ở một bề rộng, với 0, 3, 12 rồi 120 mục chờ (cách nhau bằng `|`). `d1` trang Chăm sóc (không có nút quay lại, viên nằm trong hàng tiêu đề); `d2` Kiểm tra triệu chứng mở từ Bệnh thường gặp; `d3` mở từ tab Chăm sóc; `d4` mở từ một đợt ốm; `d5` Khẩn cấp mở từ Hôm nay; `d6` Báo cáo mở từ Tăng trưởng; `d7` Chiều cao mở từ Lớn lên, có nút bút chì; `d8` Cài Kim Bun mở từ Cài đặt. **Điều phải đúng: ở mỗi dòng bốn chiều cao (`… high`) bằng nhau, trừ hai dòng `d1` và hai dòng `d2`; không dòng nào có chữ `CUT OR OVERFLOW`**; tiêu đề "Kiểm tra triệu chứng" vừa một dòng ở cả hai bề rộng. Hai ngoại lệ đã biết, ghi ở Spec Deviations của plan D1 và D2: `d1`, tiêu đề "Chăm sóc" xuống hai dòng (49 → 90 px) từ 10 mục chờ ở 375 px và từ 100 mục chờ ở 390 px; `d2`, nhãn "Bệnh thường gặp" xuống hai dòng (99 → 105 px) khi có mục chờ ở 375 px, và từ 100 mục chờ ở 390 px. Task 2 báo người dùng hai điều này.

- [x] **Step 6: Nút quay lại đọc từ địa chỉ, trong trình duyệt thật (R38, R39, R40, R89)**

Kết quả khi thực thi: mười ba dòng, giống từng ký tự với khối Expected; không dòng nào là `NO BACK BUTTON`.

Vẫn ở một trang bất kỳ của fixture, chạy:

```js
// Run on any page of the fixture. Opens each address in a hidden frame and
// reads the back button the page drew: the real useSearchParams, in a browser.
await (async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ROWS = [
    "/fixture-d?v=back&page=/khan-cap&tu=hom-nay",
    "/fixture-d?v=back&page=/khan-cap",
    "/fixture-d?v=back&page=/trieu-chung&tu=hom-nay",
    "/fixture-d?v=back&page=/trieu-chung&tu=dot-om&dot=e1",
    "/fixture-d?v=back&page=/trieu-chung&tu=benh",
    "/fixture-d?v=back&page=/trieu-chung&tu=khong-co",
    "/fixture-d?v=back&page=/thong-ke&tu=hom-nay",
    "/fixture-d?v=back&page=/dot-om/chi-tiet&id=e1&tu=hom-nay",
    "/fixture-d?v=back&page=/bao-cao&dot=e1&tu=dot-om",
    "/fixture-d?v=back&page=/bao-cao&tu=tang-truong",
    "/fixture-d?v=back&page=/tang-truong/chieu-cao&tu=lon-len",
    // The real page, which has no sign-in gate.
    "/cai-app?tu=cai-dat",
    "/cai-app",
  ];
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:absolute;left:0;top:0;width:390px;height:844px;visibility:hidden";
  document.body.append(frame);
  const out = {};
  for (const address of ROWS) {
    await new Promise((done) => {
      frame.onload = done;
      frame.src = address;
    });
    let back = null;
    for (let i = 0; i < 100 && !back; i += 1) {
      await sleep(50);
      back = frame.contentDocument.querySelector("header a");
    }
    await sleep(200);
    back = frame.contentDocument.querySelector("header a");
    out[address] = back ? `${back.textContent} -> ${back.getAttribute("href")}` : "NO BACK BUTTON";
  }
  frame.remove();
  return JSON.stringify(out, null, 1);
})()
```

Expected:

```json
{
 "/fixture-d?v=back&page=/khan-cap&tu=hom-nay": "Hôm nay -> /",
 "/fixture-d?v=back&page=/khan-cap": "Chăm sóc -> /tien-ich",
 "/fixture-d?v=back&page=/trieu-chung&tu=hom-nay": "Hôm nay -> /",
 "/fixture-d?v=back&page=/trieu-chung&tu=dot-om&dot=e1": "Đợt ốm -> /dot-om/chi-tiet?id=e1",
 "/fixture-d?v=back&page=/trieu-chung&tu=benh": "Bệnh thường gặp -> /benh-thuong-gap",
 "/fixture-d?v=back&page=/trieu-chung&tu=khong-co": "Chăm sóc -> /tien-ich",
 "/fixture-d?v=back&page=/thong-ke&tu=hom-nay": "Hôm nay -> /",
 "/fixture-d?v=back&page=/dot-om/chi-tiet&id=e1&tu=hom-nay": "Hôm nay -> /",
 "/fixture-d?v=back&page=/bao-cao&dot=e1&tu=dot-om": "Đợt ốm -> /dot-om/chi-tiet?id=e1",
 "/fixture-d?v=back&page=/bao-cao&tu=tang-truong": "Tăng trưởng -> /tang-truong",
 "/fixture-d?v=back&page=/tang-truong/chieu-cao&tu=lon-len": "Lớn lên -> /suc-khoe",
 "/cai-app?tu=cai-dat": "Cài đặt -> /cai-dat",
 "/cai-app": "Quay lại -> /"
}
```

Cách đọc. Mười một dòng đầu đi qua `BackFromAddress` thật trên trang fixture: mỗi giá trị `tu` của bảng R39 cho đúng nhãn và địa chỉ của nó; không có `tu`, hoặc `tu` lạ (`khong-co`), cho nút mặc định. Hai dòng cuối là trang `/cai-app` thật của app (trang này không có cổng đăng nhập): mở từ Cài đặt thì về "Cài đặt", mở trần thì giữ "Quay lại". Test đã kiểm cùng những điều này với `useSearchParams` giả; bước này cho thấy `useSearchParams` thật trong ranh giới `Suspense` cũng cho ra như vậy.

- [x] **Step 7: Nhìn ở cỡ điện thoại, rồi xem trang thật (chỉ xem)**

Kết quả khi thực thi: phần fixture (Claude in Chrome, cổng 3000, đã xóa `nextjs-portal` trước khi chụp): cả bốn hàng của bảng đầu đúng như cột "Phải thấy". Hàng một ở cả hai khung (tên chia đều "Kiểm tra / triệu chứng", và ở 375 px "Báo cáo / cho bác sĩ"; ô thứ ba ghi "19 bài"; tab thứ tư "Chăm sóc" có icon trái tim, đang sáng). Hàng hai ở cả hai khung (ô đồng hồ "21p 31s" với chữ "Ngủ"; ở 375 px tên "Chăm sóc" vừa khít nền sáng, một dòng, không bị cắt). Hàng ba: đủ bảy theme ở 390×844, cùng bố cục; Tối và Ban đêm đọc rõ. Hàng bốn: đã nhìn bằng mắt cả tám hàng phần đầu trang (trang đang ở theme Tối): viên nằm sát phải, cùng hàng với nút quay lại, và ở `d1` nằm trong hàng tiêu đề; hai ngoại lệ đã biết của `d1` và `d2` hiện đúng như Step 5 đo. Phần "xem trang thật": CHƯA XEM. Chrome chưa đăng nhập app (`/` chuyển sang `/dang-nhap`), và phiên thực thi không đăng nhập thay người dùng; cả tám dòng của bảng thứ hai còn chờ M6. Thêm ngoài plan, trang thật không có cổng: `/offline` ghi tiêu đề "Bạn đang mất mạng" và không còn chữ "offline" (chưa có trang nào được lưu nên nhóm "Xem được khi mất mạng" không hiện). Hai ảnh cho Task 2 nằm ở thư mục ghi chú của nhóm phiên: `moc-d4-cham-soc-390-va-375.png`, `moc-d4-thanh-tab-375-co-dong-ho.png`.

Trên trang fixture, vào `http://localhost:3000/fixture-d?v=frames&theme=lavender`. Xóa phần tử `nextjs-portal` (huy hiệu của Next dev) khỏi hai khung trước khi chụp, vì nó che góc trái của thanh tab.

| Địa chỉ | Phải thấy |
| --- | --- |
| `?v=frames&theme=lavender` | Tiêu đề "Chăm sóc"; mục "Khi bé ốm": thẻ đỏ "Khẩn cấp" với nút tròn điện thoại, rồi bốn ô kính, hai ô đầu có icon màu (nhịp tim, nhiệt kế), hai ô sau có icon nét trong ô tròn màu nhấn (sách, tờ giấy), ô thứ ba ghi "19 bài"; mục "Dỗ bé": ba ô có icon màu; thanh tab với tab thứ tư "Chăm sóc" mang icon trái tim và đang sáng. Tên hai dòng chia đều: "Kiểm tra / triệu chứng", và ở khung 375 px "Báo cáo / cho bác sĩ" |
| `?v=frames&theme=lavender&t=21.5` | Thanh tab có ô đồng hồ "21p …s" với chữ "Ngủ"; ba tab còn lại mỗi tên một dòng. Ở khung 375 px tên "Chăm sóc" vừa khít nền sáng của tab, không rớt dòng, không bị cắt |
| `?v=themes` | Bảy khung, cùng bố cục; ở theme Tối và Ban đêm chữ và icon của ô vẫn đọc rõ trên nền tối |
| `?v=headers` | Tám hàng phần đầu trang; viên nằm sát phải, cùng hàng với nút quay lại (hoặc trong hàng tiêu đề ở `d1`) |

Đã thấy khi viết plan (Claude in Chrome, trang fixture trên bản sao, cổng 3917): dòng đầu ở theme Oải hương, cả hai khung; dòng hai ở khung 375 px; dòng ba, cả bảy theme ở 390×844. Dòng bốn chỉ có số đo của Step 5, chưa nhìn bằng mắt.

Rồi, nếu trình duyệt đang đăng nhập vào app thật ở `http://localhost:3000`, xem các trang thật. **Chỉ xem và bấm liên kết; không bấm Lưu, Dừng, Xóa, không bấm ô bấm giờ, không gọi `tel:115`.**

| Làm | Phải thấy |
| --- | --- |
| Mở `/`, nhìn thanh tab | Tab thứ tư ghi "Chăm sóc", icon trái tim |
| Bấm nút điện thoại ở góc trên của Hôm nay | Trang Khẩn cấp; nút quay lại ghi "Hôm nay"; tab "Chăm sóc" sáng; dòng "Cân nặng gần nhất" ghi bằng kg (ví dụ "6,2 kg") |
| Bấm nút quay lại | Về Hôm nay |
| Bấm tab "Chăm sóc", rồi thẻ "Khẩn cấp" | Nút quay lại ghi "Chăm sóc"; bấm thì về trang Chăm sóc |
| Từ trang Chăm sóc, bấm "Bệnh thường gặp", rồi nút "Kiểm tra triệu chứng" | Tiêu đề "Kiểm tra triệu chứng"; nút quay lại ghi "Bệnh thường gặp" |
| Bấm tab "Lớn lên" | Không còn mục "Khi bé ốm"; trang kết thúc ở bốn ô |
| Từ Hôm nay bấm "Thống kê" | Nút quay lại ghi "Hôm nay"; tab "Lớn lên" sáng |
| Mở Cài đặt (nút ba thanh trượt của Hôm nay) | Thẻ của bé ghi "… · lúc sinh … kg", không bị cắt (xuống dòng thì được); mục Thông báo có công tắc "Nhắc đồng hồ chạy quá lâu", không bị cắt |

Expected (not run here): cả tám dòng đúng như cột "Phải thấy". Chưa chạy khi viết plan vì bản sao không đăng nhập được. Nếu trình duyệt chưa đăng nhập thì ghi lại là chưa xem; đừng đăng nhập thay người dùng.

Chưa nhìn được trên trình duyệt khi viết plan, chỉ có test hoặc chỉ có fixture: mọi trang thật sau cổng đăng nhập (tám dòng trên); bấm thật vào mười liên kết có `tu` (địa chỉ của chúng có test; `backFor` đọc địa chỉ có số đo ở Step 6); thẻ đợt ốm trên Hôm nay và hai liên kết trong trang đợt ốm (cần một đợt ốm đang mở); dòng "Nằm sấp còn ít" của Lớn lên (cần dữ liệu nằm sấp ít); thẻ cảnh báo tăng trưởng; trang mất mạng với tên mới; ba câu dài ra của plan D3: công tắc "Nhắc đồng hồ chạy quá lâu" và dòng "… · lúc sinh … kg" (hai chỗ này có trong bảng trên), và tiêu đề "Đang có đồng hồ bú chạy" của phiếu Ghi sau; tiêu đề thông báo đẩy "Đồng hồ … đã chạy quá …" (chỉ gửi từ máy chủ sau khi lên `main`); mở `/khan-cap?tu=hom-nay` lúc mất mạng (đọc từ `sw/sw.template.js`: yêu cầu điều hướng rơi về bản đã lưu với `ignoreSearch`, nên địa chỉ có `tu` dùng chung bản lưu của `/khan-cap`; chưa thử trên máy); thanh tab thật với một đồng hồ thật đang chạy; iPhone thật, Safari, iOS 16.3 (không có `text-wrap: balance`: xem Step 3); máy rộng từ 414 px; trình đọc màn hình.

- [x] **Step 8: Dọn trang fixture**

Kết quả khi thực thi: dev server đã dừng (cổng 3000 trống), tab Chrome đã đóng; tsc sạch; `git status --short` chỉ còn bốn file plan D1–D4 (`??`). Thư mục tạm `public/kb-d4/` cũng đã xóa.

Dừng dev server, rồi:

Run: `rm -rf app/fixture-d .next/dev/types && bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status --short` chỉ còn bốn file plan D1–D4 (`??`), nếu chúng chưa được commit. (Phải xóa `.next/dev/types`: sau khi dev server đã phục vụ trang fixture, thư mục sinh tự động đó còn trỏ tới trang vừa xóa và làm `tsc` lẫn `bun run build` báo lỗi.)

---

### Task 2: Câu hỏi trước khi lên `main` (§3.4)

**Files:**

- Không sửa mã. Ghi kết quả vào bốn file plan bằng script.

**Interfaces:**

- Consumes: nhánh đã qua Task 1.
- Produces: câu trả lời của người dùng về việc gộp.

- [x] **Step 1: Dừng lại, hỏi người dùng**

Kết quả khi thực thi: ngày 2026-12-25 đã gửi người dùng hai ảnh của Step 7 (trang Chăm sóc ở hai khung 390 và 375 px; thanh tab ở 375 px với ô đồng hồ) và hỏi một lần hai câu của bước này, kèm M6, ba chỗ khác khung 3A, bốn điều (a)–(d), danh sách chưa nhìn được trên trình duyệt và việc phần "xem trang thật" chưa làm (Chrome chưa đăng nhập). Câu hỏi chốt: "Commit bốn file plan D1–D4, đưa main lên đầu nhánh và push main lên origin bây giờ không?". Người dùng trả lời cùng ngày: "Gộp, push, kèm plan". Theo đó làm đúng ba việc: commit bốn file plan D1–D4 (đã ghi kết quả) vào nhánh `feat/kim-bun-ux-lan-2`; rồi đưa `main` lên đầu nhánh (`git fetch . HEAD:main`, fast-forward, không đổi nhánh đang mở) và push `main`. Hai việc sau làm ngay sau commit tài liệu này, nên kết quả của chúng (và trạng thái triển khai của Vercel) không ghi được vào chính commit này. M6 chờ người dùng trên iPhone sau khi triển khai; tám dòng "xem trang thật" của Step 7 vẫn chưa ai xem.

Không gộp, không push trước khi hỏi. Gửi người dùng hai ảnh chụp của Step 7 (trang Chăm sóc ở hai khung 390 và 375 px; thanh tab ở 375 px với ô đồng hồ), rồi hỏi, một lần:

1. Gộp nhánh `feat/kim-bun-ux-lan-2` vào `main` và push (push là triển khai) ngay sau mốc D, hay đợi các plan sau.
2. Có commit bốn file plan D1–D4 (đã ghi kết quả) cùng lúc không.

Kèm theo, để họ biết trước khi trả lời:

- M6, bước họ sẽ làm trên iPhone sau khi triển khai (đóng hẳn app rồi mở lại một lần để nhận bản mới): tab thứ tư ghi "Chăm sóc"; vào Khẩn cấp từ nút điện thoại của Hôm nay rồi bấm quay lại thì về Hôm nay; vào từ tab Chăm sóc thì về Chăm sóc; Lớn lên không còn mục "Khi bé ốm".
- Chỗ trang Chăm sóc khác khung 3A của bản vẽ: icon nét của hai ô "Bệnh thường gặp" và "Báo cáo cho bác sĩ" nằm trong ô tròn 40 px (bản vẽ: ô vuông 36 px bo góc); hai mục cách nhau 22 px (bản vẽ: 14 px); tên và dòng phụ hai dòng được chia đều.
- Bốn điều thấy khi viết plan, chưa ai quyết khác đi: (a) tên tab "Chăm sóc" dài hơn "Tiện ích"; trên máy rộng 375 px, lúc có ô đồng hồ với hai chữ số phút, tên vừa khít tab của nó (plan D1 đã giữ nó trên một dòng); trên máy 390/393 px của nhà còn dư chỗ; (b) trên máy 375 px, tiêu đề "Chăm sóc" của trang xuống hai dòng khi có từ 10 mục chờ đồng bộ (trên máy của nhà: từ 100 mục); cách sửa nếu muốn là cho trang này dùng viên dạng ngắn; (c) trên máy 375 px, nhãn quay lại "Bệnh thường gặp" xuống hai dòng khi có mục chờ; (d) dòng "Cách cài Kim Bun lên màn hình chính" trong mục Thông báo của Cài đặt (chỉ hiện khi máy chưa cài app) vẫn mở trang cài với nút "Quay lại" về Hôm nay, vì spec chỉ ghi dòng "Cài Kim Bun lên màn hình chính" của mục Ứng dụng.
- Những gì chưa nhìn được trên trình duyệt (danh sách cuối Step 7), và kết quả của phần "xem trang thật" nếu đã làm.

Nếu họ đồng ý gộp: đưa `main` lên đầu nhánh mà không đổi nhánh đang mở (`git fetch . HEAD:main`, chỉ chạy được khi là fast-forward), rồi `git push origin main`; sau đó xem trạng thái triển khai của Vercel (`gh api repos/<chủ>/<repo>/commits/<sha>/status`). Nếu họ đồng ý commit tài liệu: commit bốn file plan vào nhánh trước khi đưa `main` lên, với thông điệp `docs: UX lần 2, plans D1 to D4 of milestone D with their check results`.

Expected: câu trả lời của người dùng được ghi lại vào file plan này (bằng script), và chỉ làm đúng những việc họ đồng ý.
