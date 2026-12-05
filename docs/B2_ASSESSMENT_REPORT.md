# EnVi Speak — Báo cáo cổng nghiệm thu B2

## Người học nhìn thấy gì

Vào **Tiến bộ → Mirror, Real-World và đánh giá → Đánh giá**. Chọn mốc, mặc định ngày 180, rồi mở một trong năm tiêu chí. Màn hình lớn đặt bài nói cạnh phần bằng chứng. Điện thoại xếp theo chiều dọc. AI Speaking, Free Talk, Talk Picture và Reading dùng ba mức **A2 → B1 → B2**. Điểm vào AI Speaking là A2.

Kết quả được lưu trong Dexie theo hồ sơ, mốc và tiêu chí. Bản ghi được lưu bằng Audio Core hiện có và phát lại từ bằng chứng. Cổng đánh giá chạy bằng Luyện thường, miễn phí và qua lớp kiểm tra kết nối chung. Mở mục đánh giá mới vẫn có thể truy cập Mirror và Real-World từ cùng màn hình.

## Đối chiếu năm tiêu chí

| Tiêu chí | Bài kiểm tra và bằng chứng | Còn cần nghiệm thu |
| --- | --- | --- |
| Độc thoại | Một lượt 2–3 phút. Lưu audio, thời lượng và checklist ý kiến, lý do, ví dụ, từ nối và mạch nói. Lượt ngắn vẫn lưu được để nghe lại, trạng thái chỉ đủ bằng chứng khi đạt ngưỡng và đủ rubric. | Ghi và chấm một bài nói thật. |
| Tương tác đời sống | Nhập thời lượng 15–20 phút và ghi nhận phản hồi hoặc ví dụ từ người đối thoại. Xác nhận hỏi lại, xác nhận ý, và diễn đạt bằng tiếng Anh mỗi lần quên từ. | Làm một cuộc trò chuyện thật. Cổng dùng bằng chứng do người học nhập. |
| Họp BA/IT | Năm tình huống, năm bản ghi và năm mục xác nhận riêng. Kiểm tra báo cáo tiến độ, đào sâu yêu cầu, chốt ý khách hàng, bất đồng lịch sự, giải thích luồng hệ thống và rủi ro. | Thu đủ năm bản từ lời nói thật và đánh giá theo checklist. |
| Tốc độ phản xạ | Hai câu ngắn và lượt 10 phút. Hiện onset ước tính sau tiếng mẫu, khoảng dừng trên 3 giây ước tính trong lượt 10 phút, và ô số từ tiếng Việt khi nghe lại. Ngưỡng là mọi onset ≤ 2 giây, tối đa 2 lần dừng và số từ tiếng Việt bằng 0. | Chạy trọn phiên 10 phút với giọng thật. App cần phát được tiếng mẫu để đo onset. |
| Độ dễ hiểu | Một bài có âm cuối và trọng âm trong ngữ cảnh. Lưu bản ghi và ghi chú của người nghe về âm cuối, trọng âm và việc nắm đúng ý chính ngay lần nghe đầu. | Gửi bản ghi cho người nghe thật và ghi lại phản hồi của họ. |

## Kiểm thử

- Lint, TypeScript, production build và validator nội dung đều đạt trên Windows.
- 30 unit test đạt, gồm kiểm tra ngưỡng thời lượng, onset, số lần dừng, số từ tiếng Việt và các bằng chứng bắt buộc.
- 18 test Playwright Chromium đạt. Kiểm tra mở năm bài, thu bằng tín hiệu mic giả lập, khôi phục bản ghi để phát lại sau reload, lưu ghi chú người đối thoại, và xác nhận cổng B2 không gọi AI. Bộ hồi quy kiểm tra Reflex, Reading, Flashcards, Talk Picture và AI-off.
- Desktop dùng viewport 1280×800. Mobile dùng viewport 390×844. Cả hai có ảnh sáng và tối. [Desktop sáng](screenshots/b2-assessment-desktop-light.png) · [Desktop tối](screenshots/b2-assessment-desktop-dark.png) · [Mobile sáng](screenshots/b2-assessment-mobile-light.png) · [Mobile tối](screenshots/b2-assessment-mobile-dark.png).
- Chờ test thiết bị thật. Các tín hiệu mic giả lập chỉ xác minh đường thu, lưu và phát lại. Đánh giá B2 của người học cần lời nói thật và bằng chứng đủ năm mục.
