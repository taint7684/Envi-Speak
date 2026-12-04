"use client";

import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";

interface ProgressData {
  completedCount: number;
  sentenceIds: string[];
  averageOnsetLatencyMs: number | null;
  completedIds: string[];
}

export function ProgressDashboard() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    const loadProgress = async () => {
      const profileId = await getActiveProfileId();
      const progress = await getReviewProgress(profileId);
      const sentences = await getLocalSentences();
      if (active) {
        setData({
          completedCount: sentences.filter((sentence) => progress.completedSentenceIds.includes(sentence.id)).length,
          sentenceIds: sentences.map(({ id }) => id),
          averageOnsetLatencyMs: progress.averageOnsetLatencyMs,
          completedIds: progress.completedSentenceIds,
        });
      }
    };

    void loadProgress().catch((caught: unknown) => {
      console.error("Could not load local progress.", caught);
      if (active) {
        setErrorMessage(
          caught instanceof Error ? caught.message : "Local progress could not be loaded.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const completed = new Set(data?.completedIds ?? []);

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <h1>Tiến bộ</h1>
      </section>

      <section className="progress-empty-card">
        <div className="progress-illustration" aria-hidden="true">
          <div className="chart-line chart-line-one" />
          <div className="chart-line chart-line-two" />
          <BarChart3 size={55} strokeWidth={1.35} />
          <span className="chart-spark">✦</span>
        </div>
        <span className="card-overline">Nói được là thắng.</span>
        <h2>
          {data
            ? `${data.completedCount} / ${data.sentenceIds.length}`
            : "—"}
        </h2>
        <div className="sentence-progress" aria-label="Tiến bộ">
          {data?.sentenceIds.map((id) => (
            <span
              className={`progress-mark${completed.has(id) ? " is-complete" : ""}`}
              key={id}
              title={id}
            />
          ))}
        </div>
        {data?.averageOnsetLatencyMs !== null &&
          data?.averageOnsetLatencyMs !== undefined && (
            <p className="progress-metric">
              Onset latency: {data.averageOnsetLatencyMs} ms
            </p>
          )}
        <Link className="button button-primary" href="/reflex">
          Bắt đầu
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </section>
      {errorMessage && (
        <p className="sync-error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
