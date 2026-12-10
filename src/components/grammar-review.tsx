"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { grammarReview, type ReviewSection } from "@/lib/grammar-review";
import { normalizeGrammarAnswer } from "@/lib/spoken-grammar";
import { appendGrammarAttempt } from "@/lib/word-status";

const headings = { build: "Tổng hợp 5 lớp xây câu", tenses: "Tổng hợp 6 thì", b2: "Tổng hợp ngữ pháp B2" };
const labels = { choice: "Trắc nghiệm", fill: "Điền từ", rewrite: "Sửa và viết lại", order: "Sắp xếp", identify: "Nhận diện" };
const levels = { easy: "Cơ bản", medium: "Vận dụng", hard: "Thử thách" };
const batchSize = 10;
type Draft = { answer: string; order: number[]; correct?: boolean };
const emptyDraft: Draft = { answer: "", order: [] };

export function GrammarReview({ section }: { section: ReviewSection }) {
  const questions = useMemo(() => grammarReview(section), [section]);
  const [batch, setBatch] = useState(0);
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const solved = Object.keys(results).length;
  const totalBatches = Math.ceil(questions.length / batchSize);
  return <section className="page-stack">
    <div className="sentence-card">
      <h2>{headings[section]} · {questions.length} câu</h2>
      <p>Làm theo thứ tự từ cơ bản đến thử thách. Kiểm tra từng câu để xem đáp án và nghe mẫu.</p>
      <progress value={solved} max={questions.length} aria-label="Tiến độ bài tổng hợp" />
      <p role="status">Đã kiểm {solved}/{questions.length} · Đúng {Object.values(results).filter(Boolean).length}</p>
      <label>Nhóm câu <select value={batch} onChange={(event) => setBatch(Number(event.target.value))}>
        {Array.from({ length: totalBatches }, (_, i) => <option key={i} value={i}>Câu {i * batchSize + 1}–{Math.min((i + 1) * batchSize, questions.length)}</option>)}
      </select></label>
    </div>
    <div className="grammar-exercise-list">
      {questions.slice(batch * batchSize, (batch + 1) * batchSize).map((question, index) => {
        const number = batch * batchSize + index + 1;
        return <ReviewCard key={number} question={question} number={number} draft={drafts[number] ?? emptyDraft}
          update={(draft) => setDrafts((current) => ({ ...current, [number]: draft }))} onCheck={(correct) => {
          setResults((current) => ({ ...current, [number]: correct }));
          void appendGrammarAttempt({ sentenceId: `grammar-review:${section}:${number}`, structure: question.topic, ok: correct }).catch(() => {});
        }} />;
      })}
    </div>
    <div className="sentence-actions">
      <Button variant="outline" disabled={!batch} onClick={() => setBatch(batch - 1)}>Nhóm trước</Button>
      <Button disabled={batch + 1 >= totalBatches} onClick={() => setBatch(batch + 1)}>Nhóm tiếp theo</Button>
    </div>
  </section>;
}

function ReviewCard({ question, number, draft, update, onCheck }: {
  question: ReturnType<typeof grammarReview>[number]; number: number;
  draft: Draft; update: (next: Draft) => void; onCheck: (correct: boolean) => void;
}) {
  const { answer, order, correct } = draft;
  const value = question.kind === "order" ? order.map((index) => question.options?.[index]).join(" ") : answer;
  const instructions = { choice: "Chọn đáp án phù hợp.", fill: "Điền phần còn thiếu.",
    rewrite: "Sửa câu rồi viết lại toàn bộ câu.", order: "Chọn các phần theo thứ tự.",
    identify: question.topic === question.answer ? "Nhận diện chủ điểm của phần trong ngoặc vuông." : "Phần trong ngoặc vuông giữ vai trò gì trong câu?" };
  return <article className="grammar-exercise-card">
    <header className="grammar-exercise-heading"><strong>Câu {number} / 100</strong><span>{levels[question.difficulty]} · {labels[question.kind]}</span></header>
    <p lang="en">{question.context}</p>
    <p>{instructions[question.kind]}</p>
    <p className="grammar-question">{question.prompt}</p>
    {question.options ? <div className="grammar-options">
      {question.options.map((option, index) => {
        const selected = question.kind === "order" ? order.includes(index) : option === answer;
        return <Button key={index} type="button" variant={selected ? "default" : "outline"} aria-pressed={selected} onClick={() => {
          if (question.kind === "order") update({ answer, order: selected ? order.filter((item) => item !== index) : [...order, index] });
          else update({ answer: option, order });
        }}>{option}</Button>;
      })}
    </div> : <input className="grammar-fill-input" aria-label={`Đáp án câu ${number}`} value={answer}
      autoComplete="off" onChange={(event) => update({ answer: event.target.value, order })} />}
    {question.kind === "order" && <p lang="en">{value}</p>}
    <Button type="button" variant="outline" disabled={!value.trim() || correct !== undefined} onClick={() => {
      const result = normalizeGrammarAnswer(value) === normalizeGrammarAnswer(question.answer);
      update({ answer, order, correct: result });
      onCheck(result);
    }}>Kiểm tra câu {number}</Button>
    {correct !== undefined && <div className="grammar-explanation" role="status">
      <strong>{correct ? "Đúng rồi." : "Xem lại đáp án."}</strong> <span lang="en">{question.answer}</span>
      <p>{question.explanation}</p><p lang="en">{question.example}</p>
      <Button variant="outline" onClick={() => {
        if (!window.speechSynthesis) return;
        const cue = new SpeechSynthesisUtterance(question.example);
        cue.lang = "en-US";
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(cue);
      }}>Nghe câu mẫu</Button>
      <p>Nói lại câu mẫu, rồi đổi một chi tiết để nói về bạn.</p>
    </div>}
  </article>;
}
