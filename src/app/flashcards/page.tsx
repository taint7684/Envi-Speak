import { StudyDeck } from "@/components/study-deck";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function FlashcardsPage() {
  return (
    <PracticeLayout title="Cụm từ phản xạ" left={
      <>
        <section className="welcome-row">
          <div>
            <h1>Cụm từ phản xạ</h1>
            <p>Học, ôn và nói bật ra 1.000 mẫu câu giao tiếp thông dụng.</p>
          </div>
        </section>
        <StudyDeck mode="conversation" />
      </>
    } right={null} />
  );
}
