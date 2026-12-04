import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "EnVi Speak — Luyện nói tiếng Anh",
  description:
    "Không gian luyện nói tiếng Anh B2 của bạn. Bản xem trước giao diện P1.",
  applicationName: "EnVi Speak",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "EnVi Speak",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#f7f8f5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" data-theme="light">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
