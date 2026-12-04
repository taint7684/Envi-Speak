# Đặc tả kỹ thuật EnVi Speak

Theo mục 7 và 10 của [master prompt](MASTER_PROMPT.md), [schema SQL](database_schema.sql) và [đặc tả sync](sync_mechanism.md).

## TypeScript interfaces

Tên trường theo SQL. Timestamp là chuỗi ISO 8601 có múi giờ, `reminder_time` là giờ địa phương dạng `HH:mm:ss`. Validate giới hạn SQL và dữ liệu JSON khi đọc. `SpeechMetrics` là hợp đồng dữ liệu cục bộ/event theo mục 10. Schema hiện tại chưa tạo bảng `speech_metrics`.

```ts
type JsonValue = null | boolean | number | string | JsonValue[] | JsonObject;
type JsonObject = { [key: string]: JsonValue };
type Layer = "L1" | "L2" | "L3";
type DailyMinutes = 10 | 15 | 30 | 60 | 90 | 120 | 180;

export interface Event {
  user_id: string;
  id: string;
  device_id: string;
  ts: string;
  type: string;
  payload: JsonObject;
  sync_seq: string;
}

export type EventInsert = Pick<Event, "id" | "device_id" | "ts" | "type" | "payload">;

export interface Sentence {
  user_id: string;
  id: string;
  pack: string;
  topic: number;
  round: 1 | 2;
  layer: Layer;
  cefr: string;
  en: string;
  cue_en: string;
  cue_image: string | null;
  slots: string[];
  variants: string[];
  chunks: string[];
  def_en: string | null;
  vi_hint: string | null;
  register: string | null;
  audio: JsonObject;
  review_status: string;
}

export interface Card {
  user_id: string;
  id: string;
  sentence_id: string;
  due_at: string;
  fsrs_state: JsonObject;
}

export interface SpeechMetrics {
  module: string;
  ref_id: string;
  day_index: number;
  onset_latency_ms: number | null;
  speech_seconds: number;
  word_count: number | null;
  wpm: number | null;
  pauses_over_3s: number;
  filler_count: number | null;
  vi_segments: number | null;
  lifeline_used: boolean;
  layer: Layer;
  topic: number;
  ai_used: boolean;
}

export interface Settings {
  user_id: string;
  feature_flags: JsonObject;
  daily_minutes: DailyMinutes;
  reminder_time: string | null;
  ai_mode: boolean;
  interests: string[];
  role: string | null;
}
```

`Event.sync_seq` ánh xạ Postgres `bigint` sang chuỗi thập phân ở ranh giới pull trước khi parse JSON trên client. Khi push dùng `EventInsert`, để server gán owner và cursor. Giữ `review_status` dạng chuỗi ở lớp đọc SQL, thu hẹp thành ba trạng thái của pipeline sau khi validate. `audio` có thể là object rỗng trong bản nháp. Các metric phụ thuộc transcript dùng `null` khi không đo được. Khi hiển thị số liệu dựa trên STT, ghi “ước tính”. UUID, topic 1–13 và tối đa ba sở thích cần kiểm tại runtime.

## Audio Core

Một Audio Core dùng chung quản lý luồng mic, recorder, VAD và playback. `useSpeechMetrics` nhận các mốc cùng đồng hồ đơn điệu. Ghi mốc cue kết thúc và giọng đầu tiên sau cue để tính onset latency. Nếu thiếu mốc, trả `null`. Dừng playback và giữ TTS im trong khi ghi. Dừng track và tháo listener khi kết thúc phiên.

| Tình huống | Hành vi |
| --- | --- |
| Mic bị từ chối hoặc chưa có quyền | Hiện hướng dẫn bật quyền trình duyệt, nút thử lại và đường quay về bài. Giữ tiến độ đã lưu. |
| iOS Safari cần cử chỉ người dùng | Mở/resume audio context và bắt đầu luồng qua nút bấm trực tiếp. Chọn MIME do `MediaRecorder.isTypeSupported` báo hỗ trợ, kiểm tra mp4/webm và phát lại thực tế trên thiết bị. |
| Mic bị rút, tai nghe ngắt hoặc thiết bị đổi | Xử lý track `ended`, thay đổi thiết bị khi nền tảng báo hoặc recorder báo lỗi. Dừng lượt, lưu phần ghi dùng được nếu có và cho phép bắt đầu lại sau khi chọn/khôi phục thiết bị. |
| Zero audio hoặc VAD không phát hiện giọng | Phân biệt blob rỗng và bản ghi có mẫu nhưng không có giọng. Giữ lịch sử tiến độ, cho thử lại, để trống onset khi chưa đo được. VAD ưu tiên Silero và dùng RMS khi cần fallback. |
| Chuyển tab hoặc cuộc gọi đến | Theo dõi gián đoạn track, recorder và audio context. Kết thúc/tạm dừng lượt an toàn tùy trạng thái, hiển thị cách tiếp tục khi quay lại. |
| Echo | Tránh phát cue chồng lên bản ghi và gợi ý tai nghe nếu cần. |

## PWA Caching

- Service Worker cache app shell và tài nguyên tĩnh phiên bản hóa. Với điều hướng, thử mạng rồi dùng shell offline khi mất mạng. Giữ IndexedDB/Dexie cho event, outbox, tiến độ và metadata tải. Cache Storage chứa byte audio và tài nguyên nội dung.
- Manifest gói chỉ rõ revision, danh sách câu, 1000 audio Reflex và 60 bài Shadowing theo pack/chủ đề. Tải theo gói người học cần. Chỉ đánh dấu “đã tải” sau khi dữ liệu bài và toàn bộ asset bắt buộc đã lưu thành công. Khi thiếu dung lượng hoặc tải dở, giữ bản gói hoàn chỉnh trước đó và cho tiếp tục tải.
- Audio tĩnh có URL theo phiên bản hoặc hash dùng cache-first. Khi player gửi Range cho audio, dùng handler hỗ trợ byte range trên bản đầy đủ đã cache. Sau khi đổi revision, chuyển metadata sang bản mới khi đủ asset và chỉ dọn asset cũ không còn được gói nào tham chiếu.
- Khi offline, Reflex phát audio tĩnh đã tải. Shadowing mở audio companion gốc đã tải, kể cả khi video không embed. YouTube dùng iframe online. Request xác thực, API AI, bản ghi riêng tư và URL ký riêng tư nằm ngoài cache nội dung chung.
- Kiểm tra trên điện thoại thật bằng cách tải gói, bật chế độ máy bay, đóng/mở app, phát audio và tua/loop Shadowing. Xác nhận dọn cache không ảnh hưởng event hoặc bản ghi trong IndexedDB.
