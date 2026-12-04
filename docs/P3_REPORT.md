# Báo cáo P3 — Hội thoại

Mở **Luyện → Hội thoại**. Chọn Free Talk, Coach hoặc Mission. **Luyện thường** mặc định, người học chọn ý định để tiếp tục kịch bản. Kịch bản Mission phản hồi bằng biến cố. Lượt ghi đã lưu được giữ khi AI chậm hoặc lỗi.

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| AI-off và Mission rẽ nhánh | Kiểm tra Playwright | Luồng mặc định, biến cố, kết phiên và theo dõi request `/api/conversation` |
| Router | Kiểm tra unit | Groq 429, Gemini 503, OpenRouter trả lời; hủy lượt không gọi provider |
| Mic, Free Talk 5 phút và Coach 5 lượt | Chờ test thiết bị thật | Chưa nghiệm thu phiên với người học |
| STT/LLM thực tế | Chờ xác minh | Groq Whisper và router server-side đã tích hợp, chưa gọi provider trực tiếp trong đợt này |

AI bật gửi lượt ghi tới Groq Whisper sau khi lưu cục bộ. Router lấy model từ `config/ai.json`; lỗi timeout, 429 và 5xx có đường fallback. Phát câu trả lời bằng Web Speech TTS. Bản này dùng phản hồi theo lượt hoàn chỉnh. Streaming token/audio và xác minh ngân sách chia sẻ giữa nhiều instance còn chờ. Quota runtime hiện là bộ đếm theo tiến trình.

Để bật AI, cấu hình Supabase, đăng nhập bằng tài khoản học, lấy UUID tài khoản từ Supabase Auth và đặt `ENVI_AI_USER_ID` trên server. Thêm key provider đã được xác minh vào biến môi trường server. Dùng `AI_FORCE_FAIL=1` để xác minh đường quay lại Luyện thường.

Push failed do auth ở P2. Commit P3 được giữ local theo chỉ đạo.

Hồi quy ở P6 ghi và lưu một lượt với mic giả lập khi AI tắt. Playwright ghi nhận 0 request tới API hội thoại.
