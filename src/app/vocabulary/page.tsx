import { StudyDeck } from "@/components/study-deck";

export default function VocabularyPage() {
  return <div className="page-stack flashcards-page">
    <section className="welcome-row"><h1>Từ vựng</h1></section>
    <StudyDeck mode="ngsl" />
  </div>;
}
