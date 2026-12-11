"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { askAi, transcribeWithAi } from "@/lib/ai-client";
import { connectionLost } from "@/components/connection-gate";
import type { ConversationMode } from "@/lib/ai-router";
import { appendEvent } from "@/lib/db";
import { InteractionEvidence } from "@/components/b2-evidence";
import missions from "../../../data/missions.json";
import { PracticeLayout } from "@/components/layout/practice-layout";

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
type TalkMode = Exclude<ConversationMode, "speaking" | "generate" | "explain">;

export default function ConversationPage() {
  const [recordingIds, setRecordingIds] = useState<string[]>([]);
  const [level, setLevel] = useState<"basic" | "intermediate" | "advanced">("basic");
  const [mode, setMode] = useState<TalkMode>("free");
  const [missionIndex, setMissionIndex] = useState(0);
  const [enabled, setEnabled] = useState(false);
  const [prompt, setPrompt] = useState(scenarios.free.opening);
  const [notice, setNotice] = useState("");
  const [reply, setReply] = useState("");
  const [visibleTurns, setVisibleTurns] = useState<Message[]>([]);
  const [turn, setTurn] = useState(0);
  const [learnerSeconds, setLearnerSeconds] = useState(0);
  const [partnerSeconds, setPartnerSeconds] = useState(0);
  const [ended, setEnded] = useState(false);
  const active = useRef<AbortController | null>(null);
  const enabledRef = useRef(false);
  const context = useRef<Message[]>([]);
  useEffect(() => {
    const pause = () => {
      if (!enabledRef.current) return;
      active.current?.abort();
      enabledRef.current = false;
      setEnabled(false);
      setNotice("Bạn có thể tiếp tục với Luyện thường.");
    };
    window.addEventListener(connectionLost, pause);
    return () => { window.removeEventListener(connectionLost, pause); active.current?.abort(); };
  }, []);

  function toggle(value: boolean) {
    enabledRef.current = value;
    setEnabled(value);
    if (!value) active.current?.abort();
  }

  function choose(value: TalkMode, index = missionIndex) {
    active.current?.abort();
    context.current = [];
    setMode(value);
    setPrompt(value === "mission" ? missions[index].opening : scenarios[value].opening);
    setReply("");
    setVisibleTurns([]);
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
      module: `conversation-${mode}`, duration: capture.duration, longest: capture.longest,
      pauses: capture.pauses, completeSentence: false,
      criterion: mode === "mission" ? "workplace_confirm" : mode === "coach" ? "interaction" : "interaction",
    });
    setLearnerSeconds((seconds) => seconds + capture.duration);
    if (mode === "free") setRecordingIds((ids) => [...ids, recordingId]);
    if (!useAi || !enabledRef.current || controller.signal.aborted) return;
    const timeout = window.setTimeout(() => controller.abort("timeout"), 8000);
    setNotice("Đang chuẩn bị lượt tiếp theo…");
    try {
      const transcript = await transcribeWithAi(capture.blob, controller.signal);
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
      const turns = messages.filter((message) => message.role === "user").slice(-3);
      const shortTurns = turns.filter((message) => message.content.trim().split(/\s+/).length < 9);
      const replyLevel = mode === "free" && shortTurns.length >= 2
        ? (level === "advanced" ? "intermediate" : "basic")
        : level;
      const text = await askAi({ enabled: true, mode, missionId, messages, level: replyLevel }, controller.signal);
      if (!enabledRef.current || controller.signal.aborted) return;
      context.current = [...messages, { role: "assistant", content: text }];
      setVisibleTurns(messages);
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
  return (
    <PracticeLayout title="Free Talk AI" subtitle="Luyện phản hồi tự nhiên qua từng lượt nói." className="conversation-workspace lesson-workspace" left={
      <section className="sentence-card conversation-panel">
        <div className="conversation-toolbar">
        <label><input type="checkbox" checked={enabled} onChange={(event) => toggle(event.target.checked)} /> Luyện với AI</label>
        <div className="sentence-actions">
          {(["free", "coach", "mission"] as const).map((value, index) =>
            <Button key={value} variant={mode === value ? "default" : "outline"} aria-pressed={mode === value}
              onClick={() => choose(value)}>{["Free Talk", "Coach", "Mission"][index]}</Button>)}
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
        {mode === "free" && <label>Trình độ <select value={level} onChange={(event) => setLevel(event.target.value as typeof level)}>
          <option value="basic">A2</option>
          <option value="intermediate">B1</option>
          <option value="advanced">B2</option>
        </select></label>}
        </div>
        {notice && <p role="status">{notice}</p>}
        {!ended && <>
          <div className="conversation-thread">
            {visibleTurns.map(({ role, content }, i) => <p key={i}
              className={`conversation-bubble${role === "user" ? " conversation-bubble-user" : ""}`}
              lang="en" data-clarity-mask="true">{content}</p>)}
            <div className="conversation-bubble"><p lang="en">{prompt}</p><Button variant="outline" onClick={() => speak(prompt)}>Nghe lượt này</Button></div>
            {reply && mode === "coach" && <p className="conversation-bubble" data-clarity-mask="true" lang="en" style={{ whiteSpace: "pre-line" }}>{reply}</p>}
          </div>
          <div className="conversation-composer">
          {!enabled && <div className="sentence-actions">
            <Button variant="outline" onClick={() => localBranch(0)}>Nói thêm chi tiết</Button>
            <Button variant="outline" onClick={() => localBranch(1)}>Nêu phương án khác</Button>
          </div>}
          <PracticeRecorder key={`${mode}:${missionIndex}:${turn}`} cue={prompt} onSave={save} hideCue />
          <Button variant="outline" onClick={() => {
            active.current?.abort();
            setEnded(true);
          }}>Kết thúc hội thoại</Button>
          </div>
        </>}
        {ended && <ol lang="en">
          <li>Recall one idea you expressed clearly.</li>
          <li>Choose one answer to make more specific.</li>
          <li>Reuse this phrase: Let me give you an example.</li>
        </ol>}
      </section>
    } right={<aside className="lesson-panel">
      {mode === "free" && <section className="sentence-card"><h2>Cụm từ giữ nhịp hội thoại</h2>
        <ul className="lesson-phrases" lang="en"><li>Could you say that again?</li><li>Do you mean that …?</li>
          <li>What does that word mean?</li><li>It’s the thing you use to …</li></ul>
      </section>}
      <section className="sentence-card"><h2>Buổi này</h2>
        {total ? <p>Tỷ lệ thời gian nói ước tính: {Math.round(100 * learnerSeconds / total)}%</p> : <p>Thống kê sẽ hiện sau lượt nói đầu tiên.</p>}
      </section>
      {mode === "free" && <InteractionEvidence recordingIds={recordingIds} />}
    </aside>} />
  );
}
