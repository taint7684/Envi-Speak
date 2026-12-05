"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export const connectionLost = "envi:connection-lost";

export function ConnectionGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");
  const pending = useRef<AbortController | null>(null);
  const check = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    try {
      if (!navigator.onLine) throw new Error("Offline");
      const response = await fetch("/api/connection", {
        cache: "no-store",
        signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
      });
      if (!response.ok || await response.text() !== "envi-online" || !navigator.onLine) throw new Error("Unavailable");
      if (signal.aborted) return;
      setStatus("online");
    } catch {
      if (signal.aborted) return;
      window.dispatchEvent(new Event(connectionLost));
      document.querySelectorAll("audio, video").forEach((element) => (element as HTMLMediaElement).pause());
      window.speechSynthesis?.cancel();
      setStatus("offline");
    }
  }, []);

  useEffect(() => {
    const refresh = () => void check();
    refresh();
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    window.addEventListener("focus", refresh);
    const timer = window.setInterval(refresh, 5000);
    return () => {
      pending.current?.abort();
      window.clearInterval(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [check]);

  return <>
    {status !== "online" && <section className="sentence-card" role="status">
      <h1>{status === "checking" ? "Đang kiểm tra kết nối…" : "Đang chờ kết nối mạng"}</h1>
      {status === "offline" && <>
        <p>Bật lại mạng để tiếp tục. Lượt đang luyện vẫn ở trang này.</p>
        <button type="button" className="button button-primary" onClick={() => void check()}>Kiểm tra lại</button>
      </>}
    </section>}
    <div hidden={status !== "online"} inert={status !== "online"}>{children}</div>
  </>;
}
