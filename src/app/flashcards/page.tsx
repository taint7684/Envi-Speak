import { StudyDeck } from "@/components/study-deck";

export default function FlashcardsPage() {
  return <div className="page-stack flashcards-page">
    <section className="welcome-row">
      <div>
        <h1>Cụm từ phản xạ</h1>
        <p>Học, ôn và nói bật ra 1.000 mẫu câu giao tiếp thông dụng.</p>
      </div>
    </section>
    <StudyDeck mode="conversation" />
  </div>;
}
