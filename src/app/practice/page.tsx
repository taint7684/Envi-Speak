import Link from "next/link";

export default function PracticePage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <h1>Luyện</h1>
      </section>

      <section className="mode-grid">
        <article className="mode-card"><h2>Luyện nói ngắn</h2><Link className="button button-outline" href="/drill">Voice Diary và Sentence Builder</Link></article>
        <article className="mode-card">
          <h2>Luyện thường</h2>
          <p>Cứ nói theo cách của bạn.</p>
          <Link className="button button-primary" href="/reflex">
            Bắt đầu
          </Link>
        </article>
        <article className="mode-card mode-card-disabled">
          <h2>Luyện với AI</h2>
          <button className="button button-outline" type="button" disabled>
            Luyện với AI
          </button>
        </article>
      </section>
    </div>
  );
}
