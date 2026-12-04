# Checklist nghiệm thu P1

Cổng bắt buộc lấy từ [mục 12 của master prompt](MASTER_PROMPT.md#12-phase--cổng-nghiệm-thu-làm-đúng-một-phaselần). Mỗi ô trống là một ca cần chạy trên bản P1. Ghi commit, ngày test, môi trường, phiên bản trình duyệt, thiết bị thật hay giả lập và đường dẫn bằng chứng trước khi đánh dấu.

## Cổng 1 — Mic, ghi âm và onset latency

- [ ] **Chrome desktop.** Mở màn luyện từ bản P1 qua HTTPS hoặc localhost. Cấp quyền mic, phát audio kích thích, bắt đầu nói sau khi audio kết thúc, dừng và nghe lại. Xác nhận có bản ghi, VAD nhận giọng và hiển thị số đo onset.
- [ ] **Điện thoại thật.** Mở cùng bản P1 qua HTTPS có chứng chỉ được điện thoại tin cậy. Lặp lại các bước trên bằng thao tác chạm. Ghi model máy, hệ điều hành, trình duyệt và kết quả ghi/phát lại.
- [ ] Ở cả hai thiết bị, xác minh công thức **onset latency = thời điểm VAD phát hiện giọng đầu tiên − thời điểm audio kích thích kết thúc**. Ghi cả hai mốc trên cùng đồng hồ đơn điệu và kết quả theo ms. Đợi một khoảng ngắn có chủ ý sau cue để đối chiếu. Thiếu một mốc thì để trống số đo của lượt đó.
- [ ] Từ chối quyền mic, xác nhận vẫn quay về bài được. Cấp lại quyền qua cài đặt trình duyệt và thử lại. Kiểm tra chuyển tab hoặc ngắt mic giữa lượt, cùng ca dừng khi chưa thu được giọng.

Cổng P1 yêu cầu đo được latency trên cả hai thiết bị. Số đo 5.943 ms của P0 tính từ lúc bấm mic nên dùng làm bằng chứng thử VAD desktop của P0. Mốc ≤ 2 giây là mục tiêu phản xạ của người học trong master prompt.

## Cổng 2 — Offline và đồng bộ 5 → 7

Chuẩn bị tài khoản QA riêng, hai thiết bị cùng đăng nhập, tiến độ ban đầu bằng 0 và gói bài có ít nhất 7 câu khác nhau đã tải trên điện thoại. Dùng [đặc tả đồng bộ](sync_mechanism.md) để đối chiếu event và outbox.

- [ ] Học và hoàn thành 5 câu khác nhau trên desktop. Chờ đồng bộ thành công. Mở điện thoại và xác nhận thấy đúng 5 câu đã học.
- [ ] Bật chế độ máy bay, kiểm tra Wi-Fi đã tắt. Mở lại app, vào bài đã tải và hoàn thành thêm 2 câu khác. Kiểm tra audio mẫu và tiến độ offline. Điện thoại hiện 7 câu, desktop vẫn hiện 5.
- [ ] Vẫn offline, đóng rồi mở lại app. Điện thoại giữ 7 câu và các event chờ gửi. Ở hồ sơ cục bộ riêng, xác nhận gói đã tải vẫn luyện được khi chưa đăng nhập.
- [ ] Bật lại mạng, đưa app lên foreground và chờ đồng bộ. Đồng bộ desktop và xác nhận cả hai máy đều có cùng 7 mã câu, không trùng và không mất. Đối chiếu các UUID của event hoàn thành với dữ liệu Supabase của tài khoản QA.
- [ ] Gửi lại cùng event sau khi mô phỏng mất kết nối trước ACK hoặc kích hoạt thêm một vòng sync. Xác nhận mỗi UUID chỉ có một bản ghi và tiến độ vẫn là 7 trên hai thiết bị.

## Cổng 3 — Unit test `getDayPlan`

- [ ] Chạy unit test ở ngày **1, 30, 31, 90, 91, 135, 136 và 180**. Đối chiếu chủ đề, vòng, giai đoạn và cấu hình tầng với curriculum. Dùng fixture cố định cho `userStats` và `userProfile`, rồi xác nhận cùng đầu vào cho cùng kết quả.
- [ ] Lưu lệnh test, số ca đạt và log. Chạy thêm lint, typecheck, build và Playwright theo quy trình chung của master prompt.

## Cổng 4 — Screenshot QA và duyệt điện thoại

- [ ] Chụp Playwright ở **390 × 844** và **1280 × 800**, mỗi kích thước đủ light và dark. Bao phủ Hôm nay, Luyện, Reflex, Tiến bộ, Cài đặt và màn nói, kèm các trạng thái P1 phù hợp như rỗng, đang tải, đang nghe, đang xử lý và offline.
- [ ] Rà căn lề, tương phản, dấu tiếng Việt, chữ bị cắt, nút mic vùng ngón cái, focus bàn phím và vùng chạm tối thiểu 44 px. Kiểm tra reduced motion. Đính kèm ảnh trong báo cáo P1.
- [ ] Chủ dự án mở bản P1 trên **điện thoại thật** và duyệt giao diện. Ghi ngày duyệt, thiết bị và các điểm cần chỉnh nếu có.

## Phạm vi P1 cần đối chiếu trước khi báo cáo

- [ ] PWA cài được, sáu màn chính dùng dữ liệu thật và có đường vào bài. Cấu hình feature flags đúng phạm vi P1.
- [ ] Có 20 câu thật có audio. Mở thử audio của từng câu và ghi nguồn, trạng thái duyệt. Chỉ tính câu đã duyệt vào số lượng nghiệm thu.
- [ ] Onboarding lưu thời lượng, ba sở thích, vai trò và kết quả placement `K`. Đăng nhập để đồng bộ là tùy chọn.

| Cổng | Trạng thái ban đầu | Bằng chứng cần đính kèm |
| --- | --- | --- |
| Mic và latency | Chờ xác minh | Số đo hai thiết bị, bản ghi mẫu |
| Offline và đồng bộ | Chờ xác minh | Tiến độ 5 → 7, UUID event, kết quả retry |
| `getDayPlan` | Chờ xác minh | Log unit test |
| Screenshot và duyệt điện thoại | Chờ xác minh | Ảnh Playwright, xác nhận của chủ dự án |
