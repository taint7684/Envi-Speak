import { StudyDeck } from "@/components/study-deck";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function FlashcardsPage() {
  return (
    <PracticeLayout title="Cụm từ phản xạ" subtitle="Học, ôn và nói bật ra các câu giao tiếp thông dụng."
      left={<StudyDeck mode="conversation" />} right={null} />
  );
}
