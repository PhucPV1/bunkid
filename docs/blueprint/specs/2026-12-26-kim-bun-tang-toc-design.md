# Kim Bun tăng tốc (gói nhanh) — Design

**Status:** implemented 2026-12-26 (M1, M2 chờ kiểm trên iPhone)
**Date:** 2026-12-26
**Source:** audit tốc độ ngày 2026-12-26; người dùng chọn "Làm gói nhanh" (mục 1–5). Thay phần "điều hướng HTML dùng network-first" của [spec gốc](2026-11-13-baby-tracker-web-design.md) §8.4.

## Goal

Mở app và đổi tab không còn chờ mạng cho những thứ máy đã có, và một lần bấm nút không chậm dần theo số ngày dùng app. Biết là đạt khi: đổi tab sau 5 phút không gọi mạng; trang HTML đã lưu trả lời ngay dù mạng treo; bấm nút hẹn giờ không có nhịp khựng nào quá 16 ms trên máy tính với bộ nhớ của 90 ngày dùng.

## Non-Goals

- Ảnh thu nhỏ, lưu ảnh trong máy, bỏ zod, bớt vẽ lại mỗi giây, đổi vùng chạy hàm, dọn `cron.job_run_details`: để sau.
- Giãn nhịp hỏi lại 30 giây của danh sách 72 giờ.
- Lưu sẵn tệp biểu đồ và bảng WHO lúc cài service worker: vẫn tải ở lần mở đầu như hôm nay.
- Bớt lượt tải của Nhật ký khi app đang mở và đã bấm "Xem thêm": giữ như hôm nay.

## Context

- `next.config.ts`: không đặt `staleTimes`; mỗi trang dựng sẵn mang `x-nextjs-stale-time: 300`. Đo: quá 5 phút thì đổi tab chờ trọn thời gian mạng (3014 ms khi mạng trễ 3000 ms); đặt 604800 thì 9 ms, không gọi mạng.
- `sw/sw.template.js`: trang HTML đi `networkFirst`, không giới hạn thời gian chờ; dữ liệu trang của Next (`?_rsc=`) không qua cache; `activate` xóa mọi cache khác phiên bản. `scripts/sw.test.ts` ghim cả ba.
- `lib/data/logs.ts`: `useStatsLogs` dùng khóa `["logs", bé, "stats", <mốc ISO>]`, mốc đổi mỗi ngày; sáu nơi gọi (`StatsScreen`, `HealthScreen`, `HeightScreen`, `ReportScreen`, `LateEntrySheet`, `StopAtSheet`) đều lấy 7 hoặc 14 ngày gần nhất (`ReportScreen` tắt truy vấn khi xem theo đợt ốm).
- `components/Providers.tsx`: `gcTime` 7 ngày, nhưng TanStack Query đếm lại từ mỗi lần mở app, nên khóa cũ không bao giờ bị dọn.
- `lib/data/outbox.ts`: mỗi lần ghi log cập nhật mọi danh sách dưới `["logs", bé]` và làm mới `dataUpdatedAt` của tất cả.
- `lib/data/persister.ts`: khôi phục nguyên trạng, gồm cả số trang Nhật ký đã "Xem thêm".
- `components/sync/OutboxSync.tsx` tải lại danh sách sau khi gửi; `lib/data/realtime.ts` tải lại lần nữa khi chính lần ghi đó dội về.
- `fetchRecentLogs`: mốc 72 giờ tính tới mili giây, nên địa chỉ mỗi lần một khác và trình duyệt phải hỏi trước (OPTIONS) mỗi lần.

## Assumptions

- Vercel còn phục vụ tệp `/_next/static/immutable/…` của bản trước. Không dựa hẳn vào điều này: R7 giữ lại cache của bản trước.
- Service worker thật chưa thử được trong khung Browser của app (đăng ký bị từ chối). Kiểm bằng Chrome hoặc iPhone (M1, M2).
- `VERCEL_DEPLOYMENT_ID` có sẵn lúc build trên Vercel. Nếu không, tên phiên bản chỉ còn mã commit như hôm nay. Kiểm: dòng `CACHE_VERSION` trong `/sw.js` sau lần deploy đầu.

## Global Constraints

- iPhone 11 chạy iOS 16.3 phải chạy được.
- Không đổi database, không thêm thư viện.
- `/auth/callback` luôn đi mạng và không bao giờ được lưu.

## Decisions

| #   | Quyết định             | Chọn                                                                   | Vì sao                                                                            | Bỏ                                          | Ai chốt   |
| --- | ---------------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------- | --------- |
| D1  | Phạm vi                | Mục 1–5 của audit                                                      | Đáng nhất, ít rủi ro                                                              | Các mục "làm sau"                           | user      |
| D2  | Trang HTML             | Lấy bản đã lưu trước, kể cả khi có mạng                                | Mở app không chờ mạng                                                             | Chờ mạng tối đa 1 giây rồi mới dùng bản lưu | user      |
| D3  | Bản mới sau deploy     | Im lặng, có từ lần mở app kế tiếp                                      | Không làm phiền gia đình mỗi lần deploy                                           | Thông báo có nút "Tải lại"                  | user      |
| D4  | Dữ liệu trang (`_rsc`) | Service worker lưu theo từng phiên bản, lấy bản đã lưu trước           | Nếu không, vừa mở app lúc mạng yếu mà bấm tab vẫn phải chờ                        | Chỉ dựa vào `staleTimes`                    | assistant |
| D5  | Cache của bản trước    | Giữ đúng một bản gần nhất                                              | Trang đang mở của bản cũ vẫn lấy được tệp của nó                                  | Xóa hết như hôm nay                         | assistant |
| D6  | Nhật ký                | Cắt về 7 ngày đầu khi mở lại app; trong lúc app đang mở thì giữ nguyên | Cắt lúc rời trang làm hỏng "Hoàn tác" của bản ghi cũ (R85, spec 2026-12-24 lần 2) | Cắt mỗi lần rời Nhật ký                     | assistant |
| D7  | Bỏ lượt tải trùng      | Bỏ qua đúng một lần dội về cho mỗi lần ghi của chính máy này           | Thay đổi của máy khác không bao giờ bị bỏ qua                                     | Gộp các lượt tải bằng độ trễ 400 ms         | assistant |
| D8  | Mức đạt khi bấm nút    | Không nhịp nào quá 16 ms trên máy tính, bộ nhớ 90 ngày                 | Một khung hình; hôm nay đo được khoảng 43 ms                                      | —                                           | assistant |

## Design

**Đổi tab**

- **R1.** `next.config.ts` đặt `experimental.staleTimes.static` là 604800 giây (7 ngày).

**Service worker** (`sw/sw.template.js`)

- **R2.** Điều hướng tới một trang có trong cache của phiên bản hiện tại trả ngay bản đã lưu và không gọi mạng.
- **R3.** Bản đã lưu được tìm theo đường dẫn, bỏ phần `?…`; không bao giờ trả dữ liệu `_rsc` cho một điều hướng.
- **R4.** Trang chưa có trong cache đi mạng; trả lời 200 không chuyển hướng thì được lưu; mất mạng thì hiện `/offline`.
- **R5.** `/auth/…` luôn đi mạng và không được lưu, như hôm nay.
- **R6.** GET cùng gốc có tham số `_rsc`: lấy trong cache của phiên bản hiện tại trước, không có thì đi mạng và lưu trả lời 200 không chuyển hướng. Mất mạng thì yêu cầu lỗi như hôm nay.
- **R7.** `activate` giữ cache hiện tại và một cache liền trước, xóa các cache còn lại.
- **R8.** Tệp `/_next/static/…` và `/art/…` không có trong cache hiện tại thì tìm tiếp trong cache liền trước rồi mới đi mạng.

- **R22.** Dữ liệu `_rsc` chưa về sau 2 giây mà trang đó đã có trong cache thì yêu cầu lỗi, và Next mở trang đã lưu; dữ liệu về muộn vẫn được lưu cho lần sau. Trang chưa có trong cache thì chờ như hôm nay.
- **R19.** Bản dựng trên máy tính (phiên bản `dev`) đi mạng trước, mất mạng mới dùng bản đã lưu, và không lưu dữ liệu `_rsc`; nếu không, `localhost` kẹt ở bản cũ vì tên phiên bản không bao giờ đổi.
- **R20.** Không lưu được vào cache (hết chỗ) thì trả lời của mạng vẫn được dùng.
- **R21.** Tên phiên bản cache gồm mã commit và mã lần deploy (`VERCEL_GIT_COMMIT_SHA`, `VERCEL_DEPLOYMENT_ID`), nên deploy lại cùng một commit vẫn ra bản mới; thiếu cả hai thì là `dev`.

**Cache log**

- ~~**R9.** Khóa cố định theo số ngày cho `useStatsLogs`.~~ Bỏ 2026-12-26: danh sách tải từ hôm trước thiếu những ngày gần đây, sẽ hiện như ngày trống và làm cảnh báo thói quen báo oan. Khóa vẫn theo ngày như hôm nay.
- **R10.** Khi mở app, khóa `stats` chỉ được giữ khi mốc của nó đúng là mốc 7 ngày hoặc 14 ngày của hôm nay (giờ Việt Nam); khóa của những ngày trước không màn nào hỏi tới nữa nên bị bỏ.
- **R11.** Khi mở app, khóa `range` có lần tải gần nhất từ máy chủ quá 7 ngày bị bỏ; khóa mới hơn được giữ.
- **R12.** Khi mở app, khóa `history` chỉ còn trang đầu.
- **R13.** Áp một thay đổi đang chờ gửi vào các danh sách không làm mới `dataUpdatedAt` của chúng.
- **R14.** Mọi khóa khác được khôi phục nguyên trạng.

**Lượt tải sau khi ghi**

- **R15.** `fetchRecentLogs` làm tròn mốc xuống đầu giờ, nên danh sách phủ từ 72 tới dưới 73 giờ.
- **R16.** Lần dội về (INSERT hoặc UPDATE) của một dòng log mà máy này vừa gửi thành công không làm tải lại; mỗi lần gửi chỉ bỏ qua một lần dội, trong vòng 5 giây kể từ lúc gửi xong.
- **R17.** Gửi thất bại thì lần dội về của dòng đó vẫn làm tải lại.
- **R18.** Mọi thay đổi khác từ realtime vẫn làm tải lại như hôm nay, và sau khi gửi xong danh sách vẫn được tải lại một lần.

## Testing

- **T1** (unit) `next.config` có giá trị ở R1.
- **T2** (unit, `scripts/sw.test.ts`) R2, R3, R4, R5.
- **T3** (unit, `scripts/sw.test.ts`) R6: lần hai không gọi mạng; hai địa chỉ `_rsc` khác nhau không lẫn. R22.
- **T4** (unit, `scripts/sw.test.ts`) R7, R8, R19, R20; `scripts/build-sw.test.ts`: R21.
- ~~**T5** (unit) R9.~~ Bỏ cùng R9.
- **T6** (unit) R10, R11, R12, R14 trên một bản lưu giả.
- **T7** (unit) R13 với `QueryClient` thật.
- **T8** (unit) R15.
- **T9** (unit) R16, R17, R18, gồm trường hợp máy khác sửa đúng dòng đó.
- **T10** (đo trong trình duyệt, dữ liệu giả) đổi tab khi dữ liệu trang đã cũ; bấm nút với bộ nhớ 90 ngày; số lượt GET `logs` sau một lần ghi là 1.
- **M1** (Chrome hoặc iPhone) mở app khi mạng treo: trang hiện ngay. Deploy hai bản liên tiếp: lần mở đầu là bản cũ, lần sau là bản mới, đổi tab ở cả hai lần đều được.
- **M2** (iPhone 11, iOS 16.3) mở app ở chế độ máy bay, đi qua cả bốn tab và Thống kê.

## Check results

2026-12-26, bản build production, dữ liệu giả, khung Browser 375 px trên máy tính.

- Đổi tab khi dữ liệu trang đã cũ 3 giờ, mạng trễ 3 giây: 6–20 ms, không gọi mạng (trước: 3014 ms).
- Bấm nút hẹn giờ với bộ nhớ 90 ngày, đo 4 lần: không nhịp nào từ 8 ms trở lên (trước: ba nhịp khoảng 43 ms). Sau khi mở app còn 1 khóa `stats`, Nhật ký còn 1 trang.
- Một lần ghi: 1 lượt tải danh sách 72 giờ, 0 OPTIONS khi địa chỉ đã được hỏi trong giờ đó (trước: 2 và 2).
- Service worker không đăng ký được trong khung Browser, nên mã thật của nó được chạy trong một server đứng giữa trình duyệt và hai bản build: mở app khi mạng treo 29–50 ms; dữ liệu trang chưa lưu thì đổi tab mất khoảng 2 giây (R22); deploy bản B khi trang của bản A đang mở thì lần đổi tab kế tiếp nạp trang của bản B (202 ms); service worker chưa cập nhật thì mỗi lần đổi tab là một lần nạp trang (khoảng 140 ms), không lặp vòng.
- Chưa chạy trên service worker thật của Safari hay Chrome.

## Open Questions

None.

## Revisions

- 2026-12-26: thêm R19, R20, R21, R22 (phát hiện lúc làm và lúc thử R2–R8; không đổi hành vi nào đã duyệt trên bản đã deploy).
- 2026-12-26: bỏ R9 và T5, viết lại R10 (lý do ghi ở R9). Hệ quả: lần đầu mở Thống kê mỗi ngày vẫn chờ tải như trước.
