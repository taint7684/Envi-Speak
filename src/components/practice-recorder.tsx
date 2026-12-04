"use client";

import { useState } from "react";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";

export interface CapturedTurn {
  blob: Blob;
  onset: number | null;
  duration: number;
}

export function PracticeRecorder({ cue, onSave }: {
  cue: string;
  onSave: (turn: CapturedTurn) => Promise<void>;
}) {
  const speech = useSpeechMetrics();
  const [state, setState] = useState<"ready" | "saving" | "saved" | "retry">("ready");

  async function save() {
    if (!speech.recordingBlob || state === "saving" || state === "saved") return;
    setState("saving");
    try {
      await onSave({
        blob: speech.recordingBlob,
        onset: speech.onsetLatencyMs,
        duration: speech.speechSeconds,
      });
      setState("saved");
    } catch {
      setState("retry");
    }
  }

  return (
    <section className="sentence-card">
      <p lang="en">{cue}</p>
      {speech.status === "listening" ? (
        <button className="button button-primary" type="button" onClick={() => {
          speech.stop();
        }}>Dừng ghi</button>
      ) : (
        <button className="button button-primary" type="button"
          disabled={speech.status === "processing" || state === "saving"}
          onClick={() => {
            setState("ready");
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
