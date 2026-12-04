# Báo cáo P5 — Shadowing và Retell

Mở **Luyện → Shadowing & Retell**. Chọn bài audio, đặt A và B tại vị trí đang phát, rồi bật Loop A–B. Audio companion có tốc độ 0.75, 0.9 và 1.0. Chọn Nhại đồng thời, Nhại trễ hoặc Retell. Retell có ba mức một cụm, một ý và cả đoạn.

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| 12 bài audio companion | Đạt | 12 kịch bản gốc, mỗi bài 6 câu; 12 WAV TTS Windows đọc được, dài hơn 10 giây |
| Player, nấc luyện và link sai | Đạt kiểm thử UI | Playwright 390×844 và 1280×800, light/dark. Ảnh ở `docs/screenshots/p5-*`. |
| Offline | Đạt trên Chromium giả lập | Reload Shadowing offline sau khi SW kích hoạt, WAV phát hiện đúng thời lượng, Range trả 206 |
| Ghi và so giọng qua mic vật lý | Chờ test thiết bị thật | Giao diện ghi và nghe lại đã nối Audio Core |
| YouTube ngoài mạng thật | Chờ xác minh | Kiểm URL, oEmbed và đường fallback; dùng API IFrame để phát/tua |

Nếu YouTube không hỗ trợ đúng tốc độ đã chọn, player dùng mức gần nhất YouTube cung cấp. Audio companion dùng đúng tốc độ đã chọn. App chỉ hiển thị transcript do người học nhập khi dùng video. Build, lint và 23 unit test đạt. Push failed do auth ở P2, giữ commit local.
