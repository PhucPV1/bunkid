# Kim Bun: luôn thấy giờ bé thức, sửa giờ không vướng ngày — Design

**Status:** implemented 2026-12-27 (M1, M2 chờ kiểm trên iPhone: Bước 47 của `docs/device-checklist.md`)
**Date:** 2026-12-27
**Source:** hai yêu cầu của người dùng ngày 2026-12-27: "bảng bé đã thức được bao nhiêu phút bị che bởi cữ bú trái phải […] tôi cần thông tin bé thức bao nhiêu phút để biết và chuẩn bị canh giờ ngủ cho bé" và "khi edit lại những record đã log thì hay bị nhầm lẫn thành sửa ngày […] ưu tiên sửa giờ, ngày chỉ là phần phụ, ít khi sửa".
**Bản vẽ:** https://claude.ai/artifact/PF7hag7DFWvU5VEfo9YQLN, các khung được chọn: "B kèm giờ nên ngủ" (hai khung) và "D" (ba khung). Số trên bản vẽ là số bịa. Chỗ nào bản vẽ khác spec này thì spec này đúng.
**Unit:** `web`. Code nền `main` tại `719e357`.

## Goal

Trên Hôm nay, lúc nào bé đang thức thì cũng thấy bé đã thức bao lâu và mấy giờ nên cho ngủ, kể cả khi đang bấm giờ bú. Khi sửa một bản ghi, chạm vào giờ là chỉ sửa giờ; ngày nằm riêng một dòng nhỏ.

## Non-Goals

- Đổi thứ tự ưu tiên của thẻ trạng thái, nút chính, ba cột, ô đồng hồ trên thanh tab.
- Đổi thông báo đẩy "Bé thức đã … phút" hoặc bảng khoảng thức theo tuổi.
- "Sửa đợt ốm" và "Lần khám": ở đó ngày quan trọng như giờ, giữ ô ngày và giờ hiện có.

## Context

- `lib/rules/hero.ts` `heroState`: thẻ chỉ hiện một trạng thái, xét theo thứ tự `running`, `empty`, `overdue`, `awake`, `none`. Giờ thức chỉ có ở `awake`, nên mất khi có đồng hồ chạy, khi trễ cữ bú và khi 12 giờ chưa có cữ nào.
- `lib/rules/pushSelection.ts` `wakeWindowMin(days)`: 60 phút tới 27 ngày tuổi, 90 tới 90, 120 tới 150, 180 tới 240, 210 tới 365, rồi 240. Thông báo "wake" gửi khi thức đủ số phút đó. Tệp này kéo theo bảng vắc xin và bảng WHO.
- `components/history/LogEditSheet.tsx` (phiếu "Bản ghi" và "Thêm bản ghi") và `components/quick/TimeChips.tsx` ("Giờ khác" của phiếu ghi nhanh) dùng `<input type="datetime-local">`.
- `lib/rules/editTimes.ts` giữ giờ chính xác tới giây của bản ghi chưa sửa, và giữ thời lượng khớp với hai giờ (R24–R33 của spec 2026-12-16, R69–R70 của spec 2026-12-24 lần 2).

## Assumptions

- Trên iPhone, ô `type="time"` mở vòng quay giờ và phút, không có lịch. Máy này không có giả lập iPhone; kiểm bằng M2.

## Global Constraints

- Không đổi database, không thêm thư viện, chạy được trên iOS 16.3.
- Màu chỉ lấy token; chữ đạt 4,5:1 ở cả 7 theme. Ở 375 px không chữ nào bị cắt, đè hay xuống dòng. Vùng bấm tối thiểu 44 px.
- Trang Hôm nay không được kéo theo `pushSelection.ts`.

## Decisions

| #   | Quyết định                      | Chọn                                                                               | Vì sao                                                                       | Bỏ                                  | Ai chốt   |
| --- | ------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------- | --------- |
| D1  | Chỗ hiện giờ thức               | B: thêm một dòng trong thẻ trạng thái                                              | Người dùng chọn trên bản vẽ, biết thẻ cao thêm                               | A cột đầu; C hai đồng hồ ngang nhau | user      |
| D2  | Giờ nên ngủ                     | Có, theo bảng khoảng thức của thông báo đẩy                                        | Người dùng chọn                                                              | Chỉ số phút đã thức                 | user      |
| D3  | Phiếu sửa                       | D: hai ô giờ to cạnh nhau, ngày là một dòng nhỏ                                    | Người dùng chọn trên bản vẽ                                                  | E: giờ có nút − và +                | user      |
| D4  | "Giờ khác" của phiếu ghi nhanh  | Đổi cùng                                                                           | Người dùng chọn                                                              | Giữ như cũ                          | user      |
| D5  | Lúc nào có dòng giờ thức        | Mọi lúc thẻ đang nói chuyện khác mà bé đang thức: bú, hút sữa, nằm sấp, trễ, trống | Cùng một lỗi che; có trên bản vẽ người dùng đã duyệt                         | Chỉ lúc bú                          | assistant |
| D6  | Đường kẻ mảnh khi có dòng đó    | Không vẽ                                                                           | Dòng màu đã ngăn hai phần; bớt 11 px                                         | Vẽ cả hai                           | assistant |
| D7  | Ngày của "Kết thúc"             | Suy ra từ "Bắt đầu", ghi "hôm sau" khi qua nửa đêm                                 | Không ai phải chọn ngày hai lần                                              | Ô ngày riêng                        | assistant |
| D8  | Sửa giờ rơi qua bên kia nửa đêm | Ngày tự đi theo (R14); dòng ngày luôn ghi ngày đang có                             | Nếu giữ nguyên ngày, 00:15 sửa thành 23:40 sẽ lệch một ngày mà không ai thấy | Luôn giữ nguyên ngày                | assistant |
| D9  | "Đổi ngày"                      | Dời cả bắt đầu và kết thúc, giữ thời lượng; từ đó app không tự đổi ngày nữa        | Ngày người dùng tự chọn là đúng nhất                                         | Chỉ dời bắt đầu                     | assistant |
| D10 | Thứ tự trong phiếu              | Giờ lên đầu, rồi thời lượng, ngày, các ô khác, ghi chú                             | "Ưu tiên sửa giờ"                                                            | Giữ các ô khác ở trên               | assistant |
| D11 | Làm và đưa lên app              | Làm ngay trong phiên này, test xanh thì đẩy `main`                                 | Người dùng chọn "Đẩy lên luôn"                                               | Chờ xem trước                       | user      |

## Design

**Giờ thức trên Hôm nay**

- **R1.** Bé thức từ lúc: giờ kết thúc của giấc ngủ kết thúc muộn nhất. Không có khi một đồng hồ ngủ đang chạy, hoặc giấc đó kết thúc quá 12 giờ trước.
- **R2.** Thẻ trạng thái có thêm một dòng ngay dưới hàng trạng thái khi thẻ đang là `running`, `overdue` hoặc `empty` và R1 có giá trị. Các trạng thái khác không có dòng này.
- **R3.** Dòng gồm icon `sun` 18 px màu `cat-sleep`, "Đã thức {formatMinutes}" 15/20 đậm 600 màu `ink`, và bên phải là chữ của R4, 13/18 đậm 600; nền `cat-sleep` 10% (bản vẽ là 12%; ở theme Trắng chữ `good` trên 12% chỉ đạt 4,45:1), bo 16 px. Khi có dòng này thì không vẽ đường kẻ mảnh.
- **R4.** Giờ nên ngủ là R1 cộng `wakeWindowMin(số ngày tuổi)` phút. Chưa quá giờ đó đủ một phút: "nên ngủ {HH:mm}", màu `good`. Từ một phút trở đi, màu `warn`: "quá giờ 12p"; từ một giờ: "quá 1g 12p" (`shortDuration`), để hai chữ của dòng không đè nhau ở 375 px.
- **R5.** Thẻ "Đang thức": dòng phụ là "từ {HH:mm} · nên ngủ khoảng {HH:mm}", hoặc "từ {HH:mm} · " rồi chữ quá giờ của R4; phần sau dấu chấm đậm 600 và có màu của R4.
- **R6.** `wakeWindowMin` nằm ở `lib/rules/wakeWindow.ts`; thông báo đẩy dùng lại nó và không đổi.

**Phiếu "Bản ghi" và "Thêm bản ghi"**

- **R10.** Giờ sửa bằng ô `type="time"`, chữ 26 px đậm canh giữa, cao tối thiểu 60 px (bản vẽ là 28 px; máy để kiểu 12 giờ thì "12:48 PM" không vừa ô ở 375 px). Không còn ô `datetime-local`.
- **R11.** Thứ tự: dòng tóm tắt (hoặc "Loại"), khối giờ, các ô của loại, "Ghi chú". Khối giờ của bú, ngủ, hút sữa, nằm sấp: "Bắt đầu" và "Kết thúc" cạnh nhau, rồi "… bao lâu?" như cũ, rồi dòng ngày. Của loại khác: "Lúc", rồi dòng ngày.
- **R12.** Dòng ngày: "Ngày: Hôm nay, 27/12", "Ngày: Hôm qua, 26/12" hoặc "Ngày: Thứ Sáu, 25/12", là ngày của giờ bắt đầu; bên phải là nút chữ "Đổi ngày" mở lịch của máy. Ngày sau hôm nay và giá trị trống bị bỏ qua.
- **R13.** "Đổi ngày" dời cả hai giờ đi cùng số ngày, giữ nguyên giờ, phút, giây và thời lượng.
- **R14.** Gõ giờ bắt đầu, ngày của nó là, xét từ trên xuống:
  - (a) ngày người dùng đã chọn bằng "Đổi ngày", nếu có;
  - (b) khi bản ghi có giờ kết thúc và không có thời lượng vừa chọn: lần gần nhất của giờ đó mà không sau giờ kết thúc, nếu thời lượng ra không quá 14 giờ (ngủ) hoặc 3 giờ (bú, hút sữa, nằm sấp), và không lùi quá 11 giờ so với giờ lúc mở phiếu. Mức 11 giờ không áp dụng khi người dùng đã gõ giờ kết thúc. Nó giữ cho bản ghi cũ sửa từ 08:00 thành 20:00 ở nguyên ngày của nó;
  - (c) ngày của giờ lúc mở phiếu. Riêng: giờ đó còn hơn 3 giờ nữa mới tới thì là ngày trước; cách giờ lúc mở phiếu hơn 18 giờ thì là ngày liền kề gần hơn, trừ khi ngày đó còn ở tương lai.
- **R15.** Sau R14, nếu giờ kết thúc cách giờ bắt đầu từ 24 giờ trở lên thì nó về lần đầu tiên của giờ đó sau giờ bắt đầu.
- **R16.** Gõ giờ kết thúc: nó thuộc ngày của giờ bắt đầu. Nếu ở ngày đó nó còn hơn 3 giờ nữa mới tới thì là ngày trước, trừ khi ngày do người dùng chọn. Nếu nó đứng trước giờ bắt đầu thì là ngày kế tiếp, miễn thời lượng không quá mức của R14 (b) và ngày kế tiếp đó không còn hơn 3 giờ nữa mới tới. Giờ kết thúc đứng trước giờ bắt đầu thì "Lưu" báo "Giờ kết thúc phải sau giờ bắt đầu" như cũ.
- **R17.** Giờ kết thúc rơi vào ngày kế tiếp thì nhãn là "Kết thúc · hôm sau"; xa hơn nữa thì "Kết thúc · {dd/mm}".
- **R18.** Giữ nguyên: bản ghi không sửa giờ thì lưu đúng tới giây; ô thời lượng, nút − và +; bỏ trống "Kết thúc" của đồng hồ đang chạy; mọi câu báo lỗi khi lưu.

**"Giờ khác" của phiếu ghi nhanh**

- **R20.** "Giờ khác" hiện một ô giờ như R10 và dòng ngày như R12, mở ở giờ hiện tại. Ngày theo R14 (a) và (c).

## Testing

- **T1** (unit) R1, R4, R6: bảng ca cho giờ thức và giờ nên ngủ, kể cả hai mép 12 giờ và một phút. Test thông báo đẩy hiện có vẫn xanh.
- **T2** (component) R2, R3, R5: đủ năm trạng thái của thẻ, và trang Hôm nay với đồng hồ bú, trễ cữ, đang ngủ.
- **T3** (unit) R13–R18: bảng ca cho ngày của giờ gõ vào, gồm "vòng quay lướt qua giờ khác rồi quay lại cho cùng kết quả"; các test hiện có của `editTimes` giữ nguyên kết quả.
- **T4** (component) R10–R12, R17, R18, R20: thứ tự khối, loại ô, chữ của dòng ngày; "Lưu" ghi đúng giờ.
- **T5** (unit) chữ của R3 và R4 đạt 4,5:1 trên nền của dòng ở cả 7 theme.
- **T6** (đo trên bản dựng) ở 375 px và 390 px không chữ nào của R3, R5, R12, R17 bị cắt, đè hay xuống dòng.
- **M1.** iPhone: bấm giờ bú khi bé đang thức; dòng "Đã thức" hiện và chạy đúng.
- **M2.** iPhone: sửa giờ một bản ghi; chỉ hiện vòng quay giờ phút, không có lịch. "Đổi ngày" mở lịch.
