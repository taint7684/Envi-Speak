"use client";

import { ArrowRight, Lightbulb, Volume2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Sentence } from "@/lib/content";

export function SentenceCard({ sentence, showAnswer = false }: { sentence: Sentence; showAnswer?: boolean }) {
  const [hintOpen, setHintOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(showAnswer);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const playSentence = () => {
    if (!window.speechSynthesis) {
      console.error("Speech synthesis is unavailable in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(sentence.en);
    utterance.lang = "en-US";
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (event) => {
      setIsSpeaking(false);
      console.error("Sentence speech playback failed.", event.error);
    };
    window.speechSynthesis.speak(utterance);
  };

  return (
    <article className="sentence-card">
      {sentence.origin === "ai_generated" && <p className="card-overline">Câu do AI tạo</p>}
      <p className="sentence-cue" lang="en">{sentence.cue_en}</p>
      {answerOpen && <h2 lang="en">{sentence.en}</h2>}
      <div className="sentence-actions">
        <button className="button button-outline" type="button" aria-expanded={answerOpen}
          onClick={() => setAnswerOpen(!answerOpen)}>{answerOpen ? "Ẩn đáp án" : "Hiện đáp án"}</button>
        <button
          className="button button-outline"
          type="button"
          onClick={playSentence}
          aria-pressed={isSpeaking}
        >
          <Volume2 size={18} aria-hidden="true" />
          Nghe lại
        </button>
        <button
          className="button button-outline hint-button"
          type="button"
          onClick={() => setHintOpen((open) => !open)}
          aria-expanded={hintOpen}
          disabled={!sentence.vi_hint}
        >
          <Lightbulb size={18} aria-hidden="true" />
          {hintOpen ? "Ẩn gợi ý" : "Xem gợi ý"}
        </button>
        <Link className="button button-primary sentence-start" href={`/speak/${encodeURIComponent(sentence.id)}`}>
          Bắt đầu
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      {hintOpen && sentence.vi_hint && (
        <p className="sentence-hint" lang="vi">
          {sentence.vi_hint}
        </p>
      )}
    </article>
  );
}
