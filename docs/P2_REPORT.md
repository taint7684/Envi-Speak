# Báo cáo P2 — Reflex và FSRS

Từ **Luyện → Reflex**, mở một câu đã nhập. Vòng học gồm nghe mẫu, nhại hai lượt, phản ứng theo tình huống, đổi cách nói, dùng trong đời thật và tự đánh giá để xếp lịch ôn. Từ **Luyện → Voice Diary và Sentence Builder**, ghi một lượt bằng mic và nghe lại ngay. Voice Diary có ghi chú cục bộ.

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Sắp lịch và replay định trước | Đạt | 20 unit test, gồm cặp lượt đến muộn, event trùng và ánh xạ tự chấm |
| Build, lint và mở màn luyện | Đạt | Production build/lint; Playwright mở Voice Diary, Sentence Builder và Reflex. Ảnh [390 sáng](screenshots/p2-390-light.png), [390 tối](screenshots/p2-390-dark.png), [1280 sáng](screenshots/p2-1280-light.png), [1280 tối](screenshots/p2-1280-dark.png). |
| AI-off | Triển khai | Reflex và hai bài nói ngắn dùng Web Speech TTS, mic và Dexie |
| Audio vật lý | Chờ test thiết bị thật | Dùng Playwright mobile viewport cho kiểm thử trình duyệt |
| Hai buổi hoàn chỉnh 10′/30′ và 100 câu có Reference/Guide | Chờ xác minh | Catalog thô dùng để luyện; số câu nhập chưa phải số câu nghiệm thu nội dung |

Pin `ts-fsrs` phiên bản 5.2.3 cho môi trường Node 22. Lịch được dựng lại từ event theo thứ tự ổn định. Các bài nói lưu bản ghi địa phương và thời lượng nói ước tính từ RMS. Câu gốc trong catalog được giữ để luyện.

Hồi quy ở P6 đã chạy trọn sáu bước với mic và TTS giả lập trong Playwright. Câu đã nhập nhận được lịch ôn và số request API hội thoại bằng 0.

Push failed do auth. Commit được giữ local.
