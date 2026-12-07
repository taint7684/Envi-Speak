"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { getCompletedReadingIds } from "@/lib/reading";
import { getReadingGrammarFocus } from "@/lib/reading-grammar";
import { saveRecording } from "@/lib/recordings";
import { appendEvent } from "@/lib/db";
import readingPassages from "../../../data/reading_passages.json";

function ReadingLesson({ passage, onComplete }: {
  passage: (typeof readingPassages)[number];
  onComplete: (id: string) => void;
}) {
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [saved, setSaved] = useState(false);
  const grammarFocus = getReadingGrammarFocus(passage.id);
  const questions: { question: string; options: string[]; answer: number; language?: string }[] = [
    ...passage.questions,
    {
      question: grammarFocus.question,
      options: grammarFocus.options,
      answer: grammarFocus.answer,
      language: "vi",
    },
  ];
  const correct = questions.every(({ answer }, index) => answers[index] === answer);

  async function saveSummary(turn: CapturedTurn) {
    const profileId = await getActiveProfileId();
    await saveRecording(profileId, passage.id, turn.blob, turn.onset, {
      module: "reading", duration: turn.duration, longest: turn.longest,
      completeSentence: false, eventType: "reading_completed", criterion: "monologue",
    });
    await Promise.all(passage.chunks.map((chunk, index) =>
      appendEvent(profileId, "reading_chunk_added", {
        v: 1,
        passage_id: passage.id,
        chunk_index: index,
        chunk,
        origin: "reading",
      }).catch(() => {}),
    ));
    setSaved(true);
    onComplete(passage.id);
  }

  return <>
    <p aria-label="Tiến trình Reading">Bước {step}/3</p>
    {step === 1 && <section className="sentence-card reading-passage" lang="en">
      <h2>{passage.title}</h2>
      <button type="button" className="button button-outline" onClick={() => {
        window.speechSynthesis?.cancel();
        const u = new SpeechSynthesisUtterance(passage.paragraphs.join(". "));
        u.lang = "en-US";
        window.speechSynthesis.speak(u);
      }}>Nghe đọc toàn bài (giọng tổng hợp)</button>
      {passage.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      <section className="reading-grammar-focus" aria-label="Ngữ pháp vận dụng">
        <h3>{grammarFocus.title}</h3>
        <p lang="vi">{grammarFocus.hint}</p>
        <p lang="en">{grammarFocus.example}</p>
      </section>
      <button type="button" lang="vi" className="button button-primary" onClick={() => setStep(2)}>
        Trả lời câu hỏi
      </button>
      <a href={`/shadowing`} className="button button-outline" style={{ marginLeft: "8px" }}>Nhại đoạn này trong Shadowing</a>
    </section>}

    {step === 2 && <form className="page-stack" onSubmit={(event) => {
      event.preventDefault();
      setChecked(true);
      if (correct) setStep(3);
    }}>
      <details><summary>Xem lại bài đọc và ngữ pháp</summary>
        <div lang="en">{passage.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
        <section className="reading-grammar-focus" aria-label="Ngữ pháp vận dụng">
          <h3>{grammarFocus.title}</h3>
          <p lang="vi">{grammarFocus.hint}</p>
          <p lang="en">{grammarFocus.example}</p>
        </section>
      </details>
      {questions.map(({ question, options, answer, language }, questionIndex) => <fieldset key={question}
        className="sentence-card reading-question" lang={language ?? "en"}>
        <legend>{question}</legend>
        {options.map((option, i) => <label key={i}>
          <input type="radio" name={`question-${questionIndex}`} value={i} required
            checked={answers[questionIndex] === i}
            onChange={() => { setChecked(false); setAnswers((old) => ({ ...old, [questionIndex]: i })); }} />
          <span lang="en">{option}</span>
        </label>)}
        {checked && answers[questionIndex] !== answer && <p lang="vi">Đáp án chưa đúng. Xem lại bài đọc và mục ngữ pháp rồi thử lại.</p>}
      </fieldset>)}
      <button className="button button-primary" type="submit">Kiểm tra và tiếp tục</button>
    </form>}

    {step === 3 && <>
      <h2>Tóm tắt bằng lời của bạn</h2>
      <ol lang="en">{passage.summary.map((point) => <li key={point}>{point}</li>)}</ol>
      <PracticeRecorder cue="Summarize the story in your own words using the three points." onSave={saveSummary} />
      {saved && <section className="sentence-card">
        <h2>Đã thêm 2 cụm vào Reflex</h2>
        <p>Cụm mới nằm trong kho <strong>Cụm từ của tôi</strong>, không thêm vào bộ 1.000 câu cố định.</p>
        <ul lang="en">{passage.chunks.map((chunk) => <li key={chunk}>{chunk}</li>)}</ul>
        <Link className="button button-outline" href="/flashcards">Ôn trong Cụm từ phản xạ</Link>
      </section>}
    </>}
  </>;
}

export default function ReadingPage() {
  const [selected, setSelected] = useState<string>();
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  useEffect(() => {
    let active = true;
    void getActiveProfileId().then(getCompletedReadingIds).then((ids) => {
      if (!active) return;
      setCompleted(ids);
      setSelected((current) => current ?? readingPassages.find(({ id }) => !ids.has(id))?.id ?? readingPassages[0].id);
    }).catch(() => { if (active) setSelected((current) => current ?? readingPassages[0].id); });
    return () => { active = false; };
  }, []);

  const passage = readingPassages.find(({ id }) => selected === id);
  return <div className="page-stack">
    <section className="welcome-row"><h1>Reading</h1></section>
    <label>Bài đọc <select value={selected ?? ""} onChange={(event) => setSelected(event.target.value)}>
      {!selected && <option value="" disabled>Đang mở bài đọc…</option>}
      {readingPassages.map(({ id, title, level }) => <option key={id} value={id}>
        {level} · {title}{completed.has(id) ? " ✓" : ""}
      </option>)}
    </select></label>
    {passage && <ReadingLesson key={passage.id} passage={passage}
      onComplete={(id) => setCompleted((previous) => new Set([...previous, id]))} />}
  </div>;
}
