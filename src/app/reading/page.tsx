"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { ReadAloudPlayer } from "@/components/read-aloud-player";
import { getActiveProfileId } from "@/lib/profile";
import { getCompletedReadingIds } from "@/lib/reading";
import { getReadingGrammarFocus } from "@/lib/reading-grammar";
import { saveRecording } from "@/lib/recordings";
import { appendEvent } from "@/lib/db";
import readingPassages from "../../../data/reading_passages.json";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { PracticeLayout } from "@/components/layout/practice-layout";

type ReadingPassage = (typeof readingPassages)[number];

function ReadingLesson({ passage, onComplete }: {
  passage: ReadingPassage;
  onComplete: (id: string) => void;
}) {
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [hoveredWord, setHoveredWord] = useState<string | null>(null);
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

  const allWords = useMemo(() => {
    const words = new Set<string>();
    passage.paragraphs.forEach((p) => {
      p.split(/\s+/).forEach((w) => {
        const clean = w.replace(/[.,!?;:"'()\[\]]/g, "");
        if (clean.length > 3) words.add(clean);
      });
    });
    return [...words];
  }, [passage]);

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

  function toggleWord(word: string) {
    setHoveredWord(hoveredWord === word ? null : word);
  }

  return <>
    <p aria-label="Tiến trình Reading">Bước {step}/3</p>
    {step === 1 && <section className="reading-lesson">
      <Card className="reading-passage-card">
        <header className="card-head">
          <h2 className="reading-title">{passage.title}</h2>
          <span className="reading-level">{passage.level} · Reading</span>
        </header>
        <Card className="reading-passage-body">
          <ReadAloudPlayer text={passage.paragraphs.join(". ")} lang="en-US" />
          {passage.paragraphs.map((paragraph, pi) => (
            <p key={pi} lang="en" className="reading-paragraph">
              {paragraph.split(/\s+/).map((word, wi) => {
                const clean = word.replace(/[.,!?;:"'()\[\]]/g, "");
                const isHighlighted = hoveredWord && clean.toLowerCase() === hoveredWord.toLowerCase();
                return (
                  <span key={wi}
                    className={`reading-word${isHighlighted ? " reading-word-hovered" : ""}`}
                    onClick={() => toggleWord(clean)}
                    onMouseEnter={() => setHoveredWord(clean)}
                    onMouseLeave={() => setHoveredWord(null)}
                    title={isHighlighted ? "Bấm để tra từ" : ""}
                  >
                    {word}
                  </span>
                );
              })}
            </p>
          ))}
          {hoveredWord && <div className="reading-tooltip">
            <strong>{hoveredWord}</strong> — bấm vào từ khác để tra từ mới.
          </div>}
          <section className="reading-grammar-focus" aria-label="Ngữ pháp vận dụng">
            <h3>{grammarFocus.title}</h3>
            <p lang="vi">{grammarFocus.hint}</p>
            <p lang="en">{grammarFocus.example}</p>
          </section>
        </Card>
        <div className="sentence-actions" style={{ marginTop: "12px" }}>
          <Button className="reading-next-btn" variant="default" onClick={() => setStep(2)}>
            Trả lời câu hỏi
          </Button>
          <Link className="button button-outline" href={`/shadowing`} style={{ marginLeft: "8px" }}>Nhại đoạn này trong Shadowing</Link>
        </div>
      </Card>
    </section>}

    {step === 2 && <form className="page-stack" onSubmit={(event) => {
      event.preventDefault();
      setChecked(true);
      if (correct) setStep(3);
    }}>
      <Card className="reading-questions-card">
        <header className="card-head">
          <h2 className="reading-title">Trả lời câu hỏi</h2>
          <p className="reading-level">Xem lại bài đọc và mục ngữ pháp trước khi chọn đáp án.</p>
        </header>
        <Card className="reading-questions-body">
          <details><summary>Xem lại bài đọc và ngữ pháp</summary>
            <div lang="en" className="reading-review-text">
              {passage.paragraphs.map((paragraph) => <p key={paragraph} lang="en">{paragraph}</p>)}
            </div>
            <section className="reading-grammar-focus" aria-label="Ngữ pháp vận dụng">
              <h3>{grammarFocus.title}</h3>
              <p lang="vi">{grammarFocus.hint}</p>
              <p lang="en">{grammarFocus.example}</p>
            </section>
          </details>
          {questions.map(({ question, options, answer, language }, questionIndex) => <fieldset key={question}
            className="reading-question" lang={language ?? "en"}>
            <legend>{question}</legend>
            {options.map((option, i) => <label key={i}>
              <input type="radio" name={`question-${questionIndex}`} value={i} required
                checked={answers[questionIndex] === i}
                onChange={() => { setChecked(false); setAnswers((old) => ({ ...old, [questionIndex]: i })); }} />
              <span lang="en">{option}</span>
            </label>)}
            {checked && answers[questionIndex] !== answer && <p lang="vi">Đáp án chưa đúng. Xem lại bài đọc và mục ngữ pháp rồi thử lại.</p>}
          </fieldset>)}
          <Button variant="default" type="submit">Kiểm tra và tiếp tục</Button>
        </Card>
      </Card>
    </form>}

    {step === 3 && <>
      <Card className="reading-summary-card">
        <header className="card-head">
          <h2 className="reading-title">Tóm tắt bằng lời của bạn</h2>
          <p className="reading-level">Nói lại ý chính của bài đọc trong 1-2 phút.</p>
        </header>
        <Card className="reading-summary-body">
          <ol lang="en">{passage.summary.map((point) => <li key={point}>{point}</li>)}</ol>
          <PracticeRecorder cue="Summarize the story in your own words using the three points." onSave={saveSummary} />
          {saved && <section className="sentence-card">
            <h2>Đã thêm 2 cụm vào Reflex</h2>
            <p>Cụm mới nằm trong kho <strong>Cụm từ của tôi</strong>, không thêm vào bộ 1.000 câu cố định.</p>
            <ul lang="en">{passage.chunks.map((chunk) => <li key={chunk}>{chunk}</li>)}</ul>
            <Link className="button button-outline" href="/flashcards">Ôn trong Cụm từ phản xạ</Link>
          </section>}
        </Card>
      </Card>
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
  return (
    <PracticeLayout title="Reading" left={
      <>
        <section className="welcome-row"><h1>Reading</h1></section>
        <Select label="Bài đọc" value={selected ?? ""} onChange={(event) => setSelected(event.target.value)}>
          {!selected && <option value="" disabled>Đang mở bài đọc…</option>}
          {readingPassages.map(({ id, title, level }) => <option key={id} value={id}>
            {level} · {title}{completed.has(id) ? " ✓" : ""}
          </option>)}
        </Select>
        {passage && <ReadingLesson key={passage.id} passage={passage}
          onComplete={(id) => setCompleted((previous) => new Set([...previous, id]))} />}
      </>
    } right={null} />
  );
}
