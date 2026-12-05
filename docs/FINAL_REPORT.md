# EnVi Speak — Báo cáo tổng kết P1–P8

Các kết quả dưới đây ghi lại đợt P1–P8. Xem [báo cáo laptop và desktop](FINAL_DESKTOP_REPORT.md) để biết thay đổi mới về học online, AI Speaking và Phát âm.

## Người học thấy gì

Ở **Luyện → Reading**, chọn bài A2, B1 hoặc B2. Đọc bài, trả lời trắc nghiệm, rồi bật mic và tóm tắt theo ba ý tiếng Anh. Khi bấm **Lưu lượt nói**, app lưu bản ghi trong IndexedDB và thêm hai cụm vào một nhóm riêng trên **Reflex**. Mỗi cụm mở được vòng luyện và lịch ôn như các câu khác. Sau khi mở lại Reading, app gợi ý bài chưa hoàn thành kế tiếp. Người học vẫn có thể chọn lại bài cũ.

Ảnh Reading từ Chromium Playwright. [Mobile sáng](screenshots/p8-reading-390-light.png) · [Mobile tối](screenshots/p8-reading-390-dark.png) · [Desktop sáng](screenshots/p8-reading-1280-light.png) · [Desktop tối](screenshots/p8-reading-1280-dark.png).

## Cổng nghiệm thu

| Cổng | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Tổng nội dung P7/P8 | Đạt số lượng | 1.000 câu Reflex gồm 856 câu PDF và 144 câu AI, 52 ảnh Pexels với 4 ảnh mỗi chủ đề, 60 kịch bản Shadowing, 60 Mission và 90 bài Reading |
| Chất lượng kỹ thuật Reading | Đạt kiểm tra | 90 bài ở 3 mức A2/B1/B2, mỗi mức 30 bài. Bài dài 185–241 từ theo tokenizer của validator, có 3 câu hỏi, 3 ý tóm tắt, 2 cụm trong bài và 0 từ ngoài danh sách |
| Từ vựng nội dung công khai | Đạt | `node scripts/validate_all_content.mjs --public` trả exit 0 |
| Validator toàn bộ | Đạt | 856 câu PDF là **Ngoại lệ giao tiếp**, được miễn kiểm danh sách 3.000 từ. Các kiểm tra số lượng, trùng lặp và ký tự hỏng vẫn áp dụng. |
| Duyệt học liệu | Chờ xác minh | Nội dung mới ở trạng thái `draft`. Đã kiểm tra cấu trúc và từ vựng; cổng chỉ đếm `approved` theo master prompt còn chờ duyệt. Reference/Guide đầy đủ cho 100 pack chưa được xác minh |
| Build, lint, unit test | Đạt | Production build, lint và 26 unit test trên Windows |
| Hồi quy trình duyệt | Đạt | 4 test Playwright trên localhost. Đọc đúng trắc nghiệm, ghi bằng mic giả lập, giữ và mở hai cụm Reflex sau reload. Kiểm cả 52 ảnh tải, đủ 1.000 câu trên máy local, audio Shadowing và biến cố Mission AI-off |
| Thiết bị thật | **Chờ test thiết bị thật** | QA dùng Chromium với viewport mobile 390×844 và desktop 1280×800. Mic Reading dùng tín hiệu Web Audio giả lập, đi qua MediaRecorder thật |
| Tích hợp trực tiếp | Chờ xác minh | Supabase hai tài khoản/thiết bị, provider AI thật, Vision, CEFR AI và nhận push PWA sau triển khai. Phản hồi AI hiện đi theo lượt hoàn chỉnh; streaming chưa triển khai |

## Thay đổi kỹ thuật và nguồn dữ liệu

- `scripts/generate_course_content.mjs` dựng lại dữ liệu theo các tình huống tiếng Anh gốc trong `scripts/content_scenarios.txt`. 144 câu mang `origin: "ai_generated"` và nhãn **Câu do AI tạo**. 90 bài đọc dùng tình huống khác nhau và khung kể theo mức; mức A2–B2 là phân tầng học liệu của app.
- 52 bộ Picture Talk dùng ảnh Pexels có liên kết nguồn và tên nhiếp ảnh gia. Có 60 WAV tiếng Anh tổng hợp cho Shadowing. Service Worker nạp sẵn 12 audio cơ sở và lưu các bài mới khi được tải. [Giấy phép Pexels](https://www.pexels.com/license/).
- Bộ kiểm từ dùng 3.000 mục gốc và các dạng biến tố, từ NGSL 1.2, danh sách bổ sung chính thức, rồi chọn thêm các mục từ bảng NGSL-SFI 31K theo chủ đề và thứ hạng. Tác giả Charles Browne, Brent Culligan và Joseph Phillips. Script chuẩn hóa chữ hoa, dấu và dạng từ khi kiểm tra. Bản dẫn xuất `data/vocabulary_3000.json` phát hành theo CC BY-SA 4.0. Có thể tái tạo bằng `python scripts/build_vocabulary_3000.py <thư_mục_tệp_NGSL>` với `openpyxl` và bốn tệp nguồn được nêu trong script. [Nguồn NGSL](https://www.newgeneralservicelist.com/new-general-service-list) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Bản ghi Reading và event hoàn thành được ghi trong cùng transaction Dexie. Hàng đợi đồng bộ chứa mã bài và metrics; audio ở thiết bị. Các cụm Reflex được dựng từ mã bài đã hoàn thành nên cùng một bài luôn có đúng hai mã cụm. P7–P8 dùng tiếp schema Supabase P1 và bảng nhắc luyện P6.

## Chạy lại kiểm tra

```powershell
npm run lint
npm test
npm run build
npx playwright test
node scripts/validate_all_content.mjs --counts-only
node scripts/validate_all_content.mjs --public
node scripts/validate_all_content.mjs
```

Playwright đầy đủ cần 10 batch PDF đã có ở `public/data/` trên máy được phép truy cập, Chromium đã cài bằng `npx playwright install chromium`, và kết nối Pexels. Lệnh validator cuối xác nhận nhóm PDF được miễn kiểm từ vựng. Các ảnh Reflex chứa câu PDF tạo bởi test được Git ignore.

## Tương đương AI-off

| Luồng | Khi AI tắt |
| --- | --- |
| Reflex và Reading | Cả hai luồng, trắc nghiệm, ghi âm cục bộ, cụm từ và FSRS chạy không cần provider |
| Picture Talk | Ảnh Pexels, câu gợi ý, mẫu, checklist và 4/3/2 |
| Shadowing | Audio tĩnh, loop A–B, ghi âm và Retell |
| Mission | Mục tiêu, câu mở đầu, biến cố và câu hỏi tiếp theo có sẵn |
| Mirror và đánh giá | Ghi âm, so sánh và checklist can-do |

## Deploy GitHub → Vercel

1. Vào Vercel → **Add New → Project**. Chọn repository GitHub **taint7684/Envi-Speak**, nhánh production `main`, preset **Next.js**, root là thư mục chứa `package.json`. Dùng `npm run build` mặc định. [Hướng dẫn Next.js trên Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs).
2. Với bản AI-off dùng cục bộ trên trình duyệt, có thể deploy mà chưa kết nối Supabase. Để bật sync, mở Supabase → **Connect** lấy URL và publishable key. Trong Vercel → **Settings → Environment Variables → Production**, lưu vào `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Chạy schema trong [database_schema.sql](database_schema.sql) nếu là project mới. Trong Supabase Auth → **URL Configuration**, đặt Site URL và callback theo domain triển khai. [Biến môi trường Vercel](https://vercel.com/docs/environment-variables) · [Supabase Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).
3. Nếu bật hội thoại AI, thêm `ENVI_AI_USER_ID` và key provider đã xác minh như trong `.env.example`. Nếu bật nhắc luyện, làm theo [hướng dẫn P6](P6_REPORT.md#bật-nhắc-luyện-trên-bản-triển-khai) để đặt VAPID, cron secret và tạo bảng. Lưu các key bí mật ở biến server.
4. Bấm **Deploy** hoặc **Redeploy** sau khi sửa biến. Khi thấy **Ready**, mở domain HTTPS. Vào **Luyện → Reading**, hoàn thành một bài, thấy hai cụm ở Reflex. Mở Picture Talk và Shadowing để thử ảnh và audio.
5. **Bản Vercel lấy từ Git công khai có 144 câu Reflex do AI tạo.** 856 câu PDF nằm ngoài Git và chỉ được nạp trên môi trường có đủ 10 tệp riêng tư. Dùng `npm run dev -- --hostname localhost` cho bản local đủ 1.000 câu. Việc cung cấp 856 câu qua một bản triển khai trực tuyến cần cơ chế truy cập riêng tư; build hiện tại không cấu hình cơ chế đó.

## Trạng thái kết thúc

Triển khai P7 và P8 đạt số lượng và kiểm thử phần mềm nêu trên. Các cổng duyệt học liệu và kiểm thử thiết bị thật vẫn mở. Thay đổi này chưa deploy Vercel.

## Flashcards phản xạ

Mở **Flashcards** từ thanh điều hướng. Bộ thẻ dùng 856 cặp Anh–Việt nguyên văn trên bản local. Mặt trước hiện tiếng Việt, có mic ghi âm tại chỗ và nút nghe câu mẫu. Mặt sau hiện câu tiếng Anh, nghĩa tiếng Việt và các câu có cùng gợi ý nếu có. **Nói lại** mở lại mặt trước. Bốn mức tự đánh giá ghi vào cùng lịch FSRS của Reflex; thẻ đến hạn được ưu tiên trước thẻ mới. Thời điểm ôn lại do FSRS quyết định theo mức đánh giá và lịch sử học.

Tab **Từ vựng NGSL** cung cấp 300 mục đầu theo thứ hạng NGSL 1.2. Mặt trước tiếp tục dùng tiếng Việt theo ngoại lệ đã duyệt. Mặt sau hiện từ, IPA Anh–Mỹ và ví dụ Anh–Việt. Bộ từ nạp vào bảng Dexie riêng khi mở tab lần đầu, và trạng thái mặt thẻ được giữ riêng theo hồ sơ và bộ. FSRS dùng cùng lịch sử event với bộ giao tiếp, phân biệt thẻ từ bằng mã `V-xxxx`. Bộ NGSL được đưa vào bản công khai theo giấy phép ghi ở [NGSL_VOCAB_LICENSE.md](../data/NGSL_VOCAB_LICENSE.md).
