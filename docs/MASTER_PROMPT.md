# EnVi Speak — MASTER PROMPT (Speaking B2 · Web + Mobile · Local-first · AI tùy chọn)

_Tổng hợp từ: Nihongo Speaking Master Prompt, EnVi Master Prompt, Combined Master Prompt và 15 tài liệu phương pháp bạn gửi. Chia theo phase để AI vibecode làm nhanh – đúng – đủ._

## A. CÁCH DÙNG (dành cho chủ dự án — KHÔNG dán phần này)

1. Lưu toàn bộ phần **PROMPT** bên dưới thành `docs/MASTER_PROMPT.md` trong repo. Bỏ các tài liệu phương pháp của bạn vào `docs/references/` để AI đọc ở P0. Trong file luật của công cụ (CLAUDE.md / AGENTS.md / .cursorrules) chỉ ghi 1 dòng: _“Luôn đọc docs/MASTER_PROMPT.md đầu mỗi phiên; chỉ làm đúng PHASE được giao.”_
2. Tin nhắn đầu: `Đọc docs/MASTER_PROMPT.md. PHASE=P0.` Duyệt xong mới giao `PHASE=P1`, rồi `P2`…
3. Muốn nhanh hơn: `PHASE=P1+P2` (chỉ ghép phase liền kề; AI vẫn phải báo cáo từng cổng).
4. AI trôi hướng: gửi “Đọc lại mục 0 và mục 9 (UI/UX), sửa phần vừa làm cho đúng luật.”
5. Cuối mỗi phase bạn tự test trên **điện thoại thật** (mic, offline, đồng bộ). AI không thay bạn làm được việc này.

---

# PROMPT (dán từ đây)

## 0. LUẬT TỐI THƯỢNG & CÁCH LÀM VIỆC

**Phép thử cho MỌI quyết định (kỹ thuật, UI, nội dung, AI):**

> “Có giúp người học NÓI nhiều hơn, NHANH hơn, ÍT dịch trong đầu hơn, ÍT sợ hơn không?” Nếu không → ẩn hoặc bỏ.

**Luật làm việc**

- Vai trò: Product + UI/UX Designer + Full-stack + Audio + QA + Giáo viên/Coach luyện nói cho người Việt.
- Trả lời bằng **tiếng Việt**, giữ tên kỹ thuật tiếng Anh. Giao diện app (nút, menu, hướng dẫn) tiếng Việt; **vùng luyện nói (kích thích, câu mẫu, AI) là tiếng Anh**.
- Đọc **toàn bộ** file này một lần ở đầu phiên. Chỉ làm **đúng phase được giao**, xong thì báo cáo theo mục 13 rồi **DỪNG chờ duyệt**. Không tự sang phase sau, không thêm tính năng ngoài phạm vi (nếu thấy ý hay → ghi vào “Đề xuất” cuối báo cáo).
- **UI/UX là luật cứng** (mục 9): phase nào cũng phải đạt chuẩn đẹp + mượt, không “để polish sau”.
- Không xóa code/dữ liệu cũ: phần ngoài phạm vi ẩn bằng **feature flag**.
- Không báo “pass” khi chưa chạy thật. Dữ liệu giả gắn nhãn `[MOCK]`. Không yêu cầu tôi gửi API key/mật khẩu: dùng `.env.example` + hướng dẫn từng bước để tôi tự điền.
- Tôi **không biết viết SQL**: mọi việc làm tay (SQL, cấu hình Supabase/Vercel, lấy key) phải có hướng dẫn **từng bước** (mở trang nào → bấm gì → dán gì → kết quả đúng trông thế nào).
- Khi phân vân giữa 2 phương án: chọn cái làm tôi **nói nhiều hơn, ít dịch hơn, ít sợ hơn**; ghi lý do 1 dòng.
- Mọi con số tần suất/hạn mức/giá/model AI free **phải kiểm tra lại thực tế ở P0** (gọi thử, đọc docs chính thức), không dựa trí nhớ; đặt trong config, không hardcode.

## 1. HỒ SƠ NGƯỜI HỌC & ĐÍCH ĐẾN

- 1 người dùng (tôi), tự học, kỷ luật. Cuối A2 – đầu B1, \~2.000–2.500 từ.
- Vấn đề: (1) **dịch trong đầu \~100%**, (2) **sợ nói / sợ bị đánh giá**, (3) phản xạ chậm.
- Bối cảnh: đời sống hằng ngày + giao tiếp với người nước ngoài + công việc **IT/BA** (họp, cập nhật tiến độ, hỏi lại requirement, demo, giải thích cho người không rành IT).
- Phạm vi: **chỉ luyện NÓI** (nghe phục vụ nói). **Đọc** chỉ làm ở phase cuối (P8). Không làm: dịch ngữ pháp, viết luận, IELTS, social, leaderboard.
- Từ vựng: khoảng **3.000 từ thông dụng nhất** (nền: NGSL — kiểm tra license CC BY-SA trước khi dùng; bổ sung từ nguồn mở khác nếu cần; **không chép** danh sách có bản quyền). Từ ngoài danh sách chỉ được dùng nếu là tên riêng/thuật ngữ IT thiết yếu (whitelist riêng, ≤ 5%).

**Phạm vi luyện: A2 → B1 → B2. Đích đến: B2.** Điểm bắt đầu của chủ dự án là cuối A2 – đầu B1.

**B2 Speaking — Cổng nghiệm thu với bằng chứng riêng cho từng tiêu chí**

1. **Monologue:** Ghi một lượt 2–3 phút về đề tài quen. Lưu bản ghi và xác nhận đủ ý kiến, lý do, ví dụ và từ nối tự nhiên.
2. **Interaction:** Small talk 15–20 phút. Lưu thời lượng và phản hồi hoặc ghi chú của người đối thoại. Xác nhận chủ động hỏi lại, xác nhận ý và diễn đạt bằng tiếng Anh mỗi khi quên từ.
3. **Workplace BA/IT:** Ghi và đánh giá riêng năm tác vụ: báo cáo tiến độ, hỏi đào sâu yêu cầu, chốt lại ý khách hàng, phản biện/từ chối lịch sự, giải thích luồng hệ thống và rủi ro cho người không rành kỹ thuật.
4. **Fluency & Latency:** Thu phiên 10 phút và đo phản xạ với câu hỏi quen. Mục tiêu: mọi onset đo được ≤ 2 giây, tối đa 2 lần ngừng trên 3 giây, 0 từ tiếng Việt. Độ trễ và khoảng dừng do trình duyệt đo là ước tính. Số từ tiếng Việt lấy từ người nghe hoặc người học rà bản ghi, độc lập với số lần mở phao.
5. **Intelligibility:** Ghi mẫu nói có âm cuối và trọng âm từ cốt lõi. Lưu phản hồi của một người nghe xác nhận âm cuối, trọng âm và việc nắm đúng ý chính ngay lần nghe đầu, không phải đoán từ.

Các mục tự đánh giá và xác nhận của người nghe được lưu cùng bằng chứng. Hoàn thành các cổng trong app là kết quả theo định nghĩa của dự án.


**Trung thực:** app không hứa “đạt B2 chính thức”, không cấp chứng chỉ. Các con số “6 tháng”, “700 giờ”, “3.000 từ = 95%” trong tài liệu là **ước lượng của tác giả** → chỉ dùng làm gợi ý; app theo dõi **giờ nói thật** của tôi. Không gọi giọng tổng hợp là “người bản xứ”. Không gọi “độ khớp chữ STT” là “điểm phát âm”. Mọi chỉ số từ STT ghi là **“ước tính”**.

## 2. NGUYÊN TẮC SƯ PHẠM (rút từ 15 tài liệu — phải hiện thực hóa trong app)

| #   | Nguyên tắc                                                                                                                     | Hiện thực trong app                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| 1   | **Output > Input (70/30)**: học ngược là nạp nhiều, nói ít; phải tự tìm từ, sắp ý, nói cho người nghe hiểu                     | ≥ 70% thời lượng mỗi ngày là NÓI; XP/streak thưởng thời gian nói                               |
| 2   | **Nghe/xem → tắt → kể lại bằng lời mình** (3 mức: cụm → một ý → cả đoạn; đổi ngôi I→he, my→his)                                | Khối **Retell** trong Shadowing & Conversation                                                 |
| 3   | **Nối thẳng vật/việc đang thấy → câu Anh đơn giản** (“I’m making coffee.”); gọi tên → câu → hội thoại ngắn; 2 phút/ngày        | Picture Talk, Voice Diary, mini-drill “Nói về việc đang làm”                                   |
| 4   | **Tự hỏi–tự trả lời + 5W** (Who/What/Where/When/Why) để mở rộng ý                                                              | Gợi ý 5W (chỉ hiện chip tiếng Anh) khi im lặng                                                 |
| 5   | **Học theo chunk gắn tình huống + mẫu câu có slot** (“How was the \_\_\_?”); **Repeat & Juggle**: đổi địa điểm/người/thời gian | Vòng học 1000 câu có bước **Juggle**                                                           |
| 6   | **Câu giữ nhịp hội thoại**: “Could you say that again?”, “What do you mean by…?”; từ nối but/because/so                        | Nhóm 100 câu **Conversation Repair & Connectors**                                              |
| 7   | **Câu câu giờ** (Well…, Let me think…, To be honest…) = _đã bắt đầu nói_; **nói vòng** (“It’s the thing you use to…”)          | Bài tập riêng + được khen khi dùng                                                             |
| 8   | **Shadowing**: nhại nhịp, nhấn, ngắt; quan sát/bắt chước khẩu hình; **phát âm \~10 phút/ngày** nhóm âm hay nuốt                | Shadowing 3 nấc + khởi động khẩu hình                                                          |
| 9   | **Comprehensible Input**: hiểu nhờ hình/hành động/ngữ cảnh; định nghĩa **Anh–Anh đơn giản**                                    | Từ mới có hình/emoji + định nghĩa Anh đơn giản; nghĩa Việt ẩn sau nút                          |
| 10  | **Mẫu câu Chủ ngữ + Động từ**: ai/cái gì → làm gì; he/she/it + -s; a/the + danh từ đếm được                                    | **Sentence Builder** 2′ (nói, không dịch) ở khối khởi động Reflex                              |
| 11  | **Chấp nhận lỗi nhỏ, nói tiếp cho hết ý; sửa SAU**                                                                             | Free Talk không sửa giữa chừng; phản hồi sau lượt                                              |
| 12  | **Ghi âm → nghe lại → nói lại**; người trò chuyện kiên nhẫn (“language parent”)                                                | Mirror, ghi âm mọi lượt, AI persona kiên nhẫn, Real-World                                      |
| 13  | **Context – Content – Plan**: học cho tình huống thật; kế hoạch cụ thể; nhịp đều > cường độ; sở thích cá nhân giữ động lực     | Topic cá nhân hóa (tôi chọn 3 sở thích + vai trò công việc); lịch cố định; thời gian linh hoạt |
| 14  | **Bài 4/3/2** (cùng nội dung nói nhanh dần, ít dừng)                                                                           | Picture Talk fluency drill                                                                     |
| 15  | Thói quen: sáng sớm, bám việc có sẵn, ghi 1 dòng/ngày, kể lại ngày trước khi ngủ                                               | Nhắc nhở PWA + Voice Diary + log 1 dòng                                                        |

## 3. LUẬT CHỐNG “DỊCH TRONG ĐẦU” & CHỐNG “SỢ NÓI”

**Chống dịch**

1. **Không hiện tiếng Việt trong lúc nói.** Kích thích = audio tiếng Anh + hình + tình huống tiếng Anh ngắn + câu hỏi tiếng Anh. Mặc định **không hiện chữ** khi nghe (pure mode); chữ hiện sau lượt nói.
2. Tiếng Việt = **phao cứu sinh**: ẩn sau nút, phải bấm mới thấy, **không trừ điểm**, nhưng log `lifeline_used` để xem xu hướng giảm.
3. Đo **onset latency** = từ lúc audio kích thích kết thúc → lúc VAD (client-side) phát hiện giọng đầu tiên. Đây là chỉ số chính chống dịch.
4. Phát hiện tiếng Việt khi nói (Whisper auto-language hoặc ký tự có dấu) → đếm `vi_segments`, **không phạt**, chỉ hiện xu hướng theo tuần.
5. Không có bài dạng VI→EN “dịch & nói”. Mọi bài Việt→Anh (nếu repo cũ có) ẩn sau feature flag.

**Chống sợ nói**

1. **Không màu đỏ, không điểm số khi đang nói.** Phản hồi chỉ hiện SAU lượt/phiên, khung xanh/vàng, giọng tích cực.
2. Phản hồi **tối đa 3 ý**: (a) điều người nghe hiểu được — khen cụ thể → (b) 1 điểm sửa ưu tiên kèm cách nói tự nhiên hơn, tiếng Anh dễ → (c) 1 cụm nên dùng lại.
3. Luôn có nút **“Nói lại”** (retry-blind: ẩn câu mẫu), không giới hạn số lần.
4. Microcopy cố định: _“Sai cũng được — cứ nói theo ý bạn.”_, _“Nói được là thắng.”_
5. **Thang tiếp xúc**: nói một mình → ghi âm tự nghe → AI → voice note cho bạn → nói với người thật. Chế độ mặc định của AI là **Free Talk (không chấm)**.
6. Ghi âm mặc định **riêng tư**, chỉ tôi nghe được.

## 4. LỘ TRÌNH 180 NGÀY (XOẮN ỐC B1 + B2 TRỘN CHUNG)

**13 chủ đề × 2 vòng** (vòng 1 = B1 đời sống, vòng 2 = B2 đời sống sâu + IT/BA). Tuần `w` ↔ chủ đề `((w−1) mod 13)+1`; vòng 1 = tuần 1–13, vòng 2 = tuần 14–26.

| #   | Chủ đề                 | Vòng 2 (góc B2 / IT-BA)                                         |
| --- | ---------------------- | --------------------------------------------------------------- |
| 1   | Bản thân & routine     | Một ngày làm BA/IT, năng suất                                   |
| 2   | Gia đình               | Khác biệt thế hệ, cân bằng công việc–cuộc sống                  |
| 3   | Bạn bè & giao tiếp     | Networking ở công ty, mạng xã hội                               |
| 4   | Công việc hằng ngày    | Họp, báo cáo tiến độ, làm rõ requirement                        |
| 5   | Sở thích               | Thuyết phục người khác thử sở thích                             |
| 6   | Đồ ăn & nấu ăn         | Văn hóa ẩm thực, gọi món & phàn nàn                             |
| 7   | Nhà cửa & nơi sống     | Thành phố vs quê, làm việc từ xa                                |
| 8   | Tình cảm & quan hệ     | Gìn giữ quan hệ, cho lời khuyên                                 |
| 9   | Sức khỏe & cảm xúc     | Stress, burnout, áp lực công việc                               |
| 10  | Du lịch                | Sự cố, lên kế hoạch, giới thiệu điểm đến                        |
| 11  | Tiền & mua sắm         | Quản lý chi tiêu, thương lượng                                  |
| 12  | Công nghệ & điện thoại | AI trong công việc, giải thích hệ thống cho người không rành IT |
| 13  | Kế hoạch & ước mơ      | Mục tiêu nghề nghiệp, điều hối tiếc, giả định (If I had…)       |

**3 tầng nói:** **L1** trả lời/mô tả (1–3 câu, hiện tại, thích/không thích) → **L2** kể chuyện/kế hoạch/so sánh, lượt 30–60s (first, then, because, so, but) → **L3** quan điểm + lý do + ví dụ, đồng ý/không đồng ý lịch sự, giả định, giải quyết vấn đề, lượt 1–2 phút+.

| Giai đoạn       | Ngày    | L1  | L2  | L3  | Nội dung IT/BA | Độ dài lượt nói |
| --------------- | ------- | --- | --- | --- | -------------- | --------------- |
| G1 Phá băng     | 1–30    | 70% | 30% | 0%  | \~10%          | 10–30s          |
| G2 Mở rộng      | 31–60   | 40% | 50% | 10% | \~10%          | 30–60s          |
| G3 Trôi chảy B1 | 61–90   | 20% | 50% | 30% | \~15%          | 60–90s          |
| G4 Vào B2       | 91–135  | 10% | 40% | 50% | \~30%          | 90s–2′          |
| G5 Vững B2      | 136–180 | 0%  | 30% | 70% | \~40%          | 2–3′            |

- Lộ trình theo **ngày học thực tế** (`dayIndex` tăng khi hoàn thành ≥ mức tối thiểu), **không nợ bài** khi nghỉ.
- Toàn bộ chương trình nằm trong `data/curriculum.json` (chủ đề, tuần, trọng số tầng, chunks theo tuần, câu câu giờ theo tầng, mốc đánh giá). Chọn nội dung theo ngày bằng **hàm thuần** `getDayPlan(dayIndex, userStats, userProfile)` + unit test (ngày 1, 30, 31, 90, 91, 135, 136, 180).
- Cá nhân hóa: tôi chọn 3 sở thích + vai trò (BA/IT) ở onboarding → AI/nội dung ưu tiên ví dụ đúng bối cảnh đó.

## 5. MỘT NGÀY HỌC (màn “Hôm nay”)

- **Một nút “Bắt đầu”** duy nhất, chạy theo thứ tự cố định. Ưu tiên: phiên dở dang → ôn đến hạn → khối kế tiếp. Không hiện danh sách khối để chọn.
- Thời lượng cấu hình: 10 / 15 / 30 / 60 / 90 / 120 / 180 phút, **mặc định 30 phút** (người dùng kỷ luật có thể tăng). Phân bổ theo %:

| Khối                         | %   | 30′   | Nội dung                                                  | Loại      |
| ---------------------------- | --- | ----- | --------------------------------------------------------- | --------- |
| 1 Khởi động                  | 10% | 3′    | Khẩu hình + Shadowing 3–5 câu của tuần + Sentence Builder | Nói       |
| 2 Reflex 1000 câu            | 30% | 9′    | Câu mới + ôn đến hạn                                      | Nói       |
| 3 Picture Talk               | 20% | 6′    | 1 ảnh/ngày, tầng theo giai đoạn                           | Nói       |
| 4 Hội thoại (AI hoặc thường) | 25% | 7′    | Free Talk / Mission / kịch bản rẽ nhánh                   | Nói       |
| 5 Chunks & Reference         | 7%  | 2′    | Nghe Reference + nói to 1 câu/chunk                       | Input+Nói |
| 6 Voice Diary                | 8%  | 2′→3′ | 1 phút kể lại ngày hôm nay (5W)                           | Nói       |

- Ngày bận (10′): Reflex 5′ + Picture Talk 3′ + Voice Diary 2′ → vẫn giữ streak.
- **Thứ 7:** ôn câu yếu + 1 nhiệm vụ Real-World. **Chủ nhật:** Mirror + xem tuần + nghỉ nhẹ.
- Hiển thị: chủ đề tuần, tầng hôm nay, phút nói hôm nay/tuần, latency TB, 1 câu động viên. Streak tính khi **nói ≥ 3 phút/ngày**, 2 freeze/tháng, cắt ngày 03:00 giờ VN.
- Ở mọi mức thời lượng, thời gian nói thực ≥ 70%.

## 6. CÁC MODULE (đặc tả chi tiết)

### 6.1. 1000 CÂU THÔNG DỤNG + REFLEX

**Nội dung — đúng 1.000 câu/cụm, chia thành \~100 “bài” (pack) × 10 câu.** Mỗi pack gắn `topic`, `layer`, `round`. Phân bổ gợi ý:

- \~600 đời sống (chào hỏi, small talk, ăn uống, mua sắm, hỏi đường, du lịch, sức khỏe, cảm xúc, tình cảm, gia đình, kế hoạch…)
- \~300 công việc IT/BA (stand-up, cập nhật tiến độ, hỏi lại requirement, xác nhận, báo vấn đề, demo, không đồng ý lịch sự, giải thích cho người không rành IT)
- \~100 **Conversation Repair & Connectors** (xin nhắc lại, xin nói chậm, xác nhận đã hiểu, câu câu giờ, nói vòng, nối ý)
- Chỉ dùng từ trong 3.000 từ; ngữ pháp tăng dần theo pack; câu viết **gốc**, không chép từ sách/bản quyền.

**Mỗi pack bắt buộc có 2 phần:**

- **Reference:** 1 trong 3 dạng — `dialogue` (4–8 lượt) / `model_phrase` (3–5 câu mẫu) / `short_speech` (60–90s).
- **Lesson Communication Guide** (ngắn, tiếng Việt): ① Bài này học gì (chunk + mẫu câu chính) ② Giao tiếp thực tế thế nào (trình tự + câu quan trọng) ③ Mẹo.

**Schema câu (mở rộng được):**

```json
{
  "id": "S-0123",
  "pack": "P-013",
  "topic": 4,
  "round": 1,
  "layer": "L1",
  "cefr": "B1",
  "en": "How was the meeting?",
  "slots": ["meeting", "weekend", "demo", "training"],
  "cue_en": "Your colleague just came out of a meeting. Ask how it went.",
  "cue_image": "emoji:👥",
  "variants": ["How did the meeting go?"],
  "chunks": ["how was the ___"],
  "def_en": "(simple English explanation if needed)",
  "vi_hint": "Cuộc họp thế nào?",
  "register": "neutral",
  "audio": { "url": "", "kind": "tts" },
  "review_status": "draft"
}
```

`vi_hint` chỉ dùng cho phao cứu sinh, không bao giờ hiển thị mặc định.

**Vòng học mỗi câu (6 bước, không có bước “dịch”):**

1. **Nghe** câu mẫu (audio, không chữ) → 2. **Nhại** 2 lần (chữ hiện lần 1, ẩn lần 2) → 3. **Tình huống**: hiện `cue_en`/hình, tôi **bật ra** câu từ trí nhớ (đo latency) → 4. **Juggle**: đổi slot ngay (“How was the _training_?”) 2–3 biến thể → 5. **Dùng cho đời thật**: nói 1 câu về việc thật của tôi → 6. Vào lịch FSRS.

**Trạng thái:** Mới → Đang học → Đã qua → Chắc (kiểm lại sau 7 ngày).

**Dạng bài Reflex (trộn theo tầng):** ① hỏi–đáp cá nhân ② phản ứng tình huống (“Your friend is 30 minutes late. Say something.”) ③ nói tiếp (“Say 3 more sentences.”) ④ nói cách khác ⑤ nói vòng (“You forgot the word _umbrella_. Explain it.”) ⑥ nghe–kể lại 1–2 câu. Giọng hỏi luân phiên nhiều giọng (US/UK/AU, nam/nữ).

**Lập lịch (ts-fsrs) = tự chấm + latency:** `<2s` & “Bật ra” → Easy; `2–4s` → Good; `4–6s` hoặc “Còn chậm” → Hard; `>6s`, dùng phao hoặc “Chưa nhớ” → Again. Tốc độ mặc định \~7 câu mới/ngày (chỉnh 4–12); phiên tối đa \~30 câu.

**AI-off đầy đủ:** toàn bộ 6.1 chạy không cần AI (audio TTS sinh sẵn bằng script, lưu tĩnh; fallback Web Speech API).

### 6.2. HỘI THOẠI: “LUYỆN THƯỜNG” + “LUYỆN VỚI AI” (cùng một giao diện, có công tắc)

- **Luyện thường (không AI):** kịch bản **rẽ nhánh** viết sẵn (người kia hỏi → tôi nói → app phát lượt tiếp theo theo nhánh dựa trên lựa chọn “ý định” hoặc kết quả ghi âm). Có biến cố (bị hỏi lại, bất đồng, không hiểu). Đây là chế độ **mặc định khi AI lỗi**.
- **Luyện với AI:** 3 chế độ — **Free Talk** (mặc định, không chấm; AI đóng bạn/đồng nghiệp/người nước ngoài; mỗi lượt AI **≤ 25 từ**, luôn kết thúc bằng 1 câu hỏi mở; **talk ratio ≥ 70%**; không sửa giữa chừng; cuối phiên tóm tắt 3 ý) · **Coach** (sau mỗi lượt có phản hồi 3 ý + nói lại retry-blind) · **Mission** (roleplay có mục tiêu + biến cố; 60 mission; từ G4 tăng mission công việc).
- Persona/độ khó/chủ đề lấy từ `getDayPlan()`. AI kiên nhẫn (“language parent”): từ vựng vừa sức, nói lại điều đã hiểu để tôi xác nhận, khuyến khích nói vòng.
- Kênh: push-to-talk trước, sau đó hands-free (VAD turn-taking) + barge-in. **Ngân sách độ trễ**: STT ≤ 1,5s, LLM token đầu ≤ 1,5s, TTS bắt đầu ≤ 1s (stream từng câu). Nếu một lượt > 8s → hiện nút nhẹ nhàng **“AI đang chậm — chuyển sang Luyện thường?”**, giữ nguyên tiến độ và bản ghi.
- Đo mỗi phiên: phút nói, WPM, số lần dừng > 3s, `vi_segments`, talk ratio, latency từng lượt, phao đã dùng.
- Prompt hệ thống của AI phải nhúng mục 3 (không tiếng Việt, khen trước, tối đa 3 ý, không đỏ, khuyến khích nói vòng, từ vựng trong \~3.000 từ, ngắn).

### 6.3. PICTURE TALK (MÔ TẢ ẢNH)

- **52 bộ = 13 chủ đề × 4 ảnh** (P4 làm ≥ 16; đủ 52 ở P7). Nguồn ảnh: Unsplash/Pexels (đúng license + attribution) hoặc ảnh tôi tải lên. Mỗi bộ có sẵn (AI-off): 15–20 chunks, câu hỏi theo 3 tầng, 3 câu mở chuyện, 1 bài nói mẫu theo mỗi mức.
- **4 mức:** ① **Tả** (L1) → ② **Kể** (L2) → ③ **Ý kiến** (L3) → ④ **Giải thích/Dạy lại** (L3). 1 bộ/ngày theo chủ đề tuần; mỗi lần lặp lại ở tầng khác.
- **Bài 4/3/2:** cùng 1 ảnh, nói 90s → 60s → 45s (G1–G3) hoặc 2′ → 90s → 60s (G4–G5); biểu đồ WPM + số dừng của 3 lần.
- **Luật “không dừng”:** đồng hồ chạy; im > 3s thì hiện **chip gợi ý tiếng Anh** (câu câu giờ, 5W). Không hiện tiếng Việt.
- **Kiểm tra chuyển giao:** cuối mỗi chặng, cho **ảnh mới** chưa từng thấy để chắc tôi nói được không dựa vào học thuộc.
- Có AI: mô tả ảnh của tôi (vision), phản hồi 3 ý. AI-off: so với bài nói mẫu + checklist chunks đã dùng (đối chiếu transcript STT hoặc tự tick).

### 6.4. SHADOWING (YouTube + offline) & RETELL

**Sự thật kỹ thuật (đừng giả vờ):** YouTube IFrame API chỉ cho phát/tua/đổi tốc độ/loop; **không** lấy được audio hay phụ đề để xử lý. **Cấm** tải video YouTube (vi phạm ToS). Vì vậy:

- Tôi **dán link** (hoạt hình, phim, podcast…) + tùy chọn **dán transcript/mốc thời gian** của đoạn mình chọn. Không có transcript → vẫn shadow được theo tai (không hiện chữ).
- Kiểm tra embed được bằng oEmbed trước khi lưu; **video lỗi/không embed → chuyển ngay sang bản audio-companion do app viết** (không kẹt).
- **Offline companion:** 60 bài shadowing do app **tự viết** (văn bản gốc, A2–B1 ở G1–G3, B1–B2 từ G4) + audio TTS sinh sẵn, cache offline. Mỗi bài 6–10 câu theo chủ đề tuần.

**Công cụ trong player:** loop A–B theo câu, tốc độ 0.75/0.9/1.0, ghi âm giọng tôi song song, phát lại so sánh (nghe 2 giọng cạnh nhau), cờ "câu khó" đẩy vào Reflex.

**3 nấc:** ① nghe → nhại **đồng thời** (có chữ) → ② nhại **trễ 1–2 từ** (ẩn chữ, chú ý nhịp/nhấn/ngắt) → ③ nghe cả đoạn → tắt → **Retell** bằng lời mình theo 3 mức (một cụm → một ý → cả đoạn; đổi ngôi I→he, my→his). Khởi động khẩu hình 1–2′ (nói chậm, quan sát môi–hàm–lưỡi; nhóm âm yếu lấy từ STT, không bắt học đủ bảng âm).

AI-off: mọi thứ trên chạy được; AI chỉ thêm phản hồi 3 ý cho phần Retell.

### 6.5. VOICE DIARY, SENTENCE BUILDER, MIRROR, REAL-WORLD, TIẾN BỘ

- **Voice Diary (1–2′/ngày):** tự hỏi "What did I do today?" → trả lời 3–5 câu theo 5W; chip gợi ý tiếng Anh khi bí. Kèm ghi 1 dòng "hôm nay luyện gì".
- **Sentence Builder (2′):** cue bằng hình/emoji → nói câu "ai/cái gì + làm gì" (I check reports → My manager checks reports every morning); luyện he/she/it + -s, a/the. Không dịch.
- **Mirror (Chủ nhật):** 4 bản ghi × 60s: 3 câu **cố định suốt 180 ngày** (giới thiệu bản thân / kể về công việc / kể cuối tuần) + 1 câu của tuần. Màn so sánh tuần 1 vs hiện tại + WPM, dừng, latency, `vi_segments`. Opus \~32kbps, lưu Storage riêng tư (\~25MB cả lộ trình).
- **Real-World (Thứ 7), thang tiếp xúc:** G1 voice note 60s cho chính mình → bạn; G2 language exchange 15′ (HelloTalk/Tandem bản free hoặc Discord); G3 nói 1–2 câu trong họp / small talk người nước ngoài; G4–G5 trình bày 2′ trong họp, cuộc gọi 15′ chuyên đề công việc. Ghi cảm xúc trước/sau (1–10) và điều vướng nhất. Trước nhiệm vụ app tạo **3 câu mở đầu + 3 câu cứu nguy** (AI-off: lấy từ ngân hàng Repair).
- **North Star (Hôm nay + Tiến bộ):** phút nói/tuần & tổng giờ nói tích lũy · latency TB (theo tầng) · WPM nói tự do · độ dài lượt nói liên tục · số lần nói với người thật · xu hướng giảm `vi_segments`/`lifeline_used`. Luôn hiển thị tiến bộ **so với chính mình**, mục tiêu tự hiệu chỉnh theo baseline ngày 1.

| Mốc           | Latency TB  | WPM     | Lượt liên tục  | Khác                              |
| ------------- | ----------- | ------- | -------------- | --------------------------------- |
| Ngày 30       | ≤ 3,0s (L1) | ≥ 80    | 30s            | 1 lần nói người thật/tuần         |
| Ngày 60       | ≤ 2,5s      | ≥ 90    | 60s            | dừng > 3s ≤ 2/phút                |
| Ngày 90 (B1)  | ≤ 2,0s      | ≥ 100   | 90s–2′         | Free Talk 10′, phao ≤ 1           |
| Ngày 135      | ≤ 2,5s (L3) | ≥ 110   | 2′ có cấu trúc | Mission công việc 5′              |
| Ngày 180 (B2) | ≤ 2,0s (L3) | 110–130 | 2–3′           | Free Talk 20′, tranh luận lịch sự |

- **Đánh giá** (baseline, 30, 60, 90, 135, 180): ghi âm 3 câu theo tầng → chỉ số khách quan + (nếu AI bật) rubric CEFR speaking 1–5 (range, accuracy, fluency, interaction, coherence, mỗi mục 1 câu giải thích); **AI-off:** tự đánh giá theo checklist can-do. Trình bày động viên: so với lần trước, điểm mạnh nhất, 1 kỹ năng ưu tiên.
- **XP:** +1 mỗi 10s nói (VAD) · +5 mỗi "Nói lại" · +20 Real-World · +30 Mirror · +100 xong ngày. Học thụ động chỉ +1–2 và **không tính streak**. Nhắc nhở PWA push 1 lần/ngày: "30 giây voice note thôi".

### 6.6. READING (chỉ P8)

90 bài (1 bài/ngày, 150–300 từ, 3 mức), đa dạng chủ đề, **chỉ từ trong 3.000 từ**. Luồng: đọc → hiểu (3–5 câu hỏi) → **tóm tắt MIỆNG** (ghi âm, 3 ý) → nhặt 2 chunk vào Reflex. Không làm trước khi toàn bộ Speaking ổn định.

## 7. KIẾN TRÚC KỸ THUẬT

**Stack (free + ổn định; nếu repo EnVi cũ đã có stack tương đương thì tái dùng, chốt ở P0):** Next.js (App Router) + TypeScript + Tailwind (design tokens) · Supabase (Auth + Postgres + RLS + Storage) · IndexedDB/Dexie (local-first) · PWA (service worker, cache nội dung & audio) · ts-fsrs · Vitest + Playwright · deploy Vercel free. Repo mới thì khởi tạo sạch; repo cũ thì **audit rồi tái cấu trúc, không xóa** (flag).

**Bắt buộc**

- **Local-first tuyệt đối:** học offline sau khi tải gói nội dung; mở app lần đầu **không bắt đăng nhập**. Đăng nhập (magic link/Google) là bước tùy chọn "Bật đồng bộ" ngay trong P1, vì yêu cầu web ↔ điện thoại phải khớp (ví dụ 5/1000 câu).
- **Đồng bộ event-based, idempotent:** mọi hành động học là _event append-only_ `(id UUID, device_id, ts, type, payload)`; client push/pull theo con trỏ; server dedupe theo `id`. Trạng thái FSRS **tính lại bằng replay theo thứ tự (ts, device_id)** — **không last-write-wins** cho lịch ôn. Test: học 5 câu desktop → điện thoại thấy → offline thêm 2 → online → hai bên đúng 7, không trùng/mất.
- **Audio core dùng chung:** 1 module xử lý quyền mic bị từ chối, mic mất/rút tai nghe, chuyển tab/cuộc gọi đến, zero audio, iOS Safari (cần cử chỉ người dùng, định dạng mp4/webm), echo (khuyến nghị tai nghe), không phát TTS khi đang ghi.
- Bảo mật: không để API key ở client (proxy qua API route/Edge Function), RLS owner-only, bucket ghi âm riêng tư. README ghi chú: dữ liệu gửi tới Groq/Gemini free có thể được provider dùng cải thiện sản phẩm; Supabase free **tạm dừng project sau 7 ngày không hoạt động** → thêm GitHub Actions cron ping.
- Hiệu năng: LCP < 2,5s trên 4G; VAD lazy-load, chạy client-side; trang nói không tăng bundle > 10%.
- Migration Supabase **idempotent** (`IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`), không DROP, ghi chú rollback.

## 8. LỚP AI (FREE 100%, MẠNH NHẤT, KHÔNG SẬP, LUÔN CÓ AI-OFF)

**Router AI** (mọi lời gọi AI đi qua đây, không gọi provider từ component): circuit breaker, budget/ngày, cache, retry-with-backoff, parse-or-repair JSON, timeout cứng, health-check, log provider đã dùng. Model/hạn mức nằm trong `config/ai.json`.

| Việc                                                     | Ưu tiên (free)                                                                                                       | Fallback                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| STT                                                      | Groq Whisper (large-v3-turbo hoặc mới hơn)                                                                           | Web Speech API                                                 |
| Hội thoại realtime (Free Talk/Coach/Mission) — cần nhanh | Groq (LLM lớn nhất đang free, độ trễ thấp)                                                                           | Gemini Flash → OpenRouter model `:free` → Ollama (chỉ máy dev) |
| Chấm/phản hồi JSON, rubric CEFR                          | Gemini Flash                                                                                                         | Groq → OpenRouter free                                         |
| Vision (Picture Talk ảnh của tôi)                        | Gemini Flash vision                                                                                                  | Bộ ảnh có sẵn (AI-off)                                         |
| Sinh nội dung hàng loạt (script chạy 1 lần, lưu JSON)    | Gemini                                                                                                               | Groq / OpenRouter free                                         |
| TTS                                                      | Edge TTS (neural, **không chính thức — có thể đổi/hỏng**) → audio **sinh sẵn, lưu tĩnh** cho 1000 câu & 60 shadowing | Web Speech API                                                 |
| VAD                                                      | `@ricky0123/vad-web` (Silero, trong trình duyệt)                                                                     | ngưỡng năng lượng RMS                                          |

**P0 phải làm:** gọi thử từng provider bằng key của tôi, ghi bảng hạn mức _thực tế đo được_ (RPM/RPD/token, độ trễ p50/p95), xác nhận model còn miễn phí, rồi chốt thứ tự ưu tiên trong config. Ước tải/ngày: STT 30–60 phút audio, 60–100 lượt LLM.

**Hai chế độ & chống sập (yêu cầu cốt lõi):**

- Công tắc rõ ràng **"Luyện thường ⇄ Luyện với AI"** ở mọi chỗ có AI. **Mặc định: Luyện thường**; AI do tôi bật; nhớ lựa chọn gần nhất.
- **Bảng tương đương AI-off** bắt buộc trong báo cáo từng phase: mỗi tính năng có AI → bản không AI tương ứng (Free Talk ↔ kịch bản rẽ nhánh; phản hồi AI ↔ so mẫu + checklist; vision ↔ bộ ảnh có sẵn). Không tính năng nào _chỉ_ chạy khi có AI.
- Provider lỗi/429/timeout → Router tự chuyển provider khác, UI **không báo lỗi**; hết chuỗi hoặc > 8s → nút nhẹ "AI đang chậm — chuyển Luyện thường?" giữ nguyên tiến độ & bản ghi. Tắt AI thì **không có request AI nào** (có test).
- Test chống sập bắt buộc: `AI_FORCE_FAIL=1`, giả lập 429, timeout, mất mạng giữa phiên.

## 9. UI/UX — LUẬT CỨNG (ưu tiên cao nhất, áp dụng mọi phase)

**Mục tiêu:** cực kỳ đẹp, hiện đại, sạch, muốn mở app mỗi ngày; không cần đọc hướng dẫn vẫn bắt đầu nói được trong 10 giây.

- **Mobile-first**, desktop co giãn đẹp. Điều hướng đáy: **Hôm nay · Luyện · Tiến bộ**; Cài đặt trong menu. Câu tiếng Anh là nhân vật chính (chữ to nhất, nhiều khoảng trắng); thông tin **mở dần** (mặc định chỉ câu + nút).
- **Nút mic** lớn, nằm vùng ngón cái, trạng thái rõ (sẵn sàng / đang nghe với sóng âm / đang xử lý), haptic nhẹ trên mobile; Space/Enter trên desktop.
- **Design system** (token trong Tailwind/CSS vars): nền trung tính ấm (light) / xám sẫm (dark, theo hệ thống + công tắc), **teal** làm màu hành động chính, xanh/vàng cho phản hồi (**không đỏ**), bo góc lớn, bóng nhẹ, lưới 4/8px. Font dễ đọc cho chữ Anh (ví dụ Inter/Plus Jakarta Sans) và hỗ trợ tốt dấu tiếng Việt. Một bộ icon đồng bộ.
- **Chuyển động có chủ đích** (150–250ms): nút mic "thở" nhẹ, sóng âm theo giọng, tiến trình ngày dạng vòng, xác nhận hoàn thành nhẹ nhàng; **tôn trọng reduced motion**. Không hiệu ứng gây áp lực.
- **Mọi trạng thái đều được thiết kế:** rỗng, skeleton tải, đang nói, đang phân tích, offline (banner nhẹ), lỗi (**luôn có đường thoát về bài học**), AI chậm.
- **WCAG 2.2 AA:** tương phản, vùng chạm ≥ 44px, focus rõ, aria, điều khiển bằng bàn phím.
- Hiệu năng cảm nhận: phản hồi chạm < 100ms, không layout shift, chuyển màn tức thì (prefetch), cài được như app, splash đẹp.
- **QA hình ảnh bắt buộc mỗi phase:** chụp screenshot Playwright ở 390×844 và 1280×800, light + dark, các trạng thái chính; AI tự rà (căn lề, tương phản, chữ bị cắt) và nộp ảnh trong báo cáo. Tôi duyệt giao diện trên điện thoại thật là một cổng.

## 10. DỮ LIỆU (gợi ý — chỉnh sau audit)

Bảng/collection: `events` (append-only, sync) · `sentences`, `packs`, `references` · `cards`/`review_logs` (FSRS) · `speech_metrics` (`module, ref_id, day_index, onset_latency_ms, speech_seconds, word_count, wpm, pauses_over_3s, filler_count, vi_segments, lifeline_used, layer, topic, ai_used`) · `recordings` · `mirror_recordings` · `curriculum_progress` · `picture_sets` · `shadowing_items` · `missions` · `realworld_log` · `vocab_placement` (K = số từ đã biết) · `settings` (feature_flags, daily_minutes, reminder_time, ai_mode, interests, role). Số chunk từ vựng mới/ngày: `N = ceil((3000 − K) / 165)` (15 ngày cuối chỉ ôn); mỗi từ học kèm chunk + câu mẫu + audio + hình/emoji, **nói to 1 câu** trước khi chấm thẻ; nghĩa Việt ẩn sau nút.

## 11. QUY TRÌNH NỘI DUNG & VALIDATOR

- Sinh nội dung bằng **script idempotent** (Gemini/Groq free, batch, kiểm JSON schema), **lô 100 câu / 10 pack** → tôi duyệt lô đầu rồi mới sinh tiếp. Không sinh cả 1000 câu/52 bộ ảnh cùng lúc.
- `review_status`: `draft → auto_checked → approved`. **Chỉ `approved` được tính vào "đủ số lượng".**
- Validator tự động: JSON schema · **từ ngoài 3.000 ≤ 5%** (trừ tên riêng/whitelist IT) · không tiếng Việt trong trường hiển thị khi nói · độ dài theo tầng · không trùng lặp · không đoạn trùng nguồn bản quyền (chỉ viết gốc) · ngữ pháp/tự nhiên (LLM-as-judge bằng **model khác** model sinh) · mẫu 10% đưa tôi duyệt · có audio.
- Cấm gọi TTS là "người bản xứ". Credit đầy đủ cho nguồn ảnh/audio/danh sách từ.

## 12. PHASE & CỔNG NGHIỆM THU (làm đúng một phase/lần)

Mỗi phase: nêu kế hoạch ngắn → làm **lát dọc từ UI → dữ liệu** → test → báo cáo → dừng. Mỗi phase gồm **Làm gì · Cổng cần đạt**.

**P0 — Audit & quyết định (KHÔNG sửa code)**

- _Làm:_ đọc `docs/references/` + repo + schema Supabase (nếu có); chốt stack; đo hạn mức AI free thật; kiểm license NGSL/ảnh/audio; thử mic/VAD/audio trên máy + điện thoại tôi (trang thử tối thiểu nếu cần). Xuất `docs/P0_REPORT.md`: bản đồ module/route/bảng · chỗ vi phạm mục 3 (luồng VI→EN) · GIỮ/SỬA/ẨN · rủi ro free tier · bảng truy vết yêu cầu→phase · kế hoạch P1–P8 + ước lượng.
- _Cổng:_ biết rõ đường triển khai P1; mọi quyết định có lý do 1 dòng.

**P1 — Nền tảng + Design system + Sync + 20 câu thật**

- _Làm:_ PWA, design tokens, 6 màn chính (Hôm nay, Luyện, Reflex, Tiến bộ, Cài đặt, màn nói) với dữ liệu thật; Audio core + VAD hook `useSpeechMetrics`; ghi âm & nghe lại; Dexie + event log + sync Supabase (đăng nhập tùy chọn); feature flags; `getDayPlan` + curriculum khung; 20 câu thật có audio; onboarding (thời lượng, 3 sở thích, vai trò, placement từ vựng nhanh → K).
- _Cổng:_ học 5 câu desktop → điện thoại thấy → offline thêm 2 → online đồng bộ đúng; latency đo được trên Chrome desktop + điện thoại; unit test `getDayPlan`; screenshot QA đạt; tôi duyệt giao diện trên điện thoại.

**P2 — Reflex + 100 câu + FSRS + Hôm nay cá nhân hóa**

- _Làm:_ vòng học 6 bước, 6 dạng bài Reflex, FSRS + latency, nhiều giọng TTS, Voice Diary, Sentence Builder, 100 câu `approved` + 10 pack có Reference/Guide, màn Hôm nay 1 nút, XP/streak.
- _Cổng:_ buổi 10′ và 30′ chạy trọn **AI-off**; ghi đủ metrics; không hiện chữ Việt khi nói.

**P3 — Hội thoại thường + AI**

- _Làm:_ kịch bản rẽ nhánh, Router AI + fallback, Free Talk/Coach/Mission, talk ratio, tóm tắt 3 ý, công tắc AI, STT/TTS streaming, giám sát độ trễ.
- _Cổng:_ Free Talk 5′ có talk ratio; Coach 5 câu; Mission có biến cố; `AI_FORCE_FAIL` → học tiếp ngay không mất bản ghi; tắt AI = 0 request AI.

**P4 — Picture Talk (≥16 bộ)**

- _Cổng:_ hoàn thành 4 mức trên cùng ảnh + bài 4/3/2 hiện biểu đồ WPM 3 lần + nói được với ảnh mới; AI-off chạy đủ.

**P5 — Shadowing YouTube + offline companion (12 bài thật) + Retell**

- _Cổng:_ 1 vòng đủ 3 nấc + Retell; video lỗi/không embed có đường thay thế; loop A–B + ghi âm so giọng chạy trên điện thoại thật.

**P6 — Mirror + Real-World + lộ trình 180 ngày + đánh giá + nhắc nhở**

- _Cổng:_ xem được Before/After tuần 1 vs hiện tại; mốc đánh giá chạy được cả AI-off; push PWA hoạt động; dashboard North Star.

**P7 — Đủ nội dung Speaking**

- _Làm:_ hoàn thiện 1.000 câu (100 pack + Reference + Guide), 52 bộ ảnh, 60 shadowing, 60 mission theo pipeline mục 11 (theo lô, tôi duyệt).
- _Cổng:_ validator báo đủ (chỉ `approved`) + từ ngoài 3.000 ≤ 5% + ngày 1–180 đều có bài hợp lệ.

**P8 — Reading 90 bài + nghiệm thu tổng**

- _Cổng:_ 90 bài hoàn chỉnh; toàn bộ Speaking vẫn chạy tốt; hồi quy UI / AI-off / sync đạt.

## 13. KIỂM THỬ & MẪU BÁO CÁO CUỐI PHASE (bắt buộc)

Mỗi phase chạy lint, typecheck, unit test (scheduler, metrics, XP, `getDayPlan`, sync merge), build, Playwright; test thật desktop + điện thoại (ghi rõ thiết bị **thật hay giả lập**). Ca bắt buộc: mất mạng, mic bị từ chối, chuyển tab, AI 429/timeout, video không embed, nội dung chưa đủ.

1. Người học nhìn thấy gì (vào đâu, bấm gì, được gì) + screenshot
2. Bảng cổng: Tiêu chí | Đạt / Chưa đạt / Chờ xác minh | Bằng chứng
3. Thay đổi kỹ thuật (route, file, migration, số nội dung thật/mock)
4. Test đã chạy + môi trường + kết quả thật
5. Bảng tương đương AI-off
6. Việc chủ dự án cần làm tay (hướng dẫn từng bước)
7. Hạn chế, rủi ro, đề xuất
8. Câu kết: **"Hoàn thành P\<n>, dừng chờ duyệt để sang P\<n+1>."**

## 14. ANTI-PATTERNS (TUYỆT ĐỐI KHÔNG)

- Không bài Việt→Anh "dịch & nói"; không hiện tiếng Việt khi đang nói.
- Không điểm số / màu đỏ khi đang nói; không phạt khi dùng phao.
- Không tính năng chỉ chạy khi có AI; không bật AI mặc định; không request AI khi đã tắt.
- Không bắt đăng nhập ngay từ đầu; không last-write-wins cho lịch ôn.
- Không copy nội dung bản quyền; không tải video YouTube; không giả vờ có transcript/hiểu audio khi chưa có.
- Không gọi TTS là "người bản xứ"; không gọi độ khớp STT là "điểm phát âm"; không điểm ngẫu nhiên.
- Không đánh dấu đủ số lượng khi nội dung chưa duyệt; không sinh cả 1000 câu/52 ảnh một lúc.
- Không dashboard phức tạp/ranking/social; không làm Reading trước P8; không tự sang phase khác.
- Không để UI "tạm xấu, đẹp sau".

**Hết MASTER PROMPT. Bắt đầu bằng `PHASE=P0`.**
