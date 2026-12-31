# Kim Bun — Sổ kỷ niệm, plan B: trang Sổ kỷ niệm mới Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-31-kim-bun-so-ky-niem-design.md` (approved 2026-12-31)

**Status:** implemented 2026-12-31

**Goal:** Trang Sổ kỷ niệm xếp ảnh theo tháng tuổi: mỗi tháng một ảnh bìa lớn và một lưới ảnh nhỏ, tháng nhiều ảnh thì gộp sau ô "+N". Thanh dung lượng ở đầu trang không còn, chỉ còn một dòng ở cuối. Chạm ảnh vẫn mở màn xem hiện tại; plan C thay nó.

**Architecture:** `PhotosScreen` lấy ảnh, lựa chọn bìa và đường dẫn, đưa qua `photoMonths` (plan A) rồi vẽ mỗi tháng bằng một `MonthBlock`. Một tháng có thể nằm vắt qua hai lô 24 ảnh, nên đường dẫn của cả trang gộp thành một bảng tra bằng `usePhotoLinks`. Màu chữ và lớp tối trên ảnh là biến CSS riêng, vì ảnh sáng như nhau ở mọi theme.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào, không đụng database.

**Nhánh:** `feat/kim-bun-so-ky-niem-b`, tạo từ `main` tại `cabd164`. Mốc đo ở đó: `Test Files  310 passed (310)`, `Tests  3599 passed (3599)`, `tsc` sạch.

**Các plan của spec** (spec §7.9; một unit, mỗi mốc lên `main` riêng được):

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Bản ảnh nhỏ, bảng ảnh bìa, luật xếp theo tháng. Đã trên `main` | `docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-a.md` |
| B | Trang Sổ kỷ niệm mới | tệp này; kịch bản đi thử ở `docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-b-walk.mjs.txt` |
| C | Trang sổ, toàn màn hình, ảnh của lần khám | chưa viết |
| D | Thêm nhiều ảnh | chưa viết |

## How to Execute This Plan

1. Read the spec named above, then this header. The spec says what the software must do; this plan says in what order, in which files, and how each piece is proven.
2. Work the tasks in order, one at a time, ticking each step's box as you finish it. A finished task is a commit point; commit only if the project's instructions or the user ask for commits.
3. In each task, write the tests first: one test per row of the Cases table, with the row's number in the test's name, through the seams the task names. Guard rows (G) must pass against the code as it is. Every other new test must fail before you implement: a test that passes before the code exists is not testing its case. Then implement: satisfy the cases, the task's Interfaces and Notes, and the Global Constraints, and build nothing the task does not ask for. Where a task gives code, use it.
4. Run every `Run:` line and compare it with `Expected:`. When they differ, find out why before changing anything. If your code is wrong, fix the code. A line marked `not run here` is the planner's prediction and may itself be what is wrong (rule 5). Never weaken a case, a test or an Expected line to turn a step green.
5. If the plan is wrong — a path or function that is not there, a case that contradicts the spec or another case, two instructions that conflict — go by the spec where it settles the point, and if the fix stays inside the task and changes nothing a user or caller could observe, make it and add a line to the Execution Log. For anything else, stop and ask, quoting what the plan says and what you found.
6. After the last task, go down the Requirement Coverage table and name, for each requirement and test case, the test that proved it and its result. Then set **Status** to `implemented YYYY-MM-DD` (and the spec's Status too, once every plan for that spec is implemented) and report: what was built, each Execution Log line, every behaviour you had to decide because no case, note or spec line settled it, and anything you could not verify.

## Global Constraints

Chép nguyên văn mục 6 của spec:

- Chạy trên iPhone 11 iOS 16.3, cả trong Safari và app cài ra màn hình chính. Không dùng tính năng chỉ có từ iOS 16.4, trong đó có `HTMLInputElement.showPicker()`.
- Không thêm thư viện.
- Chữ trên màn hình là tiếng Việt, đúng từng chữ như trong spec này.
- Vùng chạm tối thiểu 44 × 44 px.
- Màu lấy từ token của 7 theme. Ngoại lệ: chữ và lớp tối phủ lên ảnh, nền của toàn màn hình (R33, R37, R70). Ở Ban đêm không có chữ hay icon màu trắng.
- Thêm, sửa, xóa ảnh, đặt bìa và gửi ảnh đều cần mạng, không qua outbox.
- Repo công khai: không ghi ảnh, tên ảnh hay ngày thật của gia đình vào mã, test và tài liệu.
- Migration do người dùng tự chạy bằng `bunx supabase db push --linked`.
- Nhà phát triển đọc hướng dẫn trong `node_modules/next/dist/docs/` trước khi viết mã Next.js (`AGENTS.md`).

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- Tên mỗi test mới bắt đầu bằng số dòng của nó, ví dụ `B/C7: …`. Số chạy liền qua cả plan: G1–G3, C1–C22.
- `lib/themeGuard.test.ts` cấm các lớp như `text-white`, `bg-black/60` và mã màu hex trong mọi tệp `.tsx`, kể cả tệp test. Màu trên ảnh chỉ dùng ba lớp `photo-ink`, `photo-shade`, `photo-dim` của Task 1.
- Bản vẽ: https://claude.ai/artifact/3u8QtPhw4iHupPJ6PmSGqE, trang "Đã chốt", khung "Sổ kỷ niệm".
- Mọi lệnh `supabase` ở đây chỉ đụng máy chủ cục bộ trong Docker. Không đọc tệp `.env*` nào.
- Không sửa tệp plan và `docs/device-checklist.md` bằng công cụ có định dạng khi lưu (nó dàn lại cả bảng cũ): dùng lệnh shell.
- Đẩy lên `main` là triển khai: cần lời đồng ý của người dùng.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Trang xếp theo tháng tuổi | Mở Sổ kỷ niệm thấy từng tháng: ảnh bìa, lưới ảnh nhỏ, ô "+N" bung tại chỗ; chạm ảnh nào mở ảnh đó | R8 và R17 trên giao diện, R18, R33–R38; R82 (`MemoryCard`, `MemoryBatch`); T7 (ô vẽ), T13, T15; T14 (truy vấn bìa lỗi) |
| 2 — Dung lượng và các trạng thái | Không còn thanh dung lượng; dòng cuối trang, câu báo khi sắp đầy, khung chờ mới | R30–R32, R39, R40; T12, T14 (các trạng thái) |
| 3 — Kiểm cuối | Trang chạy thật với 16 ảnh giả ở hai cỡ điện thoại và bảy theme; checklist có Bước 50 | T27, T28 (phần danh sách); R112–R114, R116 (luật đã có test ở plan A, thấy trên trang) |
| Not in this plan | | R41–R68, R70–R77, R80, R81, phần còn lại của R82, R110, R111 ở trang sổ, R115, T16–T23, T28 (trang sổ): plan C. R90–R104, T24–T26: plan D. M2, M8: người dùng, theo Bước 50. M1 người dùng đã chạy. M3–M7: khi có plan C, D |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R18: "giữ `placeholderData` như hiện tại" | Trong lúc ký lại, trang dùng các đường dẫn đã có trong bộ nhớ đệm, dưới bất kỳ lô nào | `keepPreviousData` không chạy khi đọc nhiều lô bằng `useQueries`. Đã thử với bản đang cài: thêm một ảnh thì mọi lô mất đường dẫn, mọi ô trắng; lấy từ bộ nhớ đệm thì các ô cũ còn nguyên | assistant |
| R18 không nói đường dẫn cũ tới đâu thì thôi dùng | Quá 55 phút thì không dùng để tạm thay | Đường dẫn sống 60 phút, bộ nhớ đệm giữ 55 phút, nhưng app còn chép bộ nhớ đệm xuống máy nên có thể gặp đường dẫn đã chết | gap filled — assistant |
| R31 chỉ nói mức `warn`, `full` | Câu báo hiện cả khi danh sách đang tải, trống hoặc lỗi, miễn đã biết dung lượng | Câu đó nói về kho ảnh, không về danh sách | gap filled — assistant |
| R32: "{n} ảnh" | Số có dấu chấm hàng nghìn: "1.234 ảnh" | Như số MB đang ghi | gap filled — assistant |
| — | Bỏ trường `percent` của `usage()` | Chỉ thanh dung lượng dùng nó, và thanh đó không còn | assistant |

## Contracts with Other Plans

**Consumes, đã trên `main` (plan A):** `photoMonths`, `foldRest`, `photoPaths`, `photoLink`, `photoBatches`, `memoryLabel`, `type PhotoMonth` (`lib/rules/photos.ts`); `usePhotoCovers` (`lib/data/photos.ts`).

**Produces, cho plan C:** `usePhotoLinks(photos)`; `MonthBlock` gọi `onOpen(photo)`; ba lớp CSS `photo-ink`, `photo-shade`, `photo-dim`. Plan C thay `PhotoViewer` ở đúng chỗ `PhotosScreen` đang vẽ nó.

---

### Task 1: Trang xếp theo tháng tuổi

**Files:**

- Create: `components/photos/MonthBlock.tsx`, `lib/ui/photoShade.ts`
- Modify: `app/globals.css`, `lib/data/photos.ts`, `components/photos/PhotosScreen.tsx`
- Delete: `components/photos/MemoryCard.tsx`, `components/photos/memorycard.test.tsx`
- Test: `components/photos/monthblock.test.tsx` (mới), `lib/data/photoLinks.test.ts` (mới), `lib/ui/photoShade.test.ts` (mới), `components/photos/photos.test.tsx`

**Interfaces:**

- Produces:

```ts
// lib/data/photos.ts
// R17, R18: the links of every photo of the page, signed in runs of 24. While a run is being
// signed, the links the cache already has for its photos stand in.
export function usePhotoLinks(photos: readonly { storage_path: string }[]): Record<string, string>;
export function knownLinks(client: QueryClient, paths: readonly string[], now: number): Record<string, string>;

// components/photos/MonthBlock.tsx: one month of the page (R33–R38).
export function MonthBlock(props: {
  month: PhotoMonth<PhotoRow>; links: Record<string, string>; open: boolean;
  onUnfold: () => void; onOpen: (photo: PhotoRow) => void;
}): ReactElement;
```

- [x] **Step 1: Màu trên ảnh, đúng từng chữ**

Trong `app/globals.css`, ngay sau khối `:root[data-theme="night"] { … }` đang có:

```css
/* Spec 2026-12-31 R33, R34, R37: words over a photo. Not theme tokens: a photo is as
   bright in one theme as in another, and only Ban đêm may not show white. The same
   numbers are in lib/ui/photoShade.ts, where their contrast is checked. */
:root {
  --photo-ink: #ffffff;
  --photo-shade: linear-gradient(to top, rgb(20 12 18 / 0.8), rgb(20 12 18 / 0.58) 74px, rgb(20 12 18 / 0));
  --photo-dim: rgb(20 12 18 / 0.6);
}
:root[data-theme="night"] {
  --photo-ink: var(--color-ink);
  --photo-shade: linear-gradient(to top, rgb(10 7 5 / 0.94), rgb(10 7 5 / 0.8) 74px, rgb(10 7 5 / 0));
  --photo-dim: rgb(10 7 5 / 0.88);
}
```

và cạnh `@utility glass`:

```css
@utility photo-ink {
  color: var(--photo-ink);
}
@utility photo-shade {
  background-image: var(--photo-shade);
}
@utility photo-dim {
  background-color: var(--photo-dim);
}
```

`lib/ui/photoShade.ts`:

```ts
import { THEMES } from "./tokens";

// The numbers of --photo-* in app/globals.css. foot: at the bottom edge; middle: SHADE_MIDDLE_PX above it.
export const SHADE_MIDDLE_PX = 74;
export const PHOTO_SHADE = {
  day: { ink: "#FFFFFF", colour: "20 12 18", foot: 0.8, middle: 0.58, dim: 0.6 },
  night: { ink: THEMES.night.ink, colour: "10 7 5", foot: 0.94, middle: 0.8, dim: 0.88 },
} as const;
```

- [x] **Step 2: Viết test cho từng dòng, xem chúng đỏ**

**Test seams:** `photoLinks.test.ts`: TanStack Query thật; một component nhỏ dựng bằng `createElement` in kết quả của `usePhotoLinks`, vẽ bằng `renderToStaticMarkup` trong `QueryClientProvider`; đường dẫn đã có đặt bằng `client.setQueryData(key, data, { updatedAt })`; client Supabase giả không bao giờ trả lời. `monthblock.test.tsx`: `renderToStaticMarkup`; lần bấm gọi `onClick` đọc từ cây phần tử, như `components/photos/memorycard.test.tsx:65-80` đang làm. `photos.test.tsx`: các hàm giả đang có, `usePhotoUrls` thay bằng `usePhotoLinks` và thêm `usePhotoCovers`; dòng có bấm dùng `withKeptState` (`components/ui/testState.ts`). Ngày sinh trong hai tệp sau là "2026-08-15"; ảnh "tháng 4" có ngày chụp từ "2026-12-15" tới "2027-01-14".

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | — | các test đang có của `PhotoViewer`, `PhotoEditForm`, `viewedPhoto`, và bốn test đầu trang, trống, mất mạng, "không có biểu mẫu sẵn" của `PhotosScreen` | vẫn xanh, không sửa câu mong đợi nào | màn xem cũ, R30, R40 |
| C1 | 30 ảnh, bộ nhớ đệm trống | vẽ `usePhotoLinks` | kết quả `{}`; bộ nhớ đệm có đúng hai truy vấn, khóa `["photo-urls", …]` với 48 rồi 12 đường dẫn, đúng thứ tự của `photoPaths` | R17; T7 |
| C2 | 30 ảnh cũ, hai lô của chúng đã có đường dẫn; thêm một ảnh mới ở đầu | vẽ `usePhotoLinks` với 31 ảnh | có đủ đường dẫn tệp gốc và bản nhỏ của cả 30 ảnh cũ; ảnh mới chưa có | R18; T7 |
| C3 | như C2, hai lô cũ có tuổi 54 phút; rồi 56 phút | như C2 | lần đầu như C2; lần sau không ảnh nào có đường dẫn | R18 |
| C4 | 30 ảnh; lô đầu đã có đường dẫn, lô sau chưa | vẽ `usePhotoLinks` | đủ đường dẫn của 24 ảnh đầu, không của 6 ảnh sau | R17 |
| C5 | tháng 4 có 12 ảnh, bìa tên "Ngồi vững", có cả hai đường dẫn | vẽ `MonthBlock` | nút đầu tiên có `aria-label` "4 tháng tuổi, 12 ảnh, ảnh bìa: Ngồi vững"; trong nó là "4 tháng tuổi" và "12 ảnh · Ngồi vững"; nút có `rounded-[26px]`; ảnh dùng **tệp gốc**, có `aspect-square`, `object-[50%_25%]`, `loading="lazy"`, `alt=""`; chữ nằm trong khối có `photo-shade` và `photo-ink` | R17, R33, R34, R38; T13 |
| C6 | bìa không tên, không ghi chú, ngày chụp "2026-12-20" | vẽ | chữ là "12 ảnh", không có "·"; `aria-label` "4 tháng tuổi, 12 ảnh, ảnh bìa: Ảnh ngày 2026-12-20" | R34, R38; T13 |
| C7 | bìa có tên 60 ký tự | vẽ | dòng "12 ảnh · …" có lớp `truncate`, chữ trong HTML còn đủ 60 ký tự | R34 |
| C8 | tháng có 1 ảnh; tháng có 4 ảnh | vẽ | tháng đầu chỉ có một nút, không có `grid-cols-4`; tháng sau có một lưới `grid-cols-4 gap-1.5` với ba nút theo đúng thứ tự của `rest`, mỗi nút có `rounded-[14px]` và `aria-label` là `memoryLabel` của ảnh đó, ảnh trong nó có `aspect-square`, `object-[50%_25%]`, `loading="lazy"` | R35, R38; T13 |
| C9 | ba ô: có cả hai đường dẫn; chỉ có tệp gốc; chưa có gì. Bìa cũng chưa có gì | vẽ | ô một dùng bản nhỏ, ô hai dùng tệp gốc, ô ba và bìa là khung `aria-hidden` vuông cùng chỗ, không có `<img>`; chữ trên bìa vẫn còn | R17; T7 |
| C10 | `rest` có 11 ảnh; `open` là `false`, rồi `true` | vẽ | lần đầu tám nút, nút thứ tám có `aria-label` "Hiện thêm 4 ảnh của 4 tháng tuổi", chữ "+4" trong khối `photo-dim photo-ink`; lần sau mười một nút, không có "+" | R25, R36, R37; T13 |
| C11 | như C10, `open` là `false` | bấm bìa; bấm ô thứ hai; bấm "+4" | `onOpen` nhận ảnh bìa; `onOpen` nhận ảnh thứ hai của `rest`; `onUnfold` được gọi một lần, `onOpen` không được gọi thêm | R36, R38; T13 |
| C12 | năm ảnh ở tháng 4, 4, 3, 3, 0, ảnh thứ hai có tên "A"; `usePhotoCovers` trả ảnh đầu tiên | vẽ `PhotosScreen` | ba khối theo thứ tự "4 tháng tuổi", "3 tháng tuổi", "Dưới 1 tháng tuổi"; bìa của tháng 4 là ảnh đầu tiên; `usePhotoCovers` được gọi với mã của bé, `usePhotoLinks` với cả năm ảnh | R33, R17; T13 |
| C13 | như C12 nhưng `usePhotoCovers` trả lỗi, `data` là `undefined` | vẽ `PhotosScreen` | đủ ba khối; bìa của tháng 4 là ảnh "A"; không có `role="alert"` | R8; T14 |
| C14 | tháng 4 và tháng 3 mỗi tháng 12 ảnh | bấm "+4" của tháng 4, vẽ lại | tháng 4 có 12 nút, tháng 3 vẫn có 9 nút với "+4" của nó | R36; T13 |
| C15 | hai ảnh, có đường dẫn | bấm ảnh không phải bìa, vẽ lại | màn xem mở đúng ảnh đó với **tệp gốc** | R38 |
| C16 | `PHOTO_SHADE`, phủ lên ảnh trắng `#FFFFFF`; độ đậm ở độ cao `y` px là `foot + (middle − foot) × y / 74` | tính tương phản cho `day` và `night` | dòng nhỏ (tới 35 px) ít nhất 4,5; nhãn tháng (tới 69 px) ít nhất 3; chữ "+N" trên `dim` ít nhất 4,5 | R33, R34, R37; T15 |
| C17 | `app/globals.css` | đọc hai khối `--photo-*` | chuỗi dựng từ `PHOTO_SHADE` có mặt đúng từng số cho cả hai, và `--photo-ink` của Ban đêm là `var(--color-ink)` | R34; T15 |

Run: `bunx vitest run components/photos lib/data/photoLinks.test.ts lib/ui/photoShade.test.ts`
Expected (not run here): G1 xanh sau khi đổi các hàm giả; C16, C17 xanh (Step 1 đã làm chúng); C1–C15 đỏ

- [x] **Step 3: Viết `usePhotoLinks`, `MonthBlock`, và nối vào trang**

Notes:

- `usePhotoLinks` dùng `useQueries` trên `photoBatches(photos)`; tách phần chung của `usePhotoUrls` ra một hàm trả tùy chọn của truy vấn để hai bên không lệch nhau. `usePhotoUrls` còn được Mốc phát triển và lần khám dùng: giữ nguyên khóa và cách chạy.
- `placeholderData` của mỗi lô là `() => knownLinks(client, paths, Date.now())`: đọc mọi truy vấn `["photo-urls", …]` trong bộ nhớ đệm, bỏ những cái có `state.dataUpdatedAt` quá 55 phút, nhặt các đường dẫn cần; cùng một tệp có hai đường dẫn thì lấy cái mới hơn. Hàm `combine` gộp `data` của các lô, bỏ qua lô chưa có, và đặt ngoài hook để kết quả không đổi tham chiếu ở mỗi lần vẽ.
- Đường dẫn của `PhotoViewer` lấy từ `photoLink(links, viewed, "full")` lúc vẽ, không giữ bản lúc chạm nữa.
- Khối bìa: một `<button>` `relative` bo `rounded-[26px] overflow-hidden`; khối chữ `absolute inset-x-0 bottom-0 pt-[70px] px-[18px] pb-4`, nhãn `text-[26px] leading-8 font-bold`, dòng nhỏ `text-[14px] leading-[19px]`. Bìa và lưới cách nhau 6 px, các tháng cách nhau 18 px.
- Các test cũ mô tả thẻ 5:3, một cột 16 px, lô 24 đường dẫn trong `photos.test.tsx:143-185` nói về giao diện đã bỏ: thay bằng các dòng trên. Test "loading: two card-sized blocks" còn đòi `usePhotoUrls` không được gọi: nay là `usePhotoLinks` được gọi với danh sách rỗng, phần còn lại của nó để Task 2 thay.

- [x] **Step 4: Chạy lại, xem chúng xanh**

Run: `bunx vitest run components/photos components/milestones components/illness lib/data lib/ui lib/themeGuard.test.ts & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0; `git grep -n MemoryCard -- components lib` không ra dòng nào

### Task 2: Dung lượng và các trạng thái

**Files:**

- Modify: `lib/rules/photos.ts` (`usage`, thêm `storageLine`), `components/photos/PhotosScreen.tsx`
- Test: `lib/rules/photos.test.ts`, `components/photos/photos.test.tsx`

**Interfaces:**

- Produces: `storageLine(count: number, totalBytes: number | undefined): string` trong `lib/rules/photos.ts` — dòng cuối trang của R32.

**Test seams:** như `photos.test.tsx` đang có; `usePhotosUsage` giả trả được cả `data: undefined`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G2 | — | test đang có của `usage()` cho chữ và mức | xanh, chỉ bỏ hai chỗ nói tới `percent` | R31 |
| G3 | danh sách đang chờ mạng; danh sách lỗi; danh sách rỗng | vẽ trang | "Cần mạng để tải ảnh."; thẻ lỗi có "Thử lại"; "Chưa có kỷ niệm nào.", như trước | R40; T14 |
| C18 | 16 ảnh, 6 MB; 1 ảnh, chưa biết dung lượng; 1.234 ảnh, 900 MB | `storageLine` | "16 ảnh · đã dùng 6 MB / 1 GB"; "1 ảnh"; "1.234 ảnh · đã dùng 900 MB / 1 GB" | R32; T12 |
| C19 | ba ảnh, 6 MB | vẽ trang | không còn thanh (`h-2 overflow-hidden`), không có `role="status"`; phần tử cuối của `<main>` là "3 ảnh · đã dùng 6 MB / 1 GB" với `text-[13px]`, `text-muted`, `text-center` | R31, R32; T12 |
| C20 | ba ảnh; dung lượng chưa biết; rồi 900 MB; rồi 1000 MB | vẽ trang | lần một: dòng cuối "3 ảnh", có nút "Thêm"; lần hai: `role="status"`, `text-danger`, "Đã dùng 900 MB / 1 GB. Sắp đầy dung lượng." nằm sau đầu trang và trước tháng đầu, có "Thêm"; lần ba: câu "Đã đầy…" của `usage`, không có "Thêm" | R30–R32; T12 |
| C21 | danh sách rỗng, 900 MB | vẽ trang | có câu báo và "Chưa có kỷ niệm nào."; không có dòng "… ảnh" ở cuối | R31, R32; T12 |
| C22 | đang tải, chưa có gì | vẽ trang | hai khối, mỗi khối một khung vuông `rounded-[26px]` rồi một hàng `grid-cols-4` có bốn khung vuông `rounded-[14px]`; không còn `aspect-[5/4]`; không có dòng cuối | R39; T14 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/photos.test.ts components/photos/photos.test.tsx`
Expected (not run here): G2, G3 xanh; C18–C22 đỏ

- [x] **Step 2: Bỏ thanh, thêm câu báo, dòng cuối và khung chờ**

Notes:

- Phân biệt "chưa biết" với 0: `usePhotosUsage().data` là `undefined` thì `storageLine` nhận `undefined`, còn mức vẫn là `ok` nên "Thêm" vẫn hiện, như hiện nay.
- Bảng màu `BAR` và trường `percent` không còn ai dùng: xóa.
- Ba test cũ của `photos.test.tsx` nói về thanh dung lượng, kho đầy có `bg-danger`, và khung chờ `aspect-[5/4]`: thay bằng C19, C20, C22.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules/photos.test.ts components/photos components/illness & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 3: Kiểm cuối mốc B

**Files:** `docs/device-checklist.md` (thêm Bước 50).

- [x] **Step 1: Cả bộ test, kiểu và build**

Run, song song được: `bunx vitest run`; `bun run typecheck && bun run build`
Expected (not run here): không test nào đỏ; `tsc` và build thoát 0. Nếu `next build` thoát ngay với một thông báo về bản vá bảo mật thì chạy lại một lần

- [x] **Step 2: Mở trang thật với 16 ảnh giả**

Các lệnh và đoạn mã của bước này đã chạy thử ngày 2026-12-31 trên trang cũ. `W` là một thư mục tạm ngoài repo; mọi lệnh chạy từ gốc repo.

Run:

```bash
cp docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-b-walk.mjs.txt "$W/walk.mjs"
bunx supabase start -x studio,realtime,edge-runtime,logflare,vector,imgproxy,mailpit,postgres-meta,supavisor
bunx supabase migration up --local
bun "$W/walk.mjs" setup   # in ra một dòng lệnh để chạy trong trang
```

Rồi chạy nền, giữ mã tiến trình để tắt sau:

```bash
KEY="$(bunx supabase status -o json 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin)["ANON_KEY"])')"
echo $$ > "$W/next.pid" && NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY="$KEY" exec node node_modules/next/dist/bin/next dev -p 3917
```

Mở `http://localhost:3917/offline` bằng Claude in Chrome (không nối được thì hỏi người dùng về khung Browser trong app). Chạy trong trang dòng mà `setup` in ra, rồi đoạn mà `bun "$W/walk.mjs" page-seed` in ra. Sau đó mở `http://localhost:3917/anh` và chạy `[...new Set(performance.getEntriesByType("resource").map((e) => new URL(e.name).host))].join()`.

Expected: `true`; `16`; hai máy chủ `localhost:3917,127.0.0.1:54321`. **Có tên máy chủ nào khác thì dừng ngay.**

- [x] **Step 3: Đo ở hai cỡ điện thoại và bảy theme, rồi nhìn**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-frames` in ra: nó vẽ trang hai lần, 390 × 844 và 375 × 812, và đo ở từng theme.

Expected (not run here): ở cả bảy theme và hai cỡ: `width` 390 và 375, `wide` `false`, `buttons` 14 ("Thêm", 9 của tháng 4, 3 của tháng 3, 1 của tháng đầu), `cut` chỉ có một mục bắt đầu bằng "3 ảnh · Lần đầu" (tên 60 ký tự, cắt bằng dấu ba chấm là chủ ý)

Rồi chụp màn hình ở theme `lavender` và `night` (đặt `dataset.theme` của hai khung) và so với bản vẽ. Kỳ vọng: bìa của "4 tháng tuổi" là ảnh số 5 (người nhà đã chọn), chữ dưới nó chỉ là "12 ảnh"; bìa của "3 tháng tuổi" là ảnh số 14; ô cuối của tháng 4 ghi "+4"; hình tròn (khuôn mặt) và số trong nó thấy trọn ở mọi ô, kể cả ảnh dọc; ở `night` không có chữ trắng.

- [x] **Step 4: Bung, thêm một ảnh, xem ô cũ có chớp không**

Mở lại `/anh`, chạy trong trang đoạn mà `bun "$W/walk.mjs" page-add` in ra: nó bung các tháng, thêm một ảnh bằng phiếu hiện tại, và đếm số ảnh thấy được trong lúc đó.

Expected (not run here): `{ before: 16, least: 16, after: 17 }`. `least` nhỏ hơn 16 là các ô cũ đã trắng: R18 hỏng

Chạm một ô: màn xem mở đúng ảnh có số đó.

- [x] **Step 5: Dọn, kể cả khi bước trên hỏng**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-clean` in ra (trả "clean page"), đóng tab. Sau đó:

Run: `bun "$W/walk.mjs" clean; kill "$(cat "$W/next.pid")"; bunx supabase stop; git status --short`
Expected: `clean`; các container `…_bun-kid` dừng; `git status` chỉ nêu tệp của plan này

- [x] **Step 6: Thêm Bước 50 vào checklist**

Nối vào cuối `docs/device-checklist.md` bằng lệnh shell, đúng từng chữ; plan C và D sẽ thêm mục của chúng vào cùng bước này:

```markdown

## Bước 50 — Sổ kỷ niệm dễ xem ảnh (spec 2026-12-31)

Trong ngoặc là số của mục đó ở phần 9.2 của spec. Trước mục 2, mọi máy trong nhà mở app, đợi khoảng một phút, đóng hẳn rồi mở lại để có bản mới.

1. (M1) Áp bảng ảnh bìa lên database thật bằng `bunx supabase db push --linked`. Đã xong 2026-12-31.
2. (M2) Lớn lên → "Sổ kỷ niệm". Kỳ vọng: ảnh cũ còn đủ và nằm đúng tháng tuổi; mỗi tháng có một ảnh bìa lớn, các ảnh khác là ô nhỏ ở dưới; cuối trang có dòng "… ảnh · đã dùng … MB / 1 GB". Ảnh bìa nào cắt mất mặt thì ghi lại.
3. Thêm một ảnh. Kỳ vọng: ảnh vào đúng tháng, các ảnh đang có không chớp trắng. Chạm ảnh đó, xóa nó.
4. (M8, phần danh sách) Bật "Ban đêm". Kỳ vọng: trang không có chữ trắng, chữ trên ảnh bìa vẫn đọc rõ.

Kết quả: Chờ người dùng.

| Máy           | iOS | Kết quả | Ghi chú |
| ------------- | --- | ------- | ------- |
| iPhone 11     |     |         |         |
| iPhone 16     |     |         |         |
| iPhone 17 Pro |     |         |         |
```

Run: `git diff --stat docs/device-checklist.md`
Expected: chỉ có dòng thêm, không dòng nào bị xóa

---

## Execution Log

- **2026-12-31, Task 1:** đúng plan. C1–C15 đỏ trước khi viết mã, C16, C17 và G1 xanh. Một thay đổi nhỏ ngoài danh sách tệp: `photoBatches` (`lib/rules/photos.ts`) nay nhận `readonly T[]`, vì `usePhotoLinks` nhận danh sách `readonly`. Thêm một test thứ hai mang tên B/C3 cho câu "cùng một tệp có hai đường dẫn thì lấy cái mới hơn" ở phần Notes. G1 và G2 mang tên bằng cách thêm số vào tên test hoặc nhóm test cũ, không đổi câu mong đợi nào ngoài hai chỗ `percent`.
- **2026-12-31, Task 2, Step 1:** `Expected` ghi G2 xanh; thật ra nó đỏ cho tới khi trường `percent` bị xóa, vì `toEqual` so cả đối tượng. `Expected` ghi C21 đỏ; thật ra nó xanh trên mã cũ, vì trang cũ cũng hiện câu báo khi danh sách rỗng. Thêm vào C21 một câu "không còn thanh dung lượng" thì nó đỏ đúng lý do; phá thử điều kiện của dòng cuối trang thì C21 cũng đỏ.
- **2026-12-31, Task 2, Step 2:** xóa thêm hằng `QUOTA_BYTES`: chỉ `percent` dùng nó. Bốn ô chờ nhỏ viết là `rounded-[14px]!`, vì lớp gốc `rounded-[16px]` của `Skeleton` đứng sau trong CSS và sẽ thắng.
- **2026-12-31, ngoài plan:** phá thử 28 chỗ trong `MonthBlock.tsx`, `PhotosScreen.tsx`, `lib/data/photos.ts`, `lib/rules/photos.ts` và `app/globals.css`, test bắt đủ 28.
- **2026-12-31, Task 3, Step 1:** đúng plan. `Test Files  312 passed (312)`, `Tests  3615 passed (3615)`; `tsc` và build thoát 0.
- **2026-12-31, Task 3, Step 2 và 3:** đúng plan. `true`, `16`, đúng hai máy chủ. Ở cả bảy theme và hai cỡ: `width` 390 và 375, `wide` `false`, `buttons` 14, `cut` chỉ có "3 ảnh · Lần đầu đi công ". Đo ở 390 px: bìa 358 × 358, ô nhỏ 85 × 85, khe 6 px, hai tháng cách nhau 18 px, lớp tối cao 139 px (chữ 69 và 70 ở trên), khớp bản vẽ; bìa dùng `object-position` 25% theo spec, bản vẽ dùng 12%. Ở `night` không chữ nào màu trắng. Ảnh hỏng đường dẫn thì ô vẫn giữ cỡ vuông.
- **2026-12-31, Task 3, Step 4:** `{ before: 16, least: 16, after: 17 }`, đúng plan. Ngay sau đó trong Chrome có thêm máy chủ `fonts.googleapis.com` (phông Roboto, do một thẻ `<link>` trong `<head>`), nên dừng ngay, dọn trang và đóng tab. Mã của app và bản build không có chỗ nào nhắc tới nó; trang lúc đó có phần tử của ba tiện ích Chrome (MaxAI, DDict, Grammarly), nên nhiều khả năng là của tiện ích, chưa chứng minh là cái nào. Hỏi người dùng rồi làm nốt trong khung Browser của app, nơi không có tiện ích: chỉ hai máy chủ cục bộ; chạm ô số 7 thì màn xem mở đúng ảnh 7, bằng tệp gốc; bấm "+5" thì tháng 4 có 13 nút, hai tháng kia giữ nguyên 3 và 1.
- **2026-12-31, để ý:** thêm một ảnh thì mọi lô được ký lại, nên mọi ảnh đang hiện đổi đường dẫn và tải lại một lần, như trang cũ. `least` chỉ đếm thẻ ảnh, không đo được mắt có thấy chớp không: xem ở mục 3 của Bước 50.
- **2026-12-31, đối chiếu Requirement Coverage:** mọi dòng dưới đây xanh. R8: B/C13. R17: B/C1, C4 (ký), C5, C9, C12 (vẽ). R18: B/C2, C3 và Step 4. R30: B/G1, C20. R31: B/G2, C19–C21. R32: B/C18–C21. R33: B/C5, C12, C16. R34: B/C5–C7, C16, C17. R35: B/C8. R36: B/C10, C11, C14. R37: B/C10, C16. R38: B/C5, C6, C8, C11, C15. R39: B/C22. R40: B/G1, G3. R82, phần `MemoryCard` và `MemoryBatch`: đã xóa, `git grep` không còn dòng nào. T7: B/C1, C2, C9. T12: B/C18–C21. T13: B/C5, C6, C8, C10–C12, C14. T14: B/G3, C13, C22. T15: B/C16, C17. T27 cho mốc B: Step 1. T28, phần danh sách: Step 2–4. R112–R114: luật có test ở plan A (A/C35–C37, A/C31); trang thật chỉ cho thấy ảnh người nhà chọn làm bìa. R116: test của Mốc phát triển và ô Sổ kỷ niệm vẫn xanh, không phải sửa.
