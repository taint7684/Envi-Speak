"use client";

import { useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";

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

  function listen() {
    const utterance = new SpeechSynthesisUtterance(drill.cue.replace(" / ", " "));
    utterance.lang = "en-US";
    utterance.rate = 0.86;
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(utterance);
  }

  return <div className="page-stack">
    <section className="welcome-row"><h1>Phát âm</h1></section>
    <div className="speaking-desktop">
    <section className="sentence-card speaking-form">
      <label>Bài luyện <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
        {drills.map(({ title }, i) => <option value={i} key={title}>{title}</option>)}
      </select></label>
      <h2 lang="en">{drill.pair}</h2>
      <p lang="en">{drill.tip}</p>
      <button className="button button-outline" type="button" onClick={listen}>Nghe mẫu</button>
      <p className="card-overline">Học liệu đang chờ duyệt</p>
    </section>
    <PracticeRecorder key={index} cue={drill.cue} onSave={save} silent />
    </div>
  </div>;
}
