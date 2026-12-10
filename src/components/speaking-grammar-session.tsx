"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SaveUnknownWord } from "@/components/save-unknown-word";
import { appendGrammarAttempt } from "@/lib/word-status";
import { normalizeGrammarAnswer } from "@/lib/spoken-grammar";
import { drawGrammarSet, grammarTopics, type Exercise } from "@/lib/speaking-grammar-sets";

const labels = {
  multiple_choice: "Chọn câu đúng", error_correction: "Tìm và sửa lỗi", rearrange: "Ghép câu",
  translate: "Dịch Việt → Anh", cloze: "Điền chỗ trống", transform: "Chuyển đổi câu",
  situation: "Chọn câu theo tình huống", dialogue: "Hoàn thành hội thoại",
};
const levels = { easy: "Cơ bản", medium: "Vận dụng", hard: "Thử thách" };

export function SpeakingGrammarSession({ topics, size }: { topics: number[]; size: 15 | 24 | 30 }) {
  const [questions, setQuestions] = useState<Exercise[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const index = results.length;
  const done = questions.length > 0 && index === questions.length;
  const nextLabel = size === 24 ? "Làm bài test mới" : "Làm bộ mới";
  function start() {
    setQuestions(drawGrammarSet(topics, size, questions, size === 24));
    setResults([]);
  }
  if (!questions.length || done) return <section className="sentence-card page-stack">
    {done && <><h2>Kết quả</h2><p>Bạn làm đúng {results.filter(Boolean).length}/{size} câu.</p></>}
    <Button onClick={start}>{done ? nextLabel : size === 24 ? "Bắt đầu kiểm tra · 24 câu" : `Bắt đầu luyện · ${size} câu`}</Button>
  </section>;
  const exercise = questions[index];
  return <section className="page-stack">
    <div className="sentence-card">
      <p>Câu {index + 1}/{size} · {levels[exercise.difficulty]}</p>
      <progress value={index} max={size} aria-label="Tiến độ bộ bài" />
    </div>
    <ExerciseCard key={exercise.id} exercise={exercise} next={index + 1 === size ? "Xem kết quả" : "Câu tiếp theo"}
      onNext={(correct) => setResults((current) => [...current, correct])} />
  </section>;
}

function ExerciseCard({ exercise, next, onNext }: { exercise: Exercise; next: string; onNext: (correct: boolean) => void }) {
  const [answer, setAnswer] = useState("");
  const [words, setWords] = useState<number[]>([]);
  const [result, setResult] = useState<boolean>();
  const locked = result !== undefined;
  const arrangement = words.map((index) => exercise.options?.[index]).join(" ");
  function submit(value: string) {
    if (locked || !value.trim()) return;
    const correct = normalizeGrammarAnswer(value.replace(/[’]/g, "'")) === normalizeGrammarAnswer(exercise.answer);
    setResult(correct);
    void appendGrammarAttempt({ sentenceId: exercise.id, structure: grammarTopics[exercise.topicId].title, ok: correct }).catch(() => {});
  }
  const ordered = exercise.format === "rearrange";
  return <section className="sentence-card speaking-form">
    <h2>{labels[exercise.format]}</h2>
    <p style={{ whiteSpace: "pre-line" }}>{exercise.situation}</p>
    <p style={{ whiteSpace: "pre-line" }}><strong>{exercise.prompt}</strong></p>
    {exercise.hints && <p>Gợi ý: <span lang="en">{exercise.hints.join(" · ")}</span></p>}
    {exercise.options ? <>
      <div className="sentence-actions">{exercise.options.map((option, i) =>
        <Button key={i} type="button" variant="outline" disabled={locked || (ordered && words.includes(i))}
          onClick={() => ordered ? setWords((current) => [...current, i]) : submit(option)}>{option}</Button>)}</div>
      {ordered && <><p lang="en">{arrangement}</p><div className="sentence-actions">
        <Button type="button" variant="outline" disabled={locked || !words.length} onClick={() => setWords(words.slice(0, -1))}>Bỏ từ cuối</Button>
        <Button type="button" disabled={locked || words.length !== exercise.options.length} onClick={() => submit(arrangement)}>Kiểm tra câu</Button>
      </div></>}
    </> : <form className="speaking-form" onSubmit={(event) => { event.preventDefault(); submit(answer); }}>
      <label>Đáp án tiếng Anh <input autoComplete="off" disabled={locked} value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>
      <Button disabled={locked || !answer.trim()}>Kiểm tra câu</Button>
    </form>}
    {locked && <div className="grammar-explanation" role="status">
      <p><strong>{result ? "Đúng rồi." : "Chưa đúng."}</strong> {exercise.explanation}</p>
      <p>Đáp án: <strong lang="en">{exercise.answer}</strong></p>
      {exercise.answer !== exercise.example && <p lang="en">{exercise.example}</p>}
      <Button variant="outline" onClick={() => {
        const utterance = new SpeechSynthesisUtterance(exercise.example);
        utterance.lang = "en-US";
        window.speechSynthesis?.cancel();
        window.speechSynthesis?.speak(utterance);
      }}>Nghe mẫu rồi nói lại</Button>
    </div>}
    <SaveUnknownWord text={[exercise.prompt, exercise.situation, ...(exercise.options ?? []), ...(locked ? [exercise.example] : [])].join(" ")} />
    {locked && <Button onClick={() => onNext(result)}> {next}</Button>}
  </section>;
}
