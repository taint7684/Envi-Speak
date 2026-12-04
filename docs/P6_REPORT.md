# Báo cáo P6 — Mirror, Real-World và North Star

Mở **Tiến bộ** để xem phút nói, giờ tích lũy, onset, WPM khi có dữ liệu, lượt nói liên tục, lượt nói với người thật, phao và XP. Mở **Mirror, Real-World và đánh giá** để ghi đoạn, so sánh tuần 1 với tuần hiện tại, lưu phản ánh sau một nhiệm vụ hoặc tự đánh giá ở các mốc.

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Mirror so sánh hai tuần | Kiểm tra Playwright | Hai bản ghi dùng mic giả lập, lịch sử tuần học fixture |
| North Star và Real-World | Đạt kiểm thử | Unit test ranh giới 03:00 giờ Việt Nam, tổng hợp metrics. Playwright lưu nhiệm vụ và thấy bộ đếm tăng. |
| Đánh giá AI-off tại các mốc | Đạt kiểm tra giao diện | Baseline, 30, 60, 90, 135, 180. Ba lượt ghi và checklist can-do. |
| Screenshot | Đạt kiểm tra giao diện | [390 sáng](screenshots/p6-390-light.png), [390 tối](screenshots/p6-390-dark.png), [1280 sáng](screenshots/p6-1280-light.png), [1280 tối](screenshots/p6-1280-dark.png). |
| Build, lint và unit test | Đạt | Production build, lint và 26 unit test trên 9 suite. API cron trả 401 cho request chưa có secret. |
| Mic, đánh giá với người học và nghe so sánh trên máy thật | Chờ test thiết bị thật | Playwright dùng mobile viewport |
| Push PWA hằng ngày | Chờ xác minh triển khai | Đã thêm đăng ký theo tài khoản, cron hằng ngày và thông báo Service Worker. Chưa gửi push thật. |
| CEFR AI | Chờ triển khai | Bản này có mốc và đánh giá can-do chạy AI-off |

North Star phân biệt dữ liệu chưa đo và giá trị bằng 0. RMS dùng để ước tính thời lượng giọng, không phải điểm phát âm. WPM hội thoại cần kết quả STT. Ngày học tiến khi ngày trước đó đủ tối thiểu ba phút nói đã đo, giữ nguyên khi nghỉ. Cách diễn giải này dùng cùng mốc với streak. Streak freeze chưa triển khai. Bản ghi Mirror lưu trong IndexedDB nên so sánh các bản ghi hiện có trên cùng hồ sơ và thiết bị.

Git push P1 thành công. Push failed do auth ở P2. Các commit P2–P6 được giữ local để push sau.

## Bật nhắc luyện trên bản triển khai

1. Mở Supabase → SQL Editor → New query. Dán [p6_reminder_subscriptions.sql](p6_reminder_subscriptions.sql), bấm Run. Kết quả kiểm tra là `rowsecurity = true`.
2. Từ thư mục repo, chạy `npx web-push generate-vapid-keys`. Vào Vercel → Environment Variables → Production, lưu public key vào `NEXT_PUBLIC_VAPID_KEY`, private key vào `VAPID_PRIVATE_KEY`, và địa chỉ liên hệ dạng `mailto:...` vào `VAPID_SUBJECT`. Lưu Supabase secret key ở `SUPABASE_REMINDER_SECRET_KEY` và một chuỗi bí mật ngẫu nhiên ở `CRON_SECRET`. Chỉ public key có prefix `NEXT_PUBLIC_`.
3. Deploy production, mở app qua HTTPS và đăng nhập. Vào **Cài đặt → Bật nhắc luyện**, cho quyền thông báo. Trong Vercel → Cron Jobs, kiểm tra có `/api/reminders`, sau đó kiểm delivery và thao tác tắt trên trình duyệt hỗ trợ. Lịch chọn khoảng 20:00 giờ Việt Nam. Vercel Hobby có thể chạy trong khung giờ đã đặt. [Vercel Cron Jobs](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing).
