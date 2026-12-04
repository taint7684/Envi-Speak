# AI Router của EnVi Speak

Đặc tả P3 theo [master prompt](MASTER_PROMPT.md), [cấu hình AI](../config/ai.json) và [báo cáo P0](P0_REPORT.md). Mặc định là **Luyện thường**. Khi người học bật AI, app gửi yêu cầu qua API route phía server. Router đọc model và ngân sách từ cấu hình, còn API key nằm trong biến môi trường phía server. Dùng model free đã cấu hình và lưu lại kết quả kiểm tra P3 trước khi bật provider trong môi trường triển khai.

## Luồng một lượt hội thoại

1. Lưu tiến độ và bản ghi cục bộ trước khi gọi AI. Xác định `turn_id` ổn định cho lượt đã hoàn thành. Khi đang offline hoặc AI tắt, dùng kịch bản Luyện thường. API cũng kiểm tra chế độ AI trước khi gọi bất kỳ provider nào.
2. Router kiểm tra dữ liệu đầu vào, ngân sách và kết quả cache. Khử trùng request đang chạy theo tài khoản và `turn_id`. Cache theo phạm vi tài khoản hoặc phiên, đầu vào chuẩn hóa, tác vụ, phiên bản prompt và schema. Chỉ cache đáp án đã qua kiểm tra, có TTL và tránh lưu audio thô.
3. Thử **Groq → Gemini → OpenRouter**. Một provider có thể bị bỏ qua nếu circuit đang mở, đã hết ngân sách hoặc chưa sẵn sàng theo cấu hình. OpenRouter chỉ được xét sau khi cả Groq và Gemini đều không trả được kết quả hợp lệ cho lượt đó. Ollama chỉ dành cho môi trường dev.
4. Kiểm tra đáp án đủ nội dung trước khi ghi nhận vào lịch sử hội thoại. Với tác vụ JSON, parse và validate theo schema. Có thể sửa lỗi định dạng một lần trong ngân sách còn lại. Sau đó fallback nếu vẫn sai. Nếu dùng streaming, dữ liệu đang nhận chỉ là bản tạm. Adapter OpenRouter kiểm tra cả lỗi trong JSON hoặc sự kiện SSE khi HTTP trả 200. Bỏ bản tạm khi stream lỗi trước khi chuyển provider, rồi chốt tối đa một đáp án cho `turn_id`. [OpenRouter Error Handling](https://openrouter.ai/docs/api_reference/errors-and-debugging).
5. Khi chuỗi đã hết hoặc lượt chạm mốc 8 giây, hủy phần gọi còn chờ và trả trạng thái để app hiển thị **“AI đang chậm — chuyển Luyện thường?”**. Giữ tiến độ và bản ghi. Khi người học chuyển chế độ hoặc rời lượt, hủy request hiện tại và bỏ phản hồi đến muộn.

Hội thoại dùng thứ tự trên. Tác vụ chấm rubric theo master prompt ưu tiên Gemini → Groq → OpenRouter. Vision dùng Gemini rồi chuyển sang bộ ảnh có sẵn. STT dùng Groq Whisper rồi Web Speech API khi tính năng AI đang bật và môi trường hỗ trợ. Khi AI tắt, các luồng luyện dùng tài nguyên sẵn có, nghe lại bản ghi, kịch bản rẽ nhánh hoặc tự so với câu mẫu và checklist.

## 429, timeout và lỗi provider

| Tín hiệu | Xử lý trong lượt | Xử lý giữa các lượt |
| --- | --- | --- |
| HTTP 429 | Chuyển ngay sang provider kế tiếp còn đủ thời gian. | Tôn trọng `Retry-After` hợp lệ nếu có. Khi thiếu header, dùng exponential backoff có jitter. Nếu xác định đã hết quota ngày, đóng provider đến mốc reset được cấu hình hoặc provider báo. |
| Timeout hoặc HTTP 504 | Hủy I/O bằng `AbortController`, bỏ dữ liệu tạm và thử provider kế tiếp trong thời gian còn lại. | Ghi nhận timeout vào circuit breaker. |
| HTTP 503, 5xx khác hoặc lỗi kết nối tới provider | Thử provider kế tiếp. Khi client mất kết nối, hủy chuỗi và giữ dữ liệu cục bộ. | Áp dụng cooldown có backoff và jitter cho lỗi tạm thời lặp lại. |
| HTTP 401/403 hoặc model cấu hình không tồn tại | Bỏ provider đó và tiếp tục nếu còn ứng viên. | Báo lỗi cấu hình phía server. Khôi phục sau khi cấu hình được sửa và kiểm tra lại. |
| Đầu vào sai hoặc vi phạm giới hạn của tác vụ | Trả trạng thái phù hợp cho app hoặc sang Luyện thường. | Các lỗi đầu vào và thao tác hủy của người học không tính vào circuit breaker. |

Tính deadline từ đầu lượt, bao gồm thời gian chờ stream, parse và sửa JSON. Mỗi lần gọi lấy mức nhỏ hơn giữa timeout provider trong cấu hình và thời gian còn lại sau khi dành ngân sách cho các provider kế tiếp. Hội thoại thử tối đa một lần gọi chính cho mỗi provider. Với tác vụ nền có thể retry hữu hạn theo backoff nếu deadline cho phép. Tắt retry ngầm của SDK hoặc tính số lần retry đó vào cùng ngân sách. [Groq Rate Limits](https://console.groq.com/docs/rate-limits), [Gemini API Troubleshooting](https://ai.google.dev/gemini-api/docs/troubleshooting), [OpenRouter Error Handling](https://openrouter.ai/docs/api/reference/errors-and-debugging).

## Circuit breaker, ngân sách và kiểm tra

- Theo dõi theo provider và model. Ở trạng thái closed, cho phép gọi. Khi lỗi tạm thời vượt ngưỡng cấu hình hoặc đang cooldown do 429, chuyển open. Sau cooldown, cho một request half-open làm health check. Thành công thì đóng circuit, lỗi thì mở lại. Chia sẻ trạng thái giữa các instance server để tránh nhiều request thăm dò cùng lúc.
- Dành trước suất gọi bằng bộ đếm nguyên tử theo provider, cửa sổ quota và ngân sách ngày của app. Mỗi lần thử và lần sửa JSON qua provider đều cần kiểm tra suất. Với lỗi timeout khi chưa biết provider đã xử lý hay chưa, giữ phần ngân sách đã dành đến khi có căn cứ đối soát. Hết ngân sách free thì dùng Luyện thường.
- Ghi log mã request, provider thực tế đã dùng, model, số lần thử, độ trễ, mã lỗi, lý do fallback và trạng thái circuit. Giữ key, prompt, transcript và audio ngoài log. Khi tắt AI, chặn cả request nền và probe phát sinh từ phiên người học.
- P0 có kết quả probe cho Groq và OpenRouter. Gemini từng trả 503 rồi timeout và quota vẫn chờ xác minh. Khi triển khai P3, mở Google AI Studio, chọn đúng project, xem **Rate limits**, rồi chạy lại probe của dự án với cấu hình Gemini. Kết quả cần ghi là response hợp lệ, độ trễ đo được và hạn mức hiển thị của project.

| Ca cần chạy ở P3 | Kết quả mong đợi |
| --- | --- |
| Groq trả 429 kèm `Retry-After`, Gemini thành công | Gemini trả lời trong lượt hiện tại. Lượt kế tiếp bỏ qua Groq trong cooldown. |
| Groq timeout, Gemini 503, OpenRouter thành công | Hai lần lỗi được ghi log. OpenRouter trả đúng một đáp án cho lượt. |
| Provider trả JSON sai hoặc stream đứt | Chỉ một đáp án hợp lệ được ghi. Bản tạm không còn trong lịch sử. |
| `AI_FORCE_FAIL=1` hoặc tất cả provider quá chậm | Hiện lựa chọn Luyện thường trong ngân sách 8 giây, giữ bản ghi và tiến độ. |
| Mất mạng giữa lượt hoặc tắt AI khi đang stream | Request bị hủy hoặc phản hồi muộn bị bỏ qua. Các lượt sau tiếp tục ở Luyện thường và không tạo request AI. |
