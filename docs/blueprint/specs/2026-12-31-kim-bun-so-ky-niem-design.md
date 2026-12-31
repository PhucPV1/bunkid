# Kim Bun: Sổ kỷ niệm dễ xem ảnh — Design

**Status:** implemented 2026-12-31
**Date:** 2026-12-31
**Source:** yêu cầu của người dùng ngày 2026-12-31: "giao diện sổ kỉ niệm và hình ảnh đang có layout UX đang không thân thiện và không đẹp, khó xem ảnh, review và đưa ra các phương án đề xuất". Người dùng chọn bộ 1C, 2B, 3A trên bản vẽ, trả lời bốn câu hỏi (§5), rồi duyệt thiết kế ("Duyệt, viết spec").
**Bản vẽ:** https://claude.ai/artifact/3u8QtPhw4iHupPJ6PmSGqE, trang "Đã chốt": "Sổ kỷ niệm", "Xem từng trang", "Chạm vào ảnh: toàn màn hình", "Sửa một ảnh", "Thêm nhiều ảnh", "Khi có ảnh chưa lưu được". Chỗ nào spec này khác bản vẽ thì theo spec.
**Unit:** `web` (PWA Next.js trên Vercel). Một unit, có một migration. Code nền `main` tại `4bbd591`.
**Thay thế:** trong `2026-12-24-kim-bun-giao-dien-co-tranh-design.md`: R62 (phần thanh dung lượng), R64, R65, R66, R67, R68 (phần đang tải), R69 và quyết định D7. Trong `2026-11-26-kim-bun-dot-om-design.md`: cách xem ảnh lớn từ thẻ "Lần khám" (§8.3). Mọi phần khác của hai spec đó giữ nguyên.

## 1. Goal

Mở Sổ kỷ niệm là thấy ảnh chứ không phải thấy khung: ảnh xếp theo tháng tuổi với một ảnh bìa lớn, chạm vào thì lật xem từng ảnh như lật sổ, chạm lần nữa thì ảnh rộng hết màn và phóng to được. Thêm ảnh thì chọn cả chùm một lần. Biết là đạt khi trên iPhone của người dùng: không ảnh nào bị cắt lúc xem ở trang sổ và toàn màn hình; từ một ảnh vuốt được sang ảnh kế; năm ảnh chụp ở hai ngày thêm được trong một lần.

## 2. Non-Goals

- Lưới hai cột so le (1B), màn xem nền tối có dải ảnh nhỏ (2A).
- Vuốt sang ảnh kế khi đang ở toàn màn hình.
- Phóng to bằng chuột hay bàn phím trên máy tính.
- Tạo bản nhỏ cho các ảnh đã có từ trước.
- Bản nhỏ cho ảnh của lần khám, và dùng bản nhỏ trong phiếu Mốc phát triển.
- Video, bình luận, thả tim, tìm kiếm, album tự đặt tên.
- Xem ảnh khi mất mạng.
- Đổi ô "Sổ kỷ niệm" ở trang Lớn lên, đổi địa chỉ `/anh`.
- Thay `window.confirm` ở các màn khác.

## 3. Context

Mỗi dòng là điều đã đọc trong code tại `4bbd591`.

- `components/photos/PhotosScreen.tsx`: trang `/anh`. Đầu trang có nút quay lại "Lớn lên" và `AddPill` "Thêm" (ẩn khi kho ảnh ở mức `full`), rồi thanh dung lượng, rồi một cột thẻ. Tệp này cũng xuất `PhotoViewer`, `PhotoEditForm`, `viewedPhoto`.
- `components/photos/MemoryCard.tsx`: mỗi thẻ ép ảnh vào khung 5:3 bằng `object-cover`. Ảnh dọc 3:4 chỉ còn thấy 45% chiều cao, ảnh dọc 9:16 còn 34%.
- `PhotoViewer` là một `Sheet`: ảnh, dòng ngày và tuổi, ghi chú, nút "Sửa tên và ghi chú" và "Xóa ảnh". Không có cách sang ảnh kế và không phóng to được. Xóa hỏi bằng `window.confirm("Xóa ảnh này? Không khôi phục được.")`.
- `canDelete` là `isOwner || photo.created_by === userId`: chủ gia đình hoặc người thêm ảnh. `supabase/migrations/20261114000800_photos.sql` có policy update và delete đúng theo luật này.
- `components/photos/AddMemorySheet.tsx`: chọn một ảnh, hiện tên tệp, rồi ba ô Tên, Ngày chụp, Ghi chú. Ngày mặc định lấy từ `exifDate(readHead(file))`, không có thì lấy ngày của tệp (`defaultTakenOn` trong `lib/rules/photos.ts`).
- `lib/data/photos.ts`: `usePhotos` đọc ảnh có `visit_id` là `null`, mới nhất trước (`taken_on`, `created_at`, `id`). `usePhotoUrls(paths)` ký đường dẫn có hạn 1 giờ, bỏ qua mục không có `signedUrl`. `uploadPhoto` nén ảnh, lưu tệp, rồi thêm dòng; dòng bị từ chối thì xóa tệp. `deletePhoto` xóa tệp trước, dòng sau. `updatePhotoText` ghi `title` và `caption`.
- `lib/data/illness.ts`: ảnh của lần khám đi qua cùng `uploadPhoto` và `deletePhoto`. Mỗi lần khám có tối đa sáu ảnh.
- `components/illness/VisitsCard.tsx`: chạm ảnh của lần khám thì mở `PhotoViewer` với `canDelete={false}`.
- `lib/photoCompress.ts`: `compressPhoto(file)` vẽ lại ảnh, cạnh dài tối đa 1600 px, JPEG 0,8.
- Trigger `photos_immutable` (`supabase/migrations/20261126000300_illness_visits.sql`) cấm đổi `id`, `baby_id`, `created_by`, `storage_path`, `visit_id`. Nó không cấm đổi `taken_on`.
- Policy của `storage.objects` cho kho `photos` chỉ xét hai thư mục đầu của tên tệp (gia đình, bé), không xét tên tệp. Ràng buộc dạng `<uuid>.jpg` chỉ nằm trên cột `photos.storage_path`. Kho chỉ nhận `image/jpeg`, mỗi tệp tối đa 5.242.880 byte.
- `photos.size_bytes` từ 1 đến 5.242.880; `photos_total_bytes()` cộng cột này để tính dung lượng.
- `public.photo_matches_baby(photo, baby)` (`supabase/migrations/20261114000900_milestones_achieved.sql`) trả lời ảnh có thuộc bé đó không. `milestones_achieved.photo_id` thành `null` khi ảnh bị xóa.
- `supabase/migrations/20261117000200_reminders.sql`: `medicine_schedules` là mẫu một bảng theo bé mà mọi thành viên đọc và ghi được.
- `lib/rules/time.ts` `formatAgeVi`: tuổi theo tháng lịch; dưới 1 tháng thì ghi số ngày.
- `lib/rules/photos.ts`: `memoryLine`, `memoryLabel`, `photoBatches` (24 ảnh một lô), `usage` (mức `ok`, `warn` từ 900 MB, `full` từ 1000 MB), `parsePhotoForm`, `parsePhotoText`.
- `components/ui/Sheet.tsx`: `Sheet` là `<dialog>` mở bằng `showModal()`, có `dirty` để hỏi "Bỏ thay đổi?"; xuất `ConfirmPanel`, một hộp hỏi `fixed inset-0` không phải `<dialog>`.
- `components/ui/Toast.tsx`: thông báo nổi là một `div` `fixed`, không nằm trong `<dialog>`, nên một `<dialog>` đang mở sẽ che nó.
- `components/quick/DayLine.tsx`: mẫu nút "Đổi ngày" có ô `type="date"` trong suốt phủ lên chữ.
- `app/layout.tsx`: `viewport` không chặn phóng to của trình duyệt.
- `package.json` `browserslist`: `ios_saf 16`. iPhone 11 của gia đình chạy iOS 16.3.
- `sw/sw.template.js`: service worker chỉ giữ tệp cùng tên miền với app, không giữ ảnh từ kho.
- Thử trên app đang chạy bằng Chrome ngày 2026-12-31, chỉ xem: `fetch` một đường dẫn đã ký trả về tệp ảnh đọc được. Vẽ lại một ảnh 1200 × 1600 ở cạnh dài 480 px, JPEG 0,75 cho tệp 24 KB, tệp gốc là 659 KB.
- `node_modules/@supabase/storage-js/src/lib/common/errors.ts`: lỗi do kho trả lời là `StorageApiError`, có `statusCode` và `code` (ví dụ `ResourceAlreadyExists`).

## 4. Assumptions

- **A1.** `createSignedUrls` với một tệp không tồn tại trả lỗi riêng cho tệp đó và vẫn ký các tệp còn lại. Kiểu trả về trong `@supabase/storage-js` có `error` cho từng mục, nhưng chưa gọi thử. Kiểm: gọi trên Supabase cục bộ với một đường dẫn có thật và một đường dẫn không có, trước khi viết R17.
- **A2.** `navigator.share` với một tệp ảnh chạy được trong app đã cài ra màn hình chính trên iOS 16.3, kể cả khi ảnh phải tải xong mới gọi. Nếu iOS đòi một lần chạm mới, R61 đã có đường lui. Kiểm: M5.
- **A3.** Hai con trỏ `pointer` cùng lúc với `touch-action: none` đủ để chụm phóng to mượt trên iPhone 11. Kiểm: M4.
- **A4.** Lưu một tệp đã có trong kho (không `upsert`) trả lỗi nhận ra được là "đã có", và thêm một dòng ảnh trùng `id` trả mã `23505`. Kiểm: gọi hai lần trên Supabase cục bộ trước khi viết R19.
- **A5.** Đọc lần lượt 30 ảnh từ máy ảnh iPhone không làm Safari tự tải lại trang vì hết bộ nhớ. Kiểm: M6.

## 5. Decisions

| # | Quyết định | Chọn | Vì sao | Bỏ | Ai quyết |
| --- | --- | --- | --- | --- | --- |
| D1 | Trang danh sách | 1C: mỗi tháng tuổi một ảnh bìa lớn và lưới ảnh nhỏ | Người dùng chọn trên bản vẽ | 1A một cột nguyên khung; 1B hai cột so le | user |
| D2 | Xem một ảnh | 2B: trang sổ theo màu app, vuốt để lật | Người dùng chọn trên bản vẽ | 2A nền tối có dải ảnh nhỏ | user |
| D3 | Thêm ảnh | 3A: chọn nhiều ảnh một lần, tự xếp theo ngày chụp | Người dùng chọn trên bản vẽ | 3B mỗi lần một ảnh | user |
| D4 | Chạm ảnh ở trang sổ | Mở toàn màn hình, chụm để phóng to, chạm lần nữa để về | Ảnh ở trang sổ nhỏ hơn màn xem cũ | Không làm gì | user |
| D5 | Ảnh bìa của tháng | Cả nhà tự chọn được; chưa ai chọn thì app tự lấy | Người dùng chọn, biết là cần một bảng mới | App luôn tự chọn | user |
| D6 | Tháng có nhiều ảnh | Tối đa 8 ô nhỏ, ô cuối ghi "+N", bấm thì bung tại chỗ | Trang ngắn, lướt qua các tháng nhanh | Hiện hết | user |
| D7 | Ảnh đơn thuốc | Mở thẳng toàn màn hình, vẫn chỉ xem | Phóng to để đọc chữ bác sĩ | Giữ màn xem cũ | user |
| D8 | Sửa ngày chụp của ảnh đã lưu | Có | Ngày sai làm ảnh nằm sai tháng; nay tháng là cách xếp chính | Để ngoài như spec 2026-12-24 | assistant |
| D9 | Cách tự chọn ảnh bìa | Ảnh mới nhất có tên, không có thì ảnh mới nhất | Ảnh được đặt tên thường là ảnh đáng nhớ | Ảnh đầu tiên của tháng | assistant |
| D10 | Lưu lựa chọn ảnh bìa ở đâu | Bảng `photo_covers`, một dòng cho một ảnh được chọn, kèm lúc chọn | Thành viên không được sửa dòng ảnh của người khác, nên không thể là một cột của `photos`. Không ghi số tháng nên đổi ngày chụp hay ngày sinh không làm sai | Cột `is_cover` trên `photos`; bảng khóa theo số tháng tuổi | assistant |
| D11 | Bản nhỏ | Cạnh dài 480 px, JPEG 0,75, cạnh tệp gốc, tạo lúc thêm ảnh | Lưới vẽ nhiều ảnh một lúc; ở ảnh đã thử, bản nhỏ nhẹ hơn 27 lần | Dùng tệp gốc cho lưới; dịch vụ đổi cỡ ảnh | assistant |
| D12 | Ảnh đã có, chưa có bản nhỏ | Dùng tệp gốc, không tạo bù | Ít ảnh; không phải sửa dữ liệu cũ | Tạo bù khi mở trang | assistant |
| D13 | Số ảnh mỗi lần thêm | Tối đa 30 | Giữ bộ nhớ của iPhone; 30 ảnh khoảng 15 đến 20 MB, nhỏ hơn 24 MB còn trống khi kho bị chặn ở 1000 MB | Không giới hạn | assistant |
| D14 | Dòng dung lượng | Một dòng ở cuối trang; mức `warn` và `full` có câu báo dưới đầu trang | Dung lượng là chuyện phụ cho tới khi sắp đầy | Thanh ở đầu trang như hiện tại | assistant |
| D15 | Hỏi trước khi xóa | `ConfirmPanel` của app | Cùng kiểu với màn mới; nút an toàn được chọn sẵn | `window.confirm` | assistant |
| D16 | Sau khi xóa | Ở lại trang sổ, hiện ảnh kế | Dọn nhiều ảnh không phải mở lại từng lần | Đóng màn xem như hiện tại | assistant |
| D17 | Phóng to | Tự viết bằng Pointer Events, phần tính toán là hàm thuần | Chỉ cần chụm, kéo, chạm; không thêm thư viện | Thư viện xem ảnh | assistant |
| D18 | Lời báo trong trang sổ | Một dòng chữ trên thanh nút, không dùng thông báo nổi | `<dialog>` che thông báo nổi | `useToast` | assistant |
| D19 | Bốn nút của trang sổ | Icon trên, chữ dưới, trong một thanh kính | Đủ bốn nút trên một hàng ở 375 px | Ba nút như bản vẽ 2B đầu tiên | assistant |
| D20 | Nhãn tháng đầu | "Dưới 1 tháng tuổi" | Nhãn app từng dùng trước 2026-12-24 | "Mới sinh" | assistant |
| D21 | "Gửi" | Gửi tệp ảnh qua bảng chia sẻ của máy, không kèm chữ; máy không có thì tải về | Nút có trên bản vẽ; bảng chia sẻ của iPhone có sẵn mục lưu ảnh | Gửi đường dẫn ảnh, vì đường dẫn hết hạn sau 1 giờ | assistant |
| D22 | Gửi lại một ảnh bị lỗi | Mỗi ảnh trong phiếu giữ một `id` cho mọi lần gửi | Mạng rớt sau khi máy chủ đã nhận thì gửi lại không tạo ảnh thứ hai và không xóa nhầm tệp của ảnh đã lưu | `id` mới cho mỗi lần gửi như hiện tại | assistant |

## 6. Global Constraints

- Chạy trên iPhone 11 iOS 16.3, cả trong Safari và app cài ra màn hình chính. Không dùng tính năng chỉ có từ iOS 16.4, trong đó có `HTMLInputElement.showPicker()`.
- Không thêm thư viện.
- Chữ trên màn hình là tiếng Việt, đúng từng chữ như trong spec này.
- Vùng chạm tối thiểu 44 × 44 px.
- Màu lấy từ token của 7 theme. Ngoại lệ: chữ và lớp tối phủ lên ảnh, nền của toàn màn hình (R33, R37, R70). Ở Ban đêm không có chữ hay icon màu trắng.
- Thêm, sửa, xóa ảnh, đặt bìa và gửi ảnh đều cần mạng, không qua outbox.
- Repo công khai: không ghi ảnh, tên ảnh hay ngày thật của gia đình vào mã, test và tài liệu.
- Migration do người dùng tự chạy bằng `bunx supabase db push --linked`.
- Nhà phát triển đọc hướng dẫn trong `node_modules/next/dist/docs/` trước khi viết mã Next.js (`AGENTS.md`).

## 7. Design

### 7.1 Bảng ảnh bìa

- **R1.** Migration `supabase/migrations/20261231000100_photo_covers.sql` tạo bảng `public.photo_covers`: `photo_id uuid primary key references public.photos (id) on delete cascade`, `baby_id uuid not null references public.babies (id) on delete cascade`, `chosen_by uuid not null default auth.uid() references auth.users (id)`, `chosen_at timestamptz not null default now()`; chỉ mục trên `baby_id`; bật RLS.
- **R2.** Mỗi lần thêm hoặc cập nhật một dòng, một trigger đặt `chosen_at` là giờ máy chủ và, khi có người đăng nhập, `chosen_by` là `auth.uid()`, bất kể máy gửi gì.
- **R3.** Đổi `photo_id` hoặc `baby_id` của một dòng bị từ chối bằng `forbid_immutable_change`.
- **R4.** Mọi thành viên của gia đình đọc, thêm, cập nhật và xóa được dòng của bé trong gia đình mình, kể cả với ảnh do người khác thêm.
- **R5.** Thêm một dòng mà ảnh không thuộc `baby_id` đó thì bị từ chối (`photo_matches_baby`).
- **R6.** Người ngoài gia đình không đọc và không ghi được dòng nào.
- **R7.** `usePhotoCovers(babyId)` trong `lib/data/photos.ts` đọc `photo_id, chosen_at`, khóa `["photo-covers", babyId]`, `staleTime` 60 giây.
- **R8.** Khi truy vấn này lỗi, kể cả vì bảng chưa có trên máy chủ, trang coi như chưa ai chọn bìa và không hiện thẻ lỗi.
- **R9.** `useSetCover(babyId)` gửi `upsert({ photo_id, baby_id }, { onConflict: "photo_id" })`, xong thì làm mới `["photo-covers", babyId]`.

### 7.2 Bản nhỏ

- **R10.** `compressPhoto(file, options?)` nhận thêm cạnh dài và chất lượng; không truyền thì vẫn là 1600 px và 0,8 như hiện tại. Bản nhỏ là 480 px và 0,75.
- **R11.** `thumbPath("a/b/c.jpg")` là `"a/b/c.thumb.jpg"`.
- **R12.** `uploadPhoto` nhận thêm `thumb?: Blob`. Có `thumb` thì thứ tự là: lưu tệp gốc, lưu bản nhỏ, thêm dòng. Mọi ảnh thêm từ Sổ kỷ niệm đều gửi kèm bản nhỏ, kể cả từ phiếu thêm cũ trước khi mốc D xong.
- **R13.** Không có `thumb` (ảnh của lần khám) thì `uploadPhoto` gọi máy chủ đúng như hiện tại.
- **R14.** Lưu bản nhỏ bị lỗi thì vẫn thêm dòng; ảnh đó dùng tệp gốc theo R17.
- **R15.** `size_bytes` là tổng cỡ các tệp đã lưu của ảnh đó, không quá 5.242.880.
- **R16.** Máy chủ từ chối dòng thì xóa mọi tệp vừa lưu của ảnh đó. `deletePhoto` xóa tệp gốc và bản nhỏ trong một lệnh, rồi xóa dòng; thiếu bản nhỏ không phải là lỗi.
- **R17.** Trang ký đường dẫn theo lô 24 ảnh liên tiếp của danh sách, mỗi lô gồm tệp gốc và bản nhỏ của từng ảnh. Ô nhỏ dùng đường dẫn bản nhỏ, không có thì dùng tệp gốc, chưa có cả hai thì là `Skeleton` cùng cỡ. Ảnh bìa, trang sổ và toàn màn hình dùng tệp gốc.
- **R18.** Thêm một ảnh không làm trống các ô đang hiện (giữ `placeholderData` như hiện tại).
- **R19.** `uploadPhoto` nhận thêm `id?: string`. Có `id` thì: tệp đã có trong kho coi như đã lưu; dòng đã có (`23505`) coi như ảnh đã lưu xong; và chỉ xóa tệp theo R16 khi máy chủ trả lời từ chối, không xóa khi mất kết nối. Không có `id` (ảnh của lần khám) thì như hiện tại.

### 7.3 Luật xếp theo tháng

Các hàm thuần, trong `lib/rules/photos.ts`.

- **R20.** `ageMonthsOn(dob, day)` là số tháng tròn theo lịch, khớp với số tháng mà `formatAgeVi` ghi cho cùng ngày. Ngày trước ngày sinh cho 0.
- **R21.** `photoMonths(photos, dob, covers)` trả về các tháng có ảnh, tháng lớn trước; trong một tháng giữ thứ tự của danh sách (mới nhất trước). Tháng không có ảnh thì không có mục.
- **R22.** Nhãn là "Dưới 1 tháng tuổi" cho tháng 0, còn lại là "{n} tháng tuổi".
- **R23.** Ảnh bìa là ảnh trong tháng có `chosen_at` mới nhất. Không ảnh nào được chọn thì là ảnh đầu tiên có `title`. Không ảnh nào có `title` thì là ảnh đầu tiên.
- **R24.** Các ảnh còn lại của tháng, trừ ảnh bìa, đi vào lưới.
- **R25.** Còn lại tối đa 8 ảnh thì hiện hết. Hơn 8 thì hiện 7 ảnh, ô thứ tám là ảnh thứ tám phủ lớp tối với chữ "+{số ảnh còn lại − 7}". Ví dụ tháng có 40 ảnh: một bìa, bảy ô, và ô "+32".

### 7.4 Trang Sổ kỷ niệm

- **R30.** Đầu trang giữ nguyên: "Sổ kỷ niệm", nút quay lại "Lớn lên", nút "Thêm" ẩn khi kho ở mức `full`.
- **R31.** Không còn thanh dung lượng. Ở mức `warn` hoặc `full`, câu của `usage` hiện ngay dưới đầu trang, `role="status"`, màu `danger`, như chữ hiện tại.
- **R32.** Dưới tháng cuối có một dòng 13 px `muted`, giữa trang: "{n} ảnh · đã dùng {x} MB / 1 GB". Chưa biết dung lượng thì chỉ có "{n} ảnh". Không có ảnh nào thì không có dòng này.
- **R33.** Mỗi tháng là một khối; hai khối cách nhau 18 px, trong khối cách nhau 6 px. Ảnh bìa vuông, rộng hết cột, bo 26 px, `object-cover` với `object-position: 50% 25%`, `loading="lazy"`. Lớp tối từ đáy lên: ở các theme khác Ban đêm là `rgb(20 12 18)` với độ đậm 0,8 ở đáy, 0,58 ở 74 px, 0 ở đỉnh lớp; ở Ban đêm là `rgb(10 7 5)` với 0,94, 0,8 và 0. Lớp cao bằng khối chữ cộng 70 px phía trên.
- **R34.** Trên lớp tối: nhãn tháng 26 px/32 px `font-bold`; dưới là "{n} ảnh", thêm " · {tên ảnh bìa}" khi ảnh bìa có tên, 14 px/19 px, một dòng, dài thì cắt bằng dấu ba chấm. Chữ trắng; ở Ban đêm là `ink`.
- **R35.** Lưới 4 cột, khe 6 px, ô vuông bo 14 px, `object-position: 50% 25%`, `loading="lazy"`. Tháng chỉ có một ảnh thì không có lưới.
- **R36.** Bấm ô "+N" thì tháng đó hiện hết ảnh tại chỗ, các tháng khác không đổi. Rời trang rồi vào lại thì gọn như cũ.
- **R37.** Ô "+N": lớp tối 0,6 (Ban đêm `rgb(10 7 5)` 0,88), chữ 20 px `font-bold` cùng màu với R34, `aria-label` là "Hiện thêm {N} ảnh của {nhãn tháng}".
- **R38.** Chạm ảnh bìa hoặc một ô thì mở trang sổ (§7.5) đúng ảnh đó. Ô có `aria-label` là `memoryLabel(photo)`. Ảnh bìa có `aria-label` là "{nhãn tháng}, {n} ảnh, ảnh bìa: {memoryLabel(photo)}".
- **R39.** Đang tải: hai khối, mỗi khối một `Skeleton` vuông bo 26 px và một hàng bốn `Skeleton` vuông bo 14 px.
- **R40.** Trạng thái không có ảnh, mất mạng khi chưa có gì trên máy, và lỗi giữ nguyên chữ hiện tại.

### 7.5 Trang sổ

- **R41.** `PhotoBook` là một `<dialog>` phủ kín màn hình, mở bằng `showModal()`, nền là `bg` và các đốm màu của theme, nội dung rộng tối đa 448 px, chừa `env(safe-area-inset-top)` ở trên. Phiếu "Sửa ảnh" và toàn màn hình là anh em của nó trong cây React, không phải con, để cú chạm trong chúng không lọt vào trang sổ.
- **R42.** Đầu trang có nút "Sổ kỷ niệm" với icon `chevronLeft`, và "{vị trí} / {tổng}" ở bên phải. Bấm nút hoặc phím Esc thì đóng, danh sách vẫn ở chỗ cũ.
- **R43.** Các ảnh nằm trên một dải ngang cuộn có điểm dừng, thứ tự như danh sách: sang phải là ảnh cũ hơn, qua luôn ranh giới tháng. Mỗi trang rộng bằng dải trừ 72 px, cách nhau 12 px, nên hai mép ló ra ảnh trước và ảnh sau.
- **R44.** Vuốt đến ảnh nào thì vị trí và các nút theo ảnh đó.
- **R45.** Ảnh hiện trọn, không cắt, rộng tối đa bằng trang trừ 24 px, cao tối đa `100dvh − 400px`, bo 18 px, nằm giữa.
- **R46.** Dưới ảnh: tên 20 px/26 px `font-bold`; dòng `memoryLine` 13 px/18 px `muted`; ghi chú 15 px/21 px, hiện trọn.
- **R47.** Ảnh không có tên thì dòng lớn là tuổi (`formatAgeVi`) và dòng nhỏ chỉ là ngày `dd/mm/yyyy`, nên không lặp ngày hay tuổi.
- **R48.** Trang dài hơn chỗ có được thì cuộn dọc bên trong trang.
- **R49.** Chỉ tải tệp gốc của ảnh đang xem, ảnh ngay trước và ảnh ngay sau. Ảnh khác là một ô vuông màu `line` rộng bằng chỗ của ảnh.
- **R50.** Chạm phần ló ra ở mép, hoặc phím mũi tên trái và phải, thì sang ảnh đó. Người bật "Giảm chuyển động" thì nhảy thẳng, không trượt.
- **R51.** Dải có `touch-action: pan-x pan-y`, nên chụm hai ngón ở đây không phóng to cả trang web.
- **R52.** Danh sách đổi trong lúc xem (đổi ngày, máy khác thêm ảnh) thì vẫn ở đúng ảnh đang xem, vị trí tính lại.
- **R53.** Ảnh đang xem không còn trong danh sách (vừa xóa, hoặc máy khác xóa) thì hiện ảnh nay đứng ở vị trí đó; nếu nó là ảnh cuối thì hiện ảnh cuối mới; không còn ảnh nào thì đóng.
- **R54.** Thanh dưới cùng cao 62 px, kiểu `glass-strong`, cách đáy như `TabBar` (`max(calc(env(safe-area-inset-bottom)+10px),26px)`), bốn nút icon 21 px trên chữ 12 px `font-semibold`: "Sửa", "Đặt làm bìa", "Gửi", "Xóa" (màu `danger`).
- **R55.** Người không có quyền sửa ảnh (`canDelete` hiện tại) không thấy "Sửa" và "Xóa"; "Đặt làm bìa" và "Gửi" thì ai cũng thấy.
- **R56.** Mất mạng thì mọi nút tắt, và dòng báo ghi "Cần mạng để sửa, đặt bìa, gửi hoặc xóa ảnh.". Vẫn lật trang được.
- **R57.** Lời báo và lỗi hiện thành một dòng 13 px ngay trên thanh nút: `role="status"` cho lời báo, `role="alert"` màu `danger` cho lỗi. Sang ảnh khác thì dòng đó mất. Trang sổ không dùng `useToast`.

**Đặt làm bìa**

- **R58.** Ảnh đang là bìa do có người chọn thì nút là "Đang là bìa", icon sao tô đặc, màu `accent-text`, không bấm được. Mọi ảnh khác, kể cả ảnh đang là bìa do app tự lấy, có nút "Đặt làm bìa".
- **R59.** Bấm thì chạy R9. Xong thì nút đổi sang "Đang là bìa" và ảnh bìa trên danh sách đổi theo. Lỗi thì nút giữ nguyên và hiện `toVietnameseError`.

**Gửi**

- **R60.** Bấm "Gửi" thì tải tệp gốc rồi mở bảng chia sẻ của máy với một tệp `kim-bun-{taken_on}.jpg`, không kèm chữ. Đóng bảng chia sẻ mà không gửi thì không có lời báo.
- **R61.** Máy từ chối vì đã lâu từ lần chạm (`NotAllowedError`) thì giữ tệp đã tải và báo "Ảnh đã sẵn sàng, bấm Gửi lần nữa."; lần bấm sau mở bảng chia sẻ ngay, không tải lại.
- **R62.** Máy không chia sẻ được tệp (`navigator.canShare` không có hoặc trả `false`) thì tải tệp về máy và báo "Đã tải ảnh về máy.".
- **R63.** Không tải được tệp thì báo lỗi "Không tải được ảnh, kiểm tra mạng rồi thử lại.".

**Sửa và xóa**

- **R64.** "Sửa" mở `Sheet` "Sửa ảnh" với ba ô điền sẵn: "Tên (không bắt buộc)", "Ngày chụp" (từ ngày sinh đến hôm nay), "Ghi chú (không bắt buộc)", rồi "Lưu" và "Hủy". Đóng khi đã sửa thì hỏi "Bỏ thay đổi?" như mọi phiếu.
- **R65.** Kiểm bằng `parsePhotoForm`, cùng các câu lỗi hiện tại. "Lưu" ghi `title`, `caption`, `taken_on` của dòng ảnh; máy chủ trả 0 dòng thì là `PermissionDeniedError`. Xong thì phiếu đóng và trang sổ vẫn ở ảnh đó.
- **R66.** Đổi ngày sang tháng khác thì ảnh sang khối của tháng mới. Lựa chọn làm bìa đi theo ảnh: tháng cũ lấy bìa khác theo R23, còn ở tháng mới ảnh đó là bìa nếu nó được chọn sau cùng.
- **R67.** "Xóa" mở `ConfirmPanel`: "Xóa ảnh này?", "Không khôi phục được.", nút đỏ "Xóa ảnh", nút an toàn "Giữ lại". Esc nghĩa là "Giữ lại", không đóng trang sổ. `ConfirmPanel` không phải `<dialog>`, nên nó được vẽ bên trong `<dialog>` của trang sổ; đặt ngoài thì bị che.
- **R68.** Đang xóa thì các nút tắt. Xong thì theo R53. Lỗi thì ở lại và hiện `toVietnameseError`.

### 7.6 Toàn màn hình

- **R70.** `PhotoZoom` là một `<dialog>` phủ kín màn hình, nền đen, ảnh hiện trọn và to nhất có thể, giữa màn. Góc trên bên phải, dưới `env(safe-area-inset-top)`, có nút "Đóng" tròn 44 px; ở Ban đêm icon màu `accent-text` trên nền `accent-tint`, theme khác là trắng trên nền trắng 18%.
- **R71.** Chụm hai ngón đổi cỡ từ 1 đến 4 lần, điểm giữa hai ngón đứng yên dưới tay.
- **R72.** Khi lớn hơn 1 lần, kéo một ngón để dời ảnh; mép ảnh không đi quá mép màn, chiều nào ảnh nhỏ hơn màn thì đứng giữa.
- **R73.** Chạm một ngón, dời dưới 10 px, thì đóng, ở mọi cỡ. Bấm "Đóng" hoặc Esc cũng đóng. Nhấc tay sau khi chụm hoặc kéo không tính là chạm.
- **R74.** Ảnh có `touch-action: none`; mở lần nào cũng bắt đầu ở 1 lần.
- **R75.** Phần tính cỡ và chỗ nằm ngón là hàm thuần trong `lib/rules/zoom.ts`.
- **R76.** Chưa có đường dẫn thì hiện "Cần mạng để xem ảnh." thay cho ảnh, và nút "Đóng" vẫn chạy.
- **R77.** Mở từ trang sổ thì đóng là về trang sổ, đúng ảnh đó.

### 7.7 Ảnh của lần khám

- **R80.** Ở trang đợt ốm, chạm ảnh của lần khám thì mở thẳng `PhotoZoom`. Không có nút sửa, xóa, đặt bìa hay gửi.
- **R81.** Phiếu "Lần khám" (thêm, xóa ảnh) và cách lưu ảnh của lần khám không đổi.
- **R82.** `PhotoViewer`, `PhotoEditForm`, `viewedPhoto`, `MemoryCard` và `MemoryBatch` bị xóa khi không còn nơi nào dùng.

### 7.8 Thêm nhiều ảnh

- **R90.** "Thêm" mở `Sheet` "Thêm ảnh" chỉ có nút "Chọn ảnh". Ô chọn tệp nhận nhiều ảnh (`multiple`, `accept="image/*"`).
- **R91.** Chọn xong, app đọc lần lượt từng tệp: ngày chụp theo `defaultTakenOn`, và bản nhỏ của R10, dùng luôn để xem trước. Trong lúc đọc có dòng "Đang đọc ảnh {k}/{n}…" và nút lưu tắt.
- **R92.** Đọc xong tiêu đề là "Thêm {n} ảnh". Ảnh gom theo ngày chụp, ngày mới trước; đầu mỗi nhóm là "{dd/mm/yyyy} · {tuổi}" và nút "Đổi ngày"; dưới là lưới 3 cột ô vuông bo 16 px.
- **R93.** "Đổi ngày" dùng ô ngày trong suốt như `DayLine`, từ ngày sinh đến hôm nay, áp dụng ngay cho cả nhóm. Lịch đang mở không tự đóng khi nhóm đổi ngày. Trùng ngày với nhóm khác thì hai nhóm nhập làm một.
- **R94.** Luôn có một ảnh đang chọn, có viền `accent-text` (người dùng đổi 2026-12-31: ở Ban đêm `accent` quá mờ); ban đầu là ảnh đầu tiên. Ngay dưới lưới chứa nó là hai ô "Tên của ảnh đang chọn (không bắt buộc)" (tối đa 60 ký tự) và "Ghi chú (không bắt buộc)" (tối đa 200). Chọn ảnh khác không làm mất chữ đã gõ.
- **R95.** Nút X trên ô, vùng chạm 44 px, bỏ ảnh đó ra. Bỏ ảnh đang chọn thì ảnh kế được chọn. Bỏ hết thì phiếu về như R90.
- **R96.** "Chọn thêm ảnh" thêm vào danh sách đang có, giữ chữ và ngày đã sửa.
- **R97.** Quá 30 ảnh thì lấy 30 ảnh đầu và báo "Mỗi lần thêm tối đa 30 ảnh, đã bỏ qua {n} ảnh.".
- **R98.** Tệp không đọc được bị bỏ qua và báo "{n} ảnh không đọc được, đã bỏ qua.". Các ảnh khác vẫn vào phiếu.
- **R99.** Nút chính là "Lưu {n} ảnh vào sổ". Mỗi ảnh có một `id` từ lúc vào phiếu, dùng cho mọi lần gửi (R19). Khi lưu, các ảnh gửi lần lượt, nút ghi "Đang lưu {k}/{n}…", mọi ô khác tắt.
- **R100.** Ảnh nào lưu xong thì rời khỏi phiếu. Một ảnh lỗi không chặn ảnh sau. Lưu hết thì phiếu đóng.
- **R101.** Còn ảnh lỗi thì tiêu đề là "Còn {b} ảnh", nút chính là "Thử lại", chữ và ngày của các ảnh đó còn nguyên. Câu báo, `role="alert"`, nền `danger-soft`: "Đã lưu {a} ảnh. {b} ảnh chưa lưu được, kiểm tra mạng rồi thử lại." khi lỗi là mất mạng; lỗi khác thì "Đã lưu {a} ảnh. {b} ảnh chưa lưu được. {toVietnameseError}". Nhiều ảnh lỗi khác nhau thì lấy lỗi của ảnh cuối. Không ảnh nào lưu được thì bỏ câu đầu.
- **R102.** Danh sách và dung lượng làm mới một lần sau cả lượt lưu, không phải sau từng ảnh.
- **R103.** Đóng phiếu khi còn ảnh thì hỏi "Bỏ thay đổi?". Chọn bỏ trong lúc đang lưu thì ảnh đang gửi vẫn gửi nốt, các ảnh sau không gửi, và danh sách được làm mới.
- **R104.** Mất mạng thì các ô và nút lưu tắt, có dòng báo của `OnlineOnly` như hiện tại.

### 7.9 Thứ tự làm

| Mốc | Nội dung | Yêu cầu |
| --- | --- | --- |
| A | Bảng ảnh bìa, bản nhỏ, luật xếp theo tháng | R1–R19, R20–R25 |
| B | Trang Sổ kỷ niệm mới | R30–R40, R112–R114 |
| C | Trang sổ, toàn màn hình, ảnh của lần khám | R41–R68, R70–R77, R80–R82, R110, R111, R115 |
| D | Thêm nhiều ảnh | R90–R104 |

R116 đúng ở mọi mốc. Mỗi mốc lên `main` riêng được. Giữa mốc B và C, chạm ảnh vẫn mở màn xem cũ. Giữa mốc A và D, ảnh thêm bằng phiếu cũ đã có bản nhỏ. M1 phải xong trước khi "Đặt làm bìa" dùng được; chưa xong thì mọi thứ khác vẫn chạy (R8).

## 8. Error Handling and Edge Cases

- **R110.** Ảnh thật hỏng hoặc không tải được trong trang sổ: ô ảnh ghi "Không tải được ảnh.", chữ dưới ảnh và các nút vẫn còn.
- **R111.** Đường dẫn hết hạn khi trang mở lâu: ký lại mỗi 50 phút như hiện tại, và ảnh đang xem không nháy.
- **R112.** Ảnh có ngày chụp trước ngày sinh (do ngày sinh bị sửa) nằm ở "Dưới 1 tháng tuổi".
- **R113.** Hai người chọn hai ảnh làm bìa của cùng một tháng: ảnh được chọn sau, theo giờ máy chủ, là bìa.
- **R114.** Xóa ảnh đang là bìa: dòng trong `photo_covers` mất theo, tháng đó lấy bìa theo R23.
- **R115.** Ảnh bị máy khác xóa ngay trước khi bấm "Đặt làm bìa": hiện lỗi của máy chủ, rồi danh sách làm mới và theo R53.
- **R116.** Mốc phát triển vẫn gắn được ảnh của Sổ kỷ niệm, và ô "Sổ kỷ niệm" ở Lớn lên vẫn đếm đúng số ảnh như hiện tại.

## 9. Testing

### 9.1 Tự động

| # | Mức | Kiểm | Chứng minh |
| --- | --- | --- | --- |
| T1 | integration | pgTAP `021_photo_covers.test.sql`: thành viên chọn được ảnh do người khác thêm; chọn lại thì `chosen_at` mới hơn; máy gửi `chosen_at`, `chosen_by` tùy ý không có tác dụng; đổi `baby_id` bị từ chối | R1–R4 |
| T2 | integration | Cùng tệp: ảnh của bé khác bị từ chối; người ngoài đọc ra rỗng và thêm bị từ chối; xóa ảnh thì dòng mất | R5, R6, R114 |
| T3 | unit | `usePhotoCovers` đúng khóa và cột; `useSetCover` gửi đúng `upsert` rồi làm mới đúng khóa | R7, R9 |
| T4 | unit | `compressPhoto` không tham số vẫn cho 1600 và 0,8; có tham số thì theo tham số. `thumbPath` | R10, R11 |
| T5 | unit | `uploadPhoto`: có `thumb` thì gốc, nhỏ, dòng; phiếu thêm cũ gửi kèm `thumb`; không có thì hai lời gọi như cũ; bản nhỏ lỗi vẫn thêm dòng; `size_bytes`; dòng bị từ chối thì xóa cả hai. Có `id`: tệp đã có thì đi tiếp; dòng đã có thì xong; mất kết nối thì không xóa tệp nào | R12–R16, R19 |
| T6 | unit | `deletePhoto` xóa hai đường dẫn trong một lệnh rồi xóa dòng; 0 dòng thì `PermissionDeniedError` | R16 |
| T7 | component | Ô dùng bản nhỏ; thiếu thì dùng tệp gốc; thiếu cả hai thì `Skeleton`. Mỗi lô ký đúng 24 ảnh và 48 đường dẫn, có `placeholderData`, ký lại sau 50 phút | R17, R18, R111 |
| T8 | unit | `ageMonthsOn` khớp `formatAgeVi` cho mọi ngày của 26 tháng đầu với ngày sinh 31/01, 29/02 và 15/08; trước ngày sinh cho 0 | R20, R112 |
| T9 | unit | `photoMonths`: thứ tự tháng và ảnh, tháng trống không có mục, nhãn tháng 0, 1, 15 | R21, R22 |
| T10 | unit | Ảnh bìa: có người chọn; hai lựa chọn thì lấy cái sau; không ai chọn mà có tên; không có tên; ảnh được chọn đã sang tháng khác; danh sách bìa rỗng | R8, R23, R66, R113 |
| T11 | unit | Chia ô với tháng có 1, 2, 9, 10 và 40 ảnh | R24, R25 |
| T12 | component | Trang: không còn thanh; câu báo ở `warn`, `full`, không có ở `ok`; dòng cuối khi biết và chưa biết dung lượng; "Thêm" ẩn ở `full` | R30–R32 |
| T13 | component | Khối tháng: chữ trên bìa có và không có tên; `aria-label` của bìa, ô, "+N"; tháng một ảnh không có lưới; bung một tháng không đổi tháng khác | R33–R38 |
| T14 | component | Đang tải, rỗng, mất mạng, lỗi; truy vấn bìa lỗi thì trang vẫn hiện, không có thẻ lỗi | R8, R39, R40 |
| T15 | unit | Tương phản trên ảnh trắng hoàn toàn, theme sáng và Ban đêm: chữ 14 px và "+N" đạt 4,5:1, nhãn tháng 26 px đạt 3:1 | R33, R34, R37 |
| T16 | component | `PhotoBook`: vị trí và tổng; tên, dòng ngày, ghi chú; ảnh không tên không lặp ngày hay tuổi; chỉ ba ảnh có `src`; ảnh lỗi và chưa có đường dẫn; dải có `touch-action: pan-x pan-y` | R42, R46, R47, R49, R51, R110 |
| T17 | unit | Chọn ảnh kế sau khi danh sách đổi: còn ảnh cũ, mất ảnh giữa, mất ảnh cuối, mất ảnh duy nhất | R52, R53 |
| T18 | component | Thanh nút: đủ bốn nút với người thêm ảnh và chủ gia đình; hai nút với người khác; mất mạng thì tắt và có câu báo; "Đang là bìa" chỉ khi có người chọn; đang xóa thì tắt; đặt bìa hay xóa bị lỗi thì hiện đúng câu và ở lại | R54–R59, R68, R115 |
| T19 | unit | Gửi: chia sẻ được; người dùng đóng bảng; `NotAllowedError` rồi bấm lại không tải lần hai; không có `canShare`; tải lỗi. Đúng tên tệp, không có chữ kèm | R60–R63 |
| T20 | component | Phiếu "Sửa ảnh": ba ô điền sẵn, giới hạn ngày, câu lỗi. Hàm ghi gửi `title`, `caption`, `taken_on`; 0 dòng thì `PermissionDeniedError` | R64, R65 |
| T21 | component | Hộp hỏi xóa: đúng bốn chuỗi; không còn `window.confirm` trong `components/photos/` | R67 |
| T22 | unit | `zoom.ts`: giới hạn 1 và 4; điểm giữa hai ngón đứng yên; mép ảnh không quá mép màn; chiều nhỏ hơn màn thì đứng giữa; chạm so với kéo ở 9 px và 10 px; nhấc tay sau khi chụm không phải là chạm; cỡ ban đầu là 1 | R71–R75 |
| T23 | component | `PhotoZoom`: nút "Đóng" có nhãn; không có đường dẫn thì có câu báo. `VisitsCard` mở `PhotoZoom`, không có nút nào khác | R70, R76, R80 |
| T24 | unit | Gom nhóm phiếu thêm: hai ngày; đổi ngày trùng nhóm khác thì nhập; bỏ ảnh đang chọn; bỏ hết; thêm lần hai giữ chữ; ảnh thứ 31; tệp hỏng | R92–R98 |
| T25 | component | Phiếu thêm: trước khi chọn; đang đọc; đủ ảnh; đang lưu; còn lỗi vì mạng, vì lỗi khác, và khi không ảnh nào lưu được | R90, R91, R94, R99, R101, R104 |
| T26 | unit | Lượt lưu: ảnh 2 trong 3 lỗi thì ảnh 3 vẫn gửi và phiếu còn ảnh 2; bỏ giữa chừng thì ảnh sau không gửi; danh sách làm mới đúng một lần | R99, R100, R102, R103 |
| T27 | toàn bộ | `bun run typecheck`, toàn bộ vitest và `bun run build` sau mỗi mốc; test hiện có của lần khám, Mốc phát triển và ô Sổ kỷ niệm vẫn xanh, chỉ sửa chỗ mở ảnh theo R80 | R13, R81, R82, R116 |
| T28 | trình duyệt | Trang thử tạm ở 390 × 844 và 375 × 812, bảy theme: không cuộn ngang, không chữ nào bị cắt, bốn nút nằm trên một hàng; ảnh 3:4, 4:3, 1:1 và 9:16 hiện trọn ở trang sổ; mở từ danh sách, lật, chạm mép, phím mũi tên; ra toàn màn hình rồi về đúng ảnh | R33–R35, R38, R41–R45, R48, R50, R54, R77 |

### 9.2 Thủ công

Ghi thành "Bước 50" trong `docs/device-checklist.md`.

| # | Ai | Kiểm | Chứng minh |
| --- | --- | --- | --- |
| M1 | Người dùng | Chạy `bunx supabase db push --linked` cho migration của R1, trước khi dùng "Đặt làm bìa" | R1 |
| M2 | Người dùng | Mở Sổ kỷ niệm: ảnh cũ còn đủ và nằm đúng tháng. Ảnh bìa nào cắt mất mặt thì ghi lại | R17, R21, R33 |
| M3 | Người dùng | Chạm một ảnh, vuốt qua vài ảnh, đổi bìa, sửa ngày một ảnh sang tháng khác rồi sửa lại. Một thành viên khác mở app thấy bìa mới, và đặt bìa được bằng ảnh do người khác thêm | R4, R44, R59, R66 |
| M4 | Người dùng | iPhone 11: chạm ảnh ra toàn màn hình, chụm phóng to, kéo, chạm để đóng. Làm lại với một ảnh đơn thuốc | A3, R71–R73, R80 |
| M5 | Người dùng | iPhone 11, app cài ra màn hình chính: bấm "Gửi", gửi cho một người và lưu một ảnh về máy | A2, R60, R61 |
| M6 | Người dùng | iPhone 11: thêm khoảng 30 ảnh từ máy ảnh trong một lần. Đây là lần ghi thật đầu tiên của phiếu mới | A5, R91, R99 |
| M7 | Người dùng | Bật chế độ máy bay giữa lúc đang lưu vài ảnh: có câu báo đúng số ảnh; bật mạng, "Thử lại": không thiếu và không trùng ảnh nào | R19, R100, R101 |
| M8 | Người dùng | Bật Ban đêm: trang danh sách, trang sổ, toàn màn hình không có chữ hay icon trắng | R34, R37, R70 |

## 10. Open Questions

None.
