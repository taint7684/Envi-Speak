"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import lessons from "../../../data/shadowing_P7.json";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { YouTubePlayer, type YouTubePlayback } from "@/components/youtube-player";
import { getYouTubeId, stripYouTubeParams } from "@/lib/youtube";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { saveClip, type YouTubeClip } from "@/lib/db";
import { connectionLost } from "@/components/connection-gate";

const stages = ["Xem", "Nhại đồng thời", "Nhại trễ", "Retell"];
const retell = ["Retell one useful phrase in your own words.", "Retell one main idea in your own words.", "Retell the whole scene. Change I to he or she where it makes sense."];
const RATES_UI = [0.5, 0.75, 1] as const;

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
  const [subtitles, setSubtitles] = useState(false);
  const [segments, setSegments] = useState<{ id: string; start: number; end: number; text: string }[]>([]);
  const [clipSaved, setClipSaved] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [video, setVideo] = useState<YouTubePlayback | null>(null);
  const lesson = lessons[index];
  const loopTimer = useRef<number | null>(null);

  useEffect(() => {
    const pause = () => video?.pauseVideo();
    window.addEventListener(connectionLost, pause);
    return () => window.removeEventListener(connectionLost, pause);
  }, [video]);

  const clearLoop = useCallback(() => {
    if (loopTimer.current !== null) { window.clearInterval(loopTimer.current); loopTimer.current = null; }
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
    loopTimer.current = window.setInterval(() => {
      if (video) {
        if (video.getCurrentTime() >= b) video.seekTo(a, true);
      } else if (audio.current && audio.current.currentTime >= b) {
        audio.current.currentTime = a;
      }
    }, 80);
    return clearLoop;
  }, [a, b, loop, video, clearLoop]);

  useEffect(() => clearLoop, [clearLoop]);

  async function openVideo() {
    const id = getYouTubeId(link.trim());
    if (!id) { setNotice("Link YouTube không hợp lệ."); return; }
    if (!navigator.onLine) { setNotice("Bạn đang offline. Dùng bài audio có sẵn."); setVideoId(null); return; }
    try {
      const response = await fetch(`/api/youtube?id=${encodeURIComponent(id)}`);
      const json = await response.json().catch(() => ({ embeddable: false }));
      if (!response.ok || !(json as { embeddable?: boolean }).embeddable) {
        setNotice("Video này không được nhúng. Chuyển sang bài audio có sẵn."); setVideoId(null); return;
      }
      setA(null); setB(null); setLoop(false); setNotice(""); setVideoId(id);
      setClipSaved(false);
    } catch { setNotice("Không thể mở video. Chuyển sang bài audio có sẵn."); setVideoId(null); }
  }

  const currentTime = () => video?.getCurrentTime() ?? audio.current?.currentTime ?? 0;
  async function save(turn: CapturedTurn) {
    await saveRecording(await getActiveProfileId(), lesson.id, turn.blob, turn.onset, {
      module: "shadowing", duration: turn.duration, completeSentence: false,
    });
  }

  const availableRates = video ? video.getAvailablePlaybackRates() : [];

  function addSegment() {
    const start = currentTime();
    const next = segments.find((s) => s.start > start);
    const end = next ? next.start : start + 5;
    const id = `seg-${Date.now()}`;
    const seg = { id, start, end, text: "" };
    setSegments((old) => [...old, seg].sort((x, y) => x.start - y.start));
  }

  function updateSegmentEnd(segId: string, end: number) {
    setSegments((old) => old.map((s) => s.id === segId ? { ...s, end } : s));
  }

  async function saveClipToDb() {
    if (!videoId) return;
    const profileId = await getActiveProfileId();
    const lessonItem = lessons[index];
    const clip: YouTubeClip = {
      id: `clip-${videoId}-${Date.now()}`,
      profileId,
      videoId,
      url: stripYouTubeParams(link.trim()),
      title: lessonItem.title,
      author: "YouTube",
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      tags: [],
      level: "B2",
      segments,
      transcript,
      createdAt: new Date().toISOString(),
      lastPracticedAt: null,
    };
    await saveClip(clip);
    setClipSaved(true);
  }

  return <div className="page-stack">
    <h1>Shadowing &amp; Retell</h1>
    <div className="media-workspace">
    <aside className="media-reference speaking-form" aria-label="Mẫu nhái giọng">
    <label>Bài audio <select value={index} onChange={(event) => {
      setIndex(Number(event.target.value)); setVideoId(null); setNotice(""); setA(null); setB(null); setLoop(false); setSegments([]);
    }}>{lessons.map((item, i) => <option key={item.id} value={i}>{item.title}</option>)}</select></label>
    <details><summary>Dùng video YouTube</summary>
    <form onSubmit={(event) => { event.preventDefault(); void openVideo(); }}>
      <label>Link YouTube <input type="url" value={link} onChange={(event) => setLink(event.target.value)} /></label>
      <button type="submit" className="button button-outline">Mở video</button>
    </form>
    <label>Transcript của bạn (tùy chọn, chỉ lưu cục bộ) <textarea data-clarity-mask="true" value={transcript} onChange={(event) => setTranscript(event.target.value)} /></label>
    {notice && <p role="status">{notice}</p>}
    {videoId ? (
      <>
        <p>Video: <code>{videoId}</code> · {availableRates.length ? `tốc độ: ${availableRates.join(", ")}` : ""}</p>
        <label><input type="checkbox" checked={subtitles} onChange={(e) => setSubtitles(e.target.checked)} /> Phụ đề YouTube (nấc 1)</label>
        <YouTubePlayer videoId={videoId} onReady={setVideo} onError={(code) => {
          setNotice(`Lỗi player YouTube (${code}). Chuyển sang bài audio có sẵn.`);
          setVideoId(null);
        }} subtitles={subtitles} />
        {clipSaved && <p role="status">Đã lưu clip vào bộ sưu tập cục bộ.</p>}
        <button type="button" className="button button-outline" onClick={saveClipToDb} disabled={!videoId || clipSaved}>Lưu clip cục bộ</button>
      </>
    ) : <audio key={lesson.id} ref={audio} controls preload="metadata" src={`/shadowing/${lesson.id}.wav`} />}
    </details>
    <div className="sentence-actions">
      <label>Tốc độ <select value={rate} onChange={(event) => setRate(Number(event.target.value))}>
        {RATES_UI.map((r) => <option key={r} value={r}>{String(r)}</option>)}
      </select></label>
      <button type="button" className="button button-outline" onClick={() => setA(currentTime())}>Đặt A{a !== null && ` · ${a.toFixed(1)}s`}</button>
      <button type="button" className="button button-outline" onClick={() => setB(currentTime())}>Đặt B{b !== null && ` · ${b.toFixed(1)}s`}</button>
      <button type="button" className="button button-outline" aria-pressed={loop}
        disabled={a === null || b === null || b <= a} onClick={() => setLoop(!loop)}>Loop A–B</button>
    </div>
    <div className="sentence-actions">
      <label>Đánh dấu câu tiếp <button type="button" className="button button-outline" onClick={addSegment}>+</button></label>
      {segments.length > 0 && (
        <div>
          {segments.map((seg) => (
            <div key={seg.id} style={{ display: "flex", gap: "6px", alignItems: "center", marginTop: "4px" }}>
              <span>{seg.start.toFixed(1)}s → {seg.end.toFixed(1)}s</span>
              <input value={seg.text} onChange={(e) => { setSegments((old) => old.map((s) => s.id === seg.id ? { ...s, text: e.target.value } : s)); }} placeholder="nội dung câu (tùy chọn)" />
              <button type="button" className="button button-outline" onClick={() => updateSegmentEnd(seg.id, currentTime())}>Gán kết</button>
            </div>
          ))}
        </div>
      )}
      {segments.length > 0 && (
        <button type="button" className="button button-outline" onClick={() => {
          const json = JSON.stringify({ videoId, link: stripYouTubeParams(link.trim()), transcript, segments }, null, 2);
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url; a.download = `shadowing-clip-${videoId || lesson.id}.json`; a.click();
          URL.revokeObjectURL(url);
        }}>Xuất JSON</button>
      )}
    </div>
    </aside>
    <div className="page-stack">
    <div className="sentence-actions">
      {stages.map((stage, i) => <button key={stage} type="button" className="button button-outline"
        aria-pressed={step === i} onClick={() => { if (i === 3) { audio.current?.pause(); video?.pauseVideo(); } setStep(i); }}>{stage}</button>)}
    </div>
    {step === 0 && <details open><summary>Lời mẫu</summary><ol data-clarity-mask={videoId ? "true" : undefined} lang="en">{(videoId ? transcript.split("\n").filter(Boolean) : lesson.lines).map((line, i) => <li key={i}>{line}</li>)}</ol></details>}
    {step === 3 && <label>Mức kể lại <select value={level} onChange={(event) => setLevel(Number(event.target.value))}>
      <option value={0}>Một cụm</option><option value={1}>Một ý</option><option value={2}>Cả đoạn</option>
    </select></label>}
    <PracticeRecorder key={`${lesson.id}:${videoId}:${step}:${level}`} cue={[
      "Watch the video 1–2 times.",
      "Listen and speak along with the voice.",
      "Repeat one or two words behind the speaker.",
      retell[level],
    ][step]} onSave={save} silent={step !== 3} />
    {step === 3 && <details><summary>So với bài mẫu</summary><p data-clarity-mask={videoId ? "true" : undefined} lang="en">{videoId ? transcript : lesson.lines.join(" ")}</p></details>}
    </div>
    </div>
  </div>;
}
