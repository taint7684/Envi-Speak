# Báo cáo P1 — Nền tảng và dữ liệu Reflex

Trên máy local, đặt cả 10 tệp `batch*_from_pdf.json` trong `public/data/`, rồi mở app. Bộ câu tự tải và được giữ trong IndexedDB. Mở **Luyện → Reflex**, kiểm tra thấy 856 câu và bấm **Bắt đầu** trên một câu. Khi thiếu dữ liệu local, Reflex hiển thị trạng thái tải chưa thành công và cho thử lại.

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Build và TypeScript | Đạt | `npm.cmd run build`, production build thành công trên Windows |
| Unit test và lint | Đạt | 18 test trên 4 suite, lint exit 0 |
| Nhập 856 câu và mở màn nói | Đạt | Playwright Chromium trên localhost, nhập cả 10 tệp ở bốn cấu hình |
| Screenshot Reflex | Đạt trong phạm vi màn Reflex | [390 sáng](screenshots/p1-reflex-390-light.png), [390 tối](screenshots/p1-reflex-390-dark.png), [1280 sáng](screenshots/p1-reflex-1280-light.png), [1280 tối](screenshots/p1-reflex-1280-dark.png). Ảnh dùng câu mock để chia sẻ công khai. |
| Luồng 5 → 7 với Supabase trực tiếp | Chờ xác minh | Suite kiểm tra merge chạy cục bộ |
| Mic, onset thực tế và duyệt trên điện thoại | Chờ test thiết bị thật | Playwright dùng viewport giả lập |
| 20 câu có audio tĩnh | Chờ xác minh | Nút nghe dùng Web Speech của trình duyệt |

Sửa kiểu dữ liệu câu, ánh xạ `round2Focus` từ chủ đề, thêm Suspense cho route động và nâng phiên bản Dexie để lưu catalog. Dữ liệu nhập giữ nguyên câu gốc. Câu thô ở các lô sau dùng chủ đề theo mục PDF và cue tập lại sau khi nghe. Cả PDF lẫn JSON riêng tư được Git ignore và không phải đầu vào của bản build.

| Tính năng | AI-off |
| --- | --- |
| Reflex | Đọc bộ câu cục bộ, nghe TTS hệ thống, ghi âm và nghe lại |
| Tiến độ | Đọc event cục bộ, đồng bộ tài khoản tùy chọn |

Bản triển khai kỹ thuật đủ để tiếp tục P2. Các cổng thiết bị, audio tĩnh và Supabase trực tiếp ở trạng thái chờ xác minh.
