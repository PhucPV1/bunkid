# Kim Bun: giao diện có tranh, tab Lớn lên, Sổ kỷ niệm

**Status:** approved 2026-12-24
**Date:** 2026-12-24
**Source:** yêu cầu của người dùng ngày 2026-12-24: "tôi đang muốn thêm giao diện như thế này", kèm 7 ảnh chụp một app khác (Mebebi): trang chủ có tranh minh họa lớn, trang "Lớn lên" gồm các ô màu có số liệu, màn Tăng trưởng, Tiêm chủng, Sổ kỷ niệm, và chế độ mẹ bầu.
**Unit:** `web` (PWA Next.js trên Vercel) và một migration nhỏ trong Supabase của chính nó. Một unit.
**Liên quan:** code nền `main` tại commit `e708bea` (233 file test / 2331 test vitest, đo ngày 2026-12-24). Bản vẽ: https://claude.ai/artifact/GxhK9WLA1pmAXLCxwZTVbF, các khung được chọn: 1A (hai khung), 2A, 3B bản đã sửa, 4A, 5B, 6B, 7, 8. Tranh nguồn: `docs/blueprint/art-src/` (xem §3.4).

Số liệu, tên mũi tiêm và ngày tháng trên bản vẽ là số bịa. Bản vẽ dùng theme Oải hương. Chỗ nào bản vẽ khác spec này thì spec này đúng (xem §3.6).

## 1. Goal

Kim Bun có tranh minh họa và icon màu của riêng mình: trang Hôm nay mở đầu bằng một bức tranh đổi theo việc bé đang ngủ hay thức và theo buổi trong ngày; tab Sức khỏe thành tab Lớn lên với các ô màu có số liệu thật; trang Ảnh thành Sổ kỷ niệm với thẻ ảnh lớn có tên; màn Tăng trưởng và Tiêm chủng có thêm phần tóm tắt nổi bật.

Xong khi, trên điện thoại của người dùng: mở app thấy tranh đúng tư thế và đúng buổi ở cả 7 theme; mọi icon loại ghi là icon màu; tab thứ ba tên "Lớn lên" và hiện đúng số mũi đã tiêm, số mốc đã đạt, số kỷ niệm; thêm được một kỷ niệm có tên và đặt được tên cho ảnh cũ.

## 2. Non-Goals

- Chế độ mẹ bầu (tuần thai, đếm cử động, đếm cơn gò, lịch khám).
- Dùng tranh, icon, tên hoặc màu của app Mebebi. Mọi tranh là tranh của Kim Bun trong `docs/blueprint/art-src/app/`.
- Cảnh "bé đang bú" hoặc bất kỳ tư thế nào ngoài ngủ và thức.
- Icon màu cho hàng danh sách (`ListRow`), trang Cài đặt, thanh tab, nút quay lại, nút đóng, mũi tên.
- Thanh tab 5 ô có nút Ghi ở giữa (khung 2B).
- Đổi địa chỉ trang: `/suc-khoe` và `/anh` giữ nguyên.
- Token màu mới trong `lib/ui/tokens.ts`.
- Làm lại màn Tăng trưởng theo kiểu mỗi chỉ số một thẻ (khung 5A), làm lại Tiêm chủng thành danh sách theo tháng tuổi (khung 6A).
- Ảnh thu nhỏ (thumbnail) cho Sổ kỷ niệm; sửa ngày chụp của ảnh đã lưu.
- Số liệu tính riêng cho ô Thống kê trên Lớn lên.
- Đổi nội dung, luật hay bố cục của: Cần chú ý, Khi bé ốm, Mốc phát triển, Thống kê, Nhật ký (ngoài icon), các sheet ghi (ngoài icon ở đầu sheet).

## 3. Global Constraints

### 3.1 Dữ liệu và ghi

- Đúng một migration: `supabase/migrations/20261224000100_photo_title.sql`, chỉ thêm cột `title` (R60). Không đổi RLS, trigger, RPC, bucket.
- `lib/supabase/types.ts` có thêm `title: string | null` cho bảng `photos`.
- Mọi lần ghi `logs` vẫn đi qua outbox như hiện tại; spec này không thêm đường ghi nào cho `logs`. "Bé ngủ" gọi đúng hàm mà nút "Ngủ" của hàng Bấm giờ đang gọi; "Bé dậy" gọi đúng hàm mà nút "Dừng" đang gọi.
- Ảnh vẫn chỉ ghi khi có mạng (`OnlineOnly`), như hiện tại.
- Lệnh `supabase db push` lên cơ sở dữ liệu thật do người dùng tự chạy (M1). Code của mốc E chỉ được triển khai sau khi bước thủ công M1 xong.

### 3.2 Giờ

- Múi giờ `Asia/Ho_Chi_Minh` (`VN_TZ`, `lib/rules/time.ts`).
- Buổi tính theo giờ Việt Nam của `now`: sáng 05:00–10:59, trưa 11:00–13:59, chiều 14:00–17:59, tối 18:00–04:59.
- Tuổi in bằng `formatAgeVi`; ngày in bằng `formatDayShort`, `formatDayFull`, `formatDueDate` có sẵn.

### 3.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px.
- Ở bề rộng 375 px và 390 px: không chữ nào trong nút, nhãn hoặc ô bị cắt hay đè lên nhau, không có thanh cuộn ngang.
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét chỉ lấy từ `lib/ui/icons.ts`; icon màu chỉ lấy qua `ArtIcon` (R5). Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh.
- Ba họ tranh: `light` cho các theme `light`, `rose`, `peach`, `lavender`, `sea`; `dark` cho theme `dark`; `night` cho theme `night`.
- Chạy được trên iOS 16.3 (browserslist `safari 16` trong `package.json`). Thuộc tính mask viết cả `-webkit-mask-image` và `mask-image`.
- Không thêm chuyển động nào ngoài một lần hiện dần 200 ms của tranh (R18); lần hiện dần đó tắt khi `prefers-reduced-motion: reduce`.
- Tranh và icon màu là trang trí: `alt=""` hoặc `aria-hidden="true"`. Tên cho trình đọc màn hình luôn đến từ chữ của nút hoặc `aria-label`.
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.4 Tranh nguồn

- `docs/blueprint/art-src/app/scenes/`: 24 tệp `{pose}-{period}-{family}.svg`, `pose` ∈ `awake`, `sleep`; `period` ∈ `sang`, `trua`, `chieu`, `toi`; `family` ∈ `light`, `dark`, `night`. Khung nhìn `0 0 390 340`. Không có dải mờ ở đáy.
- `docs/blueprint/art-src/app/icons/`: 42 tệp, mỗi icon hai tệp `{name}.svg` và `{name}.night.svg`, khung nhìn `0 0 64 64`. 21 tên: `feed`, `bottle`, `sleep`, `diaper`, `pump`, `tummy`, `med`, `temp`, `solids`, `water`, `bath`, `note`, `symptom`, `growth`, `vaccine`, `milestone`, `memory`, `stats`, `noise`, `music`, `holding`.
- `docs/blueprint/art-src/build2.py` và `art_base.py` là mã đã sinh ra các tệp trên (chạy `python3 build2.py <thư mục ra>`). Chúng là tài liệu tham khảo, không phải một bước build của app. Từ khi các tệp SVG được chép vào chỗ của app (R1, R2), bản trong app là bản gốc; sửa tranh là sửa thẳng tệp SVG đó.
- Không sửa nét vẽ, màu hay bố cục của tranh trong spec này.

### 3.5 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không jsdom). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Migration có test pgTAP trong `supabase/tests/` (`bun run db:test`, cần Docker đang chạy).
- Mốc làm việc gọi bằng chữ A–F (§5.9); M1–M11 là các bước kiểm thủ công (§7.2). Hết mỗi mốc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0. Mỗi mốc để app ở trạng thái dùng được.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

### 3.6 Chỗ bản vẽ khác spec

- Khung 1A vẽ vòng tròn trạng thái trong thẻ là vòng đậm với icon nét; spec dùng icon màu trên nền nhạt (R9, R21), theo quyết định D8.
- Khung 1A không vẽ băng cảnh báo; spec đặt chúng giữa tranh và thẻ (R19).
- Khung 1A vẽ nền ô icon ở 13%; spec dùng lớp `CATEGORY_CHIP` có sẵn (15%).
- Khung 3B bản đã sửa không vẽ mục "Cần chú ý"; spec giữ mục đó ở trên cùng (R41).
- Khung 3B ghi "Tiếp: 16/02" dưới ô Tiêm chủng; spec dùng dòng `vaccineCardText` có sẵn (R44).
- Khung 4A vẽ ô ảnh là khối màu; app hiện ảnh thật.
- Khung 5B và 6B vẽ biểu đồ và bảng bằng hình mẫu; app giữ `GrowthChart` và `DoseGrid` hiện có.
- Các khung 1B, 2B, 3A, 4B, 5A, 6A không được chọn.

## 4. Decisions

| #   | Decision                           | Choice                                                                                                                                               | Why                                                                                                                | Rejected                                                                                                | Decided by |
| --- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ---------- |
| D1  | Phần nào của hình mẫu làm đợt này  | Hôm nay có tranh, tab Lớn lên, Sổ kỷ niệm, làm lại Tăng trưởng và Tiêm chủng                                                                         | Người dùng chọn                                                                                                    | Chế độ mẹ bầu: người dùng không chọn                                                                    | user       |
| D2  | Nguồn tranh và icon màu            | Claude vẽ SVG                                                                                                                                        | Người dùng chọn; tranh của app khác không dùng lại được                                                            | Người dùng tự đưa ảnh PNG; không có tranh                                                               | user       |
| D3  | Trang Hôm nay                      | 1A: tranh lớn tràn đầu trang, một nút chính to, ba ô trạng thái gộp vào thẻ                                                                          | Người dùng chọn trên bản vẽ                                                                                        | 1B: tranh trong thẻ, giữ bố cục cũ                                                                      | user       |
| D4  | Thanh tab                          | 2A: giữ 4 tab và nút cộng bên phải, "Sức khỏe" đổi tên "Lớn lên"                                                                                     | Người dùng chọn                                                                                                    | 2B: 5 ô, nút Ghi ở giữa, Cài đặt lên thanh tab                                                          | user       |
| D5  | Trang Lớn lên                      | 3B: ô màu ở trên, Khẩn cấp và danh sách Khi bé ốm nằm ngay trang này                                                                                 | Người dùng chọn                                                                                                    | 3A: toàn ô màu, Khi bé ốm thành một ô                                                                   | user       |
| D6  | Ô Tăng trưởng trên Lớn lên         | Giữ đủ như thẻ hiện tại: ba chỉ số, nhãn tình trạng, dòng mục tiêu                                                                                   | Người dùng chọn "Giữ đủ như bây giờ"                                                                               | Chỉ cân nặng và chiều cao; thêm nhãn tình trạng                                                         | user       |
| D7  | Sổ kỷ niệm                         | 4A: mỗi kỷ niệm một thẻ ảnh lớn; thêm cột tên riêng; chỉ có lối vào từ Lớn lên                                                                       | Người dùng chọn cả ba điểm                                                                                         | 4B lưới hai cột; dùng chú thích làm tên; có ở cả Tiện ích                                               | user       |
| D8  | Icon màu dùng ở đâu                | Mọi chỗ vẽ icon loại ghi, các ô của Lớn lên, ba thẻ Tiện ích                                                                                         | Người dùng: "thêm cả bảng nút cộng và mọi nơi có icon", rồi chọn "Loại ghi + ô lớn"                                | Thêm hàng danh sách; toàn bộ icon kể cả thanh tab                                                       | user       |
| D9  | Tranh ở theme Tối và Ban đêm       | Cả hai đều có tranh; Ban đêm là một màu hổ phách trên nền đen                                                                                        | Người dùng: "theme tối và ban đêm đều có tranh"                                                                    | Ban đêm ẩn tranh; cả hai ẩn                                                                             | user       |
| D10 | Tranh đổi theo gì                  | Ngủ hoặc thức, và bốn buổi trong ngày                                                                                                                | Người dùng chọn "Theo cả buổi trong ngày"                                                                          | Chỉ hai cảnh; thêm cảnh bú                                                                              | user       |
| D11 | Màn Tăng trưởng                    | 5B: giữ thẻ nhận định, nút chọn chỉ số, một biểu đồ; thẻ biểu đồ thêm icon màu và số to                                                              | Người dùng chọn                                                                                                    | 5A: mỗi chỉ số một thẻ có biểu đồ, bỏ thanh vị trí                                                      | user       |
| D12 | Màn Tiêm chủng                     | 6B: thẻ tóm tắt có thanh tiến độ, giữ bảng vắc xin × mũi                                                                                             | Người dùng chọn                                                                                                    | 6A: hai tab Cần tiêm / Đã tiêm, danh sách theo tháng tuổi                                               | user       |
| D13 | Mốc giờ của bốn buổi               | 05:00, 11:00, 14:00, 18:00 (§3.2)                                                                                                                    | Có ghi trên khung 7 mà người dùng đã xem; khớp cách gọi buổi thông thường                                          | Theo giờ mặt trời mọc lặn: cần vị trí                                                                   | assistant  |
| D14 | Tư thế của tranh                   | Ngủ khi có bản ghi `sleep` đang chạy, còn lại là thức                                                                                                | Một luật, không phụ thuộc thẻ đang hiện timer nào                                                                  | Theo timer chính của thẻ: bé đang ngủ mà mẹ hút sữa thì tranh thành thức                                | assistant  |
| D15 | Nút chính theo trạng thái          | Bảng ở R24; "Bé ngủ" là nút mới cho trạng thái `awake` và `none`                                                                                     | Khung 1A vẽ "Bé dậy" và "Bé ngủ"; các trạng thái khác giữ nút đang có                                              | Chỉ đổi tên nút Dừng                                                                                    | assistant  |
| D16 | Chỗ của băng cảnh báo trên Hôm nay | Ngay dưới tranh, trên thẻ                                                                                                                            | Không che em bé trong tranh, vẫn ở nửa trên màn hình                                                               | Trên đầu trang như cũ: đè lên tranh. Dưới nút chính: dễ bị bỏ qua                                       | assistant  |
| D17 | Tranh lúc đang tải                 | Chưa hiện tranh cho tới khi biết các bản ghi; sau đó hiện dần 200 ms                                                                                 | Tránh nháy từ cảnh thức sang cảnh ngủ                                                                              | Hiện cảnh thức trước; nhớ tư thế lần trước trong máy                                                    | assistant  |
| D18 | Ô Thống kê trên Lớn lên            | Chữ cố định "14" "ngày", "Ngủ, bú, tã"                                                                                                               | Đúng như khung 3B; trang Thống kê đã có số                                                                         | Tính số ngủ trung bình: thêm luật mới cho một ô                                                         | assistant  |
| D19 | Địa chỉ trang                      | Giữ `/suc-khoe` và `/anh`                                                                                                                            | Không phải thêm chuyển hướng, không đổi danh sách trang lưu sẵn của service worker                                 | Đổi sang `/lon-len`, `/so-ky-niem`                                                                      | assistant  |
| D20 | Màu của ô                          | Token `cat-*` có sẵn ở độ đậm 10%                                                                                                                    | Bản vẽ vẽ bằng các token này; không thêm token                                                                     | Bộ màu pastel mới cho giống hình mẫu                                                                    | assistant  |
| D21 | Cách đưa tranh vào app             | Cảnh: tệp tĩnh trong `public/art/scenes/`, lưu sẵn bằng service worker. Icon: sinh thành một module TS, vẽ thẳng trong trang (R1–R6)                 | Mỗi lần chỉ tải một cảnh; icon không tốn lượt tải và dùng được ngay khi mất mạng                                   | Mọi thứ nằm trong bundle: nặng thêm khoảng 170 kB. Mọi thứ là tệp tĩnh: hơn 10 lượt tải ở trang Hôm nay | assistant  |
| D22 | Mã vẽ tranh                        | Tệp SVG trong app là bản gốc; mã Python chỉ để tham khảo                                                                                             | Tranh đã duyệt; không cần một bước build bằng Python trong dự án bun                                               | Chuyển mã vẽ sang TypeScript: chưa có nhu cầu vẽ lại                                                    | assistant  |
| D23 | Sửa ảnh đã lưu                     | Người thêm ảnh hoặc chủ gia đình sửa được tên và ghi chú trong màn xem ảnh                                                                           | Ảnh cũ cần có cách đặt tên; RLS `photos_update` đã cho đúng hai người này                                          | Không cho sửa: ảnh cũ mãi không có tên                                                                  | assistant  |
| D24 | Giới hạn tên kỷ niệm               | Không bắt buộc, 1–60 ký tự sau khi bỏ khoảng trắng hai đầu                                                                                           | Vừa một dòng tiêu đề 17 px ở 375 px cho phần lớn tên; ghi chú dài đã có ô riêng                                    | 200 ký tự như ghi chú                                                                                   | assistant  |
| D25 | Tuổi của bé trên Hôm nay           | Chuyển từ đầu trang vào một nhãn trong thẻ                                                                                                           | Đầu trang nhường chỗ cho lời chào; đúng như khung 1A                                                               | Bỏ hẳn tuổi khỏi Hôm nay                                                                                | assistant  |
| D26 | Đếm mũi tiêm                       | Tổng là các mũi trong lịch đã chọn loại, không bị đánh dấu bỏ qua, và không phải mũi đã quá tuổi mà chưa tiêm; đã tiêm là các mũi `done` trong số đó | Mũi bỏ qua, nhóm chưa chọn loại và mũi quá tuổi không còn là việc phải làm; nếu đếm chúng thì không bao giờ đạt đủ | Đếm mọi dòng của `buildSchedule`                                                                        | assistant  |
| D27 | Thứ tự làm                         | Sáu mốc A–F (§5.9)                                                                                                                                   | Mốc sau dùng tranh của mốc trước; mỗi mốc tự chạy được                                                             | Làm một lượt                                                                                            | assistant  |

Về D11 và D12: trước đó người dùng chọn "làm lại theo hình mẫu" cho hai màn con; sau khi xem khung 5 và 6 họ chọn 5B và 6B, là hai phương án đổi ít hơn. Spec theo lựa chọn sau.

Các dòng `assistant` D13–D21, D23–D25 và D27 đã được trình cho người dùng trong bản thiết kế ngày 2026-12-24 và họ trả lời "Duyệt, viết spec"; chúng vẫn là lựa chọn của Claude, planner được phép chất vấn. D22 khác với bản thiết kế đó (bản thiết kế nói chuyển mã vẽ sang TypeScript) và D26 chưa có trong bản thiết kế; hai dòng này được nêu riêng khi xin duyệt spec, và người dùng duyệt spec ngày 2026-12-24 sau khi đọc chúng.

## 5. Design

### 5.1 Bộ tranh (mốc A)

- **R1.** Chép nguyên 24 tệp của `docs/blueprint/art-src/app/scenes/` vào `public/art/scenes/`, giữ tên tệp. Không sửa nội dung.
- **R2.** Chép nguyên 42 tệp của `docs/blueprint/art-src/app/icons/` vào `content/art/icons/`, giữ tên tệp.
- **R3.** `scripts/build-art.ts` đọc `content/art/icons/` và ghi `lib/art/iconMarkup.ts`. Module này xuất `ART_ICON_NAMES` (21 tên ở §3.4, đúng thứ tự đó), kiểu `ArtIconName`, và `ART_ICON_MARKUP: Record<ArtIconName, { light: string; night: string }>`. Mỗi chuỗi là phần bên trong thẻ `<svg>` của tệp tương ứng, trong đó mọi `id="x"` và `url(#x)` được đổi thành `id="__ID__-x"` và `url(#__ID__-x)`. Tệp sinh ra được commit. Lệnh: `bun scripts/build-art.ts`.
- **R4.** Hook `useArtFamily()` trong `lib/hooks/useArtFamily.ts` trả `"light" | "dark" | "night"` theo thuộc tính `data-theme` của `<html>` (ánh xạ ở §3.3), theo dõi thay đổi của thuộc tính đó, và trả `"light"` khi chưa có `document`. Ngay lần vẽ đầu tiên trên trình duyệt nó đã trả đúng họ (dùng `useSyncExternalStore`, không dùng `useState` rồi `useEffect`), để theme Ban đêm không nháy tranh sáng. Phần ánh xạ là hàm thuần `artFamily(theme: string | undefined)` trong `lib/rules/art.ts`; giá trị lạ hoặc thiếu trả `"light"`.
- **R5.** Component `ArtIcon` (`components/ui/ArtIcon.tsx`) nhận `name: ArtIconName` và `size: number`, vẽ `<svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">` với markup của họ hiện tại: họ `night` dùng `night`, hai họ còn lại dùng `light`. `__ID__` được thay bằng một chuỗi riêng cho từng lần vẽ (từ `useId`, bỏ mọi ký tự không phải chữ cái hoặc chữ số), để hai icon trên cùng trang không dùng chung id.
- **R6.** `sw/sw.template.js`: thêm hằng `ART` liệt kê 24 đường dẫn `/art/scenes/…svg`; `ART` được lưu sẵn lúc cài cùng `PAGES` và `GUIDES` (lỗi một tệp không làm hỏng việc cài); yêu cầu GET cùng gốc có đường dẫn bắt đầu bằng `/art/` đi qua `cacheFirst`.
- **R7.** `lib/rules/art.ts` có thêm: `dayPeriod(now: Date): "sang" | "trua" | "chieu" | "toi"` theo §3.2; `scenePose(logs): "awake" | "sleep"`, là `"sleep"` khi có ít nhất một bản ghi `type === "sleep"` và `ended_at === null`; `sceneSrc(pose, period, family)` trả `/art/scenes/{pose}-{period}-{family}.svg`; `greeting(period)` trả "Chào buổi sáng", "Chào buổi trưa", "Chào buổi chiều", "Chào buổi tối".
- **R8.** `ART_FOR_LOG: Record<LogType, ArtIconName>` trong `lib/ui/categories.ts`: `breast`→`feed`, `bottle`→`bottle`, `sleep`→`sleep`, `diaper`→`diaper`, `pump`→`pump`, `tummy`→`tummy`, `medicine`→`med`, `temperature`→`temp`, `solids`→`solids`, `water`→`water`, `bath`→`bath`, `note`→`note`, `symptom`→`symptom`. `categoryOf` trả thêm trường `art`; loại lạ (`UNKNOWN_CATEGORY`) dùng `note`.

### 5.2 Icon màu ở mọi chỗ có icon loại ghi (mốc B)

- **R9.** Luật chung khi một ô icon loại ghi đổi sang icon màu: ô giữ nguyên kích thước và độ bo; nền là `CATEGORY_CHIP[token]` (màu loại ở 15%); bên trong là `ArtIcon` thay cho `Icon`. Ô đang chạy (trước đây là `CATEGORY_RUNNING`: nền đặc, icon trắng) thành: nền `CATEGORY_CHIP[token]` và viền sáng `ring-[3px]` màu loại ở 45%. Thêm bảng `CATEGORY_RING: Record<CategoryToken, string>` trong `lib/ui/categories.ts` cho viền đó. Cỡ icon theo cỡ ô: 58→38, 56→36, 38→24, 36→24, 34→22, 32→20.
- **R10.** `QuickLogGrid` (Hôm nay): bốn ô Thay tã, Bú bình, Thuốc, Tắm theo R9, ô 58 px đổi từ tròn sang bo 20 px. Ô "Khác" giữ icon nét `more`, cũng bo 20 px.
- **R11.** `TimerButtons` (Hôm nay): năm ô theo R9, ô 58 px bo 20 px; ô không chạy bỏ nền `glass`, dùng nền của R9. Nhãn, `aria-label`, nhãn "Nên bú" giữ nguyên.
- **R12.** `ActionSheet` (bảng nút cộng): hàng nút bấm giờ 58 px theo R9, giữ hình tròn; ô nhỏ 38 px trong các ô ghi nhanh theo R9.
- **R13.** `RecentCard` (ô 32 px), `TimerRow` (ô 32 px), `HistoryList` (ô 34 px): theo R9.
- **R14.** `TabBar`, ô đồng hồ của tab Hôm nay: vòng 36 px bỏ `CATEGORY_SOLID`, dùng nền `bg-glass-solid`, bên trong là `ArtIcon` cỡ 24.
- **R15.** `Sheet` nhận thêm prop tùy chọn `art?: ArtIconName`; khi có, ô 36 px ở đầu sheet vẽ `ArtIcon` cỡ 24 thay cho icon nét. `QuickEntrySheet`, `LateEntrySheet`, `StopAtSheet`, `LogEditSheet`, `SymptomDaySheet`, `PumpSheet` truyền `art` của loại ghi của mình (`PumpSheet`: `pump`).
- **R16.** Mọi chỗ khác đang vẽ icon nét giữ nguyên, gồm: thanh tab, `ListRow`, `EpisodeHomeCards`, `EpisodeVerdict`, `HabitsCard`, `StatsSection`, vòng "Đang thức" (icon `sun`) và "Trễ cữ bú" (icon `clock`) trong thẻ Hôm nay. Sau mốc B và C, các bảng `CATEGORY_RUNNING`, `CATEGORY_SOLID`, `CATEGORY_TEXT` bị xóa nếu không nơi nào còn dùng.

### 5.3 Trang Hôm nay (mốc C)

- **R17.** Tranh: một `<img alt="">` có `src = sceneSrc(scenePose(rows), dayPeriod(now), useArtFamily())`, tỉ lệ khung 390:340, rộng hết cột nội dung (`max-w-md`) tính cả lề 16 px hai bên, và kéo lên sát mép trên màn hình kể cả vùng tai thỏ (không có dải màu nền giữa mép trên và tranh). Đáy tranh tan vào nền bằng mask `linear-gradient(to bottom, #000 82%, transparent 100%)`. Ẩn khi in (`print:hidden`). `src` đổi ngay khi tư thế, buổi hoặc họ theme đổi.
- **R18.** Tranh chỉ được vẽ khi `loading` của `HomeScreen` là `false`. Trong lúc `loading`, chỗ của tranh là một khối trống cùng tỉ lệ, không có ảnh. Lần đầu tranh xuất hiện có hiện dần 200 ms (§3.3).
- **R19.** Thứ tự từ trên xuống: tranh; đầu trang nằm đè lên phần trên của tranh; cột nội dung bắt đầu đè lên phần đáy tranh sao cho mép trên của phần tử đầu tiên trong cột nằm ở 82% chiều cao tranh. Trong cột: `SyncBarSlot`, `AlertBanners`, các `LongTimerBanner`, `EpisodeCard`, `CloseReminder`, thẻ trạng thái (R21), khối nút chính (R24), các `TimerRow`, `TimerButtons`, `QuickLogGrid`, dòng lỗi, `VitaminDButton`, `StatsSection`, `RecentCard`. Khoảng cách giữa các phần tử giữ `gap-3.5`.
- **R20.** Đầu trang (`HomeHeader`): bên trái là `AppIcon` 44 px và hai dòng: dòng trên `greeting(dayPeriod(now))` cỡ 13 px/18 px, `font-semibold`, màu `text-ink/80`; dòng dưới là tên bé, `text-xl leading-6 font-bold`, `truncate`. Cả cụm vẫn là liên kết tới `/cai-dat`. Ba nút bên phải giữ nguyên. Tuổi không còn ở đầu trang.
- **R21.** Thẻ trạng thái thay cho `HeroCardView` hiện tại và `StatusTiles`: một khối `glass-strong`, bo 32 px, đệm 16 px, giữ viền `border-warn` khi `hero.kind === "overdue"` như thẻ hiện tại, gồm ba phần cách nhau 12 px:
  1. Hàng trạng thái theo `hero.kind`, nội dung chữ giữ nguyên như `HeroCardView` hiện tại (nhãn, số lớn, dòng phụ, dấu chờ đồng bộ): `running`, `overdue`, `awake` có vòng 56 px bên trái; `empty` là câu "Chưa có cữ bú nào gần đây"; `none` không có hàng này. Vòng của `running` theo đúng R9 (nền nhạt, viền sáng `ring-[3px]` ở 45%, `ArtIcon` cỡ 36); vòng của `overdue` và `awake` giữ như hiện tại.
  2. Một đường kẻ 1 px màu `line` (không vẽ khi không có hàng trạng thái).
  3. Ba cột của `statusTiles(...)`: nhãn 12 px/16 px `text-muted`; giá trị 20 px/26 px `font-bold tabular-nums`; ghi chú 12 px/16 px `font-semibold` theo `tone` như `StatusTiles` hiện tại. Ô có `tone === "warn"` không còn viền riêng. Dưới ba cột, nếu có, là dòng "Vitamin D đã uống {giờ}" như hiện tại. Phần 3 chỉ vẽ khi `logs.data` có.
- **R22.** Nhãn tuổi: chữ `formatAgeVi(baby.dob, now)`, `rounded-full px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap`, nền `bg-cat-sleep/12`, chữ `text-cat-sleep`. Vị trí: với `running`, `overdue`, `awake`, nó nằm cuối dòng nhãn (dòng chữ in hoa đầu tiên của cột chữ), nhãn bên trái chiếm phần còn lại và `truncate`; với `empty` và `none`, nó nằm trên một dòng riêng ở đầu thẻ, canh phải.
- **R23.** Thẻ trạng thái không chứa nút nào. Khi `failed` (tải bản ghi lỗi), chỗ của thẻ là `ErrorCard` như hiện tại và khối nút chính không vẽ.
- **R24.** Khối nút chính nằm ngay dưới thẻ. Thêm cỡ `xl` cho `Button`: cao tối thiểu 56 px, chữ 17 px. Mọi nút `primary` và nút "Đổi bên" trong bảng dưới dùng cỡ `xl`; nút đơn rộng hết hàng, nút đôi mỗi nút nửa hàng. Mọi nút `disabled` khi `actions.busy`.

  | `hero.kind`              | Nút                                                                                                                                                 |
  | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `running`, loại `sleep`  | Một nút `primary`: icon nét `sun` 22 px + "Bé dậy", dừng bản ghi đó                                                                                 |
  | `running`, loại `breast` | Hai nút nửa hàng: "Đổi bên" (`secondary`) và "Dừng" (`primary`), hành vi như hiện tại                                                               |
  | `running`, loại khác     | Một nút `primary` "Dừng {tên loại viết thường}" theo `categoryOf(type).label` (ví dụ "Dừng hút sữa", "Dừng nằm sấp"), dừng bản ghi đó               |
  | `running`, mọi loại      | Thêm bên dưới: nút `secondary` cỡ `md` "Quên dừng? Chọn số phút" có icon `clock`, như hiện tại                                                      |
  | `awake`, `none`          | Một nút `primary`: icon nét `moon` 22 px + "Bé ngủ", bắt đầu timer Ngủ bằng đúng lời gọi của nút "Ngủ" trong `TimerButtons`                         |
  | `overdue`, `empty`       | Như khối `feedButtons` hiện tại: "Bú trái" và "Bú phải" (`primary`, nửa hàng, có nhãn "Nên bú"), nút "Bé bú xong rồi, ghi sau", dòng "Lần trước: …" |

- **R25.** `StatusTiles` không còn được dùng trên trang; xóa component và test của nó nếu không nơi nào khác dùng.
- **R26.** `HomeSkeleton` theo bố cục mới: một khối cao 180 px bo 32 px (thẻ), một khối cao 56 px bo tròn hết (nút chính), hai hàng năm ô 58 px bo 20 px dưới nhãn của chúng; ba ô trạng thái rời bị bỏ; phần "24 giờ qua" và "Gần đây" giữ nguyên.

### 5.4 Thanh tab, Lớn lên, Tiện ích (mốc D)

- **R30.** `lib/ui/icons.ts` thêm `sprout: "M12 21v-9M12 12c0-4 2.5-7 8-7c0 5-3 8-8 7zM12 15c0-3-2-5.5-7-5.5c0 4 2.5 6.5 7 5.5z"`.
- **R31.** `TABS`: tab thứ ba giữ `key: "health"` và `href: "/suc-khoe"`, đổi `label` thành "Lớn lên", `icon` thành `sprout`. Thanh tab không đổi gì khác.
- **R32.** Nhãn nút quay lại "Sức khỏe" thành "Lớn lên" (vẫn `href: "/suc-khoe"`) ở: `EpisodeListScreen`, `EmergencyScreen`, `TriageScreen`, `ConditionsScreen`, `GrowthScreen`, `MilestonesScreen`, `ReportScreen`, `VaccineScreen`, `StatsScreen`.
- **R33.** `TOOLS` bỏ mục Ảnh; `/anh` chuyển từ nhóm tiền tố của tab Tiện ích sang nhóm của tab `health` trong `activeTab`.
- **R34.** `NavItem` có thêm trường tùy chọn `art?: ArtIconName`. `NavCard` với mục có `art` vẽ `ArtIcon` cỡ 44 thay cho ô tròn 36 px. Ba mục còn lại của `TOOLS` có `art`: Ồn trắng `noise`, Nhạc `music`, Bồng bế `holding`.
- **R35.** `PageHeader` nhận thêm prop tùy chọn `subtitle?: string`, vẽ dưới tiêu đề lớn: 15 px/20 px, `text-muted`, lề trái như tiêu đề. Thanh tiêu đề thu gọn khi cuộn không hiện `subtitle`.
- **R40.** `HealthScreen`: `PageHeader` có `title="Lớn lên"` và `subtitle` là `{baby.name} · {formatAgeVi(baby.dob, now)}`.
- **R41.** Mục "Cần chú ý" (`AttentionList`) giữ nguyên luật và giao diện, vẫn ở ngay dưới đầu trang khi có ít nhất một dòng.
- **R42.** Tiêu đề mục "Theo dõi" bị bỏ. Dưới "Cần chú ý" là thẻ Tăng trưởng, rồi lưới 2 cột 4 ô (R44–R47), cách nhau 10 px.
- **R43.** Thẻ Tăng trưởng (`GrowthCard`): giữ mọi nội dung và điều kiện hiện tại (dòng "Đo gần nhất …", nhãn tình trạng hoặc mũi tên, ba ô Cân nặng, Chiều dài, Vòng đầu, dòng mục tiêu). Đổi: nền `glass` thành nền `bg-cat-tummy/10` có viền `border border-edge`; ô icon 36 px thành `ArtIcon` `growth` cỡ 44 không có ô nền; chữ "Tăng trưởng" màu `text-cat-tummy`.
- **R44.** Component ô mới `GrowTile` (`components/health/GrowTile.tsx`), là một liên kết: cao tối thiểu 140 px, bo 26 px, đệm 14 px trên dưới và 16 px hai bên, nền màu loại ở 10%, viền `border-edge`; hàng đầu là `ArtIcon` cỡ 44 bên trái và icon `chevronRight` 18 px `text-muted` bên phải; rồi nhãn 15 px/20 px `font-bold` màu loại; giá trị 28 px/32 px `font-bold tabular-nums`, theo sau là đơn vị 15 px `font-semibold text-muted` nếu có; dòng phụ 13 px/18 px `text-muted`, tối đa hai dòng (`line-clamp-2`), riêng dòng cảnh báo là `font-semibold text-warn`.
  Ô **Tiêm chủng** (nhãn "Tiêm chủng", `/tiem-chung`, màu `cat-temp`, `vaccine`): giá trị `{đã tiêm}/{tổng}` theo R70, đơn vị "mũi"; dòng phụ là `vaccineCardText(next)`, hoặc "Mũi tiếp theo và lịch đã tiêm" khi nó là `null`; cảnh báo khi `next.state === "overdue"`. Khi chưa có dữ liệu mũi tiêm: giá trị "—", không đơn vị, dòng phụ "Mũi tiếp theo và lịch đã tiêm".
- **R45.** Ô **Mốc phát triển** (nhãn "Mốc phát triển", thay cho nhãn "Phát triển" của thẻ cũ; `/phat-trien`, `cat-diaper`, `milestone`): giá trị `{đạt}/{tổng}` của nhóm tháng hiện tại, dòng phụ "Mốc {số tháng của nhóm} tháng". Số lấy từ hàm thuần mới `milestoneTile(groups, ageMonths, achieved, loaded)` trong `lib/rules/milestones.ts`, dùng cùng cách chọn nhóm hiện tại với `timelineSteps`. Khi chưa tải xong các mốc đã đạt, hoặc bé nhỏ hơn nhóm tháng đầu tiên: giá trị "—", dòng phụ "Các mốc theo tháng tuổi".
- **R46.** Ô **Sổ kỷ niệm** (nhãn "Sổ kỷ niệm", `/anh`, `cat-feed`, `memory`): giá trị là số ảnh của `usePhotos(baby.id)`; dòng phụ "Mới nhất {dd/mm}" theo `taken_on` lớn nhất. Không có ảnh: giá trị "0", dòng phụ "Chạm để thêm". Chưa có dữ liệu (đang tải, mất mạng, lỗi): giá trị "—", dòng phụ "Ảnh và kỷ niệm của bé".
- **R47.** Ô **Thống kê** (nhãn "Thống kê", `/thong-ke`, `cat-sleep`, `stats`): giá trị "14", đơn vị "ngày", dòng phụ "Ngủ, bú, tã". Hàng danh sách Thống kê cũ bị bỏ.
- **R48.** Mục "Khi bé ốm" giữ nguyên: tiêu đề, thẻ Khẩn cấp, danh sách bốn hàng của `HEALTH_SICK`.

### 5.5 Sổ kỷ niệm (mốc E)

- **R60.** Migration `20261224000100_photo_title.sql`: `alter table public.photos add column title text check (title is null or length(btrim(title)) between 1 and 60);`. Ảnh cũ và ảnh của lần khám có `title` là `null`.
- **R61.** `parsePhotoForm` nhận thêm `title`: bỏ khoảng trắng hai đầu; rỗng thành `null`; dài hơn 60 ký tự trả lỗi "Tên tối đa 60 ký tự."; kết quả có thêm `title: string | null`. Lời gọi thêm ảnh ghi cả `title`.
- **R62.** Trang `/anh` (`PhotosScreen`): tiêu đề "Sổ kỷ niệm"; nút quay lại `{ href: "/suc-khoe", label: "Lớn lên" }`; `action` của đầu trang là nút `AddPill` (R63) có chữ "Thêm" và `aria-label="Thêm kỷ niệm"`, không vẽ khi dung lượng ở mức `full`. Thanh dung lượng và dòng chữ của nó giữ nguyên, ngay dưới đầu trang. Câu trong `components/illness/VisitSheet.tsx` đổi từ "Kho ảnh đã đầy. Xóa bớt ảnh ở trang Ảnh để thêm ảnh mới." thành "Kho ảnh đã đầy. Xóa bớt ảnh ở Sổ kỷ niệm để thêm ảnh mới.".
- **R63.** Component `AddPill` (`components/ui/AddPill.tsx`): nút `bg-accent text-on-accent`, cao tối thiểu 44 px, `px-4`, bo tròn hết, chữ 15 px `font-semibold`, icon nét `plus` 18 px trước chữ.
- **R64.** Bấm "Thêm" mở `Sheet` tiêu đề "Thêm kỷ niệm" chứa biểu mẫu thêm ảnh hiện tại, theo thứ tự: ô chọn ảnh; ô chữ "Tên (không bắt buộc)", `maxLength={60}`; "Ngày chụp"; "Ghi chú (không bắt buộc)"; nút gửi. Như biểu mẫu hiện tại, ba ô sau ô chọn ảnh (Tên, Ngày chụp, Ghi chú) chỉ hiện khi đã chọn một ảnh. Nhãn, thông báo lỗi, cách chọn ngày mặc định, nén ảnh và nút gửi của biểu mẫu hiện tại giữ nguyên. `uploadPhoto` nhận `title` là trường tùy chọn; ảnh của lần khám không truyền nó. Lưu xong thì sheet đóng. Biểu mẫu không còn nằm sẵn trên trang.
- **R65.** Danh sách: một cột, thứ tự như `usePhotos` trả về (mới nhất trước), các thẻ cách nhau 16 px, không còn gom theo tháng tuổi. Mỗi thẻ là một nút, `glass`, bo 28 px, `overflow-hidden`:
  - ảnh: rộng hết thẻ, tỉ lệ 5:3, `object-cover`, `loading="lazy"`, `alt=""`; khi chưa có đường dẫn ảnh thì là một `Skeleton` cùng cỡ;
  - thân, đệm 14 px trên, 16 px hai bên, 16 px dưới: tên 17 px/22 px `font-bold` (chỉ khi có `title`); dòng `{dd/mm/yyyy} · {formatAgeVi(dob, ngày chụp)}` 13 px/18 px `text-muted tabular-nums`; ghi chú 15 px/21 px, tối đa ba dòng (chỉ khi có `caption`).
  - `aria-label` của nút: `title`, nếu không có thì `caption`, nếu không có thì "Ảnh ngày {taken_on}".
    Ngày chụp đổi thành mốc thời gian như `GrowthScreen` đang làm (`{taken_on}T05:00:00Z`). Đường dẫn ảnh lấy bằng `usePhotoUrls` theo từng lô 24 ảnh liên tiếp của danh sách (thay cho từng nhóm tháng), để thêm một ảnh không làm trống mọi thẻ.
- **R66.** Màn xem ảnh (`PhotoViewer`): tiêu đề là `title` nếu có, nếu không là ngày `dd/mm/yyyy` như hiện tại; dưới ảnh là dòng ngày và tuổi như R65, rồi ghi chú. Với người có quyền (`isOwner` hoặc người thêm ảnh, đúng điều kiện `canDelete` hiện tại) có hai nút ở chân sheet, "Sửa tên và ghi chú" (`secondary`) nằm trên "Xóa ảnh" (như hiện tại). Màn xem đọc dòng ảnh theo `id` từ danh sách đang có, nên sau khi lưu nó hiện ngay tên và ghi chú mới.
- **R67.** "Sửa tên và ghi chú" đổi phần dưới ảnh thành biểu mẫu trong `OnlineOnly`: ô "Tên (không bắt buộc)" và ô "Ghi chú (không bắt buộc)" điền sẵn giá trị đang có, nút "Lưu" (`primary`, `busy` khi đang gửi) và "Hủy" (`secondary`). Kiểm tra bằng cùng luật với R61 và luật ghi chú hiện có. "Lưu" cập nhật `title` và `caption` của dòng ảnh bằng một lệnh có `.select("id")`; không dòng nào trả về thì ném `PermissionDeniedError`, như `deletePhoto` đang làm (RLS từ chối không tự báo lỗi). Lưu xong thì làm mới danh sách và trở về dạng xem. "Hủy" trở về dạng xem, không ghi gì.
- **R68.** Trạng thái: đang tải là hai `Skeleton` cỡ thẻ; không có ảnh là `EmptyState` icon `image`, chữ "Chưa có kỷ niệm nào."; các trạng thái mất mạng và lỗi giữ nguyên chữ hiện tại.
- **R69.** `groupByAgeMonth` và test của nó bị xóa nếu không nơi nào khác dùng.

### 5.6 Đếm mũi tiêm (dùng ở mốc D và F)

- **R70.** Hàm thuần `doseProgress(items: ScheduleItem[]): { done: number; total: number }` trong `lib/rules/vaccines.ts`: chỉ xét các mục có `unchosen === false`, `state !== "skipped"`, và không phải mục quá tuổi còn bỏ ngỏ (`pastMaxAge === true` mà `state !== "done"`); `total` là số mục đó, `done` là số mục có `state === "done"` trong đó.

### 5.7 Tăng trưởng (mốc F)

- **R80.** `GrowthScreen`: `action` của đầu trang là `AddPill` có chữ "Thêm" và `aria-label="Thêm lần đo"`, thay cho `IconButton`. Hành vi mở sheet giữ nguyên.
- **R81.** `GrowthChartCard`: dòng tiêu đề thành một hàng gồm `ArtIcon` `growth` cỡ 44 và một cột: tiêu đề biểu đồ hiện có (15 px `font-semibold`, đổi màu thành `text-muted`), dưới là số đo mới nhất của chỉ số đang chọn (`value` của mục tương ứng trong `summaries`): phần số 28 px/32 px `font-bold tabular-nums`, đơn vị 15 px `font-semibold text-muted`. Số và đơn vị tách ở khoảng trắng cuối cùng của `value`. Khi chỉ số đang chọn không có mục trong `summaries`, không vẽ dòng số. Chú giải, dòng nguồn và biểu đồ giữ nguyên.
- **R82.** Mọi phần khác của màn Tăng trưởng giữ nguyên: thẻ cảnh báo, thẻ nhận định có thanh vị trí, liên kết mục tiêu chiều cao, nút chọn chỉ số, danh sách lần đo, các sheet.

### 5.8 Tiêm chủng (mốc F)

- **R90.** `NextDoseCard` được thay bằng `VaccineSummaryCard` (`components/vaccines/VaccineSummaryCard.tsx`), ở đúng vị trí cũ: bo 28 px, đệm 16 px, nền `bg-cat-temp/10`, viền `border-edge`, và viền `border-warn` khi mũi tiếp theo quá hạn. Hai phần cách nhau 14 px:
  1. Khi có mũi tiếp theo (`next`): một nút mở `DoseSheet` của mũi đó, gồm `ArtIcon` `vaccine` cỡ 48, cột chữ và icon `chevronRight` 18 px. Cột chữ: nhãn `nextDoseLabel(next, today).text` (13 px/18 px `font-semibold`, in hoa, giãn chữ 0,04em; `text-warn` khi quá hạn, nếu không `text-cat-temp`); tên mũi 20 px/26 px `font-bold`; dòng "Hẹn {formatDueDate(next.due)} · {Tiêm chủng mở rộng | Dịch vụ}" 13 px/18 px `text-muted`.
  2. Tiến độ theo R70: dòng `{done}` cỡ 28 px/32 px `font-bold tabular-nums` rồi " / {total} mũi đã tiêm" cỡ 13 px `text-muted`; dưới là thanh cao 10 px bo tròn, rãnh `bg-glass-solid/60`, phần đầy `bg-cat-temp` rộng `done / total`, có `role="img"` và `aria-label="Đã tiêm {done} trên {total} mũi"`.
- **R91.** Không có `next`: phần 1 không vẽ. Nếu khi đó `total > 0` và `done === total`, chỗ của phần 1 là dòng "Đã tiêm đủ các mũi trong lịch" (16 px `font-semibold`). Nếu `total === 0`, cả thẻ không vẽ. Trong lúc bước thiết lập lịch tiêm đang hiện, `next` là `null` như hiện tại, nên thẻ chỉ có phần tiến độ.
- **R92.** Mọi phần khác của màn Tiêm chủng giữ nguyên: nguồn lịch tiêm, thiết lập, chọn loại vaccine, bảng `DoseGrid`, chú giải, `DoseSheet`.

### 5.9 Thứ tự làm

| Mốc | Gồm                                 | Yêu cầu          | Phụ thuộc              |
| --- | ----------------------------------- | ---------------- | ---------------------- |
| A   | Bộ tranh                            | R1–R8            | Không                  |
| B   | Icon màu ở mọi chỗ có icon loại ghi | R9–R16           | A                      |
| C   | Trang Hôm nay                       | R17–R26          | A, B                   |
| D   | Thanh tab, Lớn lên, Tiện ích        | R30–R48, R70     | A                      |
| E   | Sổ kỷ niệm                          | R60–R69          | A, D, bước thủ công M1 |
| F   | Tăng trưởng, Tiêm chủng             | R80–R82, R90–R92 | A, D                   |

Cho tới khi mốc E xong, ô Sổ kỷ niệm của mốc D dẫn tới trang `/anh` cũ; điều đó chấp nhận được.

## 6. Error Handling and Edge Cases

- **R100.** Tệp cảnh tải lỗi (mất mạng mà chưa lưu sẵn): `onError` ghi lại `src` đã lỗi; hàm thuần `sceneVisible(src, failedSrc)` trong `lib/rules/art.ts` trả `false` khi hai giá trị bằng nhau, và khi đó `<img>` không được vẽ. Khối tranh giữ nguyên tỉ lệ nên bố cục bên dưới không xê dịch. Khi `src` đổi sang giá trị khác, ảnh được vẽ và tải lại.
- **R101.** Đổi buổi lúc app đang mở (ví dụ 10:59 sang 11:00): tranh và lời chào đổi trong vòng một giây, theo nhịp `useNow(1000)` sẵn có.
- **R102.** Theme đổi lúc app đang mở (lịch Ban đêm, nút bật Ban đêm, đổi trong Cài đặt): tranh và mọi `ArtIcon` đang hiện đổi họ ngay, không cần tải lại trang.
- **R103.** Nhiều timer cùng chạy: tư thế vẫn theo R7 (có Ngủ đang chạy là cảnh ngủ) dù thẻ trạng thái đang hiện timer khác; nút chính theo timer của thẻ.
- **R104.** Loại ghi lạ từ bản app mới hơn: ở những nơi dùng `categoryOf` (thẻ trạng thái, `TimerRow`, ô đồng hồ của thanh tab, các sheet), ô icon vẽ `ArtIcon` `note` trên nền `cat-med`. `RecentCard` và `HistoryList` giữ cách hiện tại: loại lạ không có ô icon. Không nơi nào lỗi.
- **R105.** Tên bé dài: dòng tên ở đầu trang Hôm nay `truncate`; ba nút bên phải không bị đẩy. `subtitle` của Lớn lên xuống dòng bình thường.
- **R106.** Tuổi dài nhất mà `formatAgeVi` in (ví dụ "25 tháng 30 ngày"): nhãn tuổi không xuống dòng, nhãn trạng thái bên cạnh bị cắt bằng dấu ba chấm chứ không đè lên nhãn tuổi.
- **R107.** `prefers-reduced-transparency: reduce`: tranh vẫn hiện; các khối `glass` theo luật sẵn có của `globals.css`.
- **R108.** Khi in (báo cáo cho bác sĩ và mọi trang): tranh không in; `ArtIcon` in bình thường.
- **R109.** Ô Tiêm chủng và thẻ tóm tắt khi chưa chọn loại vaccine nào: chỉ đếm các mũi không thuộc nhóm phải chọn (R70).
- **R110.** Lưu tên dài hơn 60 ký tự hoặc ghi chú dài hơn 200 ký tự: không gửi, hiện lỗi ngay dưới biểu mẫu ("Tên tối đa 60 ký tự.", "Ghi chú tối đa 200 ký tự.").
- **R111.** Sửa tên khi mất mạng: biểu mẫu sửa nằm trong `OnlineOnly` nên hiện thông báo cần mạng sẵn có thay cho nút "Lưu". Lưu lỗi: dòng `role="alert"` với `toVietnameseError(error)`, biểu mẫu giữ nguyên chữ đã gõ.
- **R112.** Bản app cũ còn trong bộ nhớ đệm sau khi có cột `title`: vẫn thêm ảnh được, `title` là `null`.
- **R113.** Tài khoản không phải chủ gia đình và không phải người thêm ảnh: không thấy nút "Sửa tên và ghi chú" và "Xóa ảnh"; nếu vẫn gửi cập nhật thì RLS `photos_update` từ chối.

## 7. Testing

### 7.1 Tự động

| #   | Mức             | Kiểm                                                                                                                                                                                                                                                                                                                                                                                               | Chứng minh                    |
| --- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| T1  | unit            | `public/art/scenes/` có đúng 24 tệp với đúng 24 tên của §3.4; mỗi tệp bắt đầu bằng `<svg` và có `viewBox="0 0 390 340"`                                                                                                                                                                                                                                                                            | R1                            |
| T2  | unit            | `lib/art/iconMarkup.ts` trùng với kết quả chạy lại `scripts/build-art.ts` trên `content/art/icons/`; có đủ 21 tên, mỗi tên có `light` và `night`; không chuỗi nào còn `id="a"` trần                                                                                                                                                                                                                | R2, R3                        |
| T3  | unit            | `artFamily`: 5 theme sáng → `light`, `dark` → `dark`, `night` → `night`, `undefined` và chuỗi lạ → `light`                                                                                                                                                                                                                                                                                         | R4                            |
| T4  | component       | `ArtIcon` vẽ `svg` 64×64 đúng cỡ, `aria-hidden`; hai `ArtIcon` cùng tên trong một cây có id gradient khác nhau; không còn `__ID__` trong kết quả                                                                                                                                                                                                                                                   | R5                            |
| T5  | unit            | `sw/sw.template.js` có đủ 24 đường dẫn cảnh và nhánh `/art/` dùng `cacheFirst`                                                                                                                                                                                                                                                                                                                     | R6                            |
| T6  | unit            | `dayPeriod` tại 04:59, 05:00, 10:59, 11:00, 13:59, 14:00, 17:59, 18:00, 23:59 giờ Việt Nam; `scenePose` với không bản ghi, Ngủ đã dừng, Ngủ đang chạy, Ngủ đang chạy cùng Bú; `sceneSrc`; `greeting`; `sceneVisible`: `src` trùng `failedSrc` → `false`, khác hoặc `failedSrc` là `null` → `true`                                                                                                  | R7, R100, R101, R103          |
| T7  | unit            | `ART_FOR_LOG` có đủ 13 loại; `categoryOf("x").art === "note"`                                                                                                                                                                                                                                                                                                                                      | R8, R104                      |
| T8  | component       | `QuickLogGrid`, `TimerButtons`, `ActionSheet`, `RecentCard`, `TimerRow`, `HistoryList`, ô đồng hồ của `TabBar`, `Sheet` có `art`: mỗi nơi vẽ `ArtIcon` đúng cỡ của R9, không còn icon nét loại ghi; ô đang chạy có lớp viền sáng và không còn nền đặc                                                                                                                                              | R9–R15                        |
| T9  | component       | `HomeHeader`: có lời chào theo buổi, có tên, không có tuổi                                                                                                                                                                                                                                                                                                                                         | R20                           |
| T10 | component       | Thẻ trạng thái cho 5 `hero.kind`: nội dung hàng trạng thái, ba cột, dòng Vitamin D, nhãn tuổi đúng chỗ; không có `<button>` nào trong thẻ; vòng của `running` là `ArtIcon` trên nền nhạt có viền sáng của R9, vòng "Đang thức" và "Trễ cữ bú" vẫn là icon nét; `overdue` có viền `border-warn`                                                                                                     | R16, R21, R22, R23            |
| T11 | component       | Khối nút chính cho từng dòng của bảng R24: đúng chữ, đúng số nút; `busy` thì mọi nút `disabled`; `failed` thì không có khối nút                                                                                                                                                                                                                                                                    | R23, R24                      |
| T12 | component       | `HomeScreen`: `loading` thì không có `<img>` cảnh; hết `loading` thì `src` đúng theo tư thế, buổi, họ; thứ tự các khối đúng R19; khối tranh có lớp `print:hidden`; `HomeSkeleton` có một khối thẻ, một khối nút, hai hàng năm ô bo 20 px, không còn ba ô trạng thái rời                                                                                                                            | R17, R18, R19, R26, R108      |
| T13 | unit, component | `TABS[2]` là `{ key: "health", href: "/suc-khoe", label: "Lớn lên", icon: "sprout" }`; `activeTab("/anh") === "health"`; `TOOLS` có 3 mục, đều có `art`; `NavCard` của mục có `art` vẽ `ArtIcon` cỡ 44 và không có ô tròn 36 px, mục không có `art` vẽ như cũ                                                                                                                                      | R30, R31, R33, R34            |
| T14 | component       | 9 màn của R32 có nút quay lại chữ "Lớn lên"; không còn chuỗi "Sức khỏe" nào được vẽ ra trong `app/` và `components/`                                                                                                                                                                                                                                                                               | R32                           |
| T15 | component       | `PageHeader` có `subtitle`; `HealthScreen` có tiêu đề "Lớn lên", `subtitle` đúng, không có "Theo dõi", có "Cần chú ý" khi có dòng, có "Khi bé ốm" đủ bốn hàng                                                                                                                                                                                                                                      | R35, R40, R41, R42, R48       |
| T16 | component       | `GrowthCard` giữ đủ ba ô, nhãn tình trạng, dòng mục tiêu; có `ArtIcon`                                                                                                                                                                                                                                                                                                                             | R43                           |
| T17 | unit            | `doseProgress`: lịch rỗng; có mũi `skipped`; có mục `unchosen`; tất cả `done`; có mũi `pastMaxAge` chưa tiêm (không tính) và `pastMaxAge` đã tiêm (có tính)                                                                                                                                                                                                                                        | R70, R109                     |
| T18 | unit            | `milestoneTile`: chưa tải; bé nhỏ hơn nhóm đầu; nhóm hiện tại đạt 0, đạt một phần, đạt đủ                                                                                                                                                                                                                                                                                                          | R45                           |
| T19 | component       | `GrowTile` và bốn ô: giá trị, đơn vị, dòng phụ ở từng trạng thái của R44–R47, kể cả "—" và dòng cảnh báo quá hạn                                                                                                                                                                                                                                                                                   | R44–R47                       |
| T20 | integration     | pgTAP `supabase/tests/019_photo_title.test.sql`: có cột `title`; `null` được; 1 và 60 ký tự được; chuỗi rỗng, toàn khoảng trắng, 61 ký tự bị từ chối; người thêm ảnh và chủ gia đình cập nhật được `title`; thành viên khác thì không                                                                                                                                                              | R60, R112, R113               |
| T21 | unit            | `parsePhotoForm`: tên rỗng → `null`; có khoảng trắng hai đầu; đúng 60; 61 → lỗi "Tên tối đa 60 ký tự."                                                                                                                                                                                                                                                                                             | R61, R110                     |
| T22 | component       | `PhotosScreen`: tiêu đề, nút quay lại, nút "Thêm" (ẩn khi `full`), không còn biểu mẫu nằm sẵn; thẻ có tên, không tên, có và không ghi chú; `aria-label` ba trường hợp; trạng thái rỗng và đang tải                                                                                                                                                                                                 | R62, R63, R65, R68            |
| T23 | component       | Biểu mẫu trong sheet "Thêm kỷ niệm": chưa chọn ảnh thì chỉ có ô chọn ảnh; đã chọn ảnh thì có thêm ba ô theo thứ tự Tên, Ngày chụp, Ghi chú (tách phần hiển thị thành component nhận ảnh đã chọn qua props nếu cần để test). `PhotoViewer` có và không có quyền; dạng sửa có hai ô điền sẵn, "Lưu", "Hủy"; tiêu đề là tên khi có tên                                                                | R64, R66, R67, R111           |
| T24 | component       | `GrowthScreen` có `AddPill` với `aria-label="Thêm lần đo"`; `GrowthChartCard` có `ArtIcon`, số và đơn vị tách đúng, không có dòng số khi thiếu `summaries`                                                                                                                                                                                                                                         | R80, R81                      |
| T25 | component       | `VaccineSummaryCard`: có `next` sắp tới, `next` quá hạn (viền và chữ cảnh báo), không `next` mà đủ mũi, `total === 0` (không vẽ); thanh tiến độ có `aria-label` đúng                                                                                                                                                                                                                               | R90, R91                      |
| T26 | toàn bộ         | `bun run typecheck`, toàn bộ vitest, `bun run build` sau mỗi mốc; các test hiện có của Tăng trưởng, Tiêm chủng, Cần chú ý, Khi bé ốm vẫn xanh không sửa luật                                                                                                                                                                                                                                       | R16, R25, R69, R82, R92       |
| T27 | unit            | Thêm vào `lib/ui/contrast.test.ts`, cho cả 7 theme: chữ màu `cat-sleep`, `cat-tummy`, `cat-temp`, `cat-diaper`, `cat-feed` trên nền chính màu đó ở 10% và 12% phủ lên `bg` đạt 4,5:1; chữ `ink` ở 80% trên màu trời trên cùng của bốn buổi thuộc họ tranh của theme (sáng `#BFE0F7`, `#A9D6F8`, `#FFD3A6`, `#BFB2EE`; tối `#2A3552`, `#243A5C`, `#4A3350`, `#1B1638`; ban đêm `#0A0705`) đạt 4,5:1 | §3.3, R20, R22, R43, R44, R90 |
| T28 | unit            | Hàm cập nhật tên và ghi chú của ảnh: máy chủ trả 0 dòng thì ném `PermissionDeniedError`; trả 1 dòng thì xong; lỗi của máy chủ được ném lại                                                                                                                                                                                                                                                         | R67, R111, R113               |

### 7.2 Thủ công

Ghi thành "Bước 44" trong `docs/device-checklist.md`.

| #   | Ai         | Kiểm                                                                                                                                                                            | Chứng minh        |
| --- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| M1  | Người dùng | Trước khi code của mốc E được triển khai: chạy `bunx supabase db push --linked` cho migration `20261224000100_photo_title.sql`, rồi xác nhận bảng `photos` có cột `title`       | R60, §3.1         |
| M2  | Người dùng | Trên iPhone, app cài ra màn hình chính: Hôm nay có tranh sát mép trên, không có dải màu nền phía trên; đáy tranh tan vào nền; chữ đầu trang đọc rõ                              | R17, R19, R20     |
| M3  | Người dùng | Bấm "Bé ngủ": tranh thành cảnh ngủ, nút thành "Bé dậy"; bấm "Bé dậy": ngược lại. Đây là lần ghi thật đầu tiên của hai nút này                                                   | R7, R24           |
| M4  | Người dùng | Đổi qua 5 theme sáng, Tối, rồi bật Ban đêm: tranh và icon đổi theo ngay; ở Ban đêm không có mảng sáng nào                                                                       | R102, D9          |
| M5  | Người dùng | Bật chế độ máy bay rồi mở lại app: tranh của buổi hiện tại vẫn hiện, icon màu vẫn hiện                                                                                          | R6                |
| M6  | Người dùng | Ở 375 px và 390 px: thẻ trạng thái, hàng Bấm giờ, hàng Ghi nhanh, bốn ô của Lớn lên, thẻ tóm tắt Tiêm chủng không có chữ bị cắt hay đè nhau                                     | §3.3, R105, R106  |
| M7  | Người dùng | Tab thứ ba tên "Lớn lên"; số trên ô Tiêm chủng, Mốc phát triển, Sổ kỷ niệm khớp với số trong từng màn; "Cần chú ý" và "Khi bé ốm" còn đủ                                        | R31, R41, R44–R48 |
| M8  | Người dùng | Thêm một kỷ niệm có tên và ghi chú; đặt tên cho một ảnh cũ; đăng nhập tài khoản thành viên khác thì không thấy nút sửa ảnh của người khác. Đây là lần ghi `title` thật đầu tiên | R64, R67, R113    |
| M9  | Người dùng | Màn Tăng trưởng: số to trên thẻ biểu đồ đổi theo nút chọn chỉ số. Màn Tiêm chủng: số "đã tiêm" và thanh tiến độ khớp với bảng                                                   | R81, R90          |
| M10 | Người dùng | Bật "Giảm độ trong suốt" trong Cài đặt của iPhone rồi mở app: tranh vẫn hiện, các thẻ thành nền đặc như trước đây                                                               | R107              |
| M11 | Người dùng | iPhone 11 chạy iOS 16.3: tranh có đáy tan vào nền, icon màu hiện đủ màu ở Nhật ký khi cuộn dài                                                                                  | §3.3, R5          |

## 8. Open Questions

None.
