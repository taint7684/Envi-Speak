"use client";

import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { useEffect, useState } from "react";
import { getLocalDb, getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { getReviewProgress } from "@/lib/reviews";
import { northStar } from "@/lib/north-star";

interface ProgressData {
  completedCount: number;
  sentenceIds: string[];
  averageOnsetLatencyMs: number | null;
  completedIds: string[];
  study: ReturnType<typeof northStar>;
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
      const study = northStar(await getLocalDb().events.where("profileId").equals(profileId).toArray());
      if (active) {
        setData({
          completedCount: sentences.filter((sentence) => progress.completedSentenceIds.includes(sentence.id)).length,
          sentenceIds: sentences.map(({ id }) => id),
          averageOnsetLatencyMs: progress.averageOnsetLatencyMs,
          completedIds: progress.completedSentenceIds,
          study,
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
      {data && <section className="sentence-card">
        <h2>Thời gian nói</h2>
        <dl>
          <dt>Tuần này</dt><dd>{(data.study.weekSeconds / 60).toFixed(1)} phút</dd>
          <dt>Tích lũy</dt><dd>{(data.study.totalSeconds / 3600).toFixed(2)} giờ</dd>
          <dt>Lượt liên tục dài nhất ước tính</dt><dd>{data.study.longest === null ? "—" : `${Math.round(data.study.longest)} giây`}</dd>
          <dt>WPM nói tự do ước tính</dt><dd>{data.study.freeWpm ?? "—"}</dd>
          <dt>Nói với người thật</dt><dd>{data.study.realWorld} lần</dd>
          <dt>Đoạn tiếng Việt ước tính</dt><dd>{data.study.estimatedVietnamese ?? "—"}</dd>
          <dt>Lần mở phao</dt><dd>{data.study.lifelines} · Tuần này {data.study.thisWeekLifelines} · Tuần trước {data.study.lastWeekLifelines}</dd>
          <dt>Phao mỗi 10 phút nói tuần này</dt><dd>{data.study.weekLifelinesPerTenMinutes ?? "—"}</dd>
          <dt>Lần dừng trên 3 giây trong lượt đã đo tuần này</dt><dd>{data.study.weekPauseCount ?? "—"}</dd>
          <dt>XP</dt><dd>{data.study.xp}</dd>
        </dl>
        {data.study.latency.length > 0 && <ul>{data.study.latency.map(({ layer, ms }) =>
          <li key={layer}>Onset {layer}: {ms} ms</li>)}</ul>}
        <Link className="button button-outline" href="/milestones">Mirror, Real-World và đánh giá</Link>
      </section>}
      <details className="sentence-card">
        <summary>Mục tiêu luyện nói B2 trong app</summary>
        <ul>
          <li>Nói liền mạch 2–3 phút về đề tài quen, có ý kiến, lý do và ví dụ.</li>
          <li>Trò chuyện 15–20 phút với người thật. Tập xin nhắc lại, xác nhận, hỏi nghĩa và nói vòng.</li>
          <li>Cập nhật tiến độ, hỏi sâu yêu cầu, chốt ý khách hàng, bất đồng lịch sự và giải thích luồng hệ thống cùng rủi ro.</li>
          <li>Bắt đầu nói trong 2 giây với câu quen. Trong 10 phút, tối đa 2 lần dừng trên 3 giây và 0 từ tiếng Việt.</li>
          <li>Phát âm rõ âm cuối và trọng âm từ để người nghe nắm đúng ý ngay lần đầu.</li>
        </ul>
        <p>Dùng các mốc này để tự theo dõi bài luyện. Chứng chỉ B2 cần đánh giá riêng.</p>
      </details>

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
