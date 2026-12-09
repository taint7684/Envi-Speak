"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Volume2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { getLocalVocabulary } from "@/lib/db";
import { getReviewProgress } from "@/lib/reviews";
import { appendReviewEvent } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import type { VocabularyEntry } from "@/lib/vocabulary";
import type { Rating } from "@/lib/replay";

type ExerciseMode = "listen-choose" | "fill-blank" | "match-meaning" | "speak-example";

const MODE_LABELS: Record<ExerciseMode, string> = {
  "listen-choose": "Nghe – chọn nghĩa",
  "fill-blank": "Điền từ vào câu",
  "match-meaning": "Ghép từ – nghĩa",
  "speak-example": "Nói câu ví dụ",
};

function wordStatus(entry: VocabularyEntry, progress: Map<string, { latestRating: number; reviewCount: number }>): string {
  const p = progress.get(entry.id);
  if (!p || p.reviewCount === 0) return "new";
  if (p.latestRating >= 3) return "known";
  return "learning";
}

function badgeVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "known") return "default";
  if (status === "learning") return "outline";
  return "secondary";
}

function pickDistractors(all: VocabularyEntry[], target: VocabularyEntry, count: number, seed: number): VocabularyEntry[] {
  const others = all.filter((w) => w.id !== target.id);
  const s = [...others];
  for (let i = s.length - 1; i > 0; i--) {
    const j = (seed * 37 + i) % (i + 1);
    [s[i], s[j]] = [s[j], s[i]];
  }
  return s.slice(0, count);
}

function blankedSentence(sentence: string, word: string): string {
  const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
  return sentence.replace(re, "___");
}

const EMPTY_ENTRY: VocabularyEntry = {
  id: "", en: "", vi: "", ipa: "", part_of_speech: "", example_en: "", example_vi: "",
};

export function VocabularyExercise() {
  const [entries, setEntries] = useState<VocabularyEntry[]>([]);
  const [progressMap, setProgressMap] = useState<Map<string, { latestRating: number; reviewCount: number }>>(new Map());
  const [mode, setMode] = useState<ExerciseMode>("listen-choose");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [listening, setListening] = useState(false);
  const [fillAnswer, setFillAnswer] = useState("");
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const synthesis = typeof window !== "undefined" && window.speechSynthesis ? window.speechSynthesis : null;
  const resetRef = useRef(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const profileId = await getActiveProfileId();
      const [all, progress] = await Promise.all([getLocalVocabulary(), getReviewProgress(profileId)]);
      if (!active) return;
      setEntries(all);
      const map = new Map<string, { latestRating: number; reviewCount: number }>(progress.reviews.map((r) => [r.sentenceId, { latestRating: r.latestRating, reviewCount: r.reviewCount }]));
      setProgressMap(map);
    })().catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (synthesis) synthesis.cancel();
    if (resetRef.current) {
      resetRef.current = false;
      setSelected(null);
      setAnswered(false);
      setCorrect(false);
      setListening(false);
      setFillAnswer("");
    }
  }, [mode, index, synthesis]);

  const entry = entries[index] ?? EMPTY_ENTRY;

  const knownCount = entries.filter((e) => wordStatus(e, progressMap) === "known").length;
  const learningCount = entries.filter((e) => wordStatus(e, progressMap) === "learning").length;
  const newCount = entries.filter((e) => wordStatus(e, progressMap) === "new").length;
  const total = entries.length;
  const pct = total ? Math.round((knownCount / total) * 100) : 0;

  const listenOptions = useMemo(() => [entry, ...pickDistractors(entries, entry, 3, shuffleSeed)], [entry, entries, shuffleSeed]);
  const matchWords = useMemo(() => [entry, ...pickDistractors(entries, entry, 3, shuffleSeed + 1)], [entry, entries, shuffleSeed]);
  const matchMeanings = useMemo(() => [entry, ...pickDistractors(entries, entry, 3, shuffleSeed + 2)], [entry, entries, shuffleSeed]);

  if (!entries.length || index >= entries.length) return <p>Chưa có dữ liệu từ vựng.</p>;

  function speakWord(text: string) {
    if (!synthesis) return;
    synthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.9;
    synthesis.speak(u);
  }

  async function handleAnswer(isCorrect: boolean, rating: Rating) {
    setAnswered(true);
    setCorrect(isCorrect);
    const profileId = await getActiveProfileId();
    await appendReviewEvent(profileId, entry.id, rating, "vocab:" + mode);
    setProgressMap((old) => {
      const next = new Map(old);
      next.set(entry.id, { latestRating: rating, reviewCount: (old.get(entry.id)?.reviewCount ?? 0) + 1 });
      return next;
    });
  }

  function nextWord() {
    resetRef.current = true;
    setShuffleSeed((s) => s + 1);
    setIndex((i) => (i + 1) % entries.length);
  }

  const isFillCorrect = fillAnswer.trim().toLowerCase() === entry.en.toLowerCase();

  return (
    <div className="page-stack vocab-exercise">
      <section className="welcome-row">
        <div>
          <h1>Từ vựng NGSL</h1>
          <p>3.000 từ phổ biến nhất trong giao tiếp hằng ngày. Nghe, chọn, điền, ghép và nói để nhớ lâu.</p>
        </div>
        <div className="vocab-stats">
          <Badge variant={badgeVariant("known")}>{knownCount} đã biết</Badge>
          <Badge variant={badgeVariant("learning")}>{learningCount} đang học</Badge>
          <Badge variant={badgeVariant("new")}>{newCount} mới</Badge>
          <Progress value={pct} aria-label="Tiến độ từ vựng" />
        </div>
      </section>

      <div className="deck-views" role="group" aria-label="Chọn bài tập">
        {(["listen-choose", "fill-blank", "match-meaning", "speak-example"] as const).map((m) => (
          <Button key={m} type="button" variant={mode === m ? "default" : "outline"} aria-pressed={mode === m} onClick={() => { setMode(m); setIndex(0); setAnswered(false); setFillAnswer(""); resetRef.current = true; setShuffleSeed((s) => s + 1); }}>
            {MODE_LABELS[m]}
          </Button>
        ))}
      </div>

      {mode === "listen-choose" && (
        <Card className="sentence-card vocab-card">
          <h2>Nghe từ tiếng Anh</h2>
          <div className="sentence-actions" style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <Button variant="outline" onClick={() => { setListening(true); speakWord(entry.en); setTimeout(() => setListening(false), 2000); }} aria-label={`Nghe từ ${entry.en}`}>
              <Volume2 size={20} aria-hidden="true" /> {listening ? "Đang phát…" : "Nghe từ"}
            </Button>
            <Badge variant="outline">{entry.part_of_speech || "Từ"}</Badge>
            <span className="vocab-ipa">/{entry.ipa}/</span>
          </div>
          <p className="vocab-question">Chọn nghĩa tiếng Việt:</p>
          <div className="vocab-options">
            {listenOptions.map((opt, i) => (
              <Button key={opt.id + i} type="button" variant="outline" disabled={answered}
                onClick={() => {
                  const isCorrect = opt === entry;
                  void handleAnswer(isCorrect, isCorrect ? 3 : 1);
                  setSelected(i);
                }}
                className={answered ? (opt === entry ? (correct ? "bg-teal-600 text-white" : "") : (selected === i ? "bg-notice-bg text-notice-text" : "")) : ""}>
                {opt.vi}
              </Button>
            ))}
          </div>
          {answered && (
            <div className="vocab-feedback">
              {correct ? <span><Check size={16} aria-hidden="true" /> Đúng nghĩa: {entry.vi}</span> : <span><X size={16} aria-hidden="true" /> Sai. Đáp án đúng: {entry.vi}</span>}
              <p lang="en">{entry.example_en}</p>
              <p lang="vi">{entry.example_vi}</p>
              <Button variant="outline" onClick={nextWord}>Từ tiếp theo</Button>
            </div>
          )}
        </Card>
      )}

      {mode === "fill-blank" && (
        <Card className="sentence-card vocab-card">
          <h2>Điền từ vào câu</h2>
          <p className="vocab-sentence">{blankedSentence(entry.example_en, entry.en)}</p>
          <div className="sentence-actions" style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <Badge variant="outline">{entry.part_of_speech || "Từ"}</Badge>
            <span className="vocab-ipa">/{entry.ipa}/</span>
            <Button variant="outline" onClick={() => speakWord(entry.example_en)} disabled={answered}>Nghe câu</Button>
          </div>
          <input type="text" autoComplete="off" spellCheck="false" autoCapitalize="none"
            disabled={answered}
            className="vocab-input"
            placeholder="Nhập từ tiếng Anh…"
            value={fillAnswer}
            onChange={(e) => setFillAnswer(e.target.value)} />
          <div className="sentence-actions" style={{ marginTop: "8px" }}>
            <Button type="button" variant="default" disabled={answered || !fillAnswer.trim()} onClick={() => {
              const isCorrect = isFillCorrect;
              void handleAnswer(isCorrect, isCorrect ? 3 : 1);
            }}>{answered ? (isFillCorrect ? "Đúng" : "Sai") : "Kiểm tra"}</Button>
            <Button variant="outline" onClick={nextWord} disabled={!answered}>Từ tiếp theo</Button>
          </div>
          {answered && (
            <div className="vocab-feedback">
              {isFillCorrect ? <span><Check size={16} aria-hidden="true" /> Đúng: {entry.en}</span> : <span><X size={16} aria-hidden="true" /> Sai. Đáp án: {entry.en}</span>}
              <p lang="en">{entry.example_en}</p>
              <p lang="vi">{entry.example_vi}</p>
            </div>
          )}
        </Card>
      )}

      {mode === "match-meaning" && (
        <Card className="sentence-card vocab-card">
          <h2>Ghép từ – nghĩa</h2>
          <p className="vocab-question">Chọn nghĩa của từ tiếng Anh:</p>
          <div className="vocab-match">
            <div className="vocab-match-col">
              <p style={{ fontWeight: 600, marginBottom: "8px" }}>Từ tiếng Anh</p>
              {matchWords.map((opt) => (
                <Button key={opt.id} type="button" variant="outline" disabled={answered} className="vocab-match-word"
                  onClick={() => { setSelected(entries.indexOf(opt)); }}>{opt.en}</Button>
              ))}
            </div>
            <div className="vocab-match-col">
              <p style={{ fontWeight: 600, marginBottom: "8px" }}>Nghĩa tiếng Việt</p>
              {matchMeanings.map((opt) => (
                <Button key={opt.id + "m"} type="button" variant="outline" disabled={answered} className="vocab-match-meaning"
                  onClick={() => {
                    const isCorrect = entries.indexOf(opt) === selected;
                    void handleAnswer(isCorrect, isCorrect ? 3 : 1);
                    setAnswered(true);
                    setCorrect(isCorrect);
                  }}>
                  {opt.vi}
                </Button>
              ))}
            </div>
          </div>
          {answered && (
            <div className="vocab-feedback">
              {correct ? <span><Check size={16} aria-hidden="true" /> Đúng: {entry.en} = {entry.vi}</span> : <span><X size={16} aria-hidden="true" /> Sai. Đáp án: {entry.en} = {entry.vi}</span>}
              <Button variant="outline" onClick={nextWord}>Từ tiếp theo</Button>
            </div>
          )}
        </Card>
      )}

      {mode === "speak-example" && (
        <Card className="sentence-card vocab-card">
          <h2>Nói câu ví dụ</h2>
          <p className="vocab-sentence" lang="en">{entry.example_en}</p>
          <p className="vocab-translation" lang="vi">{entry.example_vi}</p>
          <div className="sentence-actions" style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <Badge variant="outline">{entry.part_of_speech || "Từ"}</Badge>
            <span className="vocab-ipa">/{entry.ipa}/</span>
            <Button variant="outline" onClick={() => speakWord(entry.example_en)}>Nghe câu mẫu</Button>
          </div>
          <p>Nói to câu trên bằng tiếng của bạn, sau đó đánh giá:</p>
          <div className="sentence-actions" style={{ display: "flex", gap: "8px" }}>
            <Button variant="outline" onClick={() => void handleAnswer(true, 3)}>Tôi đã nói rõ</Button>
            <Button variant="outline" onClick={() => void handleAnswer(false, 1)}>Cần luyện thêm</Button>
          </div>
          {answered && (
            <div className="vocab-feedback">
              {correct ? <span><Check size={16} aria-hidden="true" /> Đã đánh dấu biết từ này.</span> : <span><X size={16} aria-hidden="true" /> Từ này sẽ quay lại ôn sau.</span>}
              <Button variant="outline" onClick={nextWord}>Từ tiếp theo</Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
