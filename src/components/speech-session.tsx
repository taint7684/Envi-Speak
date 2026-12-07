"use client";

import Link from "next/link";
import { ArrowLeft, Mic, Volume2, Waves } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";
import type { Sentence } from "@/lib/content";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { syncSignedInAccount } from "@/lib/sync";
import { connectionLost } from "@/components/connection-gate";

const errorCopy = {
  permission:
    "Bạn có thể bật quyền mic trong cài đặt trình duyệt rồi thử lại.",
  device: "Bạn có thể thử lại hoặc quay về bài học.",
  unsupported: "Bạn có thể thử lại hoặc quay về bài học.",
  interrupted: "Bạn có thể thử lại hoặc quay về bài học.",
  "no-speech": "Bạn có thể đưa mic lại gần và nói thêm một lượt.",
  cue: "Bạn có thể thử lại hoặc quay về bài học.",
};

export function SpeechSession({ sentence }: { sentence: Sentence }) {
  const speech = useSpeechMetrics();
  const [hintOpen, setHintOpen] = useState(false);
  const [savedRecordingId, setSavedRecordingId] = useState("");
  const [saveError, setSaveError] = useState("");
  const [playbackError, setPlaybackError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const savedBlobsRef = useRef(new WeakSet<Blob>());

  useEffect(() => {
    const pause = () => audioRef.current?.pause();
    window.addEventListener(connectionLost, pause);
    return () => {
      pause();
      window.removeEventListener(connectionLost, pause);
    };
  }, []);

  useEffect(() => {
    const blob = speech.recordingBlob;
    if (speech.status !== "recorded" || !blob || savedBlobsRef.current.has(blob)) {
      return;
    }

    let active = true;
    savedBlobsRef.current.add(blob);
    const saveLocally = async () => {
      const profileId = await getActiveProfileId();
      const recordingId = await saveRecording(
        profileId,
        sentence.id,
        blob,
        speech.onsetLatencyMs,
      );
      if (active) setSavedRecordingId(recordingId);

      void syncSignedInAccount().catch((error: unknown) => {
        console.error("Recording is saved locally; background sync failed.", error);
      });
    };

    void saveLocally().catch((caught: unknown) => {
      console.error("Could not save the recording locally.", caught);
      if (active) {
        setSaveError(
          caught instanceof Error
            ? caught.message
            : "The recording could not be saved.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, [
    sentence.id,
    speech.onsetLatencyMs,
    speech.recordingBlob,
    speech.status,
  ]);

  const startRecording = () => {
    setSaveError("");
    setPlaybackError("");
    void speech.start(sentence.cue_en).catch((caught: unknown) => {
      console.error("Could not start speech capture.", caught);
      setSaveError(
        caught instanceof Error ? caught.message : "Speech capture could not start.",
      );
    });
  };

  const repeat = () => {
    speech.reset();
    startRecording();
  };

  const playRecording = async () => {
    if (!speech.recordingUrl) return;
    setPlaybackError("");
    const audio = new Audio(speech.recordingUrl);
    audioRef.current = audio;
    try {
      await audio.play();
    } catch (caught) {
      console.error("Could not play the saved recording.", caught);
      setPlaybackError(
        caught instanceof Error ? caught.message : "Recording playback failed.",
      );
    }
  };

  const statusText =
    speech.status === "idle"
      ? "Sẵn sàng nghe bạn."
      : speech.status === "listening"
        ? "Đang nghe"
        : speech.status === "processing"
          ? "Đang xử lý bản ghi…"
          : speech.status === "recorded"
            ? "Nói được là thắng."
            : "";

  const retryLabel =
    speech.error === "permission"
      ? "Thử mic lại"
      : speech.error === "no-speech"
        ? "Nói lại"
        : "Thử lại";

  return (
    <div className="speech-session">
      <Link className="back-link" href="/flashcards">
        <ArrowLeft size={16} aria-hidden="true" />
        Về bài học
      </Link>

      <div className="speech-content">
        <div className="speech-state" aria-live="polite">
          {statusText}
        </div>

        {speech.status === "recorded" && (
          <div className="speech-result">
            <h1 lang="en">{sentence.en}</h1>
            {speech.onsetLatencyMs !== null && (
              <p className="speech-metric">
                Onset latency: {speech.onsetLatencyMs} ms
              </p>
            )}
            {savedRecordingId && (
              <span className="recording-saved">
                {savedRecordingId}
              </span>
            )}
            {sentence.vi_hint && (
              <div className="hint-area">
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => setHintOpen((open) => !open)}
                  aria-expanded={hintOpen}
                >
                  Xem gợi ý tiếng Việt
                </button>
                {hintOpen && (
                  <p className="sentence-hint" lang="vi">
                    {sentence.vi_hint}
                  </p>
                )}
              </div>
            )}
            <button
              className="button button-outline"
              type="button"
              onClick={() => void playRecording()}
              disabled={!speech.recordingUrl}
            >
              <Volume2 size={18} aria-hidden="true" />
              Nghe lại
            </button>
          </div>
        )}

        {speech.error && (
          <div className="speech-error" role="alert">
            <p>{errorCopy[speech.error]}</p>
            <div className="speech-error-actions">
              <button
                className="button button-outline"
                type="button"
                onClick={repeat}
              >
                {retryLabel}
              </button>
              <Link className="button button-outline" href="/flashcards">
                Về bài học
              </Link>
            </div>
          </div>
        )}

        {(saveError || playbackError) && (
          <p className="speech-error-technical" role="alert">
            {saveError || playbackError}
          </p>
        )}
      </div>

      <div className="speech-controls">
        {speech.status === "listening" && (
          <div className="speech-wave" aria-hidden="true">
            {Array.from({ length: 7 }, (_, index) => (
              <span
                key={index}
                style={{
                  height: `${8 + speech.speakingLevel * (14 + (index % 3) * 7)}px`,
                }}
              />
            ))}
          </div>
        )}
        {speech.status === "recorded" ? (
          <button className="button button-primary" type="button" onClick={repeat}>
            Nói lại
          </button>
        ) : (
          <button
            className={`mic-orb${speech.status === "listening" ? " is-listening" : ""}`}
            type="button"
            disabled={
              speech.status === "requesting" || speech.status === "processing"
            }
            onClick={speech.status === "listening" ? speech.stop : startRecording}
            aria-label={speech.status === "listening" ? "Dừng ghi" : "Bật mic"}
          >
            {speech.status === "listening" ? (
              <Waves size={28} aria-hidden="true" />
            ) : (
              <Mic size={28} aria-hidden="true" />
            )}
          </button>
        )}
        {speech.status === "listening" && (
          <button
            className="button button-outline"
            type="button"
            onClick={speech.stop}
          >
            Dừng ghi
          </button>
        )}
      </div>
    </div>
  );
}
