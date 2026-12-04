# Design system EnVi Speak

Đặc tả triển khai từ [mục 9 của master prompt](MASTER_PROMPT.md#9-uiux--luật-cứng-ưu-tiên-cao-nhất-áp-dụng-mọi-phase). Mục 9 quy định vai trò màu, lưới, chuyển động và vùng chạm. Các mã hex, cỡ chữ và kích thước mic dưới đây là thông số đề xuất để triển khai thống nhất.

## Token màu

Khai báo CSS variables rồi ánh xạ vào Tailwind theo tên ngữ nghĩa. Theo giao diện hệ thống mặc định và cho phép đổi chế độ trong Cài đặt.

| Token | Light | Dark | Vai trò |
| --- | --- | --- | --- |
| `--bg` | `#FAF8F5` | `#161819` | Nền trung tính ấm / xám sẫm |
| `--surface` | `#FFFFFF` | `#222627` | Thẻ và bảng nổi |
| `--text` | `#202525` | `#F4F6F5` | Câu luyện và nội dung chính |
| `--text-muted` | `#505B58` | `#BCC7C3` | Hướng dẫn phụ |
| `--border` | `#D8DFDC` | `#46514F` | Viền trang trí |
| `--primary` | `#0F766E` | `#5EEAD4` | Hành động chính và nút mic |
| `--on-primary` | `#FFFFFF` | `#092624` | Chữ và icon trên nền teal |
| `--positive-bg` / `--positive-text` | `#EAF7EF` / `#166534` | `#163728` / `#A7F3C1` | Xanh lá cho phản hồi khích lệ |
| `--notice-bg` / `--notice-text` | `#FFF4CC` / `#713F12` | `#3C2D15` / `#FDE68A` | Vàng cho gợi ý, offline và trạng thái cần chú ý |
| `--focus` | `#0F766E` | `#5EEAD4` | Vòng focus, cách phần tử 3 px |

Bảng màu giao diện dùng teal, xanh lá, vàng và tông trung tính. Trạng thái luôn có chữ hoặc icon đi kèm. Kiểm tra WCAG 2.2 AA ở cả hai theme, với tương phản tối thiểu 4,5:1 cho chữ thường và 3:1 cho chữ lớn, đường viền điều khiển cần nhận biết và dấu focus. Dùng token focus hoặc viền đạt tương phản khi người dùng cần nhìn thấy ranh giới điều khiển.

## Chữ và bố cục

- Dùng **Inter** làm font chính với glyph tiếng Việt, rồi fallback `system-ui, "Segoe UI", sans-serif`. Khi self-host, đóng gói subset Latin và Vietnamese để dùng sau khi tải app. Kiểm tra dấu ở “Tiến bộ”, “Đang xử lý” và “Mở cài đặt mic”.
- Chữ nội dung **16 px / 24 px**, nhãn điều khiển **16 px / 24 px**, chữ phụ **14 px / 20 px**. Câu tiếng Anh là phần chữ lớn nhất trong màn luyện, **32 px / 40 px** trên mobile và **40 px / 48 px** trên desktop. Cho xuống dòng tự nhiên và chừa chỗ cho dấu.
- Dùng lưới **4/8 px**, gutter mobile **16 px**, khoảng giữa nhóm **24 px**, bo góc thẻ **20 px** và bóng nhẹ. Dùng một bộ icon nét đồng nhất. Bố cục mobile-first co giãn trên desktop, thông tin phụ mở theo nhu cầu.
- Điều hướng đáy gồm **Hôm nay · Luyện · Tiến bộ**. Đặt **Cài đặt** trong menu. Chừa safe area cho thanh đáy và cụm điều khiển mic.

## Mic và trạng thái tương tác

- Nút mic tròn **72 × 72 CSS px** trên mobile, icon **28 × 28 px**, đặt gần đáy màn luyện trong vùng ngón cái. Các điều khiển phụ có vùng chạm tối thiểu **44 × 44 CSS px** theo chuẩn dự án.
- Trạng thái mic gồm sẵn sàng, đang nghe với sóng âm theo giọng và đang xử lý. Dùng nhãn truy cập được và thông báo thay đổi trạng thái qua `aria-live`; sóng âm trang trí ẩn khỏi trình đọc màn hình. Space/Enter thao tác khi nút có focus. Dùng haptic nhẹ trên thiết bị hỗ trợ.
- Chuyển động **150–250 ms** cho phản hồi tương tác, vòng tiến trình và xác nhận hoàn thành. Với `prefers-reduced-motion`, dùng chỉ báo tĩnh cho nhịp mic và sóng âm. Phản hồi chạm dưới **100 ms**, giữ kích thước vùng hiển thị khi tải để tránh dịch bố cục.
- Thiết kế trạng thái rỗng, skeleton, đang nói, đang phân tích, offline, AI chậm và đường quay lại bài tập khi tác vụ gián đoạn. Dùng prefetch cho màn kế tiếp khi phù hợp và kiểm tra trải nghiệm mở từ PWA đã cài.
- Chụp Playwright ở **390 × 844** và **1280 × 800** cho light và dark. Rà căn lề, tương phản, chữ bị cắt và trạng thái chính, rồi duyệt trên điện thoại thật.
