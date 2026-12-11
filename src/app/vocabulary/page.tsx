import { StudyDeck } from "@/components/study-deck";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function VocabularyPage() {
  return (
    <PracticeLayout title="Từ vựng" subtitle="Tìm từ, xem ví dụ và luyện theo lịch ôn của bạn." className="vocabulary-workspace lesson-workspace" left={<StudyDeck mode="ngsl" />} right={null} />
  );
}
