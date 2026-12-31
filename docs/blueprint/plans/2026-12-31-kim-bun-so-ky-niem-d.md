# Kim Bun — Sổ kỷ niệm, plan D: thêm nhiều ảnh một lần Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-31-kim-bun-so-ky-niem-design.md` (approved 2026-12-31)

**Status:** implemented 2026-12-31

**Goal:** Bấm "Thêm" trong Sổ kỷ niệm thì chọn được cả chùm ảnh, tối đa 30. App tự xếp theo ngày chụp, cho đặt tên từng ảnh, lưu lần lượt; ảnh nào lỗi thì ở lại phiếu để thử lại. Rớt mạng giữa chừng không làm mất ảnh, không sinh ảnh trùng, không mất chữ đã gõ. Đây là mốc cuối của spec.

**Architecture:** Mỗi ảnh nhận một `id` lúc được chọn và giữ nó cho mọi lần gửi; `uploadPhoto` (plan A) nhờ `id` đó mà biết ảnh đã lưu hay chưa. Cả lượt lưu là một mutation, nên danh sách làm mới đúng một lần. Phiếu mới `AddPhotosSheet` thay `AddMemorySheet`; phần vẽ `AddPhotosView` không có hook, luật xếp nhóm là hàm thuần.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào, không đụng database.

**Nhánh:** `feat/kim-bun-so-ky-niem-d`, tạo từ `main` tại `5232488`. Mốc đo ở đó: `Test Files  317 passed (317)`, `Tests  3649 passed (3649)`, `tsc` sạch.

**Các plan của spec** (spec §7.9): A, B, C đã trên `main` (`docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-a.md`, `-b.md`, `-c.md`). D là tệp này; kịch bản đi thử ở `docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-d-walk.mjs.txt`.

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

- Tên mỗi test mới bắt đầu bằng số dòng của nó, ví dụ `D/C7: …`. Số chạy liền qua cả plan: G1–G2, C1–C28.
- `lib/themeGuard.test.ts` cấm lớp màu cố định và mã màu hex trong mọi tệp `.tsx`, kể cả tệp test. Màu trên ảnh dùng `photo-dim`, `photo-ink`.
- Bản vẽ: https://claude.ai/artifact/3u8QtPhw4iHupPJ6PmSGqE, trang "Đã chốt", các khung "Thêm nhiều ảnh" và "Khi có ảnh chưa lưu được".
- Mọi lệnh `supabase` ở đây chỉ đụng máy chủ cục bộ trong Docker. Không đọc tệp `.env*` nào.
- Không sửa tệp plan và `docs/device-checklist.md` bằng công cụ có định dạng khi lưu: dùng lệnh shell.
- Đẩy lên `main` là triển khai: cần lời đồng ý của người dùng.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Rớt mạng không mất ảnh | Phiếu thêm hiện tại: mạng rớt lúc máy chủ trả lời, bấm gửi lại thì ảnh còn nguyên, đúng một ảnh, với chữ mới nhất. Lên `main` riêng được | R19 cho phiếu của Sổ kỷ niệm, và chữ sửa giữa hai lần gửi |
| 2 — Chọn cả chùm, lưu hết | Chọn nhiều ảnh, thấy chúng xếp theo ngày, bấm một nút là lưu hết | R90–R92, R99, R100, R102–R104; T24 (gom nhóm, tệp hỏng), T25 (trừ lúc lỗi), T26 |
| 3 — Sửa trong phiếu | Đặt tên, ghi chú, đổi ngày, bỏ ảnh ra, chọn thêm; tối đa 30 | R93–R98; T24 |
| 4 — Ảnh lỗi thì thử lại | Ảnh lỗi ở lại phiếu với chữ của nó; "Thử lại" chỉ gửi các ảnh đó | R101; T25 (lúc lỗi) |
| 5 — Ảnh của lần khám cũng không mất | Ảnh đơn thuốc được bảo vệ như Task 1 | ngoài spec, người dùng duyệt 2026-12-31 (xem Spec Deviations) |
| 6 — Kiểm cuối | Đi thử trang thật với năm ảnh, có cắt mạng; Bước 50 có đủ mục; spec thành `implemented` | T27, A5 (phần đo được trên máy Mac) |
| Not in this plan | | M6, M7: người dùng, theo Bước 50 |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| R19: dòng đã có (`23505`) coi như ảnh đã lưu xong | Trước khi coi là xong thì ghi tên, ngày chụp, ghi chú hiện có vào dòng đó; ghi không được thì ảnh vẫn là lỗi | R101 cho sửa chữ trước khi "Thử lại". Không ghi thì chữ vừa sửa mất mà không ai báo (plan A đã ghi lại chỗ hở này) | assistant |
| R13, R81: cách lưu ảnh của lần khám không đổi | Task 5 cho ảnh của lần khám cũng giữ một `id` qua các lần gửi | Đã thử ngày 2026-12-31 trên bản đang chạy, với máy chủ cục bộ: máy chủ lưu xong dòng mà câu trả lời bị rớt thì app **xóa tệp của ảnh vừa lưu**, để lại một dòng không có hình. Ảnh đơn thuốc đi cùng đường đó. Mất tờ đơn thuốc còn phiền hơn mất ảnh kỷ niệm | user, 2026-12-31 |
| R97, R98 không nói khi cả hai cùng xảy ra | Hiện cả hai câu, mỗi câu một dòng | Mỗi câu nói về những tệp khác nhau | gap filled — assistant |
| R95: "ảnh kế được chọn" | Theo thứ tự trên màn hình; bỏ ảnh cuối thì chọn ảnh đứng trước nó | Không có ảnh kế thì phải có ảnh nào đó | gap filled — assistant |
| R101 không nói lúc còn ảnh lỗi có "Chọn thêm ảnh" không | Không có, cho tới khi "Thử lại" xong | Như bản vẽ "Khi có ảnh chưa lưu được" | gap filled — assistant |
| Tên cho trình đọc màn hình của ô và nút X không có trong spec | "Ảnh {k}" và "Bỏ ảnh {k} ra" | Nút phải có tên đọc được | gap filled — assistant |
| — | Bỏ `usePhotoActions().upload`, thay bằng `uploadMany` | Sau Task 2 không còn ai gọi nó | assistant |

**A5** (đọc 30 ảnh không làm Safari tải lại trang) đã đo một phần ngày 2026-12-31 trên WebKit của máy Mac, bằng chính `lib/photoCompress.ts`: 30 ảnh 4032 × 3024, đọc 46 ms mỗi ảnh, nén 51 ms mỗi ảnh, cả lượt ra 12,8 MB, tệp không phải ảnh cho `PhotoReadError`. Bộ nhớ của iPhone 11 vẫn phải chờ M6.

## Contracts with Other Plans

**Consumes, đã trên `main`:** `uploadPhoto`, `updatePhoto`, `usePhotoActions` (`lib/data/photos.ts`); `makeThumb`, `readHead`, `PhotoReadError` (`lib/photoCompress.ts`); `exifDate` (`lib/rules/exifDate.ts`); `defaultTakenOn`, `memoryLine`, `parsePhotoText` (`lib/rules/photos.ts`); `photo-dim`, `photo-ink`; mẫu ô ngày trong suốt của `components/quick/DayLine.tsx:23-39`.

**Produces:** không có plan nào sau plan này.

---

### Task 1: Rớt mạng không mất ảnh

**Files:**

- Modify: `lib/data/photos.ts` (`uploadPhoto`), `components/photos/AddMemorySheet.tsx`
- Test: `lib/data/photos.test.ts`, `components/photos/addmemory.test.tsx`

**Interfaces:**

- Produces: `memoryUpload(id: string, file: File, value)` có thêm `id` trong kết quả. `uploadPhoto` không đổi chữ ký.

**Test seams:** như hai tệp test đang có; các lỗi giả `ROW_DROPPED`, `ROW_THERE`, `FILE_THERE` của `lib/data/photos.test.ts`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | không có `id` | các test A/G2, A/G4 đang có | xanh, không sửa | R13 |
| C1 | `id`, tên "B", ngày "2026-12-20", ghi chú `null`; dòng đã có (`ROW_THERE`); `update` trả một dòng | `uploadPhoto` | sau `insert` có một `update({ title: "B", caption: null, taken_on: "2026-12-20" })` với `eq("id", id)`; xong, không ném lỗi, không có `remove` | R19 |
| C2 | như C1 nhưng `update` bị rớt mạng; rồi `update` không trả dòng nào | `uploadPhoto` | ném đúng lỗi rớt mạng; ném `PermissionDeniedError`; cả hai lần không có `remove` | R19 |
| C3 | phiếu hiện tại, đã chọn một ảnh | "Tải ảnh lên" bị lỗi, sửa tên, bấm lại; rồi chọn ảnh khác, bấm | hai lần đầu gửi cùng một `id` với tên mới ở lần hai; ảnh khác có `id` khác; mỗi `id` là một UUID | R19 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/data/photos.test.ts components/photos/addmemory.test.tsx`
Expected (not run here): G1 xanh, C1–C3 đỏ

- [x] **Step 2: Ghi chữ khi dòng đã có, cho phiếu hiện tại một `id`**

Notes:

- Trong nhánh `23505` của `uploadPhoto`, gọi `updatePhoto` rồi mới `return`. Lỗi của nó ném ra ngoài: ảnh đã lưu nhưng chữ chưa, người dùng thử lại được.
- `id` tạo cùng lúc với `setFile`, không tạo lúc gửi.
- A/C18 và A/C22 đếm lời gọi sau `23505`: thêm lời gọi `update` vào câu mong đợi của chúng, không đổi gì khác.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/data components/photos components/illness & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 2: Chọn cả chùm, lưu hết

**Files:**

- Create: `lib/rules/photoPick.ts`, `lib/photoPick.ts`, `components/photos/AddPhotosSheet.tsx`
- Modify: `lib/data/photos.ts`, `components/photos/PhotosScreen.tsx`
- Delete: `components/photos/AddMemorySheet.tsx`, `components/photos/addmemory.test.tsx`
- Test: `lib/rules/photoPick.test.ts`, `lib/photoPick.test.ts`, `components/photos/addphotos.test.tsx` (mới), `lib/data/photos.test.ts`

**Interfaces:**

- Produces:

```ts
// lib/photoPick.ts. preview: an object URL of thumb; whoever drops the photo revokes it.
export type Picked = { id: string; file: File; thumb: Blob; preview: string; takenOn: string; title: string; caption: string };
export async function readPick(file: File, dob: string, now: Date): Promise<Picked | null>; // null: no picture (R98)

// lib/rules/photoPick.ts
export type PickGroup<T> = { key: string; day: string; photos: T[] };
// R92, R93: the newest day first; within a day the order they were picked in. key: the id of the group's first photo.
export function pickGroups<T extends { id: string; takenOn: string }>(photos: readonly T[]): PickGroup<T>[];

// lib/data/photos.ts
export type NewPhoto = { id: string; file: File; thumb: Blob; takenOn: string; title: string | null; caption: string | null };
export type Sent = { saved: number; failed: number; error: unknown }; // error: of the last photo that failed
export async function uploadPhotos(input: {
  babyId: string; familyId: string; photos: readonly NewPhoto[]; signal: AbortSignal;
  onStart: (index: number) => void; onSaved: (id: string) => void;
}): Promise<Sent>;
// usePhotoActions().uploadMany: the mutation of uploadPhotos, without babyId and familyId. `upload` goes.

// components/photos/AddPhotosSheet.tsx
export function AddPhotosSheet(props: { baby: Baby; onClose: () => void }): ReactElement;
export function AddPhotosView(props: AddPhotosViewProps): ReactElement; // the sheet without hooks
```

**Test seams:** `lib/photoPick.test.ts`: `createImageBitmap`, `document.createElement`, `URL.createObjectURL` đặt bằng `vi.stubGlobal`, như `lib/photoCompress.test.ts`. `data/photos.test.ts`: client Supabase giả đang có. `addphotos.test.tsx`: `AddPhotosView` vẽ bằng `renderToStaticMarkup`; một dòng cho `AddPhotosSheet` dùng `withKeptState` với `readPick` và `uploadMany` giả. Ngày sinh "2026-08-15".

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G2 | — | các test đang có của `PhotosScreen` và trang sổ | xanh, không sửa câu mong đợi nào | R116 |
| C4 | ảnh p, q, r chọn theo thứ tự đó, ngày "2026-12-14", "2026-12-23", "2026-12-14" | `pickGroups` | hai nhóm: "2026-12-23" [q], khóa q; "2026-12-14" [p, r], khóa p | R92; T24 |
| C5 | ảnh có EXIF; ảnh không có EXIF, `lastModified` 05:00 UTC ngày 20/12/2026; tệp chữ mang tên `.jpg` | `readPick` | ngày theo EXIF; "2026-12-20"; `null`. Hai ảnh đầu có `thumb` cạnh dài 480, `preview` là URL của chính `thumb` đó, `title` và `caption` rỗng, `id` là UUID khác nhau | R91, R98; T24 |
| C6 | ba ảnh, dòng của ảnh hai bị từ chối | `uploadPhotos` | `onStart` nhận 0, 1, 2; mọi lời gọi của ảnh một xong trước lời gọi đầu của ảnh hai; `onSaved` nhận mã của ảnh một và ba; kết quả `{ saved: 2, failed: 1, error }` với đúng lỗi đó; mỗi ảnh gửi kèm `thumb` và `id` của nó | R99, R100; T26 |
| C7 | ba ảnh; `signal` bị hủy trong lúc ảnh một đang gửi | `uploadPhotos` | ảnh một gửi xong và `onSaved` nhận nó; không có lời gọi nào cho ảnh hai, ba; kết quả `{ saved: 1, failed: 0, error: undefined }` | R103; T26 |
| C8 | — | `uploadMany` của `usePhotoActions("b1", "f1")` | `onSettled` là hàm của `edit` và `remove`; gửi ba ảnh thì hàm đó chạy một lần; không còn `upload` | R102; T26 |
| C9 | chưa chọn gì | vẽ | phiếu "Thêm ảnh", `dirty` `false`; một nút "Chọn ảnh" chứa `<input type="file" multiple accept="image/*">`; không có nút lưu | R90; T25 |
| C10 | đang đọc ảnh thứ 2 trên 5, chưa có ảnh nào xong; rồi đang đọc thêm khi đã có 3 ảnh | vẽ | `role="status"` "Đang đọc ảnh 2/5…"; nút lưu `disabled`; ở lần sau ba ảnh đã có vẫn hiện | R91; T25 |
| C11 | ba ảnh của C4 đã đọc | vẽ | phiếu "Thêm 3 ảnh", `dirty` `true`; hai đầu nhóm "23/12/2026 · 4 tháng 8 ngày" và "14/12/2026 · 3 tháng 29 ngày"; mỗi nhóm một lưới `grid-cols-3` với ô vuông `rounded-[16px]` vẽ `preview`, tên "Ảnh 1", "Ảnh 2", "Ảnh 3" theo thứ tự trên màn hình; "Chọn thêm ảnh"; nút chính "Lưu 3 ảnh vào sổ" | R92, R99; T25 |
| C12 | đang lưu ảnh thứ 2 trên 3 | vẽ | nút chính `disabled`, chữ "Đang lưu 2/3…"; mọi ô, nút X và "Chọn thêm ảnh" `disabled`; `dirty` `true` | R99, R103; T25 |
| C13 | mất mạng, có ba ảnh | vẽ | "Cần kết nối mạng để thay đổi các mục dưới đây."; nút lưu ở chân phiếu `disabled` | R104; T25 |
| C14 | phiếu trống | chọn hai ảnh, đọc xong; "Lưu 2 ảnh vào sổ"; `onSaved` cho ảnh một; lượt lưu xong với `failed` 0 | `uploadMany` nhận hai ảnh theo thứ tự trên màn hình; sau `onSaved` còn một ô; cuối cùng `onClose` được gọi một lần | R99, R100; T26 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/photoPick.test.ts lib/photoPick.test.ts lib/data/photos.test.ts components/photos`
Expected (not run here): G2 xanh, C4–C14 đỏ

- [x] **Step 2: Viết phiếu mới, thay phiếu cũ**

Notes:

- Đọc và gửi đều lần lượt, một ảnh một lúc: mỗi ảnh máy ảnh giải nén ra khoảng 48 MB.
- `n` của "Đang lưu {k}/{n}…" là số ảnh lúc bấm, không giảm khi ảnh rời phiếu.
- Đọc xong ảnh nào thì cho ảnh đó vào trạng thái ngay, đừng gom tới cuối: đóng phiếu giữa chừng phải dừng vòng đọc (một `ref`), và mọi `preview` đã tạo phải được thu hồi khi bỏ ảnh, khi lưu xong ảnh, và khi phiếu gỡ ra.
- Hủy lượt lưu bằng `AbortController`, hủy trong hàm dọn của `useEffect`. Mutation vẫn chạy nốt ảnh đang gửi và vẫn làm mới danh sách sau khi phiếu đã gỡ, vì `onSettled` nằm ở hook; đừng đặt việc làm mới ở lời gọi `mutate`.
- Nút lưu nằm ở `footer` của `Sheet`, ngoài `OnlineOnly`: tự tắt nó bằng `useOnline`.
- Đổi `key` của ô chọn tệp sau mỗi lần chọn, nếu không chọn lại đúng tệp cũ thì không có sự kiện nào.
- `parsePhotoText` đổi chữ rỗng thành `null` trước khi gửi.
- Nhóm test A/C10–A/C12 nói về `upload` tự tạo bản nhỏ: bỏ cùng `upload`; A/C22 gọi thẳng `uploadPhoto`.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules lib/data lib/photoPick.test.ts components/photos lib/themeGuard.test.ts & bun run typecheck; wait; git grep -n "AddMemorySheet\|memoryUpload" -- components lib`
Expected: mọi test xanh; `tsc` thoát 0; `git grep` không ra dòng nào

### Task 3: Sửa trong phiếu

**Files:**

- Modify: `lib/rules/photoPick.ts`, `components/photos/AddPhotosSheet.tsx`
- Test: `lib/rules/photoPick.test.ts`, `components/photos/addphotos.test.tsx`

**Interfaces:**

- Produces:

```ts
// lib/rules/photoPick.ts
export const PICK_MAX = 30;
export function roomFor<T>(have: number, files: readonly T[]): { taken: T[]; skipped: number }; // R97
export function moveDay<T extends { id: string; takenOn: string }>(photos: readonly T[], from: string, to: string): T[]; // R93
// R95: the photo to choose once `id` is taken out; `order`: the ids as the screen shows them.
export function nextPick(order: readonly string[], id: string): string | null;
```

**Test seams:** như Task 2.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C15 | ba ảnh của C4 | `moveDay` nhóm "2026-12-14" sang "2026-12-10", rồi `pickGroups`; ở lần khác sang "2026-12-23" | hai nhóm, nhóm thứ hai "2026-12-10" [p, r] vẫn khóa p; một nhóm "2026-12-23" [p, q, r] | R93; T24 |
| C16 | thứ tự [a, b, c] | `nextPick` khi bỏ a; bỏ c; chỉ còn a mà bỏ a | b; b; `null` | R95; T24 |
| C17 | đã có 0; 28; 30 ảnh | `roomFor` với 31; 5; 2 tệp | 30 tệp đầu, bỏ 1; 2 tệp đầu, bỏ 3; không tệp nào, bỏ 2 | R97; T24 |
| C18 | ba ảnh của C4, đang chọn r | vẽ | ô của r có `aria-pressed="true"` và viền `outline-accent`, hai ô kia `"false"`; ngay sau lưới của nhóm "14/12/2026" là hai ô chữ "Tên của ảnh đang chọn (không bắt buộc)" (`maxLength` 60) và "Ghi chú (không bắt buộc)" (`maxLength` 200); nhóm kia không có ô chữ | R94; T25 |
| C19 | vừa đọc xong ba ảnh | vẽ; gõ tên "A"; chọn ảnh khác, gõ "B"; chọn lại ảnh đầu | ban đầu ảnh đầu tiên trên màn hình đang được chọn; ô tên lần lượt "A", "B", "A" | R94; T24 |
| C20 | đầu nhóm "2026-12-14" | vẽ; đổi ô ngày thành "2026-12-10"; thành chuỗi rỗng; thành ngày trước ngày sinh | nút "Đổi ngày" chứa `<input type="date">` có `min` là ngày sinh, `max` là hôm nay; lần một cả nhóm đổi ngày; hai lần sau không đổi gì | R93 |
| C21 | ba ảnh, đang chọn ảnh hai, có chữ | bấm X của ảnh hai; bấm X của hai ảnh còn lại | ảnh ba được chọn, "Thêm 2 ảnh", `preview` của ảnh hai bị thu hồi; rồi phiếu về "Thêm ảnh" như C9 | R95; T24 |
| C22 | ba ảnh, ảnh đầu có tên "A" và ngày đã đổi | "Chọn thêm ảnh", chọn hai ảnh | năm ảnh; tên và ngày đã sửa còn nguyên; ảnh đang chọn không đổi | R96; T24 |
| C23 | đã có 28 ảnh | chọn 5 tệp, trong hai tệp được lấy có một tệp hỏng | hai dòng `role="status"`: "Mỗi lần thêm tối đa 30 ảnh, đã bỏ qua 3 ảnh." và "1 ảnh không đọc được, đã bỏ qua."; phiếu có 29 ảnh. Lần chọn sau thì hai câu đó mất | R97, R98; T24 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/photoPick.test.ts components/photos/addphotos.test.tsx`
Expected (not run here): C15–C23 đỏ; phần đầu của C19 có thể đã xanh

- [x] **Step 2: Thêm các chỗ sửa**

Notes:

- Khóa React của một nhóm là `key` của `pickGroups`, không phải ngày: khóa bằng ngày thì đổi ngày sẽ dựng lại đầu nhóm và lịch của iPhone tự đóng (R93).
- Ô chọn ảnh và nút X là anh em trong một khối `relative`, không lồng nhau. X: vùng chạm `size-11` ở góc trên phải, vòng tròn 24 px `photo-dim photo-ink` bên trong.
- Ô ngày trong suốt chép cách của `DayLine`; iPhone gửi `change` mỗi lần chạm một ngày trong lịch.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules components/photos lib/themeGuard.test.ts & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 4: Ảnh lỗi thì thử lại

**Files:**

- Modify: `lib/rules/photoPick.ts`, `components/photos/AddPhotosSheet.tsx`
- Test: `lib/rules/photoPick.test.ts`, `components/photos/addphotos.test.tsx`

**Interfaces:**

- Consumes: `Sent` từ Task 2; `toVietnameseError` (`lib/data/errors.ts`).
- Produces: `sentText(sent: { saved: number; failed: number }, reason: string): string` trong `lib/rules/photoPick.ts` — câu báo của R101; `reason` là câu của `toVietnameseError`.

**Test seams:** như Task 2.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C24 | lưu được 4, lỗi 1, `reason` "Mất kết nối mạng, thử lại sau."; lưu được 0, lỗi 2, cùng `reason`; lưu được 1, lỗi 2, `reason` "Bạn không có quyền thực hiện thao tác này" | `sentText` | "Đã lưu 4 ảnh. 1 ảnh chưa lưu được, kiểm tra mạng rồi thử lại."; "2 ảnh chưa lưu được, kiểm tra mạng rồi thử lại."; "Đã lưu 1 ảnh. 2 ảnh chưa lưu được. Bạn không có quyền thực hiện thao tác này" | R101; T25 |
| C25 | ba ảnh, ảnh hai có tên "A"; lượt lưu xong với ảnh hai lỗi vì rớt mạng | vẽ lại | phiếu "Còn 1 ảnh"; câu của C24 trong khối `role="alert"` `bg-danger-soft text-danger-ink`; ảnh hai đang được chọn, còn tên "A"; nút chính "Thử lại"; không có "Chọn thêm ảnh" | R101; T25 |
| C26 | như C25 | sửa tên thành "B", "Thử lại", lần này xong | `uploadMany` nhận đúng một ảnh, cùng `id` với lần trước, tên "B"; câu báo mất trong lúc lưu; rồi `onClose` | R101, R19 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/photoPick.test.ts components/photos/addphotos.test.tsx`
Expected (not run here): C24–C26 đỏ

- [x] **Step 2: Hiện kết quả của lượt lưu**

Notes:

- Nhận ra mất mạng bằng câu mà `toVietnameseError` trả, xuất thành một hằng trong `lib/data/errors.ts`; đừng dò lại chữ của lỗi lần thứ hai. Safari ghi "Load failed", Chrome ghi "Failed to fetch": hàm đó đã biết cả hai.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules lib/data components/photos & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 5: Ảnh của lần khám cũng không mất

Task này nằm ngoài spec; người dùng duyệt nó ngày 2026-12-31 (xem Spec Deviations).

**Files:**

- Modify: `lib/data/illness.ts` (`uploadAll`, `VisitSaved`, `useVisitActions`), `components/illness/VisitSheet.tsx`
- Test: `lib/data/illnessVisits.test.ts`, `components/illness/visitsheet.test.tsx`

**Interfaces:**

- Consumes: `uploadPhoto` với `id` và luật của Task 1.
- Produces: `useVisitActions().add` và `.update` nhận `files: { id: string; file: File }[]`; `VisitSaved.failed` là `string[]`, mã của các ảnh chưa lưu.

**Test seams:** như hai tệp test đang có.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C27 | một lần khám với hai ảnh mã u1, u2; ảnh u2 lỗi | `add.mutationFn` | `uploadPhoto` nhận `id` u1 rồi u2, không có `thumb`; `failed` là `["u2"]` | ngoài spec |
| C28 | phiếu lần khám, hai ảnh vừa chọn, một ảnh lỗi | "Lưu", rồi "Lưu" lần nữa | lần hai chỉ gửi ảnh lỗi, với đúng mã của lần đầu; "Lần khám đã lưu, còn 1 ảnh chưa tải được." như hiện tại | ngoài spec |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/data/illnessVisits.test.ts components/illness`
Expected (not run here): C27, C28 đỏ

- [x] **Step 2: Gửi mã ảnh cùng tệp**

Notes:

- `VisitSheet` đã có sẵn một UUID cho mỗi ảnh chờ (`Pending.key`): dùng chính nó làm `id`, đừng tạo mã mới.
- Các test cũ so `files` và `failed` bằng `File`: đổi sang dạng mới, không đổi điều chúng kiểm.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/data components/illness & bun run typecheck; wait`
Expected: mọi test xanh; `tsc` thoát 0

### Task 6: Kiểm cuối mốc D và cả spec

**Files:** `docs/device-checklist.md` (Bước 50), `docs/blueprint/specs/2026-12-31-kim-bun-so-ky-niem-design.md` (dòng Status).

- [x] **Step 1: Cả bộ test, kiểu và build**

Run, song song được: `bunx vitest run`; `bun run typecheck && bun run build`
Expected (not run here): không test nào đỏ; `tsc` và build thoát 0. Nếu `next build` thoát ngay với một thông báo về bản vá bảo mật thì chạy lại một lần

- [x] **Step 2: Mở trang thật**

`setup`, `page-files`, `page-cut`, `check`, `page-clean`, `clean` đã chạy thử ngày 2026-12-31 trên phiếu cũ, với một ảnh. Lần đó `page-cut` cho thấy lỗi mà Task 1 sửa: `{"rows":1,"files":0,"rowsWithoutFile":1,…}`. `W` là một thư mục tạm ngoài repo; mọi lệnh chạy từ gốc repo.

Run:

```bash
cp docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-d-walk.mjs.txt "$W/walk.mjs"
bunx supabase start -x studio,realtime,edge-runtime,logflare,vector,imgproxy,mailpit,postgres-meta,supavisor
bunx supabase migration up --local
bun "$W/walk.mjs" setup
```

Rồi chạy nền, giữ mã tiến trình để tắt sau:

```bash
KEY="$(bunx supabase status -o json 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin)["ANON_KEY"])')"
echo $$ > "$W/next.pid" && NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY="$KEY" exec node node_modules/next/dist/bin/next dev -p 3917
```

Mở `http://localhost:3917/offline` bằng Claude in Chrome (không nối được, hoặc trang gọi thêm `fonts.googleapis.com` do tiện ích, thì làm trong khung Browser của app). Chạy trong trang dòng mà `setup` in ra, mở `/anh`, đọc các máy chủ bằng `[...new Set(performance.getEntriesByType("resource").map((e) => new URL(e.name).host))].join()`, rồi chạy đoạn của `page-files` và `page-cut`.

Expected: `true`; `localhost:3917,127.0.0.1:54321`; "pick is ready"; "cut is ready". Có địa chỉ Supabase nào ngoài `127.0.0.1` thì dừng ngay

- [x] **Step 3: Năm ảnh, hai ngày, một tệp hỏng, cắt mạng**

Mở "Thêm", rồi trong trang:

1. `await window.pick(["2026-12-23", "2026-12-23", "2026-12-14", "bad", "2026-12-23", "2026-12-14"])`. Kỳ vọng: "Thêm 5 ảnh", nhóm "23/12/2026" ba ô, nhóm "14/12/2026" hai ô, "1 ảnh không đọc được, đã bỏ qua.". Chụp màn hình ở `lavender` và `night`, so với khung "Thêm nhiều ảnh", đưa cho người dùng xem.
2. Đặt tên "Một" cho ảnh đầu, "Hai" cho ảnh thứ hai. Đổi ngày của nhóm "14/12/2026" thành 10/12/2026: nhóm đổi, ảnh đang chọn không đổi.
3. `window.cut("answer", 2)`, "Lưu 5 ảnh vào sổ". Kỳ vọng: nút đếm "Đang lưu 1/5…" tới "5/5…"; rồi "Còn 1 ảnh", "Đã lưu 4 ảnh. 1 ảnh chưa lưu được, kiểm tra mạng rồi thử lại.", ảnh còn lại có tên "Hai".
4. `bun "$W/walk.mjs" check`. Expected (not run here): `rows` 5, `files` 10, `rowsWithoutFile` 0, `filesWithoutRow` 0.
5. Sửa tên thành "Hai mới", `window.cut()`, "Thử lại". Kỳ vọng: phiếu đóng; `check` vẫn `rows` 5, `files` 10, và có "2026-12-23 Hai mới", không có "2026-12-23 Hai".
6. Mở lại "Thêm", chọn ba ảnh, `window.cut("request", 1)`, "Lưu", đợi câu báo rồi "Thử lại" sau `window.cut()`: `rows` 8, `files` 16, hai số còn lại 0.
7. Mở lại "Thêm", chọn ba ảnh, "Lưu", bấm X ngay khi nút ghi "Đang lưu 1/3…", "Bỏ thay đổi". Kỳ vọng: phiếu đóng; danh sách tự có thêm một hoặc hai ảnh (những ảnh đã gửi xong trước lúc bỏ), không đủ ba; `rows` bằng số ảnh ghi ở cuối trang; hai số `…Without…` là 0.
8. Đo ở 390 × 844 và 375 × 812 (hai khung như `page-book` của plan C, hoặc đổi cỡ khung Browser): phiếu đủ năm ảnh không cuộn ngang, không chữ nào bị cắt, nút lưu luôn thấy được khi cuộn.

- [x] **Step 4: Dọn, kể cả khi bước trên hỏng**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-clean` in ra (trả "clean page"), đóng tab. Sau đó:

Run: `bun "$W/walk.mjs" clean; kill "$(cat "$W/next.pid")"; bunx supabase stop; git status --short`
Expected: `clean`; các container `…_bun-kid` dừng; `git status` chỉ nêu tệp của plan này

- [x] **Step 5: Thêm mục vào Bước 50, đóng spec**

Trong `docs/device-checklist.md`, ngay sau mục 8 của Bước 50, thêm bằng lệnh shell, đúng từng chữ:

```markdown
9. (M6) iPhone 11: "Thêm", chọn khoảng 30 ảnh một lần, "Lưu". Kỳ vọng: app không tự tải lại trang lúc đọc ảnh, ảnh nằm đúng ngày chụp, lưu đủ.
10. (M7) Chọn vài ảnh, bấm "Lưu", bật chế độ máy bay giữa chừng. Kỳ vọng: có câu báo đúng số ảnh đã lưu và chưa lưu. Tắt chế độ máy bay, "Thử lại". Kỳ vọng: đủ ảnh, không ảnh nào hai lần, không ảnh nào mất hình.
```

Đổi dòng Status của spec thành `**Status:** implemented {ngày}` (cả bốn plan đã xong).

Run: `git diff --stat docs/`
Expected: checklist có hai dòng thêm; spec đổi đúng một dòng

---

## Execution Log

- **2026-12-31, Task 1:** đúng plan. C1–C3 đỏ trước khi viết mã, G1 xanh. A/C18 và A/C22 có thêm lời gọi `update` như plan dặn. Cả bộ sau task: `Test Files  317 passed (317)`, `Tests  3653 passed (3653)`; `tsc` và build thoát 0.
- **2026-12-31, đẩy riêng Task 1:** người dùng chọn đẩy riêng. Trước khi đẩy đã thử trên trang thật với Supabase cục bộ, bằng phiếu cũ: `cut("answer", 1)` cho `{"rows":1,"files":2,"rowsWithoutFile":0,"filesWithoutRow":0}`, sửa tên rồi gửi lại thì vẫn một dòng, mang tên mới. `main` ở `5780752`, Vercel `success`.
- **2026-12-31, Task 2:** đúng plan; C4–C14 đỏ trước, G2 xanh. Quyết định vì plan không nói: "Chọn ảnh" và "Chọn thêm ảnh" cùng nằm ở chân phiếu, trên nút lưu, như bản vẽ; dòng "Đang đọc ảnh…" cũng ở đó nên cuộn tới đâu cũng thấy. Trong lúc đọc, nút lưu ghi số ảnh đã đọc xong và không chọn thêm được. Trong lúc lưu, tiêu đề giữ số ảnh lúc bấm, như chữ `n` của nút.
- **2026-12-31, Task 3:** C15–C23 đỏ trước, rồi xanh. Thêm ngoài plan, để đúng R93: đổi ngày của một nhóm sang trước ngày của nhóm khác thì React dời cả khối trên trang, ô ngày mất tiêu điểm và lịch đóng, dù `key` không đổi. Nay lúc lịch đang mở các nhóm đứng yên (`holdOrder`), đóng lịch mới xếp lại; hai test `D/R93`. Quyết định khác: chữ dài quá mức (ô nhập đã chặn sẵn) thì không gửi gì và báo câu của `parsePhotoText`, test `D/R94`; hai câu báo của R97, R98 nằm ở chân phiếu. Để ý: hai nhóm đã nhập làm một thì không tách lại được bằng "Đổi ngày", đúng như R93 viết.
- **2026-12-31, Task 4:** đúng plan; C24–C26 đỏ trước. Quyết định vì plan không nói: trong lúc "Thử lại" đang gửi, tiêu đề vẫn là "Còn {b} ảnh"; bỏ hết ảnh lỗi bằng X thì phiếu về như lúc mới mở; câu báo lỗi nằm trên cùng như bản vẽ nên khi hiện ra nó tự cuộn vào tầm mắt; bấm lưu thì hai câu báo của R97, R98 mất.
- **2026-12-31, Task 5:** đúng plan; C27, C28 đỏ trước. Thêm một chỗ mà cách dùng chung mã kéo theo: ảnh bị rớt câu trả lời nay có mặt cả trong danh sách đã lưu lẫn trong phiếu, cùng một mã. Phiếu bỏ nó khỏi danh sách chờ, nên nó hiện một lần, là ảnh đã lưu, và không bị đếm là lỗi (test thứ hai của `D/C28`; gỡ dòng lọc thì test đó đỏ).
- **2026-12-31, Task 6, Step 1:** `Test Files  319 passed (319)`, `Tests  3677 passed (3677)`; `tsc` và build thoát 0, chạy lại sau lần sửa mã cuối cùng.
- **2026-12-31, Task 6, Step 2:** `true`, "pick is ready", "cut is ready". Trong Chrome trang gọi thêm `fonts.googleapis.com` (không có trong mã của app), nên làm trong khung Browser của app như plan dặn; ở đó đúng hai máy chủ `localhost:3917` và `127.0.0.1:54321`.
- **2026-12-31, Task 6, Step 3:** mục 1–8 đúng plan. Mục 1: "Thêm 5 ảnh", ba ô và hai ô, đúng câu báo tệp hỏng; so với khung "Thêm nhiều ảnh" thì khớp ở `lavender`, và ở `night` không chữ nào màu trắng. Mục 3 và 4: "Đã lưu 4 ảnh. 1 ảnh chưa lưu được, kiểm tra mạng rồi thử lại.", `rows` 5, `files` 10, hai số còn lại 0. Mục 5: vẫn 5 và 10, có "2026-12-23 Hai mới". Mục 6: nút đếm "Đang lưu 1/3…" tới "3/3…", rồi `rows` 8, `files` 16, 0, 0. Mục 7 (mỗi lời gọi được làm chậm 250 ms): danh sách tự lên từ 8 thành 10 ảnh, `rows` 10, `files` 20, 0, 0, không còn đường dẫn xem trước nào chưa thu hồi. Mục 8: cả bảy theme "ok" ở 390 × 844 và 375 × 812, mọi nút từ 44 px. Nút đếm của mục 3 không ghi lại được vì hộp hỏi "Bỏ thay đổi?" đang mở đè lên; mục 6 đã thấy nó đếm.
- **2026-12-31, kiểm thêm:** bấm thật vào "Đổi ngày" rồi đổi sang ngày trước nhóm kia: khối không bị dời trong lúc lịch mở, đóng lịch thì xếp lại. Mất mạng: chỉ còn nút "Đóng" bấm được. Ảnh lần khám trên trang đợt ốm thật: ảnh thứ hai không tới máy chủ, rồi "Thử lại" bị rớt câu trả lời: hai dòng, đủ hai tệp, phiếu hiện mỗi ảnh một lần. Phá thử 27 chỗ trong mã mới, test bắt 18; thêm câu kiểm cho tám chỗ và bỏ một phép tính thừa, rồi bắt đủ 26.
- **2026-12-31, để ý:** ở Ban đêm viền của ảnh đang chọn (`accent`) chỉ tương phản 1,78:1 với nền phiếu, khó thấy; `accent-text` được 9,13:1. Spec và C18 ghi `accent` nên chưa đổi, chờ người dùng. Safari trước 16.4 vẽ `outline` không bo góc, nên trên iPhone 11 viền đó có thể vuông góc: chưa xem trên máy thật.
- **2026-12-31, đối chiếu Requirement Coverage:** mọi dòng dưới đây xanh. R19: D/C1–C3, C26 và Step 3 mục 3–6 (test đầu tiên của C3 mất cùng phiếu cũ ở Task 2; với phiếu mới, C3 nằm trong hai test của C5 và C26). R90: D/C9. R91: D/C5, C10. R92: D/C4, C11. R93: D/C15, C20, `D/R93` và bấm thật. R94: D/C18, C19, `D/R94`. R95: D/C16, C21. R96: D/C22. R97: D/C17, C23. R98: D/C5, C23. R99: D/C6, C11, C12, C14. R100: D/C6, C14. R101: D/C24–C26. R102: D/C8. R103: D/C7, C12 và Step 3 mục 7. R104: D/C13. T24: D/C4, C5, C15–C17, C19, C21–C23. T25: D/C9–C13, C18, C24, C25. T26: D/C6–C8, C14. T27: Step 1. Ngoài spec (Task 5): D/C27, C28. R13: D/G1 (A/G2 và A/G4, chỉ thêm số vào tên). R116: D/G2 (thêm số vào tên nhóm test cũ). A5: phần đo trên máy Mac lúc viết plan; bộ nhớ của iPhone 11 chờ M6. M6, M7: người dùng, Bước 50 mục 9 và 10.
- **2026-12-31, sau khi lên `main`:** người dùng chọn "Đổi cho rõ": viền của ảnh đang chọn (R94, C18) dùng `accent-text` thay cho `accent`. Ở Ban đêm tương phản với nền phiếu từ 1,78:1 lên 9,13:1; theme Tối sáng hơn một chút; năm theme kia hai màu bằng nhau nên không đổi. Test của C18 đỏ trước. Đã xem trên trang thật ở Ban đêm và Tối.
