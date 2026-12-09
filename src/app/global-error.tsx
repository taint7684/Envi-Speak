"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCw, Home } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  const message = error?.message ?? "Đã có lỗi không mong muốn.";
  return (
    <html lang="vi" data-theme="light" suppressHydrationWarning>
      <body className="page-stack">
        <h1>Đã có lỗi hệ thống</h1>
        <p className="sentence-hint">{message}</p>
        <div className="sentence-actions sentence-start">
          <button type="button" className="button button-outline" onClick={() => { reset(); }}>
            <RefreshCw size={16} aria-hidden="true" /> Thử lại
          </button>
          <button type="button" className="button button-outline" onClick={() => { window.history.back(); }}>
            <ArrowLeft size={16} aria-hidden="true" /> Về trang trước
          </button>
          <Link href="/" className="button button-outline">
            <Home size={16} aria-hidden="true" /> Về Hôm nay
          </Link>
        </div>
      </body>
    </html>
  );
}
