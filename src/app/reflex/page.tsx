"use client";

import { useEffect, useState } from "react";
import { SentenceCard } from "@/components/sentence-card";
import { courseSentenceCount, type Sentence } from "@/lib/content";
import { getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";
import { getCompletedReadingIds, getReadingChunks } from "@/lib/reading";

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
  };
}

export default function ReflexPage() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [readingChunks, setReadingChunks] = useState<Sentence[]>([]);
  const [limit, setLimit] = useState(20);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void loadQueue().then((queue) => {
      if (!active) return;
      setSentences(queue.sentences);
      setReadingChunks(queue.readingChunks);
    }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);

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
      {readingChunks.length > 0 && <section className="sentence-list" aria-label="Cụm từ Reading">
        <h2>Cụm từ Reading</h2>
        {readingChunks.map((sentence) => <SentenceCard key={sentence.id} sentence={sentence} />)}
      </section>}
      <section className="sentence-list" aria-label="Reflex">
        {sentences.slice(0, limit).map((sentence) => (
          <SentenceCard key={sentence.id} sentence={sentence} />
        ))}
      </section>
      {sentences.length > limit && (
        <button type="button" className="button button-outline" onClick={() => setLimit(limit + 20)}>
          Xem thêm câu
        </button>
      )}
    </div>
  );
}
