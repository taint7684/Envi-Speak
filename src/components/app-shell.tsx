"use client";

import {
  BarChart3,
  BookOpen,
  Home,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const mainLinks = [
  { href: "/", label: "Hôm nay", icon: Home },
  { href: "/practice", label: "Luyện", icon: BookOpen },
  { href: "/progress", label: "Tiến bộ", icon: BarChart3 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
  }, [isDark]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="app-frame">
      <aside className="sidebar" aria-label="Điều hướng chính">
        <Link className="brand" href="/" aria-label="EnVi Speak - Hôm nay">
          <span className="brand-mark">e</span>
          <span className="brand-name">
            EnVi <strong>Speak</strong>
          </span>
        </Link>

        <div className="sidebar-label">KHÔNG GIAN HỌC</div>
        <nav className="side-nav">
          {mainLinks.map(({ href, label, icon: Icon }) => (
            <Link
              className={`nav-link${isActive(href) ? " is-active" : ""}`}
              href={href}
              key={href}
              aria-current={isActive(href) ? "page" : undefined}
            >
              <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
              <span>{label}</span>
              {href === "/practice" && (
                <span className="nav-soon">SẮP CÓ</span>
              )}
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-mark">✦</span>
            <p>Một chút luyện tập mỗi ngày tạo nên khác biệt.</p>
          </div>
          <Link
            className={`nav-link settings-link${isActive("/settings") ? " is-active" : ""}`}
            href="/settings"
            aria-current={isActive("/settings") ? "page" : undefined}
          >
            <Settings size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Cài đặt</span>
          </Link>
          <div className="profile-chip">
            <span className="avatar">E</span>
            <span>
              <strong>Người học</strong>
              <small>Chế độ xem trước</small>
            </span>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark">e</span>
            <span className="brand-name">
              EnVi <strong>Speak</strong>
            </span>
          </div>
          <div className="topbar-spacer" />
          <span className="topbar-status">
            <span className="status-dot" />
            Đang xem bản P1
          </span>
          <button
            className="icon-button theme-button"
            type="button"
            onClick={() => setIsDark((current) => !current)}
            aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
            title={isDark ? "Giao diện sáng" : "Giao diện tối"}
          >
            {isDark ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>
          <Link
            className={`icon-button settings-button${isActive("/settings") ? " is-active" : ""}`}
            href="/settings"
            aria-label="Cài đặt"
          >
            <Settings size={18} aria-hidden="true" />
          </Link>
        </header>

        <main className="main-content">{children}</main>

        <nav className="mobile-nav" aria-label="Điều hướng trên điện thoại">
          {mainLinks.map(({ href, label, icon: Icon }) => (
            <Link
              className={`mobile-nav-link${isActive(href) ? " is-active" : ""}`}
              href={href}
              key={href}
              aria-current={isActive(href) ? "page" : undefined}
            >
              <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
          <Link
            className={`mobile-nav-link${isActive("/settings") ? " is-active" : ""}`}
            href="/settings"
            aria-current={isActive("/settings") ? "page" : undefined}
          >
            <Settings size={20} strokeWidth={1.9} aria-hidden="true" />
            <span>Cài đặt</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
