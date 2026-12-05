# Quy trình nội dung Speaking

Áp dụng mục 6 và 11 của [master prompt](MASTER_PROMPT.md). P2 nghiệm thu 100 câu và 10 pack. P4 có ít nhất 16 bộ ảnh, P5 có 12 bài Shadowing thật, P7 hoàn tất các tổng số dưới đây.

| Tập dữ liệu | Đơn vị và sản phẩm |
| --- | --- |
| 1.000 câu Reflex | Nhập nguyên văn 856 câu từ PDF theo ngoại lệ đã duyệt, bổ sung 144 câu gốc ở P7. Tổ chức thành 100 pack × 10 câu, gắn chủ đề, tầng, vòng. Phân bổ tham chiếu khoảng 600 đời sống, 300 IT/BA, 100 Conversation Repair & Connectors. Mỗi pack có Reference dạng đối thoại 4–8 lượt, 3–5 câu mẫu hoặc bài nói 60–90 giây, kèm Guide tiếng Việt gồm nội dung, cách dùng và mẹo. |
| 52 bộ Picture Talk | 13 chủ đề × 4 ảnh, mỗi ảnh là một bộ. Mỗi bộ có 15–20 chunks, câu hỏi 3 tầng, 3 câu mở chuyện và một bài mẫu cho mỗi mức Tả, Kể, Ý kiến, Giải thích. Lấy ảnh có quyền sử dụng và attribution hoặc ảnh người học tải lên cho phiên cá nhân. |
| 60 bài Shadowing | Kịch bản gốc 6–10 câu theo chủ đề tuần, A2–B1 ở G1–G3 và B1–B2 từ G4. Mỗi bài có audio TTS tĩnh để luyện offline. Audio companion dùng văn bản gốc của app. |

## Nguồn chính của 1.000 câu Reflex

[1000 Cụm từ thông dụng.pdf](references/1000%20C%E1%BB%A5m%20t%E1%BB%AB%20th%C3%B4ng%20d%E1%BB%A5ng.pdf) là nguồn chính cho ngân hàng Reflex. Tài liệu ghi sưu tầm bởi Phan Ngọc Lợi. **Ngoại lệ được chủ dự án duyệt:** giữ nguyên văn từng mục tiếng Anh của PDF trong `en`. Chủ dự án xác nhận chịu trách nhiệm về bản quyền. Giữ cả cách viết, chữ hoa/thường và dấu câu. Sao chép nghĩa tiếng Việt vào `vi_hint` khi PDF có bản dịch. Tạo riêng cue tiếng Anh, slot luyện tập và metadata. Cue phải cho người học một tình huống để nói tiếng Anh, kể cả khi câu nguồn có từ “translate”.

Trích văn bản theo thứ tự trang, bỏ qua bìa, mục lục và tiêu đề chạy khi đếm mục học. Tách từng cặp Anh–Việt. Nếu bố cục PDF ngắt một mục qua nhiều dòng, nối các dòng trình bày sau khi đối chiếu với trang hiển thị. Ghi `source.file`, `source.page` và `source.line`. Dòng nguồn là số dòng văn bản không rỗng trên trang sau khi trích bằng PyMuPDF, đếm từ 1 gồm cả tiêu đề chạy. Tên mục giúp tra cứu trong trình đọc PDF.

Kiểm kê số mục thực tế và báo các mục trùng hoặc cần rà soát trước khi phân bổ. Nếu một câu cần nhiều tình huống luyện, thêm ngữ cảnh qua cue hoặc slot. Nếu nguồn thiếu mục theo chủ đề, báo số lượng thiếu. Tên PDF không xác nhận số mục đủ điều kiện nghiệm thu.

**Nguồn PDF cung cấp 856 câu. 144 câu còn lại sẽ được sinh thêm bằng AI ở Phase 7 (P7) để đủ 1000, tuân thủ đúng chủ đề.** Sinh câu gốc theo các chủ đề còn thiếu, đối chiếu với 856 câu PDF để tránh trùng và áp dụng cùng validator, kiểm audio và quy trình duyệt. Chỉ các câu `approved` được tính vào tổng nghiệm thu.

Batch 1 thử nghiệm (`public/data/batch1_from_pdf.json` trên máy local) gồm đúng 20 mục đầu tiên theo thứ tự PDF, trong hai pack 10 câu. Đây là phần thử của lô Reflex đầu tiên, ở trạng thái `draft` và chờ audio, validator đầy đủ và duyệt nội dung. Toàn bộ mười tệp `public/data/batch*_from_pdf.json` nằm ngoài Git. Bản chạy local tự tải và lưu chúng trong IndexedDB. Chỉ triển khai bản công khai từ Git checkout sạch để tài liệu nguồn không được phục vụ như tài nguyên web.

## Chạy script và duyệt theo lô

1. Lập manifest với ID ổn định cho lô, pack, bài và asset. Ghi phiên bản schema, prompt, danh sách từ, model, chủ đề, tầng, vòng và các ID mong đợi. Lô Reflex chuẩn gồm 100 câu trong 10 pack. Ảnh và Shadowing chia lô theo chủ đề và mốc phase; duyệt lô đầu trước khi sinh tiếp.
2. Script đọc manifest, kiểm tra đầu ra đã có và chỉ xử lý ID còn thiếu hoặc bản nháp được yêu cầu sinh lại. Cố định ID và tên asset theo nội dung hoặc phiên bản. Chạy lại sau timeout tiếp tục mục thiếu. Khi cùng phiên bản và đầu vào, giữ item đã lưu. Ghi file tạm rồi đổi tên sau khi parse hợp lệ để lần chạy sau nhận được file hoàn chỉnh.
3. Nhập cặp Anh–Việt từ PDF vào `en` và `vi_hint` của JSON nháp. Nếu dùng Gemini/Groq free qua AI Router, chỉ tạo trường bổ trợ như cue và slot. Script đối chiếu các trường nguồn với PDF sau khi nhập. Với Picture Talk, chuẩn bị ảnh có nguồn rõ rồi sinh học liệu từ ảnh, giữ metadata quyền sử dụng. Với Reflex và Shadowing, sinh audio TTS sau khi văn bản qua kiểm tra nội dung, nghe thử và dùng lại asset hợp lệ nếu nội dung/giọng không đổi.
4. Chạy validator trên lô mới và đối chiếu với ngân hàng hiện có. Ghi lỗi theo ID, trường, quy tắc, phiên bản và model. Chỉ đưa mục qua đủ kiểm tra sang `auto_checked`. Nếu sửa nội dung hoặc đổi audio thì đưa phiên bản sửa về `draft` để kiểm tra lại. Giữ phiên bản đã duyệt cho đến khi bản thay thế được duyệt.
5. Đưa mẫu 10% của lô cho chủ dự án rà thủ công, trải trên chủ đề, tầng và loại nội dung trong lô. Với 100 câu, đưa 10 câu cùng Reference/Guide liên quan. Ghi quyết định duyệt và phạm vi ID được duyệt. Chỉ tính `approved` vào tổng số và chỉ mở lô tiếp theo sau khi lô đầu được duyệt.

## Trạng thái review

| Trạng thái | Điều kiện |
| --- | --- |
| `draft` | Mới sinh, đang sửa hoặc còn mục chưa qua kiểm tra. |
| `auto_checked` | Schema, validator nội dung và asset bắt buộc đã qua kiểm tra; chờ quyết định của chủ dự án. |
| `approved` | Chủ dự án đã duyệt phiên bản thuộc phạm vi lô; được tính vào số lượng nghiệm thu. |

## Validator

**Ngoại lệ giao tiếp.** 856 câu PDF là bộ câu luyện phản xạ nguyên văn. Validator kiểm tra số lượng, mã trùng, nội dung trùng và ký tự hỏng, đồng thời miễn đối chiếu danh sách 3.000 từ cho nhóm này. Nội dung AI, Picture Talk, Shadowing, Mission và Reading vẫn được kiểm từ vựng.

- **Schema và liên kết.** Validate từng loại JSON và trường bắt buộc. Kiểm tra ID duy nhất, pack đúng 10 câu, các tham chiếu tồn tại, số lượng chunk và bài mẫu của bộ ảnh, 6–10 câu cho mỗi bài Shadowing.
- **Từ vựng.** Khóa phiên bản danh sách 3.000 từ đã kiểm quyền sử dụng. Chuẩn hóa chữ hoa, dấu câu và dạng từ theo cùng quy tắc. Tính tỷ lệ số lượt từ ngoài danh sách chia cho số lượt từ tiếng Anh thuộc phạm vi kiểm tra. Tách tên riêng và thuật ngữ IT whitelist khỏi phép tính, báo riêng số lượng. Kiểm tra ngưỡng ≤ 5% trên dữ liệu tiếng Anh dùng khi học và báo chi tiết theo mục và tổng lô. Cue, câu hỏi và nội dung đang luyện chỉ dùng tiếng Anh. Giữ `vi_hint` cho nút phao và Guide tiếng Việt ở phần hướng dẫn.
- **Độ dài.** L1 trả lời hoặc mô tả 1–3 câu, L2 kể/so sánh 30–60 giây, L3 trình bày ý kiến, lý do và ví dụ trong lượt khoảng 1–2 phút trở lên. Khi nội dung gắn giai đoạn, đối chiếu thêm thời lượng G1–G5 theo mục 4. Áp kiểm tra phù hợp theo loại, ví dụ kiểm lượt hội thoại hoặc độ dài bài mẫu thay vì buộc một câu Reflex bằng cả lượt nói.
- **Trùng và nguồn.** Kiểm dấu vết PDF của từng câu Reflex và so sánh chính xác `en`, `vi_hint` với mục nguồn. So khớp bản chuẩn hóa riêng để phát hiện mục trùng trong lô và ngân hàng. Báo mục gần trùng để rà thủ công, giữ nguyên văn bản PDF đã nhập. Ghi credit PDF, ảnh, audio và danh sách từ.
- **LLM-as-judge.** Dùng model có ID khác model sinh. Judge kiểm ngữ pháp, độ tự nhiên và mức phù hợp với cue/tầng, trả kết quả có cấu trúc theo ID. Thiếu kết quả hoặc kết quả không hợp lệ giữ mục ở `draft`. Judge hỗ trợ kiểm tra, trạng thái duyệt do chủ dự án quyết định.
- **Audio.** Kiểm tra câu Reflex và Shadowing có tham chiếu audio tĩnh, file đọc được, có thời lượng dương và phát được trong bài tải offline. Nghe mẫu để đối chiếu văn bản, giọng và nhịp. Ghi nhãn giọng tổng hợp là TTS.

Báo cáo mỗi lô ghi tổng theo trạng thái, ID thiếu hoặc trùng, thống kê từ ngoài danh sách, kết quả judge, tình trạng audio và phạm vi duyệt.
