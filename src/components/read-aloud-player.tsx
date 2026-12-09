"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SkipBack, SkipForward, Pause, Play, Timer, VolumeX, Mic, AlertTriangle } from "lucide-react";
import { Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

interface ReadAloudPlayerProps {
  text: string;
  lang?: string;
  onEnd?: () => void;
  className?: string;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const RATES = [0.75, 1, 1.25] as const;

export function ReadAloudPlayer({ text, lang = "en-US", onEnd, className }: ReadAloudPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [rate, setRate] = useState(1);
  const [utteranceStartTime, setUtteranceStartTime] = useState<number | null>(null);
  const [elapsedInUtterance, setElapsedInUtterance] = useState(0);

  const sentences = useMemo(() => splitSentences(text), [text]);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const cancelledRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const synthSupported = typeof window !== "undefined" && !!window.speechSynthesis;

  useEffect(() => {
    if (!synthSupported) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, [synthSupported]);

  useEffect(() => {
    if (!voices.length) return;
    const match = voices.find((v) => v.lang.startsWith(lang.split("-")[0])) ?? voices[0];
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedVoice((current) => (current?.name === match.name ? current : match));
  }, [voices, lang]);

  useEffect(() => {
    if (!playing || utteranceStartTime === null) return;
    animationFrameRef.current = window.requestAnimationFrame(() => {
      setElapsedInUtterance(Date.now() - utteranceStartTime);
    });
    return () => {
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [playing, utteranceStartTime]);

  const speak = useCallback(() => {
    if (!synthSupported) {
      setError("Trình duyệt không hỗ trợ giọng đọc.");
      return;
    }
    if (sentences.length === 0) return;

    const availableVoices = window.speechSynthesis.getVoices();
    if (!availableVoices.some((v) => v.lang.startsWith(lang.split("-")[0]))) {
      setError("Không tìm thấy giọng tiếng Anh en-US. Cài đặt gói ngôn ngữ trong cài đặt trình duyệt.");
      return;
    }

    setError(null);
    setPaused(false);
    cancelledRef.current = false;
    setElapsedInUtterance(0);
    window.speechSynthesis.cancel();

    const startFrom = (index: number) => {
      if (cancelledRef.current || index >= sentences.length) {
        setPlaying(false);
        setPaused(false);
        setUtteranceStartTime(null);
        setElapsedInUtterance(0);
        onEnd?.();
        return;
      }

      setSentenceIndex(index);
      const utterance = new SpeechSynthesisUtterance(sentences[index]);
      utterance.lang = lang;
      utterance.rate = rate;
      if (selectedVoice) utterance.voice = selectedVoice;
      currentUtteranceRef.current = utterance;

      const startTime = Date.now();
      setUtteranceStartTime(startTime);
      setElapsedInUtterance(0);

      utterance.onend = () => {
        if (cancelledRef.current) return;
        currentUtteranceRef.current = null;
        setUtteranceStartTime(null);
        setElapsedInUtterance(0);
        startFrom(index + 1);
      };
      utterance.onerror = () => {
        if (cancelledRef.current) return;
        currentUtteranceRef.current = null;
        setUtteranceStartTime(null);
        setElapsedInUtterance(0);
        startFrom(index + 1);
      };

      window.speechSynthesis.speak(utterance);
      setPlaying(true);
    };

    startFrom(sentenceIndex);
  }, [lang, rate, selectedVoice, sentences, sentenceIndex, onEnd, synthSupported]);

  const pause = useCallback(() => {
    if (!synthSupported) return;
    window.speechSynthesis.pause();
    setPaused(true);
    setPlaying(false);
    setUtteranceStartTime(null);
  }, [synthSupported]);

  const resume = useCallback(() => {
    if (!synthSupported) return;
    window.speechSynthesis.resume();
    setPaused(false);
    setPlaying(true);
    setUtteranceStartTime(Date.now());
  }, [synthSupported]);

  const cancel = useCallback(() => {
    if (!synthSupported) return;
    cancelledRef.current = true;
    window.speechSynthesis.cancel();
    currentUtteranceRef.current = null;
    setPlaying(false);
    setPaused(false);
    setSentenceIndex(0);
    setUtteranceStartTime(null);
    setElapsedInUtterance(0);
    cancelledRef.current = false;
  }, [synthSupported]);

  const seekBackward = useCallback(() => {
    if (!synthSupported) return;
    window.speechSynthesis.cancel();
    cancelledRef.current = true;
    currentUtteranceRef.current = null;
    setPlaying(false);
    setPaused(false);
    setSentenceIndex((prev) => Math.max(0, prev - 1));
    setUtteranceStartTime(null);
    setElapsedInUtterance(0);
    cancelledRef.current = false;
    setTimeout(() => speak(), 50);
  }, [synthSupported, speak]);

  const seekForward = useCallback(() => {
    if (!synthSupported) return;
    window.speechSynthesis.cancel();
    cancelledRef.current = true;
    currentUtteranceRef.current = null;
    setPlaying(false);
    setPaused(false);
    setSentenceIndex((prev) => Math.min(sentences.length - 1, prev + 1));
    setUtteranceStartTime(null);
    setElapsedInUtterance(0);
    cancelledRef.current = false;
    setTimeout(() => speak(), 50);
  }, [synthSupported, speak, sentences.length]);

  const restart = useCallback(() => {
    cancel();
    setSentenceIndex(0);
    setTimeout(() => speak(), 50);
  }, [cancel, speak]);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (synthSupported && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [synthSupported]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA") return;

      if (event.code === "Space") {
        event.preventDefault();
        if (paused) resume();
        else if (playing) pause();
        else speak();
      } else if (event.code === "ArrowLeft") {
        event.preventDefault();
        seekBackward();
      } else if (event.code === "ArrowRight") {
        event.preventDefault();
        seekForward();
      } else if (event.code === "KeyR") {
        event.preventDefault();
        restart();
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [playing, paused, speak, pause, resume, seekBackward, seekForward, restart]);

  if (sentences.length === 0) return null;

  const hasVoices = voices.length > 0;
  const voiceMatch = hasVoices && voices.some((v) => v.lang.startsWith(lang.split("-")[0]));
  const noVoiceFallback = !synthSupported || !hasVoices;

  return (
    <div className={["read-aloud-player", className].filter(Boolean).join(" ")}>
      <div className="read-aloud-text" lang={lang}>
        {sentences.map((sentence, i) => (
          <p
            key={i}
            className={`sentence ${i === sentenceIndex ? "active" : ""} ${(playing || paused) && i === sentenceIndex ? "speaking" : ""}`}
            aria-current={i === sentenceIndex ? "true" : undefined}
          >
            {sentence}
          </p>
        ))}
      </div>

      {noVoiceFallback && (
        <div className="read-aloud-fallback" role="status">
          <Mic size={18} aria-hidden="true" />
          <span>Trình duyệt này không hỗ trợ giọng đọc (Brave/Linux). Vui lòng dùng Chrome hoặc Edge.</span>
        </div>
      )}

      {!noVoiceFallback && !voiceMatch && !error && (
        <div className="read-aloud-notice" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>Chưa có giọng tiếng Anh en-US. Cài đặt gói ngôn ngữ trong cài đặt trình duyệt.</span>
        </div>
      )}

      {error && <p className="read-aloud-error" role="status">{error}</p>}

      <div className="read-aloud-controls">
        {!playing && !paused && (
          <button type="button" className="button button-primary" onClick={speak} aria-label="Bắt đầu đọc">
            <Play size={20} aria-hidden="true" /> Bắt đầu đọc
          </button>
        )}
        {playing && (
          <button type="button" className="button button-outline" onClick={pause} aria-label="Tạm dừng">
            <Pause size={20} aria-hidden="true" /> Tạm dừng
          </button>
        )}
        {paused && (
          <button type="button" className="button button-outline" onClick={resume} aria-label="Tiếp tục">
            <Play size={20} aria-hidden="true" /> Tiếp tục
          </button>
        )}
        <button type="button" className="button button-outline" onClick={seekBackward} aria-label="Câu trước">
          <SkipBack size={20} aria-hidden="true" />
        </button>
        <button type="button" className="button button-outline" onClick={seekForward} aria-label="Câu sau">
          <SkipForward size={20} aria-hidden="true" />
        </button>
        <button type="button" className="button button-outline" onClick={restart} aria-label="Bắt đầu lại">
          <Timer size={20} aria-hidden="true" />
        </button>
        <button type="button" className="button button-outline" onClick={cancel} aria-label="Dừng đọc">
          <VolumeX size={20} aria-hidden="true" />
        </button>

        <div className="read-aloud-settings">
          <span className="read-aloud-settings-label">Tốc độ</span>
          <Select value={String(rate)} onChange={(event) => setRate(Number(event.target.value))}>
            {RATES.map((r) => (
              <option key={r} value={String(r)}>
                {String(r)}×
              </option>
            ))}
          </Select>
          {hasVoices && (
            <>
              <span className="read-aloud-settings-label">Giọng</span>
              <Select
                value={selectedVoice?.name ?? ""}
                onChange={(event) => {
                  const v = voices.find((voice) => voice.name === event.target.value);
                  setSelectedVoice(v ?? null);
                }}
              >
                {voices.map((v) => (
                  <option key={v.voiceURI} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </Select>
            </>
          )}
        </div>

        <div className="read-aloud-progress">
          <Progress value={elapsedInUtterance} max={1000} />
          <span className="read-aloud-progress-text">
            Câu {sentenceIndex + 1}/{sentences.length}
          </span>
        </div>
      </div>
    </div>
  );
}
