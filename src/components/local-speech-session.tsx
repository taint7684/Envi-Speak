"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ReflexSession } from "@/components/reflex-session";
import type { Sentence } from "@/lib/content";
import { getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getCompletedReadingIds, getReadingChunks } from "@/lib/reading";

export function LocalSpeechSession() {
  const { sentenceId } = useParams<{ sentenceId: string }>();
  const [result, setResult] = useState<{ id: string; sentence: Sentence | null }>();
  useEffect(() => {
    let active = true;
    const finish = (sentence: Sentence | null) => {
      if (active) setResult({ id: sentenceId, sentence });
    };
    const rows = /^R-\d{3}-C[12]$/.test(sentenceId)
      ? getActiveProfileId().then(getCompletedReadingIds).then(getReadingChunks)
      : getLocalSentences();
    void rows
      .then((rows) => finish(rows.find((row) => row.id === sentenceId) ?? null))
      .catch(() => finish(null));
    return () => { active = false; };
  }, [sentenceId]);

  if (result?.id !== sentenceId) return <p>Đang mở bài học…</p>;
  if (!result.sentence) return <Link href="/flashcards">Về Cụm từ phản xạ</Link>;
  return <ReflexSession key={sentenceId} sentence={result.sentence} />;
}
