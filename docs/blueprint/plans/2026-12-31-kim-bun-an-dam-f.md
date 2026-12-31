# Kim Bun — Ăn dặm, plan F: kiểm cuối Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (approved 2026-12-30, bản sửa 2)

**Status:** implemented 2026-12-31

**Goal:** Sau plan này, mọi màn của Ăn dặm đã được đo ở hai bề rộng điện thoại trong cả bảy theme, danh sách kiểm trên máy có bước cho người dùng, và spec Ăn dặm đóng lại. Kèm một sửa nhỏ mà phép đo chỉ ra: khối đứng đầu trang Hôm nay đọc được khi nằm trên bức tranh.

**Nhánh:** `feat/kim-bun-an-dam-f`, tạo từ `main` tại `d54f3da` (309 tệp test, 3549 test, `tsc` sạch; các mốc A–E đã trên `main`).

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

- Tên mỗi test mới bắt đầu bằng `F/G…` hoặc `F/C…`, ví dụ `F/C1: …`. Số dòng: G1, C1–C3.
- Không sửa tệp plan, tệp spec và `docs/device-checklist.md` bằng công cụ có định dạng khi lưu: nó dàn lại mọi bảng của tệp. Dùng lệnh shell (ví dụ `python3` đọc, thay chuỗi, ghi lại), rồi xem `git diff --stat`.
- Plan này không đụng database, không chạy lệnh `supabase` nào, không đọc tệp `.env*` nào.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Khối đầu tiên của Hôm nay đọc được trên bức tranh | Thẻ đợt ốm, băng cảnh báo vàng và thẻ báo lỗi đọc được ở mọi theme, cả khi bé đang ngủ và app ở Ban đêm | không có trong spec này (xem Spec Deviations) |
| 2 — Đo mọi màn của Ăn dặm | Có số đo của 24 trạng thái ở 390 và 375 px, bảy theme; chỗ nào sai đã sửa | §5.3; T20, A6 |
| 3 — Bước 49 và đóng spec | Người dùng có danh sách để kiểm trên iPhone; spec và plan ghi là đã dựng | §7.9; T30 |
| Not in this plan |  | M1: xong 2026-12-30. M2–M8: người dùng, theo Bước 49. Mọi R và T còn lại: mốc A–E, đã dựng |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| Không nói gì về thẻ đợt ốm, băng cảnh báo hay thẻ báo lỗi của Hôm nay | Task 1 cho ba thứ đó nền kính đậm như thẻ trạng thái | Chúng là mã cũ có cùng lỗi với thẻ hỏi lại của mốc E: đứng đầu cột thì nằm trên bức tranh, và ở Ban đêm chữ chỉ đạt 3,1:1. Đứng riêng một task để bỏ ra được | assistant đề nghị, người dùng chốt khi duyệt plan |
| T20: không chữ nào bị cắt hay đè, ở 13 màn | Đo thêm tương phản, vùng bấm và trượt ngang; thêm "Bản ghi" của một bữa, hộp nhỏ của một món, phiếu sửa món, và Hôm nay lúc có đợt ốm hay đang sốt | §5.3 đòi cả những điều đó, và cùng một lần chạy đo được hết | assistant |
| §5.3: chữ đạt 4,5:1 ở cả bảy theme | Tương phản tính trên màu mà các khối cha vẽ, đặt trên màu trang; riêng chỗ chữ nằm trên bức tranh thì đo bằng ảnh chụp, đã làm lúc viết plan (bảng ở Task 1) | Trình duyệt không cho đọc màu sau lớp kính mờ | assistant |
| M2–M6 của mục 9.2 | Bước 49 giữ đủ và thêm ba điều nhỏ: vuốt hàng món trên iPhone 11, bấm một món được gợi ý, sửa tên một món của nhà | Ba thứ đó mới chỉ chạy trên Chrome hoặc dữ liệu giả | gap filled — assistant |

---

### Task 1: Khối đầu tiên của Hôm nay đọc được trên bức tranh

**Files:**

- Modify: `components/home/EpisodeHomeCards.tsx`, `components/home/AlertBanners.tsx`, `components/ui/ErrorCard.tsx`, `components/home/HomeScreen.tsx`
- Test: `components/home/episodehome.test.tsx`, `components/home/alerts.test.tsx`, `components/home/homescreen.test.tsx`, `components/ui/states.test.tsx`

Khối đầu tiên của cột nằm đè lên chân bức tranh. Số đo lúc viết plan, trên ảnh chụp của bản production tại `d54f3da` (đã ẩn chữ; mỗi ô là chỗ thấp nhất dưới hai dòng chữ đầu của thẻ; kính đậm: đổi lớp của thẻ ngay trên trang rồi chụp):

| Cảnh, theme | Kính mỏng: tiêu đề | Kính mỏng: dòng nhỏ | Kính mỏng: chữ băng vàng | Kính đậm: thấp nhất |
| --- | --- | --- | --- | --- |
| Bé thức, Tối | 5,35 | 3,92 | 4,85 | 7,03 |
| Bé thức, Ban đêm | 3,56 | 3,44 | 3,56 | 4,89 |
| Bé ngủ, Tối | 4,72 | 3,61 | 4,29 | 6,93 |
| Bé ngủ, Ban đêm | 3,12 | 3,09 | 3,12 | 4,85 |

**Interfaces:**

- Produces: `ErrorCard` có thêm một prop tùy chọn, `strong?: boolean`: nền kính đậm. Không có thì như hôm nay.

**Test seams:** như bốn tệp test đó đang làm; không thay gì thêm.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | `ErrorCard` không có `strong`, như ở mọi trang khác | vẽ | khối ngoài cùng có lớp `glass`, không có `glass-strong` | trang khác không đổi |
| C1 | `EpisodeCard`; rồi `CloseReminder` | vẽ | khối ngoài cùng của mỗi thẻ là `<section class="glass-strong …` với `rounded-[26px]` | §5.3 |
| C2 | `AlertBanners` với một cảnh báo đỏ và hai cảnh báo vàng | vẽ | hai băng vàng có `glass-strong` và `border-warn!`; khối ngoài cùng của băng đỏ vẫn có `bg-danger-solid`, không có lớp kính nào | §5.3 |
| C3 | `HomeScreen` khi danh sách log lỗi và chưa có dữ liệu | vẽ | thẻ lỗi có `glass-strong` và `border-danger!` | §5.3 |

- [x] **Step 1: Viết test cho từng dòng, xem dòng C đỏ**

Run: `bunx vitest run components/home components/ui/states.test.tsx`
Expected: G1 xanh; C1–C3 đỏ; mọi test có trước vẫn xanh.

- [x] **Step 2: Đổi nền**

Notes:

- Hằng `CARD` (`components/home/EpisodeHomeCards.tsx:16`) là của cả hai thẻ đợt ốm. Thẻ nhắc đóng không bao giờ đứng đầu, nhưng đi cùng cho hai thẻ cạnh nhau giống nhau.
- `Glass` đã có prop `strong` (`components/ui/Glass.tsx`): băng vàng và `ErrorCard` dùng nó. `HomeScreen` truyền `strong` cho thẻ lỗi (`components/home/HomeScreen.tsx:168-171`).
- Nút kính nằm trong thẻ không cần đổi: `glass` trong `glass-strong` đã tự bỏ lớp mờ riêng (`lib/ui/glassNesting.test.ts`).
- Ghi lý do cạnh mã một lần, như ở `components/home/ReactionAskCard.tsx`.

- [x] **Step 3: Chạy cả bộ test**

Run: `bun run typecheck && bun run test`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ.

---

### Task 2: Đo mọi màn của Ăn dặm

**Files:**

- Create rồi xóa, không commit: `app/fixture-f/page.tsx`, chép từ `docs/blueprint/plans/2026-12-31-kim-bun-an-dam-f-fixture.tsx.txt` (tệp đi kèm plan này)

- [x] **Step 1: Đặt trang fixture**

Chép tệp đi kèm plan, không gõ lại và không sửa. Trang vẽ màn thật cho một em bé giả (`?v=`); với `?measure=1` nó tự mở lần lượt 24 trạng thái, mỗi trạng thái trong hai khung 390×844 và 375×812, đổi qua bảy theme, và ghi những gì sai vào `window.report`. Danh sách trạng thái là `STATES` trong tệp. Không trạng thái nào lưu gì.

Run: `mkdir -p app/fixture-f && cp docs/blueprint/plans/2026-12-31-kim-bun-an-dam-f-fixture.tsx.txt app/fixture-f/page.tsx && wc -l < app/fixture-f/page.tsx && bun run typecheck`
Expected: `351`; `tsc --noEmit` không in lỗi.

- [x] **Step 2: Build với địa chỉ Supabase giả, rồi chạy bản production ở cổng 3917**

Run: `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:59999 NEXT_PUBLIC_SUPABASE_ANON_KEY=fixture-anon-key-0123456789 bun run build > "${TMPDIR:-/tmp}/kb-f-build.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; (node node_modules/next/dist/bin/next start -p 3917 > "${TMPDIR:-/tmp}/kb-f-start.log" 2>&1 & echo $! > "${TMPDIR:-/tmp}/kb-f-start.pid"); for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3917/fixture-f && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/fixture-f`
Expected: `exit 0`; một số từ 1 trở lên; `200`. Đặt `TMPDIR` là thư mục nháp của phiên. Số tệp là `0` nghĩa là bản build không dùng địa chỉ giả: dừng, không mở trang, báo người dùng. Nếu công cụ shell dừng tiến trình nền khi lệnh kết thúc: chạy `next start` như một lệnh nền riêng và ghi số của chính tiến trình `node` vào tệp pid.

- [x] **Step 3: Đo**

Dùng Claude in Chrome (yêu cầu của người dùng), để tab ở phía trước. Không nối được thì hỏi người dùng có cho dùng khung Browser của app không, đừng tự chuyển.

1. Mở `http://localhost:3917/fixture-f?measure=1` và chạy script dưới. Kỳ vọng: `{"done":true,"states":24,"looks":336,"missing":[],"found":[]}`. Lúc viết plan, trang này đã chạy trên một bản sao của `main` tại `d54f3da`, chưa có Task 1, trong Chrome rộng 2796 px, và cho đúng kết quả đó sau khoảng 18 giây.

```js
await (async () => {
  for (let i = 0; i < 70 && !window.report?.done; i += 1) await new Promise((done) => setTimeout(done, 500));
  return JSON.stringify(window.report).slice(0, 900);
})()
```

2. Mở `?measure=1&break=1`: cùng các màn đó, cố ý làm hỏng, để biết phép đo không mù. Chạy lại script trên, rồi dòng dưới. Kỳ vọng: đủ tám kiểu "chữ bị che", "chữ tràn khỏi ô", "chữ đè lên nhau", "cắt bằng dấu ba chấm", "khối trượt ngang", "trang trượt ngang", "tương phản", "vùng bấm nhỏ" (đã chạy lúc viết plan với 22 trạng thái, trước khi thêm hai trạng thái đợt ốm và đang sốt).

```js
JSON.stringify([...new Set(window.report.found.map(([what]) => what.split(" · ")[1].replace(/ [\d.]+$/, "")))].sort())
```

3. Mở `?v=home&sick=1&asleep=1`, rồi `?v=home&fever=1&asleep=1`; ở mỗi địa chỉ chạy `document.documentElement.dataset.theme = "night"`, rồi `"dark"`, ngay trước khi nhìn. Kỳ vọng: mọi chữ của khối đầu tiên đọc được trên bức tranh. Bỏ qua mục này nếu người dùng đã bỏ Task 1.

`missing` khác rỗng nghĩa là trang thử không tới được trạng thái đó (một nút đổi chữ, hoặc khung không đúng bề rộng): sửa cho tới được rồi đo lại, đừng coi là đạt. `found` khác rỗng: đọc hết bằng `window.report.found.slice(0, 20)`. Chỗ sai thuộc Ăn dặm hoặc Task 1 thì sửa mã, có test khi test nói được điều đó, rồi build và đo lại tới khi sạch; chỗ sai ở phần khác của app thì để nguyên, ghi vào Execution Log và báo người dùng. Không nới phép đo để nó im. Ghi kết quả của cả ba mục vào Execution Log; không nối được trình duyệt nào thì ghi "Step 3 chưa chạy", để Status của plan là `approved`, và nêu trong báo cáo.

- [x] **Step 4: Dọn**

Trong tab của trang fixture chạy script dưới, rồi đóng tab. Phần lệnh shell chạy cả khi Step 3 không chạy được.

```js
await (async () => {
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(workers.map((worker) => worker.unregister()));
  const names = await caches.keys();
  await Promise.all(names.map((name) => caches.delete(name)));
  return JSON.stringify({ workers: workers.length, caches: names.length });
})()
```

Run: `kill "$(cat "${TMPDIR:-/tmp}/kb-f-start.pid")"; rm -rf app/fixture-f .next/dev/types .next/types; bun run typecheck; bun run build > "${TMPDIR:-/tmp}/kb-f-build2.log" 2>&1; echo "exit $?"; grep -rl "127.0.0.1:59999" .next/static | wc -l; git status --short | grep -c "fixture-f/"; curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3917/`
Expected: `tsc --noEmit` không in lỗi; `exit 0`; `0`; `0`; `000`: bản build cuối là bản thường, không còn tệp nào của trang fixture, cổng 3917 đã trống.

---

### Task 3: Bước 49, rồi đóng spec

**Files:**

- Modify: `docs/device-checklist.md`, `docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md` (dòng Status)

- [x] **Step 1: Thêm Bước 49 vào cuối danh sách kiểm trên máy**

Nguyên văn, từ dòng tiêu đề tới hết bảng máy:

````markdown
## Bước 49 — Ăn dặm: ghi bữa, phản ứng, sổ món (spec 2026-12-30)

Ăn dặm tự hiện khi bé đủ 6 tháng; trước đó chủ gia đình xem thử được trên máy mình. Trong ngoặc là số của mục đó ở phần 9.2 của spec. Trước mục 2, mọi máy trong nhà mở app, đợi khoảng 30 giây, đóng hẳn rồi mở lại: máy còn bản cũ sẽ lỗi khi chạm vào một bữa ghi kiểu mới. Mục 2–4 ghi dữ liệu thật: làm liền một lượt tới hết mục 6, là mục dọn.

1. (M1) Áp bảng mới lên database thật bằng `bunx supabase db push --linked`. Đã xong 2026-12-30.
2. (M2) Trên máy của chủ gia đình: Cài đặt, nhóm "Ứng dụng", bật "Xem thử Ăn dặm trên máy này". Kỳ vọng: Hôm nay có sáu ô "Ghi nhanh", không nhãn nào bị cắt. Bấm "Ăn dặm", chọn "Cháo", "Thịt lợn", "Bí đỏ". Kỳ vọng: ba ô nhóm sáng, ô "Chất béo" viền đứt, dòng dưới ghi "Đang tập ăn, chưa chấm thiếu." Chọn thêm "Dầu ăn". Kỳ vọng: "Đủ 4 nhóm." Vuốt một hàng món sang trái. Kỳ vọng: hàng đó cuộn, phiếu đứng yên; nếu được thì thử cả trên iPhone 11. "Lưu".
3. (M3) Mở lại phiếu "Ăn dặm", bấm "Thêm món của nhà", khai "Bột gói gạo sữa" có "Tinh bột" và "Đạm", chất dễ dị ứng "Sữa bò", "Lưu món". Kỳ vọng: món có nhãn "của nhà", đang được chọn, và hai ô nhóm sáng. "Lưu". Mở Nhật ký. Kỳ vọng: bữa đầu có "Đủ 4 nhóm" kèm các món mới; bữa bột gói chỉ ghi món mới.
4. (M4) Về Hôm nay. Kỳ vọng: có thẻ nói bé vừa thử bột gói gạo sữa lần đầu. Bấm "Ghi phản ứng", chọn "Mẩn đỏ" và "Sưng mặt, môi, lưỡi hoặc họng". Kỳ vọng: hiện thẻ đỏ có nút "Gọi 115" (đừng bấm gọi). "Lưu". Vào Lớn lên → "Ăn dặm" → "Bé đã thử". Kỳ vọng: "Bột gói gạo sữa" có dấu "!", dòng "Sữa bò" ghi "Có phản ứng".
5. (M5) Xem lần lượt thẻ "Ăn dặm hôm nay" ở Hôm nay, thẻ "Ăn dặm" ở Lớn lên, trang Ăn dặm, "Lộ trình", và hai hàng "Thịt, cá, trứng", "Đủ 4 nhóm" ở trang Chiều cao. Kỳ vọng: không chữ nào bị cắt, màu cam đọc được ở theme đang dùng. Ở "Lộ trình", bấm một món dưới "Tuần này nên thử". Kỳ vọng: phiếu "Ăn dặm" mở ra với món đó đã chọn và nằm trong tầm nhìn; đóng phiếu thì app không hỏi gì.
6. (M6) Dọn. Ở "Bé đã thử", chạm "Bột gói gạo sữa", "Sửa món", đổi tên thành "Bột gói thử", "Lưu món". Kỳ vọng: tên trên trang đổi, bữa trong Nhật ký vẫn ghi tên cũ. Trong Nhật ký, xóa hai bữa và phản ứng vừa ghi. Về "Bé đã thử", chạm "Bột gói thử", "Sửa món", "Xóa món", rồi "Xóa món" lần nữa. Kỳ vọng: món mất. Tắt "Xem thử Ăn dặm trên máy này". Kỳ vọng: Hôm nay trở lại năm ô.
7. (M7) Khi bé sắp được 153 ngày tuổi, mở app hai lần trên từng máy. Kỳ vọng, tới ngày đó: Lớn lên có thẻ "Ăn dặm" ghi số ngày còn lại; trang mở ra có dấu hiệu sẵn sàng và "Lộ trình"; Hôm nay chưa đổi.
8. (M8) Khi bé sắp được 183 ngày tuổi, mở app hai lần trên từng máy. Kỳ vọng, tới ngày đó: sáu ô và các thẻ tự hiện, không phải làm gì; dòng "Xem thử Ăn dặm trên máy này" không còn trong Cài đặt.

Kết quả: Chờ người dùng.

| Máy           | iOS | Kết quả | Ghi chú |
| ------------- | --- | ------- | ------- |
| iPhone 11     |     |         |         |
| iPhone 16     |     |         |         |
| iPhone 17 Pro |     |         |         |
````

Chép khối đó bằng lệnh, không gõ lại:

```bash
python3 - <<'EOF'
plan = open("docs/blueprint/plans/2026-12-31-kim-bun-an-dam-f.md", encoding="utf-8").read()
step = plan.split("````markdown\n")[1].split("````")[0]
path = "docs/device-checklist.md"
text = open(path, encoding="utf-8").read().rstrip("\n")
assert "## Bước 49" not in text
open(path, "w", encoding="utf-8").write(text + "\n\n" + step)
EOF
```

Run: `git diff --numstat docs/device-checklist.md | cut -f1,2 | tr '\t' ' '; grep -c "^## Bước" docs/device-checklist.md; sed -n '/^## Bước 49/,$p' docs/device-checklist.md | grep -o "(M[1-8])" | sort -u | wc -l`
Expected: `21 0` (chỉ thêm dòng); `51`; `8`. Số 49 đã có bước khác dùng rồi thì lấy số kế tiếp còn trống, đổi số trong khối trên và ghi vào Execution Log.

- [x] **Step 2: Soát bảng Requirement Coverage, đặt Status của plan và của spec**

Theo luật 6. Sau plan này mọi plan của spec đều đã dựng, nên dòng Status của spec đổi từ `approved 2026-12-30 (bản sửa 2)` thành `implemented YYYY-MM-DD (bản sửa 2)`.

Run: `bun run typecheck && bun run test; git diff --numstat docs/blueprint/specs/2026-12-30-kim-bun-an-dam-design.md | cut -f1,2 | tr '\t' ' '`
Expected: `tsc --noEmit` không in lỗi; PASS, không test nào đỏ; `1 1`.

Báo cáo nêu riêng: kết quả của Task 2; những gì chỉ kiểm được trên iPhone (Bước 49), vì phép đo chạy trên Chrome chứ không phải Safari; và rằng Status của spec nghĩa là đã dựng, không phải đã kiểm xong. Gộp nhánh vào `main` và đẩy lên cần lời đồng ý riêng của người dùng.

---

## Execution Log

- Task 1: đúng plan. Bốn test (G1, C1–C3), 3553 test xanh; phá thử 12 chỗ trong bốn tệp, test bắt đủ 12.
- Task 2, Step 2: `next start` chạy như một lệnh nền riêng, theo đường dự phòng plan đã ghi. Mọi kết quả khác như Expected.
- Task 2, Step 3, mục 1: đo sau khi có Task 1, trong Chrome 159 rộng 2796 px: `{"done":true,"states":24,"looks":336,"missing":[],"found":[]}`. T20 và A6 đạt, không phải sửa gì. Mục 2: đủ tám kiểu, và cả 24 trạng thái đều có lỗi khi bị phá.
- Task 2, Step 3, mục 3: đọc được ở Tối và Ban đêm. Làm thêm ngoài plan: bảng số ở Task 1 đo vào buổi trưa, mà bức tranh đổi theo buổi, nên đo lại kính đậm ở cả bốn buổi, bé thức và bé ngủ, bảy theme, với thẻ đợt ốm, băng vàng và màu chữ của thẻ lỗi: thấp nhất vẫn 4,85 (dòng nhỏ, Ban đêm, bé ngủ), ở Tối 6,89, các theme sáng 5,92. Cũng xem bằng mắt cả 24 trạng thái ở 375 px, ở Sáng và ở Tối hoặc Ban đêm: không thấy chữ nào bị cắt hay đè.
- Task 3, Step 1: `21 0`, `51`, `8`, như Expected. Trước khi chép đã dò mọi chữ trong ngoặc kép của Bước 49 với mã: chữ nào cũng có trong app, trừ hai tên món do người dùng tự gõ.
- Task 3, Step 2, ngoài plan: soát từng R và T của spec với bảng coverage và dòng ca kiểm của mười ba plan trước. Sót một chỗ: nửa sau của T33 (R126, log phản ứng không đọc được) chỉ được ghi là "đã dựng ở mốc A", không có test ở tầng "Bản ghi". Mã đã đúng, nên chỉ thêm test, không đổi mã app: F/G2 (`components/history/logedit-locked.test.tsx`) và F/G3 (`lib/rules/describeLog.test.ts`). Phá thử 6 chỗ, bắt đủ 6. Commit riêng.
