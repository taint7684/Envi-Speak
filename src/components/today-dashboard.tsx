"use client";

import Link from "next/link";
import { ArrowRight, Mic, Play, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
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

  if (loadFailed) {
    return (
      <div className="page-stack today-page">
        <section className="welcome-row">
          <h1>Hôm nay</h1>
        </section>
        <Card className="today-empty-card">
          <CardHeader>
            <CardTitle>Bộ câu chưa sẵn sàng</CardTitle>
            <CardDescription>Vui lòng đợi trong giây lát, hệ thống đang chuẩn bị bài hôm nay.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => { window.location.reload(); }}>Thử lại</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page-stack today-page">
        <section className="welcome-row">
          <h1>Hôm nay</h1>
        </section>
        <p role="status">Đang mở bài hôm nay…</p>
      </div>
    );
  }

  const progressPct = data.total > 0 ? Math.round((data.completedCount / data.total) * 100) : 0;

  return (
    <div className="layout-wide page-stack today-page">
      <section className="welcome-row">
        <h1>Hôm nay</h1>
        <p className="lede">Một việc chính hôm nay: {data.speaking.label.toLowerCase()}. Bắt đầu ngay, không cần chuẩn bị nhiều.</p>
      </section>

      <div className="today-progress-card">
        <div className="today-progress-header">
          <span className="today-progress-label">Tiến bộ hôm nay</span>
          <span className="today-progress-value">{data.completedCount} / {data.total} câu</span>
        </div>
        <Progress value={progressPct} aria-label="Tiến độ hôm nay" />
        <p className="today-progress-hint">{Math.round(data.study.todaySeconds / 60)} phút nói hôm nay · mục tiêu {data.plan.dailyMinutes} phút</p>
      </div>

      <Card className="today-start-card">
        <CardHeader>
          <CardTitle>{data.plan.topicTitle ?? "Cùng luyện nói"}</CardTitle>
          <CardDescription>{data.plan.chunk ?? "Cứ nói theo cách của bạn."}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href={data.speaking.href} className="today-start-link">
            <Button className="today-start-button" size="lg">
              Bắt đầu
              <ArrowRight size={22} aria-hidden="true" />
            </Button>
          </Link>
        </CardContent>
      </Card>

      <div className="today-hint">
        <Badge variant="secondary">Gợi ý: {data.speaking.label}</Badge>
      </div>
    </div>
  );
}
