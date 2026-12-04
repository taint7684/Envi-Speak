"use client";

import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { mockSentences } from "@/lib/content";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";

interface ProgressData {
  completedCount: number;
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
      if (active) {
        setData({
          completedCount: progress.completedCount,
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
            ? `${data.completedCount} / ${mockSentences.length}`
            : "—"}
        </h2>
        <div className="sentence-progress" aria-label="Tiến bộ">
          {mockSentences.map((sentence) => (
            <span
              className={`progress-mark${completed.has(sentence.id) ? " is-complete" : ""}`}
              key={sentence.id}
              title={sentence.id}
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
