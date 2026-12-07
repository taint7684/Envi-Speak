import Link from "next/link";

export default function PracticePage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <h1>Luyện</h1>
      </section>

      <section className="mode-grid">
        <article className="mode-card"><h2>Ngữ pháp nói</h2><Link className="button button-outline" href="/spoken-grammar">Xây câu và luyện nói</Link></article>
        <article className="mode-card"><h2>Reading</h2><Link className="button button-outline" href="/reading">Đọc và tóm tắt</Link></article>
        <article className="mode-card"><h2>Shadowing &amp; Retell</h2><Link className="button button-outline" href="/shadowing">Mở bài nhại</Link></article>
        <article className="mode-card"><h2>Picture Talk</h2><Link className="button button-outline" href="/picture-talk">Luyện với ảnh</Link></article>
        <article className="mode-card"><h2>Luyện nói ngắn</h2><Link className="button button-outline" href="/drill">Voice Diary và Sentence Builder</Link></article>
        <article className="mode-card">
          <h2>Luyện thường</h2>
          <p>Cứ nói theo cách của bạn.</p>
          <Link className="button button-primary" href="/flashcards">
            Bắt đầu
          </Link>
        </article>
        <article className="mode-card">
          <h2>Hội thoại</h2>
          <Link className="button button-outline" href="/conversation">Mở hội thoại</Link>
        </article>
      </section>
    </div>
  );
}
