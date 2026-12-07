"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createStudyPlan, type StudyPlan } from "@/lib/study-plan";

const studyHoursStorageKey = "envi-speak:study-plan-hours";

function loadSavedHours() {
  if (typeof window === "undefined") return "1";
  const saved = window.localStorage.getItem(studyHoursStorageKey);
  if (!saved) return "1";
  const value = Number(saved);
  return Number.isFinite(value) && value >= 0.25 && value <= 8 ? String(value) : "1";
}

function formatClock(minutes: number) {
  const hours = Math.floor(minutes / 60).toString().padStart(2, "0");
  const remainder = (minutes % 60).toString().padStart(2, "0");
  return `${hours}:${remainder}`;
}

function formatHours(minutes: number) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(minutes / 60);
}

function PlanTimeline({ plan }: { plan: StudyPlan }) {
  return (
    <section className="study-plan-result" aria-label="Lịch học tham khảo">
      <header className="study-plan-summary">
        <div>
          <p className="eyebrow">GỢI Ý TRONG MỘT NGÀY</p>
          <h2>{formatHours(plan.totalMinutes)} giờ học</h2>
        </div>
        <p>
          {plan.focusMinutes} phút luyện tập
          {plan.breakMinutes ? ` · ${plan.breakMinutes} phút nghỉ` : ""}
        </p>
      </header>
      <ol className="study-plan-timeline">
        {plan.blocks.map((block) => (
          <li
            className={`study-plan-block${block.kind === "break" ? " is-break" : ""}`}
            key={`${block.startMinute}-${block.endMinute}-${block.title}`}
          >
            <div className="study-plan-time">
              {formatClock(block.startMinute)}–{formatClock(block.endMinute)}
              <span>{block.durationMinutes} phút</span>
            </div>
            <div className="study-plan-copy">
              <h3>{block.title}</h3>
              <p>{block.details}</p>
              {block.links.length > 0 && (
                <div className="study-plan-links">
                  {block.links.map((link) => (
                    <Link href={link.href} key={link.href}>{link.label}</Link>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function StudyPlanBuilder() {
  const [hours, setHours] = useState(loadSavedHours);
  const [plan, setPlan] = useState(() => createStudyPlan(Number(loadSavedHours()) * 60));
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(hours);
    const minutes = value * 60;

    if (!Number.isFinite(value) || value < 0.25 || value > 8 || minutes % 15 !== 0) {
      setError("Nhập từ 0,25 đến 8 giờ, theo nấc 15 phút.");
      return;
    }

    window.localStorage.setItem(studyHoursStorageKey, String(value));
    setPlan(createStudyPlan(minutes));
    setError("");
  }

  return (
    <div className="page-stack study-plan-page">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">KẾ HOẠCH HỌC LINH HOẠT</p>
          <h1>Tham khảo cách học</h1>
          <p className="lede">Nhập thời gian bạn có mỗi ngày để nhận lịch luyện tập từ các chức năng trong EnVi Speak.</p>
          <p className="study-plan-principles">
            Dành cho mức cuối A2–đầu B1: nói câu ngắn trước, bắt đầu trong vài giây, không dịch cả câu hay viết kịch bản.
            Nghe và nhại chỉ để chuẩn bị nói; chọn tình huống đời sống hoặc IT/BA.
          </p>
        </div>
      </section>

      <section className="sentence-card study-plan-input">
        <form onSubmit={submit}>
          <label htmlFor="study-hours">Thời gian học mỗi ngày (giờ)</label>
          <div className="study-plan-form-row">
            <input
              id="study-hours"
              type="number"
              min="0.25"
              max="8"
              step="0.25"
              required
              value={hours}
              aria-describedby="study-hours-help"
              aria-invalid={Boolean(error)}
              onChange={(event) => {
                setHours(event.target.value);
                setError("");
              }}
            />
            <button type="submit" className="button button-primary">Tạo lịch tham khảo</button>
          </div>
          <p id="study-hours-help">Nhập từ 15 phút đến 8 giờ. Thời gian nghỉ ngắn được tính trong tổng thời lượng.</p>
          {error && <p className="study-plan-error" role="alert">{error}</p>}
        </form>
      </section>

      <PlanTimeline plan={plan} />
      <p className="study-plan-note">
        Đây là lịch gợi ý để tham khảo, không cần học liên tục. Nếu mệt, giảm thời lượng hoặc nghỉ thêm;
        ưu tiên nói thành tiếng và sửa một điểm cụ thể mỗi lượt. Không có bài đọc hay bài viết trong lịch này.
      </p>
    </div>
  );
}
