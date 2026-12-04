"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Mic, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { getDayPlan, type DayPlan } from "@/lib/curriculum";
import { getLocalDb, getLocalSentences } from "@/lib/db";
import { getActiveProfileId, getLearnerProfile } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";
import { northStar } from "@/lib/north-star";

interface TodayData {
  plan: DayPlan;
  completedCount: number;
  total: number;
  study: ReturnType<typeof northStar>;
}

export function TodayDashboard() {
  const [data, setData] = useState<TodayData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    const loadToday = async () => {
      const profileId = await getActiveProfileId();
      const profile = await getLearnerProfile(profileId);
      const progress = await getReviewProgress(profileId);
      const sentences = await getLocalSentences();
      const study = northStar(await getLocalDb().events.where("profileId").equals(profileId).toArray());
      const plan = getDayPlan(
        study.dayIndex,
        {
          completedSentenceIds: progress.completedSentenceIds,
          knownWords: profile?.knownWords ?? 0,
          minutesSpoken: study.todaySeconds / 60,
        },
        {
          interests: profile?.interests ?? [],
          role: profile?.role ?? null,
          dailyMinutes: profile?.dailyMinutes ?? 30,
        },
        sentences,
      );
      if (active) {
        setData({
          plan,
          completedCount: sentences.filter((sentence) => progress.completedSentenceIds.includes(sentence.id)).length,
          total: sentences.length,
          study,
        });
      }
    };

    void loadToday().catch((caught: unknown) => {
      console.error("Could not load local study data.", caught);
      if (active) {
        setErrorMessage(
          caught instanceof Error ? caught.message : "Local study data could not be loaded.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <h1>Hôm nay</h1>
      </section>

      <section className="hero-card">
        <div className="hero-copy">
          {data?.plan.contentLabel && <span className="hero-kicker">{data.plan.contentLabel}</span>}
          <h2>{data?.plan.topicTitle ?? "Hôm nay"}</h2>
          {data && <p>Ngày {data.plan.dayIndex} · {Math.round(data.study.todaySeconds / 60)} phút nói hôm nay · {data.study.streak} ngày liên tiếp</p>}
          <p className="english-chunk" lang="en">
            {data?.plan.chunk ?? ""}
          </p>
          <Link className="button button-light" href="/reflex">
            Bắt đầu
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-sparkle sparkle-one">✳</div>
          <div className="hero-sparkle sparkle-two">✦</div>
          <div className="hero-book">
            <BookOpen size={58} strokeWidth={1.4} />
          </div>
        </div>
      </section>

      <div className="section-heading">
        <h2>Tiến bộ</h2>
      </div>

      <section className="home-grid">
        <Link className="feature-card practice-feature" href="/reflex">
          <div className="feature-icon feature-icon-teal">
            <Mic size={22} aria-hidden="true" />
          </div>
          <span className="card-overline">Luyện</span>
          <h3>{data ? `${data.completedCount} / ${data.total}` : "—"}</h3>
          <span className="card-link">
            Bắt đầu <ArrowRight size={15} aria-hidden="true" />
          </span>
        </Link>

        <Link className="feature-card progress-feature" href="/progress">
          <div className="feature-icon feature-icon-peach">
            <Sparkles size={21} aria-hidden="true" />
          </div>
          <span className="card-overline">Tiến bộ</span>
          <h3>{data ? `${data.completedCount} / ${data.total}` : "—"}</h3>
          <p>
            {data
              ? `${data.plan.phaseId} · ${data.plan.layer} · ${data.plan.dailyMinutes} phút`
              : ""}
          </p>
          <span className="empty-status">Nói được là thắng.</span>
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
