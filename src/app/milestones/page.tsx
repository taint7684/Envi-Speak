"use client";

import { useEffect, useRef, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { appendEvent, getLocalDb, type LocalRecording } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { B2Assessment } from "@/components/b2-assessment";
import { northStar } from "@/lib/north-star";
import { saveRecording } from "@/lib/recordings";

const mirrorPrompts = [
  "Introduce yourself in about one minute.",
  "Describe what you do at work in about one minute.",
  "Tell me about your weekend in about one minute.",
  "Tell a short story about something you learned this week.",
];
const missions = [
  "Record a 60-second voice note and share it with a friend when ready.",
  "Try a 15-minute English language exchange.",
  "Say one or two sentences in a meeting or a short chat.",
  "Give a two-minute update or join a 15-minute work conversation.",
  "Lead a short work conversation and ask for a clear next step.",
];

function AudioRecording({ recording }: { recording: LocalRecording }) {
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const url = URL.createObjectURL(recording.blob);
    player.src = url;
    return () => {
      player.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [recording]);
  return <div>
    <audio ref={audio} controls />
    {recording.onsetLatencyMs !== null && <p>Onset: {recording.onsetLatencyMs} ms</p>}
  </div>;
}

export default function MilestonesPage() {
  const [mode, setMode] = useState<"mirror" | "real" | "assessment">("mirror");
  const [mirror, setMirror] = useState<LocalRecording[]>([]);
  const [dayIndex, setDayIndex] = useState(1);
  const [prompt, setPrompt] = useState(0);
  const [before, setBefore] = useState(5);
  const [after, setAfter] = useState(5);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    void getActiveProfileId().then(async (id) => {
      const db = getLocalDb();
      const [recordings, events] = await Promise.all([
        db.recordings.where("profileId").equals(id).toArray(),
        db.events.where("profileId").equals(id).toArray(),
      ]);
      if (mounted) {
        setMirror(recordings.filter((recording) => recording.sentenceId.startsWith("mirror:")));
        setDayIndex(northStar(events).dayIndex);
      }
    }).catch(() => { if (mounted) setStatus("Bạn có thể mở lại để thử tiếp."); });
    return () => { mounted = false; };
  }, []);

  const week = Math.floor((dayIndex - 1) / 7) + 1;
  const current = `mirror:${week}:${prompt}`;
  const byDate = (left: LocalRecording, right: LocalRecording) => left.createdAt.localeCompare(right.createdAt);
  const baseline = mirror.filter((recording) => recording.sentenceId === `mirror:1:${prompt}`).sort(byDate)[0];
  const latest = mirror.filter((recording) => recording.sentenceId === current).sort(byDate).at(-1);
  const phase = dayIndex <= 30 ? 0 : dayIndex <= 60 ? 1 : dayIndex <= 90 ? 2 : dayIndex <= 135 ? 3 : 4;

  async function save(turn: CapturedTurn) {
    const profileId = await getActiveProfileId();
    const id = await saveRecording(profileId, current, turn.blob, turn.onset, {
      module: "mirror", duration: turn.duration, longest: turn.longest, completeSentence: false,
    });
    const recording = await getLocalDb().recordings.get(id);
    if (!recording) return;
    const updated = [...mirror, recording];
    setMirror(updated);
    const thisWeek = new Set(updated.filter(({ sentenceId }) => sentenceId.startsWith(`mirror:${week}:`)).map(({ sentenceId }) => sentenceId));
    const prior = new Set(mirror.filter(({ sentenceId }) => sentenceId.startsWith(`mirror:${week}:`)).map(({ sentenceId }) => sentenceId));
    if (prior.size < 4 && thisWeek.size === 4) {
      await appendEvent(profileId, "mirror_completed", { v: 1, week });
    }
  }

  async function saveReflection() {
    if (busy) return;
    setBusy(true);
    try {
      const id = await getActiveProfileId();
      await appendEvent(id, "real_world_completed", { v: 1, phase: phase + 1, before, after, note: note.trim() });
      setNote("");
      setStatus("Đã lưu.");
    } catch {
      setStatus("Bạn có thể thử lưu lại.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="page-stack">
    <h1>Mirror, Real-World và đánh giá</h1>
    <div className="sentence-actions">
      {(["mirror", "real", "assessment"] as const).map((value, index) =>
        <button key={value} className="button button-outline" type="button" aria-pressed={mode === value}
          onClick={() => { setMode(value); setPrompt(0); setStatus(""); }}>{["Mirror", "Real-World", "Đánh giá"][index]}</button>)}
    </div>
    {mode === "real" ? <section className="sentence-card">
      <h2>Nhiệm vụ ngoài đời</h2>
      <p lang="en">{missions[phase]}</p>
      <details><summary>Câu mở đầu và câu cứu nguy</summary><ul lang="en">
        <li>Do you have a minute?</li><li>Let me give you a quick update.</li><li>Can I ask you something?</li>
        <li>Could you say that again?</li><li>Do you mean that ...?</li><li>Let me put that another way.</li>
      </ul></details>
      <label>Trước (1–10) <input type="number" min="1" max="10" value={before} onChange={(e) => setBefore(e.target.valueAsNumber)} /></label>
      <label>Sau (1–10) <input type="number" min="1" max="10" value={after} onChange={(e) => setAfter(e.target.valueAsNumber)} /></label>
      <label>Điều vướng nhất <textarea data-clarity-mask="true" value={note} onChange={(event) => setNote(event.target.value)} /></label>
      <button type="button" className="button button-primary"
        disabled={busy || !note.trim() || ![before, after].every((value) => Number.isInteger(value) && value >= 1 && value <= 10)}
        onClick={() => void saveReflection()}>Lưu nhiệm vụ</button>
    </section> : mode === "assessment" ? <B2Assessment /> : <>
      <label>Câu luyện <select value={prompt} onChange={(event) => setPrompt(Number(event.target.value))}>
        {mirrorPrompts.map((item, i) => <option key={item} value={i}>{item}</option>)}
      </select></label>
      <PracticeRecorder key={prompt} maxSeconds={60} cue={mirrorPrompts[prompt]} onSave={save} />
      <div className="mode-grid">
        <section className="sentence-card"><h2>Tuần 1</h2>{baseline ? <AudioRecording recording={baseline} /> : <p>Bản ghi sẽ hiện sau khi bạn luyện.</p>}</section>
        <section className="sentence-card"><h2>Tuần hiện tại ({week})</h2>{latest ? <AudioRecording recording={latest} /> : <p>Ghi một lượt để nghe lại.</p>}</section>
      </div>
    </>}
    {status && <p role="status">{status}</p>}
  </div>;
}
