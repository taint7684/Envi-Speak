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
  X,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ServiceWorkerRegistration } from "@/components/sw-register";
import { SyncRuntime, useSyncAccount } from "@/components/sync-runtime";
import { ConnectionGate } from "@/components/connection-gate";
import { ThemeToggle } from "@/components/theme-toggle";
import { ClarityConsent } from "@/components/clarity-consent";

const PRACTICE_TITLES: Record<string, string> = {
  "/ai-speaking": "AI Speaking",
  "/picture-talk": "Talk Picture",
  "/conversation": "Free Talk AI",
  "/shadowing": "Shadowing",
  "/pronunciation": "Phát âm",
};

const PRACTICE_ROUTES = Object.keys(PRACTICE_TITLES);

const sidebarGroups = [
  {
    label: "Hôm nay",
    items: [{ href: "/", label: "Hôm nay", icon: Home }],
  },
  {
    label: "Luyện nói",
    items: [
      { href: "/ai-speaking", label: "AI Speaking", icon: Mic },
      { href: "/picture-talk", label: "Talk Picture", icon: Camera },
      { href: "/conversation", label: "Free Talk AI", icon: MessageCircle },
      { href: "/shadowing", label: "Shadowing", icon: Headphones },
      { href: "/pronunciation", label: "Phát âm", icon: AudioLines },
      { href: "/flashcards", label: "Cụm từ phản xạ", icon: Layers },
    ],
  },
  {
    label: "Học nền",
    items: [
      { href: "/vocabulary", label: "Từ vựng", icon: LibraryBig },
      { href: "/spoken-grammar", label: "Ngữ pháp nói", icon: ListOrdered },
      { href: "/reading", label: "Reading", icon: BookOpen },
    ],
  },
  {
    label: "Tiến bộ",
    items: [{ href: "/progress", label: "Tiến bộ", icon: BarChart3 }],
  },
  {
    label: "Sổ tay",
    items: [{ href: "/notebook", label: "Sổ tay", icon: NotebookPen }],
  },
  {
    label: "Hướng dẫn",
    items: [
      { href: "/study-plan", label: "Tham khảo cách học", icon: ListChecks },
      { href: "/guide", label: "Hướng dẫn sử dụng", icon: CircleHelp },
    ],
  },
];

const mobileMainLinks = [
  { href: "/", label: "Hôm nay", icon: Home },
  { href: "/practice", label: "Luyện", icon: BookOpen },
  { href: "/progress", label: "Tiến bộ", icon: BarChart3 },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

const mobileMoreLinks = [
  { href: "/ai-speaking", label: "AI Speaking", icon: Mic },
  { href: "/picture-talk", label: "Talk Picture", icon: Camera },
  { href: "/conversation", label: "Free Talk AI", icon: MessageCircle },
  { href: "/shadowing", label: "Shadowing", icon: Headphones },
  { href: "/pronunciation", label: "Phát âm", icon: AudioLines },
  { href: "/flashcards", label: "Cụm từ phản xạ", icon: Layers },
  { href: "/vocabulary", label: "Từ vựng", icon: LibraryBig },
  { href: "/spoken-grammar", label: "Ngữ pháp nói", icon: ListOrdered },
  { href: "/reading", label: "Reading", icon: BookOpen },
  { href: "/notebook", label: "Sổ tay", icon: NotebookPen },
  { href: "/guide", label: "Hướng dẫn", icon: CircleHelp },
];

export function AppShell({ children }: { children: ReactNode }) {
  return <SyncRuntime><AppShellContent>{children}</AppShellContent></SyncRuntime>;
}

function AppShellContent({ children }: { children: ReactNode }) {
  const { ready, user } = useSyncAccount();
  const router = useRouter();
  const pathname = usePathname();
  const isPractice = false as boolean; void PRACTICE_ROUTES;
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="app-frame flex min-h-screen w-full bg-background">
      <ServiceWorkerRegistration />
      <ClarityConsent />

      {isPractice ? (
        <div className="practice-shell">
          <header className="practice-header">
            <button type="button" className="icon-button" onClick={() => { router.push("/"); }} aria-label="Về Hôm nay">
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <div className="practice-title">
              <h1 className="practice-h1">{PRACTICE_TITLES[pathname] || "Luyện nói"}</h1>
              <p className="practice-sub">{pathname.replace(/^\//, "")}</p>
            </div>
            <div className="practice-header-actions">
              <ThemeToggle />
              <Link
                className="icon-button"
                href="/settings"
                aria-label="Cài đặt"
              >
                <Settings size={18} aria-hidden="true" />
              </Link>
            </div>
          </header>
          <main className="practice-main">
            <div hidden={!ready} inert={!ready}>
              <ConnectionGate key={`${user?.id ?? "guest"}:${pathname}`}>{children}</ConnectionGate>
            </div>
          </main>
        </div>
      ) : (
        <>
          <aside className="sidebar">
            <Link className="brand brand-link" href="/" aria-label="EnVi Speak">
              <span className="brand-mark">e</span>
              <span className="brand-name">
                EnVi <strong>Speak</strong>
              </span>
            </Link>

            <nav className="side-nav" aria-label="Chọn bài luyện">
              {sidebarGroups.map((group) => (
                <div key={group.label} className="nav-group">
                  {group.items.length > 1 && <h3 className="nav-group-label">{group.label}</h3>}
                  {group.items.map(({ href, label, icon: Icon }) => (
                    <Link
                      className={`nav-link${isActive(href) ? " is-active" : ""}`}
                      href={href}
                      key={href}
                      aria-label={label}
                      title={label}
                      aria-current={isActive(href) ? "page" : undefined}
                    >
                      <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </nav>

            <div className="sidebar-bottom">
              <Link
                className={`nav-link settings-link${isActive("/settings") ? " is-active" : ""}`}
                href="/settings"
                aria-label="Cài đặt"
                title="Cài đặt"
                aria-current={isActive("/settings") ? "page" : undefined}
              >
                <Settings size={19} strokeWidth={1.9} aria-hidden="true" />
                <span>Cài đặt</span>
              </Link>
              <div className="sync-indicator">
                <div className="sync-dot" />
                <span className="sync-text">{user ? "Đã đăng nhập" : "Khách"}</span>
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
              <ThemeToggle />
              <Link
                className="icon-button settings-button"
                href="/settings"
                aria-label="Cài đặt"
                title="Cài đặt"
              >
                <Settings size={18} aria-hidden="true" />
              </Link>
            </header>

            <main className="main-content">
              {!ready && <p role="status">Đang mở hồ sơ học…</p>}
              <div hidden={!ready} inert={!ready}>
                <ConnectionGate key={`${user?.id ?? "guest"}:${pathname}`}>{children}</ConnectionGate>
              </div>
            </main>

            <nav className="mobile-nav" aria-label="Điều hướng chính">
              {mobileMainLinks.map(({ href, label, icon: Icon }) => (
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
              <button type="button" className="mobile-nav-link mobile-nav-more" aria-label="Thêm" onClick={() => { document.getElementById("mobile-more-sheet")?.classList.remove("hidden"); }}>
                <Layers size={20} strokeWidth={1.9} aria-hidden="true" />
                <span>Thêm</span>
              </button>
              <SheetMobile id="mobile-more-sheet" links={mobileMoreLinks} isActive={isActive} />
            </nav>
          </div>
        </>
      )}
    </div>
  );
}

function SheetMobile({ id, links, isActive }: { id: string; links: typeof mobileMoreLinks; isActive: (href: string) => boolean }) {
  return (
    <div id={id} className="mobile-more-panel fixed inset-0 z-50 hidden flex-col bg-surface">
      <div className="absolute right-4 top-4">
        <button type="button" className="icon-button" onClick={() => { document.getElementById(id)?.classList.add("hidden"); }} aria-label="Đóng">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <nav className="flex-1 flex flex-col p-6 space-y-4 border-b border-line pb-6">
        <h3 className="text-sm font-semibold text-ink-soft uppercase tracking-wider">Thêm</h3>
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            className={`flex items-center gap-10 px-3 py-2.5 rounded-xl text-ink hover:bg-surface-soft hover:text-teal-600 dark:hover:text-teal-400 transition-colors ${isActive(href) ? "bg-teal-light text-teal-dark font-semibold" : ""}`}
            href={href}
            key={href}
            aria-current={isActive(href) ? "page" : undefined}
            onClick={() => document.getElementById(id)?.classList.add("hidden")}
          >
            <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
