"use client";

import { useEffect, useState } from "react";
import { SentenceCard } from "@/components/sentence-card";
import type { Sentence } from "@/lib/content";
import { getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";

async function loadQueue() {
  const [rows, progress] = await Promise.all([
    getLocalSentences(), getActiveProfileId().then(getReviewProgress).catch(() => null),
  ]);
  const now = Date.now();
  const priority = (id: string) => {
    const card = progress?.cards.get(id);
    return !card ? 1 : card.due.getTime() <= now ? 0 : 2;
  };
  return rows.sort((left, right) => priority(left.id) - priority(right.id));
}

export default function ReflexPage() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [limit, setLimit] = useState(20);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void loadQueue().then((rows) => {
      if (active) setSentences(rows);
    }).catch(() => {
      if (active) setLoadFailed(true);
    });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="page-stack reflex-page">
      <section className="welcome-row"><h1>Reflex</h1></section>
      <p role="status">{loadFailed ? "Chưa mở được bộ câu." : sentences.length ? `${sentences.length} câu` : "Đang mở bộ câu…"}</p>
      {loadFailed && (
        <button type="button" className="button button-outline" onClick={() => {
          setLoadFailed(false);
          setAttempt((value) => value + 1);
        }}>Thử lại</button>
      )}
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
