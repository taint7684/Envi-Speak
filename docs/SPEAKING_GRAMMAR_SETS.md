# Bộ đề Ngữ pháp nói

## Hai mẫu khởi đầu

| Chủ điểm | Dạng | Đề | Đáp án và phản hồi |
| --- | --- | --- | --- |
| Subject + Verb + Object | Chọn câu đúng | Muốn nói “Tôi đọc báo cáo”, chọn giữa “I read the report”, “I the report read” và “My team checks the report”. | “I read the report.” Đặt chủ ngữ trước động từ, rồi đến tân ngữ. |
| Subject + Verb + Object | Ghép câu | “the report” / “I” / “read” | “I read the report.” Ghép theo thứ tự ai → làm gì → với cái gì. |
| Present Simple | Sửa câu | “She read the report every morning.” Nói về thói quen hiện tại. | “She reads the report every morning.” Với she, động từ ở câu khẳng định cần thêm -s. |
| Present Simple | Chuyển đổi | “I read the report every morning.” Đổi chủ ngữ thành “She”. | “She reads the report every morning.” Giữ thời điểm và đổi dạng động từ theo chủ ngữ mới. |

## Hợp đồng dữ liệu

```json
{
  "id": "sg:5:easy:transform:model",
  "topicId": 5,
  "format": "transform",
  "difficulty": "easy",
  "prompt": "I read the report every morning.",
  "situation": "Đổi chủ ngữ thành «She».",
  "answer": "She reads the report every morning.",
  "example": "She reads the report every morning.",
  "explanation": "Với she ở hiện tại đơn, read thành reads."
}
```

`topicId` chạy từ 0 đến 15. Dạng bài gồm `multiple_choice`, `error_correction`, `rearrange`, `translate`, `cloze`, `transform`, `situation` và `dialogue`. `options` là tùy chọn cho câu chọn và ghép. `hints` cung cấp 3–6 từ hỗ trợ dịch. Đề tự gõ được so với đáp án mẫu sau khi chuẩn hóa chữ hoa, khoảng trắng và dấu câu.

`drawGrammarSet` tạo bộ tại chỗ từ ngân hàng. Một chủ điểm có 6 câu cơ bản, 6 câu vận dụng, 3 thử thách. Tổng hợp có 12/12/6. Kiểm tra có 24 câu, chia 10/9/5 theo độ khó, với mỗi chủ điểm xuất hiện một hoặc hai lần. Bộ mới loại câu mẫu đã xuất hiện ở bộ liền trước trong cùng phiên luyện. Kho câu hữu hạn nên câu của các lượt cũ hơn có thể quay lại.

Từ trong Reading và Ngữ pháp được lưu vào thẻ NGSL theo hồ sơ đang dùng. Khi một dạng từ không tra được, người học có thể nhập từ gốc.
