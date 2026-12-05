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
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ServiceWorkerRegistration } from "@/components/sw-register";
import { SyncRuntime } from "@/components/sync-runtime";
import { ConnectionGate } from "@/components/connection-gate";
import { ThemeToggle } from "@/components/theme-toggle";

const mainLinks = [
  { href: "/", label: "Hôm nay", icon: Home },
  { href: "/practice", label: "Luyện", icon: BookOpen },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/progress", label: "Tiến bộ", icon: BarChart3 },
];

const learningLinks = [
  { href: "/ai-speaking", label: "AI Speaking", icon: Mic },
  { href: "/reflex", label: "Reflex", icon: Zap },
  { href: "/picture-talk", label: "Talk Picture", icon: Camera },
  { href: "/conversation", label: "Free Talk AI", icon: MessageCircle },
  { href: "/shadowing", label: "Shadowing", icon: Headphones },
  { href: "/pronunciation", label: "Phát âm", icon: AudioLines },
  { href: "/flashcards", label: "Flashcards", icon: Layers },
  { href: "/reading", label: "Reading", icon: BookOpen },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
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
        <main className="main-content"><ConnectionGate key={pathname}>{children}</ConnectionGate></main>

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
