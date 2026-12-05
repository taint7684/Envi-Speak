# EnVi Speak — Hoàn thiện bản laptop và desktop

## Phạm vi và cách học

Bản này áp dụng [FINAL MASTER PROMPT](FINAL_MASTER_PROMPT.md) cho một người tự học cuối A2–đầu B1, khoảng 2.000–2.500 từ. Ưu tiên nói trong tình huống đời sống và công việc IT/BA. Reading giữ luồng hiện có từ P8. Kiểm thử đợt này ưu tiên laptop/desktop ở 1280×800 và 1440×900 theo yêu cầu của chủ dự án.

Mở app, chọn trực tiếp một tính năng ngay trên thanh điều hướng. Ở **AI Speaking**, chọn chủ đề, tầng và câu. Bấm mic, nói trước rồi nghe lại và lưu lượt. Có thể chỉnh bản chép hoặc nhập ý chính. Khi AI bật, bấm **Nhận góp ý** để nhận câu giữ đúng ý, một điểm dễ nhớ và cách nói tự nhiên hơn. **Lưu để ôn** lưu ghi chú và bản chép theo câu trong Dexie. Trên desktop, bài nói và ghi chú nằm ở hai cột cạnh nhau.

## Đối chiếu chức năng

| Tính năng             | Hiện trạng                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI Speaking           | 30 chủ đề × 3 tầng × 5 câu = 450 câu hỏi, có gợi ý, khung câu, cụm và nghĩa Việt. Mặc định tầng Cơ bản A2–B2. Tình huống IT/BA có cập nhật tiến độ, làm rõ yêu cầu, trình diễn, bất đồng và giải thích hệ thống cho người ngoài ngành.                                                                                                                                        |
| Reflex                | Lọc chủ đề, tìm tình huống hoặc cụm, lọc đến hạn, xáo trộn và hiện đáp án theo yêu cầu. Giữ vòng luyện và FSRS. Mở phao chỉ ghi sự kiện quan sát, không hạ mức đánh giá ôn.                                                                                                                                                                                                   |
| Talk Picture          | 52 bộ ảnh, bốn mức từ tả đến giải thích, gợi ý theo tầng, bài 4/3/2 và lời dẫn qua ba lượt. Gợi ý tiếng Việt mở theo yêu cầu. WPM dùng số từ tự đếm.                                                                                                                                                                                                                          |
| Free Talk AI          | Chọn tầng, giảm một tầng khi hai trong ba lượt gần đây ngắn để giữ nhịp nói. Phản hồi tối đa 25 từ, kết thúc bằng câu hỏi, sửa sau lượt nếu người học chọn chế độ phù hợp. Khi AI chậm, bị giới hạn hoặc không dùng được, quay về Luyện thường và giữ bản ghi đã lưu.                                                                                                         |
| Shadowing             | Giữ 60 bài audio, tốc độ, loop A–B, ba nấc, Retell và fallback từ YouTube sang bài có sẵn. Khi mất mạng, dừng audio/video cùng lượt thu.                                                                                                                                                                                                                                      |
| Phát âm               | 10 bài về âm cuối, cụm phụ âm, khẩu hình, trọng âm từ/câu. Phát mẫu bằng giọng tổng hợp, thu và tự nghe lại.                                                                                                                                                                                                                                                                  |
| Flashcards và Reading | 856 cặp giao tiếp PDF trên bản có dữ liệu riêng tư, 300 thẻ NGSL, FSRS. Flashcards vẫn gợi nghĩa Việt ở mặt trước, ẩn khi đang ghi. Giữ 90 bài Reading và đưa hai cụm sau bài tóm tắt về Reflex.                                                                                                                                                                              |
| Chỉ học khi online    | Probe `/api/connection` xác minh đến được ứng dụng. Khóa điều khiển khi probe thất bại hoặc trình duyệt báo offline, dừng phát/thu và giữ trang đang học. Chu kỳ kiểm tra 5 giây. Bản ghi có tiếng bị ngắt được lưu nháp trong Dexie ở trình ghi dùng chung và Flashcards. Service Worker xóa cache bài học cũ, giữ thông báo, và trả trang báo mất mạng khi tải lại offline. |

## Can-do và dữ liệu

- Trong **Tiến bộ**, mục **Mục tiêu luyện nói B2 trong app** ghi bốn đích tự theo dõi: nói 2–3 phút có ý kiến, lý do và ví dụ; trò chuyện 15–20 phút với người thật; xử lý các tình huống họp IT/BA; vào lời trong 2 giây với câu quen, ít ngừng trên 3 giây và tối đa một phao mỗi 10 phút nói. Các mốc phục vụ tự học, chứng chỉ B2 cần đánh giá riêng.
- Giờ nói dựa trên phần có tiếng do VAD đo. Bảng tiến bộ ghi độ trễ sau cue, lượt nói liên tục, lần khựng trên 3 giây ở lượt có đo và tần suất mở phao khi tuần có tối thiểu 10 phút nói. WPM và đoạn tiếng Việt từ STT được ghi là **ước tính**.
- Danh sách 3.000 từ dựa trên NGSL theo CC BY-SA 4.0 như [báo cáo nguồn](FINAL_REPORT.md#thay-đổi-kỹ-thuật-và-nguồn-dữ-liệu). Validator kiểm 450 câu, khung câu và cụm tiếng Anh. Whitelist IT được khai báo riêng, giới hạn 5% mỗi mục. 856 câu PDF giữ ngoại lệ giao tiếp đã duyệt.
- 450 câu AI Speaking và 10 bài Phát âm là học liệu **chờ duyệt**, chưa tính vào số `approved`. PDF và 10 batch riêng tư nằm ngoài Git.

## AI-off và nghiệm thu trực tiếp

| Luồng                                                         | Cách tiếp tục khi AI tắt                                                                                                                                                                                              |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI Speaking                                                   | 450 câu có sẵn, ghi âm, nghe lại, tự đối chiếu, lưu ghi chú. Bản chép trên máy dùng Web Speech khi trình duyệt có gói tiếng Anh nhận dạng cục bộ. Khi thiếu hỗ trợ có thể nhập ý hoặc dùng đọc chính tả của thiết bị. |
| Free Talk và Mission                                          | Câu hỏi và nhánh có sẵn. Khi mất mạng, phiên tạm khóa. Khi có mạng lại có thể tiếp tục Luyện thường.                                                                                                                  |
| Reflex, Picture Talk, Phát âm, Shadowing, Reading, Flashcards | Giữ đường luyện không cần provider AI, với điều kiện ứng dụng có kết nối.                                                                                                                                             |

Để thử bằng laptop/desktop, chạy `npm run dev` rồi mở `http://localhost:3000`. Vào **Phát âm**, chọn bài, bấm **Nghe mẫu**, **Bật mic**, cho trình duyệt quyền mic, nói một câu và nghe lại. Sau đó mở **AI Speaking → Công việc và học tập (IT/BA)**, luyện một câu và tải lại để mở ghi chú đã lưu. Muốn thử AI bằng tài khoản chủ dự án, dùng biến môi trường trong `.env.example` và [hướng dẫn deploy](deployment_guide.md). Bản này không thu phí người học. Khả năng phục vụ của provider phụ thuộc hạn mức tài khoản và thời điểm sử dụng.

**Git:** URL `origin` cục bộ đã đổi sang HTTPS sạch. Token cũ đã xuất hiện trong đầu ra kiểm tra trước đó. Thu hồi ở GitHub → Settings → Developer settings → Personal access tokens, rồi dùng Git Credential Manager để đăng nhập lại. Thay đổi đợt này đang ở workspace, chờ xác minh thu hồi trước khi commit/push.

## Kết quả kiểm thử laptop/desktop

| Kiểm tra                             | Kết quả                                                                                                                                                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lint, TypeScript và production build | Đạt trên Windows. Production build sinh 25 trang.                                                                                                                                                                              |
| Vitest                               | 26 test đạt. Kiểm các nhóm scheduler, replay, curriculum, sync merge, speech metrics và AI router.                                                                                                                             |
| Playwright Chromium                  | 13 test đạt. Có ca ghi bằng tín hiệu mic giả lập, khóa bài khi mất mạng hoặc khi endpoint trả 503, mở lại đúng câu, giữ bản ghi qua reload, lưu ghi chú, Flashcards/FSRS, Reading, Shadowing, Mission AI-off và 52 ảnh Pexels. |
| Service Worker trên production local | Đạt. Chromium xác minh cache bài cũ bị xóa, tải lại khi mất mạng trả trang chờ kết nối (503) và bài mở lại khi có mạng.                                                                                                        |
| Validator                            | Đạt cho cả bộ local đủ 1.000 câu Reflex và bộ công khai 144 câu. Đủ 450 câu hỏi AI Speaking, 52 bộ ảnh, 60 bài Shadowing, 60 Mission và 90 bài Reading.                                                                        |
| Xác minh thủ công                    | Mic vật lý, gói STT trên máy, provider AI thật và đồng bộ dịch vụ trực tiếp còn chờ nghiệm thu. Lần này kiểm thử giao diện laptop/desktop.                                                                                     |

Ảnh AI Speaking: [1280 sáng](screenshots/final-speaking-1280-light.png) · [1280 tối](screenshots/final-speaking-1280-dark.png) · [1440 sáng](screenshots/final-speaking-1440-light.png) · [1440 tối](screenshots/final-speaking-1440-dark.png).

Ảnh Phát âm: [1280 sáng](screenshots/final-pronunciation-1280-light.png) · [1280 tối](screenshots/final-pronunciation-1280-dark.png) · [1440 sáng](screenshots/final-pronunciation-1440-light.png) · [1440 tối](screenshots/final-pronunciation-1440-dark.png).
