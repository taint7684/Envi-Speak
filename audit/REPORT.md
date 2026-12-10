# Kiểm tra giao diện EnVi Speak

## Kết quả theo giai đoạn

| Giai đoạn | Đã thực hiện | Mục còn mở |
| --- | --- | --- |
| 0 · Khảo sát | Đối chiếu ảnh người dùng gửi với CSS và cấu trúc route. Ghi nguyên nhân từng lỗi ưu tiên trong [UI_AUDIT.md](UI_AUDIT.md). | Bộ ảnh trước thay đổi trong workspace chưa đầy đủ. |
| 1 · Design system | Dùng lại Button, Select, Card và Progress hiện có. Sửa kích thước ô xác nhận, nhãn bản chép và vùng chọn giọng. | Còn các thành phần dùng chung và rà soát contrast, tooltip, kích cỡ chữ trên toàn app. |
| 2 · App shell | Chỉ bù chiều rộng sidebar một lần. Nội dung căn trong khung 1200 px. Header 56 px. Sidebar 240/72 px và điều hướng đáy dưới 1024 px. | Còn menu tài khoản, chọn trình độ chung và bộ điều khiển theme ba trạng thái. |
| 3 · Từng trang | AI Speaking giữ một tiến độ, bỏ lệnh lặp. Đọc bỏ văn bản trùng, nối đúng khoảng trắng. Bỏ tiêu đề trùng và cột rỗng ở các trang dùng chung khung. Phát âm giữ một lệnh nghe mẫu. | Còn phần tổ chức lại chat, Shadowing, bài Ngữ pháp, Tiến bộ, Cài đặt, Hướng dẫn và các tương tác chi tiết theo đặc tả. |
| 4 · Kiểm thử | Playwright đo kích thước thật của từng trang và lưu ảnh kể cả khi phát hiện tràn. Đã kiểm trang Đọc hiển thị đúng `I wanted to leave home on time.` tại 768 px và chiều rộng trang bằng viewport. | Cần nghiệm thu đầy đủ ảnh hai theme, axe, Lighthouse, thao tác bằng bàn phím và các luồng ghi âm, đồng bộ, xuất dữ liệu trên bản cuối. |

Chromium đã kiểm chiều rộng của 9 trang học ở 390, 768, 1366 và 1920 px theo mẫu kiểm nhanh. Trang Đọc ban đầu còn tràn 44 px ở 768 px và đạt sau khi vùng chọn giọng được sửa. Kiểm nhanh không thay cho ma trận hai theme.

Production build đạt, Vitest 55/55. Lint không có lỗi và có cảnh báo. Chưa có kết quả nghiệm thu toàn bộ Playwright, axe hoặc Lighthouse cho bản này.

Các tình huống cần xác định thêm được ghi trong [QUESTIONS.md](QUESTIONS.md).

## Kiểm tra khung nhìn khi bắt đầu luyện

AI Speaking đưa câu hỏi, mic, bản chép và hành động chính vào vùng nhìn đầu tiên. Cấu hình bài và ghi chú mở khi cần. Playwright xác nhận luồng Luyện thường ở 1366×768 và 1920×1080 hiển thị trọn các thành phần này tại `scrollY = 0`, sau đó hiển thị **Câu tiếp theo** trong cùng khung khi người học bấm **Tự đối chiếu**. Ca thứ ba xác nhận trang Đọc chỉ có một bài đọc và giữ đúng khoảng trắng ở 768 px.

Chromium đo thêm 14 trang ở 390×844, 768×1024, 1366×768 và 1920×1080, đổi sáng/tối trên DOM đã tải. Cả 112 phép đo đều có `scrollWidth ≤ innerWidth`. Phép đo này kiểm độ rộng, chưa xác nhận độ tương phản hoặc khả năng thao tác của từng trang.

Bộ kiểm tập trung đạt 9/9 ca Playwright, gồm khung nhìn, Reading, ghi âm với Whisper mô phỏng, dự phòng khi AI gặp sự cố và mở bài đánh giá B2. Sidebar trên desktop có vùng điều hướng cuộn riêng để phần Cài đặt nằm trong khung.
