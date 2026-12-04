"use client";

import { useEffect, useState } from "react";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";

export interface CapturedTurn {
  blob: Blob;
  onset: number | null;
  duration: number;
  longest: number;
}

export function PracticeRecorder({ cue, onSave, maxSeconds, pauseHints }: {
  cue: string;
  onSave: (turn: CapturedTurn) => Promise<void>;
  maxSeconds?: number;
  pauseHints?: boolean;
}) {
  const speech = useSpeechMetrics();
  const [state, setState] = useState<"ready" | "saving" | "saved" | "retry">("ready");
  const [remaining, setRemaining] = useState(maxSeconds);
  const { status, stop, cueReady } = speech;
  useEffect(() => {
    if (status !== "listening" || !cueReady || maxSeconds === undefined) return;
    const deadline = performance.now() + maxSeconds * 1000;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) stop();
    };
    const timer = window.setInterval(tick, 150);
    return () => window.clearInterval(timer);
  }, [maxSeconds, status, stop, cueReady]);

  async function save() {
    if (!speech.recordingBlob || state === "saving" || state === "saved") return;
    setState("saving");
    try {
      await onSave({
        blob: speech.recordingBlob,
        onset: speech.onsetLatencyMs,
        duration: speech.speechSeconds,
        longest: speech.longestSpeechSeconds,
      });
      setState("saved");
    } catch {
      setState("retry");
    }
  }

  return (
    <section className="sentence-card">
      <p lang="en">{cue}</p>
      {remaining !== undefined && <p aria-label="Thời gian còn lại">{remaining}s</p>}
      {pauseHints && status === "listening" && speech.longPause && (
        <p lang="en" role="status">Let me think. · Who? · What? · Where? · When? · Why?</p>
      )}
      {speech.status === "listening" ? (
        <button className="button button-primary" type="button" onClick={() => {
          speech.stop();
        }}>Dừng ghi</button>
      ) : (
        <button className="button button-primary" type="button"
          disabled={speech.status === "requesting" || speech.status === "processing" || state === "saving"}
          onClick={() => {
            setState("ready");
            setRemaining(maxSeconds);
            void speech.start(cue);
          }}>{speech.recordingBlob ? "Nói lại" : "Bật mic"}</button>
      )}
      {speech.error && <p role="status">Bạn có thể kiểm tra quyền mic rồi thử lại.</p>}
      {speech.recordingUrl && <audio controls src={speech.recordingUrl} />}
      {speech.status === "recorded" && speech.recordingBlob && state !== "saved" && (
        <button className="button button-outline" type="button" disabled={state === "saving"}
          onClick={() => void save()}>Lưu lượt nói</button>
      )}
      {state === "saved" && <p role="status">Đã lưu lượt nói.</p>}
      {state === "retry" && <p role="status">Bạn có thể thử lưu lại.</p>}
    </section>
  );
}
