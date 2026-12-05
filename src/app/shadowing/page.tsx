"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import lessons from "../../../data/shadowing_P7.json";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { YouTubePlayer, type YouTubePlayback } from "@/components/youtube-player";
import { getYouTubeId } from "@/lib/youtube";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { connectionLost } from "@/components/connection-gate";

const stages = ["Nhại đồng thời", "Nhại trễ", "Retell"];
const retell = ["Retell one useful phrase in your own words.", "Retell one main idea in your own words.", "Retell the whole scene. Change I to he or she where it makes sense."];

export default function ShadowingPage() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState(0);
  const [link, setLink] = useState("");
  const [videoId, setVideoId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [notice, setNotice] = useState("");
  const [rate, setRate] = useState(1);
  const [a, setA] = useState<number | null>(null);
  const [b, setB] = useState<number | null>(null);
  const [loop, setLoop] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [video, setVideo] = useState<YouTubePlayback | null>(null);
  const lesson = lessons[index];
  useEffect(() => {
    const pause = () => video?.pauseVideo();
    window.addEventListener(connectionLost, pause);
    return () => window.removeEventListener(connectionLost, pause);
  }, [video]);

  const fallback = useCallback(() => {
    setVideoId(null);
    setLoop(false);
    setA(null);
    setB(null);
    setNotice("Bạn có thể luyện tiếp với bài audio có sẵn.");
  }, []);

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate;
    if (video) {
      const rates = video.getAvailablePlaybackRates();
      if (rates.length) {
        const closest = rates.reduce((best, item) => Math.abs(item - rate) < Math.abs(best - rate) ? item : best);
        video.setPlaybackRate(closest);
      }
    }
  }, [index, rate, video, videoId]);

  useEffect(() => {
    if (!loop || a === null || b === null || b <= a) return;
    const timer = window.setInterval(() => {
      if (video) {
        if (video.getCurrentTime() >= b) video.seekTo(a, true);
      } else if (audio.current && audio.current.currentTime >= b) {
        audio.current.currentTime = a;
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [a, b, loop, video]);

  async function openVideo() {
    const id = getYouTubeId(link.trim());
    if (!id || !navigator.onLine) { fallback(); return; }
    try {
      const response = await fetch(`/api/youtube?id=${encodeURIComponent(id)}`);
      if (!response.ok || !(await response.json()).embeddable) { fallback(); return; }
      setA(null); setB(null); setLoop(false); setNotice(""); setVideoId(id);
    } catch { fallback(); }
  }

  const currentTime = () => video?.getCurrentTime() ?? audio.current?.currentTime ?? 0;
  async function save(turn: CapturedTurn) {
    await saveRecording(await getActiveProfileId(), lesson.id, turn.blob, turn.onset, {
      module: "shadowing", duration: turn.duration, completeSentence: false,
    });
  }

  return <div className="page-stack">
    <h1>Shadowing &amp; Retell</h1>
    <label>Bài audio <select value={index} onChange={(event) => {
      setIndex(Number(event.target.value)); setVideoId(null); setNotice(""); setA(null); setB(null); setLoop(false);
    }}>{lessons.map((item, i) => <option key={item.id} value={i}>{item.title}</option>)}</select></label>
    <form onSubmit={(event) => { event.preventDefault(); void openVideo(); }}>
      <label>Link YouTube <input type="url" value={link} onChange={(event) => setLink(event.target.value)} /></label>
      <button type="submit" className="button button-outline">Mở video</button>
    </form>
    <label>Transcript của bạn <textarea value={transcript} onChange={(event) => setTranscript(event.target.value)} /></label>
    {notice && <p role="status">{notice}</p>}
    {videoId
      ? <YouTubePlayer videoId={videoId} onReady={setVideo} onError={fallback} />
      : <audio key={lesson.id} ref={audio} controls preload="metadata" src={`/shadowing/${lesson.id}.wav`} />}
    <div className="sentence-actions">
      <label>Tốc độ <select value={rate} onChange={(event) => setRate(Number(event.target.value))}>
        <option value={0.75}>0.75</option><option value={0.9}>0.9</option><option value={1}>1.0</option>
      </select></label>
      <button type="button" className="button button-outline" onClick={() => setA(currentTime())}>Đặt A{a !== null && ` · ${a.toFixed(1)}s`}</button>
      <button type="button" className="button button-outline" onClick={() => setB(currentTime())}>Đặt B{b !== null && ` · ${b.toFixed(1)}s`}</button>
      <button type="button" className="button button-outline" aria-pressed={loop}
        disabled={a === null || b === null || b <= a} onClick={() => setLoop(!loop)}>Loop A–B</button>
    </div>
    <div className="sentence-actions">
      {stages.map((stage, i) => <button key={stage} type="button" className="button button-outline"
        aria-pressed={step === i} onClick={() => { if (i === 2) { audio.current?.pause(); video?.pauseVideo(); } setStep(i); }}>{stage}</button>)}
    </div>
    {step === 0 && <ol lang="en">{(videoId ? transcript.split("\n").filter(Boolean) : lesson.lines).map((line, i) => <li key={i}>{line}</li>)}</ol>}
    {step === 2 && <label>Mức kể lại <select value={level} onChange={(event) => setLevel(Number(event.target.value))}>
      <option value={0}>Một cụm</option><option value={1}>Một ý</option><option value={2}>Cả đoạn</option>
    </select></label>}
    <PracticeRecorder key={`${lesson.id}:${videoId}:${step}:${level}`} cue={[
      "Listen and speak along with the voice.",
      "Repeat one or two words behind the speaker.",
      retell[level],
    ][step]} onSave={save} silent={step !== 2} />
    {step === 2 && <details><summary>So với bài mẫu</summary><p lang="en">{videoId ? transcript : lesson.lines.join(" ")}</p></details>}
  </div>;
}
