"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { usePathname } from "next/navigation";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";

type BrowserRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: {
    resultIndex: number;
    results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
  }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

export interface CapturedTurn {
  blob: Blob;
  onset: number | null;
  duration: number;
  longest: number;
  pauses: number;
  elapsed: number;
  transcript?: string;
}

export function PracticeRecorder({ cue, onSave, maxSeconds, pauseHints, silent, autoSave, onInterim, onTranscriptStop, onStatus, onNoSpeech, hideSaveAction, hideCue }: {
  cue: string;
  onSave: (turn: CapturedTurn) => Promise<void>;
  maxSeconds?: number;
  pauseHints?: boolean;
  silent?: boolean;
  autoSave?: boolean;
  onInterim?: (text: string) => void;
  onTranscriptStop?: (text: string) => void;
  onStatus?: (status: "idle" | "recording" | "processing" | "recorded") => void;
  onNoSpeech?: () => void;
  hideSaveAction?: boolean;
  hideCue?: boolean;
}) {
  const pathname = usePathname();
  const speech = useSpeechMetrics(`${pathname}:${cue}`);
  const [state, setState] = useState<"ready" | "saving" | "saved" | "retry">("ready");
  const [remaining, setRemaining] = useState(maxSeconds);
  const [debug] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).has("debug") || window.localStorage.getItem("envi-debug") === "1";
  });
  const { status, stop, cueReady } = speech;
  const {
    recordingBlob,
    onsetLatencyMs,
    speechSeconds,
    longestSpeechSeconds,
    pauseCount,
    elapsedSeconds,
    clearDraft,
  } = speech;
  const recognitionRef = useRef<BrowserRecognition | null>(null);
  const finalTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const capturedTranscriptRef = useRef("");
  const finalPartsRef = useRef<string[]>([]);
  const stopTimerRef = useRef<number | null>(null);

  function startLiveTranscript() {
    finalTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    finalPartsRef.current = [];
    capturedTranscriptRef.current = "";
    onInterim?.("");
    if (!onInterim) return;
    const browser = window as Window & {
      SpeechRecognition?: new () => BrowserRecognition;
      webkitSpeechRecognition?: new () => BrowserRecognition;
    };
    const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const alternative = event.results[index][0];
        const piece = alternative?.transcript?.trim();
        if (!piece) continue;
        if (event.results[index].isFinal) {
          finalPartsRef.current[index] = piece;
        } else {
          interim = [interim, piece].filter(Boolean).join(" ").trim();
        }
      }
      finalTranscriptRef.current = finalPartsRef.current.filter(Boolean).join(" ").trim();
      interimTranscriptRef.current = interim;
      const combined = [finalTranscriptRef.current, interimTranscriptRef.current].filter(Boolean).join(" ").trim();
      capturedTranscriptRef.current = combined;
      if (combined) onInterim?.(combined);
    };
    recognition.onerror = () => {};
    recognition.onend = () => {
      recognitionRef.current = null;
      const combined = [finalTranscriptRef.current, interimTranscriptRef.current].filter(Boolean).join(" ").trim();
      if (combined) {
        capturedTranscriptRef.current = combined;
        onInterim?.(combined);
        onTranscriptStop?.(combined);
      }
    };
    recognitionRef.current = recognition;
    try { recognition.start(); } catch { recognitionRef.current = null; }
  }

  function stopLiveTranscript() {
    try { recognitionRef.current?.stop(); } catch {}
    const combined = [finalTranscriptRef.current, interimTranscriptRef.current].filter(Boolean).join(" ").trim();
    if (combined) capturedTranscriptRef.current = combined;
    if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current);
    stopTimerRef.current = window.setTimeout(() => {
      const finalCombined = [finalTranscriptRef.current, interimTranscriptRef.current].filter(Boolean).join(" ").trim();
      if (finalCombined) {
        capturedTranscriptRef.current = finalCombined;
        onInterim?.(finalCombined);
        onTranscriptStop?.(finalCombined);
      }
    }, 180);
    return combined;
  }

  const stopTimedTurn = useEffectEvent(() => {
    capturedTranscriptRef.current = stopLiveTranscript();
    stop();
  });

  useEffect(() => { onStatus?.(status === "listening" ? "recording" : status === "recorded" ? "recorded" : status === "processing" ? "processing" : "idle"); }, [status, onStatus]);
  useEffect(() => {
    if (speech.error === "no-speech") onNoSpeech?.();
  }, [speech.error, onNoSpeech]);

  useEffect(() => () => {
    try { recognitionRef.current?.stop(); } catch {}
    if (stopTimerRef.current !== null) window.clearTimeout(stopTimerRef.current);
  }, []);

  useEffect(() => {
    if (!autoSave || status !== "recorded" || !recordingBlob || state !== "ready") return;
    let active = true;
    const timer = window.setTimeout(() => setState("saving"), 0);
    const saving = onSave({
      blob: recordingBlob,
      onset: onsetLatencyMs,
      duration: speechSeconds,
      longest: longestSpeechSeconds,
      pauses: pauseCount,
      elapsed: elapsedSeconds,
      transcript: capturedTranscriptRef.current,
    });
    void saving.then(async () => {
      if (!active) return;
      await clearDraft();
      setState("saved");
    }).catch(() => { if (active) setState("retry"); });
    return () => { active = false; window.clearTimeout(timer); };
  }, [
    autoSave,
    onSave,
    recordingBlob,
    speechSeconds,
    onsetLatencyMs,
    longestSpeechSeconds,
    pauseCount,
    elapsedSeconds,
    clearDraft,
    status,
    state,
  ]);
  useEffect(() => {
    if (status !== "listening" || !cueReady || maxSeconds === undefined) return;
    const deadline = performance.now() + maxSeconds * 1000;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) stopTimedTurn();
    };
    const timer = window.setInterval(tick, 150);
    return () => window.clearInterval(timer);
  }, [maxSeconds, status, cueReady]);

  async function save() {
    if (!speech.recordingBlob || state === "saving" || state === "saved") return;
    setState("saving");
    try {
      await onSave({
        blob: speech.recordingBlob,
        onset: speech.onsetLatencyMs,
        duration: speech.speechSeconds,
        longest: speech.longestSpeechSeconds,
        pauses: speech.pauseCount,
        elapsed: maxSeconds !== undefined ? Math.min(maxSeconds, speech.elapsedSeconds) : speech.elapsedSeconds,
        transcript: capturedTranscriptRef.current,
      });
      await speech.clearDraft();
      setState("saved");
    } catch {
      setState("retry");
    }
  }

  return (
    <section className="sentence-card" data-recording={status === "listening" || status === "requesting"}>
      {!hideCue && <p>{cue}</p>}
      {remaining !== undefined && <p aria-label="Thời gian còn lại">{remaining}s</p>}
      {pauseHints && status === "listening" && speech.longPause && (
        <p lang="en" role="status">Let me think. · Who? · What? · Where? · When? · Why?</p>
      )}
      {speech.status === "listening" ? (
        <button className="button button-primary large-mic" type="button" onClick={() => {
          capturedTranscriptRef.current = stopLiveTranscript();
          speech.stop();
        }}><Square size={20} aria-hidden="true" /> Dừng ghi</button>
      ) : (
        <button className="button button-primary large-mic" type="button"
          disabled={speech.status === "requesting" || speech.status === "processing" || state === "saving"}
          onClick={() => {
            setState("ready");
            setRemaining(maxSeconds);
            onInterim?.("");
            startLiveTranscript();
            void speech.start(silent ? null : cue);
          }}><Mic size={24} aria-hidden="true" /> {speech.recordingBlob ? "Nói lại" : "Bật mic"}</button>
      )}
      {speech.error && <p role="status">Bạn có thể kiểm tra quyền mic rồi thử lại.</p>}
      {speech.status === "requesting" && <p role="status">Đang mở quyền mic… Nếu trình duyệt chưa hỏi, hãy cho phép microphone trong thanh địa chỉ.</p>}
      {speech.recordingUrl && <audio controls src={speech.recordingUrl} />}
      {(debug || speech.error) && (
        <details open={!!speech.error} style={{ fontSize: "0.8rem", opacity: 0.85 }}>
          <summary>Chẩn đoán</summary>
          <p>SpeechRecognition: {typeof (window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition !== "undefined" || typeof (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition !== "undefined" ? "có" : "không"}</p>
          <p>Trạng thái mic: {speech.status}</p>
          <p>File ghi âm: {speech.recordingBlob ? `${speech.recordingBlob.size} bytes · ${speech.recordingBlob.type || "unknown"}` : "chưa có"}</p>
        </details>
      )}
      {!hideSaveAction && speech.status === "recorded" && speech.recordingBlob && state !== "saved" && (
        <button className="button button-outline" type="button" disabled={state === "saving"}
          onClick={() => void save()}>Lưu lượt nói</button>
      )}
      {state === "saved" && <p role="status">Đã lưu lượt nói.</p>}
      {state === "retry" && <p role="status">Bạn có thể thử lưu lại.</p>}
    </section>
  );
}
