# Kim Bun: Quên dừng, sửa số phút, sửa từ Gần đây

**Status:** approved 2026-12-16
**Date:** 2026-12-16
**Source:** yêu cầu của người dùng ngày 2026-12-16: hay quên bấm Dừng vì bé bú xong mới rảnh tay, dừng muộn thì lố số phút; phải qua Nhật ký để chỉnh, ở đó phải tự tính giờ kết thúc chứ không chọn được "trong bao nhiêu phút"; bấm vào các mục Gần đây ở Hôm nay để sửa nhanh cũng không được.
**Unit:** `web` (PWA Next.js trên Vercel). Một unit. Không có migration.
**Liên quan:** code nền `main` tại commit `761ec58` (226 file test / 2252 test vitest, đo ngày 2026-12-16). Spec trước: `docs/blueprint/specs/2026-12-13-kim-bun-ghi-sau-design.md`; spec này thay riêng dòng Non-Goal "Lùi giờ khi quên bấm Dừng: không làm" của nó (người dùng đổi ý ngày 2026-12-16), mọi phần khác của nó giữ nguyên. Bản vẽ: https://claude.ai/artifact/FJ9gS23cLMKwUofekxMgYB, các khung được chọn: 1A, 2A, 2A với Ngủ, 3A, 4A, 5.

Giờ và số trên bản vẽ là số bịa. Chỗ nào bản vẽ khác spec này thì spec này đúng (xem §3.4).

## 1. Goal

Khi quên bấm Dừng, người dùng chọn được số phút thật (hoặc "xong bao lâu trước") ngay trên Hôm nay, và app ghi đúng giờ kết thúc đó. Khi bản ghi đã lỡ lưu sai, người dùng bấm vào dòng trong Gần đây hoặc Nhật ký rồi sửa thẳng số phút, không phải tự tính giờ kết thúc.

Xong khi: từ lúc thấy đồng hồ bị lố, dừng đúng số phút bằng 3 lần bấm trên Hôm nay ("Quên dừng?", một chip, "Lưu"); và sửa số phút của một bản ghi trong Gần đây bằng 3 lần bấm (dòng đó, một chip, "Lưu").

## 2. Non-Goals

- Tự động dừng đồng hồ.
- Sửa giờ chuyển khi bấm "Đổi bên" muộn.
- Đổi sheet "Ghi sau", sheet "+", ô đồng hồ trên thanh tab, hàng nút "Bấm giờ".
- Đổi thông báo đẩy "Timer … đã chạy quá …".
- Cảnh báo trùng giờ trong sheet "Bản ghi" hoặc bảng "Quên dừng?".
- Thêm bản ghi đang chạy hoặc nhiều hơn 6 dòng vào Gần đây.

## 3. Global Constraints

### 3.1 Dữ liệu và ghi

- Không migration, không đổi RLS, không đổi RPC `stop_timer(p_log_id, p_ended_at)`. RPC này đã nhận giờ kết thúc tùy ý và cho mọi thành viên gia đình dừng.
- Mọi lần ghi đi qua `enqueueLogChange` (outbox) với `networkMode: "always"`. Dừng dùng op `stop` có sẵn với `row.ended_at` là giờ đã chọn. Sửa dùng op `update` có sẵn. Không sửa outbox.
- Bốn loại bấm giờ: `breast`, `sleep`, `pump`, `tummy` (`isTimerType`, `lib/rules/logDetails.ts`).
- Quyền sửa, xóa: `canModifyLog` (`lib/rules/history.ts`), giữ nguyên.

### 3.2 Giờ

- Múi giờ hiển thị `Asia/Ho_Chi_Minh`, qua `formatVnTime`, `vnDateString`, `toVnLocalInput`, `fromVnLocalInput` (`lib/rules/time.ts`).
- Số phút luôn là `Math.floor(mili giây / 60_000)`.
- Số phút in bằng `formatMinutes` (`lib/rules/hero.ts`), riêng 0 in "dưới 1 phút".

### 3.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu trừ trên nút là "−" (U+2212), dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px.
- Ở bề rộng 375 px và 390 px: không chữ nào trong nút hoặc chip bị cắt hay xuống dòng, không có thanh cuộn ngang.
- Chip: cùng kiểu với chip của sheet Ghi sau (`components/home/LateEntrySheet.tsx`): chọn là `bg-ink font-semibold text-bg`, chưa chọn là `glass font-medium text-ink`, `min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap`. Chip không bấm được: `disabled`, mờ 40%.
- Nút − + giữ để chạy liên tục bằng `useHoldRepeat` (`lib/hooks/useHoldRepeat.ts`), như `StepRow`.
- Icon chỉ lấy từ `lib/ui/icons.ts`; màu chỉ lấy token trong `lib/ui/tokens.ts`. Chữ đạt tương phản 4,5:1 ở cả 7 giao diện (`THEME_NAMES`) (không tính nút và chip đang `disabled`).
- Chạy được trên iOS 16.3 (browserslist `safari 16` trong `package.json`).
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.4 Chỗ bản vẽ khác spec

- Bản vẽ gọi hàng đồng hồ nhỏ là "Đồng hồ thứ hai"; thực tế là mọi đồng hồ không nằm trên thẻ lớn (`TimerRow`).
- Khung 5 không vẽ dòng gợi ý của ô "Kết thúc" khi bản ghi còn đang chạy; spec giữ dòng đó (R31).
- Khung 5 vẽ ô "Bên" là ô chữ; app giữ ô chọn hiện có.

### 3.5 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không jsdom). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Hết việc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

## 4. Decisions

| #   | Decision                                    | Choice                                                                                                             | Why                                                                                  | Rejected                                                                                   | Decided by |
| --- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ---------- |
| D1  | Sửa giờ khi quên dừng                       | Thêm nút "Quên dừng?", nút Dừng giữ nguyên                                                                         | Không quên thì không tốn thêm lần bấm nào                                            | Dừng luôn mở bảng: lần nào cũng thêm một bấm. Dừng rồi sửa qua thông báo: thông báo tự tắt | user       |
| D2  | Cách nhớ giờ                                | Hai hàng "được bao lâu" và "xong lúc nào", tự khớp nhau                                                            | Giờ bắt đầu đã biết nên một câu suy ra câu kia                                       | Chỉ số phút: khó nhớ với Ngủ. Bú theo phút, Ngủ theo giờ dậy: hai loại hỏi khác nhau       | user       |
| D3  | Sheet Bản ghi                               | Thêm số phút, giữ ô Kết thúc                                                                                       | Người biết giờ chính xác vẫn gõ được                                                 | Bỏ ô Kết thúc                                                                              | user       |
| D4  | Loại áp dụng                                | Cả 4 loại bấm giờ                                                                                                  | Loại nào cũng có thể quên dừng                                                       | Chỉ Bú mẹ và Ngủ                                                                           | user       |
| D5 | Vị trí nút trên Hôm nay | Thẻ lớn: hàng riêng bên dưới; `TimerRow`: hai nút ở hàng dưới (1A) | Xa nút Dừng, khó bấm nhầm | Ba nút một hàng (1B) | user |
| D6  | Kiểu bảng chọn                              | Thẻ kết quả có − + (2A)                                                                                            | Bảng không nhảy chỗ                                                                  | Chip "Khác" như Ghi sau (2B): gần như lúc nào cũng có một hàng nhảy sang "Khác"            | user       |
| D7  | Dòng vàng chạy quá lâu                      | Nút Dừng đổi thành "Quên dừng?" (3A)                                                                               | Chạy lâu vậy gần như chắc là quên; Dừng vẫn có ở thẻ đồng hồ                         | Hai nút (3B)                                                                               | user       |
| D8  | Gần đây bấm được                            | Cả dòng, có mũi tên (4A)                                                                                           | Trước nay dòng này không bấm được, cần dấu hiệu                                      | Không mũi tên (4B)                                                                         | user       |
| D9  | Sheet mở từ Gần đây                         | Đúng sheet của Nhật ký                                                                                             | Một chỗ sửa, một cách làm                                                            | Sheet sửa nhanh riêng                                                                      | assistant  |
| D10 | Chọn sẵn trong bảng Quên dừng               | Bú mẹ: số phút bé thường bú nếu không dài hơn thời gian đã chạy. Loại khác, hoặc không có số đó: chưa chọn, Lưu mờ | Giống Ghi sau; không lỡ tay lưu số bị lố                                             | Chọn sẵn "Vừa xong"                                                                        | assistant  |
| D11 | Chip dài hơn thời gian đã chạy              | Mờ, không bấm được                                                                                                 | Giờ kết thúc sẽ ở tương lai                                                          | Ẩn chip: hàng nhảy chỗ                                                                     | assistant  |
| D12 | Các mốc trên chip | Hút sữa 10, 15, 20, 30, 45 và Nằm sấp 3, 5, 10, 15, 20 phút; Bú, Ngủ và "cách đây" lấy đúng mốc của Ghi sau | Hút sữa, Nằm sấp: độ dài thường gặp, dễ đổi. Còn lại: đã quen dùng, và có trên bản vẽ 2A | — | assistant |
| D13 | Đồng hồ bị dừng ở máy khác khi bảng đang mở | Báo và khóa Lưu                                                                                                    | RPC giữ giờ dừng đầu tiên, lưu sẽ mất số vừa chọn mà không báo                       | Ghi đè bằng `update`: có thể không đủ quyền                                                | assistant  |
| D14 | Đổi "Bắt đầu" trong sheet Bản ghi           | Vừa chọn số phút thì giữ số phút, Kết thúc dời theo; chưa thì Kết thúc đứng yên                                    | Trường hợp sau là cách hiện nay; trường hợp đầu giúp Ghi bù chọn phút trước, giờ sau | Luôn giữ Kết thúc: mất số phút vừa chọn                                                    | assistant  |
| D15 | Giây của giờ không bị sửa                   | Giữ nguyên giờ gốc                                                                                                 | Hiện nay lưu ghi chú cũng làm tròn cả hai giờ xuống phút, 14 phút có thể thành 15    | Giữ lỗi                                                                                    | assistant  |
| D16 | Giới hạn − + trong sheet Bản ghi            | 1 đến 840 phút                                                                                                     | 840 là giới hạn Ngủ đang dùng ở `TIMER_LIMIT_MIN` và Ghi sau                         | —                                                                                          | assistant  |
| D17 | Chip trong sheet Bản ghi                    | Không chip nào mờ vì "tương lai"; Lưu kiểm như hiện nay                                                            | Ghi bù mở ra với Bắt đầu là bây giờ, làm mờ thì không bấm được chip nào              | Làm mờ như bảng Quên dừng                                                                  | assistant  |
| D18 | Chữ và câu hỏi trên màn hình                | Như ghi ở §5                                                                                                       | Theo giọng của Ghi sau                                                               | —                                                                                          | assistant  |
| D19 | Giây của giờ gõ tay | Bắt đầu: giây 00. Kết thúc: giây của Bắt đầu | Số phút luôn đúng bằng hiệu hai ô đang hiện | Kết thúc giây 00: gõ 14:02 → 14:17 có thể ra 14 phút | assistant |
| D20 | Mốc "xong" ở Goal | 3 lần bấm | Đếm từ các bước của D1, D6, D8 | — | assistant |

D1–D8 chọn ngày 2026-12-16. Người dùng đã duyệt thiết kế có nêu D9–D15 là lựa chọn của người viết; D12 (phần lấy mốc của Ghi sau) và D16–D20 được nêu lại ở bước duyệt spec.

## 5. Design

### 5.1 Luật của bảng "Quên dừng?" (thuần, `lib/rules/`)

Ký hiệu: `S` là `started_at` của đồng hồ, `now` là bây giờ, `E = max(0, floor((now − S) / 60_000))` là số phút đã chạy.

- **R1.** Câu trả lời là một trong ba: chưa chọn; "số phút" `n`; "cách đây" `a` phút. App nhớ câu người dùng chạm sau cùng.
- **R2.** Giờ kết thúc: với `n` là `S + n` phút (giữ nguyên giây của `S`), không muộn hơn `now`; với `a` là `now − a` phút, không sớm hơn `S`.
- **R3.** Hai số hiện trên màn hình: số phút `D` và "cách đây" `A`. Câu "số phút" cho `D = n`, `A = E − n`. Câu "cách đây" cho `A = a`, `D = E − a`. Cả hai không dưới 0. Khi bảng mở lâu, câu người dùng đã chọn đứng yên, số còn lại chạy theo `now`.
- **R4.** Chip số phút, theo thứ tự:

| Loại     | Chip                                                   |
| -------- | ------------------------------------------------------ |
| `breast` | "5p", "10p", "15p", "20p", "30p"                       |
| `sleep`  | "20p", "30p", "45p", "1 giờ", "1g30", "2 giờ", "3 giờ" |
| `pump`   | "10p", "15p", "20p", "30p", "45p"                      |
| `tummy`  | "3p", "5p", "10p", "15p", "20p"                        |

`breast` và `sleep` dùng lại `DURATION_CHIPS` (`lib/rules/lateEntry.ts`).

- **R5.** Chip "cách đây": 0, 5, 10, 15, 30 phút. Chip 0 ghi "Vừa dậy" với `sleep`, "Vừa xong" với ba loại kia; các chip khác ghi "5p trước", "10p trước", "15p trước", "30p trước".
- **R6.** Chip số phút sáng khi giá trị của nó bằng `D`; chip "cách đây" sáng khi bằng `A`. Một lần bấm có thể làm sáng chip ở cả hai hàng hoặc chỉ một hàng. Chưa chọn thì không chip nào sáng.
- **R7.** Chip số phút bấm được khi giá trị ≤ `E`. Chip "cách đây" bấm được khi giá trị là 0 hoặc nhỏ hơn `E`.
- **R8.** Nút − +: gốc là `D`, hoặc `E` khi chưa chọn. − cho câu "số phút" `gốc − 1`, không bấm được khi gốc ≤ 1. + cho `gốc + 1`, không bấm được khi gốc ≥ `E`. Bước trả `true` khi có đổi, `false` khi không, để giữ nút dừng lại ở giới hạn.
- **R9.** Chọn sẵn: khi loại là `breast`, người dùng chưa chạm gì, `usualBreastMinutes` (`lib/rules/lateEntry.ts`) có giá trị và ≤ `E`, thì câu trả lời đang dùng là "số phút" bằng giá trị đó. Mọi trường hợp khác là chưa chọn. Chọn sẵn không tính là thay đổi chưa lưu.

### 5.2 Bảng "Quên dừng?" (component mới trong `components/home/`)

- **R10.** Mở bằng một hàm mới trong `QuickActionsValue` nhận bản ghi đang chạy; `QuickActionsProvider` gắn bảng, như `openLate`. Đồng hồ vẫn chạy cho tới khi bấm "Lưu".
- **R11.** Dùng `Sheet`, tiêu đề "Quên dừng?", icon và màu theo `categoryOf(log.type)`. `dirty` là `true` khi người dùng đã chạm một chip hoặc nút − +, nên đóng thì hỏi "Bỏ thay đổi?" như mọi sheet. Đóng không ghi gì.
- **R12.** Dòng đầu: "{tên}, bắt đầu lúc {giờ}", với tên từ `timerLabel`, ví dụ "Bú trái, bắt đầu lúc 14:02".
- **R13.** Hàng thứ nhất, câu hỏi và chip R4 (Ngủ 4 cột, loại khác 5 cột). Câu hỏi: "Bú được bao lâu?", "Ngủ được bao lâu?", "Hút được bao lâu?", "Nằm sấp được bao lâu?". Với `breast`, khi có `usualBreastMinutes`, cùng hàng bên phải có "{tên bé} thường bú {N} phút"; số này đọc từ `useStatsLogs` 7 ngày, trong lúc chờ thì từ danh sách của Hôm nay, như Ghi sau.
- **R14.** Hàng thứ hai, câu hỏi "Hoặc dậy lúc nào?" với `sleep`, "Hoặc xong lúc nào?" với loại khác, và chip R5 (3 cột).
- **R15.** Thẻ kết quả: nền màu của loại ở 15%, nút − bên trái (`aria-label` "Bớt 1 phút"), nút + bên phải ("Thêm 1 phút"), ở giữa ba dòng:
  1. "{Bú | Ngủ | Hút sữa | Nằm sấp} {số phút D}", ví dụ "Bú 15 phút";
  2. "{giờ bắt đầu} đến {giờ kết thúc}". Giờ thuộc hôm qua thì thêm " hôm qua" sau nó, cũ hơn nữa thì thêm " dd/mm", hôm nay thì không thêm. Ví dụ "22:40 hôm qua đến 06:10";
  3. "Vừa xong" hoặc "Vừa dậy" khi `A` là 0, ngược lại "xong {A} trước" hoặc "dậy {A} trước", ví dụ "xong 32 phút trước".
     Dòng 2 được xuống dòng khi hẹp, không bị cắt.
- **R16.** Khi chưa chọn: dòng 1 là "Chọn số phút", dòng 2 là "Đã chạy {E}", không có dòng 3.
- **R17.** Nút chính "Lưu", `disabled` khi chưa chọn, và `busy` khi đang ghi.
- **R18.** Bấm "Lưu": tính giờ kết thúc theo R2 với `now` là lúc bấm, rồi dừng đồng hồ bằng giờ đó. `useStopTimer` nhận thêm giờ kết thúc; nút "Dừng" thường vẫn dùng giờ lúc bấm.
- **R19.** Ghi xong: bảng đóng, rồi làm đúng các bước sau khi dừng như hiện nay (`afterStop`), nhưng với giờ kết thúc đã chọn: thông báo `stopToast`, ví dụ "Đã ghi Bú trái · 15 phút lúc 14:17", có "Hoàn tác" khi `canResume`; `pump` hỏi số ml trước rồi mới hiện thông báo. "Hoàn tác" cho đồng hồ chạy lại từ giờ bắt đầu cũ.

### 5.3 Chỗ mở bảng trên Hôm nay

- **R20.** `HeroCardView`, trạng thái `running`, mọi loại: thêm hàng dưới cùng là nút `secondary`, cỡ `md`, hết bề rộng, icon `clock`, chữ "Quên dừng? Chọn số phút". Với `breast` nó nằm dưới hàng "Đổi bên" / "Dừng".
- **R21.** `TimerRow`: icon và chữ ở hàng trên, hàng dưới là hai nút bằng nhau "Quên dừng?" (trái) và "Dừng" (phải), đều `secondary`, cỡ `md`.
- **R22.** `LongTimerBanner`: nút "Dừng" đổi thành "Quên dừng?" và mở bảng. Câu "… đã chạy …. Còn đang … không?" giữ nguyên.
- **R23.** Nút "Quên dừng?" hiện suốt lúc đồng hồ chạy, kể cả dưới 1 phút, và `disabled` khi `actions.busy`, như nút Dừng.

### 5.4 Sheet "Bản ghi": số phút

Áp dụng cho `LogEditSheet` khi `isTimerType(type)`, cả lúc sửa và lúc "Ghi bù". Loại không bấm giờ giữ nguyên, trừ R30.

- **R24.** Thứ tự: "Bắt đầu", khối số phút, "Kết thúc". Khối số phút gồm câu hỏi "Bú bao lâu?", "Ngủ bao lâu?", "Hút bao lâu?" hoặc "Nằm sấp bao lâu?", chip R4, và một hàng `StepRow` với "Bớt 1 phút", "Thêm 1 phút".
- **R25.** Số phút hiện ra là `floor((Kết thúc − Bắt đầu) / 60_000)`, tính trên hai giờ **sẽ được lưu** (R30), không tính từ chữ trong ô. Chip sáng khi bằng số đó. Giữa `StepRow` ghi số phút; "Vẫn đang chạy" khi ô Kết thúc trống trên bản ghi đang chạy; "Chưa rõ" khi một ô giờ không hợp lệ, khi ô Kết thúc trống ở trường hợp khác, hoặc khi Kết thúc trước Bắt đầu. Ví dụ: bản ghi 14:02:37–14:17:05 chưa sửa gì hiện "14 phút", khớp với Gần đây, dù hai ô ghi 14:02 và 14:17.
- **R26.** Bấm chip `n` hoặc − +: Kết thúc thành Bắt đầu + số phút mới, ô Kết thúc đổi theo ngay. Chip không mờ vì giờ ở tương lai (D17). Khi ô Bắt đầu không hợp lệ thì chip và − + không bấm được.
- **R27.** − + đi từng 1 phút từ số đang hiện, trong 1 đến 840. Không bấm được − khi số ≤ 1, + khi số ≥ 840. Bản ghi dài hơn 840 phút bấm − thì giảm đúng 1 phút. Khi đang là "Vẫn đang chạy": − cho (số phút đã chạy − 1) và không bấm được khi đã chạy ≤ 1 phút; + không bấm được. Khi "Chưa rõ": cả hai không bấm được, chip vẫn bấm được nếu Bắt đầu hợp lệ.
- **R28.** Sửa ô "Kết thúc": số phút tính lại, và số phút đã chọn trước đó (nếu có) bị bỏ.
- **R29.** Sửa ô "Bắt đầu": nếu số phút được chọn bằng chip hoặc − + sau lần sửa ô Kết thúc gần nhất thì giữ số phút, Kết thúc dời theo; nếu không thì Kết thúc đứng yên và số phút tính lại. Khi ô Bắt đầu bị xóa trống hoặc không hợp lệ: Kết thúc đứng yên, số phút hiện "Chưa rõ", số phút đã chọn vẫn được nhớ và áp dụng lại ngay khi ô Bắt đầu hợp lệ.
- **R30.** Giờ sẽ được lưu. Một ô là "đã sửa" khi người dùng đổi ô đó, hoặc (với Kết thúc) khi số phút được chọn hay khi R29 dời nó; xét theo thao tác, không so chữ trong ô, nên gõ lại đúng chữ cũ vẫn là đã sửa.
  - Ô chưa sửa: giữ đúng giờ gốc, kể cả giây và mili giây. Áp dụng cho mọi loại bản ghi khi sửa, gồm ô "Thời điểm". "Ghi bù" chưa có giờ gốc: giờ lúc mở sheet, giây 00, như hiện nay.
  - Bắt đầu đã sửa: phút đã chọn, giây 00.
  - Kết thúc gõ tay: phút đã chọn, lấy giây và mili giây của Bắt đầu tại lúc gõ (sửa Bắt đầu sau đó không tính lại giây này; 00 nếu Bắt đầu không hợp lệ), nên số phút đúng bằng hiệu hai ô đang hiện. Ví dụ Bắt đầu gốc 14:02:37, gõ Kết thúc 14:17 thì lưu 14:17:37, "15 phút"; gõ 14:02 thì lưu 14:02:37, "dưới 1 phút", không báo lỗi.
  - Kết thúc từ số phút: Bắt đầu đang dùng cộng số phút. Ví dụ bản ghi 14:02:37–14:17:05, bấm "15p" thì lưu 14:17:37, dù chữ trong ô vẫn là 14:17.
- **R31.** Bản ghi đang chạy: ô Kết thúc trống vẫn lưu là đang chạy, dòng "Để trống nếu vẫn đang chạy." giữ nguyên.
- **R32.** Các câu kiểm khi Lưu của `buildLogPatch` giữ nguyên chữ và điều kiện, gồm "Giờ kết thúc phải sau giờ bắt đầu" (chỉ khi Kết thúc trước Bắt đầu) và "Giờ kết thúc không được ở tương lai" (quá bây giờ hơn 60 giây), nhưng kiểm trên giờ sẽ được lưu (R30).
- **R33.** Với giờ, "thay đổi chưa lưu" nghĩa là giờ sẽ được lưu khác giờ lúc mở sheet, so tới mili giây; các ô khác so như hiện nay. Bấm "15p" ở ví dụ của R30 là có thay đổi, nên đóng thì hỏi "Bỏ thay đổi?". Người không có quyền sửa không thấy khối số phút, vẫn thấy câu chỉ xem hiện có.

### 5.5 Gần đây

- **R34.** Mỗi dòng trong `RecentCard` là một `<button type="button">` hết bề rộng, cao ít nhất 60 px, thêm icon `chevronRight` 18 px màu `text-muted` ở cuối. Nội dung, thứ tự, số dòng (6) và dấu chờ đồng bộ giữ nguyên.
- **R35.** Bấm dòng mở sheet theo `historySheet(log)`: triệu chứng mở `SymptomDaySheet` của ngày đó với dòng phụ "Cả ngày", loại khác mở `LogEditSheet`, cùng thông số như `HistoryScreen`, gồm quyền, tên người ghi và tuổi bé. `HomeScreen` nhận thêm `member`.
- **R36.** Lưu hoặc xóa xong thì sheet đóng; Hôm nay (thẻ lớn, ô trạng thái, tổng 24 giờ, Gần đây) đổi theo ngay nhờ bộ nhớ đệm `logsKey`. Không thêm thông báo, như Nhật ký.

## 6. Error Handling and Edge Cases

- **R37.** Bảng đang mở mà đồng hồ đó không còn chạy trong dữ liệu mới nhất, và chính bảng này không đang ghi hoặc vừa ghi xong: hiện dòng cảnh báo `role="status"` "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký." và "Lưu" `disabled`. Bản ghi bị xóa ở máy khác cũng hiện câu này.
- **R38.** Mất mạng: "Lưu" ghi vào outbox và hiện ngay, có dấu chờ đồng bộ. Nếu máy khác đã dừng trước khi đồng bộ thì giờ dừng tới máy chủ trước được giữ, như hiện nay; không báo riêng.
- **R39.** Ghi vào outbox lỗi: bảng ở lại, dòng `role="alert"` hiện câu của `toVietnameseError`, đồng hồ vẫn chạy. Lỗi này chỉ hiện trong bảng, không hiện qua `actions.error` trên Hôm nay.
- **R40.** Đồng hồ mới chạy dưới 1 phút (`E` là 0): mọi chip số phút và − + không bấm được, chỉ bấm được chip "Vừa xong" / "Vừa dậy". Chưa chọn thì thẻ ghi "Đã chạy dưới 1 phút"; đã chọn thì ghi "Bú dưới 1 phút" (hoặc loại tương ứng).
- **R41.** Đồng hồ máy chậm hơn giờ bắt đầu (bắt đầu ở tương lai): `E` là 0 và giờ kết thúc không sớm hơn `S`, nên số phút không bao giờ âm.
- **R42.** Dữ liệu 7 ngày về sau khi bảng đã mở: chọn sẵn và dòng "… thường bú …" đổi theo nếu người dùng chưa chạm gì; đã chạm thì lựa chọn giữ nguyên.
- **R43.** Bản ghi dài 0 phút trong sheet Bản ghi (gồm "Ghi bù" lúc vừa mở): hiện "dưới 1 phút", không chip nào sáng, − không bấm được, + cho 1 phút.
- **R44.** Bản ghi đang mở trong sheet từ Gần đây bị máy khác sửa hoặc xóa: xử lý như Nhật ký hiện nay, không thêm hành vi mới nên không có test riêng.

## 7. Testing

| #   | Mức    | Nội dung                                                                                                                                                                        | Chứng minh                        |
| --- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| T1  | unit   | Giờ kết thúc và cặp `D`, `A` cho câu "số phút" và "cách đây", `S` có giây lẻ; `now` tăng 1 phút thì câu đã chọn đứng yên, số kia đổi                                            | R1, R2, R3                        |
| T2  | unit   | Danh sách chip của 4 loại, nhãn chip "cách đây"                                                                                                                                 | R4, R5                            |
| T3  | unit   | Chip sáng và chip bấm được với `E` là 0, 1, 5, 20, 47, 130; chưa chọn thì không chip nào sáng                                                                                   | R6, R7, R40                       |
| T4  | unit   | − + từ chưa chọn, từ "cách đây", ở hai giới hạn; trả `false` khi không đổi                                                                                                      | R8                                |
| T5  | unit   | Chọn sẵn: usual 15 với `E` 47 và `E` 8; usual null; loại khác `breast`; đã chạm rồi thì usual đổi không ảnh hưởng                                                               | R9, R42                           |
| T6  | unit   | Chữ của thẻ kết quả: hôm nay, qua nửa đêm, cũ hơn hôm qua, chưa chọn, 0 phút, bắt đầu ở tương lai                                                                               | R15, R16, R40, R41                |
| T7  | render | Bảng cho 4 loại: tiêu đề, dòng đầu, hai câu hỏi, "Lưu" mờ khi chưa chọn, dòng "thường bú" chỉ với `breast`                                                                      | R11, R12, R13, R14, R17           |
| T8  | render | Cảnh báo dừng ở máy khác và "Lưu" mờ; không hiện khi bảng đang ghi; lỗi hiện `role="alert"` trong bảng và không vào `actions.error`                                                                                     | R37, R39                          |
| T9  | unit   | Dừng với giờ đã chọn gửi đúng `ended_at`; dừng thường gửi giờ lúc bấm; thông báo ghi đúng số phút và giờ; hoàn tác trả `ended_at` về null                                       | R18, R19, R38                     |
| T10 | render | Thẻ lớn cho 4 loại có "Quên dừng? Chọn số phút"; `TimerRow` có hai nút; `LongTimerBanner` có "Quên dừng?" và không có "Dừng"; bấm gọi đúng hàm; mờ khi `busy`                   | R10, R20, R21, R22, R23           |
| T11 | unit | Giờ trong sheet Bản ghi: chọn chip, − +, sửa Kết thúc, sửa Bắt đầu trước và sau khi chọn phút; xóa trống Bắt đầu sau khi chọn phút thì Kết thúc đứng yên, "Chưa rõ", nhập lại thì số phút áp dụng lại; trên 840 phút, 0 phút, bản ghi đang chạy | R25, R26, R27, R28, R29, R31, R43 |
| T12 | unit | Giờ sẽ được lưu, với bản ghi 14:02:37–14:17:05: chỉ sửa ghi chú thì hai giờ giữ nguyên tới mili giây; bấm "15p" lưu 14:17:37 và là có thay đổi; gõ Kết thúc 14:17 lưu 14:17:37; gõ 14:02 lưu 14:02:37, không lỗi; gõ Bắt đầu 14:00 lưu 14:00:00 và hiện 17 phút; gõ lại đúng chữ cũ vẫn là đã sửa; các câu lỗi của `buildLogPatch` không đổi | R30, R32, R33 |
| T13 | render | `LogEditSheet`: khối số phút nằm giữa hai ô giờ với 4 loại, không có với loại khác và khi chỉ xem                                                                               | R24, R33                          |
| T14 | render | `RecentCard`: mỗi dòng là nút có mũi tên, bấm gọi `onOpen` đúng bản ghi; dấu chờ đồng bộ còn                                                                                    | R34                               |
| T15 | unit   | Hôm nay chọn đúng sheet cho triệu chứng và loại khác, với quyền của người xem                                                                                                   | R35                               |

Kiểm bằng tay:

- **M1.** Trang fixture ở 375 và 390 px, đủ 7 giao diện: thẻ lớn 4 loại, `TimerRow`, dòng vàng, bảng 4 loại, sheet Bản ghi, Gần đây. Không cắt chữ, vùng bấm ≥ 44 px, tương phản ≥ 4,5:1, nút "Lưu" nhìn thấy không cần cuộn, giữ − + chạy liên tục và dừng ở giới hạn. (R13–R16, R20–R22, R24, R34, §3.3)
- **M2.** Trang Hôm nay thật, chỉ xem: mở một dòng Gần đây và một dòng triệu chứng nếu có, đóng lại, không có lần ghi nào. (R35)
- **M3.** Thêm "Bước 43 — Quên dừng và sửa số phút" vào `docs/device-checklist.md` cho người dùng thử trên iPhone: dừng lùi giờ cho Bú và Ngủ, Hoàn tác, Hút sữa hỏi ml, lưu lúc tắt mạng, hai máy cùng dừng, sửa số phút từ Gần đây và Nhật ký, xóa bản ghi thử. (R18, R19, R36, R37, R38)

## 8. Open Questions

None.
