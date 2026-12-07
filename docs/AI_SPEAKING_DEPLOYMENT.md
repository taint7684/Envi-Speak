# Chạy AI Speaking theo MASTER PROMPT 3

Mở `/ai-speaking` trên URL HTTPS đã deploy. Ở **Luyện thường**, khách có thể tải mô hình Whisper trong trình duyệt một lần rồi ghi âm, nghe lại, sửa bản chép và tự đối chiếu. Lần tải đầu cần mạng và dung lượng lưu trữ. Audio và tác vụ nhận dạng chạy trên thiết bị khi dùng Whisper trên máy. Trình duyệt có thể xóa cache khi thiếu dung lượng. [Mô hình Xenova/whisper-tiny.en](https://huggingface.co/Xenova/whisper-tiny.en)

## Bật AI server cho chủ dự án

1. Cấu hình Google OAuth và các biến Supabase công khai theo [hướng dẫn Google và triển khai web](GOOGLE_SYNC_DEPLOYMENT.md).
2. Trong Supabase, mở **SQL Editor → New query**, dán nội dung [ai_budget_schema.sql](ai_budget_schema.sql) và **Run**. SQL có thể chạy lại và tạo bộ đếm chung cho các instance server.
3. Đăng nhập một lần bằng tài khoản Google của chủ dự án. Vào **Authentication → Users** trên Supabase, sao chép UUID của tài khoản này.
4. Trong **Vercel → Project → Settings → Environment Variables**, đặt `ENVI_AI_USER_ID` bằng UUID và `SUPABASE_AI_SECRET_KEY` bằng khóa server của đúng project Supabase. Chỉ đặt hai biến ở môi trường cần bật AI, tuyệt đối giữ chúng ở server.
5. Thêm `GROQ_API_KEY` cho chép lời dự phòng và góp ý. Có thể thêm `GEMINI_API_KEY` và `OPENROUTER_API_KEY` để dự phòng góp ý. Dùng project/provider ở gói miễn phí. Redeploy Production để dùng biến mới.
6. Mở **AI Speaking** trên URL Production, đăng nhập đúng tài khoản và chọn **Luyện với AI**. Sau khi nói, nghe lại và soát transcript, tích **Tôi đã soát bản chép** rồi bấm **Nhận góp ý**. Thử lại với cửa sổ khách để xác nhận có thể luyện trên máy và server từ chối AI cloud.

## Hạn mức đã đối chiếu

- Vercel Functions giới hạn request/response ở **4,5 MB**. Hobby với Fluid Compute có thời gian tối đa **300 giây**, còn cấu hình mặc định cũ có giới hạn khác. Route đặt trần **25 giây**. Ứng dụng gửi PCM mono 16 kHz theo đoạn tối đa **40 giây** và giới hạn request multipart **1,55 MB**. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)
- Ngân sách nội bộ là **100 lượt/ngày UTC theo chủ dự án** và **15 lượt/phút theo IP**. Đây là cấu hình trong SQL. Một lượt dùng Groq STT được tính riêng cho mỗi đoạn.
- Groq có hạn mức theo model và tổ chức. Xem đúng hạn mức trong console và thông tin trả về của request. [Groq rate limits](https://console.groq.com/docs/rate-limits)
- Gemini tính theo project và model. Kiểm tra hạn mức đang hoạt động trong AI Studio. [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)
- OpenRouter có giới hạn riêng cho model miễn phí. Kiểm tra mục Free variants và hạn mức khóa đang dùng trong dashboard. [OpenRouter limits](https://openrouter.ai/docs/api/reference/limits)

## Luồng kiểm tay trên máy tính

Tại chủ đề làm quen A2, đọc **“Hi, my name is Minh. I am work as a business analyst. I usually help my team understand what customers need.”**. Kiểm audio, bản chép giữ được ý, sửa transcript nếu cần, tích xác nhận rồi bấm nhận góp ý. Bản góp ý nên ưu tiên **“I am work” → “I work”**, giải thích tiếng Việt ngắn và giữ nguyên ý. Nói lại câu đã sửa, lưu vào Sổ tay, hoàn thành 5 câu rồi mở Tiến bộ. Ở lần kiểm với khách, chạy Tự đối chiếu hoặc dán JSON AI ngoài để kiểm luồng dự phòng.

Trên Brave, Edge và Safari iPhone thật, kiểm quyền mic, ghi/dừng/nghe lại, transcript trong và sau Dừng, tải model và thời gian xử lý, thiếu khóa Groq, 429/timeout, đổi mic, rút tai nghe, chuyển tab, cuộc gọi đến và đăng nhập/đồng bộ Google giữa hai trình duyệt. Bản ghi âm vẫn nằm trên thiết bị đã thu.
