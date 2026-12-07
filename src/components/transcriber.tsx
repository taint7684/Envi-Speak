"use client";

import { useCallback, useState } from "react";

export type TranscriberEngine = "webspeech" | "whisper-local" | "none";

const ENGINES: { value: TranscriberEngine; label: string; note: string }[] = [
  {
    value: "webspeech",
    label: "Trình duyệt (Web Speech API)",
    note: "Chỉ khi trình duyệt hỗ trợ. âm thanh có thể được trình duyệt gửi đến dịch vụ nhận dạng của nhà cung cấp nếu không xử lý hoàn toàn trên máy.",
  },
  {
    value: "whisper-local",
    label: "Whisper chạy trên máy (tải một lần)",
    note: "Hoàn toàn cục bộ, miễn phí. Cần tải model một lần và duyệt trình duyệt. Cache lại sau khi tải.",
  },
  {
    value: "none",
    label: "Không chuyển giọng thành chữ",
    note: "Ẩn chỉ số STT (WPM, số từ). Dùng tự tick khi đánh giá bản ghi.",
  },
];

const STORAGE_KEY = "envi:transcriber-engine";

function getSavedEngine(): TranscriberEngine {
  if (typeof window === "undefined") return "webspeech";
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "webspeech" || v === "whisper-local" || v === "none") return v;
  } catch {}
  return "webspeech";
}

export function Transcriber({ onChange }: { onChange?: (engine: TranscriberEngine) => void }) {
  const [engine, setEngine] = useState<TranscriberEngine>(getSavedEngine);
  const [whisperReady, setWhisperReady] = useState<boolean | null>(null);

  const checkWhisper = useCallback(async () => {
    // Whisper-local (Transformers.js) is optional and not a project dependency.
    // Mark available only if the app later opts into it; otherwise stays null → treated as unavailable.
    setWhisperReady(false);
  }, []);

  useCallback(() => {
    void checkWhisper();
  }, [checkWhisper]);

  const select = (next: TranscriberEngine) => {
    setEngine(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
    onChange?.(next);
    if (next === "whisper-local") void checkWhisper();
  };

  const current = ENGINES.find((e) => e.value === engine)!;

  return (
    <section className="sentence-card speaking-form" aria-label="Bộ chuyển giọng thành chữ">
      <h2>Bộ nhận dạng giọng nói</h2>
      <p>Chọn cách chuyển lời nói thành chữ. Chỉ dùng để ước tính WPM/số từ, **không** chấm phát âm.</p>
      <div className="sentence-actions" role="radiogroup" aria-label="Engine STT">
        {ENGINES.map((e) => {
          const disabled = e.value === "whisper-local" && whisperReady === false;
          return (
            <label key={e.value} className="button button-outline" style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", minWidth: "0" }}>
              <input type="radio" name="stt-engine" value={e.value} checked={engine === e.value} onChange={() => select(e.value)} aria-hidden="true" />
              <span style={{ flex: 1, minWidth: "0" }}>
                <strong>{e.label}</strong>{disabled ? " (chưa sẵn sàng)" : ""}
                <br />
                <span style={{ fontSize: "0.85rem", opacity: 0.8 }}>{e.note}</span>
              </span>
            </label>
          );
        })}
      </div>
      {engine === "whisper-local" && whisperReady === null && <p role="status">Đang kiểm tra khả năng chạy trên máy…</p>}
      {engine === "whisper-local" && whisperReady === false && <p role="status">Trình duyệt này chưa hỗ trợ Whisper cục bộ. Hãy dùng trình duyệt hoặc tắt STT.</p>}
      <p className="card-overline">Đang dùng: <strong>{current.label}</strong> · {current.note}</p>
    </section>
  );
}
