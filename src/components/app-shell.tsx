"use client";

import {
  BarChart3,
  BookOpen,
  Layers,
  Home,
  Settings,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ServiceWorkerRegistration } from "@/components/sw-register";
import { SyncRuntime } from "@/components/sync-runtime";
import { getLocalSentences } from "@/lib/db";

const mainLinks = [
  { href: "/", label: "Hôm nay", icon: Home },
  { href: "/practice", label: "Luyện", icon: BookOpen },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/progress", label: "Tiến bộ", icon: BarChart3 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  useEffect(() => {
    void getLocalSentences().catch(() => {
      // The catalog screens handle retryable loading errors.
    });
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="app-frame">
      <ServiceWorkerRegistration />
      <SyncRuntime />
      <aside className="sidebar">
        <Link className="brand" href="/" aria-label="EnVi Speak">
          <span className="brand-mark">e</span>
          <span className="brand-name">
            EnVi <strong>Speak</strong>
          </span>
        </Link>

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
            </Link>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <Link
            className={`nav-link settings-link${isActive("/settings") ? " is-active" : ""}`}
            href="/settings"
            aria-current={isActive("/settings") ? "page" : undefined}
          >
            <Settings size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Cài đặt</span>
          </Link>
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
          <Link
            className={`icon-button settings-button${isActive("/settings") ? " is-active" : ""}`}
            href="/settings"
            aria-label="Cài đặt"
          >
            <Settings size={18} aria-hidden="true" />
          </Link>
        </header>

        <main className="main-content">{children}</main>

        <nav className="mobile-nav" aria-label="Điều hướng chính">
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
        </nav>
      </div>
    </div>
  );
}
