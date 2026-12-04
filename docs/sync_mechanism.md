# Đồng bộ local-first của EnVi Speak

Đặc tả cho P1–P2, dựa trên [master prompt](MASTER_PROMPT.md) và [schema Supabase](database_schema.sql). Người học có thể mở app, tải gói nội dung khi có mạng và luyện ngay. Đăng nhập để bật đồng bộ là bước tùy chọn.

## Dữ liệu trên thiết bị

- Service worker cache app, gói câu và audio mẫu đã tải. IndexedDB (Dexie) lưu event, hàng đợi gửi (`outbox`), con trỏ pull và trạng thái học đọc nhanh. Phân vùng dữ liệu theo hồ sơ cục bộ hoặc tài khoản Supabase.
- Mỗi hành động đã hoàn tất tạo một event bất biến gồm `id` UUID, `device_id` UUID ổn định theo bản cài đặt, `ts` UTC, `type` và `payload` có phiên bản. Ví dụ `review_rated` chứa `v`, `sentence_id` và `rating` từ 1 đến 4. `id` được cấp một lần khi ghi hành động và giữ nguyên khi gửi lại.
- Trong cùng transaction Dexie, ghi event và outbox, rồi cập nhật trạng thái học cục bộ. Chỉ xác nhận đã lưu sau khi transaction commit. Bản ghi âm riêng tư lưu riêng trên thiết bị. Event chỉ giữ mã tham chiếu hoặc số đo cần đồng bộ. Nếu sau này bật upload audio, dùng luồng riêng tới bucket private.
- Khi bật đồng bộ cho hồ sơ đã học offline, cho người học xác nhận tài khoản đích rồi nhập event cục bộ vào phân vùng của tài khoản với nguyên UUID. Khi đăng xuất hoặc đổi tài khoản, dừng worker cũ và giữ riêng hàng đợi còn chờ.

## Push và pull

1. Chạy khi mở app, quay lại foreground, nhận tín hiệu có mạng hoặc người học yêu cầu đồng bộ. Đồng bộ nền chỉ là tối ưu bổ sung vì trình duyệt có thể đóng băng tab. Mỗi thiết bị điều phối một vòng sync cho mỗi tài khoản. Khi mất mạng hoặc lỗi tạm thời, giữ outbox và retry theo exponential backoff có jitter.
2. **Push theo lô nhỏ.** Dùng phiên Supabase của người học để RPC hoặc API thực thi dưới vai trò `authenticated`. Kiểm tra kiểu event, phiên bản và payload. Mỗi transaction push chỉ phục vụ một tài khoản. Cơ sở dữ liệu gán `user_id = auth.uid()` và `sync_seq`. Insert dùng `ON CONFLICT (user_id, id) DO NOTHING`. Sau insert, đọc event đã tồn tại và so nội dung bất biến. Trùng UUID và trùng nội dung là ACK hợp lệ. Cùng UUID nhưng khác nội dung là xung đột dữ liệu cần ghi nhận riêng. Chỉ gỡ outbox sau ACK của transaction đã commit. Nếu app mất kết nối trước ACK, lần gửi lại dùng nguyên UUID.
3. **Pull theo con trỏ.** Bắt đầu từ 0 khi đồng bộ tài khoản lần đầu. Lấy các event có `sync_seq > cursor`, sắp `sync_seq ASC` và giới hạn kích thước trang. RLS chỉ trả event của tài khoản hiện tại. Server trả số thứ tự dạng chuỗi thập phân để JavaScript giữ chính xác giá trị Postgres `bigint`. Con trỏ có thể nhảy số do rollback, bản ghi trùng hoặc event của tài khoản khác. Trigger trong schema khóa theo tài khoản trước khi cấp số, giữ khóa đến commit để pull không bỏ qua giao dịch đang ghi của cùng tài khoản.
4. **Merge trong một transaction Dexie.** Dedupe theo UUID trong phân vùng tài khoản, giữ cả event vừa pull và event cục bộ chưa push. Cập nhật trạng thái học và chỉ ghi con trỏ mới sau khi đã xử lý cả trang. Lỗi giữa trang giữ con trỏ cũ để đọc lại. Event thuộc phiên bản chưa hỗ trợ cần được giữ để xử lý khi app cập nhật. Tiến trang chỉ khi event đã được lưu bền vững và có thể replay sau đó.
5. **Xử lý lỗi theo nhóm.** Phiên hết hạn thì thử refresh, sau đó tạm dừng sync nếu cần đăng nhập lại. Event sai schema hoặc xung đột UUID vẫn được giữ với trạng thái cần xử lý. Tách event lỗi khỏi lô đang retry để các event hợp lệ tiếp tục được đồng bộ.

Push ACK chỉ xác nhận bản ghi đã lưu. Con trỏ chỉ tiến bằng pull để thiết bị vẫn nhận được event của thiết bị khác nằm trước event vừa push.

## Replay và FSRS

Replay theo `(ts, device_id, id)` tăng dần. `id` phá hòa nếu một thiết bị tạo hai event cùng timestamp. Dùng thứ tự UUID chuẩn hóa thống nhất trên mọi thiết bị. `sync_seq` chỉ dùng cho truyền dữ liệu. Lịch ôn dùng thời điểm học `ts` và kết quả đánh giá của từng lượt, với cùng phiên bản `ts-fsrs` và tham số trên mọi máy. Tắt fuzz hoặc dùng seed cố định theo event. Event đến muộn có thể đứng trước các lượt đã xử lý, vì vậy dựng lại thẻ bị ảnh hưởng từ đầu hoặc từ checkpoint đứng trước event đó.

`events` là nguồn chuẩn. `cards` và `review_logs` là dữ liệu được dựng lại và không tham gia merge lịch ôn. Nếu cần lưu các bảng này trên server, một worker chiếu dữ liệu từ event đã commit và cập nhật theo lô trong một transaction, với khóa theo tài khoản để tránh worker ghi lùi. Các thiết bị dùng `sentence_id` làm định danh nghiệp vụ của thẻ và dùng cùng UUID xác định từ `sentence_id` trong phạm vi tài khoản. `review_logs.event_id` duy nhất theo chủ sở hữu nên cùng một lượt chỉ xuất hiện một lần. Với `settings` cần đồng bộ, dùng event thay đổi từng trường và replay theo cùng thứ tự. Lựa chọn AI giữ mặc định tắt cho hồ sơ mới.

## Ví dụ trên điện thoại và ca kiểm tra

| Tình huống | Kết quả cần thấy |
| --- | --- |
| Desktop học 5 câu khác nhau, điện thoại pull cùng tài khoản | Hai máy hiển thị 5 câu đã học. |
| Bật chế độ máy bay, học thêm 2 câu khác, đóng rồi mở lại app | Điện thoại vẫn hiển thị 7 câu và giữ 2 event chờ gửi. |
| Bật mạng, mở lại app để push, rồi đồng bộ desktop | Cả hai hiển thị 7 câu, mỗi hành động được tính một lần. |
| Mất mạng sau khi server commit nhưng trước ACK, rồi gửi lại | Server giữ một hàng cho mỗi UUID, lịch ôn không tăng thêm lượt. |
| Hai máy ôn cùng câu, event offline cũ đến sau | Cả hai lần ôn xuất hiện và hai máy tính cùng lịch FSRS. |
| Hai lần push cùng tài khoản đua nhau, có pull xen giữa | Pull phân trang lấy đủ event đã commit sau khi thử lại. |
| Đăng xuất khi còn event chờ rồi đăng nhập tài khoản khác | Tài khoản mới không nhận nội dung hoặc outbox của tài khoản cũ. |
