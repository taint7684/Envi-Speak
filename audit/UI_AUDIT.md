# Khảo sát giao diện EnVi Speak

Mốc khảo sát là ảnh Vercel do người dùng gửi và mã ở commit `01e8607`. Dự án dùng Next.js App Router, React, CSS toàn cục và các thành phần trong `src/components/ui`.

| Trang | Lỗi quan sát | Mức | Nguyên nhân trong code | Cách sửa |
| --- | --- | --- | --- | --- |
| Shell | Thanh cuộn ngang, cột phải bị cắt | P0 | `.main-column` và `.main-content` cùng bù sidebar. Vùng nội dung còn có `width: 100%`. | Chỉ bù ở cột chính. Giới hạn vùng nội dung và cho phép co trong flex/grid. |
| Đọc | Mất khoảng trắng, chấm đôi, văn bản lặp | P0 | Mỗi từ render thành span liền nhau. Player render lại cùng nội dung và thêm dấu chấm giữa các đoạn. | Hiển thị văn bản qua player một lần, nối đoạn bằng khoảng trắng. |
| AI Speaking | Ô xác nhận tách khỏi nhãn, nút và tiến độ lặp | P0/P1 | Checkbox nhận kích thước từ style form chung. Cả hai cột tự render tiến độ, shell thêm stepper. | Căn ô xác nhận bằng flex, chỉ giữ một tiến độ, bỏ nhóm lệnh trùng. |
| Free Talk, Flashcard, Ngữ pháp, Đọc, Tiến bộ, Sổ tay | Tiêu đề lặp, nửa phải trống | P1 | Tiêu đề ở shell lẫn nội dung. Grid giữ cột thứ hai kể cả khi không có nội dung. | Một tiêu đề trong shell và grid một cột khi phù hợp. |
| Phát âm | Hai nút nghe và badge nội bộ | P1 | Nút nghe nằm trong thẻ bài và footer. Badge hiển thị trạng thái biên tập. | Giữ nút nghe trong thẻ, footer chuyển bài. |

17 ảnh desktop mang tên các route khác nhau ở commit làm mốc có cùng SHA-256. Chúng không đủ làm bằng chứng riêng cho từng route. Kết quả đo mới dùng URL của từng route và lưu cả ảnh khi assertion thất bại.
