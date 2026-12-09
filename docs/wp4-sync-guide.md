# Hướng dẫn cài đặt đồng bộ Supabase (WP4)

## 1. Tạo bảng và RLS

Chạy file SQL sau trong Supabase SQL Editor:

```
supabase/migrations/001_events_rls.sql
```

## 2. Cấu hình biến môi trường

Thêm vào `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

## 3. Hạn mức Supabase Free (xác minh tại thời điểm làm)

| Giới hạn | Con số gói Free |
|---|---|
| Dung lượng cơ sở dữ liệu | 500 MB |
| Số hàng tối đa (events) | ~5 triệu hàng (dựa trên 500 MB / ~100 bytes/hàng) |
| Ghi đồng thời | Không giới hạn nghiêm ngặt cho free tier |
| Kích thước mỗi sự kiện | Khuyên dùng dưới 10 KB (payload JSON) |

Nếu số sự kiện quá lớn, hệ thống sẽ nén/gộp bằng `snapshotType = "account_data_changed"` định kỳ nhưng không xóa lịch sử thô.

## 4. Cách hoạt động

- **Đăng nhập lần đầu**: Hỏi "Gộp dữ liệu khách trên máy này vào tài khoản Google?" (mặc định Có).
- **Thiết bị mới**: Kéo toàn bộ lịch sử/tiến độ về local, dựng lại bằng replay sự kiện.
- **Đăng xuất**: Dữ liệu khách và tài khoản tách rõ trên IndexedDB.
- **Mất mạng**: Học bình thường (local-first), đồng bộ bù khi online lại qua outbox hàng đợi.
- **Không đồng bộ**: Audio Blob (chỉ lưu máy này). Transcript và chỉ số thì đồng bộ.

## 5. Bảo mật

- RLS chặt: mỗi người chỉ đọc/ghi `events` của chính mình (`auth.uid() = user_id`).
- Idempotent theo UUID: không ghi trùng khi hai tab/thiết bị.
- Phân giải xung đột bằng replay sự kiện (không "người sau thắng") – nếu nội dung sự kiện cùng UUID khác nhau, báo lỗi.

## 6. Chưa xác nhận (cần chủ dự án tự kiểm)

- Đăng nhập Google thật trên URL Vercel thật.
- Đồng bộ thật giữa 2 trình duyệt/thiết bị.
