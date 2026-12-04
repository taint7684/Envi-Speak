import { ArrowLeft, AudioLines, Mic, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function PracticePage() {
  return (
    <div className="page-stack">
      <Link className="back-link" href="/">
        <ArrowLeft size={16} aria-hidden="true" />
        Hôm nay
      </Link>

      <section className="practice-intro">
        <span className="eyebrow">KHÔNG GIAN LUYỆN NÓI</span>
        <h1>Mỗi câu nói là một bước tiến.</h1>
        <p className="lede">
          Đây là bản xem trước giao diện. Phiên thu âm và bài luyện sẽ được kết
          nối ở bước tiếp theo.
        </p>
      </section>

      <section className="practice-stage">
        <span className="practice-status">
          <span className="status-dot status-dot-muted" />
          Chưa kết nối âm thanh
        </span>
        <div className="mic-stage">
          <div className="mic-halo" />
          <button
            className="mic-orb"
            type="button"
            disabled
            aria-label="Micro chưa được kết nối"
          >
            <Mic size={39} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
        <h2>Không gian của bạn đang chờ</h2>
        <p>
          Nút micro là bản xem trước — hiện chưa yêu cầu quyền truy cập thiết
          bị hoặc ghi âm.
        </p>
        <span className="button button-disabled">
          <AudioLines size={17} aria-hidden="true" />
          Thu âm sẽ có ở bước tiếp theo
        </span>
      </section>

      <div className="privacy-note">
        <ShieldCheck size={18} aria-hidden="true" />
        <p>
          <strong>Riêng tư ngay từ đầu</strong>
          <span>
            Chưa có âm thanh nào được ghi hoặc gửi đi trong bản xem trước này.
          </span>
        </p>
      </div>
    </div>
  );
}
