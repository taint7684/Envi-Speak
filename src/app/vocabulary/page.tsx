import { VocabularyExercise } from "@/components/vocab-exercise";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function VocabularyPage() {
  return (
    <PracticeLayout title="Từ vựng" left={<VocabularyExercise />} right={null} />
  );
}
