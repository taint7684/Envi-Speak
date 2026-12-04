"use client";

import { useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { appendEvent } from "@/lib/db";

const builder = ["A colleague checks a report. Describe what she does.", "A man buys an apple. Describe what he does.", "Two friends make dinner. Describe what they do."];

export default function DrillPage() {
  const [mode, setMode] = useState<"diary" | "builder">("diary");
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  async function record(turn: CapturedTurn) {
    await saveRecording(await getActiveProfileId(), mode, turn.blob, turn.onset, {
      module: mode, duration: turn.duration, completeSentence: false,
    });
  }

  return <div className="page-stack">
    <h1>{mode === "diary" ? "Voice Diary" : "Sentence Builder"}</h1>
    <div className="sentence-actions">
      <button type="button" className="button button-outline" onClick={() => setMode("diary")}>Voice Diary</button>
      <button type="button" className="button button-outline" onClick={() => setMode("builder")}>Sentence Builder</button>
    </div>
    {mode === "builder" && <span aria-hidden="true">{["📄", "🍎", "🍽️"][index]}</span>}
    <PracticeRecorder key={`${mode}:${index}`} cue={mode === "diary" ? "What did I do today? Who, what, where, when, and why?" : builder[index]} onSave={record} />
    {mode === "builder" ? <button type="button" className="button button-outline"
      onClick={() => setIndex((index + 1) % builder.length)}>Câu tiếp theo</button> : (
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (!note.trim() || saved) return;
        await appendEvent(await getActiveProfileId(), "diary_note", { v: 1, note: note.trim() });
        setSaved(true);
      }}>
        <label>Hôm nay luyện gì? <input value={note} onChange={(event) => { setNote(event.target.value); setSaved(false); }} /></label>
        <button type="submit" className="button button-outline" disabled={saved || !note.trim()}>{saved ? "Đã lưu" : "Lưu ghi chú"}</button>
      </form>
    )}
  </div>;
}
