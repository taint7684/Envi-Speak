import Link from "next/link";
import { StudyDeck } from "@/components/study-deck";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function VocabularyPage() {
  return (
    <PracticeLayout title="Từ vựng" left={
      <div className="page-stack">
        <nav className="learning-nav" aria-label="Chủ đề từ vựng">
          <Link className="vocab-short-link" href="/vocabulary" aria-current="page">Tất cả</Link>
          <Link className="vocab-short-link" href="/vocabulary">Giao tiếp</Link>
          <Link className="vocab-short-link" href="/vocabulary">Du lịch</Link>
          <Link className="vocab-short-link" href="/vocabulary">Làm việc</Link>
          <Link className="vocab-short-link" href="/vocabulary">Gia đình</Link>
          <Link className="vocab-short-link" href="/vocabulary">Sức khỏe</Link>
          <Link className="vocab-short-link" href="/vocabulary">Mua sắm</Link>
          <Link className="vocab-short-link" href="/vocabulary">Cứu họa</Link>
          <Link className="vocab-short-link" href="/vocabulary">Tâm sự</Link>
        </nav>
        <StudyDeck mode="ngsl" />
      </div>
    } right={null} />
  );
}
