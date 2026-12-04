# Roadmap nghiệm thu P2–P8

Theo mục 12 và 13 của [master prompt](MASTER_PROMPT.md). AI1 triển khai từng phase sau khi phase trước được duyệt. Mỗi phase làm lát dọc từ UI đến dữ liệu, test và báo cáo rồi dừng chờ duyệt.

## P2 — Reflex, FSRS và Hôm nay cá nhân hóa

**AI1 code:** vòng Reflex nghe → nhại → phản ứng tình huống → Juggle → dùng cho đời thật → vào lịch FSRS. Thêm sáu dạng bài hỏi–đáp, phản ứng tình huống, nói tiếp, nói cách khác, nói vòng, nghe–kể lại. Kết nối tự chấm và onset latency với ts-fsrs, audio nhiều giọng, Voice Diary và Sentence Builder. Màn Hôm nay có một nút Bắt đầu, ưu tiên phiên dở → ôn đến hạn → khối kế tiếp. Ghi XP/streak theo thời gian nói. Nạp 100 câu `approved` trong 10 pack có Reference và Guide.

**Cổng nghiệm thu**

- [ ] Buổi 10′ và 30′ chạy trọn khi AI tắt. Dùng dữ liệu thật, audio phát được và có lịch ôn sau đánh giá.
- [ ] Kiểm đủ metrics của lượt luyện, có onset từ cue-end tới VAD. Tiến độ buổi, XP và streak khớp dữ liệu của phiên.
- [ ] Trong lượt nói, câu kích thích và nội dung luyện dùng tiếng Anh. Gợi ý tiếng Việt chỉ xuất hiện khi bấm phao.

## P3 — Hội thoại thường và AI

**AI1 code:** kịch bản rẽ nhánh có biến cố; công tắc Luyện thường/Luyện với AI; Free Talk, Coach retry-blind và Mission. Triển khai AI Router server-side, fallback, đo talk ratio, tóm tắt ba ý, STT/TTS streaming và đo độ trễ. Dùng [AI Router](ai_router.md) và [system prompts](ai_system_prompts.md).

**Cổng nghiệm thu**

- [ ] Free Talk 5 phút có talk ratio đo từ audio, mục tiêu người học nói ≥ 70%, lượt AI ≤ 25 từ và có tổng kết ba ý cuối phiên.
- [ ] Hoàn thành Coach 5 câu. Mỗi lượt phản hồi tối đa ba ý sau khi nói và có thể nói lại khi câu mẫu đang ẩn.
- [ ] Hoàn thành một Mission có mục tiêu và biến cố; đường Luyện thường rẽ nhánh hoạt động.
- [ ] Bật `AI_FORCE_FAIL=1`, giả lập 429 và timeout, kiểm tra fallback rồi học tiếp qua Luyện thường với tiến độ và bản ghi còn nguyên. Tắt AI và xác nhận 0 request AI bằng log mạng.

## P4 — Picture Talk

**AI1 code:** thư viện ít nhất 16 bộ ảnh; chọn theo chủ đề tuần và tầng. Làm bốn mức Tả, Kể, Ý kiến và Giải thích/Dạy lại, chip 5W và câu câu giờ tiếng Anh khi im hơn ba giây, bài 4/3/2, ảnh mới kiểm tra chuyển giao, bài mẫu và checklist AI-off. Khi bật AI, hỗ trợ Vision cho ảnh người học và phản hồi ba ý sau lượt.

**Cổng nghiệm thu**

- [ ] Hoàn thành bốn mức trên cùng một ảnh. Hoàn thành 4/3/2 với 90/60/45 giây ở G1–G3 hoặc 120/90/60 giây ở G4–G5. Biểu đồ có WPM và số lần dừng của cả ba lượt khi có số đo.
- [ ] Người học nói được với một ảnh mới chưa từng thấy. Toàn bộ luồng Picture Talk vẫn chạy với bài mẫu và checklist khi AI tắt.

## P5 — Shadowing, YouTube và Retell

**AI1 code:** nhận link, kiểm tra embed trước khi lưu và hỗ trợ transcript/mốc thời gian do người học cung cấp. Làm player IFrame, loop A–B, tốc độ 0.75/0.9/1.0, ghi và nghe so giọng, đánh dấu câu khó đưa vào Reflex. Tích hợp 12 bài audio companion thật để học offline, khởi động khẩu hình, ba nấc Shadowing và Retell.

**Cổng nghiệm thu**

- [ ] Một vòng đủ nhại đồng thời, nhại trễ 1–2 từ và nghe rồi retell; Retell có ba mức một cụm, một ý và cả đoạn.
- [ ] Video không embed hoặc lỗi mở dẫn ngay tới audio companion. Gói đã tải phát được offline. Với video không có transcript do người dùng nhập, vẫn luyện được theo tai.
- [ ] Loop A–B, ghi âm và phát so giọng chạy trên điện thoại thật. Retell dùng bài mẫu/checklist khi AI tắt.

## P6 — Mirror, Real-World, đánh giá và nhắc nhở

**AI1 code:** Mirror ghi bốn đoạn 60 giây, ba câu cố định và một câu của tuần, lưu bản ghi riêng tư và phát so tuần 1 với hiện tại. Làm Real-World theo thang tiếp xúc G1–G5, chuẩn bị ba câu mở đầu và ba câu cứu nguy, ghi cảm xúc trước/sau và điểm vướng. Hoàn thiện lộ trình 180 ngày theo ngày học thực tế, các mốc baseline/30/60/90/135/180, nhắc PWA push một lần/ngày và dashboard North Star.

**Cổng nghiệm thu**

- [ ] Before/After phát được ghi âm tuần 1 và tuần hiện tại, kèm WPM, dừng, latency và `vi_segments` khi có số đo.
- [ ] Chạy đánh giá theo mốc với ba câu ghi âm, chỉ số khách quan và checklist can-do khi AI-off. Với AI bật có rubric CEFR speaking theo mục 6.5. Kết quả so với bản thân, nêu điểm mạnh và một kỹ năng ưu tiên.
- [ ] Nhận được push PWA trên thiết bị hỗ trợ đã cấp quyền. Dashboard hiển thị phút nói tuần, giờ tích lũy, latency theo tầng, WPM tự do, lượt nói liên tục, số lần nói với người thật và xu hướng `vi_segments`/`lifeline_used`.

## P7 — Hoàn tất nội dung Speaking

**AI1 code:** script lô và validator theo [quy trình nội dung](content_pipeline.md), nạp bộ nội dung đã duyệt và kiểm tra `getDayPlan` lấy được bài theo tuần/tầng. Hoàn thiện 1.000 câu trong 100 pack có Reference và Guide, 52 bộ ảnh, 60 Shadowing và 60 Mission. Duyệt từng lô với chủ dự án.

**Cổng nghiệm thu**

- [ ] Báo cáo validator đếm đủ bốn tổng số trên, chỉ tính bản `approved`. Các gói, audio và liên kết mở được. Tỷ lệ từ ngoài 3.000 ≤ 5% theo quy tắc ngoại lệ của master prompt.
- [ ] Chạy kiểm tra ngày 1–180, mỗi ngày có bài hợp lệ theo chương trình và có đường luyện AI-off.

## P8 — Reading và nghiệm thu tổng

**AI1 code:** luồng một bài đọc mỗi ngày, 90 bài dài 150–300 từ, ba mức, đa dạng chủ đề, chỉ dùng từ thuộc danh sách 3.000. Mỗi bài có 3–5 câu hỏi hiểu bài, ghi âm tóm tắt miệng ba ý và đưa hai chunk vào Reflex. Tích hợp vào bản Speaking đã ổn định.

**Cổng nghiệm thu**

- [ ] Đủ 90 bài hoàn chỉnh theo độ dài, số câu hỏi và từ vựng. Chạy được luồng đọc → hiểu → ghi tóm tắt → thêm hai chunk vào Reflex.
- [ ] Toàn bộ Speaking chạy lại được. Hồi quy UI, AI-off và sync đạt, gồm luồng học offline rồi đồng bộ khi mở mạng trở lại.

## Bằng chứng chung cho từng phase

Chạy lint, typecheck, unit test scheduler/metrics/XP/`getDayPlan`/sync merge, build và Playwright. Test desktop và điện thoại thật, ghi rõ môi trường thật hoặc giả lập. Chạy các ca mất mạng, từ chối mic, chuyển tab, 429/timeout, video không embed và thiếu nội dung ở phase có luồng tương ứng. Chụp 390×844 và 1280×800 ở light/dark, rà trạng thái chính và lấy duyệt giao diện điện thoại.

Báo cáo gồm thao tác người học và screenshot, bảng cổng với trạng thái và bằng chứng, thay đổi kỹ thuật, số nội dung thật/mock, các test đã chạy, bảng tương đương AI-off, hướng dẫn thao tác tay và các mục chờ xác minh. Kết thúc mỗi phase P2–P7 theo mẫu mục 13 để chờ duyệt phase kế. P8 kết thúc bằng báo cáo nghiệm thu tổng.
