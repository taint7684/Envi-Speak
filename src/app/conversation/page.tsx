"use client";

import { useEffect, useRef, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { getSupabaseClient } from "@/lib/supabase";
import type { ConversationMode } from "@/lib/ai-router";
import { appendEvent } from "@/lib/db";
import missions from "../../../data/missions.json";

const scenarios = {
  free: {
    opening: "What went well for you today?",
    branches: ["What helped it go well?", "What would you change next time?"],
    followup: "Can you give me an example?",
  },
  coach: {
    opening: "Tell me about a task you finished recently.",
    branches: ["What was your first step?", "What made it difficult?"],
    followup: "How would you explain that task to a new colleague?",
  },
};
type Message = { role: "assistant" | "user"; content: string };

async function ask(body: FormData | {
  enabled: true; mode: ConversationMode; messages: Message[]; missionId?: string;
}, signal: AbortSignal) {
  const { data } = await getSupabaseClient().auth.getSession();
  if (signal.aborted || !data.session) throw new Error("Unavailable");
  const headers: Record<string, string> = { Authorization: `Bearer ${data.session.access_token}` };
  if (!(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch("/api/conversation", {
    method: "POST", headers, signal, body: body instanceof FormData ? body : JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Unavailable");
  const result = await response.json() as { text?: string };
  if (!result.text) throw new Error("Unavailable");
  return result.text;
}

export default function ConversationPage() {
  const [mode, setMode] = useState<ConversationMode>("free");
  const [missionIndex, setMissionIndex] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [prompt, setPrompt] = useState(scenarios.free.opening);
  const [notice, setNotice] = useState("");
  const [reply, setReply] = useState("");
  const [turn, setTurn] = useState(0);
  const [learnerSeconds, setLearnerSeconds] = useState(0);
  const [partnerSeconds, setPartnerSeconds] = useState(0);
  const [ended, setEnded] = useState(false);
  const active = useRef<AbortController | null>(null);
  const enabledRef = useRef(false);
  const context = useRef<Message[]>([]);
  useEffect(() => () => active.current?.abort(), []);

  function toggle(value: boolean) {
    enabledRef.current = value;
    setEnabled(value);
    if (!value) active.current?.abort();
  }

  function choose(value: ConversationMode, index = missionIndex) {
    active.current?.abort();
    context.current = [];
    setMode(value);
    setPrompt(value === "mission" ? missions[index].opening : scenarios[value].opening);
    setReply("");
    setNotice("");
    setTurn(0);
    setLearnerSeconds(0);
    setPartnerSeconds(0);
    setEnded(false);
  }

  function localBranch(index: number) {
    setReply("");
    if (mode === "mission") {
      const mission = missions[missionIndex];
      setPrompt(turn === 0 ? mission.twist : mission.followup);
    } else {
      setPrompt(turn <= 1 ? scenarios[mode].branches[index] : scenarios[mode].followup);
    }
    setTurn((value) => value + 1);
  }

  function speak(text: string) {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    let start = 0;
    utterance.onstart = () => { start = performance.now(); };
    utterance.onend = () => { if (start) setPartnerSeconds((seconds) => seconds + (performance.now() - start) / 1000); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  async function save(capture: CapturedTurn) {
    const useAi = enabledRef.current;
    const controller = new AbortController();
    active.current?.abort();
    active.current = controller;
    const profileId = await getActiveProfileId();
    const exerciseId = mode === "mission" ? missions[missionIndex].id : `conversation-${mode}`;
    const recordingId = await saveRecording(profileId, exerciseId, capture.blob, capture.onset, {
      module: `conversation-${mode}`, duration: capture.duration, longest: capture.longest, completeSentence: false,
    });
    setLearnerSeconds((seconds) => seconds + capture.duration);
    if (!useAi || !enabledRef.current || controller.signal.aborted) return;
    const timeout = window.setTimeout(() => controller.abort("timeout"), 8000);
    setNotice("Đang chuẩn bị lượt tiếp theo…");
    try {
      const audio = new FormData();
      audio.append("enabled", "true");
      audio.append("audio", capture.blob, capture.blob.type.includes("mp4") ? "turn.mp4" : "turn.webm");
      const transcript = await ask(audio, controller.signal);
      void appendEvent(profileId, "speech_analysis", {
        v: 1, recording_id: recordingId,
        word_count: transcript.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu)?.length ?? 0,
        vi_segments: transcript.split(/[.!?]+/).filter((part) =>
          /[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵắằẳẵặấầẩẫậếềểễệốồổỗộớờởỡợứừửữự]/iu.test(part),
        ).length,
      }).catch(() => {});
      const userMessage: Message = { role: "user", content: transcript };
      const messages = [...context.current, userMessage].slice(-12);
      const missionId = mode === "mission" ? missions[missionIndex].id : undefined;
      const text = await ask({ enabled: true, mode, missionId, messages }, controller.signal);
      if (!enabledRef.current || controller.signal.aborted) return;
      context.current = [...messages, { role: "assistant", content: text }];
      setReply(text);
      setNotice("");
      if (mode !== "coach") {
        setPrompt(text);
        speak(text);
      }
    } catch {
      if (active.current === controller && enabledRef.current && (!controller.signal.aborted || controller.signal.reason === "timeout")) {
        setNotice("AI đang chậm. Bạn có thể chuyển sang Luyện thường.");
        toggle(false);
      }
    } finally {
      window.clearTimeout(timeout);
    }
  }

  const total = learnerSeconds + partnerSeconds;
  return <div className="page-stack">
    <h1>Hội thoại</h1>
    <label><input type="checkbox" checked={enabled} onChange={(event) => toggle(event.target.checked)} /> Luyện với AI</label>
    <div className="sentence-actions">
      {(["free", "coach", "mission"] as const).map((value, index) =>
        <button key={value} aria-pressed={mode === value} type="button" className="button button-outline"
          onClick={() => choose(value)}>{["Free Talk", "Coach", "Mission"][index]}</button>)}
    </div>
    {mode === "mission" && <>
      <label>Nhiệm vụ <select value={missionIndex} onChange={(event) => {
        const index = Number(event.target.value);
        setMissionIndex(index);
        choose("mission", index);
      }}>
        {missions.map(({ id, title }, index) => <option key={id} value={index}>{title}</option>)}
      </select></label>
      <p lang="en">{missions[missionIndex].goal}</p>
    </>}
    {notice && <p role="status">{notice}</p>}
    {!ended && <>
      <PracticeRecorder key={`${mode}:${missionIndex}:${turn}`} cue={prompt} onSave={save} />
      <button type="button" className="button button-outline" onClick={() => speak(prompt)}>Nghe lượt này</button>
      {!enabled && <div className="sentence-actions">
        <button type="button" className="button button-outline" onClick={() => localBranch(0)}>Nói thêm chi tiết</button>
        <button type="button" className="button button-outline" onClick={() => localBranch(1)}>Nêu phương án khác</button>
      </div>}
      {reply && mode === "coach" && <p lang="en" style={{ whiteSpace: "pre-line" }}>{reply}</p>}
      <button type="button" className="button button-outline" onClick={() => {
        active.current?.abort();
        setEnded(true);
      }}>Kết thúc hội thoại</button>
    </>}
    <p>Tỷ lệ thời gian nói ước tính: {total ? `${Math.round(100 * learnerSeconds / total)}%` : "—"}</p>
    {ended && <ol lang="en">
      <li>Recall one idea you expressed clearly.</li>
      <li>Choose one answer to make more specific.</li>
      <li>Reuse this phrase: Let me give you an example.</li>
    </ol>}
  </div>;
}
