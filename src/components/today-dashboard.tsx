"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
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
  const [loadFailed, setLoadFailed] = useState(false);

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
        setLoadFailed(true);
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
          <h2>{data?.plan.topicTitle ?? "Cùng luyện nói"}</h2>
          <p>Cứ nói theo cách của bạn.</p>
          <Link className="button button-light today-start" href="/flashcards">
            Bắt đầu
            <ArrowRight size={22} aria-hidden="true" />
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

      {data && <section className="home-grid">
        <Link className="feature-card progress-feature" href="/progress">
          <div className="feature-icon feature-icon-peach">
            <Sparkles size={21} aria-hidden="true" />
          </div>
          <span className="card-overline">Tiến bộ</span>
          <h3>{data.completedCount} / {data.total} câu đã luyện</h3>
          <p>{Math.round(data.study.todaySeconds / 60)} phút nói hôm nay</p>
          <span className="card-link">Xem tiến bộ <ArrowRight size={15} aria-hidden="true" /></span>
        </Link>
      </section>}

      {loadFailed && (
        <p role="status">Tiến độ sẽ hiện khi bộ câu sẵn sàng.</p>
      )}
    </div>
  );
}
