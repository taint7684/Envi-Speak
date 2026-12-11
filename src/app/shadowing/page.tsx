"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import lessons from "../../../data/shadowing_P7.json";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { YouTubePlayer, type YouTubePlayback } from "@/components/youtube-player";
import { getYouTubeId, getYouTubeStartSeconds, stripYouTubeParams } from "@/lib/youtube";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { saveClip, type YouTubeClip } from "@/lib/db";
import { connectionLost } from "@/components/connection-gate";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PracticeLayout } from "@/components/layout/practice-layout";

const stages = ["Xem", "Nhại đồng thời", "Nhại trễ", "Retell"];
const retell = ["Retell one useful phrase in your own words.", "Retell one main idea in your own words.", "Retell the whole scene. Change I to he or she where it makes sense."];
const RATES_UI = [0.5, 0.75, 1] as const;

export default function ShadowingPage() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [level, setLevel] = useState(0);
  const [link, setLink] = useState("");
  const [videoId, setVideoId] = useState<string | null>(null);
  const [startSeconds, setStartSeconds] = useState(0);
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
    if (!id) { setNotice("Link YouTube không hợp lệ."); setVideoId(null); return; }
    if (!navigator.onLine) { setNotice("Bạn đang offline. Dùng bài audio có sẵn."); setVideoId(null); return; }
    try {
      const response = await fetch(`/api/youtube?id=${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) {
        setNotice("Video này không được nhúng. Dùng bài audio có sẵn."); setVideoId(null); return;
      }
      const json = await response.json().catch(() => ({ embeddable: false })) as { embeddable?: boolean };
      if (!json.embeddable) {
        setNotice("Video này không được nhúng. Dùng bài audio có sẵn."); setVideoId(null); return;
      }
      setA(null); setB(null); setLoop(false); setNotice("");
      setStartSeconds(getYouTubeStartSeconds(link)); setVideoId(id);
      setClipSaved(false);
    } catch { setNotice("Không thể mở video. Dùng bài audio có sẵn."); setVideoId(null); }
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

  return (
    <PracticeLayout
      title="Shadowing & Retell"
      subtitle="Nhại theo video hoặc bài audio mẫu, sau đó kể lại bằng lời của bạn."
      className="shadowing-workspace lesson-workspace"
      progress={<div className="sentence-actions lesson-tabs" role="group" aria-label="Bước học">
        {stages.map((stage, i) => (
          <Button key={stage} type="button" variant={step === i ? "default" : "outline"} aria-pressed={step === i} aria-label={stage}
            onClick={() => { if (i === 3) { audio.current?.pause(); video?.pauseVideo(); } setStep(i); }}>{i + 1}. {stage}</Button>
        ))}
      </div>}
      showBack={false}
      left={
        <div className="lesson-panel">
          <div className="shadowing-label">Bài mẫu</div>
          <Select label="Bài audio" value={index} onChange={(event) => {
            setIndex(Number(event.target.value));
            setVideoId(null); setNotice(""); setA(null); setB(null); setLoop(false); setSegments([]);
          }}>
            {lessons.map((item, i) => <option key={item.id} value={i}>{item.title}</option>)}
          </Select>
          <Card className="shadowing-youtube-card">
            <CardHeader>
              <CardTitle>Dùng video YouTube</CardTitle>
            </CardHeader>
            <CardContent>
              {!videoId && <audio key={lesson.id} ref={audio} controls preload="metadata" src={`/shadowing/${lesson.id}.wav`} />}
                <form onSubmit={(event) => { event.preventDefault(); void openVideo(); }}>
                  <input
                    type="text"
                    placeholder="Dán link YouTube vào đây"
                    value={link}
                    onChange={(event) => setLink(event.target.value)}
                    className="w-full min-h-[44px] px-3 py-1 rounded-xl border border-line bg-page text-ink placeholder:text-ink-soft focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                  />
                  <Button type="submit" variant="outline">Mở video</Button>
                </form>
              {notice && <div className="shadowing-notice">
                <p role="status">{notice}</p>
                {getYouTubeId(link) && <a href={`${stripYouTubeParams(link)}&t=${getYouTubeStartSeconds(link)}s`} target="_blank" rel="noreferrer">Mở trên YouTube</a>}
              </div>}
              {videoId ? (
                <div>
                  <p>Video: <code>{videoId}</code> · {availableRates.length ? `tốc độ: ${availableRates.join(", ")}` : ""}</p>
                  <label><input type="checkbox" checked={subtitles} onChange={(e) => setSubtitles(e.target.checked)} /> Phụ đề YouTube (nấc 1)</label>
                  <YouTubePlayer videoId={videoId} startSeconds={startSeconds} onReady={setVideo} onError={() => {
                    setNotice("YouTube chưa phát được video trong trang này. Bạn có thể mở trên YouTube hoặc dùng bài audio có sẵn.");
                    setVideo(null);
                    setVideoId(null);
                  }} subtitles={subtitles} />
                  {clipSaved && <p role="status">Đã lưu clip vào bộ sưu tập cục bộ.</p>}
                  <Button type="button" className="shadowing-save-clip" variant="outline" onClick={saveClipToDb} disabled={!videoId || clipSaved}>Lưu clip cục bộ</Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
          <div className="sentence-actions">
            <div className="shadowing-label">Tốc độ</div>
            <Select value={rate} onChange={(event) => setRate(Number(event.target.value))}>
              {RATES_UI.map((r) => <option key={r} value={r}>{String(r)}</option>)}
            </Select>
            <Button type="button" className="shadowing-loop-btn" variant="outline" onClick={() => setA(currentTime())}>Đặt A{a !== null && ` · ${a.toFixed(1)}s`}</Button>
            <Button type="button" className="shadowing-loop-btn" variant="outline" onClick={() => setB(currentTime())}>Đặt B{b !== null && ` · ${b.toFixed(1)}s`}</Button>
            <Button type="button" className="shadowing-loop-btn" variant="outline" aria-pressed={loop} disabled={a === null || b === null || b <= a} onClick={() => setLoop(!loop)}>Loop A–B</Button>
          </div>
          <div className="sentence-actions">
            <div className="shadowing-label">Đánh dấu câu tiếp</div>
            <Button type="button" variant="outline" onClick={addSegment}>+</Button>
            {segments.length > 0 && (
              <div>
                {segments.map((seg) => (
                  <div key={seg.id} className="shadowing-segment">
                    <span>{seg.start.toFixed(1)}s → {seg.end.toFixed(1)}s</span>
                    <input value={seg.text} onChange={(e) => { setSegments((old) => old.map((s) => s.id === seg.id ? { ...s, text: e.target.value } : s)); }} placeholder="nội dung câu (tùy chọn)" />
                    <Button type="button" variant="outline" onClick={() => updateSegmentEnd(seg.id, currentTime())}>Gán kết</Button>
                  </div>
                ))}
              </div>
            )}
            {segments.length > 0 && (
              <Button type="button" variant="outline" onClick={() => {
                const json = JSON.stringify({ videoId, link: stripYouTubeParams(link.trim()), transcript, segments }, null, 2);
                const blob = new Blob([json], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement("a");
                anchor.href = url; anchor.download = `shadowing-clip-${videoId || lesson.id}.json`; anchor.click();
                URL.revokeObjectURL(url);
              }}>Xuất JSON</Button>
            )}
          </div>
        </div>
      }
      right={
        <section className="sentence-card lesson-panel shadowing-practice">
          {step === 0 && (
            <details open><summary>Lời mẫu</summary><ol data-clarity-mask={videoId ? "true" : undefined} lang="en">{videoId ? transcript.split("\n").filter(Boolean) : lesson.lines.map((line, i) => <li key={i}>{line}</li>)}</ol></details>
          )}
          {step === 3 && (
            <div>
              <div className="shadowing-label">Mức kể lại</div>
              <Select value={level} onChange={(event) => setLevel(Number(event.target.value))}>
                <option value={0}>Một cụm</option><option value={1}>Một ý</option><option value={2}>Cả đoạn</option>
              </Select>
            </div>
          )}
          <PracticeRecorder key={`${lesson.id}:${videoId}:${step}:${level}`} cue={[
            "Watch the video 1–2 times.",
            "Listen and speak along with the voice.",
            "Repeat one or two words behind the speaker.",
            retell[level],
          ][step]} onSave={save} silent={step !== 3} />
          {step === 3 && <details><summary>So với bài mẫu</summary><p data-clarity-mask={videoId ? "true" : undefined} lang="en">{videoId ? transcript : lesson.lines.join(" ")}</p></details>}
        </section>
      }
      primaryAction={
        step === 3 ? <Button variant="default" onClick={() => { audio.current?.pause(); video?.pauseVideo(); }}>Kết thúc Retell</Button> : <Button variant="outline" onClick={() => { audio.current?.pause(); video?.pauseVideo(); setStep((s) => Math.min(s + 1, stages.length - 1)); }}>Tiếp theo</Button>
      }
      secondaryActions={
        <div>
          <Button variant="outline" onClick={() => { audio.current?.pause(); video?.pauseVideo(); setStep(0); }}>Vào đầu</Button>
        </div>
      }
    />
  );
}
