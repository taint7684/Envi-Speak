"use client";

import { useEffect, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getLocalDb } from "@/lib/db";
import { saveAccountPreference } from "@/lib/account-data";
import { getActiveProfileId } from "@/lib/profile";
import { getRecording, saveRecording } from "@/lib/recordings";
import { b2Criteria, b2Readiness, type B2Criterion, type B2Result } from "@/lib/b2-assessment";

const milestones = [1, 30, 60, 90, 135, 180];
const empty: B2Result = { evidence: {}, checks: [], note: "", minutes: "", vietnameseWords: "" };
const prefix = (milestone: number) => `b2-assessment:${milestone}:`;

function playbackTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function RecordingEvidence({ id }: { id: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    void getRecording(id).then((recording) => {
      if (!active || !recording) return;
      objectUrl = URL.createObjectURL(recording.blob);
      setUrl(objectUrl);
    }).catch(() => {});
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id]);
  return url ? <audio controls src={url} aria-label="Bản ghi bằng chứng" /> : null;
}

function CriterionForm({ criterion, value, onStore }: {
  criterion: B2Criterion;
  value: B2Result;
  onStore: (result: B2Result) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [taskIndex, setTaskIndex] = useState(0);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const task = criterion.tasks[taskIndex];
  const patch = (changes: Partial<B2Result>) => setDraft((old) => ({ ...old, ...changes, checkedAt: undefined }));

  async function storeRecording(turn: CapturedTurn) {
    const profile = await getActiveProfileId();
    const id = await saveRecording(profile, `b2:${criterion.id}:${taskIndex}`, turn.blob, turn.onset, {
      module: "b2-assessment", duration: turn.duration, longest: turn.longest, pauses: turn.pauses, completeSentence: false,
    });
    const next = { ...draft, checkedAt: undefined, evidence: {
      ...draft.evidence,
      [taskIndex]: { id, elapsed: turn.elapsed, onset: turn.onset, pauses: turn.pauses },
    } };
    await onStore(next);
    setDraft(next);
    setStatus("");
  }

  async function save() {
    setSaving(true);
    try {
      const next = { ...draft, checkedAt: new Date().toISOString() };
      await onStore(next);
      setDraft(next);
      setStatus("Đã lưu kết quả và bằng chứng.");
    } catch {
      setStatus("Bạn có thể thử lưu lại.");
    } finally { setSaving(false); }
  }

  return <div className="page-stack b2-criterion">
    <section className="sentence-card">
      <h3>{criterion.title}</h3>
      <p>{criterion.target}</p>
      {criterion.id === "interaction" && <p>Trò chuyện với người dùng tiếng Anh. Hỏi lại hoặc xác nhận khi cần. Khi quên từ, giải thích bằng từ tiếng Anh khác rồi ghi lại ví dụ và phản hồi của người đối thoại.</p>}
      {criterion.id === "intelligibility" && <p>Cho người nghe nghe bản ghi một lần khi chưa xem câu mẫu. Nhờ họ nhắc lại ý chính và nhận xét âm cuối, trọng âm.</p>}
      {criterion.id === "fluency" && <p>Nghe hết câu hỏi rồi bắt đầu nói. Lưu hai câu ngắn và lượt 10 phút. Sau đó nghe lại lượt 10 phút để đếm từ tiếng Việt. Onset và khoảng dừng do trình duyệt đo là ước tính.</p>}
    </section>
    <div className="speaking-desktop">
      {task && <div className="page-stack">
        {criterion.tasks.length > 1 && <div className="sentence-card speaking-form">
          <label>Bài kiểm tra <select aria-label="Bài kiểm tra" value={taskIndex} onChange={(event) => setTaskIndex(Number(event.target.value))}>
            {criterion.tasks.map(({ title }, i) => <option key={title} value={i}>{title}</option>)}
          </select></label>
        </div>}
        <PracticeRecorder key={task.title} cue={task.cue} onSave={storeRecording}
          maxSeconds={"limit" in task ? task.limit : undefined} silent={criterion.id !== "fluency"} />
      </div>}
      <section className="sentence-card speaking-form speaking-hints">
        <h4>Bằng chứng và tiêu chí</h4>
        {criterion.tasks.map(({ title }, i) => {
          const evidence = draft.evidence[i];
          return <div key={title}>
            <p>{title} · {evidence ? playbackTime(evidence.elapsed) : "Chưa ghi"}</p>
            {evidence && <RecordingEvidence key={evidence.id} id={evidence.id} />}
            {criterion.id === "fluency" && evidence && <p>Onset ước tính: {evidence.onset === null ? "Chưa đo được" : `${evidence.onset} ms`} {i === 2 ? `· Số lần dừng ước tính trên 3 giây: ${evidence.pauses}` : ""}</p>}
          </div>;
        })}
        {criterion.id === "interaction" && <label>Thời lượng cuộc trò chuyện (phút)
          <input type="number" min={0} max={120} value={draft.minutes} onChange={(event) => patch({ minutes: event.target.value })} />
        </label>}
        {criterion.id === "fluency" && <label>Số từ tiếng Việt khi rà lại bản ghi 10 phút
          <input type="number" min={0} step={1} value={draft.vietnameseWords} onChange={(event) => patch({ vietnameseWords: event.target.value })} />
        </label>}
        {criterion.checks.map((text, i) => <label className="b2-check" key={text}>
          <input type="checkbox" checked={draft.checks[i] ?? false} onChange={(event) => {
            const checks = [...draft.checks];
            checks[i] = event.target.checked;
            patch({ checks });
          }} />{text}
        </label>)}
        <label>{criterion.id === "interaction" || criterion.id === "intelligibility" ? "Bằng chứng từ người đối thoại hoặc người nghe" : "Ghi chú tự đánh giá"}
          <textarea data-clarity-mask="true" value={draft.note} maxLength={3000} onChange={(event) => patch({ note: event.target.value })} />
        </label>
        <button className="button button-primary" type="button" disabled={saving} onClick={() => void save()}>Lưu kết quả</button>
        {status && <p role="status">{status}</p>}
        {draft.checkedAt && <p>{b2Readiness(criterion, draft) ? "Đủ tiêu chí theo bằng chứng đã lưu" : "Còn tiêu chí hoặc bằng chứng cần bổ sung"}</p>}
      </section>
    </div>
  </div>;
}

export function B2Assessment() {
  const [milestone, setMilestone] = useState(180);
  const [selected, setSelected] = useState(0);
  const [results, setResults] = useState<Record<string, B2Result>>({});
  const [profile, setProfile] = useState("");
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const criterion = b2Criteria[selected];
  useEffect(() => {
    let active = true;
    void getActiveProfileId().then(async (id) => {
      const rows = await getLocalDb().preferences.where("profileId").equals(id).toArray();
      if (!active) return;
      setProfile(id);
      setResults(Object.fromEntries(rows.filter(({ key }) => key.startsWith("b2-assessment:")).map(({ key, value }) => [key, value as B2Result])));
      setReady(true);
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, []);

  async function store(key: string, value: B2Result) {
    await saveAccountPreference(profile, key, value);
    setResults((old) => ({ ...old, [key]: value }));
  }

  const key = prefix(milestone) + criterion.id;
  return <section className="page-stack" aria-label="Cổng đánh giá B2">
    <div className="sentence-card speaking-form">
      <h2>Cổng đánh giá B2</h2>
      <p>Lộ trình A2 → B1 → B2</p>
      <label>Mốc đánh giá <select value={milestone} onChange={(event) => setMilestone(Number(event.target.value))}>
        {milestones.map((value) => <option key={value} value={value}>{value === 1 ? "Baseline" : `Ngày ${value}`}</option>)}
      </select></label>
      <div className="b2-criteria" aria-label="Năm tiêu chí B2">
        {b2Criteria.map((item, index) => {
          const saved = results[prefix(milestone) + item.id];
          return <button className={selected === index ? "button button-primary" : "button button-outline"} key={item.id}
            type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <span>{item.title}</span>
            <small>{saved?.checkedAt && b2Readiness(item, saved) ? "Đủ bằng chứng" : saved ? "Đang bổ sung" : "Chưa đánh giá"}</small>
          </button>;
        })}
      </div>
    </div>
    {ready ? <CriterionForm key={key} criterion={criterion} value={results[key] ?? empty} onStore={(value) => store(key, value)} />
      : <p role="status">{loadError ? "Bạn có thể tải lại trang để mở bằng chứng." : "Đang mở bằng chứng…"}</p>}
  </section>;
}
