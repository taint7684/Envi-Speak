"use client";

import { useState } from "react";
import Image from "next/image";
import sets from "../../../data/picture_sets_P7.json";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { appendEvent } from "@/lib/db";
import { appendWordStatus } from "@/lib/word-status";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PracticeLayout } from "@/components/layout/practice-layout";

const levels = ["Tả", "Kể", "Ý kiến", "Giải thích"];
const commonChunks = ["in the middle", "on the left", "on the right", "next to", "in front of", "in the background", "at first", "after that", "I think", "for example"];
const levelHints = ["Name one detail. Use a short sentence.", "Connect two details with a reason.", "Consider another explanation and give one example."];

export default function PictureTalkPage() {
  const [index, setIndex] = useState(0);
  const [level, setLevel] = useState(0);
  const [long, setLong] = useState(false);
  const [difficulty, setDifficulty] = useState(0);
  const [drill, setDrill] = useState(false);
  const [results, setResults] = useState<{ seconds: number; words: number; pauses: number }[]>([]);
  const [words, setWords] = useState("");
  const [pauses, setPauses] = useState("");
  const [seen, setSeen] = useState<Set<string>>(() => new Set([sets[0].id]));
  const set = sets[index];
  const durations = long ? [120, 90, 60] : [90, 60, 45];
  const round = results.length;
  const cue = [
    "Describe what you see. Where are the people or things?",
    "Tell a short story about what happened before this scene and what happens next.",
    set.question,
    "Explain a useful idea from this scene to someone seeing it for the first time.",
  ][level] + " " + levelHints[difficulty];
  const sample = [
    `I can see ${set.details[0]} and ${set.details[1]}. Look at the area around ${set.details[2]}.`,
    `At first I noticed ${set.details[0]}. After that, I looked at ${set.details[1]} and tried to work out what happened.`,
    `I think a simple plan helps. For example, I would start by looking at ${set.details[0]} and asking what it is for.`,
    `First, look for ${set.details[0]}. Then compare it with ${set.details[1]}. Explain how those details help you understand the scene.`,
  ][level];

  function nextPicture(value: number) {
    setSeen((old) => new Set([...old, sets[value].id]));
    setIndex(value);
    setLevel(0);
    setDrill(false);
    setResults([]);
    setWords("");
    setPauses("");
  }

  function tryNewPicture() {
    const unseen = sets.map((item, value) => ({ item, value })).find(({ item }) => !seen.has(item.id));
    nextPicture(unseen?.value ?? (index + 1) % sets.length);
  }

  async function record(capture: CapturedTurn) {
    const profileId = await getActiveProfileId();
    await saveRecording(profileId, set.id, capture.blob, capture.onset, {
      module: "picture", duration: capture.duration, longest: capture.longest, pauses: capture.pauses,
      completeSentence: false, criterion: "monologue",
    });
    await Promise.all(set.details.slice(0, 3).map((word) => appendWordStatus("produced", { word, sentenceId: set.id }).catch(() => {})));
    await appendEvent(profileId, "picture_turn_completed", {
      v: 1,
      picture_id: set.id,
      level,
      drill,
      unseen: !seen.has(set.id),
    }).catch(() => {});
    if (drill) {
      setResults((old) => [...old, { seconds: capture.duration, words: Number(words), pauses: Number(pauses) }]);
      setWords("");
      setPauses("");
    }
  }

  return (
    <PracticeLayout
      title="Picture Talk"
      subtitle="Nêu ý kiến về ảnh theo 4 cấp độ: Tả, Kể, Ý kiến, Giải thích."
      currentStep={level + 1}
      totalSteps={levels.length}
      showBack={false}
      left={
        <div className="picture-workspace">
          <Select label="Bộ ảnh" value={index} onChange={(event) => nextPicture(Number(event.target.value))}>
            {sets.map((item, i) => <option key={item.id} value={i}>{item.scene}</option>)}
          </Select>
          <div className="picture-reference">
            <Card className="picture-talk-card">
              <CardHeader>
                <CardTitle>{set.scene}</CardTitle>
                <CardDescription>{set.image.credit} · Pexels</CardDescription>
              </CardHeader>
              <CardContent>
                <Image key={set.id} unoptimized src={set.image.url} alt={set.image.alt}
                  width={set.image.width} height={set.image.height} loading="eager" className="picture-talk-img" />
                <a href={set.image.source} target="_blank" rel="noreferrer" className="picture-talk-credit">
                  {set.image.credit} · Pexels
                </a>
              </CardContent>
            </Card>
          </div>
          <Button variant="outline" onClick={tryNewPicture}>Thử ảnh mới chưa từng xem</Button>
        </div>
      }
      right={
        <div>
          <div className="sentence-actions" role="group" aria-label="Cấp độ">
            {levels.map((label, i) => (
              <Button key={label} type="button" variant="outline" aria-pressed={level === i} onClick={() => setLevel(i)}>{label}</Button>
            ))}
          </div>
          <Select label="Trình độ gợi ý" value={difficulty} onChange={(event) => setDifficulty(Number(event.target.value))}>
            <option value={0}>A2</option><option value={1}>B1</option><option value={2}>B2</option>
          </Select>
          <label><input type="checkbox" checked={drill} onChange={(event) => { setDrill(event.target.checked); setResults([]); }} /> Bài 4/3/2</label>
          {drill && (
            <>
              <p lang="en">{["Look, pick three details, and tell your story.", "Tell the same story again. Keep the main idea.", "Tell it once more with fewer pauses."][round] ?? "Compare your three turns."}</p>
              <Select label="Giai đoạn" value={long ? "long" : "short"} onChange={(event) => { setLong(event.target.value === "long"); setResults([]); }}>
                <option value="short">G1–G3</option><option value="long">G4–G5</option>
              </Select>
              {round < 3 && (
                <div className="sentence-actions">
                  <Select label="Số từ tự đếm" value={words} onChange={(event) => setWords(event.target.value)}>
                    <option value="">0</option>
                  </Select>
                  <Select label="Số lần dừng trên 3 giây" value={pauses} onChange={(event) => setPauses(event.target.value)}>
                    <option value="">0</option>
                  </Select>
                </div>
              )}
            </>
          )}
          {(!drill || round < 3) && (
            <PracticeRecorder key={`${set.id}:${level}:${drill}:${long}:${round}`} cue={cue} onSave={record} pauseHints maxSeconds={drill ? durations[round] : undefined} />
          )}
          {drill && results.length > 0 && (
            <Card className="picture-results-card">
              <CardHeader>
                <CardTitle>Nhịp nói qua từng lượt</CardTitle>
              </CardHeader>
              <CardContent>
                {results.map((result, i) => {
                  const wpm = result.seconds > 0 ? Math.round(60 * result.words / result.seconds) : 0;
                  return <div key={i}><p>Lượt {i + 1} · {wpm || "—"} WPM · {result.pauses} lần dừng</p>
                    <meter min={0} max={Math.max(200, wpm)} value={wpm} aria-label={`WPM lượt ${i + 1}`} /></div>;
                })}
              </CardContent>
            </Card>
          )}
          <details className="speaking-hints"><summary>Bài mẫu và cụm từ</summary>
            <p lang="en">{sample}</p>
            <p lang="en">I can see ... / This looks like ... / Let me start with ...</p>
            <ul lang="en">{[...set.details, ...commonChunks].map((chunk) =>
              <li key={chunk}><label><input type="checkbox" /> {chunk}</label></li>)}</ul>
          </details>
          <details className="speaking-hints"><summary>Xem gợi ý tiếng Việt</summary>
            <p>{["Chọn một chi tiết và nói nó ở đâu.", "Kể một việc trước và một việc sau cảnh này.", "Nêu ý kiến, lý do và một ví dụ.", "Giải thích một ý như khi chỉ cho người mới."][level]}</p>
          </details>
        </div>
      }
      primaryAction={
        <Badge variant="secondary">Cấp độ {levels[level]} · Trình độ {["A2", "B1", "B2"][difficulty]}</Badge>
      }
    />
  );
}
