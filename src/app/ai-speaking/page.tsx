"use client";

import { useEffect, useRef, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { connectionLost } from "@/components/connection-gate";
import { askAi, transcribeWithAi } from "@/lib/ai-client";
import { appendEvent, getLocalDb } from "@/lib/db";
import { transcribeLocally } from "@/lib/local-transcription";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { speakingLevels, speakingTopics } from "@/lib/speaking-topics";

const levels = ["basic", "intermediate", "advanced"] as const;
const feedbackLabels = ["Giữ đúng ý", "Điểm dễ nhớ", "Cách nói tự nhiên hơn"];
type Question = (typeof speakingTopics)[number]["levels"][number][number];
type Note = { transcript: string; note: string };

function SpeakingTurn({ id, item, level, enabled, fallback }: {
  id: string; item: Question; level: number; enabled: boolean; fallback: () => void;
}) {
  const [transcript, setTranscript] = useState("");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const [profile, setProfile] = useState<string>();
  const active = useRef<AbortController | null>(null);
  const key = `speaking-note:${id}`;

  useEffect(() => {
    let mounted = true;
    void getActiveProfileId().then(async (profileId) => {
      const stored = await getLocalDb().preferences.get([profileId, key]);
      if (!mounted) return;
      const value = stored?.value as Note | undefined;
      setTranscript(value?.transcript ?? "");
      setNote(value?.note ?? "");
      setProfile(profileId);
    }).catch(() => { if (mounted) setStatus("Bạn có thể tải lại để mở ghi chú."); });
    const cancel = () => { active.current?.abort(); setStatus(""); };
    window.addEventListener(connectionLost, cancel);
    return () => {
      mounted = false;
      active.current?.abort();
      window.removeEventListener(connectionLost, cancel);
    };
  }, [key]);

  useEffect(() => { if (!enabled) active.current?.abort(); }, [enabled]);

  async function saveTurn(turn: CapturedTurn) {
    await saveRecording(profile ?? await getActiveProfileId(), id, turn.blob, turn.onset, {
      module: "ai-speaking", duration: turn.duration, longest: turn.longest, pauses: turn.pauses, completeSentence: false,
    });
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setStatus("Đang chuẩn bị bản chép…");
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(enabled ? 8000 : 35000)]);
      const text = enabled ? await transcribeWithAi(turn.blob, signal) : await transcribeLocally(turn.blob, signal);
      if (!controller.signal.aborted) {
        if (text) setTranscript(text);
        setStatus(text ? "" : "Đã giữ bản ghi. Bạn có thể tự nhập ý hoặc dùng đọc chính tả của bàn phím.");
      }
    } catch {
      if (!controller.signal.aborted) {
        if (enabled) fallback();
        setStatus("Đã giữ bản ghi. Bạn có thể tự nhập ý hoặc dùng đọc chính tả của bàn phím.");
      }
    }
  }

  async function coach() {
    if (!enabled || !transcript.trim()) return;
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setFeedback([]);
    setStatus("Đang chuẩn bị góp ý…");
    try {
      const text = await askAi({
        enabled: true, mode: "speaking", level: levels[level],
        messages: [{ role: "user", content: JSON.stringify({ question: item.question, transcript: transcript.trim().slice(0, 1500) }) }],
      }, AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]));
      if (!controller.signal.aborted) { setFeedback(text.split(/\n+/).filter(Boolean)); setStatus(""); }
    } catch {
      if (!controller.signal.aborted) { fallback(); setStatus("Bạn có thể tiếp tục với mẫu tự đối chiếu bên dưới."); }
    }
  }

  async function saveNote() {
    if (!profile) return;
    try {
      await getLocalDb().preferences.put({ profileId: profile, key, value: { transcript, note } });
      setStatus("Đã lưu vào ghi chú ôn tập.");
    } catch { setStatus("Bạn có thể thử lưu ghi chú lại."); }
  }

  return <div className="speaking-desktop">
    <div className="page-stack">
      <PracticeRecorder cue={item.question} onSave={saveTurn} pauseHints />
      <details className="sentence-card speaking-hints"><summary>Gợi ý và câu mẫu</summary>
      <p lang="en">{item.model} · {item.chunk}</p>
      <details onToggle={(event) => {
        if (event.currentTarget.open && profile) void appendEvent(profile, "lifeline_used", { v: 1, sentence_id: id }).catch(() => {});
      }}><summary>Xem nghĩa tiếng Việt</summary><p lang="vi">{item.vi}</p></details>
      </details>
    </div>
    <section className="sentence-card speaking-form">
      <label>Bản chép hoặc ý chính
        <textarea lang="en" value={transcript} maxLength={1500} disabled={!profile}
          onChange={(event) => setTranscript(event.target.value)} />
      </label>
      {enabled && <button className="button button-outline" type="button" onClick={() => void coach()}
        disabled={!transcript.trim()}>Nhận góp ý</button>}
      {feedback.length > 0 && <ol>{feedback.map((line, i) => <li key={feedbackLabels[i]}>
        <strong>{feedbackLabels[i]}</strong><p lang="en">{line}</p>
      </li>)}</ol>}
      <details><summary>Tự đối chiếu</summary><ul lang="en">
        <li>Did I answer the question clearly?</li>
        <li>Can I add one useful detail?</li>
        <li>Can I say it again using “{item.chunk}”?</li>
      </ul></details>
      <label>Ghi chú hoặc cụm để ôn
        <textarea lang="en" value={note} maxLength={1500} disabled={!profile}
          onChange={(event) => setNote(event.target.value)} />
      </label>
      <button type="button" className="button button-primary" onClick={() => void saveNote()}
        disabled={!profile || !(transcript.trim() || note.trim())}>Lưu để ôn</button>
      {status && <p role="status">{status}</p>}
    </section>
  </div>;
}

export default function SpeakingPage() {
  const [topicIndex, setTopicIndex] = useState(0);
  const [level, setLevel] = useState(0);
  const [question, setQuestion] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const topic = speakingTopics[topicIndex];
  const id = `${topic.id}:${level}:${question}`;

  useEffect(() => {
    const fallback = () => setEnabled(false);
    window.addEventListener(connectionLost, fallback);
    return () => window.removeEventListener(connectionLost, fallback);
  }, []);

  return <div className="page-stack">
    <section className="welcome-row"><h1>AI Speaking</h1></section>
    <section className="sentence-card speaking-form speaking-picker" aria-label="Chọn bài nói">
      <label>Chủ đề <select aria-label="Chủ đề" value={topicIndex} onChange={(event) => { setTopicIndex(Number(event.target.value)); setQuestion(0); }}>
        {speakingTopics.map(({ id, title }, i) => <option key={id} value={i}>{title}</option>)}
      </select></label>
      <label>Trình độ <select aria-label="Trình độ" value={level} onChange={(event) => { setLevel(Number(event.target.value)); setQuestion(0); }}>
        {speakingLevels.map(({ label }, i) => <option key={label} value={i}>{label}</option>)}
      </select></label>
      <label>Câu hỏi <select aria-label="Câu hỏi" value={question} onChange={(event) => setQuestion(Number(event.target.value))}>
        {topic.levels[level].map(({ question: text }, i) => <option key={text} value={i}>Câu {i + 1} / 5</option>)}
      </select></label>
      <div className="sentence-actions">
        <button className="button button-outline" type="button" aria-pressed={!enabled} onClick={() => setEnabled(false)}>Luyện thường</button>
        <button className="button button-outline" type="button" aria-pressed={enabled} onClick={() => setEnabled(true)}>Luyện với AI</button>
      </div>
      <p className="card-overline">Học liệu đang chờ duyệt</p>
    </section>
    <SpeakingTurn key={id} id={id} item={topic.levels[level][question]} level={level}
      enabled={enabled} fallback={() => setEnabled(false)} />
  </div>;
}
