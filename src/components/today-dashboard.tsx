"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { getDayPlan, type DayPlan } from "@/lib/curriculum";
import { getLocalDb, getLocalSentences } from "@/lib/db";
import { getActiveProfileId, getLearnerProfile } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";
import { northStar } from "@/lib/north-star";
import { suggestedSpeakingReview, suggestedTaskReview } from "@/lib/b2-speaking";
import { speakingTopics } from "@/lib/speaking-topics";

interface TodayData {
  plan: DayPlan;
  completedCount: number;
  total: number;
  study: ReturnType<typeof northStar>;
  speaking: { href: string; label: string };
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
      const events = await getLocalDb().events.where("profileId").equals(profileId).toArray();
      const study = northStar(events);
      const review = suggestedSpeakingReview(events);
      const taskReview = suggestedTaskReview(events);
      const speaking = review ? {
        href: `/ai-speaking?${new URLSearchParams({ topic: review.topic, level: String(review.level), review: review.id, slot: String(review.slot) })}`,
        label: `Ôn nói · ${speakingTopics.find(({ id }) => id === review.topic)?.title ?? "Chủ đề đã luyện"}`,
      } : taskReview ? {
        href: `/ai-speaking?${new URLSearchParams({ task: taskReview.task, index: String(taskReview.index), scene: String(taskReview.scene), review: taskReview.id, slot: String(taskReview.slot) })}`,
        label: taskReview.task === "workplace" ? "Ôn tình huống BA/IT đã luyện" : "Ôn bài độc thoại đã luyện",
      } : study.dayIndex > 42 ? { href: "/ai-speaking?task=fluency", label: "Luyện phản xạ 10 phút" }
        : study.dayIndex > 14 ? { href: "/ai-speaking?task=workplace", label: "Luyện một tình huống BA/IT" }
        : { href: "/ai-speaking", label: "Luyện nói một chủ đề quen" };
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
          speaking,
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
      {data && <p><Link href={data.speaking.href}>{data.speaking.label}</Link></p>}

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
