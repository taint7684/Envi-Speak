"use client";

import { useEffect, useState } from "react";
import { SentenceCard } from "@/components/sentence-card";
import type { Sentence } from "@/lib/content";
import { getLocalSentences, importSentenceFiles } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";

async function loadQueue() {
  const [rows, progress] = await Promise.all([
    getLocalSentences(), getActiveProfileId().then(getReviewProgress),
  ]);
  const now = Date.now();
  const priority = (id: string) => {
    const card = progress.cards.get(id);
    return !card ? 1 : card.due.getTime() <= now ? 0 : 2;
  };
  return rows.sort((left, right) => priority(left.id) - priority(right.id));
}

export default function ReflexPage() {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [limit, setLimit] = useState(20);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    void loadQueue().then((rows) => {
      if (active) setSentences(rows);
    }).catch(() => {
      if (active) setNotice("Bạn có thể mở lại bài để thử tiếp.");
    });
    return () => { active = false; };
  }, []);

  async function importFiles(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    try {
      const count = await importSentenceFiles(files);
      setSentences(await loadQueue());
      setNotice(`Đã lưu ${count} câu trên thiết bị này.`);
    } catch {
      setNotice("Hãy chọn các tệp JSON từ bộ câu đã trích xuất rồi thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack reflex-page">
      <section className="welcome-row"><h1>Reflex</h1></section>
      <label>
        Nhập bộ câu trên thiết bị
        <input type="file" accept=".json,application/json" multiple disabled={busy}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            void importFiles(files);
          }} />
      </label>
      <p role="status">{notice}</p>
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
