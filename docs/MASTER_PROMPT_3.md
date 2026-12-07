# EnVi Speak — MASTER PROMPT 3: AI SPEAKING ĐẠT B2 (CHỈ SỬA AI SPEAKING VÀ PHẦN LIÊN QUAN)

## 0. VAI TRÒ & CÁCH LÀM VIỆC
Bạn là kỹ sư full-stack làm việc trên repo EnVi Speak (Next.js 16, React 19, TypeScript, Dexie/IndexedDB, Supabase Auth, Vercel Hobby). Hãy ĐỌC CODE HIỆN TẠI trước khi sửa: src/app/ai-speaking/page.tsx, src/components/practice-recorder.tsx, src/lib/speaking-feedback.ts, src/lib/ai-client.ts, src/lib/ai-router.ts, src/app/api/conversation/route.ts, config/ai.json, trang /notebook, /progress, /conversation, /settings. Làm theo từng pha (mục 11), chạy lint + tsc + test + build sau mỗi pha, báo cáo thật những gì đã/chưa kiểm được.

## 1. MỤC TIÊU NGƯỜI DÙNG
Người học đang ở A2–B1 và muốn đạt B2 Speaking ở mức giao tiếp tự tin, mạch lạc, trôi chảy với người nước ngoài và dùng được trong công việc (Business Analyst / IT) lẫn đời sống. Mỗi lượt nói phải đưa người học tới câu: "Mình nói được, bị sửa đúng, nói lại tốt hơn, và nhớ được cụm đó."

## 2. RÀNG BUỘC BẮT BUỘC (KHÔNG ĐƯỢC PHÁ)
- 100% miễn phí: chỉ Vercel Hobby, Supabase free, provider AI free-tier (Groq, Gemini, OpenRouter free), Whisper chạy trong trình duyệt. Không thêm dịch vụ/API/thư viện trả phí.
- Không đưa secret/API key/service-role vào client, Git hay tài liệu. Chỉ NEXT_PUBLIC_* cho giá trị công khai.
- Giữ nguyên: 1.000 câu Reflex S-0001..S-1000 (test SHA-256), dữ liệu cũ Dexie, kiến trúc local-first, event append-only, đồng bộ outbox/cursor, ConnectionGate.
- Không màu đỏ, không điểm số gây áp lực trong lúc nói. Phản hồi lỗi: bản gốc nền vàng/gạch chân, bản sửa nền xanh nhạt.
- Học được ở chế độ khách (ghi âm, tự đối chiếu, Sổ tay cục bộ). AI mặc định TẮT, tùy chọn.
- Nút ≥ 44 px, mic ≥ 72 px, không tràn ngang ở 360/390/768 px, kiểm 1280/1366/1440 px, hỗ trợ bàn phím (Space mic, R nghe lại).
- PowerShell không dùng &&.
- KHÔNG tuyên bố "hoàn thành thực tế" cho mic/Whisper/iPhone/Brave/Edge khi chưa thử thiết bị thật. Playwright/unit test không thay mic thật.
- Mọi con số hạn mức (Groq, Gemini, OpenRouter, Vercel body size, thời gian chạy hàm) phải tra tài liệu chính thức hoặc đo thực tế tại thời điểm làm; KHÔNG dùng trí nhớ.

## 3. VÒNG LUYỆN NÓI CỐT LÕI (TỪ VIDEO "TỰ LÀM CÔ GIÁO ẢO")
Video dạy một vòng khép kín. App phải làm cả vòng trong MỘT màn hình, không bắt người học chuyển tab:
chọn chủ đề quen → nhận câu hỏi → nói và ghi âm → có bản chữ sửa được → nhận sửa lỗi → hiểu vì sao sai → có bản nói hay hơn nhưng dùng từ quen → ghi lỗi và cụm mới → nói lại → hôm sau lặp lại.
Ba điểm quyết định: (a) học từ lỗi của chính mình; (b) bản "hay hơn" giữ ý người học, dùng từ quen thuộc; (c) lặp lại cùng chủ đề 1–2 lần/ngày tới khi trôi chảy.

### 3.1. Luồng 6 bước trên một màn hình
1. CHỌN NHIỆM VỤ: chủ đề đời sống (30 chủ đề × A2/B1/B2 hiện có) | Monologue B2 | Workplace BA/IT (5 tác vụ) | Fluency 10 phút. Câu hỏi có nút "Nghe câu hỏi" (speechSynthesis của trình duyệt, miễn phí) để onset tính từ lúc câu hỏi kết thúc.
2. NÓI + GHI: đồng hồ, mic lớn. Ghi bằng MediaRecorder, ưu tiên codec nén (opus/webm ~24–32 kbps, mono) để nhẹ. Đo: onset (từ lúc câu hỏi kết thúc/bấm mic tới khi có giọng), thời lượng nói, số lần ngừng >3 giây, tổng số từ (WPM ước tính từ bản chép). Khi im >3 giây hiện chip gợi ý bằng tiếng Anh (không tiếng Việt mặc định). Quyền mic bị từ chối/hủy không làm nút kẹt (giữ timeout 12 giây).
3. CHÉP CHỮ — tự chọn engine theo thứ tự, ô chữ LUÔN sửa được và không bao giờ bị ghi đè bằng chuỗi rỗng:
   a. Whisper chạy TRONG TRÌNH DUYỆT (transformers.js hoặc whisper-web, model nhỏ tiếng Anh như Xenova/whisper-tiny.en hoặc base.en, WASM/WebGPU nếu có), chạy trong Web Worker, tải model một lần rồi cache (Cache API/IndexedDB), có thanh tiến trình tải và nút "Tải mô hình giọng nói (~vài chục MB, một lần)". Đây là engine MẶC ĐỊNH vì chạy được trên Brave/Edge/iPhone mà không cần key và không tốn hạn mức server. Chạy được cả cho khách. Phải đo tốc độ/độ chính xác thật trên điện thoại và nêu rõ giới hạn.
   b. Groq Whisper (whisper-large-v3-turbo) qua /api/conversation: nhanh và chính xác hơn, chỉ cho CHỦ SỞ HỮU đã đăng nhập (xem mục 8), tùy chọn.
   c. SpeechRecognition của trình duyệt nếu có (không tôn thờ; Brave thường không có).
   d. Nhập tay/dán/đọc chính tả/copy lệnh AI ngoài.
   Khi engine lỗi (thiếu key, 400, 429, 503, JSON hỏng, timeout, chưa đăng nhập, model chưa tải): KHÔNG xóa audio hoặc bản chép, hiện lý do cụ thể một dòng, tự rơi xuống engine kế tiếp. Chỉ hiện MỘT thông báo trạng thái duy nhất (hiện đang có 2 thông báo vàng lặp nhau — gộp lại) và nút mic không được trông như bị vô hiệu khi vẫn dùng được.
   Thêm bước "Nghe lại và soát bản chép" có ghi chú: nhận dạng giọng có thể tự sửa hộ lỗi ngữ pháp nên bản chép phải được người học đối chiếu với điều mình thực sự đã nói trước khi gửi AI.
4. GÓP Ý BẰNG ĐÚNG MỘT LẦN GỌI AI (gộp 3 lệnh của video để tiết kiệm hạn mức). Một lượt trả JSON theo Zod (mở rộng src/lib/speaking-feedback.ts, giữ tương thích các trường cũ understood, corrected_text, errors, natural_version, reuse_phrase, vocab, confidence):
   - understood: AI hiểu người học muốn nói gì (1 câu).
   - corrected_text: bản sửa tối thiểu, GIỮ Ý người học.
   - errors: tối đa 3 lỗi ưu tiên, mỗi lỗi: original, fixed, rule (giải thích ngắn tiếng Việt), example, category (grammar/word choice/collocation/connector/ending sound…).
   - natural_version: bản "hay hơn" nhưng dùng từ quen thuộc (ưu tiên danh sách 3.000 NGSL), không biến thành văn cao siêu.
   - reuse_phrase: 1 cụm đáng học thuộc để dùng lại.
   - vocab: từ/cụm mới; app TỰ đánh dấu "mới" bằng cách so với tập từ người học đã biết trong 3.000 từ (không để AI tự phán).
   - framework_check (chỉ Monologue/Workplace): mỗi thành phần của khung có/không + 1 câu nhận xét (mục 5, 6).
   - confidence.
   Mặc định hiển thị tối đa 3 ý, chi tiết mở bằng details. "Hỏi kỹ hơn về lỗi này" là lần gọi AI thứ hai, CHỈ khi người học bấm (tương ứng bước 5 của video). Prompt hệ thống phải bắt AI: không chấm điểm số, không dùng ngôn từ áp lực, giữ giọng khích lệ, ưu tiên lỗi ảnh hưởng nghe hiểu hơn lỗi nhỏ.
5. NÓI LẠI: nút "Nói lại — ẩn mẫu". Sau lần 2 hiển thị so sánh lần 1 vs lần 2 theo thông số ước tính (WPM, onset, số lần ngừng, số lỗi đã tái phạm), giọng điệu tích cực, không điểm số.
6. LƯU: từ/lỗi vào Sổ tay (hợp nhất theo kind+content), gắn nhãn cổng B2 liên quan. Sổ tay gom lỗi lặp lại thành "Top 5 lỗi hay mắc", bắt NÓI TO câu đã sửa để ôn (Luyện lại nhanh). Chủ đề/nhiệm vụ được hẹn quay lại sau 1, 3 và 7 ngày (hiện ở trang Hôm nay), dùng lịch đơn giản hoặc FSRS sẵn có. Nút "Luyện lại 5 câu" phải ghi event buổi học ngay khi hoàn thành buổi (hiện lịch sử buổi có vẻ chỉ ghi khi bấm Luyện lại — sửa và kiểm tra ở /progress).

### 3.2. Đường miễn phí cuối cùng khi AI hết hạn mức
- "Sao chép lệnh nhờ AI": tạo prompt kèm bản chép + yêu cầu trả đúng định dạng JSON/khối văn bản có cấu trúc để dán vào ChatGPT/Gemini web miễn phí.
- Ô "Dán kết quả AI": parser Zod chịu lỗi (JSON-or-repair) đọc kết quả và đưa vào cùng giao diện góp ý + Sổ tay. Vòng học KHÔNG BAO GIỜ phụ thuộc hoàn toàn vào một dịch vụ.
- "Tự đối chiếu" (không AI): so bản chép với câu mẫu/khung, người học tự đánh dấu.

## 4. 5 CỔNG NGHIỆM THU B2 — MỖI CỔNG CÓ BẰNG CHỨNG RIÊNG
Tạo "Hồ sơ B2" (trang /milestones hoặc tab trong /progress). Mỗi cổng có: định nghĩa, danh sách bằng chứng (bản ghi + bản chép + thông số + nhãn tiêu chí + ngày), trạng thái Chưa bắt đầu / Đang tích lũy / Đủ bằng chứng. QUAN TRỌNG: trạng thái "Đủ bằng chứng" do NGƯỜI HỌC hoặc NGƯỜI NGHE xác nhận theo checklist, KHÔNG BAO GIỜ do AI hay nhận dạng giọng tự quyết; app không phát chứng chỉ hay điểm phát âm. Mỗi bản ghi lưu event với trường criterion = monologue | interaction | workplace | fluency | intelligibility.

### Cổng 1 — Monologue 2–3 phút
Bài nói liên tục 2–3 phút về ý kiến. Khung: Ý kiến → Lý do (≥2) → Ví dụ cụ thể → Từ nối (however, for example, on the other hand, as a result, in addition…) → Kết luận. Ngân hàng đề B2 (≥30 đề: công nghệ, công việc, học tập, đời sống). Ghi nhận: thời lượng, WPM, số từ nối dùng (đếm bằng danh sách cục bộ), có đủ thành phần khung không (framework_check). Bằng chứng đạt = ≥1 bản ghi 2–3 phút có đủ 4 thành phần, người học xác nhận sau khi tự nghe lại.

### Cổng 2 — Interaction 15–20 phút
Giữ trong /conversation (Free Talk/Coach/Mission). AI Speaking KHÔNG tự làm cổng này nhưng phải cung cấp chung bộ đo và nút "Ghi buổi tương tác". Trong phiên 15–20 phút, ghi checklist tích tay/ghi nhận: số lần HỎI LẠI khi chưa hiểu (Could you repeat…? Do you mean…?), số lần XÁC NHẬN Ý (So what you're saying is…), số lần NÓI VÒNG khi quên từ (It's something that…, I mean…, like a…). Mỗi mục có chip gợi ý cụm tiếng Anh. Bằng chứng đạt = ≥1 phiên 15–20 phút có đủ 3 hành vi, người học (hoặc đối tác) xác nhận.

### Cổng 3 — Workplace BA/IT, 5 tác vụ (mỗi tác vụ ≥10 tình huống, 90–120 giây, khung riêng)
1. Báo cáo tiến độ: trạng thái → việc đã xong → vướng mắc → bước tiếp theo → thời hạn.
2. Hỏi đào sâu requirement: câu hỏi mở → hỏi làm rõ → hỏi ví dụ/ngoại lệ → tóm tắt lại → hỏi ưu tiên.
3. Chốt lại ý khách (confirm/recap): nhắc lại yêu cầu → xác nhận hiểu đúng → nêu điểm còn mở → hành động tiếp theo.
4. Phản biện/từ chối lịch sự: ghi nhận ý → nêu lo ngại/lý do → đề xuất phương án thay thế → giữ quan hệ.
5. Giải thích luồng và rủi ro cho người không rành kỹ thuật: bức tranh tổng thể → các bước đơn giản (ví von nếu cần) → rủi ro → hệ quả → cách giảm thiểu, không thuật ngữ khó.
Mỗi tác vụ: tình huống tiếng Anh ngắn + vai đối tác, khung hiện dạng chip, framework_check trong góp ý, cụm công sở nên dùng lại (đưa vào "Cụm từ của tôi" chứ KHÔNG vào pool 1.000 câu). Bằng chứng đạt = mỗi tác vụ ≥1 bản ghi đủ khung và người học xác nhận ≥ 5/5 tác vụ.

### Cổng 4 — Fluency & Latency (phiên 10 phút)
Chế độ chỉ ĐO, không góp ý giữa chừng. Chuỗi câu hỏi quen thuộc liên tiếp (nghe bằng TTS, đã được lọc để người học có ý để nói). Tiêu chí đạt: mọi onset ≤ 2 giây (tính từ lúc câu hỏi kết thúc tới khi có giọng, dùng VAD/RMS đơn giản), tối đa 2 lần ngừng >3 giây, 0 từ tiếng Việt. Số từ tiếng Việt KHÔNG đếm tự động; người học/người nghe rà bản ghi và nhập số. Hiển thị bảng onset từng lượt và đánh dấu lượt vượt 2 giây bằng nền vàng (không đỏ). Phiên 10 phút phải chia audio thành đoạn nhỏ (theo từng câu hỏi) để không vượt giới hạn body/thời gian của Vercel Hobby khi gửi Groq; mặc định chép bằng Whisper trong trình duyệt và chỉ chép sau phiên. Bằng chứng đạt = ≥1 phiên đạt cả 3 tiêu chí, có số từ Việt do người rà nhập.

### Cổng 5 — Intelligibility
AI và nhận dạng giọng KHÔNG thể chấm cổng này. App chỉ: (a) chọn từ cốt lõi + từ có âm cuối khó (-s, -ed, -t, -d, -th) và trọng âm từ từ chính bài nói của người học bằng quy tắc/từ điển cục bộ, (b) cho người học tự nghe lại và tích checklist âm cuối/trọng âm, (c) xuất bản ghi kèm checklist để GỬI cho một NGƯỜI NGHE thật, (d) lưu kết quả người nghe nhập: "Nắm ý chính ngay lần đầu: Có/Không", từ nghe sai nếu có. Bằng chứng đạt = ≥1 người nghe xác nhận "Có" cho một bản ghi, kèm danh sách từ cần luyện lại.

## 5. TIẾN TRÌNH HỌC HỢP LÝ CHO A2/B1 → B2
- Tuần 1–2 (nền): chủ đề đời sống A2→B1, mục tiêu nói đều mỗi ngày 10–15 phút, vòng 6 bước, tập thói quen.
- Tuần 3–6: B1→B2, thêm Monologue (2 phút → 3 phút), thêm từ nối, bắt đầu 5 tác vụ Workplace.
- Tuần 7+: Fluency 10 phút hằng tuần, Interaction trong Free Talk, gửi bản ghi cho người nghe.
Trang Hôm nay gợi ý đúng 1 nhiệm vụ nhỏ ("Hôm nay: 1 chủ đề + 1 lượt Workplace") theo dữ liệu tích lũy, không dồn nhiều card. Đây là gợi ý tham khảo, không ép.

## 6. CHẤT LƯỢNG PHẢN HỒI AI (PROMPT HỆ THỐNG)
- Giữ ý người học; sửa tối thiểu; ưu tiên lỗi ảnh hưởng hiểu hơn lỗi nhỏ; tối đa 3 lỗi.
- natural_version dùng từ phổ biến; không lạm dụng từ học thuật.
- Giải thích bằng tiếng Việt ngắn, ví dụ tiếng Anh ngắn.
- Phản hồi theo trình độ A2/B1/B2 đã chọn và theo khung nhiệm vụ.
- Không bịa khả năng nghe: AI chỉ thấy BẢN CHÉP, không nghe âm thanh nên KHÔNG nhận xét phát âm; nói rõ điều này cho người học.
- Trả JSON đúng schema; có parse-or-repair và fallback khi hỏng.

## 7. DỮ LIỆU & ĐỒNG BỘ
- Tất cả ghi qua event append-only (UUID, profile, device, timestamp) vào Dexie, đồng bộ qua outbox khi đăng nhập Google; audio Blob chỉ ở thiết bị.
- Thêm store/trường nếu cần bằng migration Dexie an toàn, KHÔNG phá dữ liệu cũ, đọc tương thích ghi chú cũ speaking-note:*.
- Event mới: speaking_attempt (taskType, topic, level, durationMs, onsetMs, pauses3s, wpm, engine, criterion), feedback_viewed, retry_compare, gate_evidence (gate, status, confirmedBy: self|listener, note), listener_review.
- Tiến bộ (/progress) hiển thị chỉ số ước tính (RMS/STT), ghi rõ không phải chứng chỉ; thêm tiến độ 5 cổng.

## 8. BẢO MẬT & GIỮ MIỄN PHÍ
- /api/conversation (hội thoại + Groq STT) chỉ cho CHỦ SỞ HỮU: yêu cầu session Supabase hợp lệ và user ID khớp ENVI_AI_USER_ID (biến môi trường server, không public). Khách và tài khoản khác vẫn học được nhưng AI server trả 403 rõ ràng và app tự dùng Whisper trình duyệt + Tự đối chiếu. (Sửa lại việc đã bỏ gate Supabase cho STT: nó cho phép bất kỳ ai biết link dùng hết hạn mức Groq của bạn.)
- Giới hạn kích thước/độ dài audio, giới hạn theo user và theo IP, kiểm tra loại MIME, từ chối request quá lớn trước khi gọi provider.
- Bộ đếm ngân sách/ngày hiện lưu trong bộ nhớ tiến trình; trên Vercel serverless mỗi instance đếm riêng nên không giữ hạn mức. Chuyển sang lưu bền ở bảng Supabase (free, RLS chặt, chỉ server ghi) và giữ circuit breaker/cooldown.
- Giữ router Groq → Gemini → OpenRouter, timeout, cache, retry, fallback. Khi AI tắt: không gọi /api/conversation.
- Kiểm tra giới hạn Vercel Hobby (kích thước body, thời gian hàm) tại thời điểm làm và ghi con số đã xác minh vào tài liệu.
- Cung cấp .env.example không chứa secret.

## 9. UI/UX
- Một màn hình, câu tiếng Anh là tiêu điểm; thông tin phụ trong details; không nhồi card.
- Thanh trạng thái engine chép chữ gọn: "Đang dùng: Whisper trên máy / Groq / Trình duyệt / Nhập tay".
- Light/dark bằng design token sẵn có, không đỏ.
- Chẩn đoán (debug hoặc khi lỗi): hỗ trợ SpeechRecognition, trạng thái mic, size/MIME file ghi, engine đang dùng, trạng thái tải model Whisper.

## 10. KIỂM THỬ
- Unit test: schema Zod, parser dán kết quả AI, đếm onset/ngừng/WPM, đếm từ nối, so sánh lần 1/2, bộ đếm ngân sách bền, kiểm tra quyền chủ sở hữu, khóa SHA-256 1.000 câu vẫn xanh.
- Playwright: luồng 6 bước ở Luyện thường và Luyện với AI, fallback khi API 403/429/503/timeout/JSON hỏng, mock không có SpeechRecognition (Brave) vẫn mở được nhập tay/Whisper, không tràn ngang 360/390/768/1366, sáng/tối.
- Chạy: npm run lint · npx tsc --noEmit · npm test · npm run build · npx playwright test --workers=1.
- Phần cần kiểm tay thiết bị thật (liệt kê rõ là CHƯA xác nhận nếu chưa thử): Brave, Edge, iPhone/Safari; cho phép mic; ghi/dừng/nghe lại; bản chép trong và sau Dừng; Whisper trình duyệt (tải model, tốc độ trên điện thoại); Groq có/không có key; 429/timeout; echo, rút tai nghe, đổi mic, chuyển tab, cuộc gọi đến; đăng nhập Google trên URL Vercel thật và đồng bộ sang trình duyệt khác.

## 11. THỨ TỰ TRIỂN KHAI (làm từng pha, báo cáo cuối mỗi pha)
Pha A — Sửa vòng đang đứt: chép chữ đa engine với Whisper trình duyệt mặc định, gộp thông báo trạng thái, khóa endpoint AI cho chủ sở hữu, giới hạn audio, bộ đếm bền.
Pha B — Góp ý một lần gọi + schema mở rộng + "Hỏi kỹ hơn" + dán kết quả AI + so sánh lần 1/2 + Sổ tay top 5 lỗi + lịch quay lại 1/3/7 ngày + sửa ghi event buổi học.
Pha C — Monologue (ngân hàng đề, khung, đo từ nối) và 5 tác vụ Workplace BA/IT với khung framework_check.
Pha D — Phiên Fluency 10 phút (onset, ngừng >3 giây, nhập số từ Việt) và bằng chứng cổng 4.
Pha E — Hồ sơ B2 5 cổng, Interaction trong Free Talk, Intelligibility với xuất bản ghi + nhập kết quả người nghe.
Pha F — Cập nhật MASTER PROMPT/README/hướng dẫn triển khai, .env.example, chạy toàn bộ kiểm thử, liệt kê rõ phần chưa thử trên thiết bị thật.

## 12. TIÊU CHÍ HOÀN THÀNH
Người học mở URL Vercel (kể cả Brave, không có SpeechRecognition), nói một câu, thấy bản chép tự điền (Whisper trình duyệt), nhận một góp ý dễ áp dụng, nói lại, lưu vào Sổ tay, và thấy lượt này nằm trong Tiến bộ. Mỗi cổng B2 có nơi lưu bằng chứng riêng. Không dịch vụ trả phí nào được thêm. Không secret nào lộ. Mọi phần chưa thử thiết bị thật được ghi rõ là chưa xác nhận.