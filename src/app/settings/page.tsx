import { Bell, ChevronRight, CircleHelp, LockKeyhole, Palette } from "lucide-react";

const settingsRows = [
  {
    icon: Bell,
    title: "Nhắc nhở luyện tập",
    description: "Thông báo nhắc luyện tập sẽ có ở phiên bản sau.",
    value: "Sắp có",
  },
  {
    icon: LockKeyhole,
    title: "Quyền riêng tư",
    description: "Chưa có dữ liệu cá nhân hoặc âm thanh được lưu.",
    value: "Xem trước",
  },
  {
    icon: CircleHelp,
    title: "Trợ giúp",
    description: "Hướng dẫn sử dụng sẽ được bổ sung sau.",
    value: "Sắp có",
  },
];

export default function SettingsPage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">CÁ NHÂN HÓA TRẢI NGHIỆM</p>
          <h1>Cài đặt</h1>
          <p className="lede">
            Một vài lựa chọn giao diện đã sẵn sàng; các tuỳ chọn khác đang được
            chuẩn bị.
          </p>
        </div>
      </section>

      <section className="settings-section">
        <div className="section-heading settings-heading">
          <div>
            <p className="eyebrow">GIAO DIỆN</p>
            <h2>Tuỳ chỉnh trải nghiệm</h2>
          </div>
          <Palette size={20} aria-hidden="true" />
        </div>
        <div className="theme-hint">
          <span className="feature-icon feature-icon-teal">
            <Palette size={19} aria-hidden="true" />
          </span>
          <p>
            <strong>Chế độ sáng / tối</strong>
            <span>
              Dùng nút hình trăng hoặc mặt trời ở thanh trên cùng để đổi giao
              diện.
            </span>
          </p>
        </div>
      </section>

      <section className="settings-section">
        <div className="section-heading settings-heading">
          <div>
            <p className="eyebrow">THIẾT LẬP</p>
            <h2>Tài khoản & ứng dụng</h2>
          </div>
        </div>
        <div className="settings-list">
          {settingsRows.map(({ icon: Icon, title, description, value }) => (
            <div className="settings-row" key={title}>
              <span className="settings-row-icon">
                <Icon size={19} aria-hidden="true" />
              </span>
              <span className="settings-row-copy">
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
              <span className="settings-row-value">
                {value}
                <ChevronRight size={16} aria-hidden="true" />
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
