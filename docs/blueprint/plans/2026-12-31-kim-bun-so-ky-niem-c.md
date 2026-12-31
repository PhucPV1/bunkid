# Kim Bun — Sổ kỷ niệm, plan C: trang sổ, toàn màn hình, ảnh của lần khám Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-31-kim-bun-so-ky-niem-design.md` (approved 2026-12-31)

**Status:** implemented 2026-12-31

**Goal:** Chạm một ảnh trong Sổ kỷ niệm thì mở trang sổ: ảnh hiện trọn, vuốt sang ảnh kế, bốn nút Sửa, Đặt làm bìa, Gửi, Xóa ở dưới. Chạm ảnh lần nữa thì ảnh ra toàn màn hình và chụm phóng to được. Ảnh đơn thuốc của lần khám mở thẳng toàn màn hình.

**Architecture:** `PhotoZoom` là lớp toàn màn hình dùng chung cho Sổ kỷ niệm và lần khám; cử chỉ của nó là hàm thuần `zoomStep`. `PhotoBook` là một `<dialog>` riêng, giữ mã ảnh đang xem và các việc ghi; phần vẽ tách thành `PhotoBookView` không có hook để test được. Phiếu "Sửa ảnh" và `PhotoZoom` là anh em của trang sổ; hộp hỏi xóa nằm trong trang sổ.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào, không đụng database.

**Nhánh:** `feat/kim-bun-so-ky-niem-c`, tạo từ `main` tại `238c22a`. Mốc đo ở đó: `Test Files  312 passed (312)`, `Tests  3615 passed (3615)`, `tsc` sạch.

**Các plan của spec** (spec §7.9; một unit, mỗi mốc lên `main` riêng được):

| Plan | Nội dung | File |
| --- | --- | --- |
| A, B | Bản ảnh nhỏ, bảng ảnh bìa, luật xếp tháng; trang Sổ kỷ niệm mới. Đã trên `main` | `docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-a.md`, `-b.md` |
| C | Trang sổ, toàn màn hình, ảnh của lần khám | tệp này; kịch bản đi thử ở `docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-c-walk.mjs.txt` |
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

- Tên mỗi test mới bắt đầu bằng số dòng của nó, ví dụ `C/C7: …`. Số chạy liền qua cả plan: G1–G2, C1–C38.
- `lib/themeGuard.test.ts` cấm lớp màu cố định (`text-white`, `bg-black`) và mã màu hex trong mọi tệp `.tsx`, kể cả tệp test.
- Không gộp nhánh giữa chừng: từ Task 2 tới hết Task 3 trang sổ chưa có Sửa và Xóa.
- Bản vẽ: https://claude.ai/artifact/3u8QtPhw4iHupPJ6PmSGqE, trang "Đã chốt", các khung "Xem từng trang", "Chạm vào ảnh: toàn màn hình", "Sửa một ảnh".
- Mọi lệnh `supabase` ở đây chỉ đụng máy chủ cục bộ trong Docker. Không đọc tệp `.env*` nào.
- Không sửa tệp plan và `docs/device-checklist.md` bằng công cụ có định dạng khi lưu: dùng lệnh shell.
- Đẩy lên `main` là triển khai: cần lời đồng ý của người dùng.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Toàn màn hình, ảnh của lần khám | Chạm ảnh đơn thuốc: ảnh ra toàn màn hình, chụm phóng to, chạm để đóng | R70–R76, R80, R81; T22, T23 |
| 2 — Trang sổ | Chạm ảnh trong Sổ kỷ niệm: ảnh hiện trọn, vuốt hay chạm mép để lật, chạm ảnh thì ra toàn màn hình | R41–R53, R77, R82, R110, R111; T16, T17 |
| 3 — Sửa và xóa | Sửa tên, ngày chụp, ghi chú; xóa xong thì hiện ảnh kế | R54–R57, R64, R65, R67, R68; R66 (luật có test ở plan A, thấy trên trang ở Task 5); T18 (Sửa, Xóa), T20, T21 |
| 4 — Đặt làm bìa và Gửi | Ai trong nhà cũng đặt được bìa và gửi được ảnh | R58–R63, R115; T18 (bìa), T19 |
| 5 — Kiểm cuối | Trang thật ở hai cỡ điện thoại, bảy theme, bốn tỉ lệ ảnh; Bước 50 thêm mục | T27, T28 (trang sổ), R116 |
| Not in this plan | | R90–R104, T24–T26: plan D. M3–M5, M8: người dùng, theo Bước 50. M6, M7: khi có plan D |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R70: nút "Đóng" trắng trên nền trắng 18%; ở Ban đêm `accent-text` trên `accent-tint` | Nền nút là `photo-dim`, icon là `photo-ink` (hai lớp của plan B): nền tối mờ, icon trắng; ở Ban đêm icon màu `ink` | Đã tính: trên ảnh sáng, nút theo spec chỉ có tương phản 1,0 (Ban đêm 1,7), tức là không thấy nút. Cách của plan được ít nhất 5,0 trên cả ảnh trắng lẫn nền đen | assistant |
| R43 không nói vuốt mạnh thì đi mấy ảnh | Mỗi cú vuốt sang đúng một ảnh | Xem ảnh thì không muốn lỡ tấm nào | gap filled — assistant |
| R61, R62 không nói khi bảng chia sẻ hỏng vì lý do khác | Tải tệp về máy như R62 | Người dùng vẫn có được ảnh | gap filled — assistant |
| R56, R57 không nói dòng nào thắng khi vừa mất mạng vừa có lỗi | Dòng mất mạng thắng | Nó giải thích vì sao các nút tắt | gap filled — assistant |
| R46: tên trình đọc màn hình của nút phủ ảnh không có trong spec | "Xem toàn màn hình"; ảnh có `alt` là `memoryLabel`; hộp toàn màn hình có tên "Ảnh toàn màn hình" | Nút phải có tên đọc được | gap filled — assistant |
| R115: "danh sách làm mới" | Đặt bìa bị lỗi thì làm mới cả danh sách ảnh, không chỉ danh sách bìa | Ảnh có thể đã bị xóa ở máy khác | assistant |

Ba điều đã thử trên WebKit của máy này (macOS 27, không phải iOS 16.3) ngày 2026-12-31: đổi `src` của một ảnh thì ảnh cũ còn nguyên tới khi ảnh mới tải xong, nên R111 không cần thêm gì; dải cuộn có điểm dừng vẫn đứng ở đúng trang khi thêm hay bớt một trang trước nó; trang cuối tới được.

## Contracts with Other Plans

**Consumes, đã trên `main`:** `photoLink`, `photoMonths`, `memoryLine`, `memoryLabel`, `parsePhotoForm` (`lib/rules/photos.ts`); `usePhotoLinks`, `usePhotoCovers`, `useSetCover`, `usePhotoActions` (`lib/data/photos.ts`); lớp `photo-ink`, `photo-dim`; `Sheet`, `ConfirmPanel` (`components/ui/Sheet.tsx`); `Backdrop` (`components/ui/Backdrop.tsx`).

**Produces, cho plan D:** không có gì mới. `AddMemorySheet` không đổi.

---

### Task 1: Toàn màn hình, ảnh của lần khám

**Files:**

- Create: `lib/rules/zoom.ts`, `components/photos/PhotoZoom.tsx`
- Modify: `app/globals.css`, `components/illness/VisitsCard.tsx`
- Test: `lib/rules/zoom.test.ts` (mới), `components/photos/photozoom.test.tsx` (mới), `components/illness/visitscard.test.tsx`

**Interfaces:**

- Produces:

```ts
// lib/rules/zoom.ts. Every point and shift is in CSS px from the middle of the screen.
export type Box = { width: number; height: number };
export type View = { scale: number; x: number; y: number }; // x, y: where the middle of the picture is
export const MAX_SCALE = 4;
export const TAP_PX = 10;
export function fitBox(natural: Box, screen: Box): Box; // R70: whole, and as large as fits
export function clampView(view: View, image: Box, screen: Box): View; // R71, R72
export type ZoomState = {
  view: View;
  fingers: ReadonlyMap<number, { x: number; y: number }>;
  tap: boolean; // R73: all that happened since the first finger came down is one tap
};
export const ZOOM_START: ZoomState;
export type ZoomEvent = { kind: "down" | "move" | "up"; id: number; x: number; y: number };
export function zoomStep(state: ZoomState, event: ZoomEvent, image: Box, screen: Box): ZoomState;

// components/photos/PhotoZoom.tsx. Mount it to open it; it asks to be unmounted through onClose.
export function PhotoZoom(props: { src: string | undefined; alt: string; onClose: () => void }): ReactElement;
```

**Test seams:** `zoom.test.ts`: hàm thuần; màn hình là 400 × 800, ảnh `V` là 400 × 400 (ảnh vuông đã vừa màn), `D` là 400 × 800. `photozoom.test.tsx`: `renderToStaticMarkup`. `visitscard.test.tsx`: các hàm giả đang có; dòng có bấm dùng `withKeptState`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | — | các test đang có của `VisitsCard`, `VisitSheet` | xanh, không sửa câu mong đợi nào | R81 |
| C1 | ảnh gốc 1000 × 1000; 1000 × 2000; 200 × 100 | `fitBox` | 400 × 400; 400 × 800; 400 × 200 | R70; T22 |
| C2 | `V`; hai ngón ở (−50, 0) và (50, 0) | dời ngón 1 tới (−100, 0), rồi ngón 2 tới (100, 0) | `scale` 2, `x` 0, `y` 0 | R71; T22 |
| C3 | `V`; hai ngón ở (50, 0) và (150, 0) | dời ngón 1 tới (0, 0), rồi ngón 2 tới (200, 0) | `scale` 2, `x` −100: điểm nằm dưới giữa hai ngón vẫn ở 100 | R71; T22 |
| C4 | `V` ở `scale` 2 | mở hai ngón ra gấp bốn; ở lần khác, khép lại còn một phần tư | `scale` 4; `scale` 1 và `x` 0, `y` 0 | R71; T22 |
| C5 | `V` ở `scale` 2, `x` 0; một ngón | dời (−150, 60); rồi thêm (−150, 0) | `x` −150, `y` 0 (ảnh cao đúng bằng màn thì đứng giữa); rồi `x` −200 (mép ảnh dừng ở mép màn) | R72; T22 |
| C6 | `D` ở `scale` 2; `V` ở `scale` 1 | dời (−900, −900) | `x` −200, `y` −400; ảnh thứ hai không dời | R72; T22 |
| C7 | một ngón | dời 9 px rồi nhấc; dời 6 và 8 px theo hai chiều (10 px) rồi nhấc | `tap` `true`; `tap` `false` | R73; T22 |
| C8 | chụm hai ngón, nhấc ngón 1, dời ngón 2 thêm 5 px, nhấc | đọc `tap`; rồi một ngón mới chạm và nhấc tại chỗ | `false`; ngón mới: `true` | R73; T22 |
| C9 | `V` ở `scale` 2, hai ngón ở (−50, 0), (50, 0) | nhấc ngón 1, rồi dời ngón 2 thêm (30, 0) | `x` tăng đúng 30, không nhảy | R71, R72; T22 |
| C10 | `ZOOM_START` | đọc | `scale` 1, `x` 0, `y` 0, không có ngón nào | R74, R75; T22 |
| C11 | có `src` và `alt` | vẽ `PhotoZoom` | `<dialog>` có `aria-label` "Ảnh toàn màn hình" và lớp `photo-stage`; ảnh có đúng `alt`, `touch-none`, `object-contain`; nút `aria-label` "Đóng", `size-11`, `photo-dim`, `photo-ink`, nằm dưới `env(safe-area-inset-top)` | R70, R74; T23 |
| C12 | `src` là `undefined` | vẽ `PhotoZoom` | "Cần mạng để xem ảnh."; không có `<img>`; vẫn có nút "Đóng" | R76; T23 |
| C13 | một lần khám có hai ảnh | bấm "Ảnh 2", vẽ lại | `PhotoZoom` với đường dẫn của ảnh 2; ngoài thẻ, không có nút nào khác "Đóng", không có dòng ngày hay tuổi | R80; T23 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/zoom.test.ts components/photos/photozoom.test.tsx components/illness`
Expected (not run here): G1 xanh, C1–C13 đỏ

- [x] **Step 2: Viết luật cử chỉ và `PhotoZoom`, thay chỗ mở ảnh ở `VisitsCard`**

Trong `app/globals.css`, cạnh `@utility photo-dim`:

```css
/* Spec 2026-12-31 R70: what lies around a photo in the full-screen view. */
@utility photo-stage {
  background-color: #000;
}
```

Notes:

- **Đóng trong `onClick`, không đóng ở `pointerup`.** Đóng ngay lúc nhấc tay thì cú `click` tới sau rơi xuống thứ nằm dưới (trang sổ sẽ lật trang hoặc mở lại ảnh). `onClick` của dialog: đóng khi trạng thái mới nhất có `tap` là `true`. Bấm "Đóng" thì đóng thẳng.
- Mỗi sự kiện cần trạng thái mới nhất, không phải trạng thái của lần vẽ trước: giữ nó trong một `ref`, `setState` chỉ để vẽ.
- `pointercancel` xử lý như `up`. Đừng gọi `setPointerCapture`: ngón tay vốn đã giữ mục tiêu, và lời gọi đó ném lỗi với sự kiện do script tạo ra ở Task 5.
- Cỡ ảnh lấy từ `naturalWidth`, `naturalHeight` khi ảnh tải xong; trước đó mọi cử chỉ trừ chạm đều bỏ qua. Đổi chỗ bằng `transform: translate(…) scale(…)`.
- Mở bằng `showModal()` như `components/ui/Popup.tsx:58-68`; `onClose` của `<dialog>` gọi `onClose` của props để Esc cũng đóng.
- `PhotoViewer` còn được `PhotosScreen` dùng tới Task 2.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules/zoom.test.ts components/photos components/illness lib/themeGuard.test.ts & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 2: Trang sổ

**Files:**

- Create: `components/photos/PhotoBook.tsx`
- Modify: `lib/rules/photos.ts`, `components/photos/PhotosScreen.tsx`
- Test: `lib/rules/photos.test.ts`, `components/photos/photobook.test.tsx` (mới), `components/photos/photos.test.tsx`

**Interfaces:**

- Consumes: `PhotoZoom` từ Task 1.
- Produces:

```ts
// lib/rules/photos.ts
// R52, R53: where the book stands in the list as it is now: at its photo, else at the one that took its
// place, else at the new last one. null: no photo is left. `last`: where it stood before.
export function bookIndex(ids: readonly string[], id: string, last: number): number | null;
// R44: the page in the middle of the strip. `step`: from one page to the next, 0 before the first layout.
export function pageAt(scrollLeft: number, step: number, count: number): number;
// R46, R47: the words under a photo.
export function bookText(dob: string, photo: { title: string | null; taken_on: string }): { big: string; small: string };

// components/photos/PhotoBook.tsx
export function PhotoBook(props: {
  photos: readonly PhotoRow[]; startId: string; links: Record<string, string>; covers: readonly PhotoCover[];
  baby: Baby; userId: string; isOwner: boolean; onClose: () => void;
}): ReactElement | null;
// The page without hooks, so tests can read it as a plain tree. onGo: the index to turn to.
export function PhotoBookView(props: {
  photos: readonly PhotoRow[]; index: number; links: Record<string, string>; dob: string; broken: ReadonlySet<string>;
  trackRef?: Ref<HTMLDivElement>; dialogRef?: Ref<HTMLDialogElement>; onScroll?: () => void;
  onGo: (index: number) => void; onZoom: () => void; onBroken: (link: string) => void; onClose: () => void;
  onCancel?: (event: SyntheticEvent) => void; // Esc; Task 3 stops it while it asks about a delete
  children?: ReactNode; // the bar of Task 3
}): ReactElement;
```

**Test seams:** `photobook.test.tsx`: `PhotoBookView` vẽ bằng `renderToStaticMarkup`; hàm xử lý đọc bằng `findElements` (`components/ui/testTree.ts`) rồi gọi thẳng. `photos.test.tsx`: `withKeptState`. Ngày sinh "2026-08-15".

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G2 | — | các test đang có của `PhotosScreen` (B/G1, B/G3, B/C12–C14, B/C19–C22) | xanh, không sửa câu mong đợi nào | R116 |
| C14 | danh sách [a, b, c, d] | `bookIndex` với: c, đang ở 2; c sau khi thêm x ở đầu; b đã mất, đang ở 1; d đã mất, đang ở 3; danh sách rỗng | 2; 3; 1 (nay là c); 2 (nay là c); `null` | R52, R53; T17 |
| C15 | năm trang, bước 330 | `pageAt` với `scrollLeft` −40, 164, 166, 660, 9999; và bước 0 | 0, 0, 1, 2, 4; 0 | R44 |
| C16 | ngày chụp "2026-12-20"; tên "Ngồi vững"; rồi không tên | `bookText` | "Ngồi vững" và "20/12/2026 · 4 tháng 5 ngày"; "4 tháng 5 ngày" và "20/12/2026" | R46, R47; T16 |
| C17 | năm ảnh có đường dẫn, đang ở ảnh thứ ba | vẽ `PhotoBookView` | một `<dialog>` có `bg-bg`, `h-dvh`; "3 / 5"; nút "Sổ kỷ niệm"; năm phần tử có `data-page` và `snap-always`; đúng ba `<img>`, là tệp gốc của ảnh 2, 3, 4; hai trang kia có ô vuông `bg-line`; dải có `snap-x snap-mandatory` và `touch-action: pan-x pan-y` | R41–R43, R49, R51; T16 |
| C18 | như C17, ảnh 3 có tên và ghi chú 200 ký tự | vẽ | trong trang 3: ảnh có `max-w-full`, `max-h-[calc(100dvh-400px)]`, `rounded-[18px]`, `alt` là `memoryLabel`, không có `object-cover`; ghi chú đủ 200 ký tự, không có `line-clamp`; trang có `overflow-y-auto`. Chỉ trang 3 có nút `aria-label` "Xem toàn màn hình" | R45, R46, R48; T16 |
| C19 | như C17 | gọi `onKeyDown` của dialog với "ArrowRight", "ArrowLeft", "a"; ở ảnh cuối với "ArrowRight"; bấm trang 4; bấm nút của ảnh 3 | `onGo` nhận 3, 1, không gì; không gì; 3; `onZoom` được gọi một lần, `onGo` không được gọi thêm | R50, R77 |
| C20 | ảnh đang xem chưa có đường dẫn; rồi có đường dẫn nhưng nằm trong `broken` | vẽ | lần đầu ô vuông `bg-line`, không có `<img>` ở trang đó; lần sau "Không tải được ảnh." ở chỗ ảnh; cả hai lần còn chữ dưới ảnh | R49, R110; T16 |
| C21 | trang có ba ảnh | bấm ảnh thứ hai trong lưới, vẽ lại; gọi `onZoom`, vẽ lại; bấm nút "Sổ kỷ niệm", vẽ lại | `PhotoBook` mở ở ảnh đó; `PhotoZoom` với tệp gốc của ảnh đó, nằm **ngoài** `<dialog>` của trang sổ; rồi không còn trang sổ, danh sách vẫn đủ | R41, R42, R77; T16 |
| C22 | đang mở trang sổ | danh sách thành rỗng, vẽ lại | không còn trang sổ, có "Chưa có kỷ niệm nào." | R53 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/photos.test.ts components/photos`
Expected (not run here): G2 xanh, C14–C22 đỏ

- [x] **Step 2: Viết trang sổ, thay `PhotoViewer` ở `PhotosScreen`**

Notes:

- Bề rộng một trang là `calc(100% − 72px)` của dải, khe 12 px, đệm hai bên 36 px, `scroll-snap-align: center`, `scroll-snap-stop: always` (thiếu nó thì một cú vuốt mạnh trên iPhone lướt qua mấy ảnh). Bước lật là `offsetLeft` của trang 2 trừ trang 1, không phải số viết cứng.
- Ảnh đang xem là `pageAt(scrollLeft, bước, số ảnh)`, đọc trong `onScroll` (iOS cuộn lố ra số âm). Không dùng sự kiện `scrollend`: iOS 16.3 không có.
- Đặt `scrollLeft` không trượt ở hai lúc: ngay sau `showModal()` (bằng `useLayoutEffect`, để không thấy ảnh đầu tiên lóe lên), và khi danh sách mã ảnh đổi. Không đặt lại khi người dùng đang vuốt.
- `onGo` trượt bằng `scrollTo({ behavior: "smooth" })`, hoặc `"auto"` khi `matchMedia("(prefers-reduced-motion: reduce)")` khớp.
- `last` của `bookIndex` giữ trong một `ref`, chỉ ghi khi ảnh đang xem còn trong danh sách.
- `<dialog>` phủ kín: `open:flex` chứ không phải `flex` (viết `flex` thì dialog đã đóng vẫn hiện), `m-0 h-dvh max-h-none w-full max-w-none p-0 bg-bg text-ink`, chừa `env(safe-area-inset-top)`. Nền đốm màu là `Backdrop` đặt trong dialog. Nút quay lại giống `BACK` của `components/ui/PageHeader.tsx`.
- `PhotoBook` trả về một mảnh: dialog, rồi `PhotoZoom` khi đang phóng. Chúng phải là anh em, nếu lồng nhau thì cú chạm trong lớp trên chạy cả hàm của lớp dưới.
- Mỗi trang bọc bằng `memo`: vuốt qua một ảnh vẽ lại cả danh sách, có thể tới vài trăm trang.
- Xóa `PhotoViewer`, `PhotoEditForm`, `viewedPhoto` và ba nhóm test của chúng (`photos.test.tsx`, "B/G1: PhotoViewer", "B/G1: PhotoEditForm", "B/G1: viewedPhoto"); B/C15 đổi thành C21.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules/photos.test.ts components/photos components/illness lib/themeGuard.test.ts & bun run typecheck; wait; git grep -nE "PhotoViewer|PhotoEditForm|viewedPhoto" -- components lib`
Expected: mọi test xanh; `tsc` thoát 0; `git grep` không ra dòng nào

### Task 3: Sửa và xóa

**Files:**

- Create: `components/photos/EditPhotoSheet.tsx`
- Modify: `lib/ui/icons.ts`, `lib/data/photos.ts` (`updatePhotoText` thành `updatePhoto`), `components/photos/PhotoBook.tsx`
- Test: `lib/data/photos.test.ts`, `components/photos/editphoto.test.tsx` (mới), `components/photos/photobook.test.tsx`

**Interfaces:**

- Produces:

```ts
// lib/ui/icons.ts
trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
share: "M12 16V4M7.5 8.5 12 4l4.5 4.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5",

// lib/data/photos.ts; usePhotoActions().edit is its mutation.
export async function updatePhoto(input: {
  id: string; title: string | null; caption: string | null; taken_on: string;
}): Promise<void>;

// components/photos/EditPhotoSheet.tsx
export function EditPhotoSheet(props: { photo: PhotoRow; baby: Baby; onClose: () => void }): ReactElement;

// components/photos/PhotoBook.tsx: the bar under the book (R54–R57), without hooks.
export type BookNote = { photoId: string; kind: "info" | "error"; text: string };
export function BookBar(props: {
  photoId: string; canEdit: boolean; chosen: boolean; online: boolean; busy: boolean; note: BookNote | null;
  onEdit: () => void; onCover: () => void; onShare: () => void; onDelete: () => void;
}): ReactElement;
```

**Test seams:** như Task 2; `usePhotoActions` giả ghi lại lời gọi `mutate` và cho test chạy `onSuccess`, `onError`; `useOnline` giả.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C23 | `canEdit` `true`; rồi `false` | vẽ `BookBar` | bốn nút theo thứ tự "Sửa", "Đặt làm bìa", "Gửi", "Xóa" (`text-danger`), icon 21 px, chữ `text-[12px]`, thanh cao 62 px kiểu `glass-strong`, cách đáy như `TabBar`; rồi chỉ "Đặt làm bìa", "Gửi" | R54, R55; T18 |
| C24 | mất mạng, có lỗi cũ; có mạng, lỗi của ảnh này; có mạng, lỗi của ảnh khác; có mạng, lời báo | vẽ `BookBar` | bốn nút `disabled`, một dòng `role="status"` "Cần mạng để sửa, đặt bìa, gửi hoặc xóa ảnh."; `role="alert"` `text-danger` với chữ lỗi; không dòng nào; `role="status"` | R56, R57; T18 |
| C25 | ảnh của người khác, không phải chủ gia đình; ảnh của mình; chủ gia đình | vẽ `PhotoBook` | không có, có, có nút "Sửa" và "Xóa" | R55; T18 |
| C26 | máy chủ trả một dòng; không dòng nào; lỗi | `updatePhoto({ id, title, caption, taken_on })` | `update({ title, caption, taken_on })` với `eq("id", id)` và `select("id")`; `PermissionDeniedError`; đúng lỗi đó. `edit` làm mới danh sách như `remove` | R65; T20 |
| C27 | ảnh có tên, ngày "2026-12-20", ghi chú | vẽ `EditPhotoSheet` | phiếu "Sửa ảnh"; ba ô điền sẵn theo thứ tự "Tên (không bắt buộc)", "Ngày chụp" (`type="date"`, `min` là ngày sinh, `max` là hôm nay), "Ghi chú (không bắt buộc)"; "Lưu", "Hủy"; `dirty` `false`, sửa một ô thì `true` | R64; T20 |
| C28 | như C27 | đổi ngày thành trước ngày sinh, "Lưu"; đổi thành "2026-11-20", "Lưu", chạy `onSuccess`; ở lần khác chạy `onError` | "Ngày chụp phải từ ngày sinh đến hôm nay.", không ghi; một lần ghi có `taken_on` "2026-11-20", rồi phiếu đóng; câu của `toVietnameseError`, phiếu còn mở | R65; T20 |
| C29 | ảnh sửa được, bấm "Xóa" | vẽ lại; gọi `onCancel` của dialog (Esc) | `ConfirmPanel` **bên trong** `<dialog>` với "Xóa ảnh này?", "Không khôi phục được.", "Xóa ảnh", "Giữ lại"; Esc thì hộp hỏi mất, `preventDefault` được gọi, trang sổ còn mở | R67; T21 |
| C30 | hộp hỏi đang mở | bấm "Xóa ảnh"; trong lúc chờ; rồi chạy `onError` | một lần `remove.mutate` với đúng dòng ảnh, hộp hỏi đóng; bốn nút `disabled`; rồi dòng `role="alert"` có câu của `toVietnameseError`, vẫn ở ảnh đó | R67, R68; T18 |
| C31 | ba ảnh, đang ở ảnh hai | danh sách mất ảnh hai, vẽ lại | trang sổ ở ảnh đứng thứ hai mới, "2 / 2" | R53, R68 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/data/photos.test.ts components/photos`
Expected (not run here): C23–C30 đỏ; C31 có thể đã xanh nhờ Task 2

- [x] **Step 2: Viết thanh nút, phiếu sửa, hộp hỏi xóa**

Notes:

- `ConfirmPanel` không phải `<dialog>`: đặt ngoài dialog của trang sổ thì bị che (R67). `EditPhotoSheet` thì ngược lại, là `<dialog>` và phải là anh em.
- `onCancel` của dialog: đang hỏi xóa thì `preventDefault()` và bỏ hộp hỏi; không thì để dialog đóng.
- Kiểm biểu mẫu bằng `parsePhotoForm`; "Hủy" nằm ngoài `OnlineOnly` để mất mạng vẫn bấm được, như biểu mẫu cũ.
- Test cũ của `updatePhotoText` trong `lib/data/photos.test.ts:458-492` đổi theo C26.
- `BookBar` có nút "Đặt làm bìa" và "Gửi" từ task này; hai hàm của chúng để trống tới Task 4.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/data components/photos components/ui lib/ui & bun run typecheck; wait; git grep -n "window.confirm" -- components/photos`
Expected: mọi test xanh; `tsc` thoát 0; `git grep` không ra dòng nào

### Task 4: Đặt làm bìa và Gửi

**Files:**

- Create: `lib/sharePhoto.ts`
- Modify: `lib/rules/photos.ts`, `lib/data/photos.ts` (`useSetCover`), `components/photos/PhotoBook.tsx`
- Test: `lib/sharePhoto.test.ts` (mới), `lib/rules/photos.test.ts`, `lib/data/photos.test.ts`, `components/photos/photobook.test.tsx`

**Interfaces:**

- Produces:

```ts
// lib/rules/photos.ts. R58: this photo is the cover of its month because someone chose it.
export function isChosenCover(photos: readonly PhotoRow[], dob: string, covers: readonly PhotoCover[], id: string): boolean;

// lib/sharePhoto.ts. "again": the phone wants a new tap; hand `file` back with the next press.
export type ShareResult =
  | { kind: "shared" } | { kind: "cancelled" } | { kind: "saved" } | { kind: "failed" }
  | { kind: "again"; file: File };
export async function sharePhoto(input: { link: string; takenOn: string; file?: File }): Promise<ShareResult>;
```

**Test seams:** `sharePhoto.test.ts`: `fetch`, `navigator`, `document.createElement`, `URL.createObjectURL` đặt bằng `vi.stubGlobal`. `photobook.test.tsx`: `sharePhoto` thật với các global giả đó; `useSetCover` giả ghi lại `mutate`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C32 | tháng 4 có ảnh a, b: chọn a; chọn a rồi b; không chọn mà a có tên | `isChosenCover` cho a, rồi b | `true`, `false`; `false`, `true`; `false`, `false` | R58; T18 |
| C33 | `chosen` `true`; `false` | vẽ `BookBar` | "Đang là bìa", sao tô đặc, `text-accent-text`, `disabled`; "Đặt làm bìa", sao rỗng, bấm được | R58; T18 |
| C34 | ảnh do người khác thêm, người dùng là thành viên | bấm "Đặt làm bìa"; rồi chạy `onError` | `useSetCover` nhận mã ảnh; dòng `role="alert"` có câu của `toVietnameseError`, nút vẫn là "Đặt làm bìa" | R59, R115; T18 |
| C35 | — | `onError` và `onSettled` của `useSetCover("b1")` | lỗi: làm mới `["photos", "b1"]`; luôn luôn: làm mới `["photo-covers", "b1"]` | R59, R115 |
| C36 | `canShare` trả `true`; `share` xong; `share` ném `AbortError`; `canShare` không có; `canShare` trả `false`; `share` ném một lỗi khác | `sharePhoto({ link, takenOn: "2026-12-20" })` | `share` nhận đúng `{ files: [tệp] }`, tệp tên "kim-bun-2026-12-20.jpg", `type` "image/jpeg", không có `text`, `title`, `url`; kết quả lần lượt "shared", "cancelled", "saved", "saved", "saved"; "saved" thì có một `<a download>` đúng tên tệp được bấm | R60, R62; T19 |
| C37 | `share` ném `NotAllowedError`; gọi lại với `file` nhận được. `fetch` ném lỗi; `fetch` trả 403 | `sharePhoto` | "again" kèm tệp; lần hai không có `fetch` nào và `share` được gọi trước mọi `await`; "failed"; "failed" | R61, R63; T19 |
| C38 | trang sổ mở, có đường dẫn | bấm "Gửi" khi `share` ném `NotAllowedError`; bấm lại; sang ảnh khác rồi bấm. Ở lần khác: "saved"; "failed" | "Ảnh đã sẵn sàng, bấm Gửi lần nữa." (`role="status"`); lần hai không tải lại; ảnh khác thì tải tệp của ảnh đó. "Đã tải ảnh về máy." (`role="status"`); "Không tải được ảnh, kiểm tra mạng rồi thử lại." (`role="alert"`). Đang tải thì nút "Gửi" `disabled` | R60–R63, R57; T19 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/sharePhoto.test.ts lib/rules/photos.test.ts lib/data/photos.test.ts components/photos/photobook.test.tsx`
Expected (not run here): C32–C38 đỏ, trừ phần của C33 mà Task 3 đã làm

- [x] **Step 2: Nối hai nút**

Notes:

- iOS chỉ cho mở bảng chia sẻ ngay sau một cú chạm. Khi đã có `file`, gọi `navigator.share` trước mọi `await` (C37), nếu không lần bấm thứ hai cũng bị từ chối.
- Tệp giữ lại cho lần bấm sau đi kèm mã ảnh; sang ảnh khác thì bỏ.
- Tên lỗi đọc bằng `error.name`; `DOMException` không phải lúc nào cũng là `instanceof Error`.
- `isChosenCover` dùng lại `photoMonths`, đừng viết luật chọn bìa lần thứ hai.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/sharePhoto.test.ts lib/rules lib/data components/photos & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 5: Kiểm cuối mốc C

**Files:** `docs/device-checklist.md` (Bước 50).

- [x] **Step 1: Cả bộ test, kiểu và build**

Run, song song được: `bunx vitest run`; `bun run typecheck && bun run build`
Expected (not run here): không test nào đỏ; `tsc` và build thoát 0. Nếu `next build` thoát ngay với một thông báo về bản vá bảo mật thì chạy lại một lần

- [x] **Step 2: Mở trang thật với ảnh giả**

`setup`, `page-seed`, `page-clean`, `clean` đã chạy thử ngày 2026-12-31. `page-pinch` đã chạy được trên màn xem cũ (nó báo ảnh không đổi cỡ, đúng như màn đó). `page-book` chưa chạy lần nào: nó cần giao diện mới. `W` là một thư mục tạm ngoài repo; mọi lệnh chạy từ gốc repo.

Run:

```bash
cp docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-c-walk.mjs.txt "$W/walk.mjs"
bunx supabase start -x studio,realtime,edge-runtime,logflare,vector,imgproxy,mailpit,postgres-meta,supavisor
bunx supabase migration up --local
bun "$W/walk.mjs" setup
```

Rồi chạy nền, giữ mã tiến trình để tắt sau:

```bash
KEY="$(bunx supabase status -o json 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin)["ANON_KEY"])')"
echo $$ > "$W/next.pid" && NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY="$KEY" exec node node_modules/next/dist/bin/next dev -p 3917
```

Mở `http://localhost:3917/offline` bằng Claude in Chrome (không nối được thì hỏi người dùng về khung Browser trong app). Chạy trong trang dòng mà `setup` in ra, rồi đoạn mà `bun "$W/walk.mjs" page-seed` in ra; nó trả "16 {mã đợt ốm}". Mở `/anh` và đọc các máy chủ bằng `[...new Set(performance.getEntriesByType("resource").map((e) => new URL(e.name).host))].join()`.

Expected: `true`; "16 …"; `localhost:3917,127.0.0.1:54321`. Có địa chỉ Supabase nào ngoài `127.0.0.1` thì dừng ngay. `fonts.googleapis.com` là của tiện ích trong Chrome (app không gọi nó): làm tiếp trong khung Browser của app

- [x] **Step 3: Trang sổ ở hai cỡ, bảy theme, bốn tỉ lệ ảnh**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-book` in ra.

Expected (not run here): mọi theme là `["ok","ok"]`: ảnh 3:4, 4:3, 1:1 và 9:16 đều hiện trọn, bốn nút cùng một hàng và đủ 44 px, không chữ nào bị cắt

Rồi chụp màn hình ở `lavender` và `night`, so với bản vẽ "Xem từng trang", và đưa cho người dùng xem.

- [x] **Step 4: Đi tay một vòng trên trang, không trong khung**

Mở lại `/anh`. Trước khi bấm "Gửi", chạy `navigator.share = async (d) => { window.shared = d.files[0].name }` để không mở bảng chia sẻ của máy tính.

1. Chạm ảnh số 7, chạm mép phải, phím mũi tên trái: số đầu trang đi 7, 8, 7 trên 16, ảnh khớp số.
2. Chạm ảnh: ra toàn màn hình. Chạy đoạn của `page-pinch`. Expected (not run here): `after` gấp 2,5 lần `before` (sai lệch 2%), `openAfterPinch` `true`, `openAfterTap` `false`; sau đó trang sổ vẫn ở ảnh 7, không lật và không mở lại ảnh.
3. "Đặt làm bìa" ở ảnh 7: nút thành "Đang là bìa"; đóng trang sổ: bìa của "4 tháng tuổi" là ảnh 7.
4. "Sửa" ở ảnh 7, đổi ngày thành 20/11/2026, "Lưu": vẫn ở ảnh 7, số đầu trang đổi; đóng: ảnh 7 nằm ở "3 tháng tuổi" và là bìa ở đó.
5. "Gửi": `window.shared` là "kim-bun-2026-11-20.jpg".
6. "Xóa" ở ảnh số 3, "Giữ lại", rồi "Xóa", "Xóa ảnh": hiện ảnh số 4, tổng còn 15.
7. `/dot-om/chi-tiet?id={mã đợt ốm}`, chạm "Ảnh 1": toàn màn hình, chỉ có nút "Đóng"; Esc đóng nó.

- [x] **Step 5: Dọn, kể cả khi bước trên hỏng**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-clean` in ra (trả "clean page"), đóng tab. Sau đó:

Run: `bun "$W/walk.mjs" clean; kill "$(cat "$W/next.pid")"; bunx supabase stop; git status --short`
Expected: `clean`; các container `…_bun-kid` dừng; `git status` chỉ nêu tệp của plan này

- [x] **Step 6: Thêm mục vào Bước 50**

Trong `docs/device-checklist.md`, ngay sau mục 4 của Bước 50, thêm bằng lệnh shell, đúng từng chữ:

```markdown
5. (M3) Chạm một ảnh, vuốt qua vài ảnh. Kỳ vọng: mỗi lần vuốt sang đúng một ảnh, ảnh hiện trọn. Bấm "Đặt làm bìa" ở một ảnh, bấm "Sửa" đổi ngày sang tháng khác rồi đổi lại. Kỳ vọng: ảnh đi theo ngày. Trên máy của một thành viên khác: thấy bìa mới, và đặt bìa được bằng ảnh do người khác thêm.
6. (M4) iPhone 11: chạm ảnh ra toàn màn hình, chụm hai ngón phóng to, kéo, chạm một cái để đóng. Kỳ vọng: mượt, đóng xong vẫn ở ảnh đó. Làm lại với một ảnh đơn thuốc trong "Đợt ốm".
7. (M5) iPhone 11, app cài ra màn hình chính: bấm "Gửi", gửi cho một người, rồi lưu một ảnh vào máy. Nếu có câu "Ảnh đã sẵn sàng, bấm Gửi lần nữa." thì bấm lần nữa.
8. (M8, trang sổ) Bật "Ban đêm", xem một ảnh rồi ra toàn màn hình. Kỳ vọng: không có chữ hay icon trắng.
```

Run: `git diff --stat docs/device-checklist.md`
Expected: bốn dòng thêm, không dòng nào bị xóa

---

## Execution Log

- **2026-12-31, Task 1:** đúng plan. C1–C13 đỏ trước khi viết mã, G1 xanh. `ZoomState` không có chỗ ghi điểm chạm đầu, nên khi còn là một cú chạm (dưới 10 px) thì ngón tay giữ chỗ nó đặt xuống: kéo chậm từng 3 px vẫn tính đủ quãng. `alt` của ảnh lần khám là `memoryLabel`, vì plan không nói.
- **2026-12-31, Task 2:** đúng plan; C14–C22 đỏ trước, G2 xanh (mang số bằng cách thêm vào tên nhóm test cũ). Thêm ngoài plan, để đúng R42 và R50: trang sau bị khóa cuộn (`overflow: hidden` trên `<html>`) khi sổ mở, và con trỏ bàn phím được đưa lại vào sổ khi lớp trên đóng hoặc nút vừa bấm bị tắt. Nút bọc ảnh có ở cả ảnh bên cạnh (không tên riêng, không nhận Tab), để khi lật trang thẻ `<img>` không bị dựng lại và ảnh không nháy.
- **2026-12-31, Task 3:** đúng plan; C23–C30 đỏ trước, C31 xanh sẵn nhờ Task 2. Sửa thêm `lib/ui/categories.test.ts`: test đếm icon đổi từ 48 thành 50 vì có hai icon mới. Phiếu, câu hỏi xóa và toàn màn hình nhớ mã ảnh của mình: ảnh khác thế chỗ thì chúng mất, không bao giờ hỏi xóa nhầm ảnh. Phím mũi tên không lật trang sau hộp hỏi. "Hủy" đóng luôn, không hỏi "Bỏ thay đổi?", như biểu mẫu cũ.
- **2026-12-31, Task 4:** đúng plan; C32–C38 đỏ trước. C33 nằm trong Task 3 một phần, đúng như plan ghi. Tệp đang chờ gửi bị bỏ cả khi mở phiếu sửa, vì tên tệp có ngày chụp.
- **2026-12-31, ngoài plan:** phá thử 56 chỗ trong mã mới, test bắt 53. Thêm câu kiểm cho ba chỗ còn lại (hai ngón chạm rồi nhấc không phải là chạm; nút tắt khi đang đặt bìa; tệp đã gửi thì không chờ nữa), rồi bắt đủ 56.
- **2026-12-31, Task 5, Step 1:** `Test Files  317 passed (317)`, `Tests  3649 passed (3649)`; `tsc` và build thoát 0, chạy lại sau lần sửa mã cuối cùng.
- **2026-12-31, Task 5, Step 2 và 3:** đúng plan. `true`, "16 …", đúng hai máy chủ. Cả bảy theme là `["ok","ok"]`. Đo ở 390 px: trang rộng 318, ảnh 292 (trừ thêm 2 px viền), khe 12, thanh nút 358 × 62, mỗi nút 85 × 60; ở `night` không chữ nào màu trắng. So với bản vẽ "Xem từng trang": khớp.
- **2026-12-31, Task 5, Step 4:** mục 1–6 và phần mở ảnh của mục 7 làm trong Chrome, đúng plan: 7, 8, 7 trên 16; `{ before: 2796, after: 6990, openAfterPinch: true, openAfterTap: false }`; bìa theo ảnh 7 sang "3 tháng tuổi"; "kim-bun-2026-11-20.jpg"; xóa ảnh 3 thì hiện ảnh 4, "3 / 15". Một khác biệt: Esc không đóng được sổ hay toàn màn hình trong Chrome đó. Một `<dialog>` trắng thêm bằng tay cũng không đóng được và sự kiện phím bị `preventDefault`, trong khi app không có chỗ nào bắt Esc: đó là một tiện ích của Chrome, chưa rõ cái nào. Cùng lúc có `fonts.googleapis.com`, nên làm nốt trong khung Browser của app như plan dặn: ở đó Esc đóng đúng từng lớp.
- **2026-12-31, kiểm thêm:** trong khung Browser: mất mạng thì có câu báo và bốn nút tắt; ảnh hỏng thì có "Không tải được ảnh."; trang dài thì cuộn trong trang; một cú cuộn ngang sang đúng một ảnh; danh sách phía sau đứng yên. Trên WebKit của máy Mac (không phải iOS 16.3) ở 390 × 844, với sự kiện do script tạo: mở đúng ảnh, tới được ảnh cuối, chụm và kéo dừng đúng mép, đổi ngày qua lại vẫn ở đúng ảnh.
- **2026-12-31, để ý:** trong lúc một tệp gốc chưa tải xong, thẻ chỉ có chữ rồi mới cao lên khi ảnh tới, vì dòng ảnh không lưu cỡ ảnh. Ảnh trước và ảnh sau được tải sẵn nên thường chỉ thấy ở lần mở đầu. Spec không nói tới, chưa sửa.
- **2026-12-31, đối chiếu Requirement Coverage:** mọi dòng dưới đây xanh. R41: C/C17, C21. R42: C/C17, C21 và Step 4. R43: C/C17. R44: C/C15 và Step 4. R45, R46, R48: C/C18, C16. R47: C/C16, C18. R49: C/C17, C20. R50: C/C19 và Step 4; nhảy thẳng khi bật "Giảm chuyển động": chưa thử. R51: C/C17. R52, R53: C/C14, C22, C31. R54: C/C23 và Step 3. R55: C/C23, C25. R56, R57: C/C24, C38. R58: C/C32, C33. R59: C/C34, C35 và Step 4. R60–R63: C/C36–C38; bảng chia sẻ thật: chưa thử (M5). R64: C/C27. R65: C/C26, C28. R66: plan A và Step 4. R67: C/C29, C30. R68: C/C30, C31. R70: C/C1, C11. R71, R72: C/C2–C6, C9. R73: C/C7, C8 và Step 4. R74, R75: C/C10, C11. R76: C/C12. R77: C/C19, C21 và Step 4. R80: C/C13 và Step 4. R81: C/G1. R82: `git grep` không còn dòng nào. R110: C/C20. R111: phần không nháy thử trên WebKit lúc viết plan; ký lại mỗi 50 phút có test ở plan A và B. R115: C/C34, C35. R116: C/G2 và test của Mốc phát triển, ô Sổ kỷ niệm. T16: C/C16–C18, C20, C21. T17: C/C14. T18: C/C23–C25, C30, C32–C34. T19: C/C36–C38. T20: C/C26–C28. T21: C/C29 và `git grep`. T22: C/C1–C10. T23: C/C11–C13. T27: Step 1. T28, phần trang sổ: Step 3 và 4.
