"use client";

import { Mic, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";
import { isSourceSentence, type Sentence } from "@/lib/content";
import { appendReviewEvent, getLocalSentences } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import type { Rating } from "@/lib/replay";
import { getReviewProgress } from "@/lib/reviews";

type Flashcard = Sentence & { vi_hint: string };
const ratings = [["Again", 1], ["Hard", 2], ["Good", 3], ["Easy", 4]] as const;

function Card({ card, alternatives, rate }: {
  card: Flashcard;
  alternatives: string[];
  rate: (rating: Rating) => Promise<void>;
}) {
  const speech = useSpeechMetrics();
  const [back, setBack] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const savingRef = useRef(false);
  const listening = speech.status === "listening";
  const busy = speech.status === "requesting" || speech.status === "processing";

  function listen() {
    if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === "undefined") {
      setNotice("Trình duyệt chưa phát được câu mẫu.");
      return;
    }
    setNotice("");
    window.speechSynthesis.cancel();
    const sample = new SpeechSynthesisUtterance(card.en);
    sample.lang = "en-US";
    sample.onerror = ({ error }) => {
      if (error !== "canceled" && error !== "interrupted") setNotice("Bạn có thể thử nghe lại.");
    };
    window.speechSynthesis.speak(sample);
  }

  function useMic() {
    if (listening) {
      speech.stop();
      return;
    }
    setNotice("");
    window.speechSynthesis?.cancel();
    void speech.start(null);
  }

  async function submit(rating: Rating) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await rate(rating);
    } catch {
      savingRef.current = false;
      setSaving(false);
      setNotice("Chưa lưu được lịch ôn. Bạn có thể thử lại.");
    }
  }

  return <section className="sentence-card flashcard" aria-label={back ? "Mặt sau" : "Mặt trước"}>
    <span className="card-overline">{back ? "Mặt sau" : "Mặt trước"}</span>
    {back ? <>
      <h2 lang="en">{card.en}</h2>
      <p lang="vi">{card.vi_hint}</p>
      {alternatives.length > 0 && <div>
        <p>Cách nói khác</p>
        <ul lang="en">{alternatives.map((answer) => <li key={answer}>{answer}</li>)}</ul>
      </div>}
      {speech.status === "recorded" && speech.recordingUrl && <audio controls src={speech.recordingUrl} />}
      <div className="flashcard-actions">
        <button className="button button-outline" type="button" onClick={() => {
          speech.reset();
          setNotice("");
          setBack(false);
        }} disabled={busy || saving}>Nói lại</button>
        <button className="button button-outline" type="button" onClick={listen}>
          <Volume2 size={18} aria-hidden="true" /> Nghe Audio
        </button>
      </div>
      <div className="flashcard-ratings" aria-label="Tự đánh giá">
        {ratings.map(([label, rating]) => <button key={rating} type="button"
          className={rating === 3 ? "button button-primary" : "button button-outline"}
          disabled={busy || saving} onClick={() => void submit(rating)}>{label}</button>)}
      </div>
    </> : <>
      <h2 lang="vi">{card.vi_hint}</h2>
      <button className="flashcard-mic" type="button" disabled={busy}
        aria-label={listening ? "Dừng ghi" : "Bật mic"} onClick={useMic}>
        {listening ? <Square size={24} aria-hidden="true" /> : <Mic size={30} aria-hidden="true" />}
      </button>
      <p role="status">{listening ? "Đang nghe…" : speech.status === "requesting"
        ? "Đang mở mic…" : "Nói câu tiếng Anh tương ứng."}</p>
      {speech.error && <p>Bạn có thể kiểm tra quyền mic hoặc tiếp tục lật thẻ.</p>}
      <div className="flashcard-actions">
        <button type="button" className="button button-primary" disabled={busy} onClick={() => {
          if (listening) speech.stop();
          setNotice("");
          setBack(true);
        }}>Xem kết quả</button>
        <button type="button" className="button button-outline" disabled={listening || busy} onClick={listen}>
          <Volume2 size={18} aria-hidden="true" /> Nghe Audio
        </button>
      </div>
    </>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

const meaningKey = (meaning: string) => meaning.normalize("NFC").toLocaleLowerCase("vi").trim();

export default function FlashcardsPage() {
  const [deck, setDeck] = useState<{ profileId: string; all: Flashcard[]; queue: Flashcard[] }>();
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [rows, profileId] = await Promise.all([getLocalSentences(), getActiveProfileId()]);
      const { cards } = await getReviewProgress(profileId);
      const all = rows.filter((row): row is Flashcard =>
        isSourceSentence(row) && typeof row.vi_hint === "string" && Boolean(row.vi_hint.trim()));
      const now = Date.now();
      const due = all.flatMap((row) => {
        const card = cards.get(row.id);
        return card && card.due.getTime() <= now ? [{ row, due: card.due.getTime() }] : [];
      });
      due.sort((left, right) => left.due - right.due);
      const queue = [...due.map(({ row }) => row), ...all.filter(({ id }) => !cards.has(id))];
      if (active) setDeck({ profileId, all, queue });
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  const card = deck?.queue[index];
  const retry = () => { setFailed(false); setDeck(undefined); setIndex(0); setAttempt((value) => value + 1); };

  return <div className="page-stack flashcards-page">
    <section className="welcome-row"><h1>Flashcards</h1></section>
    {failed ? <p>Chưa mở được bộ thẻ.</p> : !deck ? <p role="status">Đang mở bộ thẻ…</p> :
      deck.all.length === 0 ? <p>Bộ thẻ PDF có trên bản local khi đủ 10 tệp nguồn.</p> :
      !card ? <p>Đã luyện hết các thẻ đang sẵn sàng. Bạn có thể kiểm tra lại khi đến lịch ôn.</p> :
      <>
        <p>{deck.all.length} thẻ PDF · Còn {deck.queue.length - index} thẻ trong lượt này</p>
        <Card key={card.id} card={card}
          alternatives={deck.all.filter((candidate) => candidate.id !== card.id &&
            meaningKey(candidate.vi_hint) === meaningKey(card.vi_hint)).map(({ en }) => en)}
          rate={async (rating) => {
            await appendReviewEvent(deck.profileId, card.id, rating);
            setIndex((value) => value + 1);
          }} />
      </>}
    {(failed || (deck && !card)) &&
      <button type="button" className="button button-outline" onClick={retry}>Kiểm tra lại</button>}
  </div>;
}
