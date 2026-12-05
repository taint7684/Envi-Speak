# Báo cáo P4 — Picture Talk

Mở **Luyện → Picture Talk**, chọn một trong 16 bộ ảnh. Chọn Tả, Kể, Ý kiến hoặc Giải thích, rồi ghi và nghe lại. Chế độ 4/3/2 có ba lượt và chọn nhịp G1–G3 hoặc G4–G5. Nhập số từ và số dừng tự quan sát để xem WPM ước tính, hoặc mở bài mẫu và checklist ở cuối màn.

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| 16 bộ, bốn mức và hai nhóm thời lượng | Đạt kiểm thử UI | Playwright 390×844 và 1280×800, light/dark trong `docs/screenshots/p4-*` |
| Đủ ba lượt ghi và chuyển giao ảnh mới | Chờ test thiết bị thật | Có nút thử bộ ảnh khác, chưa đo buổi học với người dùng |
| AI-off | Triển khai | Nội dung, timer, user count và bản ghi chạy tại trình duyệt |
| Build và lint | Đạt | Production build, lint và 22 unit test |

Ảnh chụp nghiệm thu P4 dùng placeholder PNG. App hiện dùng 16 ảnh thật trên Pexels, mỗi ảnh có tên tác giả và liên kết tới trang nguồn. Số từ và số lần dừng nhập thủ công. Vision tự phân tích ảnh chưa được xác minh. Push failed do auth ở P2, giữ commit local.

Hồi quy ở P6 lưu ba lượt 4/3/2 với mic giả lập và xác nhận ba thanh WPM xuất hiện.
