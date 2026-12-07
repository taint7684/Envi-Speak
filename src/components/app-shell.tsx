"use client";

import {
  BarChart3,
  BookOpen,
  Layers,
  Home,
  Settings,
  AudioLines,
  Camera,
  Headphones,
  MessageCircle,
  Mic,
  LibraryBig,
  ListOrdered,
  ListChecks,
  CircleHelp,
  NotebookPen,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ServiceWorkerRegistration } from "@/components/sw-register";
import { SyncRuntime, useSyncAccount } from "@/components/sync-runtime";
import { ConnectionGate } from "@/components/connection-gate";
import { ThemeToggle } from "@/components/theme-toggle";
import { ClarityConsent } from "@/components/clarity-consent";

const mainLinks = [
  { href: "/", label: "Hôm nay", icon: Home },
  { href: "/practice", label: "Luyện", icon: BookOpen },
  { href: "/flashcards", label: "Cụm từ phản xạ", icon: Layers },
  { href: "/progress", label: "Tiến bộ", icon: BarChart3 },
];

const learningLinks = [
  { href: "/ai-speaking", label: "AI Speaking", icon: Mic },
  { href: "/picture-talk", label: "Talk Picture", icon: Camera },
  { href: "/conversation", label: "Free Talk AI", icon: MessageCircle },
  { href: "/shadowing", label: "Shadowing", icon: Headphones },
  { href: "/pronunciation", label: "Phát âm", icon: AudioLines },
  { href: "/flashcards", label: "Cụm từ phản xạ", icon: Layers },
  { href: "/reading", label: "Reading", icon: BookOpen },
  { href: "/vocabulary", label: "Từ vựng", icon: LibraryBig },
  { href: "/spoken-grammar", label: "Ngữ pháp nói", icon: ListOrdered },
];

export function AppShell({ children }: { children: ReactNode }) {
  return <SyncRuntime><AppShellContent>{children}</AppShellContent></SyncRuntime>;
}

function AppShellContent({ children }: { children: ReactNode }) {
  const { ready, user } = useSyncAccount();
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="app-frame">
      <ServiceWorkerRegistration />
      <ClarityConsent />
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
          <Link
            className={`nav-link${isActive("/notebook") ? " is-active" : ""}`}
            href="/notebook"
            aria-current={isActive("/notebook") ? "page" : undefined}
          >
            <NotebookPen size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Sổ tay</span>
          </Link>
          <Link
            className={`nav-link${isActive("/study-plan") ? " is-active" : ""}`}
            href="/study-plan"
            aria-current={isActive("/study-plan") ? "page" : undefined}
          >
            <ListChecks size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Tham khảo cách học</span>
          </Link>
          <Link
            className={`nav-link${isActive("/guide") ? " is-active" : ""}`}
            href="/guide"
            aria-current={isActive("/guide") ? "page" : undefined}
          >
            <CircleHelp size={19} strokeWidth={1.9} aria-hidden="true" />
            <span>Hướng dẫn sử dụng</span>
          </Link>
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
          <ThemeToggle />
          <Link
            className={`icon-button settings-button${isActive("/settings") ? " is-active" : ""}`}
            href="/settings"
            aria-label="Cài đặt"
          >
            <Settings size={18} aria-hidden="true" />
          </Link>
        </header>

        <nav className="learning-nav" aria-label="Chọn bài luyện">
          {learningLinks.map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href} aria-current={isActive(href) ? "page" : undefined}>
              <Icon size={17} aria-hidden="true" />{label}
            </Link>
          ))}
        </nav>
        <main className="main-content">
          {!ready && <p role="status">Đang mở hồ sơ học…</p>}
          <div hidden={!ready} inert={!ready}>
            <ConnectionGate key={`${user?.id ?? "guest"}:${pathname}`}>{children}</ConnectionGate>
          </div>
        </main>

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
