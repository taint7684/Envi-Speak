"use client";

import { useEffect, useState } from "react";
import { SentenceCard } from "@/components/sentence-card";
import { courseSentenceCount, type Sentence } from "@/lib/content";
import { getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";
import { getCompletedReadingIds, getReadingChunks } from "@/lib/reading";
import curriculum from "../../../docs/curriculum_P1.json";

async function loadQueue() {
  const profile = getActiveProfileId();
  const [rows, progress, completedReading] = await Promise.all([
    getLocalSentences(),
    profile.then(getReviewProgress).catch(() => null),
    profile.then(getCompletedReadingIds).catch(() => new Set<string>()),
  ]);
  const now = Date.now();
  const priority = (id: string) => {
    const card = progress?.cards.get(id);
    return !card ? 1 : card.due.getTime() <= now ? 0 : 2;
  };
  const byPriority = (left: Sentence, right: Sentence) => priority(left.id) - priority(right.id);
  return {
    sentences: rows.sort(byPriority),
    readingChunks: (await getReadingChunks(completedReading)).sort(byPriority),
    dueIds: new Set([...(progress?.cards ?? [])].filter(([, card]) => card.due.getTime() <= now).map(([id]) => id)),
  };
}

export default function ReflexPage() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [readingChunks, setReadingChunks] = useState<Sentence[]>([]);
  const [limit, setLimit] = useState(20);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [due, setDue] = useState(false);
  const [shuffled, setShuffled] = useState<Sentence[]>();
  const [dueIds, setDueIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    void loadQueue().then((queue) => {
      if (!active) return;
      setSentences(queue.sentences);
      setReadingChunks(queue.readingChunks);
      setDueIds(queue.dueIds);
    }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const needle = search.trim().toLowerCase();
  const visible = (shuffled ?? sentences).filter((sentence) =>
    (!topic || sentence.topic === Number(topic)) &&
    (!needle || `${sentence.cue_en} ${sentence.en}`.toLowerCase().includes(needle)) &&
    (!due || dueIds.has(sentence.id)));

  function shuffle() {
    const next = [...sentences];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setShuffled(next);
    setLimit(20);
  }

  return (
    <div className="page-stack reflex-page">
      <section className="welcome-row"><h1>Reflex</h1></section>
      <p role="status">{loadFailed ? "Chưa mở được bộ câu." : sentences.length ? `${sentences.length} câu` : "Đang mở bộ câu…"}</p>
      {sentences.length > 0 && sentences.length < courseSentenceCount && (
        <p>Bộ công khai đang sẵn sàng. Bản local có thêm các câu từ tài liệu PDF.</p>
      )}
      {loadFailed && (
        <button type="button" className="button button-outline" onClick={() => {
          setLoadFailed(false);
          setAttempt((value) => value + 1);
        }}>Thử lại</button>
      )}
      {sentences.length > 0 && <div className="sentence-card speaking-form">
        <label>Chủ đề <select value={topic} onChange={(event) => { setTopic(event.target.value); setLimit(20); }}>
          <option value="">Tất cả chủ đề</option>
          {curriculum.topics.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}
        </select></label>
        <label>Tìm tình huống hoặc cụm tiếng Anh <input type="search" value={search}
          onChange={(event) => { setSearch(event.target.value); setLimit(20); }} /></label>
        <div className="sentence-actions">
          <button type="button" className="button button-outline" aria-pressed={due}
            onClick={() => { setDue(!due); setLimit(20); }}>Đến hạn ôn</button>
          <button type="button" className="button button-outline" onClick={shuffle}>Xáo trộn</button>
          {shuffled && <button type="button" className="button button-outline" onClick={() => setShuffled(undefined)}>Theo lịch ôn</button>}
        </div>
      </div>}
      {readingChunks.length > 0 && <section className="sentence-list" aria-label="Cụm từ Reading">
        <h2>Cụm từ Reading</h2>
        {readingChunks.map((sentence) => <SentenceCard key={sentence.id} sentence={sentence} showAnswer />)}
      </section>}
      <section className="sentence-list" aria-label="Reflex">
        {visible.slice(0, limit).map((sentence) => (
          <SentenceCard key={sentence.id} sentence={sentence} />
        ))}
      </section>
      {sentences.length > 0 && visible.length === 0 && <p>Chưa có câu phù hợp với bộ lọc.</p>}
      {visible.length > limit && (
        <button type="button" className="button button-outline" onClick={() => setLimit(limit + 20)}>
          Xem thêm câu
        </button>
      )}
    </div>
  );
}
