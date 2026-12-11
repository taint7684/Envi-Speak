"use client";

import { useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { PracticeLayout } from "@/components/layout/practice-layout";

const drills = [
  { title: "Âm cuối /t/ và /d/", pair: "coat · code", cue: "I left my coat by the door. / Enter the code at the door.",
    tip: "Touch the area behind your top teeth. For /d/, let your voice continue briefly. Do not add another sound." },
  { title: "Âm cuối /s/ và /z/", pair: "rice · rise", cue: "The price of rice can rise.",
    tip: "Let air pass in a thin stream. Touch your throat: you can feel /z/, but not /s/." },
  { title: "Âm cuối /k/ và /g/", pair: "back · bag", cue: "Put the bag in the back of the car.",
    tip: "Lift the back of your tongue. Keep the ending short; do not add another sound." },
  { title: "Cụm phụ âm cuối", pair: "next · asked", cue: "She asked about the next stop.",
    tip: "Say the whole word slowly, then join it to the next word. Keep the end sounds close together." },
  { title: "Âm /θ/ và /ð/", pair: "think · this", cue: "I think this will work.",
    tip: "Let the tongue tip touch the edge of your teeth. Keep the air going. Add voice for /ð/." },
  { title: "Âm /ʃ/ và /tʃ/", pair: "ship · chip", cue: "Check the shipping cost before you pay.",
    tip: "Round your lips a little. Start /tʃ/ with a brief stop; start /ʃ/ with a steady stream of air." },
  { title: "Âm /ɪ/ và /iː/", pair: "sit · seat", cue: "Please sit in the front seat.",
    tip: "Let your tongue relax and sit a little lower for /ɪ/. Lift it forward for /iː/." },
  { title: "Âm /l/ và /r/", pair: "light · right", cue: "Turn right at the light.",
    tip: "Lift the tongue tip to touch for /l/. Keep it away from the roof of your mouth for /r/." },
  { title: "Trọng âm từ", pair: "REcord · reCORD", cue: "Keep a record of the meeting. / Can I record the meeting?",
    tip: "Give the strong part of the word more time and a clearer vowel. Notice where the stress moves." },
  { title: "Trọng âm câu", pair: "TODAY · TOMORROW", cue: "I can send it today, but I can't send it tomorrow.",
    tip: "Make today and tomorrow stand out. Keep the little words between them soft and short." },
];

export default function PronunciationPage() {
  const [index, setIndex] = useState(0);
  const drill = drills[index];

  async function save(turn: CapturedTurn) {
    await saveRecording(await getActiveProfileId(), `pronunciation-${index + 1}`, turn.blob, turn.onset, {
      module: "pronunciation", duration: turn.duration, longest: turn.longest, completeSentence: false,
      criterion: "intelligibility",
    });
  }

  function listen(text: string) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.86;
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(utterance);
  }

  return (
    <PracticeLayout
      title="Phát âm"
      subtitle="Luyện các cặp âm và trọng âm từ/câu. Mỗi bài là một việc chính."
      className="pronunciation-workspace lesson-workspace"
      showBack={false}
      progress={<div className="lesson-progress"><strong>Bài {index + 1}/{drills.length}</strong><progress value={index + 1} max={drills.length} aria-label="Tiến độ phát âm" /></div>}
      headerExtra={<div className="lesson-header-picker">
        <Select label="Đổi bài phát âm" value={index} onChange={(event) => setIndex(Number(event.target.value))}>
          {drills.map(({ title }, i) => <option value={i} key={title}>{title}</option>)}
        </Select>
      </div>}
      left={
        <section className="sentence-card lesson-panel">
          <p className="lesson-kicker">Bước 1 · Nghe và nhìn khẩu hình</p>
          <Card className="pronunciation-card">
            <CardHeader>
              <CardTitle>Cặp từ luyện</CardTitle>
              <div className="pronunciation-pair">
                {drill.pair.split(" · ").map((word) => <div className="pronunciation-word" key={word}>
                  <strong lang="en">{word}</strong>
                  <Button variant="outline" onClick={() => listen(word)}>Nghe <span lang="en">{word}</span></Button>
                </div>)}
              </div>
              <CardDescription>{drill.tip}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" onClick={() => listen(drill.cue.replace(" / ", " "))}>Nghe mẫu</Button>
            </CardContent>
          </Card>
        </section>
      }
      right={
        <section className="sentence-card lesson-panel">
          <p className="lesson-kicker">Bước 2 · Nói thành câu</p>
          <div className="pronunciation-cue" lang="en">{drill.cue.split(" / ").map((sentence) => <p key={sentence}>{sentence}</p>)}</div>
          <PracticeRecorder key={index} cue={drill.cue} onSave={save} silent hideCue />
          <div className="lesson-panel-end"><Button variant="default" onClick={() => setIndex((i) => (i + 1) % drills.length)}>Bài kế tiếp →</Button></div>
        </section>
      }
    />
  );
}
