"use client";

import { useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "./practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { appendEvent, createUuid } from "@/lib/db";
import { getRecording } from "@/lib/recordings";
import { EvidenceAudio } from "@/components/b2-evidence";
import { decodeSpeech } from "@/lib/cloud-audio";
import { runLocalWhisper } from "@/lib/local-whisper";
import { localModelEnabled } from "@/lib/speech-engines";

type Segment = { id: string; elapsed: number; onset: number | null; pauses: number };

export function FluencyPractice({ prompts }: { prompts: string[] }) {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [session] = useState(createUuid);
  const [vietnamese, setVietnamese] = useState("");
  const [transcript, setTranscript] = useState("");
  const [status, setStatus] = useState("");
  const [working, setWorking] = useState(false);
  const [saved, setSaved] = useState(false);
  const elapsed = segments.reduce((total, item) => total + item.elapsed, 0);
  const done = elapsed >= 600;
  const pauses = segments.reduce((total, item) => total + item.pauses, 0);
  const successful = done && vietnamese === "0" && pauses <= 2 && segments.every(({ onset }) => onset !== null && onset <= 2000);
  const prompt = prompts[segments.length % prompts.length];
  const maximum = Math.min(60, 600 - elapsed);

  async function save(turn: CapturedTurn) {
    const profile = await getActiveProfileId();
    const id = await saveRecording(profile, `fluency:${session}:${segments.length}`, turn.blob, turn.onset, {
      module: "fluency", duration: turn.duration, longest: turn.longest, pauses: turn.pauses,
      criterion: "fluency", completeSentence: false,
    });
    setSegments((old) => [...old, { id, elapsed: Math.min(maximum, turn.elapsed), onset: turn.onset, pauses: turn.pauses }]);
  }

  async function transcribe() {
    if (!localModelEnabled()) { setStatus("Hãy tải Whisper trên máy ở mục Chủ đề đời sống hoặc nhập bản chép thủ công."); return; }
    setWorking(true);
    setStatus("Đang chép từng đoạn trên máy…");
    try {
      const text: string[] = [];
      for (const { id } of segments) {
        const recording = await getRecording(id);
        if (recording) text.push(await runLocalWhisper(AbortSignal.timeout(90_000), await decodeSpeech(recording.blob)));
      }
      if (text.join(" ").trim()) setTranscript(text.join(" ").trim());
      setStatus("Bạn có thể rà bản chép và nghe lại các đoạn trong Hồ sơ B2 sau khi lưu.");
    } catch { setStatus("Chưa chép hết các đoạn. Bản ghi vẫn được giữ."); }
    finally { setWorking(false); }
  }

  async function confirm() {
    setWorking(true);
    try {
      await appendEvent(await getActiveProfileId(), "gate_evidence", {
        v: 1, gate: "fluency", criterion: "fluency", status: successful ? "confirmed" : "practice",
        confirmedBy: "self", elapsedMs: Math.round(elapsed * 1000), segments, recordings: segments.map(({ id }) => id),
        pauses3s: pauses, vietnameseWords: Number(vietnamese), transcript,
      });
      setSaved(true);
      setStatus(successful ? "Đã lưu phiên đủ tiêu chí." : "Đã lưu phiên để luyện tiếp.");
    } catch { setStatus("Bạn có thể thử lưu lại."); }
    finally { setWorking(false); }
  }

  return <section className="page-stack" aria-label="Fluency 10 phút">
    <p>Thời lượng đã ghi: {Math.min(600, Math.floor(elapsed))} / 600 giây. Nghe hết câu hỏi rồi bắt đầu. Mỗi đoạn tối đa một phút.</p>
    {!done && <PracticeRecorder key={segments.length} cue={prompt} onSave={save} maxSeconds={maximum} />}
    <section className="sentence-card">
      <h2>Onset từng đoạn · ước tính</h2>
      <ol>{segments.map(({ id, onset, pauses }, i) => <li key={id} className={onset !== null && onset > 2000 ? "fluency-late" : undefined}>
        Đoạn {i + 1} · {onset === null ? "Chưa đo được" : `${Math.round(onset)} ms`} · Dừng trên 3 giây: {pauses}
        {done && <EvidenceAudio id={id} />}
      </li>)}</ol>
      {done && <div className="speaking-form">
        <button type="button" className="button button-outline" disabled={working || saved} onClick={() => void transcribe()}>Chép cả phiên trên máy</button>
        <label>Bản chép phiên<textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} /></label>
        <label>Số từ tiếng Việt sau khi rà<ul><li>Tự điền số theo bản ghi, kể cả 0.</li></ul>
          <input type="number" min={0} step={1} value={vietnamese} onChange={(event) => setVietnamese(event.target.value)} /></label>
        <button type="button" className="button button-primary" disabled={working || saved || !/^\d+$/.test(vietnamese)} onClick={() => void confirm()}>Xác nhận và lưu phiên</button>
      </div>}
      {status && <p role="status">{status}</p>}
    </section>
  </section>;
}
