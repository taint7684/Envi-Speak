"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ReflexSession } from "@/components/reflex-session";
import type { Sentence } from "@/lib/content";
import { getLocalSentences } from "@/lib/db";

export function LocalSpeechSession() {
  const { sentenceId } = useParams<{ sentenceId: string }>();
  const [result, setResult] = useState<{ id: string; sentence: Sentence | null }>();
  useEffect(() => {
    let active = true;
    const finish = (sentence: Sentence | null) => {
      if (active) setResult({ id: sentenceId, sentence });
    };
    void getLocalSentences()
      .then((rows) => finish(rows.find((row) => row.id === sentenceId) ?? null))
      .catch(() => finish(null));
    return () => { active = false; };
  }, [sentenceId]);

  if (result?.id !== sentenceId) return <p>Đang mở bài học…</p>;
  if (!result.sentence) return <Link href="/reflex">Về bài học</Link>;
  return <ReflexSession key={sentenceId} sentence={result.sentence} />;
}
