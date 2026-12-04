"use client";

import { syncSignedInAccount } from "@/lib/sync";
import { useEffect } from "react";

export function SyncRuntime() {
  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return;
    }

    let disposed = false;
    let retryTimer: number | null = null;
    let retryCount = 0;

    const synchronize = async () => {
      if (disposed || !navigator.onLine) return;
      try {
        await syncSignedInAccount();
        retryCount = 0;
      } catch (error) {
        console.error("Background sync failed; the outbox is retained.", error);
        retryCount += 1;
        const delay = Math.min(60_000, 1_000 * 2 ** Math.min(retryCount, 6));
        const jitter = Math.floor(Math.random() * 500);
        retryTimer = window.setTimeout(synchronize, delay + jitter);
      }
    };

    const handleOnline = () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      retryCount = 0;
      void synchronize();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") void synchronize();
    };

    void synchronize();
    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposed = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return null;
}
