# Báo cáo triển khai AI Speaking A2 → B1 → B2

Bản này triển khai [MASTER PROMPT 3](MASTER_PROMPT_3.md) trong AI Speaking và các màn hình lưu, ôn, đánh giá liên quan. Ứng dụng giữ chế độ khách, mạng bắt buộc, lưu cục bộ trước và AI mặc định tắt. Danh mục 1.000 câu Reflex vẫn qua kiểm tra SHA-256.

| Pha | Kết quả triển khai |
| --- | --- |
| A | Một ô transcript sửa trực tiếp. Sau khi tải model, ưu tiên Whisper trên máy, rồi Groq nếu bật AI, nhận dạng trình duyệt và nhập tay. Ghi âm vẫn được giữ khi bước chép lời gặp sự cố. API kiểm phiên Supabase và UUID chủ sở hữu trước khi nhận dữ liệu, giới hạn nội dung và dùng RPC đếm lượt dùng chung. |
| B | Một lượt gửi để nhận góp ý, nút hỏi thêm chủ động, dán JSON, Tự đối chiếu, so lần nói lại, Sổ tay ghi điểm lặp lại và gợi ý ôn 1/3/7 ngày. Tiến bộ đọc event ngay khi hoàn thành buổi. |
| C | 30 đề Monologue và 50 tình huống cho 5 tác vụ BA/IT. Có checklist tự xác nhận và ghi nhận thời lượng, từ nối, WPM ước tính. |
| D | Phiên Fluency tích đủ 10 phút qua các đoạn ≤60 giây. Kiểm từng onset, số lần dừng và số từ Việt tự rà. Nghe từng đoạn và chép trên máy sau phiên. |
| E | Hồ sơ B2 hiển thị bằng chứng theo từng cổng. Free Talk có bộ đếm hành vi phiên tương tác. Độ dễ hiểu có bản ghi, checklist tải xuống và nơi lưu kết quả người nghe. |
| F | Có [.env.example](../.env.example), [SQL ngân sách](ai_budget_schema.sql) và [hướng dẫn cấu hình/kiểm tay](AI_SPEAKING_DEPLOYMENT.md). |

## Xác nhận 5 cổng trên ứng dụng

1. **Monologue:** Một bài 2–3 phút có ý kiến, ít nhất hai lý do, ví dụ, từ nối và kết luận. Người học tự xác nhận sau khi nghe lại.
2. **Interaction:** Một phiên 15–20 phút có đủ hỏi lại, xác nhận ý và nói vòng bằng tiếng Anh. Các hành vi do người học đánh dấu.
3. **Workplace BA/IT:** Một bài 90–120 giây cho mỗi tác vụ, có đủ khung và tự xác nhận. Cổng hoàn tất khi có bằng chứng xác nhận 5/5 tác vụ.
4. **Fluency:** Phiên đủ 600 giây, mọi onset đo được đều ≤2 giây, tối đa hai lần dừng trên ba giây và số từ tiếng Việt tự rà bằng 0.
5. **Intelligibility:** Người nghe thật xác nhận nắm đúng ý chính ngay lần đầu và ghi từ cần nghe lại, hoặc ghi “Không có”. IPA và gợi ý âm cuối dùng để hướng dẫn nghe lại.

Trạng thái hồ sơ phản ánh các lần xác nhận thực tế trong app. WPM, onset và số lần dừng là ước tính. Bản ghi âm ở thiết bị đã thu. Chứng cứ học và nhận xét được đồng bộ theo hồ sơ nếu đã cấu hình Google.

## Phạm vi xác minh

- `npm run lint`, `npx tsc --noEmit` và `npm run build` đạt. `npm test` đạt 55/55, bao gồm khóa danh mục Reflex.
- Chạy SQL hai lần trên PostgreSQL cục bộ để xác nhận có thể chạy lại. Role `authenticated` không đọc được bảng hoặc gọi RPC. Role server bị chặn ở lượt thứ 16 cùng IP và lượt thứ 101 của cùng chủ sở hữu trong cửa sổ tương ứng.
- Đã khởi tạo mô hình Whisper thật trên Chromium desktop trong khoảng 15 giây. Với mẫu âm thanh công khai, tắt SpeechRecognition và chạy Luyện thường, bản chép xuất hiện sau khoảng 6,8 giây tính từ khi bấm Dừng trong lần thử. Thời gian trên máy khác có thể thay đổi. [Nguồn mẫu âm thanh](https://huggingface.co/Xenova/whisper-tiny.en)
- Chưa đo micro vật lý, Brave/Edge/Safari iPhone thật, echo, rút tai nghe, đổi mic, cuộc gọi đến, tốc độ/độ chính xác trên điện thoại hoặc buổi tương tác và nghe hiểu với người thật.
- Chưa áp dụng SQL lên Supabase production, chưa kiểm tài khoản chủ sở hữu gọi Groq thật trên bản Vercel, chưa chạy đồng bộ Google thật trên hai thiết bị bằng bản này. Đã kiểm quyền khách trên route local và mô phỏng các trạng thái API trong Playwright.
