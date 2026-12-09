"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  const message = error?.message ?? "Đã xảy ra lỗi không mong muốn.";
  return (
    <main className="page-stack error-page" role="alert">
      <h1>Đã có lỗi</h1>
      <p className="sentence-hint">{message}</p>
      <div className="sentence-actions sentence-start">
        <button type="button" className="button button-default" onClick={() => { reset(); }}>
          <RefreshCw size={16} aria-hidden="true" /> Thử lại
        </button>
        <button type="button" className="button button-outline" onClick={() => { window.history.back(); }}>
          <ArrowLeft size={16} aria-hidden="true" /> Về trang trước
        </button>
        <Link href="/" className="button button-outline">Về Hôm nay</Link>
      </div>
    </main>
  );
}
