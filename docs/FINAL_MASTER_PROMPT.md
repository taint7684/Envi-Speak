# EnVi Speak — FINAL MASTER PROMPT (1 người dùng · Chỉ học khi có mạng · 100% miễn phí · AI tùy chọn)

## Cách chạy & luật thực thi
- Đọc toàn bộ `docs/MASTER_PROMPT.md` và báo cáo/hiện trạng repo trước khi làm.
- **Dự án cho 1 mình chủ dự án sử dụng:** Không làm multi-user phức tạp, social, leaderboard, paywall hay bắt buộc đăng nhập từ đầu. Tối ưu cho cá nhân tự học kỷ luật.
- **Chế độ chạy liên tục (mặc định khi chủ dự án yêu cầu làm tiếp/hoàn thiện):** **Không dừng lại sau từng phase, không hỏi vặt, không xin xác nhận giữa chừng.** Tự ra quyết định theo đặc tả, ghi rõ vào sổ theo dõi/báo cáo và đi tiếp liền mạch cho tới khi hoàn tất phần việc được giao rồi xuất báo cáo tổng hợp bằng tiếng Việt.
- **Chế độ chạy từng phase (khi chủ dự án chỉ định rõ `PHASE=Px` và yêu cầu dừng chờ duyệt):** Làm đúng phase đó rồi dừng báo cáo theo mẫu cuối file.
- **An toàn repo & bảo mật:** Không commit/push khi có token trong URL/log; nếu phát hiện token trong Git origin/log thì cảnh báo rõ hướng thu hồi token và đổi sang URL sạch. Không lộ API key ở client; dùng `.env.example` và hướng dẫn thao tác từng bước rõ ràng.

---

## 1. Nguyên tắc cốt lõi
1. **Nói nhiều hơn, ít dịch hơn, ít sợ hơn:** Ưu tiên đầu ra nói, không nhồi lý thuyết/từ vựng hàn lâm trước khi nói. Không hiện tiếng Việt mặc định khi đang nói (tiếng Việt là phao cứu sinh bấm mở khi cần, không trừ điểm/không phạt). Không chấm đỏ hay điểm số gây áp lực; phản hồi tích cực, tối đa 3 ý và luôn có nút **Nói lại**.
2. **Chỉ học khi có mạng:** Mọi luồng học đều kiểm tra kết nối online (`ConnectionGate` / kiểm tra mạng thực tế). Không dùng cache để mở bài học khi mất mạng; khi mất mạng thì khóa luồng học, dừng phát/thu, giữ bản nháp cục bộ an toàn, hiện thông báo rõ ràng và cho tiếp tục đúng vị trí khi có mạng lại.
3. **100% miễn phí cho người dùng:** Không thu phí, không ép nạp tiền/thẻ/gói trả phí. Khi AI tắt, chưa bật, lỗi mạng/provider/429/timeout hoặc hết hạn mức free, chuyển mượt sang **Luyện thường** mà không mất tiến độ hay bản ghi.
4. **Mỗi tính năng = 1 tab riêng để bấm vào học ngay:** Người dùng mở lên là thấy ngay các tab tính năng riêng biệt, bấm vào tab nào là học được ngay tính năng đó — không giấu sâu, không ép đi theo một đường tuyến tính duy nhất.

---

## 2. Hệ thống tab tính năng (bấm vào tab là học ngay)
Tạo/chuẩn hóa các **tab tính năng riêng biệt** trên điều hướng & khu vực chọn nhanh (giao diện/nhãn tiếng Việt, nội dung luyện nói tiếng Anh):

1. **AI Speaking:**
  - Có **30 chủ đề** thực tế (đời sống, công việc IT/BA, giao tiếp hằng ngày, tình huống bất ngờ...), mỗi chủ đề chia **3 tầng trình độ** (A2, B1 và B2), mỗi tầng có **5 câu hỏi** kèm tiếng Anh, gợi ý/mẫu câu và nghĩa tiếng Việt (ẩn mặc định khi đang luyện nói).
  - Đi theo quy trình **6 bước**: (1) Chọn chủ đề & tầng → 5 câu hỏi → (2) Thu âm / chuyển giọng nói thành chữ (cho sửa bản chép hoặc nhập ý/tự kiểm) → (3) Sửa lỗi ngữ pháp/từ vựng giữ đúng ý định → (4) Giải thích lỗi ngắn gọn, dễ nhớ → (5) Nâng cấp câu nói tự nhiên, thông dụng hơn → (6) Lưu ghi chú/cụm câu để ôn lại.
  - **Khi tắt AI hoặc AI lỗi:** Vẫn học bình thường — hiển thị sẵn 5 câu hỏi của chủ đề & tầng đó, giữ thu âm / chuyển lời nói / tự đối chiếu / nghe lại / lưu ôn hoạt động đầy đủ mà không bị kẹt.
2. **Reflex 1.000 câu:**
  - Kho phản xạ bật ra nhanh tự nhiên, lọc theo chủ đề/tình huống/nhu cầu ôn, xáo trộn, ẩn/hiện đáp án, đo nhịp phản xạ và ôn lại theo lịch FSRS.
3. **Talk Picture:**
  - Nhìn tranh tả ảnh & kể chuyện (4 mức: Tả → Kể → Ý kiến → Giải thích/Dạy lại), nhịp 3S3R / bài nói tăng tốc, gợi ý theo đúng trình độ người học (không thả gợi ý quá sức trình độ), phao cứu sinh tiếng Việt ẩn mặc định.
4. **Free Talk AI:**
  - Nói tự do với AI, tự điều chỉnh độ khó/từ vựng/độ dài câu theo trình độ người học, ưu tiên để người học nói nhiều hơn (câu trả lời AI gọn, có câu hỏi mở, không sửa ngắt quãng giữa lượt); rớt mượt sang **Luyện thường** khi tắt/lỗi/hết lượt AI mà giữ nguyên phiên.
5. **Shadowing:**
  - Nghe mẫu → nhại theo nhịp/nhấn/ngắt/khẩu hình → kể lại (Retell) bằng lời mình; có lặp đoạn, đổi tốc độ, so sánh nghe lại và phương án dự phòng khi video ngoài lỗi/bị chặn.
6. **Phát âm:**
  - Luyện âm dễ nuốt/dễ sai của người Việt, trọng âm từ/câu, âm cuối và khẩu hình nói rõ ràng; có mẫu nghe, thu âm/nghe lại và ghép vào cụm câu thực tế.
7. **Flashcards & Ôn tập** *(cùng các tiện ích hỗ trợ như Voice Diary / Reading / Tiến bộ / Cài đặt tùy chọn)*:
  - Giữ các luồng đang có trong repo (Flashcards phản xạ & từ vựng NGSL, FSRS, tiến độ, cài đặt) dưới dạng tab/mục rõ ràng, không làm rối màn chính; nếu thấy tiện ích hỗ trợ nào cần thiết thì bổ sung gọn gàng và ghi rõ trong báo cáo.
 *tính năng reading* giữ như cũ
Danh mục **30 chủ đề cho AI Speaking**:
1. Làm quen và giới thiệu bản thân
2. Gia đình
3. Bạn bè
4. Thói quen hằng ngày
5. Sở thích và thời gian rảnh
6. Cuối tuần và ngày nghỉ
7. Thời tiết và các mùa
8. Ăn uống và nấu ăn
9. Công việc và học tập (IT/BA)
10. Nhà ở và khu phố
11. Đi lại và hỏi đường
12. Mua sắm và giá cả
13. Sức khỏe và cảm xúc
14. Thể thao và tập luyện
15. Phim, nhạc và sách
16. Điện thoại và mạng xã hội
17. Du lịch
18. Sinh nhật, ngày lễ và lễ hội
19. Rủ đi chơi và hẹn gặp
20. Kế hoạch và mục tiêu
21. Đi ăn ngoài
22. Việc nhà
23. Quần áo và phong cách
24. Chuyện cá nhân và kỷ niệm
25. Thú cưng và động vật
26. Tiền bạc và chi tiêu
27. Đặt lịch và sử dụng dịch vụ
28. Mua hàng online và giao nhận
29. Nhờ giúp đỡ
30. Sự cố thường gặp

---

## 3. UI/UX, dữ liệu, kiểm thử & báo cáo
- **UI/UX:** Mobile-first, desktop cân đối, nút Sáng/Tối rõ ràng, nút mic lớn có trạng thái rõ ràng, không điểm đỏ khi nói, tương phản tốt, không bày lộ công cụ test/debug trên màn học chính.
- **Dữ liệu & trạng thái duyệt:** Không dùng dữ liệu giả/placeholder làm học liệu thật. Tách bạch rõ số liệu xem trước/bản nháp (`draft` / `preview`) và đã được phê duyệt chính thức (`approved`); không tự gắn `approved` khi chưa có phê duyệt chính thức.
- **Kiểm thử & báo cáo:** Chạy `lint`, `typecheck`, unit test, `build` và `e2e` (chụp ảnh kiểm tra giao diện ở cả desktop & mobile, sáng & tối). Xuất báo cáo bằng tiếng Việt nêu rõ: các tab tính năng đã có/cập nhật, số lượng chủ đề & học liệu, kết quả test, giới hạn mô phỏng trên máy tính so với điện thoại thật, và các việc cần làm tay (nếu có).
