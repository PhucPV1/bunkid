# Kim Bun — Sổ kỷ niệm, plan A: bản ảnh nhỏ, bảng ảnh bìa, luật xếp theo tháng Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-31-kim-bun-so-ky-niem-design.md` (approved 2026-12-31)

**Status:** implemented 2026-12-31

**Goal:** Từ plan này, mỗi ảnh thêm vào Sổ kỷ niệm có thêm một bản nhỏ 480 px trong kho, và gửi lại một ảnh bị rớt mạng không sinh ảnh thứ hai. Có sẵn cho mốc B, C, D: bảng `photo_covers` với cách đọc và đặt ảnh bìa, và luật xếp ảnh theo tháng tuổi. Màn hình chưa đổi gì.

**Architecture:** Bản nhỏ đi cùng đường với tệp gốc: `usePhotoActions().upload` tạo nó, `uploadPhoto` lưu cả hai rồi mới thêm dòng. Ảnh của lần khám gọi `uploadPhoto` không có `thumb` và `id`, nên đi đúng đường cũ. Ảnh bìa là một bảng riêng vì thành viên không được sửa dòng ảnh của người khác. Luật xếp tháng là hàm thuần trong `lib/rules/photos.ts`.

**Tech Stack:** Next.js 16.4.6, React 19, TypeScript `strict`, TanStack Query 5.105.0, supabase-js 2.118.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun, Supabase CLI 2.122.0 với pgTAP trong Docker. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-so-ky-niem`, tạo từ `main` tại `4bbd591`. Mốc đo ở đó: `Tests  3556 passed (3556)`, `tsc` sạch, pgTAP `Files=20, Tests=284`, `Result: PASS`.

**Các plan của spec** (spec §7.9; một unit, mỗi mốc lên `main` riêng được):

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Bản ảnh nhỏ, bảng ảnh bìa, luật xếp theo tháng | tệp này; kịch bản đi thử ở `docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-a-walk.mjs.txt` |
| B | Trang Sổ kỷ niệm mới | chưa viết |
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

- Tên mỗi test mới bắt đầu bằng số dòng của nó, ví dụ `A/G1: …`, `A/C7: …`. Số chạy liền qua cả plan: G1–G5, C1–C38.
- Mọi lệnh `supabase` ở đây chỉ đụng máy chủ cục bộ trong Docker. **Không chạy `supabase db push`**: đó là bước M1 của người dùng. Không chạy `bun run db:reset`, vì nó xóa dữ liệu cục bộ đang có; dùng `migration up --local` như Task 3.
- Không đọc tệp `.env*` nào. Task 5 truyền địa chỉ máy chủ cục bộ qua biến môi trường của lệnh.
- `lib/supabase/types.ts` là tệp sinh ra: chỉ đổi bằng `bun run db:types`, không sửa tay, không định dạng lại.
- Không sửa tệp plan bằng công cụ có định dạng khi lưu: đánh dấu ô và ghi Execution Log bằng lệnh shell.
- Spec và plan này chưa commit lúc viết plan. Đẩy lên `main` là triển khai: cần lời đồng ý của người dùng.

## Requirement Coverage

| Task | After this task | Delivers |
| --- | --- | --- |
| 1 — Ảnh thêm mới có bản nhỏ | Thêm một ảnh bằng phiếu hiện tại thì kho có tệp gốc và bản nhỏ; xóa ảnh thì mất cả hai | R10–R16; R17 (ký và chọn đường dẫn); R18, R111 (giữ nguyên); T4, T5 (trừ phần `id`), T6; T7 (phần ký) |
| 2 — Gửi lại không sinh ảnh trùng | Gửi lại một ảnh với cùng `id` sau khi mất kết nối thì xong mà không có ảnh thứ hai, không mất tệp | R19; T5 (phần `id`) |
| 3 — Bảng ảnh bìa | Thành viên nào cũng chọn được một ảnh làm bìa, máy chủ ghi ai chọn và lúc nào | R1–R7, R9, R114; T1–T3 |
| 4 — Luật xếp theo tháng | Từ danh sách ảnh và các lựa chọn bìa ra được từng tháng: nhãn, ảnh bìa, các ô và số "+N" | R8 (không có lựa chọn nào), R20–R25, R66 (bìa đi theo ảnh), R112, R113; T8–T11 |
| 5 — Kiểm cuối | Cả bộ test, build và một lần thêm rồi xóa ảnh thật trên máy chủ cục bộ | T27 cho mốc A; R116 (mốc A) |
| Not in this plan | | R8, R17 trên giao diện, T7 (ô vẽ), T12–T15, R30–R40: plan B. R41–R68, R70–R77, R80–R82, R110, R115, T16–T23: plan C. R90–R104, T24–T26: plan D. T28 và Bước 50 của checklist: plan có màn hình tương ứng. M1–M8: người dùng |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai chốt |
| --- | --- | --- | --- |
| A1, A4 chưa ai kiểm | Đã kiểm ngày 2026-12-31 trên Supabase cục bộ, cả hai đúng. Tệp thiếu: mục đó có `error`, `signedUrl` là `null`, tệp khác vẫn được ký. Gửi trùng: `StorageApiError` với `statusCode` "409", `code` "KeyAlreadyExists" (spec nêu ví dụ `ResourceAlreadyExists`). Dòng trùng: `code` "23505" | Plan nhận "tệp đã có" bằng `statusCode` "409", không bằng tên lỗi, vì tên có thể khác giữa các bản máy chủ | assistant |
| R19: "khi máy chủ trả lời từ chối, không xóa khi mất kết nối" | "Từ chối" là lỗi của lệnh thêm dòng có `code` khác rỗng. Mất kết nối cho `code` rỗng (đã thử). Lỗi không rõ thì coi như mất kết nối, không xóa tệp | Nhầm về phía giữ tệp chỉ tốn chỗ; nhầm về phía xóa là mất ảnh | gap filled — assistant |
| R14: lưu bản nhỏ bị lỗi thì vẫn thêm dòng | Tạo bản nhỏ bị lỗi cũng vậy: ảnh vẫn được lưu, không có bản nhỏ | Cùng một ý: bản nhỏ không được cản việc lưu ảnh | gap filled — assistant |
| R16: `deletePhoto` xóa cả bản nhỏ | Áp cho mọi ảnh, kể cả ảnh của lần khám vốn không có bản nhỏ | Một đường xóa; đã thử: xóa kèm một tên không có không phải là lỗi | gap filled — assistant |
| R23 không nói khi hai lựa chọn cùng một thời điểm | Lấy ảnh đứng trước trong danh sách | Chỉ cần cho kết quả ổn định | gap filled — assistant |

## Contracts with Other Plans

**Consumes, đã trên `main`:** `lib/data/photos.ts`, `lib/rules/photos.ts`, `lib/photoCompress.ts`; hàm SQL `is_member`, `baby_family`, `forbid_immutable_change`, `photo_matches_baby`.

**Produces, cho plan B, C, D** (chữ ký đầy đủ ở mục Interfaces của từng task):

- Cho B: `photoPaths`, `photoLink`, `photoMonths`, `foldRest`, `type PhotoMonth`, `usePhotoCovers`.
- Cho C: `useSetCover`, `photoLink`.
- Cho D: `makeThumb`; `usePhotoActions().upload` nhận `thumb` và `id`.

---

### Task 1: Ảnh thêm mới có bản nhỏ

**Files:**

- Modify: `lib/photoCompress.ts`, `lib/rules/photos.ts`, `lib/data/photos.ts` (`usePhotoActions`, `uploadPhoto`, `deletePhoto`)
- Test: `lib/photoCompress.test.ts` (mới), `lib/rules/photos.test.ts`, `lib/data/photos.test.ts`

**Interfaces:**

- Produces:

```ts
// lib/rules/photos.ts
export const THUMB_SIDE = 480;
export const THUMB_QUALITY = 0.75;
export const MAX_PHOTO_BYTES = 5_242_880; // the check on photos.size_bytes
export function thumbPath(path: string): string; // "a/b/c.jpg" → "a/b/c.thumb.jpg"
// R17: what a run of the list asks links for: of each photo its file, then its small copy.
export function photoPaths(photos: readonly { storage_path: string }[]): string[];
// R17: "thumb": the small copy, else the file; "full": the file. undefined: no link yet.
export function photoLink(
  urls: Record<string, string> | undefined, photo: { storage_path: string }, size: "thumb" | "full",
): string | undefined;

// lib/photoCompress.ts
export async function compressPhoto(file: File, options?: { maxSide?: number; quality?: number }): Promise<Blob>;
export async function makeThumb(file: File): Promise<Blob>;

// lib/data/photos.ts: uploadPhoto's input has one more field, thumb?: Blob.
// usePhotoActions().upload takes { file, takenOn, caption, title?, thumb? }.
```

**Test seams:** `photoCompress.test.ts`: `createImageBitmap` và `document.createElement` là hàm giả đặt bằng `vi.stubGlobal`; canvas giả ghi lại cỡ, đối số của `drawImage` và của `toBlob`. `data/photos.test.ts`: client Supabase giả đang có trong tệp (`db.calls`, `db.results`), thêm `createSignedUrls`; `@/lib/photoCompress` giả thêm `makeThumb`, và cỡ mà `compressPhoto` giả trả về đổi được theo từng test.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G1 | ảnh 4032 × 3024 | `compressPhoto(file)` | canvas 1600 × 1200; `toBlob` nhận "image/jpeg" và 0,8; `createImageBitmap` nhận `{ imageOrientation: "from-image" }`; `close` của bitmap được gọi | R10; T4 |
| G2 | — | `uploadPhoto` với `visitId` "v1", không `thumb` | đúng hai lời gọi: `upload` tệp `f1/b1/{uuid}.jpg` với `{ contentType: "image/jpeg", upsert: false }`, rồi `insert` với `size_bytes` 1234 | R13; T5 |
| G3 | máy chủ ký được `a.jpg`, trả `{ path: "b.jpg", signedUrl: null, error: "…" }` cho `b.jpg` | chạy `queryFn` của `usePhotoUrls(["a.jpg", "b.jpg"])`; đọc các tùy chọn của nó | kết quả chỉ có khóa `a.jpg`; `placeholderData` là `keepPreviousData`; `staleTime` và `refetchInterval` đều là 3.000.000 ms | R17, R18, R111; T7 |
| C1 | ảnh 3024 × 4032 | `compressPhoto(file, { maxSide: 480, quality: 0.75 })` | canvas 360 × 480; chất lượng 0,75 | R10; T4 |
| C2 | ảnh 1200 × 1600; ảnh 400 × 300 | `makeThumb` | canvas 360 × 480; 400 × 300; cả hai chất lượng 0,75 | R10; T4 |
| C3 | — | `thumbPath("a/b/c.jpg")` | "a/b/c.thumb.jpg" | R11; T4 |
| C4 | `thumb` cỡ 24 | `uploadPhoto` với `thumb`, tên "Biết lẫy" | ba lời gọi theo thứ tự: `upload` tệp gốc, `upload` cùng tên với đuôi `.thumb.jpg` mang đúng `thumb` và cùng tùy chọn, `insert`; dòng có `storage_path` là tệp gốc, `size_bytes` 1258, `title` "Biết lẫy" | R12, R15; T5 |
| C5 | `thumb` cỡ 24; lần `upload` thứ hai bị lỗi | `uploadPhoto` | xong, không ném lỗi; dòng vẫn được thêm với `size_bytes` 1234 | R14, R15; T5 |
| C6 | tệp gốc cỡ 5.242.000, `thumb` cỡ 1.000 | `uploadPhoto` | `size_bytes` 5.242.880 | R15; T5 |
| C7 | `thumb`; `insert` bị từ chối (`code` "42501") | `uploadPhoto` | ném đúng lỗi đó; một lần `remove` với cả hai đường dẫn | R16; T5 |
| C8 | `thumb`; `upload` bản nhỏ lỗi rồi `insert` bị từ chối | `uploadPhoto` | một lần `remove` chỉ với tệp gốc | R16; T5 |
| C9 | `thumb`; `upload` tệp gốc lỗi | `uploadPhoto` | ném lỗi đó; không có lời gọi nào sau nó | R12; T5 |
| C10 | `upload` của `usePhotoActions("b1", "f1")`, gọi `mutationFn` với `{ file, takenOn, caption }` | như khi phiếu thêm hiện tại gửi | `makeThumb` được gọi một lần với `file`; bản nhỏ nó trả về được lưu | R12; T5 |
| C11 | như C10 nhưng có sẵn `thumb` | gọi `mutationFn` | `makeThumb` không được gọi; `thumb` đó được lưu | R12 |
| C12 | như C10, `makeThumb` ném lỗi | gọi `mutationFn` | hai lời gọi: tệp gốc và `insert`; không ném lỗi | R14 |
| C13 | ảnh có `storage_path` "f1/b1/p1.jpg" | `deletePhoto` | một lần `remove(["f1/b1/p1.jpg", "f1/b1/p1.thumb.jpg"])`, rồi xóa dòng; 0 dòng thì `PermissionDeniedError` | R16; T6 |
| C14 | 24 ảnh | `photoPaths` | 48 đường dẫn: của ảnh 1 là gốc rồi nhỏ, tới ảnh 2… | R17; T7 |
| C15 | có cả hai đường dẫn; chỉ có gốc; không có gì; `urls` là `undefined` | `photoLink` với "thumb", rồi "full" | "thumb": nhỏ, gốc, `undefined`, `undefined`; "full": gốc, gốc, `undefined`, `undefined` | R17; T7 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/photoCompress.test.ts lib/rules/photos.test.ts lib/data/photos.test.ts`
Expected (not run here): G1–G3 xanh, C1–C15 đỏ, các test cũ xanh

- [x] **Step 2: Làm bản nhỏ**

Notes:

- `fitWithin(width, height, max)` đã nhận cạnh dài; `compressPhoto` chỉ cần truyền tiếp.
- Trong `upload` của `usePhotoActions`, tạo bản nhỏ trước rồi mới gọi `uploadPhoto` (hàm này nén tệp gốc). Đừng chạy hai việc song song: mỗi ảnh máy ảnh giải nén ra khoảng 48 MB trên iPhone 11.
- Client Supabase trả lỗi trong `{ error }` chứ không ném; lần lưu bản nhỏ phải đọc `error` để biết tính cỡ (C5) và xóa những gì (C8).
- Test cũ "removes the object first, then the row" của `deletePhoto` mong một đường dẫn: sửa nó thành C13. Không test cũ nào khác phải đổi.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/photoCompress.test.ts lib/rules/photos.test.ts lib/data components/photos components/illness && bun run typecheck`
Expected: mọi test xanh; `tsc` thoát 0

### Task 2: Gửi lại không sinh ảnh trùng

**Files:**

- Modify: `lib/data/photos.ts` (`uploadPhoto`, kiểu đầu vào của `usePhotoActions().upload`)
- Test: `lib/data/photos.test.ts`

**Interfaces:**

- Consumes: `uploadPhoto` với `thumb` từ Task 1.
- Produces: `uploadPhoto` và `usePhotoActions().upload` nhận thêm `id?: string`, một UUID dùng cho dòng ảnh và tên tệp. Cùng một ảnh thì mọi lần gửi dùng cùng `id`.

**Test seams:** như Task 1. Các lỗi giả lấy đúng dạng đã đo trên máy chủ cục bộ: TRÙNG TỆP `{ name: "StorageApiError", message: "The resource already exists", status: 400, statusCode: "409", code: "KeyAlreadyExists" }`; TRÙNG DÒNG `{ code: "23505", message: "duplicate key value violates unique constraint \"photos_pkey\"" }`; RỚT KHI GỬI TỆP `{ name: "StorageUnknownError", message: "Failed to fetch" }`; RỚT KHI THÊM DÒNG `{ message: "TypeError: Failed to fetch", hint: "", code: "" }`; TỪ CHỐI `{ code: "42501", message: "denied" }`. `U` là một UUID v4 cố định.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G4 | không có `id`; `upload` trả TRÙNG TỆP; lần khác `insert` trả RỚT KHI THÊM DÒNG | `uploadPhoto` với `visitId` | lần đầu ném lỗi, không gọi `insert`; lần sau ném lỗi và có một lần `remove`, như hôm nay | R19 (không `id`), R13 |
| C16 | `id` là `U` | `uploadPhoto` | tệp gốc là `f1/b1/U.jpg`, bản nhỏ `f1/b1/U.thumb.jpg`, dòng có `id` `U` | R19 |
| C17 | `id`, `thumb` cỡ 24; cả hai `upload` trả TRÙNG TỆP | `uploadPhoto` | `insert` vẫn được gọi, `size_bytes` 1258; xong, không ném lỗi | R19; T5 |
| C18 | `id`; `insert` trả TRÙNG DÒNG | `uploadPhoto` | xong, không ném lỗi, không có `remove` | R19; T5 |
| C19 | `id`; `insert` trả RỚT KHI THÊM DÒNG | `uploadPhoto` | ném đúng lỗi đó; không có `remove` | R19; T5 |
| C20 | `id`, `thumb`; `insert` trả TỪ CHỐI | `uploadPhoto` | ném lỗi đó; một lần `remove` với cả hai đường dẫn | R16, R19; T5 |
| C21 | `id`; `upload` tệp gốc trả RỚT KHI GỬI TỆP | `uploadPhoto` | ném lỗi đó; không có lời gọi nào sau nó | R19 |
| C22 | `id` `U`; lần một `insert` trả RỚT KHI THÊM DÒNG; lần hai hai `upload` trả TRÙNG TỆP và `insert` trả TRÙNG DÒNG | gọi `mutationFn` của `upload` hai lần với cùng đầu vào | lần một ném lỗi, lần hai xong; tên tệp và mã dòng của cả hai lần đều là `U`; không lần nào có `remove` | R19; T5 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/data/photos.test.ts`
Expected (not run here): G4 xanh, C16–C22 đỏ

- [x] **Step 2: Cho `uploadPhoto` nhận `id`**

Notes:

- Chỗ nguy hiểm nhất của plan: máy chủ đã nhận dòng nhưng câu trả lời bị rớt. Nếu lúc đó xóa tệp thì ảnh đã lưu mất hình. Vì vậy khi có `id`, chỉ `remove` khi `error.code` của lệnh thêm dòng khác rỗng và khác "23505".
- "Tệp đã có" nhận bằng `statusCode === "409"`, chỉ khi có `id`. Không dùng `upsert: true`: kho không có policy cập nhật, nên lệnh đó bị từ chối.

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/data components/illness && bun run typecheck`
Expected: mọi test xanh, trong đó `lib/data/illnessVisits.test.ts` không phải sửa; `tsc` thoát 0

### Task 3: Bảng ảnh bìa

**Files:**

- Create: `supabase/migrations/20261231000100_photo_covers.sql`, `supabase/tests/021_photo_covers.test.sql`
- Modify: `lib/supabase/types.ts` (sinh lại), `lib/supabase/rows.ts`, `lib/data/photos.ts`
- Test: `lib/data/photos.test.ts`

**Interfaces:**

- Produces:

```ts
// lib/supabase/rows.ts
export type PhotoCoverRow = Tables["photo_covers"]["Row"];
export type PhotoCover = Pick<PhotoCoverRow, "photo_id" | "chosen_at">;

// lib/data/photos.ts
export function usePhotoCovers(babyId: string): UseQueryResult<PhotoCover[]>; // key ["photo-covers", babyId]
export function useSetCover(babyId: string): UseMutationResult<void, Error, string>; // the photo's id
```

- [x] **Step 1: Viết migration, đúng từng chữ**

Tệp này đã chạy thử bằng `psql` trong một giao dịch được hoàn tác trên máy chủ cục bộ, và cho đúng kết quả của C23–C31. Bản pgTAP thì chưa viết.

```sql
-- Spec 2026-12-31 R1–R6: the photos a family chose as the cover of a month.
-- One row per chosen photo. The month itself is not stored: it follows from the
-- photo's day and the baby's day of birth, and the newest choice of a month wins.
create table public.photo_covers (
  photo_id uuid primary key references public.photos (id) on delete cascade,
  baby_id uuid not null references public.babies (id) on delete cascade,
  chosen_by uuid not null default auth.uid() references auth.users (id),
  chosen_at timestamptz not null default now()
);
create index photo_covers_baby_idx on public.photo_covers (baby_id);

-- The server says who chose and when, whatever the phone sends.
create function public.stamp_photo_cover() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.chosen_at := clock_timestamp();
  new.chosen_by := coalesce(auth.uid(), new.chosen_by);
  return new;
end $$;

create trigger photo_covers_immutable before update on public.photo_covers
  for each row execute function public.forbid_immutable_change('photo_id', 'baby_id');
create trigger photo_covers_stamp before insert or update on public.photo_covers
  for each row execute function public.stamp_photo_cover();

alter table public.photo_covers enable row level security;

-- Every member of the baby's family reads, chooses and clears (like
-- medicine_schedules), also for a photo that another member added.
create policy photo_covers_select on public.photo_covers for select to authenticated
  using (public.is_member(public.baby_family(baby_id)));
create policy photo_covers_insert on public.photo_covers for insert to authenticated
  with check (
    public.is_member(public.baby_family(baby_id))
    and public.photo_matches_baby(photo_id, baby_id)
  );
create policy photo_covers_update on public.photo_covers for update to authenticated
  using (public.is_member(public.baby_family(baby_id)))
  with check (
    public.is_member(public.baby_family(baby_id))
    and public.photo_matches_baby(photo_id, baby_id)
  );
create policy photo_covers_delete on public.photo_covers for delete to authenticated
  using (public.is_member(public.baby_family(baby_id)));
```

- [x] **Step 2: Viết `021_photo_covers.test.sql`**

**Test seams:** pgTAP thật trên máy chủ cục bộ, theo mẫu `supabase/tests/013_reminders.test.sql`: cả tệp nằm trong `begin; … rollback;`, đổi người bằng `set_config('request.jwt.claims', …)` và `set local role authenticated`. Nhà F có A (chủ), B (thành viên) và hai bé X, Y; nhà khác có C. Ảnh P1, P2 của bé X do A thêm. Mã kết thúc bằng `21`.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C23 | là B | thêm `(P1, X)` kèm `chosen_at` "2000-01-01" và `chosen_by` là A | được nhận; dòng có `chosen_by` là B, `chosen_at` trong vòng 1 phút trở lại | R2, R4; T1 |
| C24 | sau C23, đã thêm `(P2, X)` | là A, `insert … on conflict (photo_id) do update set photo_id = excluded.photo_id, baby_id = excluded.baby_id` cho P1 | được nhận; `chosen_at` của P1 lớn hơn của P2; `chosen_by` là A | R2, R4; T1 |
| C25 | là B, có dòng của P1 | đổi `baby_id` thành Y | lỗi "P0001", "immutable_column: baby_id" | R3; T1 |
| C26 | là B, có dòng của P1, P2 | đổi `photo_id` của P1 thành một mã khác | lỗi "P0001", "immutable_column: photo_id" | R3; T1 |
| C27 | là B | thêm `(P1, Y)` khi P1 chưa có dòng | lỗi "42501" | R5; T2 |
| C28 | là C, có dòng của P1 | đọc bảng; thêm `(P2, X)` | đọc ra rỗng; lỗi "42501" | R6; T2 |
| C29 | là C, có dòng của P1 | cập nhật và xóa mọi dòng, `returning photo_id` | cả hai ra rỗng; dòng của P1 còn nguyên | R6; T2 |
| C30 | là B, dòng của P2 do A chọn | xóa dòng đó | được nhận, dòng mất | R4 |
| C31 | có dòng của P1 | xóa ảnh P1 khỏi `photos` | dòng của P1 mất theo | R1, R114; T2 |

Run: `bunx supabase start -x studio,realtime,edge-runtime,logflare,vector,imgproxy,mailpit,postgres-meta,supavisor`, rồi `bunx supabase test db`
Expected (not run here): tệp 021 hỏng vì chưa có bảng `photo_covers`; 20 tệp kia xanh. Nếu Docker chưa chạy: `open -a OrbStack` rồi chờ `docker info` trả lời

- [x] **Step 3: Áp migration lên máy chủ cục bộ và sinh lại kiểu**

Run: `bunx supabase migration up --local && bunx supabase test db`
Expected (not run here): dòng áp `20261231000100_photo_covers.sql`; `Files=21`, `Result: PASS`

Run: `bun run db:types && git diff --stat && bun run typecheck`
Expected (not run here): trong các tệp đã theo dõi chỉ `lib/supabase/types.ts` đổi thêm so với Task 2, chỉ có dòng thêm, có khối `"photo_covers"`; `tsc` thoát 0

- [x] **Step 4: Viết test cho hai hook, xem chúng đỏ**

**Test seams:** như Task 1; chuỗi lệnh giả có thêm `upsert`; `useQueryClient` giả trả về `invalidateQueries` ghi lại đối số.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| C32 | máy chủ trả một dòng `{ photo_id, chosen_at }` | `usePhotoCovers("b1")`, chạy `queryFn` | khóa `["photo-covers", "b1"]`, `staleTime` 60.000; lời gọi là `select("photo_id, chosen_at")` và `eq("baby_id", "b1")` trên `photo_covers`; kết quả là đúng dòng đó | R7; T3 |
| C33 | máy chủ trả `{ code: "PGRST205" }` (bảng chưa có) | chạy `queryFn` | ném đúng lỗi đó | R7, R8 |
| C34 | — | `useSetCover("b1")`, `mutationFn("p1")`, rồi `onSettled` | `upsert({ photo_id: "p1", baby_id: "b1" }, { onConflict: "photo_id" })` trên `photo_covers`; sau đó làm mới đúng khóa `["photo-covers", "b1"]`. Máy chủ trả `{ code: "42501" }` thì ném đúng lỗi đó | R9; T3 |

Run: `bunx vitest run lib/data/photos.test.ts`
Expected (not run here): C32–C34 đỏ

- [x] **Step 5: Viết hai hook, chạy lại, tắt máy chủ cục bộ**

Notes:

- Theo mẫu `lib/data/medicineSchedules.ts:11-25` và `:44-70`. Không gửi `chosen_at` hay `chosen_by`: máy chủ tự ghi.
- Hook không nuốt lỗi: trang (plan B) coi `data` thiếu là chưa ai chọn (R8).

Run: `bunx vitest run lib/data && bun run typecheck && bunx supabase stop`
Expected: mọi test xanh; `tsc` thoát 0; các container `…_bun-kid` dừng, container khác không bị đụng

### Task 4: Luật xếp theo tháng

**Files:**

- Modify: `lib/rules/photos.ts`
- Test: `lib/rules/photos.test.ts`

**Interfaces:**

- Consumes: `type PhotoCover` từ Task 3; `addMonths` (`lib/rules/days.ts`).
- Produces:

```ts
// R20: whole calendar months from the day of birth to that day; 0 before it.
export function ageMonthsOn(dob: string, day: string): number;
export function monthLabel(months: number): string;
export type PhotoMonth<T> = { months: number; label: string; photos: T[]; cover: T; rest: T[] };
// photos: in the order of the list, the newest first. covers: in any order.
export function photoMonths<T extends { id: string; taken_on: string; title: string | null }>(
  photos: readonly T[], dob: string, covers: readonly PhotoCover[],
): PhotoMonth<T>[];
// R25: the small squares of a month. more > 0: the last of `shown` is dimmed and reads "+{more}".
export function foldRest<T>(rest: readonly T[], open: boolean): { shown: T[]; more: number };
```

**Test seams:** hàm thuần, không giả gì. Ngày sinh `D` là "2026-08-15". Danh sách `L`, mới trước: a "2026-12-20" không tên; b "2026-12-16" tên "A"; c "2026-12-14" không tên; d "2026-11-15" tên "B"; e "2026-08-20" không tên.

**Cases:**

| # | Given | When | Then | Proves |
| --- | --- | --- | --- | --- |
| G5 | — | `memoryLine`, `memoryLabel`, `photoBatches`, `usage` | các test đang có của chúng vẫn xanh, không sửa | luật đang dùng không đổi |
| C35 | ngày sinh 2026-01-31, 2024-02-29, 2026-08-15; mọi ngày từ ngày sinh tới hết 26 tháng | so `ageMonthsOn` với số tháng đọc từ `formatAgeVi` ("{n} ngày" là 0) | bằng nhau ở mọi ngày; riêng ngày sinh 2026-01-31: ngày 2026-02-27 là 0, 2026-02-28 là 1, 2026-03-30 là 1, 2026-03-31 là 2; ngày 2025-12-31 là 0 | R20, R112; T8 |
| C36 | `L`, không ai chọn bìa; thêm f "2026-08-01" (trước ngày sinh) ở cuối | `photoMonths(…, D, [])` | ba tháng theo thứ tự: 4 "4 tháng tuổi" [a, b], bìa b, còn lại [a]; 3 "3 tháng tuổi" [c, d], bìa d, còn lại [c]; 0 "Dưới 1 tháng tuổi" [e, f], bìa e, còn lại [f]. Danh sách rỗng cho `[]`; `monthLabel(1)`, `monthLabel(15)` là "1 tháng tuổi", "15 tháng tuổi" | R8, R21–R24, R112; T9, T10 |
| C37 | `L`; lựa chọn lần lượt: [a]; [a lúc "2026-12-31T07:00:00.1234+00:00", b lúc "2026-12-31T07:00:00.123456+00:00"] và thứ tự ngược lại; [c]; [một mã không có trong danh sách]; [a, b] cùng một lúc | `photoMonths` | bìa của tháng 4: a (còn lại [b]); b, b; b, và bìa của tháng 3 là c; b; a | R23, R66, R113; T10 |
| C38 | số ảnh còn lại 0, 1, 8, 9, 39 | `foldRest(rest, false)`; `foldRest` của 39 với `open` là `true` | số ô 0, 1, 8, 8, 8; `more` 0, 0, 0, 2, 32; các ô là những ảnh đầu, đúng thứ tự; khi mở: 39 ô, `more` 0 | R25; T11 |

- [x] **Step 1: Viết test cho từng dòng, xem chúng đỏ**

Run: `bunx vitest run lib/rules/photos.test.ts`
Expected (not run here): G5 xanh, C35–C38 đỏ

- [x] **Step 2: Viết các hàm**

Notes:

- Xóa test "is no longer grouped by month of age" (`lib/rules/photos.test.ts:51-54`): nó cấm hai tên `monthLabel`, `ageMonthsOn` theo R69 của spec 2026-12-24, điều spec này đã thay.
- Đếm tháng như `formatAgeVi` (`lib/rules/time.ts:45-57`): hiệu của năm và tháng, bớt một khi `addMonths(dob, n)` còn sau ngày đó. Hiệu số ngày chia 30 hay so ngày trong tháng đều sai ở C35.
- So `chosen_at` bằng chuỗi, không bằng `Date.parse`: PostgREST trả phần triệu giây, `Date.parse` cắt mất (C37).

- [x] **Step 3: Chạy lại, xem chúng xanh**

Run: `bunx vitest run lib/rules/photos.test.ts && bun run typecheck`
Expected: mọi test xanh; `tsc` thoát 0

### Task 5: Kiểm cuối mốc A

**Files:** không sửa tệp nào của repo.

- [x] **Step 1: Cả bộ test, kiểu và build**

Run, song song được: `bunx vitest run`; `bun run typecheck && bun run build`
Expected (not run here): không test nào đỏ, tổng lớn hơn 3556; `tsc` và build thoát 0. Nếu `next build` thoát ngay với một thông báo về bản vá bảo mật thì chạy lại một lần

- [x] **Step 2: Mở app với máy chủ cục bộ**

Các bước 2–4 đã chạy thử trên mã chưa sửa ngày 2026-12-31; khi đó kho chỉ có một tệp `<id>.jpg` sau khi thêm. `W` là một thư mục tạm ngoài repo; mọi lệnh chạy từ gốc repo.

Run:

```bash
cp docs/blueprint/plans/2026-12-31-kim-bun-so-ky-niem-a-walk.mjs.txt "$W/walk.mjs"
bunx supabase start -x studio,realtime,edge-runtime,logflare,vector,imgproxy,mailpit,postgres-meta,supavisor
bun "$W/walk.mjs" setup   # in ra một dòng lệnh để dán vào trang
```

Rồi chạy nền, giữ mã tiến trình để tắt sau:

```bash
KEY="$(bunx supabase status -o json 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin)["ANON_KEY"])')"
echo $$ > "$W/next.pid" && NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY="$KEY" exec node node_modules/next/dist/bin/next dev -p 3917
```

Mở `http://localhost:3917/offline` bằng Claude in Chrome (không nối được thì hỏi người dùng về khung Browser trong app), chạy dòng lệnh mà `setup` in ra, rồi mở `http://localhost:3917/anh` và chạy trong trang:

```js
[...new Set(performance.getEntriesByType("resource").map((e) => new URL(e.name).host))].join()
```

Expected: dòng lệnh trả `true`; trang ghi "Chưa có kỷ niệm nào."; các máy chủ là `localhost:3917,127.0.0.1:54321`. **Có tên máy chủ nào khác thì dừng ngay, không thêm ảnh.**

- [x] **Step 3: Thêm một ảnh, xem kho, rồi xóa**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-add` in ra: nó vẽ một ảnh giả, thêm bằng phiếu hiện tại với tên "Ảnh thử" và đợi thẻ hiện.

Run: `bun "$W/walk.mjs" check`
Expected: trang trả 1; lệnh in `{"rows":1,"files":["<id>.jpg","<id>.thumb.jpg"],"sameSize":true,"title":"Ảnh thử"}`

Rồi chạy trong trang đoạn mà `bun "$W/walk.mjs" page-delete` in ra: nó mở ảnh đó và bấm "Xóa ảnh".

Run: `bun "$W/walk.mjs" check`
Expected: trang trả `true`; lệnh in `{"rows":0,"files":[],"sameSize":true,"title":null}`

- [x] **Step 4: Dọn, kể cả khi bước trên hỏng**

Chạy trong trang đoạn mà `bun "$W/walk.mjs" page-clean` in ra (nó chỉ chịu chạy ở cổng 3917, trả "clean page"), rồi đóng tab. Sau đó:

Run: `bun "$W/walk.mjs" clean; kill "$(cat "$W/next.pid")"; bunx supabase stop; git status --short`
Expected: `clean`; các container `…_bun-kid` dừng; `git status` chỉ nêu các tệp của Task 1–4, spec và các tệp plan

---

## Execution Log

- **2026-12-31, Task 1, Step 1:** `Expected` ghi C1–C15 đỏ; thật ra C9 đã xanh trên mã cũ, vì mã cũ cũng dừng ngay khi lưu tệp gốc lỗi. Giữ nguyên test C9 như một dòng canh. Đã thử phá mã (đọc lỗi của tệp gốc sau khi lưu bản nhỏ) thì C9 đỏ, nên nó có bắt lỗi. 14 dòng kia đỏ đúng như ghi.
- **2026-12-31, Task 2, Step 2:** không dòng nào nói phải làm gì khi có `id`, tệp đã có sẵn từ lần gửi trước (409), rồi lệnh thêm dòng bị trả lỗi có `code` (ví dụ máy chủ quá giờ). Lần gửi trước có thể đã lưu xong dòng mà câu trả lời bị rớt, nên xóa tệp lúc đó là mất ảnh. Quyết định: chỉ xóa những tệp do chính lần gửi đó lưu được ("mọi tệp vừa lưu" của R16); nhầm thì chỉ tốn chỗ trong kho. Thêm một test thứ hai mang tên A/C20 cho chỗ này.
- **2026-12-31, Task 4, Step 1:** G5 nói các test đang có không sửa, còn mục "Ghi chú khi thực thi" đòi mỗi dòng có test mang tên nó. Giữ nguyên các test cũ và thêm một test ngắn mang tên A/G5 cho bốn hàm `memoryLine`, `memoryLabel`, `photoBatches`, `usage`.
- **2026-12-31, Task 3:** đúng plan. Trước migration tệp 021 hỏng vì chưa có bảng, 20 tệp kia xanh; sau đó `Files=21, Tests=304`, `Result: PASS`. `types.ts` chỉ có 26 dòng thêm.
- **2026-12-31, Task 5:** đúng plan. `Tests  3599 passed (3599)`, 310 tệp; `tsc` và build thoát 0. Đi thử trong Chrome: từ lúc mở trang tới lúc dọn chỉ có `localhost:3917,127.0.0.1:54321`; hai dòng `check` đúng từng chữ như Expected; tệp gốc 34.313 byte, bản nhỏ 8.316 byte.
- **2026-12-31, ngoài plan:** phá thử 27 chỗ trong `lib/photoCompress.ts`, `lib/rules/photos.ts`, `lib/data/photos.ts`, test bắt đủ 27. Migration không phá thử.
- **2026-12-31, đối chiếu Requirement Coverage:** mọi dòng dưới đây xanh. T1: A/C23–C26 (R1–R4), A/C30 (R4). T2: A/C27 (R5), A/C28, C29 (R6), A/C31 (R1, R114). T3: A/C32, C33 (R7), A/C34 (R9). T4: A/G1, C1, C2 (R10), A/C3 (R11). T5: A/G2 (R13), A/C4–C12 (R12, R14–R16), A/G4, C16–C22 (R19). T6: A/C13 (R16). T7, phần ký: A/G3 (R17, R18, R111), A/C14, C15 (R17). T8: A/C35 (R20, R112). T9: A/C36 (R21, R22). T10: A/C36, C37 (R8, R23, R66, R113). T11: A/C36 (R24), A/C38 (R25). T27 và R116 cho mốc A: cả bộ test, `tsc`, build, và lần đi thử của Task 5; test của Mốc phát triển và ô Sổ kỷ niệm không phải sửa.
- **2026-12-31, để ý cho plan D:** theo R19, gửi lại một ảnh mà dòng đã có thì coi là xong, nên tên, ghi chú hay ngày người dùng sửa giữa hai lần gửi sẽ không được ghi, và không có lời báo nào. R101 cho sửa các ô đó trước khi bấm "Thử lại", nên plan D cần chốt cách xử lý.
