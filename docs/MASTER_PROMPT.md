# EnVi Speak — MASTER PROMPT

## 1. Mục tiêu

EnVi Speak là ứng dụng luyện nói tiếng Anh A2–B1–B2 trên web và mobile. Cốt lõi là luyện nói nhiều hơn, phản hồi rõ ràng, ít dịch trong đầu, ít áp lực và có thể tiếp tục bằng luồng không AI.

Các nguyên tắc bắt buộc:

- Không bắt đăng nhập để học.
- Ưu tiên học qua mạng. Khi mạng yếu hoặc mất tạm thời, bài đã mở vẫn thao tác và ghi âm được trên máy. AI, video trực tuyến và đồng bộ cần mạng. Dữ liệu đã lưu cục bộ sẽ được đồng bộ khi kết nối trở lại.
- AI là tùy chọn, mặc định tắt và không bắt buộc.
- Không màu đỏ, không điểm số áp lực trong lúc nói.
- Không dùng dịch vụ thu phí. AI dùng provider free-tier qua API server.
- Không đưa API key bí mật vào client, dữ liệu riêng, Git hoặc tài liệu.
- Giữ local-first bằng IndexedDB/Dexie.
- Không làm hỏng dữ liệu cũ và không thay đổi danh mục 1.000 câu Reflex.

## 2. Cách chạy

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
- Supabase Auth/sync là tùy chọn; không khẳng định dữ liệu đã đồng bộ nếu chưa cấu hình hoặc kiểm tra.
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

1. `SpeechRecognition` của trình duyệt khi hỗ trợ.
2. Groq Whisper ở chế chế Luyện với AI.
3. Nhập tay, dán, đọc chính tả hoặc copy lệnh AI ngoài.

Groq STT dùng endpoint `/api/conversation`, model `whisper-large-v3-turbo`. STT đã bỏ gate Supabase bắt buộc để có thể chạy khi người dùng không đăng nhập nhưng máy chủ vẫn có Groq key. Lượt AI feedback vẫn qua API và `ai-router`.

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

- 16 chủ điểm, 800 bài chủ điểm.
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
