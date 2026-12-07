"use client";

import { useRef, useState } from "react";
import { appendEvent } from "@/lib/db";
import { useSpeechMetrics } from "@/hooks/useSpeechMetrics";
import { transcribeLocally } from "@/lib/local-transcription";
import {
  matchesSpokenPhrase,
  parsePhraseMilestoneResult,
  pickRandomKnownPhrases,
  PHRASE_MILESTONE_PASS_SCORE,
  PHRASE_MILESTONE_TEST_SIZE,
  type PhraseCandidate,
  type PhraseMilestoneResult,
} from "@/lib/phrase-mastery";

interface AcceptedPhrase {
  firstTryCorrect: boolean;
  firstOnsetMs: number | null;
}

function MilestoneQuestion({
  phrase,
  position,
  onAccept,
}: {
  phrase: PhraseCandidate;
  position: number;
  onAccept: (answer: AcceptedPhrase) => Promise<void>;
}) {
  const speech = useSpeechMetrics();
  const checkingRef = useRef(false);
  const acceptingRef = useRef(false);
  const [checking, setChecking] = useState(false);
  const [firstTryCorrect, setFirstTryCorrect] = useState<boolean | null>(null);
  const [firstOnsetMs, setFirstOnsetMs] = useState<number | null>(null);
  const [transcript, setTranscript] = useState("");
  const [feedback, setFeedback] = useState<"ready" | "matched" | "mismatch" | "unavailable">("ready");
  const [notice, setNotice] = useState("");
  const [accepting, setAccepting] = useState(false);

  async function checkAnswer() {
    if (!speech.recordingBlob || checkingRef.current) return;
    checkingRef.current = true;
    setChecking(true);
    setNotice("");

    try {
      const recognized = await transcribeLocally(
        speech.recordingBlob,
        new AbortController().signal,
      );
      if (!recognized.trim()) {
        setFeedback("unavailable");
        return;
      }

      const correct = matchesSpokenPhrase(phrase.en, recognized);
      setTranscript(recognized);
      setFeedback(correct ? "matched" : "mismatch");
      if (firstTryCorrect === null) {
        setFirstTryCorrect(correct);
        setFirstOnsetMs(speech.onsetLatencyMs);
      }
    } catch (caught) {
      setNotice(
        caught instanceof Error
          ? `Không thể kiểm tra bản ghi: ${caught.message}`
          : "Không thể kiểm tra bản ghi. Hãy thử lại.",
      );
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }

  async function continueAfterMatch() {
    if (acceptingRef.current || feedback !== "matched") return;
    acceptingRef.current = true;
    setAccepting(true);
    try {
      await onAccept({
        firstTryCorrect: firstTryCorrect ?? true,
        firstOnsetMs,
      });
    } catch (caught) {
      acceptingRef.current = false;
      setAccepting(false);
      setNotice(
        caught instanceof Error
          ? `Chưa lưu được kết quả: ${caught.message}`
          : "Chưa lưu được kết quả. Hãy thử lại.",
      );
    }
  }

  const listening = speech.status === "listening";
  const busy = checking || accepting || speech.status === "requesting" || speech.status === "processing";

  return (
    <section className="sentence-card milestone-question">
      <p className="card-overline">Câu {position} / {PHRASE_MILESTONE_TEST_SIZE}</p>
      <h2 lang="vi">{phrase.vi_hint}</h2>
      {listening ? (
        <button
          className="button button-primary large-mic"
          type="button"
          onClick={speech.stop}
        >
          Dừng ghi
        </button>
      ) : (
        <button
          className="button button-primary large-mic"
          type="button"
          disabled={busy || speech.status === "recorded"}
          onClick={() => {
            setNotice("");
            void speech.start(null);
          }}
        >
          {speech.status === "requesting" ? "Đang mở mic…" : "Bắt đầu nói"}
        </button>
      )}
      {speech.status === "error" && (
        <p role="status">Chưa ghi được câu nói. Kiểm tra quyền mic rồi thử lại.</p>
      )}
      {speech.status === "recorded" && speech.recordingUrl && (
        <audio controls src={speech.recordingUrl} aria-label="Nghe lại câu trả lời" />
      )}
      {speech.status === "recorded" && feedback === "ready" && (
        <button
          className="button button-outline"
          type="button"
          disabled={busy}
          onClick={() => void checkAnswer()}
        >
          {checking ? "Đang kiểm tra trên thiết bị…" : "Kiểm tra câu nói"}
        </button>
      )}
      {feedback === "matched" && (
        <div className="milestone-feedback is-correct">
          <p>Nhận dạng khớp câu mẫu: <span lang="en">{transcript}</span></p>
          <button
            className="button button-primary"
            type="button"
            disabled={busy}
            onClick={() => void continueAfterMatch()}
          >
            Câu tiếp theo
          </button>
        </div>
      )}
      {feedback === "mismatch" && (
        <div className="milestone-feedback">
          <p>Bản nhận dạng: <span lang="en">{transcript}</span></p>
          <p>Câu mẫu: <strong lang="en">{phrase.en}</strong></p>
          <button
            className="button button-outline"
            type="button"
            onClick={() => {
              speech.reset();
              setFeedback("ready");
              setTranscript("");
              setNotice("");
            }}
          >
            Nói lại câu này
          </button>
        </div>
      )}
      {feedback === "unavailable" && (
        <div className="milestone-feedback" role="status">
          <p>
            Không nhận được bản chép ngoại tuyến. Hãy kiểm tra tiếng ồn và thử lại;
            trình duyệt cần hỗ trợ nhận dạng giọng nói trên thiết bị.
          </p>
          <button
            className="button button-outline"
            type="button"
            onClick={() => {
              speech.reset();
              setFeedback("ready");
            }}
          >
            Thử ghi lại
          </button>
        </div>
      )}
      {notice && <p role="alert">{notice}</p>}
    </section>
  );
}

export function PhraseMilestoneTest({
  profileId,
  knownCount,
  knownPhrases,
  milestone,
  results,
  onSaved,
}: {
  profileId: string;
  knownCount: number;
  knownPhrases: PhraseCandidate[];
  milestone: number | null;
  results: PhraseMilestoneResult[];
  onSaved: (result: PhraseMilestoneResult) => void;
}) {
  const [questions, setQuestions] = useState<PhraseCandidate[]>([]);
  const [position, setPosition] = useState(0);
  const [firstTryCorrect, setFirstTryCorrect] = useState(0);
  const [onsets, setOnsets] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const [notice, setNotice] = useState("");

  function startTest() {
    if (milestone === null || knownCount < milestone) return;
    setQuestions(pickRandomKnownPhrases(knownPhrases));
    setPosition(0);
    setFirstTryCorrect(0);
    setOnsets([]);
    setSaving(false);
    setFinished(false);
    setNotice("");
  }

  async function acceptPhrase(answer: AcceptedPhrase) {
    const correctCount = firstTryCorrect + Number(answer.firstTryCorrect);
    const nextOnsets = answer.firstOnsetMs === null
      ? onsets
      : [...onsets, answer.firstOnsetMs];

    if (position + 1 < questions.length) {
      setFirstTryCorrect(correctCount);
      setOnsets(nextOnsets);
      setPosition((value) => value + 1);
      return;
    }
    if (milestone === null) {
      throw new Error("No phrase milestone is ready to test.");
    }

    setSaving(true);
    const passed = correctCount >= PHRASE_MILESTONE_PASS_SCORE;
    const meanOnsetMs = nextOnsets.length
      ? Math.round(nextOnsets.reduce((sum, onset) => sum + onset, 0) / nextOnsets.length)
      : null;

    try {
      const event = await appendEvent(profileId, "phrase_milestone_test", {
        v: 1,
        milestone,
        question_count: PHRASE_MILESTONE_TEST_SIZE,
        question_ids: questions.map(({ id }) => id),
        first_try_correct: correctCount,
        mean_onset_ms: meanOnsetMs,
        passed,
      });
      const result = parsePhraseMilestoneResult(event);
      if (!result) throw new Error("The phrase milestone result was not saved.");
      setFirstTryCorrect(correctCount);
      setOnsets(nextOnsets);
      setQuestions([]);
      onSaved(result);
      setFinished(true);
      setSaving(false);
    } catch (caught) {
      setSaving(false);
      throw caught;
    }
  }

  const latestResult = results[0];
  const ready = milestone !== null && knownCount >= milestone;

  return (
    <div className="page-stack milestone-workspace">
      <section className="sentence-card milestone-panel" aria-label="Kiểm tra mốc cụm từ">
        <h2>{milestone === null ? "Bạn đã kiểm tra đủ 1.000 câu" : `Mốc ${milestone} câu đã biết`}</h2>
        {milestone !== null && (
          <p>
            Đã đánh dấu biết {knownCount} / {milestone} câu
            {!ready && ` · Còn ${milestone - knownCount} câu để mở bài kiểm tra`}
          </p>
        )}
        {milestone !== null && (
          <progress value={Math.min(knownCount, milestone)} max={milestone} aria-label="Tiến độ mốc kiểm tra" />
        )}
        <p>
          Bài kiểm tra lấy ngẫu nhiên 10 câu trong danh sách đã biết. Bạn xem nghĩa tiếng Việt,
          nói câu tiếng Anh và cần nói khớp mẫu trước khi qua câu tiếp theo. Đạt mốc khi đúng
          ngay lần đầu ít nhất {PHRASE_MILESTONE_PASS_SCORE}/10 câu.
        </p>
        <p className="milestone-note">
          Nhận dạng chỉ chạy ngoại tuyến nếu trình duyệt hỗ trợ; bản chép là ước tính câu chữ,
          không chấm phát âm. Bản ghi không được gửi lên máy chủ.
        </p>
        {latestResult && (
          <p role="status">
            Lần gần nhất ở mốc {latestResult.milestone}: {latestResult.firstTryCorrect}/10 lần đầu
            {latestResult.passed ? " · Đã đạt" : " · Chưa đạt"}
            {latestResult.meanOnsetMs !== null && ` · Phản xạ TB ${latestResult.meanOnsetMs} ms (ước tính)`}
          </p>
        )}
        {questions.length > 0 && !finished && (
          <>
            <p>Đang kiểm tra câu {position + 1} / {questions.length}</p>
            <MilestoneQuestion
              key={questions[position].id}
              phrase={questions[position]}
              position={position + 1}
              onAccept={acceptPhrase}
            />
          </>
        )}
        {finished && (
          <p role="status">
            Đã lưu kết quả: {firstTryCorrect}/10 câu đúng ngay lần đầu
            {firstTryCorrect >= PHRASE_MILESTONE_PASS_SCORE ? " · Bạn đã đạt mốc này." : " · Hãy luyện thêm rồi thử bộ câu ngẫu nhiên khác."}
          </p>
        )}
        {notice && <p role="alert">{notice}</p>}
        {milestone !== null && questions.length === 0 && (
          <button
            className="button button-primary"
            type="button"
            disabled={!ready || saving}
            onClick={() => {
              try {
                startTest();
              } catch (caught) {
                setNotice(caught instanceof Error ? caught.message : "Không thể mở bài kiểm tra.");
              }
            }}
          >
            {ready ? (latestResult?.passed ? "Kiểm tra ngẫu nhiên lại" : "Bắt đầu kiểm tra 10 câu") : "Cần đánh dấu biết thêm câu"}
          </button>
        )}
        {saving && <p role="status">Đang lưu kết quả kiểm tra…</p>}
      </section>
    </div>
  );
}
