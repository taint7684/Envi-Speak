# P0 — Audit & quyết định

## Trạng thái P0

P0 hoàn thành 100% trong phạm vi được giao: kiến trúc đã chốt, mic laptop đã kiểm chứng, các provider đã có kết quả probe và model runtime được pin. Không xây tính năng học. Hai việc deferred: (a) mic điện thoại thật — đầu P1; (b) Gemini quota — verify trong console khi P3 bật AI. P0 không làm hoặc test điện thoại; ưu tiên laptop.

## 1. Người học nhìn thấy gì

- Repo hiện tại chưa có ứng dụng học; có tài liệu P0 và các công cụ kiểm tra tạm thời.
- Chưa có màn hình sản phẩm; trang thử mic có screenshot kỹ thuật desktop/mobile giả lập.
- Kết quả P0: chốt phương án tạo mới Next.js PWA, rồi triển khai P1 sau khi chủ dự án duyệt báo cáo.
- Đã bổ sung trang thử kỹ thuật tại `/dev/mic-test/`; trang này không thuộc tính năng học và chỉ dùng để kiểm tra mic/VAD/audio.
- Đây là ngoại lệ P0 được cho phép tại mục 12 (“trang thử tối thiểu nếu cần”); ở P1 phải ẩn hoặc feature-flag, không coi là màn học.
- Đã thêm `scripts/measure-ai-limits.mjs`; chủ dự án đã chạy hai lần và gửi kết quả probe, được tổng hợp ở mục 4. Key vẫn do chủ dự án giữ local.

## 2. Bản đồ repo / module / route hiện tại

| Thành phần | Trạng thái | Quyết định |
| --- | --- | --- |
| Code ứng dụng học | Không có | P1 tạo mới |
| `docs/references/` | Chưa có | Bổ sung tài liệu phương pháp trước P1 |
| Route/UI | Chưa có app; có trang tĩnh thử mic P0 tại `/dev/mic-test/` | P1 tạo lát dọc `Hôm nay`, `Luyện`, `Tiến bộ`, `Cài đặt`, `Reflex`, màn nói; ẩn/flag trang thử |
| Supabase schema | Không có | P1 tạo migration idempotent, RLS owner-only, Storage ghi âm riêng tư |
| IndexedDB/Dexie | Không có | P1 chọn làm nguồn local-first |
| Nội dung | Không có | P1 tạo `[MOCK]`/20 câu thật theo lô duyệt; P7 hoàn thiện 1.000 câu |
| Cấu hình AI | Có `config/ai.json`, `.env.example` và kết quả probe do chủ dự án cung cấp | Model pin; quota chỉ ghi theo số đo; Gemini giữ trạng thái chưa xác minh |
| CLAUDE.md / AGENTS.md / .cursorrules | Không có | P1 thêm quy tắc đọc Master Prompt và giới hạn phase |

## 3. Kiểm tra license / nguồn

| Mục | Kết quả P0 | Quyết định |
| --- | --- | --- |
| NGSL | Trang chính thức công bố NGSL 2.809 từ và các list bổ sung; “free”/Creative Commons, dùng thương mại theo trang tải chính thức | Cần xác nhận đúng SPDX/license trên từng tệp tải xuống trước P7. Không nhập danh sách khi chưa lưu bằng chứng license và credit |
| PDF đính kèm: `1000 Cụm từ thông dụng.pdf` | File nguồn do người dùng cung cấp; metadata ghi người tạo là PHAN NGỌC LỢI, thư mục/sưu tầm; 28 trang; trích tạm ra 44.269 ký tự/1.848 dòng; tiêu đề 17 mục, gồm thành ngữ, chào hỏi, du lịch, tiền bạc, giao tiếp, sức khỏe, công việc…; sơ bộ trích 878 dòng nghiêng phía tiếng Anh, chưa đủ bằng chứng xác nhận đúng 1.000 cụm và chưa có ghi chú license trong file | Quyết định chính thức: Chủ dự án xác nhận có quyền sử dụng PDF ‘1000 Cụm từ thông dụng’ và cho phép viết lại thành câu gốc trong app. Sẽ dùng làm nguồn chính để dẫn xuất nội dung, không copy nguyên văn. |
| Pexels | Trang license chính thức cho phép tải/dùng tự do, cho phép chỉnh sửa; không yêu cầu attribution; cấm bán bản chưa sửa đổi, ngụ ý xác nhận thương hiệu và tái phân phối trên kho ảnh | Chỉ dùng ảnh Pexels đã xác minh từng ID, lưu nguồn/credit và kiểm duyệt mô tả |
| Unsplash | Không truy xuất được trang license do chặn 401 trong môi trường P0 | Chưa chọn làm nguồn chính; P0 chặn việc khẳng định license; P1 kiểm tra trực tiếp từ máy trình duyệt/thư viện |
| YouTube | IFrame API xác nhận embed, phát/tua/loop; không dùng API để lấy/sao chép audio/transcript | Chỉ cho người dùng dán link, kiểm oEmbed và cung cấp audio-companion offline khi embed lỗi |

## 4. AI free tier / model

Chủ dự án đã chạy script local và cung cấp kết quả đo. **Cổng AI: ĐẠT ở mức dùng được (Groq verified, OpenRouter verified-tertiary, Gemini unverified).** Số dưới đây là kết quả lần chạy mới nhất do chủ dự án cung cấp; quota/account có thể thay đổi.

| Thứ tự | Provider/model pin | Kết quả probe | Quota quan sát | Quyết định |
| --- | --- | --- | --- | --- |
| Primary | Groq `openai/gpt-oss-20b` | 5/5 OK; p50 426 ms, p95 2059 ms | RPM n/a; RPD 1000; TPM 8000; TPD n/a | Pin làm model mặc định vì đây là model được probe thành công ở lần gần nhất. Không đổi sang `llama-3.3-70b-versatile` chưa được xác minh trong kết quả hiện có. |
| Secondary | Gemini `gemini-flash-latest` | 0/5; lần trước HTTP 503 overload, lần này timeout/aborted | RPM/RPD/TPM/TPD chưa đo được | `quota_unverified: true`; không kết luận lỗi key. **Gemini cần verify console khi P3 bật AI; không chặn P0–P2.** |
| Tertiary | OpenRouter `~recursive/flint-latest:free` | 5/5 OK; p50 741 ms, p95 1154 ms | Free RPD 50; lần probe ghi 5/50 đã dùng; RPM/TPM/TPD n/a | Chỉ fallback khi cả Groq và Gemini lỗi. |
| Dev only | Ollama | Không probe | Không áp dụng | Chỉ dùng local dev; không đưa vào production routing. |

Lần đo trước Groq tự chọn `allam-2-7b` (RPD 7000, p50 174 ms); lần gần nhất tự chọn `openai/gpt-oss-20b` (RPD 1000, TPM 8000, p50 426 ms). Đây là lý do pin model để kết quả không đổi ngầm. `openai/gpt-oss-20b` được chọn thay vì ví dụ `llama-3.3-70b-versatile` vì model này đã chạy thành công 5/5 ở lần mới nhất; không tự đổi khi chưa probe.

Kiểm tra tài liệu chính thức đã xác nhận Groq có tổ chức giới hạn theo RPM/RPD/TPM/TPD/ASH/ASD; Gemini tính hạn mức theo RPM/TPM/RPD và giới hạn còn phụ thuộc tài khoản/dự án; OpenRouter có credit/budget/rate limit, trong đó free-model daily requests cần kiểm theo key.

Chốt cấu trúc thay thế an toàn:

| Vai trò | Thứ tự dự kiến | Lý do |
| --- | --- | --- |
| STT | Groq Whisper → Web Speech | Groq nhanh và model whisper; Web Speech giữ AI-off |
| Realtime LLM | Groq → Gemini Flash → OpenRouter `:free` → Ollama dev | Độ trễ là ưu tiên; Ollama không phụ thuộc cloud |
| Rubric/JSON | Gemini Flash → Groq → OpenRouter | Tách khỏi model sinh nội dung để tránh tự đánh giá |
| Vision | Gemini Flash vision → bộ ảnh có sẵn | Đường thay thế không cần AI |
| Sinh nội dung | Gemini → Groq/OpenRouter | Chỉ chạy bằng script, lưu JSON, không sinh trực tiếp ở UI |
| TTS | Audio tĩnh + Edge TTS fallback + Web Speech | Ổn định offline quan trọng hơn giọng cloud |
| VAD | `@ricky0123/vad-web` → RMS | Giữ đo latency ở client |

Thứ tự ưu tiên probe/runtime: **Groq → Gemini → OpenRouter**. `scripts/measure-ai-limits.mjs` mặc định dùng model pin trong `config/ai.json`/`.env.local`; tự dò chỉ khi bật `AI_PROBE_AUTO_DISCOVER=1` cho dev probe. Production không tự dò model. Script gửi tối đa 3–10 request ngắn tuần tự/provider (mặc định 5), đo latency p50/p95. Các quota `n/a` phải xem console; script không tạo tải để suy ra quota.

## 5. Audit vi phạm mục 3

Không có code cũ nên không phát hiện luồng VI→EN hiện hữu.

| Quy tắc | Trạng thái trong repo | Hành động |
| --- | --- | --- |
| Không hiện tiếng Việt khi nói | Chưa có UI | P1 thiết kế cue/kích thích bằng Anh/hình; `vi_hint` chỉ mở sau nút |
| Không bài VI→EN | Chưa có code | Chỉ có mẫu cho AI-off nếu cần, feature flag |
| Không đỏ/điểm khi nói | Chưa có UI | Thiết kế sau lượt/phiên, màu xanh/vàng |
| AI mặc định | Chưa có | Mặc định “Luyện thường” |
| Tắt AI = không gọi AI | Chưa có | Test 0 request AI ở P1/P3 |

## 6. Quyết định GIỮ / SỬA / ẨN

- **GIỮ:** kiến trúc local-first, App Router, Dexie, event append-only, 70% thời gian nói, 180 ngày theo ngày học thực tế, AI-off cho mọi module.
- **SỬA:** mọi số hạn mức AI, model và giá phải lấy runtime hoặc docs chính thức; không hardcode số chưa xác minh.
- **ẨN:** Reading P8; social/ranking/IELTS; mọi luồng dịch Việt→Anh nếu xuất hiện ở code tương lai.
- **KHÔNG GIỮ CHO P1:** video YouTube tải xuống, dashboard phức tạp, prompt truyền thẳng provider từ component.

## 7. Lộ trình P1–P8

Ước lượng kỹ thuật ban đầu, chưa tính thời gian chủ dự án duyệt nội dung:

| Phase | Phạm vi | Ước lượng | Cổng ra |
| --- | --- | --- | --- |
| P1 | Nền tảng, design system, PWA, Dexie/sync, 20 câu, mic/VAD cơ bản | 2–3 tuần | 5 câu desktop → 2 câu offline trên điện thoại → đồng bộ đúng |
| P2 | 100 câu/10 pack, 6 bước Reflex, FSRS, Hôm nay, Voice Diary | 2–3 tuần | 10′/30′ chạy AI-off |
| P3 | Hội thoại thường/AI, Router, Free Talk/Coach/Mission | 2–3 tuần | Fallback và AI-off đã test |
| P4 | 16+ bộ Picture Talk, 4 mức, 4/3/2 | 1–2 tuần | Ảnh đã biết và ảnh mới đều nói được |
| P5 | 12 shadowing/Retell, YouTube fallback, loop A–B | 2 tuần | 3 nấc chạy trên điện thoại |
| P6 | Mirror, Real-World, đánh giá, PWA push, North Star | 2 tuần | Dashboard tiến bộ theo chính mình |
| P7 | 1.000 cụm/câu thông dụng, ưu tiên nguồn PDF đính kèm sau khi duyệt quyền sử dụng; 52 ảnh, 60 shadowing, 60 mission | 4–6 tuần theo lô duyệt | Validator chỉ tính `approved`; P7 ghi đúng nguồn và số lô đã duyệt |
| P8 | 90 bài Reading và nghiệm thu tổng | 2–3 tuần | Speaking không suy giảm sau Reading |

## 8. Truy vết yêu cầu → phase

| Yêu cầu | Phase |
| --- | --- |
| PWA local-first, Supabase, Dexie, đồng bộ event | P1 |
| 1000 cụm/câu, Reflex, FSRS, 6 bước | P2 lấy lô đầu từ PDF sau khi duyệt; P7 mở rộng đủ nguồn |
| Hội thoại thường/AI, Router, chống sập | P3 |
| Picture Talk và 4/3/2 | P4 |
| Shadowing/Retell | P5 |
| Mirror/Real-World/lộ trình/đánh giá/nhắc nhở | P6 |
| Nội dung đủ 52 ảnh/60 mission/1.000 cụm/câu | P7 |
| Reading 90 bài | P8 |
| UI mobile-first, dark/light, WCAG 2.2 AA | P1 trở đi, cổng lại mỗi phase |

## 9. Rủi ro free tier

- Groq/Gemini/OpenRouter có thể đổi model, quota hoặc chính sách sử dụng; không đặt số trong code.
- Edge TTS không chính thức và có thể đổi/hỏng; audio tĩnh là fallback bắt buộc.
- Web Speech có độ chính xác/codec khác nhau theo thiết bị.
- Supabase free có thể tạm dừng project sau thời gian không hoạt động; P6/P1 cần cron ping/GitHub Actions.
- 30–60 phút STT + 60–100 lượt LLM/ngày có thể vượt free tier thực tế; cache và circuit breaker là bắt buộc.
- P2/P7 cần pipeline nội dung có duyệt; không sinh cả bộ cùng lúc.

## 10. Việc chủ dự án cần làm tay

### A. Tạo thư mục tài liệu tham khảo

1. Mở thư mục repo trong VS Code.
2. Tạo `docs/references/`.
3. Đặt các tài liệu phương pháp đã có vào thư mục này.
4. Giữ nguyên tên file để có thể truy vết.
5. Kết quả đúng: thư mục có ít nhất 1 tệp tham chiếu và không nằm trong code.

### B. Chuẩn bị provider AI

Không gửi API key cho AI.

#### Đo hạn mức bằng script P0

1. Mở thư mục repo trong VS Code.
2. Chọn **Terminal → New Terminal** (PowerShell).
3. Gõ `Copy-Item .env.example .env.local` rồi nhấn Enter.
4. Trong Explorer, mở `.env.local`; điền các key do chính bạn tạo vào `GROQ_API_KEY=`, `GEMINI_API_KEY=`, `OPENROUTER_API_KEY=`. Không gửi hoặc dán key vào chat. Model IDs mặc định đã pin trong `.env.example`; đổi chỉ khi chủ động muốn probe model khác.
5. Lưu `.env.local`. File này được `.gitignore` loại khỏi Git; chỉ `.env.example` không chứa secret được theo dõi.
6. Trong terminal, kiểm tra Node bằng `node --version` (cần Node 18 trở lên).
7. Chạy `node .\scripts\measure-ai-limits.mjs`.
8. Chờ script thử theo thứ tự Groq → Gemini → OpenRouter. Mặc định tối đa 5 request ngắn/provider; không phải load test. Model discovery mặc định tắt; chỉ bật cho dev probe bằng `AI_PROBE_AUTO_DISCOVER=1`.
9. Đọc bảng Markdown ngay trong terminal. `n/a` nghĩa là provider không trả quota đó qua API/header; kiểm tra trang Limits/Usage trong tài khoản, nhất là Gemini.
10. Bảng bạn vừa gửi đã được ghi vào `config/ai.json`. Nếu đo lại sau này, chỉ dán **bảng kết quả** (không key, không file `.env.local`) để cập nhật tiếp.

Nếu key nào chưa có, để trống; provider đó hiện `SKIPPED`. Script không lưu/hiển thị key. Kết quả thành công không tự chứng minh endpoint/model là miễn phí theo tier tài khoản — đối chiếu billing/quota hiện tại.

### C. Chuẩn bị Supabase

1. Mở Supabase và tạo project.
2. Chọn region gần Việt Nam nhất.
3. Mở Project Settings → API → copy `Project URL` và `anon/public key`.
4. Không copy `service_role key` vào ứng dụng.
5. Sau P1 chạy migration từ hướng dẫn repo.
6. Mở Table Editor kiểm tra bảng events, settings và user-linked tables.
7. Mở Storage kiểm tra bucket ghi âm riêng tư chưa public.

### D. Chuẩn bị Vercel

1. Mở Vercel và import GitHub repo.
2. Chọn Next.js.
3. Thêm biến môi trường server-side từ `.env.example`.
4. Deploy bản P1.
5. Mở URL trên Chrome desktop và điện thoại thật.

### E. Kiểm tra thiết bị

1. Chạy `python -m http.server 3000 --bind 0.0.0.0` trong thư mục repo.
2. Mở `http://localhost:3000/dev/mic-test/` trên Chrome desktop.
3. Bài test laptop đã được chủ dự án chạy: bật mic, nói “Hello, this is a test”, dừng và phát lại đều OK.
4. Trang hiển thị 5943 ms; đây là thời gian từ lúc bấm **Bật mic** đến lúc VAD phát hiện giọng. Do người test đợi vài giây mới nói, số này **không phải onset latency theo định nghĩa dự án** (audio cue kết thúc → VAD nhận giọng). P1 cần đo lại bằng mốc bắt đầu đúng.
5. Điện thoại thật chưa test do chưa thu xếp cùng Wi-Fi; cổng này dời sang đầu P1. Ưu tiên laptop trước, điện thoại test sau.

### F. Kiểm tra mở rộng P1

1. Mở app P1 trên Chrome desktop.
2. Cấp quyền mic và chạy 1 lượt nói.
3. Mở cùng tài khoản/URL trên điện thoại Android hoặc iOS.
4. Ghi báo cáo: model thiết bị, hệ điều hành, trình duyệt, trạng thái mic, latency VAD, codec ghi âm.
5. Đây là cổng bắt buộc mà AI không thay thế.

## 11. Bảng tương đương AI-off P0

| Tính năng tương lai | Bản có AI | Bản AI-off |
| --- | --- | --- |
| Hội thoại | Free Talk/Coach/Mission | Kịch bản rẽ nhánh, mục tiêu và biến cố có sẵn |
| Phản hồi | Phân tích/rubric AI | So mẫu, checklist, tự đánh giá can-do |
| Vision | Gemini mô tả ảnh của tôi | 52 bộ ảnh có sẵn |
| STT | Groq Whisper | Web Speech API |
| TTS | Edge TTS cloud | Audio tĩnh/TTS cục bộ hoặc Web Speech |
| Retell | AI phản hồi 3 ý | Câu mẫu/checklist 3 mức |
| Rubric | AI CEFR 1–5 | Tự đánh giá theo checklist |

## 12. Test P0

### Bảng cổng P0 bổ sung

| Tiêu chí | Trạng thái | Bằng chứng |
| --- | --- | --- |
| Có route trang thử mic rõ ràng | Đạt | `/dev/mic-test/` tại `dev/mic-test/index.html` |
| Bật mic / nghe / VAD desktop | Đạt (Chrome desktop, chủ dự án test thật) | Bật mic OK; nói “Hello, this is a test”; VAD phát hiện giọng |
| Dừng và phát lại desktop | Đạt (Chrome desktop, chủ dự án test thật) | Dừng OK, phát lại OK |
| Onset latency theo định nghĩa dự án | Chờ đo lại ở P1 | 5943 ms tính từ lúc bấm mic đến lúc VAD thấy giọng; người test đợi vài giây mới nói nên không phải cue-end → speech-onset latency |
| Điện thoại thật | Không làm ở P0; để đầu P1 | Theo ưu tiên hiện tại: tập trung hoàn tất laptop trước; điện thoại test sau |
| Cổng AI | Đạt ở mức dùng được: Groq verified, OpenRouter verified-tertiary; Gemini unverified | Kết quả probe chủ dự án cung cấp; xem bảng chi tiết ở mục 4 |
| Verify Gemini quota | Deferred tới P3; không chặn P0–P2 | Probe trước 503 overload, lần mới timeout/aborted; xem quota console khi P3 bật AI |

### Kết quả trang thử mic

- **Đường dẫn:** `/dev/mic-test/`
- **Cách mở:** chạy `python -m http.server 3000 --bind 0.0.0.0` tại thư mục repo, mở `http://localhost:3000/dev/mic-test/` trên desktop hoặc địa chỉ IP LAN trên điện thoại.
- **Trang đã có:** nút Bật mic/Dừng, trạng thái aria-live, sóng âm bằng RMS, MediaRecorder ghi audio, phát lại bằng `<audio>`, và onset latency cơ bản bằng `performance.now()`.
- **Test laptop thật do chủ dự án báo:** Windows + Chrome desktop + `localhost:3000/dev/mic-test/`; bật mic OK, nói câu thử, dừng OK, phát lại OK. Đây là test thật do chủ dự án chạy, không phải giả lập.
- **Onset latency hiển thị:** 5943 ms. Đo từ lúc nhấn Bật mic tới lúc VAD nhận giọng sau khi người test chờ vài giây; không dùng làm latency chuẩn của app. P1 phải bắt đầu đồng hồ tại lúc audio cue kết thúc rồi đo tới voice onset VAD.
- **Playwright desktop:** tải trang thành công ở `1280×800`; hai nút, trạng thái, thanh mức âm và player phát lại hiển thị.
- **Playwright mobile giả lập:** tải thành công ở viewport iPhone 13; layout không tràn ngang, nút có kích thước chạm; đây chưa phải test mic trên điện thoại thật.
- **Screenshot desktop:** [`docs/screenshots/p0-mic-test-desktop.png`](screenshots/p0-mic-test-desktop.png)
- **Screenshot mobile viewport giả lập:** [`docs/screenshots/p0-mic-test-mobile.png`](screenshots/p0-mic-test-mobile.png)
- **Điện thoại thật:** chưa test; hoãn sang đầu P1 vì chưa thu xếp thiết bị cùng Wi-Fi.

| Hạng mục | Kết quả |
| --- | --- |
| Đọc toàn bộ MASTER_PROMPT | Đạt |
| Repo scan | Chưa có app; có docs, trang thử mic P0 và script đo hạn mức |
| Tìm docs/references | Chưa có |
| Tìm manifest/framework | Chưa có |
| Tìm schema Supabase | Chưa có |
| Kiểm tra PDF `1000 Cụm từ thông dụng.pdf` | Đã đọc 28 trang và trích dữ liệu; metadata ghi PHAN NGỌC LỢI; chủ dự án đã xác nhận quyền sử dụng và cho phép viết lại dẫn xuất, không copy nguyên văn |
| Kiểm tra license tài liệu chính thức | NGSL/Pexels đã có bằng chứng sơ bộ; Unsplash chặn truy vấn; cần xác minh lại trong P1 |
| Gọi provider thực tế | Đạt với Groq và OpenRouter theo kết quả chủ dự án cung cấp; Gemini chưa xác minh |
| Kiểm tra script đo AI | `node --check` và smoke test không key đạt; không phát sinh request mạng trong lần kiểm tra của agent |
| Mic/VAD trên desktop thật | Đạt theo test chủ dự án báo; onset latency cần đo lại theo mốc cue-end |
| Mic/VAD trên điện thoại thật | Chờ xác minh; dời sang đầu P1 |
| Screenshot QA trang thử | Desktop 1280×800 và mobile viewport Playwright đã chụp; chưa thay thế duyệt điện thoại thật |
| Thay đổi P0 | Không làm app học; chỉ thêm trang thử mic và script probe AI được yêu cầu |

## 13. Hạn chế, rủi ro, đề xuất

- **Deferred (1):** mic điện thoại thật — test đầu P1; hiện không làm điện thoại, ưu tiên laptop.
- **Deferred (2):** Gemini quota — verify trong console khi P3 bật AI; lỗi 503/timeout không được hiểu là lỗi key. Không chặn P0–P2.
- Chủ dự án đã xác nhận quyền sử dụng PDF và cho phép viết lại dẫn xuất nội dung; P7 vẫn phải xác nhận số lượng cụm thực tế, kiểm trùng, kiểm từ và duyệt từng lô trước khi đưa vào ngân hàng `approved`.
- P7 không được tính PDF là đã đủ 1.000 cụm chỉ dựa tên file; chỉ những cụm đã dẫn xuất, kiểm trùng, kiểm từ và người dùng duyệt mới được tính.
- P0 đề xuất P1 bắt đầu bằng Next.js PWA + Dexie + design system + 20 câu approved thật/mock được nhãn rõ; chưa thực hiện P1 trước khi duyệt.
- `config/ai.json` đã pin model và lưu kết quả probe hiện có; không tự đổi model/quota khi chưa có phép đo mới.

**Hoàn thành P0 — sẵn sàng P1. Còn 2 việc deferred: (a) mic điện thoại thật — đầu P1; (b) Gemini quota verify — P3.**
