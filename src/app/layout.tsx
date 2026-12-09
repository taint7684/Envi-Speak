import type { Metadata, Viewport } from "next";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "EnVi Speak — Luyện nói tiếng Anh",
  description: "Cứ nói theo cách của bạn.",
  applicationName: "EnVi Speak",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "EnVi Speak",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#faf8f5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" data-theme="light" suppressHydrationWarning>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap"
        />
      </head>
      <body>
        <Suspense fallback={<main aria-busy="true">Đang mở bài học…</main>}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}
