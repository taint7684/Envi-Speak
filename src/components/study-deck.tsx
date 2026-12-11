"use client";

import { BookOpen, Layers, ListChecks, Mic, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";
import glosses from "../../data/generated_phrase_glosses.json";
import { appendReviewEvent, getLocalDb, getLocalSentences, getLocalVocabulary } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import type { Rating } from "@/lib/replay";
import { getReviewProgress } from "@/lib/reviews";
import { isSourceSentence } from "@/lib/content";
import { appendWordStatus } from "@/lib/word-status";
import { PhraseMilestoneTest } from "@/components/phrase-milestone-test";
import {
  DEFAULT_DAILY_NEW_PHRASES,
  getNewPhrasesLearnedToday,
  getNextPhraseMilestone,
  parsePhraseMilestoneResult,
  type PhraseCandidate,
  type PhraseMilestoneResult,
} from "@/lib/phrase-mastery";

type Flashcard = PhraseCandidate & {
  ipa?: string; part_of_speech?: string; example_en?: string; example_vi?: string; cue_en?: string; def_en?: string;
};
type DeckMode = "conversation" | "ngsl";
const ratings = [["Chưa biết", 1], ["Biết", 3]] as const;

function outsideControlClick(event: MouseEvent<HTMLElement>, flip: () => void) {
  const target = event.target;
  if (target instanceof Element && target.closest("button, a, audio, input")) return;
  flip();
}

function inferGrammarFocus(card: Flashcard) {
  const text = `${card.example_en || ""} ${card.en}`.toLocaleLowerCase("en");
  if (/\b(if|unless)\b/.test(text)) return "Conditionals · Điều kiện";
  if (/\b(although|even though|whereas|so that|as a result)\b/.test(text)) return "Connectors · Liên kết";
  if (/\b(who|where|that|which)\b/.test(text)) return "Relative Clauses · Mệnh đề quan hệ";
  if (/\b(will|won't|shall)\b/.test(text)) return "Future Simple · Will";
  if (/\b(am|is|are)\s+going to\b/.test(text)) return "Be going to · Kế hoạch";
  if (/\b(have|has)\b.*\b(been|[a-z]+ed|done|made|seen|sent|taken|written)\b/.test(text)) return "Present Perfect · Hiện tại hoàn thành";
  if (/\b(am|is|are)\s+\w+ing\b/.test(text)) return "Present Continuous · Hiện tại tiếp diễn";
  if (/\b(was|were)\b|\b\d+\s+(ago|year|years|month|months)\b/.test(text)) return "Past Simple · Quá khứ đơn";
  if (/\b(am|is|are|was|were|be)\b.{0,30}\b(done|fixed|made|sent|checked|copied|shared|saved|written|reviewed)\b/.test(text)) return "Passive Voice · Câu bị động";
  if (/\b(said|told)\b/.test(text)) return "Hedging & Reported Ideas";
  return "Present Simple · Hiện tại đơn";
}

function VocabularyCard({ card, initiallyBack, rememberFlip, rate }: {
  card: Flashcard;
  initiallyBack: boolean;
  rememberFlip: (back: boolean) => Promise<void>;
  rate: (rating: Rating) => Promise<void>;
}) {
  const speech = useSpeechMetrics(`vocab:${card.id}`);
  const [back, setBack] = useState(initiallyBack);
  const [spoken, setSpoken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  const listening = speech.status === "listening";
  const busy = speech.status === "requesting" || speech.status === "processing";

  async function flip() {
    setBack(!back);
    await rememberFlip(!back).catch(() => setNotice("Chưa lưu được mặt thẻ."));
  }

  function listen() {
    if (typeof SpeechSynthesisUtterance === "undefined" || !window.speechSynthesis) {
      setNotice("Trình duyệt chưa phát được từ mẫu.");
      return;
    }
    setNotice("");
    const audio = new SpeechSynthesisUtterance(card.en);
    audio.lang = "en-US";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(audio);
  }

  function useMic() {
    if (listening) { speech.stop(); return; }
    setNotice("");
    window.speechSynthesis?.cancel();
    void speech.start(null);
  }

  async function submit(rating: Rating) {
    if (lock.current) return;
    lock.current = true;
    setSaving(true);
    try {
      window.speechSynthesis?.cancel();
      await rate(rating);
      await appendWordStatus("produced", { word: card.en });
    } catch {
      lock.current = false;
      setSaving(false);
      setNotice("Bạn có thể thử lưu lại.");
    }
  }

  return <div className="page-stack">
    <section className="sentence-card flashcard" aria-label={back ? "Mặt sau" : "Mặt trước"}
      onClick={(event) => outsideControlClick(event, () => void flip())}>
      {back ? <>
        <h2 lang="vi">{card.vi_hint}</h2>
        <p>Từ loại: {card.part_of_speech || "Chưa có dữ liệu"}</p>
        {card.def_en ? <p><strong>Định nghĩa (Anh):</strong> {card.def_en}</p> : null}
        {card.example_en ? <div className="flashcard-example">
          <p lang="en">{card.example_en}</p>
          {card.example_vi && <p lang="vi">{card.example_vi}</p>}
        </div> : <p>Chưa có câu ví dụ.</p>}
        <p className="flashcard-grammar"><strong>Chủ điểm ngữ pháp:</strong> {inferGrammarFocus(card)}</p>
      </> : <>
        <h2 lang="en">{card.en}</h2>
        <p className="flashcard-ipa">{card.ipa || "Chưa có phiên âm"}</p>
        <button type="button" className="button button-outline" onClick={listen}>
          <Volume2 size={18} aria-hidden="true" /> Nghe phát âm
        </button>
        <div className="flashcard-actions" style={{ marginTop: "10px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="button button-outline" disabled={busy} onClick={useMic}>
            {listening ? <Square size={20} aria-hidden="true" /> : <Mic size={30} aria-hidden="true" />}
            {listening ? " Đang nghe…" : " Nói một câu có từ này"}
          </button>
          <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
            <input type="checkbox" checked={spoken} onChange={() => setSpoken(true)} />
            Tôi đã nói một câu chứa từ này
          </label>
        </div>
        <p role="status">{listening ? "Đang nghe…" : spoken ? "Bạn có thể chấm thẻ." : "Hãy nói một câu có từ này rồi đánh giá."}</p>
        {speech.error && <p>Bạn có thể kiểm tra quyền mic hoặc tiếp tục lật thẻ.</p>}
      </>}
      <button type="button" className="button button-outline" onClick={() => void flip()} disabled={saving}>
        {back ? "Xem từ tiếng Anh" : "Xem nghĩa"}
      </button>
    </section>
    {!spoken && !back ? <p className="card-overline">Hãy nói một câu có từ này trước khi đánh giá.</p> : null}
    <div className="flashcard-ratings" role="group" aria-label="Tự đánh giá">
      <button type="button" className="button button-outline" disabled={saving || (!spoken && !back)} onClick={() => void submit(1)}>Chưa biết</button>
      <button type="button" className="button button-primary" disabled={saving || (!spoken && !back)} onClick={() => void submit(3)}>Đã biết</button>
    </div>
    {notice && <p role="status">{notice}</p>}
  </div>;
}

function Card({ card, alternatives, initiallyBack, rememberFlip, rate }: {
  card: Flashcard;
  alternatives: string[];
  initiallyBack: boolean;
  rememberFlip: (back: boolean) => Promise<unknown>;
  rate: (rating: Rating) => Promise<void>;
}) {
  const speech = useSpeechMetrics(`flashcard:${card.id}`);
  const [back, setBack] = useState(initiallyBack);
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

  function flip(next: boolean) {
    setNotice("");
    setBack(next);
    void rememberFlip(next).catch(() => setNotice("Chưa lưu được mặt thẻ."));
  }

  async function submit(rating: Rating) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await rate(rating);
      await speech.clearDraft();
    } catch {
      savingRef.current = false;
      setSaving(false);
      setNotice("Chưa lưu được lịch ôn. Bạn có thể thử lại.");
    }
  }

  return <section className="sentence-card flashcard" aria-label={back ? "Mặt sau" : "Mặt trước"}
    onClick={(event) => outsideControlClick(event, () => flip(!back))}>
    <span className="card-overline">{back ? "Mặt sau" : "Mặt trước"}</span>
    {back ? <>
      <h2 lang="en">{card.en}</h2>
      {card.ipa && <p className="flashcard-ipa">{card.ipa}</p>}
      <p lang="vi">{card.vi_hint}</p>
      {card.example_en && <div className="flashcard-example">
        <p lang="en">{card.example_en}</p>
        <p lang="vi">{card.example_vi}</p>
      </div>}
      {alternatives.length > 0 && <div>
        <p>Cách nói khác</p>
        <ul lang="en">{alternatives.map((answer) => <li key={answer}>{answer}</li>)}</ul>
      </div>}
      {speech.status === "recorded" && speech.recordingUrl && <audio controls src={speech.recordingUrl} />}
      <div className="flashcard-actions">
        <button className="button button-outline" type="button" onClick={() => {
          speech.reset();
          flip(false);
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
        ? "Đang mở mic…" : card.ipa ? "Nói từ tiếng Anh tương ứng." : "Nói câu tiếng Anh tương ứng."}</p>
      {speech.error && <p>Bạn có thể kiểm tra quyền mic hoặc tiếp tục lật thẻ.</p>}
      <div className="flashcard-actions">
        <button type="button" className="button button-primary" disabled={busy} onClick={() => {
          if (listening) speech.stop();
          flip(true);
        }}>Xem kết quả</button>
        <button type="button" className="button button-outline" disabled={listening || busy} onClick={listen}>
          <Volume2 size={18} aria-hidden="true" /> Nghe Audio
        </button>
      </div>
    </>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

type View = "list" | "cards" | "quiz" | "milestone";
type Filter = "today" | "unknown" | "known" | "all";
type Progress = Awaited<ReturnType<typeof getReviewProgress>>;
const meaningKey = (text: string) => text.normalize("NFC").toLocaleLowerCase("vi").replace(/[.!?…]+$/u, "").trim();
const phrases = glosses as Record<string, string>;

function nextReview(due: Date) {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(due);
}

function makeQueue(
  all: Flashcard[],
  progress: Progress,
  scope: Filter,
  newLimit: number,
  enforceDailyTarget: boolean,
) {
  const now = Date.now();
  if (scope === "all") return all;
  const unknown = new Set(progress.reviews.filter(({ latestRating }) => latestRating < 3).map(({ sentenceId }) => sentenceId));
  if (scope === "known") return all.filter(({ id }) => progress.reviews.some(({ sentenceId, latestRating }) =>
    sentenceId === id && latestRating >= 3));
  if (scope === "unknown") return all.filter(({ id }) => unknown.has(id));
  // Previously studied supplementary cards should not jump ahead of the PDF course.
  const pdfFirst = enforceDailyTarget && all.some((card) => isSourceSentence(card) && !progress.cards.has(card.id));
  const eligible = pdfFirst ? all.filter(isSourceSentence) : all;
  const due = eligible.filter(({ id }) => (progress.cards.get(id)?.due.getTime() ?? Infinity) <= now)
    .sort((a, b) => progress.cards.get(a.id)!.due.getTime() - progress.cards.get(b.id)!.due.getTime());
  const phraseIds = new Set(all.map(({ id }) => id));
  const newToday = getNewPhrasesLearnedToday(
    progress.reviews.filter(({ sentenceId }) => phraseIds.has(sentenceId)),
  );
  const remainingNew = enforceDailyTarget ? Math.max(0, newLimit - newToday) : newLimit;
  return [...due, ...eligible.filter(({ id }) => !progress.cards.has(id)).slice(0, remainingNew)];
}

function quizOptions(card: Flashcard, all: Flashcard[]) {
  const seed = Number(card.id.match(/\d+$/)?.[0] ?? 0);
  const answers = [card.vi_hint];
  const keys = new Set([meaningKey(card.vi_hint)]);
  for (let i = 0; i < all.length && answers.length < 4; i++) {
    const text = all[(seed * 37 + i) % all.length].vi_hint;
    const key = meaningKey(text);
    if (!keys.has(key)) { answers.push(text); keys.add(key); }
  }
  if (answers.length > 1) {
    const index = seed % answers.length;
    [answers[0], answers[index]] = [answers[index], answers[0]];
  }
  return answers;
}

function Quiz({ card, all, onRate, onNext }: {
  card: Flashcard; all: Flashcard[]; onRate: (rating: Rating) => Promise<void>; onNext: () => void;
}) {
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  async function choose(value: string) {
    if (lock.current || answer) return;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      await onRate(value === card.vi_hint ? 2 : 1);
      setAnswer(value);
    } catch {
      setNotice("Bạn có thể thử lưu lại.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return <section className="sentence-card flashcard deck-quiz" aria-label="Câu hỏi trắc nghiệm">
    <p>Chọn nghĩa tiếng Việt</p>
    <h2 lang="en">{card.en}</h2>
    <div className="deck-options">
      {quizOptions(card, all).map((value) => <button type="button" key={value}
        className={answer && value === card.vi_hint ? "button button-primary" : "button button-outline"}
        disabled={busy || Boolean(answer)} onClick={() => void choose(value)}>{value}</button>)}
    </div>
    {answer && <>
      <p role="status">{answer === card.vi_hint
        ? "Bạn chọn đúng nghĩa. Hãy nói thành tiếng ở Flashcard để đánh dấu đã biết."
        : `Cùng nhớ lại: ${card.vi_hint} · Đã thêm vào thẻ chưa biết.`}</p>
      <button type="button" className="button button-primary" onClick={onNext}>Câu tiếp theo</button>
    </>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function StudyDeck({ mode }: { mode: DeckMode }) {
  const preferenceKey = `flashcards:${mode}`;
  const [data, setData] = useState<{
    all: Flashcard[];
    profile: string;
    progress: Progress;
    milestoneResults: PhraseMilestoneResult[];
    flip?: string;
  }>();
  const [view, setView] = useState<View>("cards");
  const [filter, setFilter] = useState<Filter>("today");
  const [listFilter, setListFilter] = useState<Filter>("all");
  const [queue, setQueue] = useState<Flashcard[]>([]);
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [detailId, setDetailId] = useState<string>();
  const [limit, setLimit] = useState(30);
  const [newLimit, setNewLimit] = useState(DEFAULT_DAILY_NEW_PHRASES);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [all, profile] = await Promise.all([
        mode === "ngsl"
          ? getLocalVocabulary().then((rows) => rows.map((row) => ({ ...row, vi_hint: row.vi })))
          : getLocalSentences().then((rows) => rows.flatMap((row) => {
            const vi = row.vi_hint?.trim() || phrases[row.id];
            return vi ? [{ ...row, vi_hint: vi }] : [];
          })),
        getActiveProfileId(),
      ]);
      const [progress, preference, localEvents] = await Promise.all([
        getReviewProgress(profile), getLocalDb().preferences.get([profile, preferenceKey]),
        mode === "conversation"
          ? getLocalDb().events.where("profileId").equals(profile).toArray()
          : Promise.resolve([]),
      ]);
      if (!active) return;
      const unknownIds = new Set(progress.reviews
        .filter(({ latestRating }) => latestRating < 3)
        .map(({ sentenceId }) => sentenceId));
      const hasUnknown = all.some(({ id }) => unknownIds.has(id));
      const resumeUnknown = mode !== "conversation" && hasUnknown;
      const initialFilter: Filter = resumeUnknown ? "unknown" : "today";
      const milestoneResults = localEvents
        .map(parsePhraseMilestoneResult)
        .filter((result): result is PhraseMilestoneResult => result !== null)
        .sort((left, right) => Date.parse(right.completedAt) - Date.parse(left.completedAt));
      setData({
        all,
        profile,
        progress,
        milestoneResults,
        flip: typeof preference?.value === "string" ? preference.value : undefined,
      });
      setView(resumeUnknown ? "list" : "cards");
      setFilter(initialFilter);
      setListFilter(resumeUnknown ? "unknown" : "all");
      setQueue(makeQueue(all, progress, initialFilter, DEFAULT_DAILY_NEW_PHRASES, mode === "conversation"));
    })().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt, mode, preferenceKey]);

  function select(nextView: "cards" | "quiz", nextFilter: Filter) {
    if (!data) return;
    setNotice("");
    setView(nextView);
    setFilter(nextFilter);
    setLimit(30);
    setIndex(0);
    setQueue(makeQueue(data.all, data.progress, nextFilter, newLimit, mode === "conversation"));
  }

  async function saveRating(card: Flashcard, rating: Rating) {
    if (!data) return;
    await appendReviewEvent(data.profile, card.id, rating, preferenceKey);
    const progress = await getReviewProgress(data.profile);
    setData({ ...data, progress, flip: undefined });
    const scheduled = progress.cards.get(card.id);
    if (scheduled) setNotice(`Ôn lại: ${nextReview(scheduled.due)}.`);
  }

  if (failed) return <button type="button" className="button button-outline" onClick={() => {
    setFailed(false);
    setAttempt((value) => value + 1);
  }}>Thử mở lại bộ thẻ</button>;
  if (!data) return <p role="status">Đang mở bộ thẻ…</p>;

  const levels = new Map(data.progress.reviews.map(({ sentenceId, latestRating }) => [sentenceId, latestRating]));
  const unknownCount = data.all.filter(({ id }) => (levels.get(id) ?? 3) < 3).length;
  const knownCount = data.all.filter(({ id }) => (levels.get(id) ?? 0) >= 3).length;
  const phraseIds = new Set(data.all.map(({ id }) => id));
  const phraseReviews = data.progress.reviews.filter(({ sentenceId }) => phraseIds.has(sentenceId));
  const knownIds = new Set(phraseReviews
    .filter(({ latestRating }) => latestRating >= 3)
    .map(({ sentenceId }) => sentenceId));
  const knownPhrases = mode === "conversation"
    ? data.all.filter(({ id }) => knownIds.has(id))
    : [];
  const passedMilestones = new Set(
    data.milestoneResults.filter(({ passed }) => passed).map(({ milestone }) => milestone),
  );
  const nextMilestone = mode === "conversation"
    ? getNextPhraseMilestone(knownCount, passedMilestones)
    : null;
  const newLearnedToday = mode === "conversation"
    ? getNewPhrasesLearnedToday(phraseReviews)
    : 0;
  const unseenPhraseCount = mode === "conversation"
    ? data.all.filter(({ id }) => !data.progress.cards.has(id)).length
    : 0;
  const newPhrasesRemaining = Math.min(unseenPhraseCount, Math.max(0, newLimit - newLearnedToday));
  const card = queue[index];
  const ActiveCard = mode === "ngsl" ? VocabularyCard : Card;
  const query = search.trim().toLocaleLowerCase("vi");
  const visible = makeQueue(data.all, data.progress, listFilter, newLimit, mode === "conversation")
    .filter(({ en, vi_hint }) => `${en} ${vi_hint}`.toLocaleLowerCase("vi").includes(query));

  return <div className={`page-stack deck-workspace${mode === "ngsl" ? " vocabulary-deck" : ""}`}>
    <div className="deck-views" role="group" aria-label="Cách học">
      {([["list", "Danh sách", BookOpen], ["cards", "Flashcard", Layers], ["quiz", "Trắc nghiệm", ListChecks]] as const)
        .map(([value, label, Icon]) => <button key={value} type="button" aria-pressed={view === value}
          className={view === value ? "button button-primary" : "button button-outline"}
          onClick={() => {
            if (value === "list") { setView("list"); setLimit(30); }
            else if (view !== value) select(value, filter);
          }}><Icon size={20} aria-hidden="true" />{label}</button>)}
      {mode === "conversation" && (
        <button
          type="button"
          aria-label="Kiểm tra mốc"
          aria-pressed={view === "milestone"}
          className={view === "milestone" ? "button button-primary" : "button button-outline"}
          onClick={() => {
            setNotice("");
            setView("milestone");
          }}
        >
          <Mic size={20} aria-hidden="true" />
          Kiểm tra mốc
          {nextMilestone !== null && knownCount >= nextMilestone && <span className="milestone-badge">Đến mốc</span>}
        </button>
      )}
    </div>
    <section className="sentence-card deck-controls">
      <p>
        {data.all.length} {mode === "ngsl" ? "từ" : "câu"} · {unknownCount} thẻ chưa biết
        {` · ${knownCount} ${mode === "ngsl" ? "từ" : "câu"} đã biết`}
      </p>
      {mode === "conversation" && (
        <p>Hôm nay đã học {newLearnedToday} câu mới · Mặc định 10 câu/ngày, có thể học thêm tùy thời gian.</p>
      )}
      {mode === "conversation" && nextMilestone !== null && knownCount >= nextMilestone && (
        <p role="status">Bạn đã đánh dấu biết {knownCount} câu. Hãy hoàn thành bài kiểm tra mốc {nextMilestone} trước khi tiếp tục mốc kế tiếp.</p>
      )}
      {view !== "milestone" && (
        <div className="sentence-actions" role="group" aria-label="Chọn thẻ">
          {mode === "conversation" && data.all.some(isSourceSentence) && (
            <button type="button" className="button button-outline" onClick={() => select("cards", "all")}>
              Học từ câu đầu PDF
            </button>
          )}
          {([
            ["today", mode === "conversation" ? `Đến hạn + ${newPhrasesRemaining} câu mới` : "Đến hạn + 10 thẻ mới"],
            ["unknown", "Ôn thẻ chưa biết"],
            ["known", mode === "ngsl" ? "Ôn thẻ đã biết" : "Ôn thẻ đã biết"],
            ["all", "Tất cả"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={(view === "list" ? listFilter : filter) === value}
              className="button button-outline"
              onClick={() => {
                if (view === "list") {
                  setListFilter(value);
                  setLimit(30);
                } else if (view === "cards" || view === "quiz") {
                  select(view, value);
                }
              }}
            >
              {label}
            </button>
          ))}
          {unknownCount > 0 && (
            <button
              type="button"
              className="button button-outline"
              aria-pressed={view === "list" && listFilter === "unknown"}
              onClick={() => {
                setNotice("");
                setView("list");
                setListFilter("unknown");
                setLimit(30);
              }}
            >
              <ListChecks size={18} aria-hidden="true" /> Danh sách chưa biết
            </button>
          )}
          {knownCount > 0 && (
            <button
              type="button"
              className="button button-outline"
              aria-pressed={view === "list" && listFilter === "known"}
              onClick={() => {
                setNotice("");
                setView("list");
                setListFilter("known");
                setLimit(30);
              }}
            >
              <ListChecks size={18} aria-hidden="true" /> Danh sách đã biết
            </button>
          )}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
    {view === "milestone" && mode === "conversation" ? (
      <PhraseMilestoneTest
        key={nextMilestone ?? "complete"}
        profileId={data.profile}
        knownCount={knownCount}
        knownPhrases={knownPhrases}
        milestone={nextMilestone}
        results={data.milestoneResults}
        onSaved={(result) => {
          setData((current) => current && {
            ...current,
            milestoneResults: [result, ...current.milestoneResults]
              .sort((left, right) => Date.parse(right.completedAt) - Date.parse(left.completedAt)),
          });
        }}
      />
    ) : view === "list" ? <div className={mode === "ngsl" ? "vocabulary-browser" : undefined}>
      <section className="sentence-card speaking-form">
      <label>Tìm từ hoặc câu <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setLimit(30); }} /></label>
      {visible.length === 0 && <p>Chưa có thẻ phù hợp.</p>}
      <ul className="deck-list">
        {visible.slice(0, limit).map((item) => {
          const { id, en, vi_hint, ipa } = item;
          const due = data.progress.cards.get(id)?.due;
          return <li key={id} data-selected={mode === "ngsl" && (detailId ?? visible[0]?.id) === id}>
            <div><strong lang="en">{en}</strong>{ipa && <small> {ipa}</small>}<p>{vi_hint}</p></div>
            <div>
              <small>{(levels.get(id) ?? 3) < 3 ? "Chưa biết" : due ? "Biết" : "Thẻ mới"}{due ? ` · ${nextReview(due)}` : ""}</small>
              <div className="sentence-actions">
                {mode === "ngsl" && <button type="button" className="button button-outline"
                  aria-pressed={(detailId ?? visible[0]?.id) === id} onClick={() => {
                    setDetailId(id);
                    if (window.matchMedia("(max-width: 1023px)").matches) {
                      requestAnimationFrame(() => document.getElementById("vocabulary-detail")?.scrollIntoView({ block: "start" }));
                    }
                  }}>Xem chi tiết</button>}
                <button className="button button-outline" type="button" onClick={() => {
                  setNotice("");
                  setData({ ...data, flip: undefined });
                  setView("cards");
                  setQueue([item]);
                  setIndex(0);
                }}>Luyện thẻ này</button>
                {(levels.get(id) ?? 0) < 3 ? (
                  <button className="button button-primary" type="button" onClick={() => void saveRating(item, 3)}>
                    Chuyển sang đã biết
                  </button>
                ) : (
                  <button className="button button-outline" type="button" onClick={() => void saveRating(item, 1)}>
                    Chuyển sang chưa biết
                  </button>
                )}
                {mode === "conversation" && (
                  <Link className="button button-outline" href={`/speak/${encodeURIComponent(id)}`}>
                    Luyện sâu 6 bước
                  </Link>
                )}
              </div>
            </div>
          </li>;
        })}
      </ul>
      {visible.length > limit && <button type="button" className="button button-outline" onClick={() => setLimit(limit + 30)}>Xem thêm</button>}
    </section>
      {mode === "ngsl" && visible.length > 0 && (() => {
        const item = visible.slice(0, limit).find(({ id }) => id === detailId) ?? visible[0];
        return <aside id="vocabulary-detail" className="sentence-card vocabulary-detail" data-expanded={Boolean(detailId)}>
          <p className="lesson-kicker">Chi tiết từ</p>
          <h2 lang="en">{item.en}</h2>
          {item.ipa && <p>{item.ipa}{item.part_of_speech && ` · ${item.part_of_speech}`}</p>}
          <p>{item.vi_hint}</p>
          {item.example_en && <p lang="en">{item.example_en}</p>}
          {item.example_vi && <p>{item.example_vi}</p>}
          <button type="button" className="button button-outline" onClick={() => {
            if (!window.speechSynthesis) return;
            const utterance = new SpeechSynthesisUtterance(item.en);
            utterance.lang = "en-US";
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
          }}>Nghe phát âm</button>
        </aside>;
      })()}
    </div> : !card ? <section className="sentence-card">
      <p>{filter === "unknown" ? "Bạn đã ôn hết thẻ chưa biết trong lượt này." : "Bạn đã luyện hết lượt này."}</p>
      {mode === "conversation" && filter === "today" && unseenPhraseCount > 0 ? (
        <button
          type="button"
          className="button button-primary"
          onClick={() => {
            const expandedLimit = Math.max(newLimit, newLearnedToday) + DEFAULT_DAILY_NEW_PHRASES;
            setNewLimit(expandedLimit);
            setQueue(makeQueue(data.all, data.progress, "today", expandedLimit, true));
            setIndex(0);
          }}
        >
          Học thêm 10 câu mới
        </button>
      ) : (
        <button
          type="button"
          className="button button-outline"
          onClick={() => select(view === "quiz" ? "quiz" : "cards", filter)}
        >
          Mở lượt mới
        </button>
      )}
    </section> : <>
      <div className="lesson-progress deck-lesson-progress">
        <strong>Thẻ {index + 1} / {queue.length}</strong>
        <progress value={index + 1} max={queue.length} aria-label="Tiến độ lượt học" />
      </div>
      {view === "quiz" ? <Quiz key={card.id} card={card} all={data.all}
        onRate={(rating) => saveRating(card, rating)} onNext={() => setIndex(index + 1)} /> :
        <ActiveCard key={card.id} card={card} initiallyBack={data.flip === card.id}
          alternatives={mode === "ngsl" ? [] : data.all.filter((candidate) => candidate.id !== card.id
            && meaningKey(candidate.vi_hint) === meaningKey(card.vi_hint)).map(({ en }) => en)}
          rememberFlip={async (back) => {
            const db = getLocalDb();
            if (back) await db.preferences.put({ profileId: data.profile, key: preferenceKey, value: card.id });
            else await db.preferences.delete([data.profile, preferenceKey]);
            setData((old) => old && { ...old, flip: back ? card.id : undefined });
          }}
          rate={async (rating) => { await saveRating(card, rating); setIndex(index + 1); }} />}
    </>}
    {mode === "ngsl" && <p className="deck-credit">300 từ có ví dụ song ngữ. Các nghĩa bổ sung là bản xem trước từ <a href="https://github.com/thichhoc-org/thichhoc-dict">từ điển Anh–Việt thichhoc.com</a> (CC BY-SA 4.0, đã chọn và rút gọn nghĩa). Nguồn gốc gồm WordNet 3.1, CMUdict và Wiktionary.</p>}
  </div>;
}
