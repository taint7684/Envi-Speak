"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { Layers, MessageSquare, BookOpen, RotateCcw, Check, X, Mic, Volume2 } from "lucide-react";
import { arrangeChunks, b2Grammar, completedSentence, normalizeGrammarAnswer, sentenceLayers, tenses, type GrammarLesson, type VietnameseMistake, type DialogueLine } from "@/lib/spoken-grammar";
import { appendGrammarAttempt } from "@/lib/word-status";
import { getReviewProgress } from "@/lib/reviews";
import { getActiveProfileId } from "@/lib/profile";
import { appendEvent } from "@/lib/db";
import { PracticeLayout } from "@/components/layout/practice-layout";
import { GrammarReview } from "@/components/grammar-review";

type Section = "build" | "tenses" | "b2";
const sections = [
  { id: "build", label: "Xây câu từng lớp", icon: Layers },
  { id: "tenses", label: "6 thì để nói", icon: BookOpen },
  { id: "b2", label: "Ngữ pháp B2", icon: MessageSquare },
] as const;

function BuildSentence({ layerIndex }: { layerIndex: number }) {
  const layer = sentenceLayers[layerIndex];
  const [selections, setSelections] = useState<number[][]>(() => layer.exercises.map(() => []));
  const [checked, setChecked] = useState(false);
  const correctCount = layer.exercises.reduce((total, exercise, index) => {
    const selection = selections[index];
    return total + Number(selection.length === exercise.chunks.length && selection.every((part, position) => part === position));
  }, 0);
  const answeredCount = selections.filter((selection) => selection.length > 0).length;
  const unansweredCount = layer.exercises.length - answeredCount;
  const incompleteCount = answeredCount - correctCount;

  function updateSelection(exerciseIndex: number, part: number) {
    setSelections((current) => current.map((selection, index) => {
      if (index !== exerciseIndex) return selection;
      return selection.includes(part)
        ? selection.filter((value) => value !== part)
        : [...selection, part];
    }));
    setChecked(false);
  }

  function checkAll() {
    setChecked(true);
  }

  function resetAll() {
    setSelections(layer.exercises.map(() => []));
    setChecked(false);
  }

  const submitBar = (bottom = false) => <div className="grammar-submit-bar">
    <div>
      <strong aria-live={bottom ? undefined : "polite"}>{checked
        ? `Đúng ${correctCount}/${layer.exercises.length} · Chưa đúng ${incompleteCount} · Chưa làm ${unansweredCount}`
        : `Đã ghép ${answeredCount}/${layer.exercises.length} câu`}</strong>
      <span>{checked ? "Bạn có thể sửa đáp án rồi chấm lại." : "Hoàn thành các câu rồi kiểm tra cùng lúc."}</span>
    </div>
    <div className="sentence-actions">
      <Button type="button" variant="default" disabled={answeredCount === 0}
        onClick={checkAll}>{checked ? "Chấm lại toàn bộ" : bottom ? "Kiểm tra kết quả 50 câu" : "Kiểm tra 50 câu"}</Button>
      {bottom && <Button type="button" variant="outline" onClick={resetAll}>
        <RotateCcw size={16} aria-hidden="true" /> Làm lại 50 câu
      </Button>}
    </div>
  </div>;

  return <div className="page-stack grammar-workspace">
    <section className="sentence-card grammar-guide">
      <h2>{layer.title}</h2>
      <p>{layer.pattern}</p>
      <h3>Ví dụ thêm từng lớp</h3>
      <ol className="grammar-layers">
        {sentenceLayers.slice(0, layerIndex + 1).map((item, step) => <li key={item.title}>
          <span>{item.title}</span>
          <p lang="en">{item.exercises[0].chunks.map((chunk, i, chunks) => (
            <span className="grammar-example-piece" key={i}>
              {i > 0 && " "}
              {(step === 1 && i === 1) || (step >= 2 && i === chunks.length - 1)
                ? <mark>{chunk}</mark> : chunk}
            </span>
          ))}.</p>
        </li>)}
      </ol>
      {layerIndex === 1 && <p lang="en">She <strong>is really</strong> tired. They <strong>were always</strong> ready.</p>}
      {layerIndex === 2 && <p lang="en">Meet <strong>at the front desk</strong>. Work <strong>in the office</strong>. Wait <strong>on the second floor</strong>.</p>}
    </section>
    <section className="sentence-card grammar-guide">
      <h2>Lắp câu · {layer.exercises.length} câu</h2>
      {submitBar()}
      <div className="grammar-exercise-list" aria-label={`${layer.exercises.length} câu ghép câu`}>
        {layer.exercises.map((exercise, exerciseIndex) => {
          const selection = selections[exerciseIndex];
          const correct = selection.length === exercise.chunks.length
            && selection.every((part, position) => part === position);
          const attempted = selection.length > 0;
          const sentence = `${exercise.chunks.join(" ")}.`;
          const difficulty = { easy: "Cơ bản", medium: "Đang lên", hard: "Thử thách" }[exercise.difficulty];
          return <article className={`grammar-exercise-card${checked ? correct ? " is-correct" : attempted ? " is-incorrect" : " is-unanswered" : ""}`}
            key={exerciseIndex} data-testid="grammar-build-item">
            <header className="grammar-exercise-heading">
              <strong>Câu {exerciseIndex + 1} / {layer.exercises.length}</strong>
              <span>{difficulty}</span>
            </header>
            <p className="grammar-scene" lang="en">{exercise.cue}</p>
            <div className="grammar-answer" aria-label={`Câu ${exerciseIndex + 1} đang ghép`} lang="en">
              {selection.length === 0 && <span lang="vi">Chọn từng cụm theo thứ tự.</span>}
              {selection.map((part) => <button key={part} type="button" className="button button-outline"
                aria-label={`Bỏ cụm ${exercise.chunks[part]} khỏi câu ${exerciseIndex + 1}`}
                onClick={() => updateSelection(exerciseIndex, part)}>{exercise.chunks[part]}</button>)}
            </div>
            <div className="sentence-actions grammar-chunks" aria-label={`Cụm để chọn cho câu ${exerciseIndex + 1}`} lang="en">
              {arrangeChunks(exercise.chunks).map((part) => <button key={part} type="button" className="button button-outline"
                disabled={selection.includes(part)}
                onClick={() => updateSelection(exerciseIndex, part)}>{exercise.chunks[part]}</button>)}
            </div>
            {checked && <div className={`grammar-result${correct ? " is-correct" : attempted ? " is-incorrect" : " is-unanswered"}`}>
              <strong>{correct ? "Đúng" : attempted ? "Chưa đúng" : "Chưa làm"}</strong>
              <p lang="en">{sentence}</p>
            </div>}
          </article>;
        })}
      </div>
      {submitBar(true)}
    </section>
  </div>;
}

function Lesson({ lesson }: { lesson: GrammarLesson }) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [showTheory, setShowTheory] = useState(true);
  const [speakingDone, setSpeakingDone] = useState(false);
  const answeredCount = lesson.questions.filter((question, index) => {
    const answer = answers[index] ?? "";
    return question.mode === "fill" ? answer.trim().length > 0 : answer.length > 0;
  }).length;
  const correctCount = lesson.questions.reduce((total, question, index) => {
    const answer = answers[index] ?? "";
    const correct = question.mode === "fill"
      ? normalizeGrammarAnswer(answer) === normalizeGrammarAnswer(question.answer)
      : answer === question.answer;
    return total + Number(correct);
  }, 0);
  const unansweredCount = lesson.questions.length - answeredCount;
  const incorrectCount = answeredCount - correctCount;

  function speak(text: string) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  }

  function updateAnswer(index: number, answer: string) {
    setAnswers((current) => ({ ...current, [index]: answer }));
    setChecked(false);
    const question = lesson.questions[index];
    const correct = question.mode === "fill"
      ? normalizeGrammarAnswer(answer) === normalizeGrammarAnswer(question.answer)
      : answer === question.answer;
    void appendGrammarAttempt({
      sentenceId: `${lesson.id}:${index + 1}`,
      structure: lesson.title,
      ok: correct,
    }).catch(() => {});
  }

  function checkAnswers() {
    setChecked(true);
    lesson.questions.forEach((question, index) => {
      const answer = answers[index] ?? "";
      if (!answer) return;
      const correct = question.mode === "fill"
        ? normalizeGrammarAnswer(answer) === normalizeGrammarAnswer(question.answer)
        : answer === question.answer;
      void appendGrammarAttempt({
        sentenceId: `${lesson.id}:${index + 1}`,
        structure: lesson.title,
        ok: correct,
      }).catch(() => {});
    });
  }

  function resetAll() {
    setAnswers({});
    setChecked(false);
  }

  const submitBar = (bottom = false) => <div className="grammar-submit-bar">
    <div>
      <strong aria-live={bottom ? undefined : "polite"}>{checked
        ? `Đúng ${correctCount}/${lesson.questions.length} · Sai ${incorrectCount} · Chưa làm ${unansweredCount}`
        : `Đã trả lời ${answeredCount}/${lesson.questions.length} câu`}</strong>
      <span>{checked ? "Bạn có thể sửa đáp án rồi chấm lại." : "Làm các dạng bài theo thứ tự hoặc chọn câu bất kỳ."}</span>
    </div>
    <div className="sentence-actions">
      <Button type="button" variant="default" disabled={answeredCount === 0}
        onClick={checkAnswers}>{checked ? "Chấm lại toàn bộ" : bottom ? `Kiểm tra kết quả ${lesson.questions.length} câu` : `Kiểm tra ${lesson.questions.length} câu`}</Button>
      {bottom && <Button type="button" variant="outline" onClick={resetAll}>
        <RotateCcw size={16} aria-hidden="true" /> Làm lại
      </Button>}
    </div>
  </div>;

  return (
    <div className="page-stack grammar-workspace">
      {showTheory && (
        <section className="sentence-card grammar-guide">
          <div className="sentence-actions" style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", marginBottom: "12px" }}>
            <Button variant="outline" onClick={() => setShowTheory(false)}>Bỏ qua lý thuyết → Bài tập</Button>
          </div>
          <h2>Công thức và cách dùng</h2>
          <ul className="grammar-patterns">{lesson.patterns.map((pattern) => <li key={pattern}>{pattern}</li>)}</ul>

          <section className="grammar-when">
            <h3>KHI NÀO dùng</h3>
            <ul>{lesson.whenToUse.map((text, i) => <li key={i}>{text}</li>)}</ul>
            <h3>KHI NÀO KHÔNG dùng</h3>
            <ul>{lesson.whenNotToUse.map((text, i) => <li key={i}>{text}</li>)}</ul>
          </section>

          <section className="grammar-mistakes">
            <h3>Lỗi hay gặp của người Việt</h3>
            <table className="mistake-table">
              <thead>
                <tr><th>Sai</th><th>Đúng</th><th>Lý do</th></tr>
              </thead>
              <tbody>
                {lesson.vietnameseMistakes.map((m: VietnameseMistake, i) => <tr key={i}>
                  <td lang="en"><span className="mistake-wrong">{m.wrong}</span></td>
                  <td lang="en"><span className="mistake-right">{m.right}</span></td>
                  <td>{m.reason}</td>
                </tr>)}
              </tbody>
            </table>
          </section>

          <section className="grammar-uses">
            <h3>Câu mẫu đời sống và công việc</h3>
            <dl className="grammar-uses-list">{lesson.uses.map(({ label, example }) => <div key={label}>
              <dt>{label}</dt><dd lang="en">{example}</dd>
            </div>)}</dl>
          </section>

          <section className="grammar-dialogue">
            <h3>Mini hội thoại</h3>
            <div className="dialogue-bubble">
              {lesson.miniDialogue.map((line: DialogueLine, i) => <div key={i} className="dialogue-line">
                <strong>{line.speaker}:</strong> <span lang="en">{line.text}</span>
              </div>)}
            </div>
          </section>

          <section className="grammar-speaking-practice">
            <h3>Nói practiced về chính bạn</h3>
            <p>{lesson.speakingPrompt}</p>
            <PracticeRecorder key={lesson.id} cue={lesson.speakingPrompt} onSave={async (turn) => {
              const profileId = await getActiveProfileId();
              await appendEvent(profileId, "grammar_speaking", {
                v: 1, lessonId: lesson.id, structure: lesson.title,
                duration: turn.duration, longest: turn.longest, pauses: turn.pauses,
              }).catch(() => {});
              setSpeakingDone(true);
            }} />
            {speakingDone && <p role="status">Đã lưu lượt nói. Hãy nghe lại và so sánh.</p>}
          </section>
        </section>
      )}

      {!showTheory && (
        <>
          <section className="sentence-card grammar-guide">
            <h2>Bài tập · {lesson.questions.length} câu</h2>
            {submitBar()}
            <div className="grammar-exercise-list" aria-label={`${lesson.questions.length} bài tập ngữ pháp`}>
              {lesson.questions.map((question, index) => {
                const answer = answers[index] ?? "";
                const answered = question.mode === "fill" ? answer.trim().length > 0 : answer.length > 0;
                const correct = question.mode === "fill"
                  ? normalizeGrammarAnswer(answer) === normalizeGrammarAnswer(question.answer)
                  : answer === question.answer;
                const correction = question.mode === "correction";
                const startingText = correction
                  ? completedSentence(question.frame, question.options.find((part) => part !== question.answer) ?? question.answer)
                  : question.frame;
                const sentence = completedSentence(question.frame, question.answer);
                const difficulty = { easy: "Cơ bản", medium: "Đang lên", hard: "Thử thách" }[question.difficulty];
                const status = correct ? "Đúng" : answered ? "Chưa đúng" : "Chưa làm";
                return <article className={`grammar-exercise-card${checked ? correct ? " is-correct" : answered ? " is-incorrect" : " is-unanswered" : ""}`}
                  key={index} data-testid="grammar-question-item">
                  <header className="grammar-exercise-heading">
                    <strong>Câu {index + 1} / {lesson.questions.length}</strong>
                    <span>{difficulty} · {{ choice: "Trắc nghiệm", fill: "Điền từ", correction: "Sửa lỗi", completion: "Hoàn thành" }[question.mode]}</span>
                  </header>
                  <p className="grammar-scene" lang="en">{question.scene}</p>
                  {question.mode === "fill" ? <p lang="en" className="grammar-question">
                    {question.frame.split("___")[0]}
                    <input className="grammar-fill-input" aria-label={`Câu ${index + 1}: điền từ còn thiếu`}
                      autoComplete="off" value={answer} onChange={(event) => updateAnswer(index, event.target.value)} />
                    {question.frame.split("___")[1]}
                  </p> : <>
                    <p lang="en" className="grammar-question">{startingText}</p>
                    <div className={`grammar-options${correction ? " is-correction" : ""}`} lang="en">
                      {question.options.map((value) => {
                        const isSelected = answer === value;
                        const isCorrectOption = checked && value === question.answer;
                        const isWrongSelection = checked && isSelected && !correct;
                        const className = isCorrectOption ? "button button-primary is-answer-correct"
                          : isWrongSelection ? "button button-outline is-answer-incorrect"
                            : isSelected ? "button button-primary" : "button button-outline";
                        return <button key={value} type="button" className={className} aria-pressed={isSelected}
                          onClick={() => updateAnswer(index, value)}>
                          {correction ? completedSentence(question.frame, value) : value}
                        </button>;
                      })}
                    </div>
                  </>}
                  {checked && !correct && answered && <div className="grammar-explanation">
                    <strong>Sai. Đáp án đúng:</strong> <span lang="en">{sentence}</span>
                    <p>Vì sao: Cấu trúc này yêu cầu dùng từ/động từ phù hợp với thì và chủ ngữ trong câu.</p>
                  </div>}
                  {checked && correct && <div className="grammar-explanation is-correct">
                    <strong>Đúng.</strong> <span lang="en">{sentence}</span>
                  </div>}
                  {checked && correct && <div className="sentence-actions">
                    <Button type="button" variant="outline" onClick={() => speak(sentence)}>Nghe câu đúng</Button>
                    <Button type="button" variant="outline" onClick={() => {
                      void appendGrammarAttempt({
                        sentenceId: `${lesson.id}:${index + 1}:spoken`,
                        structure: lesson.title,
                        ok: true,
                      }).catch(() => {});
                    }}>Nói to câu đúng</Button>
                  </div>}
                </article>;
              })}
            </div>
            {submitBar(true)}
          </section>

          <div className="sentence-actions" style={{ justifyContent: "flex-start" }}>
            <Button variant="outline" onClick={() => setShowTheory(true)}>← Quay lại lý thuyết</Button>
          </div>
        </>
      )}
    </div>
  );
}

export default function SpokenGrammarPage() {
  const [section, setSection] = useState<Section>("build");
  const [index, setIndex] = useState(0);
  const choices = section === "build" ? sentenceLayers : section === "tenses" ? tenses : b2Grammar;

  return (
    <PracticeLayout title="Ngữ pháp nói" left={
      <>
        <div className="deck-views" role="group" aria-label="Lớp ngữ pháp">
          {sections.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={section === id}
            className={section === id ? "button button-primary" : "button button-outline"}
            onClick={() => { if (section !== id) { setSection(id); setIndex(0); } }}>
            <Icon size={20} aria-hidden="true" />{label}
          </button>)}
        </div>
        <section className="sentence-card speaking-form">
          <label>Chọn bài ngữ pháp <select aria-label="Chọn bài ngữ pháp" value={index} onChange={(event) => setIndex(Number(event.target.value))}>
            {choices.map(({ title }, i) => <option key={title} value={i}>{section === "build" ? `${i + 1}. ` : ""}{title}</option>)}
            <option value={choices.length}>Bài tập tổng hợp · 100 câu</option>
          </select></label>
        </section>
        {index === choices.length ? <GrammarReview key={section} section={section} /> : section === "build" ? <BuildSentence key={index} layerIndex={index} /> :
          <Lesson key={`${section}:${index}`} lesson={(section === "tenses" ? tenses : b2Grammar)[index]} />}
      </>
    } right={null} />
  );
}
