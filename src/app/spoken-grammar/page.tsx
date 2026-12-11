"use client";

import { useState } from "react";
import { BookOpen, ClipboardCheck, Layers, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PracticeLayout } from "@/components/layout/practice-layout";
import { PracticeRecorder } from "@/components/practice-recorder";
import { SaveUnknownWord } from "@/components/save-unknown-word";
import { SpeakingGrammarSession } from "@/components/speaking-grammar-session";
import { grammarTopics } from "@/lib/speaking-grammar-sets";
import { getSpeakingTheory } from "@/lib/speaking-grammar-theory";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";

const tabs = [
  { label: "Xây câu từng lớp", icon: Layers, start: 0, count: 5 },
  { label: "6 thì để nói", icon: BookOpen, start: 5, count: 6 },
  { label: "Ngữ pháp B2", icon: MessageSquare, start: 11, count: 5 },
  { label: "Kiểm tra", icon: ClipboardCheck, start: 0, count: 16 },
];

function Theory({ id }: { id: number }) {
  const theory = getSpeakingTheory(id);
  return <section className="sentence-card speaking-form">
    <h2>Công thức và cách dùng</h2>
    <ul>{theory.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
    <h3>Khi nào dùng</h3><ul>{theory.use.map((rule) => <li key={rule}>{rule}</li>)}</ul>
    <h3>Khi nào không dùng</h3><ul>{theory.avoid.map((rule) => <li key={rule}>{rule}</li>)}</ul>
    <h3>Lỗi hay gặp của người Việt</h3>
    <div className="grammar-mistakes"><table className="mistake-table">
      <thead><tr><th scope="col">Câu cần sửa</th><th scope="col">Câu đúng</th><th scope="col">Vì sao</th></tr></thead>
      <tbody>{theory.mistakes.map(({ wrong, right, reason }) => <tr key={wrong}><td lang="en">{wrong}</td><td lang="en">{right}</td><td>{reason}</td></tr>)}</tbody>
    </table></div>
    <h3>Câu mẫu đời sống và công việc</h3>
    <ul lang="en">{theory.examples.map((sentence) => <li key={sentence}>{sentence}</li>)}</ul>
    <h3>Cách nói tự nhiên khi nói</h3><p>{theory.natural}</p>
    <h3>Hội thoại ngắn</h3>
    <ol lang="en">{theory.dialogue.map((line, index) => <li key={line}>{index % 2 ? "B" : "A"}. {line}</li>)}</ol>
    <SaveUnknownWord text={[...theory.examples, ...theory.dialogue].join(" ")} />
    <h3>Nói về chính bạn · 30–45 giây</h3>
    <p>{theory.prompt}</p>
    <PracticeRecorder cue={theory.examples[0]} silent hideCue maxSeconds={45} onSave={async (turn) => {
      await saveRecording(await getActiveProfileId(), `grammar:${id}`, turn.blob, turn.onset, {
        module: "spoken-grammar", duration: turn.duration, longest: turn.longest, pauses: turn.pauses,
      });
    }} />
  </section>;
}

export default function SpokenGrammarPage() {
  const [tab, setTab] = useState(0);
  const [choice, setChoice] = useState(0);
  const [theory, setTheory] = useState(true);
  const { start, count } = tabs[tab];
  const checking = tab === 3;
  const mixed = !checking && choice === count;
  const topics = checking || mixed ? Array.from({ length: count }, (_, i) => start + i) : [start + choice];
  return <PracticeLayout title="Ngữ pháp nói" subtitle="Hiểu cấu trúc, làm từng câu, rồi nói thành tiếng."
    className="grammar-lesson-workspace lesson-workspace"
    headerExtra={<div className="sentence-actions lesson-tabs" role="group" aria-label="Nhóm ngữ pháp">
      {tabs.map(({ label, icon: Icon }, i) => <Button key={label} type="button" aria-pressed={tab === i}
        variant={tab === i ? "default" : "outline"} onClick={() => {
          if (i !== tab) { setTab(i); setChoice(0); setTheory(true); }
        }}><Icon size={18} aria-hidden="true" />{label}</Button>)}
    </div>} left={<div className="lesson-panel">
    {!checking && <section className="sentence-card speaking-form">
      <label>Chọn bài ngữ pháp <select value={choice} onChange={(event) => { setChoice(Number(event.target.value)); setTheory(true); }}>
        {grammarTopics.slice(start, start + count).map(({ title }, i) => <option key={title} value={i}>{title}</option>)}
        <option value={count}>Bài tập tổng hợp · 30 câu</option>
      </select></label>
      {!mixed && <div className="sentence-actions">
        <Button variant={theory ? "default" : "outline"} aria-pressed={theory} onClick={() => setTheory(true)}>Lý thuyết</Button>
        <Button variant={!theory ? "default" : "outline"} aria-pressed={!theory} onClick={() => setTheory(false)}>Bài tập · 15 câu</Button>
      </div>}
      {!mixed && <div className="lesson-callout"><p className="lesson-kicker">Cấu trúc đang học</p><strong>{grammarTopics[topics[0]].title}</strong><p>{grammarTopics[topics[0]].rule}</p></div>}
    </section>}
    {checking && <p>Bài kiểm tra có 24 câu, phủ đủ 16 chủ điểm.</p>}
  </div>} right={<div className="lesson-panel">
    {!checking && !mixed && theory ? <Theory key={topics[0]} id={topics[0]} /> :
      <SpeakingGrammarSession key={`${tab}:${choice}`} topics={topics} size={checking ? 24 : mixed ? 30 : 15} />}
  </div>} />;
}
