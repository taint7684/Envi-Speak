import { ArrowUpRight, BarChart3, CalendarDays, Sparkles } from "lucide-react";

export default function ProgressPage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">NHÌN LẠI HÀNH TRÌNH</p>
          <h1>Tiến bộ bắt đầu từ sự đều đặn.</h1>
          <p className="lede">
            Khi dữ liệu học tập được kết nối, hành trình của bạn sẽ hiện ra ở
            đây.
          </p>
        </div>
        <span className="preview-badge">
          <Sparkles size={14} aria-hidden="true" />
          Bản xem trước P1
        </span>
      </section>

      <section className="progress-empty-card">
        <div className="progress-illustration" aria-hidden="true">
          <div className="chart-line chart-line-one" />
          <div className="chart-line chart-line-two" />
          <BarChart3 size={55} strokeWidth={1.35} />
          <span className="chart-spark">✦</span>
        </div>
        <span className="card-overline">TỔNG QUAN TIẾN ĐỘ</span>
        <h2>Chưa có dữ liệu để hiển thị</h2>
        <p>
          Số phút luyện tập, chuỗi ngày và những cột mốc sẽ xuất hiện sau khi
          bạn bắt đầu học trong phiên bản tiếp theo.
        </p>
        <div className="upcoming-metrics">
          <span>
            <CalendarDays size={16} aria-hidden="true" />
            Thói quen
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
          <span>
            <BarChart3 size={16} aria-hidden="true" />
            Thời lượng nói
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
        </div>
        <span className="mock-label">Các chỉ số trên là phần xem trước, chưa có số liệu thật.</span>
      </section>
    </div>
  );
}
