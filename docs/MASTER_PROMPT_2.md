# EnVi Speak — MASTER PROMPT 2

AI Speaking, quyền truy cập AI server và Hồ sơ B2 áp dụng đặc tả mới trong [MASTER PROMPT 3](MASTER_PROMPT_3.md).

## 1. Mục tiêu

EnVi Speak là ứng dụng luyện nói tiếng Anh A2–B1–B2 trên web và mobile. Cốt lõi là luyện nói nhiều hơn, phản hồi rõ ràng, ít dịch trong đầu, ít áp lực và có thể tiếp tục bằng luồng không AI.

Các nguyên tắc bắt buộc:

- Học được ở chế độ khách. Đăng nhập Google là tùy chọn để đồng bộ hồ sơ học giữa các thiết bị.
- Ưu tiên học qua mạng. Khi mạng yếu hoặc mất tạm thời, bài đã mở vẫn thao tác và ghi âm được trên máy. AI, video trực tuyến và đồng bộ cần mạng. Dữ liệu đã lưu cục bộ sẽ được đồng bộ khi kết nối trở lại.
- AI là tùy chọn, mặc định tắt và không bắt buộc.
- Không màu đỏ, không điểm số áp lực trong lúc nói.
- Không dùng dịch vụ thu phí. AI dùng provider free-tier qua API server.
- Không đưa API key bí mật vào client, dữ liệu riêng, Git hoặc tài liệu.
- Giữ local-first bằng IndexedDB/Dexie.
- Không làm hỏng dữ liệu cũ và không thay đổi danh mục 1.000 câu Reflex.

## 2. Cách chạy

Người học mở URL HTTPS triển khai từ trình duyệt. Dùng localhost và các lệnh dưới đây khi phát triển. [Hướng dẫn triển khai web](GOOGLE_SYNC_DEPLOYMENT.md).

```powershell
npm install
npm run dev
```

Mở `http://localhost:3000`.

Các lệnh kiểm tra:

```powershell
npm run lint
npx tsc --noEmit
npm test
npm run build
npx playwright test --workers=1
```

PowerShell không dùng `&&`.

## 3. Trang chính

- `/`: Hôm nay
- `/practice`: Luyện
- `/flashcards`: Cụm từ phản xạ
- `/vocabulary`: Từ vựng
- `/ai-speaking`: AI Speaking
- `/conversation`: Free Talk và Mission
- `/picture-talk`: Talk Picture
- `/shadowing`: Shadowing YouTube và audio companion
- `/pronunciation`: Phát âm
- `/reading`: Reading
- `/spoken-grammar`: Ngữ pháp nói
- `/notebook`: Sổ tay
- `/progress`: Tiến bộ
- `/study-plan`: Tham khảo cách học
- `/milestones`: Mirror, Real-World và đánh giá
- `/settings`: Cài đặt

## 4. Kiến trúc

- Next.js 16 App Router.
- React 19 và TypeScript.
- CSS toàn cục và design tokens trong `src/app/globals.css`.
- IndexedDB/Dexie mở database `envi-speak`.
- Các store chính: `events`, `outbox`, `syncStates`, `preferences`, `recordings`, `sentences`, `vocabulary`, `notebook`, `youtubeClips`.
- Ghi âm lưu Blob cục bộ bằng `MediaRecorder`.
- Sự kiện học được append-only, có UUID, profile, device và timestamp.
- FSRS tính lại lịch ôn từ event.
- Supabase Auth Google dùng PKCE. Supabase user ID là khóa hồ sơ. Sổ tay và cài đặt đồng bộ qua event có RLS owner-only, cùng outbox và cursor với lịch FSRS. Dữ liệu khách và audio Blob lưu tại thiết bị.
- `ConnectionGate` bắt buộc kết nối mạng cho lượt học.

## 5. AI Speaking

File chính: `src/app/ai-speaking/page.tsx`.

Luồng chuẩn:

1. Chọn chủ đề từ ngân hàng 30 chủ đề.
2. Chọn A2/B1/B2.
3. Chọn Luyện thường hoặc Luyện với AI.
4. Làm thanh tiến trình 5 câu.
5. Mở Gợi ý & câu mẫu khi cần.
6. Bấm mic, nói, rồi bấm Dừng.
7. Chép lời tự hiện trong ô duy nhất “Bạn đã nói — có thể sửa trực tiếp”.
8. Nghe lại, nói lại, sao chép bản chép hoặc copy lệnh AI.
9. Tự đối chiếu hoặc nhận góp ý.
10. Lưu từ/lỗi vào Sổ tay.
11. Chuyển câu tiếp theo, tới tối đa câu 5/5.
12. Xem tóm tắt buổi và luyện lại.

### 5.1. Ghi âm

`src/components/practice-recorder.tsx` dùng `useSpeechMetrics` và `MediaRecorder`.

- Tự lưu bản ghi ngay khi Dừng.
- Không bắt người học bấm “Lưu lượt nói”.
- Hiển thị audio để nghe lại.
- Tích lũy final/interim của `SpeechRecognition`.
- Không ghi đè transcript bằng chuỗi rỗng.
- Chữ có thể được sửa trực tiếp.
- Ghi âm dưới 1 giây hoặc không phát hiện giọng được yêu cầu nói lại.
- Không tôn thờ `SpeechRecognition`; Brave/Edge có thể dùng fallback nhập tay.

### 5.2. Chép lời

Thứ tự ưu tiên:

1. Whisper chạy trên máy sau lần tải mô hình.
2. Groq Whisper ở chế độ Luyện với AI cho chủ sở hữu đã đăng nhập.
3. `SpeechRecognition` của trình duyệt khi có bản chép.
4. Nhập tay, dán, đọc chính tả hoặc copy lệnh AI ngoài.

Groq STT dùng endpoint `/api/conversation`, model `whisper-large-v3-turbo`. Server kiểm phiên Supabase và UUID chủ sở hữu cho cả Groq STT và lượt góp ý. Khách dùng Whisper trên máy hoặc Tự đối chiếu. [Cấu hình AI Speaking](AI_SPEAKING_DEPLOYMENT.md)

Nếu API trả thiếu key, 400, 429, 503, JSON hỏng, timeout hoặc chưa đăng nhập:

- Không xóa audio hoặc bản chép.
- Hiển thị lý do cụ thể.
- Chuyển hoặc cho phép chuyển sang Tự đối chiếu.
- Không bắt người học sao chép như giải pháp duy nhất.

### 5.3. Phản hồi

Hợp đồng dữ liệu dùng Zod trong `src/lib/speaking-feedback.ts`:

- `understood`
- `corrected_text`
- `errors`
- `natural_version`
- `reuse_phrase`
- `vocab`
- `confidence`

AI hoặc Tự đối chiếu:

- Mặc định tối đa 3 ý.
- Xem chi tiết mở bản gốc, bản sửa, từng lỗi và ví dụ.
- Bản gốc dùng nền vàng/gạch chân.
- Bản sửa dùng nền xanh nhạt.
- Không dùng đỏ để áp lực.

## 6. Sổ tay

Trang `/notebook` có hai tab:

- Từ vựng mới
- Lỗi thường gặp

Mỗi mục lưu:

- Nội dung
- Nghĩa hoặc bản sửa
- Câu gốc/câu ví dụ
- Chủ đề/câu hỏi nguồn
- Trạng thái Mới/Cần ôn/Đã thuộc

Lưu trùng theo `kind + content` được hợp nhất. Ghi chú cũ `speaking-note:*` được đọc như dữ liệu tương thích. Nút “Luyện lại nhanh” phát hoặc mở lại nội dung để nói.

## 7. Các chức năng lõi

### Cụm từ phản xạ

- 1.000 câu cố định, gồm 856 câu PDF công khai và 144 câu dự án.
- Không sinh, thêm, xóa hoặc đổi thứ tự câu trong pool.
- Kho `S-0001..S-1000` được khóa bằng test SHA-256.
- Cụm từ Reading/Shadowing/Picture Talk đi vào kho riêng, không vào pool.
- Mặt trước không hiển thị nghĩa Việt mặc định.
- Ba nút chấm: Chưa nhớ/Còn chậm/Bật ra.
- Kiểm tra mốc 50 câu đã biết bằng 10 câu ngẫu nhiên.

### Từ vựng

- 3.000 mục NGSL.
- Mặt trước: từ, IPA, nghe phát âm.
- Mặt sau: nghĩa Việt, tiếng Anh nếu có, từ loại và ví dụ.
- Người học cần xác nhận đã nói một câu chứa từ trước khi chấm.

### Reading

- 90 bài.
- Luồng: đọc → ngữ pháp → hiểu bài → tóm tắt miệng.
- Ghi âm dùng tiêu chí `monologue`.
- Sau hoàn thành lưu 2 chunk; chunk đi vào kho Cụm từ của tôi, không vào 1.000 câu.

### Ngữ pháp nói

- 16 chủ điểm. Mỗi lượt có 15 câu theo chủ điểm hoặc 30 câu tổng hợp. Tab Kiểm tra có 24 câu phủ đủ 16 chủ điểm.
- Chấm ngay từng câu. Bộ kế tiếp không lặp câu mẫu của bộ liền trước. [Mẫu đề và hợp đồng dữ liệu](SPEAKING_GRAMMAR_SETS.md)
- Ngữ pháp và Reading có thể đưa từ vào Danh sách chưa biết trong bộ NGSL của hồ sơ đang dùng.
- Có 5 lớp xây câu.
- Cần kết quả riêng cho từng câu và lưu `grammar_attempt`.
- Câu đúng có nút Nghe và nút tùy chọn Nói to câu đúng.

### Picture Talk

- 52 bộ ảnh.
- Tả/Kể/Ý kiến/Giải thích.
- Có bài 4/3/2 và số WPM/dừng.
- Ưu tiên ảnh chưa từng xem để kiểm tra chuyển giao.
- Có gợi ý im lặng bằng tiếng Anh, không hiện tiếng Việt mặc định.

### Shadowing

- YouTube IFrame là chế độ chính.
- Không tải video hoặc lấy transcript YouTube.
- Có chỉnh tốc độ lấy từ player.
- Có đánh dấu câu theo thời gian cục bộ.
- Có audio companion local và lưu/nhập clip JSON.
- Không gửi transcript/segment YouTube lên server.

### Free Talk/Mission

- Free Talk, Coach và Mission.
- Luyện thường có nhánh rẽ cục bộ.
- AI tùy chọn.
- Mission có mục tiêu, biến cố và câu theo dõi.
- Ghi âm lưu tiêu chí tương tác/chỗ làm việc.

### Phát âm

- 10 bài phát âm.
- Ghi âm dùng tiêu chí `intelligibility`.
- Không đổi ghi âm thành điểm phát âm chính xác.

## 8. Tiến bộ

Trang `/progress` hiển thị:

- Thời gian nói trong tuần và tích lũy.
- Lượt liên tục dài nhất.
- WPM ước tính.
- Buổi nói thật.
- Phao đã dùng.
- Dừng trên 3 giây.
- Số buổi AI Speaking trong tuần.
- Chủ đề đã hoàn thành.
- Số mục trong Sổ tay.

Các chỉ số là ước tính RMS/STT, không phải chứng chỉ hoặc điểm phát âm.

## 9. Router AI

File:

- `src/lib/ai-client.ts`
- `src/lib/ai-router.ts`
- `src/app/api/conversation/route.ts`
- `config/ai.json`

Router:

- Groq → Gemini → OpenRouter cho hội thoại.
- Groq Whisper cho STT.
- Có timeout, budget/ngày, circuit breaker/cooldown.
- Khi AI tắt không gọi `/api/conversation`.
- Cache, retry, parse JSON-or-repair và fallback theo provider.

Không thêm provider/trình phụ trả phí.

## 10. UI/UX

- Inter và nền light/dark hiện có.
- Nút vùng chạm tối thiểu 44 px.
- Mic tối thiểu 72 px trên màn AI Speaking.
- Mobile không tràn ngang ở 360/390/768 px.
- Desktop kiểm tra 1280/1366/1440 px.
- Đừng nhồi nhiều card; câu tiếng Anh là tiêu điểm.
- Thông tin phụ mở dần bằng details.
- Hỗ trợ Tab, focus rõ, Space bắt/dừng mic ở AI Speaking, R nghe lại bản chép.
- Không dùng đỏ cho phản hồi lỗi.
- Sáng/tối đồng bộ bằng design token hiện có.

## 11. Kiểm tra thật cần làm

- Mở URL HTTPS, đăng nhập Google, tạo một lượt nói và mục Sổ tay, đổi theme. Mở trình duyệt khác với cùng tài khoản để kiểm tra dữ liệu. Khi đăng xuất hoặc dùng tài khoản khác, xác nhận chỉ thấy đúng hồ sơ tương ứng.

Playwright và unit test không thay mic thật.

Cần kiểm tay trên Brave/Edge/iPhone:

- Cho phép quyền mic.
- Ghi và dừng.
- Nghe lại file.
- Text transcript trong và sau Dừng.
- Copy bản chép và copy lệnh.
- Groq Whisper với và không có Groq key.
- 429/timeout/JSON hỏng.
- Bố cục sáng/tối 360/390/768/1366.
- Giọng speech, echo, rút tai nghe, chuyển tab và đổi mic.

Không tuyên bố “hoàn thành thực tế” cho phần mic ngoài thiết bị thật khi chưa thử.

## 12. Trạng thái kiểm tra gần nhất

Đã kiểm bằng Playwright và endpoint server thật:

- 48 unit test xanh.
- 43 E2E xanh.
- Production build xanh.
- Không tràn ngang ở 360/390/768/1366 px.
- Không có `SpeechRecognition` được mock như Brave và fallback vẫn mở.
- Groq Whisper đã gọi trực tiếp bằng giọng tổng hợp và trả transcript thành công.
- Thêm panel Chẩn đoán (debug/hoặc khi lỗi) hiển thị hỗ trợ SpeechRecognition, trạng thái mic, size/MIME file ghi âm.
- Quyền mic bị từ chối/hủy không để nút mic kẹt vô hạn; có timeout 12 giây và thông báo kiểm tra quyền.

Chưa xác nhận bằng phần cứng thật:

- Brave hoặc Edge thật.
- iPhone/Safari thật.
- Echo, rút tai nghe, đổi microphone và cuộc gọi đến.
- SpeechRecognition nội bộ của từng trình duyệt.

## 13. Đăng nhập Google, đồng bộ lịch sử học theo tài khoản & chạy trực tiếp qua URL web

Mục tiêu: Người dùng có thể đăng nhập bằng tài khoản Google, toàn bộ quá trình học và lịch sử học tập được lưu gắn với tài khoản Google của người dùng (đồng bộ đa thiết bị), và người dùng có thể truy cập trực tiếp qua đường dẫn web (URL deployed) để học ngay mà không cần tự chạy `npm run dev` trên máy local.

### 13.1. Nguyên tắc & giới hạn bắt buộc
- **100% miễn phí:** Chỉ dùng gói miễn phí (Vercel free tier, Supabase free tier, Google OAuth trên Supabase), không thêm dịch vụ/API trả phí.
- **Vẫn cho phép dùng thử/học cơ bản khi chưa đăng nhập:** Không khóa cứng nếu người dùng chưa bấm đăng nhập, nhưng khuyến khích/hỗ trợ **Đăng nhập bằng Google** để lưu lịch sử và đồng bộ quá trình học vào tài khoản cá nhân. Khi đã đăng nhập Google, mọi dữ liệu học tập phải gắn với `user_id` của tài khoản Google đó (không lẫn lộn dữ liệu giữa các tài khoản khác nhau).
- **Không lộ bí mật:** Tuyệt đối không đưa secret key, service role key hay thông tin nhạy cảm vào client/Git/tài liệu; chỉ dùng biến môi trường công khai cần thiết (`NEXT_PUBLIC_*`) và cấu hình server an toàn.
- **Giữ nguyên các luật cốt lõi:** Không làm hỏng dữ liệu cũ, không đổi danh mục 1.000 câu Reflex, AI mặc định tắt, không dùng màu đỏ gây áp lực trong lúc nói.

### 13.2. Đăng nhập bằng tài khoản Google
- Tích hợp **Sign in with Google** thông qua Supabase Auth (hỗ trợ cả môi trường local lẫn domain web triển khai thật, cấu hình đúng Redirect URL / Callback URL).
- Hiển thị trạng thái tài khoản Google (đã đăng nhập email/tên/avatar hay chưa), nút **Đăng nhập bằng Google** và **Đăng xuất**.
- Khi chuyển tài khoản hoặc đăng xuất: tách biệt rõ vùng dữ liệu theo từng tài khoản để không ghi đè hoặc trộn lẫn lịch sử học của tài khoản này sang tài khoản khác.

### 13.3. Lưu & theo dõi quá trình, lịch sử học tập trong tài khoản
- Đồng bộ các dữ liệu học tập và lịch sử học tập lên cloud gắn với `user_id` của tài khoản Google:
  - Lịch sử các buổi/lượt luyện tập (`events`, phiên AI Speaking, kết quả/ghi chú, thời gian luyện, tiến độ các module).
  - Dữ liệu Sổ tay (`notebook`: từ vựng mới, lỗi thường gặp, trạng thái ôn) và tiến độ/lịch ôn (`progress` / FSRS).
  - Cài đặt người dùng (`preferences` như cấp độ, chế độ luyện, theme).
- Cơ chế đồng bộ:
  - Lưu cục bộ trước để thao tác mượt, tự động đẩy/đồng bộ (`outbox` / `syncStates`) lên cloud khi có mạng và kéo dữ liệu mới nhất khi đăng nhập tài khoản Google trên trình duyệt/thiết bị khác.
  - Có trạng thái đồng bộ rõ ràng (ví dụ: *Đã đồng bộ với tài khoản Google*, *Đang đồng bộ*, *Chờ kết nối mạng*) và nút **Đồng bộ ngay** nếu người dùng muốn kiểm tra.
  - Trang `/progress` (Tiến bộ) và lịch sử học phản ánh chính xác dữ liệu gắn với tài khoản Google của người dùng.

### 13.4. Vào thẳng đường dẫn web để học (không cần `npm run dev`)
- Chuẩn bị đầy đủ cấu hình và tài liệu để triển khai ứng dụng lên nền tảng hosting web miễn phí (ví dụ Vercel) với URL công khai cố định.
- Khi ứng dụng đã lên web: người dùng chỉ cần mở đường dẫn web (`https://<ten-domain-cua-ban>...`) trên trình duyệt máy tính hoặc điện thoại, đăng nhập Google và học ngay — **không cần mở terminal hay chạy `npm run dev`**.
- Viết hướng dẫn từng bước rõ ràng (dễ làm theo, không yêu cầu biết SQL) cho chủ dự án về:
  1. Cách cấu hình Google Cloud OAuth + Supabase Auth + biến môi trường (`.env.example` / biến môi trường trên hosting).
  2. Cách deploy lên web để có URL học cố định và kiểm tra đăng nhập Google + đồng bộ lịch sử học trên trình duyệt thật.

### 13.5. Bổ sung vào mục Kiểm tra thật cần làm (mục 11)
- Kiểm tra đăng nhập bằng tài khoản Google trên URL web thật (không qua `localhost` / `npm run dev`).
- Kiểm tra học 1 lượt (ví dụ AI Speaking / Sổ tay / Tiến bộ), tải lại trang hoặc mở trên trình duyệt/thiết bị khác cùng đăng nhập tài khoản Google đó để xác nhận quá trình và lịch sử học tập được lưu đúng vào tài khoản.
