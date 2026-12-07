"use client";

import { useEffect, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { appendEvent, getLocalDb, getLocalVocabulary, type LocalEvent } from "@/lib/db";
import { getRecording, saveRecording } from "@/lib/recordings";
import { getActiveProfileId } from "@/lib/profile";
import { pronunciationTargets } from "@/lib/b2-speaking";

export function EvidenceAudio({ id, exportable = false }: { id: string; exportable?: boolean }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    void Promise.all([getRecording(id), getActiveProfileId()]).then(([recording, profile]) => {
      if (active && recording?.profileId === profile) setUrl(objectUrl = URL.createObjectURL(recording.blob));
    }).catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  if (!url) return <small>Bản ghi có trên thiết bị đã thu nếu vẫn còn lưu.</small>;
  return <div><audio controls src={url} /> {exportable && <a href={url} download>Tải bản ghi</a>}</div>;
}

export function EvidenceList({ rows }: { rows: LocalEvent[] }) {
  return <ul data-clarity-mask="true">{rows.map(({ id, payload, ts }) => {
    const recordings = Array.isArray(payload.recordings) ? payload.recordings : [payload.recording_id];
    return <li key={id}>
      <time dateTime={ts}>{new Date(ts).toLocaleDateString("vi-VN")}</time>
      {typeof payload.topic === "string" && <p>{payload.topic}</p>}
      {typeof payload.note === "string" && <p>{payload.note}</p>}
      {typeof payload.transcript === "string" && <p lang="en">{payload.transcript}</p>}
      <p>{[typeof payload.elapsedMs === "number" ? `${Math.round(payload.elapsedMs / 1000)} giây` : null,
        typeof payload.wpm === "number" ? `${payload.wpm} từ/phút (ước tính)` : null,
        payload.confirmedBy === "listener" ? "Người nghe xác nhận" : payload.confirmedBy === "self" ? "Tự xác nhận" : null].filter(Boolean).join(" · ")}</p>
      {recordings.filter((value): value is string => typeof value === "string").map((recording) =>
        <EvidenceAudio key={recording} id={recording} exportable />)}
    </li>;
  })}</ul>;
}

const interactionCues = [
  ["Hỏi lại", "Could you say that again?"],
  ["Xác nhận ý", "So what you're saying is…"],
  ["Nói vòng bằng tiếng Anh", "It's something that…"],
] as const;

export function InteractionEvidence({ recordingIds }: { recordingIds: string[] }) {
  const [started, setStarted] = useState(0);
  const [duration, setDuration] = useState(0);
  const [counts, setCounts] = useState([0, 0, 0]);
  const [english, setEnglish] = useState(false);
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [end, setEnd] = useState(0);
  async function save() {
    const confirmed = duration >= 900 && duration <= 1200 && english && counts.every(Boolean);
    try {
      await appendEvent(await getActiveProfileId(), "gate_evidence", {
        gate: "interaction", criterion: "interaction", status: confirmed ? "confirmed" : "practice",
        confirmedBy: "self", elapsedMs: duration * 1000, counts, english,
        recordings: recordingIds.slice(offset, end),
        note: interactionCues.map(([label], index) => `${label}: ${counts[index]}`).join(" · "),
      });
      setStatus("Đã lưu bằng chứng tương tác.");
    } catch { setStatus("Chưa lưu được. Bạn có thể thử lại."); }
  }
  return <details className="sentence-card">
    <summary>Ghi buổi tương tác</summary>
    <p>Trao đổi 15–20 phút. Đánh dấu mỗi khi bạn thực hiện một hành vi.</p>
    <button type="button" className="button button-outline" disabled={started > 0}
      onClick={() => { setStarted(Date.now()); setDuration(0); setCounts([0, 0, 0]); setEnglish(false); setOffset(recordingIds.length); setStatus(""); }}>Bắt đầu tính giờ</button>
    <button type="button" className="button button-outline" disabled={!started}
      onClick={() => { setDuration(Math.floor((Date.now() - started) / 1000)); setEnd(recordingIds.length); setStarted(0); }}>Kết thúc phiên</button>
    {interactionCues.map(([label, cue], index) => <div key={label}>
      <button type="button" className="button button-outline" disabled={!started}
        onClick={() => setCounts((old) => old.map((count, position) => count + Number(position === index)))}>{label} ({counts[index]})</button> <span lang="en">{cue}</span>
    </div>)}
    {duration > 0 && <p>{Math.floor(duration / 60)} phút {duration % 60} giây</p>}
    <label><input type="checkbox" checked={english} onChange={(event) => setEnglish(event.target.checked)} /> Tôi dùng tiếng Anh mỗi khi nói vòng.</label>
    <button type="button" className="button button-primary" disabled={!duration || status.startsWith("Đã")} onClick={() => void save()}>Xác nhận phiên tương tác</button>
    <p role="status">{status}</p>
  </details>;
}

export function ListenerEvidence({ onSaved }: { onSaved: () => void }) {
  const [recording, setRecording] = useState("");
  const [transcript, setTranscript] = useState("");
  const [endings, setEndings] = useState(false);
  const [stress, setStress] = useState(false);
  const [heard, setHeard] = useState("");
  const [words, setWords] = useState("");
  const [status, setStatus] = useState("");
  const [stressWords, setStressWords] = useState<{ en: string; ipa: string }[]>([]);
  const targets = pronunciationTargets(transcript);
  useEffect(() => {
    if (!transcript.trim()) return;
    let active = true;
    const spoken = new Set(transcript.toLowerCase().match(/\b[a-z]+\b/g));
    void getLocalVocabulary().then((entries) => {
      if (active) setStressWords(entries.filter(({ en, ipa }) => spoken.has(en.toLowerCase()) && ipa?.includes("ˈ")).slice(0, 8));
    }).catch(() => {});
    return () => { active = false; };
  }, [transcript]);
  async function capture(turn: CapturedTurn) {
    const profile = await getActiveProfileId();
    const id = await saveRecording(profile, "b2-listener", turn.blob, turn.onset, {
      module: "b2-listener", criterion: "intelligibility", duration: turn.duration, pauses: turn.pauses,
    });
    setRecording(id);
    setTranscript(turn.transcript ?? "");
    setStatus("");
    setEndings(false);
    setStress(false);
    setHeard("");
    setWords("");
  }
  async function save() {
    if (!recording || !heard || !words.trim()) return;
    const profile = await getActiveProfileId();
    const review = { gate: "intelligibility", criterion: "intelligibility", confirmedBy: "listener",
      status: heard === "yes" ? "confirmed" : "practice", recording_id: recording, transcript, endings, stress, note: words.trim() };
    try {
      await appendEvent(profile, "listener_review", review);
      await appendEvent(profile, "gate_evidence", review);
      setStatus("Đã lưu xác nhận của người nghe.");
      onSaved();
    } catch { setStatus("Chưa lưu được. Bạn có thể thử lại."); }
  }
  function exportChecklist() {
    const content = ["1. Sau lần nghe đầu tiên, hãy ghi lại ý chính bạn hiểu.",
      "2. Bạn đã nắm ý chính ngay lần đầu? Có / Không",
      "3. Liệt kê từ bạn nghe nhầm hoặc cần nghe lại. Nếu không có, ghi “Không có”.",
      "4. Sau đó nghe lại âm cuối và trọng âm.", `Âm cuối: ${targets.join(", ")}`,
      `Trọng âm: ${stressWords.map(({ en, ipa }) => `${en} ${ipa}`).join(", ")}`].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "envi-checklist-nguoi-nghe.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="sentence-card speaking-form">
    <h3>Gửi một bản ghi cho người nghe</h3>
    <p lang="en">Tell a new colleague what happened on your last project and what you would change.</p>
    <PracticeRecorder cue="Tell me about your last project." hideCue onSave={capture} />
    {recording && <>
      <EvidenceAudio key={recording} id={recording} exportable />
      <label>Bản chép để tìm từ cần nghe lại <textarea data-clarity-mask="true" value={transcript} onChange={(event) => setTranscript(event.target.value)} /></label>
      {targets.length > 0 && <p>Gợi ý nghe âm cuối <span lang="en">{targets.join(", ")}</span></p>}
      {transcript.trim() && stressWords.length > 0 && <p>Gợi ý nghe trọng âm <span lang="en">{stressWords.map(({ en, ipa }) => `${en} ${ipa}`).join(" · ")}</span></p>}
      <label><input type="checkbox" checked={endings} onChange={(event) => setEndings(event.target.checked)} /> Tôi đã nghe lại âm cuối.</label>
      <label><input type="checkbox" checked={stress} onChange={(event) => setStress(event.target.checked)} /> Tôi đã nghe lại trọng âm.</label>
      <button type="button" className="button button-outline" onClick={exportChecklist}>Tải checklist</button>
      <label>Người nghe nắm ý chính ngay lần đầu <select value={heard} onChange={(event) => setHeard(event.target.value)}>
        <option value="">Chọn kết quả</option><option value="yes">Có</option><option value="no">Không</option>
      </select></label>
      <label>Từ người nghe muốn nghe lại (ghi “Không có” nếu không có) <input value={words} onChange={(event) => setWords(event.target.value)} /></label>
      <button type="button" className="button button-primary" disabled={!heard || !words.trim() || status.startsWith("Đã")} onClick={() => void save()}>Lưu kết quả người nghe</button>
      <p role="status">{status}</p>
    </>}
  </section>;
}

export function readGateEvidence(profile: string) {
  return getLocalDb().events.where("profileId").equals(profile).filter((event) => event.type === "gate_evidence").reverse().sortBy("ts");
}

export function gateConfirmed(gate: string, evidence: LocalEvent[]) {
  const confirmed = evidence.filter(({ payload }) => payload.gate === gate && payload.status === "confirmed"
    && payload.confirmedBy === (gate === "intelligibility" ? "listener" : "self"));
  return gate === "workplace" ? new Set(confirmed.map(({ payload }) => payload.workplaceTask).filter(Number.isInteger)).size === 5 : confirmed.length > 0;
}
