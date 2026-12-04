import Link from "next/link";
import { ArrowRight, BookOpen, Mic, Sparkles } from "lucide-react";

export default function TodayPage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">MỖI NGÀY MỘT CHÚT</p>
          <h1>Chào bạn, mình cùng luyện nói nhé.</h1>
          <p className="lede">
            Một bước nhỏ hôm nay sẽ giúp bạn tự tin hơn trong tiếng Anh.
          </p>
        </div>
        <span className="preview-badge">
          <Sparkles size={14} aria-hidden="true" />
          Bản xem trước P1
        </span>
      </section>

      <section className="hero-card">
        <div className="hero-copy">
          <span className="hero-kicker">LỘ TRÌNH TIẾNG ANH B2</span>
          <h2>Mỗi ngày một chút, tự tin hơn mỗi ngày.</h2>
          <p>
            Không gian luyện nói của bạn đang được chuẩn bị. Hãy xem trước giao
            diện phiên luyện tập.
          </p>
          <Link className="button button-light" href="/practice">
            Xem màn luyện nói
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-sparkle sparkle-one">✳</div>
          <div className="hero-sparkle sparkle-two">✦</div>
          <div className="hero-book">
            <BookOpen size={58} strokeWidth={1.4} />
          </div>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <p className="eyebrow">BẮT ĐẦU TỪ ĐÂU?</p>
          <h2>Không gian của bạn</h2>
        </div>
        <span className="muted-label">Giao diện mẫu · Chưa có dữ liệu</span>
      </div>

      <section className="home-grid" aria-label="Các khu vực chính">
        <Link className="feature-card practice-feature" href="/practice">
          <div className="feature-icon feature-icon-teal">
            <Mic size={22} aria-hidden="true" />
          </div>
          <span className="card-overline">LUYỆN NÓI</span>
          <h3>Sẵn sàng cất lời?</h3>
          <p>
            Xem trước không gian luyện nói. Thu âm sẽ được kết nối ở bước tiếp
            theo.
          </p>
          <span className="card-link">
            Khám phá <ArrowRight size={15} aria-hidden="true" />
          </span>
        </Link>

        <div className="feature-card progress-feature">
          <div className="feature-icon feature-icon-peach">
            <Sparkles size={21} aria-hidden="true" />
          </div>
          <span className="card-overline">TIẾN BỘ</span>
          <h3>Hành trình của bạn</h3>
          <p>
            Biểu đồ và thống kê sẽ xuất hiện khi tính năng học được kết nối.
          </p>
          <span className="empty-status">Chưa có dữ liệu học tập</span>
        </div>
      </section>

      <p className="preview-note">
        <span className="note-dot" />
        Đây là khung giao diện P1. Chưa có tài khoản, ghi âm hay dữ liệu học
        thật.
      </p>
    </div>
  );
}
