import { StudyDeck } from "@/components/study-deck";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function FlashcardsPage() {
  return (
    <PracticeLayout title="Cụm từ phản xạ" subtitle="Nhìn câu tiếng Việt và nói câu tiếng Anh tương ứng." className="reflex-workspace lesson-workspace flashcards-page"
      left={<StudyDeck mode="conversation" />} right={null} />
  );
}
