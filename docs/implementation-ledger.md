# EnVi Speak — Implementation Ledger (MASTER PROMPT 4)

## WP0 — KIỂM TOÁN NHANH (3 dòng mỗi chức năng)

| Chức năng | Đang có gì | Lệch/thiếu gì | Sẽ sửa gì |
|---|---|---|---|
| Hôm nay (/)| TodayDashboard hiển thị 1 nút Bắt đầu + 1 liên kết nói gợi ý + progress | Vẫn có hero-card lớn chiếm không gian; chỉ 1 card Tiến bộ; chưa có vòng tiến trình rõ ràng | Làm lại theo khung thống nhất: 1 nút Bắt đầu lớn + vòng tiến trình + đúng 1 nhiệm vụ gợi ý |
| Luyện nói (AI Speaking) | 1 màn hình, 6 bước, chép đa engine, gộp thông báo, so sánh lần 1/2 | Bố cục xếp chồng dọc, phải cuộn để thấy ô chép chữ/nút lưu; thanh 9 tab ngang ở app-shell; input/select kiểu mặc định | Làm lại UI theo WP2: layout 2 cột desktop, stepper 6 bước, form thống nhất, thanh hành động dính đáy |
| Cụm từ phản xạ (/flashcards) | StudyDeck mode="conversation", flashcard FSRS, trắc nghiệm, mốc 50 câu | Giao diện đã ổn, nhưng chưa có khung thống nhất với các trang khác | Giữ logic, áp dụng form component統 nhất, điều hướng menu trái |
| Talk Picture (/picture-talk) | 54 ảnh Pexels, 4 cấp độ, bài 4/3/2, đếm từ/dừng tự nhập | Dàn trang rời rạc, ảnh chiếm bên trái, điều khiển lẻ | Layout 2 cột desktop, form thống nhất, thanh hành động gọn |
| Free Talk AI (/conversation) | Free/Coach/Mission, ghi âm, AI trả lời (chủ sở hữu), InteractionEvidence | AI chỉ cho chủ sở hữu, khách học được nhưng không gọi AI; nút Ghi buổi tương tác tách riêng | Gộp nút Ghi buổi tương tác vào thanh hành động, khung thống nhất |
| Shadowing (/shadowing) | Bài mẫu có sẵn + link YouTube, loop A–B, tốc độ, lưu clip | **Crash JS khi dán link YouTube** (openVideo/oEmbed/player), chưa có fallback thẻ "Dùng bài audio thay thế" | WP1: sửa lỗi gốc, guard player, fallback an toàn |
| Phát âm (/pronunciation) | 8 bài luyện (âm cuối, trọng âm...), ghi âm, nghe mẫu | "Học liệu đang chờ duyệt", giao diện đơn giản, chưa có ReadAloudPlayer | Thêm ReadAloudPlayer để nghe câu mẫu, khung thống nhất |
| Reading (/reading) | Đoạn đọc, câu hỏi trắc nghiệm, ngữ pháp vận dụng, tóm tắt ghi âm | Chỉ gọi speechSynthesis.speak 1 lần, không có dừng/tiếp tục/lùi-tới/±5s/highlight câu | WP1: Xây ReadAloudPlayer dùng lại cho Reading và mọi nơi nghe đọc |
| Từ vựng (/vocabulary) | StudyDeck mode="ngsl", 300 từ NGSL, IPA, ví dụ, flashcard | Chỉ 300 từ, chưa kiểm toán đầy đủ 3.000 từ thông dụng, chưa ràng buộc ví dụ ≥90% từ trong 3.000 | WP3: kiểm toán data/vocabulary_3000.json và data/ngsl_vocab.json |
| Ngữ pháp nói (/spoken-grammar) | Xây câu, 6 thì, B2, nhiều dạng bài, giải thích chi tiết | Chưa có theo dõi "đã nắm" theo điểm (đúng liên tiếp ≥3 ở ≥2 ngày), chưa có bài nói áp dụng từng điểm | WP3: thêm theo dõi thành th mastery, bài nói áp dụng, ôn cách quãng |
| Tiến bộ (/progress) | ProgressDashboard hiển thị chỉ số ước tính, 5 cổng B2, buổi gần đây | Chưa hiển thị theo tài khoản rõ ràng, chưa có exports | WP4: ghi rõ dữ liệu theo tài khoản, xuất/xóa dữ liệu |
| Sổ tay (/notebook) | Từ vựng mới + lỗi thường gặp, top 5 lỗi, luyện lại nhanh | Chưa gom lỗi lặp lại chặt theo kind+content, chưa gắn nhãn cổng B2 | Gộp hợp nhất theo kind+content, gắn nhãn cổng B2 |
| Cài đặt (/settings) | ThemeToggle, SyncPanel, ReminderSettings, liên kết Bắt đầu | Chưa có "Xuất dữ liệu", "Xóa dữ liệu tài khoản", trạng thái đồng bộ chưa gọn | WP4: thêm trạng thái đồng bộ, xuất/xóa dữ liệu, xác nhận |

## WP1 — SỬA LỖI NGAY (HOÀN TẤT)

1. **Shadowing YouTube crash** — Sửa `openVideo` (src/app/shadowing/page.tsx:72): thêm timeout 8s, guard `!response.ok`, kiểm tra `json.embeddable`, luôn `setVideoId(null)` khi thất bại, thông báo "Dùng bài audio có sẵn". Sửa `YouTubePlayer` (src/components/youtube-player.tsx): guard script load, cleanup sạch, try-catch player creation, onError cho timeout/script-load/player-create. Không màu đỏ, không mất dữ liệu Dexie.
2. **Error boundary** — Tạo `src/app/error.tsx` (client error boundary: Thử lại/Về trang trước/Về Hôm nay), `src/app/global-error.tsx` (full-document error), `src/app/loading.tsx` (đang mở bài học). Không màu đỏ.
3. **Reading ReadAloudPlayer** — Tạo `src/components/read-aloud-player.tsx`: chia câu, highlight câu đang đọc, play/pause/resume/cancel, lùi/tới câu, thông báo khi không có giọng en-US, dừng sạch khi unmount. Tích hợp vào `src/app/reading/page.tsx` thay thế `window.speechSynthesis.speak` đơn thuần. CSS trong globals.css.

## WP2 — LÀM LẠI UI/UX (đang lên kế hoạch)

- shadcn/ui (Radix + Tailwind) sao chép vào repo: Button, Input, Textarea, Select, Tabs, Dialog/Sheet, Tooltip, Progress, Card, Badge.
- Bỏ thanh 9 tab ngang. Menu trái nhóm: Hôm nay · Luyện nói · Học nền · Tiến bộ · Sổ tay · Hướng dẫn · Cài đặt (đáy). Mobile: thanh đáy 4–5 mục + Thêm.
- Layout 2 cột desktop ≥1024px cho trang nói. Cột trái câu hỏi/gợi ý, cột phải mic + bản chép + hành động. Thanh hành động dính đáy 1 nút chính + nút phụ.
- Stepper 6 bước, form component thống nhất (viền mảnh, focus-ring teal, lỗi vàng+icon).
- Responsive 360/390/768/1024/1366/1280/1440, sáng+tối, zoom 200%, CLS <0.1, WCAG AA, axe 0 serious.

## WP3 — TỐI ƯU CÁCH HỌC (đang lên kế hoạch)

- Từ vựng: chỉ 3.000 từ thông dụng, kiểm toán dữ liệu, nguồn+giấy phép.
- Ngữ pháp nói: giữ nguyên điểm, thêm quy tắc/KHI NÀO dùng/KHI NÀO KHÔNG/lỗi Việt/3 câu mẫu+1 công việc/mini-hội thoại/bài nói áp dụng. Đa dạng dạng bài. Theo dõi "đã nắm" (đúng liên tiếp ≥3 ở ≥2 ngày).
- Reading: tra từ chạm, câu hỏi đa dạng, bước nói lại ý chính (ghi âm).
- Shadowing: 3 nấc + Retell, lặp A–B, tốc độ, đường thay thế khi video lỗi.

## WP4 — ĐỒNG BỘ THEO TÀI KHOẢN (đang lên kế hoạch)

- Phạm vi đồng bộ: tiến độ Reflex/FSRS, từ vựng, ngữ pháp, Reading, Shadowing, Sổ tay, lịch học, speaking_attempt, gate_evidence, lịch quay lại. KHÔNG đồng bộ audio Blob.
- Supabase RLS, cursor, idempotent UUID, phân giải xung đột replay.
- UI: trạng thái đồng bộ gọn, Cài đặt có Đồng bộ ngay/Xuất/Xóa dữ liệu.
- Test merge/replay/idempotency/gộp khách. Chưa xác nhận: đăng nhập Google thật trên Vercel + đồng bộ 2 thiết bị thật.
