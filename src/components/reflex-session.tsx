"use client";

import Link from "next/link";
import { useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "./practice-recorder";
import type { Sentence } from "@/lib/content";
import { appendEvent, appendReviewEvent } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import type { Rating } from "@/lib/replay";
import { reflexRating } from "@/lib/scheduler";

const stages = ["Nghe", "Nhại", "Tình huống", "Đổi cách nói", "Dùng trong đời thật", "Lịch ôn"];
const drills = [
  "Answer with a true detail about yourself.",
  "Reply as if the situation were happening now.",
  "Say the idea and add three short sentences.",
  "Say the same idea another way.",
  "Explain the idea without using its main word.",
  "Listen again and retell the idea in your own words.",
];

export function ReflexSession({ sentence }: { sentence: Sentence }) {
  const [step, setStep] = useState(0);
  const [imitation, setImitation] = useState(0);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [latency, setLatency] = useState<number | null>(null);
  const [result, setResult] = useState<"ready" | "saving" | "saved" | "retry">("ready");
  const [voice, setVoice] = useState("en-US");
  const drill = (Number(sentence.id.match(/\d+$/)?.[0] ?? 1) - 1) % drills.length;
  const cues = [
    "",
    "Repeat the phrase you heard.",
    sentence.cue_en,
    sentence.slots.length
      ? `Say it again using one of these options: ${sentence.slots.join(", ")}.`
      : drills[Math.max(0, drill)],
    "Use this idea to say something true about your day.",
  ];

  function listen() {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(sentence.en);
    utterance.lang = voice;
    utterance.onend = () => setReady(true);
    utterance.onerror = () => setReady(true);
    window.speechSynthesis.speak(utterance);
  }

  async function record(turn: CapturedTurn) {
    await saveRecording(await getActiveProfileId(), sentence.id, turn.blob, turn.onset, {
      module: "reflex", duration: turn.duration, longest: turn.longest, pauses: turn.pauses,
      layer: sentence.layer, completeSentence: false,
    });
    if (step === 2) setLatency(turn.onset);
    setReady(true);
  }

  async function finish(rating: Rating) {
    if (result === "saving" || result === "saved") return;
    setResult("saving");
    try {
      await appendReviewEvent(await getActiveProfileId(), sentence.id, reflexRating(rating, latency));
      setResult("saved");
    } catch {
      setResult("retry");
    }
  }

  return (
    <div className="page-stack">
      <Link href="/flashcards">Về Cụm từ phản xạ</Link>
      <h1>{stages[step]}</h1>
      <progress max={6} value={step + 1} aria-label="Tiến độ Reflex" />
      {step === 0 && <>
        <label>Giọng mẫu <select value={voice} onChange={(event) => setVoice(event.target.value)}>
          <option value="en-US">Mỹ</option><option value="en-GB">Anh</option><option value="en-AU">Úc</option>
        </select></label>
        <button type="button" className="button button-primary" onClick={listen}>Nghe câu mẫu</button>
      </>}
      {step === 1 && imitation === 0 && <p lang="en">{sentence.en}</p>}
      {step >= 1 && step <= 4 && <PracticeRecorder key={`${step}:${imitation}`} cue={cues[step]} onSave={record} />}
      {step === 2 && sentence.vi_hint && ready && <div className="speaking-hints">
        <button type="button" className="button button-outline" onClick={() => {
          if (!usedHint) void getActiveProfileId().then((id) => appendEvent(id, "lifeline_used", { v: 1, sentence_id: sentence.id })).catch(() => {});
          setUsedHint(true); setHint(!hint);
        }}>
          Xem gợi ý tiếng Việt
        </button>
        {hint && <p>{sentence.vi_hint}</p>}
      </div>}
      {step < 5 && <button type="button" className="button button-outline" disabled={!ready}
        onClick={() => {
          if (step === 1 && imitation === 0) setImitation(1);
          else setStep(step + 1);
          setHint(false);
          setReady(false);
        }}>Tiếp tục</button>}
      {step === 5 && result !== "saved" && <div className="sentence-actions">
        {(["Chưa nhớ", "Còn chậm", "Bật ra"] as const).map((label, index) =>
          <button key={label} type="button" className="button button-outline"
            disabled={result === "saving"}
            onClick={() => void finish((index + 1) as Rating)}>{label}</button>)}
        {latency !== null && (
          <p className="card-overline" style={{ fontSize: "0.85rem", marginTop: "6px" }}>
            Phản xạ {latency.toFixed(0)} ms · {latency < 2000 ? "Nhanh (Easy)" : latency < 4000 ? "Bình thường (Good)" : latency < 6000 ? "Chậm (Hard)" : "Rất chậm (Again)"}
          </p>
        )}
      </div>}
      {result === "retry" && <p role="status">Bạn có thể thử lưu lịch ôn lại.</p>}
      {result === "saved" && <Link className="button button-primary" href="/flashcards">Đã lưu lịch ôn · Luyện tiếp</Link>}
    </div>
  );
}
