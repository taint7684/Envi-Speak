import { mockSentences } from "@/lib/content";
import { SentenceCard } from "@/components/sentence-card";

export default function ReflexPage() {
  return (
    <div className="page-stack reflex-page">
      <section className="welcome-row">
        <h1>Hôm nay</h1>
      </section>
      <section className="sentence-list" aria-label="Reflex">
        {mockSentences.map((sentence) => (
          <SentenceCard key={sentence.id} sentence={sentence} />
        ))}
      </section>
    </div>
  );
}
