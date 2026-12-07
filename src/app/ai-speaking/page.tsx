"use client";

import { useEffect, useRef, useState } from "react";
import { cloudChanged, saveAccountPreference, saveNotebookItems } from "@/lib/account-data";
import { Volume2 } from "lucide-react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { connectionLost } from "@/components/connection-gate";
import { askAi, transcribeWithAi } from "@/lib/ai-client";
import { appendEvent, getLocalDb, type NotebookItem } from "@/lib/db";
import { transcribeLocally } from "@/lib/local-transcription";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { speakingLevels, speakingTopics } from "@/lib/speaking-topics";
import { parseSpeakingFeedback, type SpeakingFeedback } from "@/lib/speaking-feedback";
import { createUuid } from "@/lib/db";

type Question = { question: string; vi: string; model: string; chunk: string };

const levelNames = ["basic", "intermediate", "advanced"] as const;

export default function SpeakingPage() {
  const [topicIndex, setTopicIndex] = useState(0);
  const [level, setLevel] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [mode, setMode] = useState<"normal" | "ai">("normal");
  const [questions, setQuestions] = useState<Question[]>([...speakingTopics[0].levels[0]]);
  const [transcript, setTranscript] = useState("");
  const [originalTranscript, setOriginalTranscript] = useState("");
  const [liveTranscript, setLiveTranscript] = useState("");
  const [status, setStatus] = useState("");
  const [recordingStatus, setRecordingStatus] = useState<"idle" | "recording" | "processing" | "recorded">("idle");
  const [feedback, setFeedback] = useState<SpeakingFeedback | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [sessionAnswers, setSessionAnswers] = useState<{ transcript: string; feedback?: SpeakingFeedback }[]>([]);
  const [summary, setSummary] = useState(false);
  const [notebookStatus, setNotebookStatus] = useState("");
  const [selectedNotebook, setSelectedNotebook] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const [noteDirty, setNoteDirty] = useState(false);
  const noteDirtyRef = useRef(false);
  const [sttFallback, setSttFallback] = useState("");
  const [browserSttAvailable] = useState(() => {
    if (typeof window === "undefined") return true;
    const browser = window as Window & {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(browser.SpeechRecognition || browser.webkitSpeechRecognition);
  });
  const controller = useRef<AbortController | null>(null);
  const pickedSettings = useRef(false);
  const topic = speakingTopics[topicIndex];
  const item = questions[questionIndex];

  useEffect(() => {
    void getActiveProfileId().then(setProfileId).catch(() => {});
  }, []);

  useEffect(() => {
    if (!profileId) return;
    let active = true;
    const load = () => void getLocalDb().preferences.bulkGet([[profileId, "speaking-level"], [profileId, "speaking-mode"]])
      .then(([storedLevel, storedMode]) => {
        if (!active || pickedSettings.current) return;
        const value = storedLevel?.value;
        if (value === 0 || value === 1 || value === 2) {
          setLevel(value);
          setQuestions([...speakingTopics[topicIndex].levels[value]]);
          setQuestionIndex(0);
        }
        if (storedMode?.value === "ai" || storedMode?.value === "normal") setMode(storedMode.value);
      }).catch(() => {});
    load();
    window.addEventListener(cloudChanged, load);
    return () => { active = false; window.removeEventListener(cloudChanged, load); };
  }, [profileId, topicIndex]);

  function choosePracticeMode(value: "normal" | "ai") {
    pickedSettings.current = true;
    setMode(value);
    if (profileId) void saveAccountPreference(profileId, "speaking-mode", value).catch(() => {});
  }

  useEffect(() => {
    if (!profileId || noteDirty) return;
    const key = `speaking-note:${topic.id}:${level}:${questionIndex}`;
    void getLocalDb().preferences.get([profileId, key]).then((stored) => {
      if (noteDirtyRef.current) return;
      const value = stored?.value as { note?: string } | undefined;
      setNote(value?.note ?? "");
    }).catch(() => {});
  }, [profileId, topic.id, level, questionIndex, noteDirty]);

  useEffect(() => {
    const fallback = () => setMode("normal");
    window.addEventListener(connectionLost, fallback);
    return () => window.removeEventListener(connectionLost, fallback);
  }, []);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, button")) return;
      if (event.code === "Space") {
        event.preventDefault();
        const mic = document.querySelector<HTMLButtonElement>(".ai-speaking-recording .large-mic");
        mic?.click();
      }
      if (event.key.toLocaleLowerCase() === "r") {
        window.speechSynthesis?.cancel();
        if (transcript.trim()) {
          const utterance = new SpeechSynthesisUtterance(transcript);
          utterance.lang = "en-US";
          window.speechSynthesis?.speak(utterance);
        }
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [recordingStatus, transcript]);

  async function saveTurn(turn: CapturedTurn) {
    const id = `${topic.id}:${level}:${questionIndex}`;
    const profile = profileId || await getActiveProfileId();
    await saveRecording(profile, id, turn.blob, turn.onset, {
      module: "ai-speaking",
      duration: turn.duration,
      longest: turn.longest,
      pauses: turn.pauses,
      completeSentence: false,
    });
    void appendEvent(profile, "ai_speaking_turn", {
      v: 1,
      topic_id: topic.id,
      level: levelNames[level],
      question_index: questionIndex,
      speech_seconds: turn.duration,
    }).catch(() => {});

    if (turn.duration < 1) {
      setStatus("Mình chưa nghe rõ, thử lại nhé.");
      setSttFallback("Ghi âm dưới 1 giây hoặc không phát hiện giọng. Nói lại hoặc gõ bản chép thủ công.");
      return;
    }

    const liveText = turn.transcript?.trim() || liveTranscript.trim();
    if (mode === "normal" && liveText) {
      setTranscript((current) => liveText || current);
      setOriginalTranscript((current) => liveText || current);
      setStatus("");
      setSttFallback("");
      return;
    }

    if (liveText) {
      setTranscript((current) => liveText || current);
      setOriginalTranscript((current) => liveText || current);
    }
    setStatus(mode === "ai" ? "Đang chép lời bằng Groq Whisper…" : "Đang chép lời…");

    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    try {
      const signal = AbortSignal.any([active.signal, AbortSignal.timeout(8000)]);
      const text = mode === "ai"
        ? await transcribeWithAi(turn.blob, signal)
        : await transcribeLocally(turn.blob, signal);
      if (!active.signal.aborted) {
        if (text) {
          setTranscript((current) => text.trim() || current);
          setOriginalTranscript((current) => text.trim() || current);
          setStatus("");
          setSttFallback("");
        } else {
          setSttFallback(mode === "ai"
            ? "AI chưa nhận được chữ từ ghi âm. Bạn có thể gõ/sửa trực tiếp hoặc sao chép lệnh nhờ AI."
            : "Trình duyệt này chưa tự chép được. Bạn có thể gõ/sửa trực tiếp hoặc dùng đọc chính tả.");
          setStatus("Trình duyệt này chưa tự chép được. Bạn có thể gõ/dán lời mình nói nhé.");
        }
      }
    } catch (caught) {
      if (!active.signal.aborted) {
        const reason = caught instanceof Error ? caught.message : "";
        const timedOut = active.signal.reason instanceof DOMException
          ? active.signal.reason.name === "TimeoutError"
          : false;
        setSttFallback(mode === "ai"
          ? `${timedOut ? "Groq Whisper đã hết thời gian xử lý 8 giây." : reason && reason !== "This operation was aborted" ? reason : "Groq Whisper chưa phản hồi."} Ghi âm vẫn được giữ; có thể gõ/sửa hoặc dùng lệnh AI ngoài.`
          : "Trình duyệt này chưa tự chép được. Ghi âm vẫn được giữ; bạn có thể gõ/sửa trực tiếp.");
        setStatus("Chưa tự chép được — đã giữ ghi âm và bản chép sẵn có.");
      }
    }
  }

  async function generateQuestions() {
    if (mode !== "ai" || generating) return;
    setGenerating(true);
    setStatus("Đang tạo 5 câu theo sở thích…");
    try {
      const text = await askAi({
        enabled: true,
        mode: "generate",
        level: levelNames[level],
        messages: [{
          role: "user",
          content: JSON.stringify({ topic: topic.title, level: levelNames[level], count: 5 }),
        }],
      }, AbortSignal.timeout(8000));
      const start = text.indexOf("[");
      const end = text.lastIndexOf("]");
      const rows = JSON.parse(text.slice(start, end + 1)) as Question[];
      if (rows.length === 5 && rows.every((row) => row.question && row.vi && row.model && row.chunk)) {
        setQuestions(rows);
        setQuestionIndex(0);
        setTranscript("");
        setOriginalTranscript("");
        setFeedback(null);
        setStatus("Đã tạo 5 câu phù hợp với chủ đề.");
      } else throw new Error("Invalid questions");
    } catch {
      setQuestions([...topic.levels[level]]);
      setStatus("Chưa tạo được câu riêng. Đang dùng 5 câu phổ biến đã duyệt.");
    } finally {
      setGenerating(false);
    }
  }

  async function analyze() {
    if (!transcript.trim()) {
      setStatus(mode === "ai"
        ? "Hãy nhập hoặc dán bản chép trước khi nhận góp ý."
        : "Hãy nhập lời của bạn để tự đối chiếu.");
      return;
    }
    if (mode === "normal") {
      setFeedback({
        understood: "Bạn đã trả lời câu hỏi bằng ý của mình.",
        corrected_text: transcript.trim(),
        errors: [],
        natural_version: transcript.trim(),
        reuse_phrase: item.chunk,
        vocab: [],
        confidence: "medium",
      });
      setFeedbackOpen(true);
      return;
    }
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setStatus("Đang chuẩn bị góp ý…");
    setFeedback(null);
    try {
      const text = await askAi({
        enabled: true,
        mode: "speaking",
        level: levelNames[level],
        messages: [{ role: "user", content: JSON.stringify({ question: item.question, transcript: transcript.trim().slice(0, 1500) }) }],
      }, AbortSignal.any([active.signal, AbortSignal.timeout(8000)]));
      let parsed = parseSpeakingFeedback(text);
      if (!parsed) {
        await Promise.resolve();
        const retry = await askAi({
          enabled: true,
          mode: "speaking",
          level: levelNames[level],
          messages: [{ role: "user", content: `Return valid JSON only. Correct this answer to the question: ${item.question}\nTranscript: ${transcript.trim().slice(0, 1500)}` }],
        }, AbortSignal.any([active.signal, AbortSignal.timeout(8000)]));
        parsed = parseSpeakingFeedback(retry);
      }
      if (!active.signal.aborted) {
        if (parsed) {
          setFeedback(parsed);
          setFeedbackOpen(true);
          setStatus("");
        } else {
          setMode("normal");
          setStatus("Không nhận được phản hồi ổn định. Đã chuyển sang Tự đối chiếu.");
          setFeedback({
            understood: "Bạn đã trả lời câu hỏi bằng ý của mình.",
            corrected_text: transcript.trim(),
            errors: [],
            natural_version: transcript.trim(),
            reuse_phrase: item.chunk,
            vocab: [],
            confidence: "medium",
          });
          setFeedbackOpen(true);
        }
      }
    } catch {
      if (!active.signal.aborted) {
        setMode("normal");
        setStatus("Không nhận được phản hồi AI. Đã chuyển sang Tự đối chiếu.");
      }
    }
  }

  function retryTranscript() {
    setTranscript("");
    setOriginalTranscript("");
    setLiveTranscript("");
    setFeedback(null);
    setFeedbackOpen(false);
    setStatus("");
  }

  function listenText(text: string) {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  }

  async function copyText(text: string) {
    if (!text) return;
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      textarea.remove();
    }
  }

  function aiPrompt() {
    return `Hãy phân tích câu trả lời tiếng Anh sau theo trình độ ${speakingLevels[level].label}.\nCâu hỏi: ${item.question}\nTrình độ: ${speakingLevels[level].label}\nBản chép: ${transcript.trim() || "[Hãy điền bản chép của tôi]"}\nHãy trả lời bằng JSON có understood, corrected_text, errors (span/type/fix/explain_vi/example_en/maybe_stt_error), natural_version, reuse_phrase, vocab (word/meaning_vi/example_en), confidence. Giữ ý của tôi, không chấm điểm và ghi rõ nếu có thể là lỗi chép lời.`;
  }

  function highlightedOriginal(text: string) {
    const spans = (feedback?.errors ?? [])
      .map((error) => error.span.trim())
      .filter((span) => span.length > 0);
    if (spans.length === 0) return text;
    const escaped = spans.map((span) => span.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
    return text.split(pattern).map((part, index) =>
      spans.some((span) => span.toLocaleLowerCase("en") === part.toLocaleLowerCase("en"))
        ? <mark className="speaking-original-mark" key={`${part}-${index}`}>{part}</mark>
        : <span key={`${part}-${index}`}>{part}</span>);
  }

  async function saveLegacyNote() {
    if (!profileId) return;
    const key = `speaking-note:${topic.id}:${level}:${questionIndex}`;
    await saveAccountPreference(profileId, key, { transcript, note });
    setStatus("Đã lưu vào ghi chú ôn tập.");
  }

  function candidates(): NotebookItem[] {
    const now = new Date().toISOString();
    const rows: NotebookItem[] = [];
    feedback?.vocab.forEach((vocab) => rows.push({
      id: createUuid(),
      profileId,
      kind: "vocab",
      content: vocab.word,
      meaning: vocab.meaning_vi,
      sourceSentence: vocab.example_en,
      sourceQuestion: item.question,
      topic: topic.title,
      status: "new",
      createdAt: now,
      updatedAt: now,
      reviewCount: 0,
    }));
    feedback?.errors.forEach((error) => rows.push({
      id: createUuid(),
      profileId,
      kind: "error",
      content: error.span,
      meaning: `${error.fix} · ${error.explain_vi}`,
      sourceSentence: error.example_en,
      sourceQuestion: item.question,
      topic: topic.title,
      status: "new",
      createdAt: now,
      updatedAt: now,
      reviewCount: 0,
    }));
    if (rows.length === 0) rows.push({
      id: createUuid(), profileId, kind: "vocab", content: item.chunk,
      meaning: "Cụm từ nên dùng lại", sourceSentence: feedback?.corrected_text ?? transcript,
      sourceQuestion: item.question, topic: topic.title, status: "new",
      createdAt: now, updatedAt: now, reviewCount: 0,
    });
    return rows;
  }

  async function saveNotebook() {
    if (!profileId) return;
    const candidatesToSave = candidates().filter((row) => selectedNotebook.size === 0 || selectedNotebook.has(row.id));
    const db = getLocalDb();
    const existing = await db.notebook.where("profileId").equals(profileId).toArray();
    const seen = new Map(existing.map((row) => [`${row.kind}:${row.content.trim().toLocaleLowerCase("vi")}`, row]));
    const rows = candidatesToSave.map((row) => {
      const key = `${row.kind}:${row.content.trim().toLocaleLowerCase("vi")}`;
      const old = seen.get(key);
      if (old) return { ...old, meaning: row.meaning || old.meaning, sourceSentence: row.sourceSentence || old.sourceSentence, updatedAt: new Date().toISOString(), status: old.status };
      seen.set(key, row);
      return row;
    });
    await saveNotebookItems(profileId, rows);
    await appendEvent(profileId, "speaking_notebook_saved", {
      v: 1,
      topic_id: topic.id,
      count: rows.length,
      question_index: questionIndex,
    }).catch(() => {});
    setNotebookStatus(`Đã lưu ${rows.length} mục vào Sổ tay.`);
  }

  function nextQuestion() {
    setSessionAnswers((current) => [...current, { transcript, feedback: feedback ?? undefined }]);
    setTranscript("");
    setOriginalTranscript("");
    setLiveTranscript("");
    setFeedback(null);
    setFeedbackOpen(false);
    setNotebookStatus("");
    setSelectedNotebook(new Set());
    if (questionIndex < 4) setQuestionIndex((value) => value + 1);
    else setSummary(true);
  }

  async function finishSummary() {
    if (!profileId) return;
    await appendEvent(profileId, "ai_speaking_session_completed", {
      v: 1,
      topic_id: topic.id,
      level: levelNames[level],
      mode,
      answer_count: 5,
      answers: sessionAnswers.map(({ transcript, feedback }) => ({ transcript, ...(feedback ? { feedback } : {}) })),
    }).catch(() => {});
  }

  const notebookRows = candidates();
  if (!item) return null;

  if (summary) {
    const repeatError = sessionAnswers.map((answer) => answer.feedback?.errors[0]?.fix).filter(Boolean)[0];
    return <div className="page-stack ai-speaking-summary">
      <section className="welcome-row"><h1>Tóm tắt buổi luyện</h1></section>
      <section className="sentence-card">
        <h2>Điều làm tốt</h2><p>Bạn đã hoàn thành cả 5 câu và thấy rõ cách mình đã nói.</p>
        <h2>Lỗi lặp lại cần chú ý</h2><p>{repeatError || "Tiếp tục giữ câu ngắn, rõ ý và thêm một ví dụ."}</p>
        <h2>Cụm nên dùng lại</h2><p lang="en">{notebookRows[0]?.content ?? item.chunk}</p>
        <p>{notebookStatus || "Nhắc ôn: buổi hôm nay và một buổi tối nay."}</p>
        <button type="button" className="button button-primary" onClick={() => {
          setQuestionIndex(0);
          setTranscript("");
          setOriginalTranscript("");
          setFeedback(null);
          setSessionAnswers([]);
          setSummary(false);
          void finishSummary();
        }}>Luyện lại 5 câu</button>
      </section>
    </div>;
  }

  return <div className="page-stack ai-speaking-page">
    <section className="welcome-row"><h1>AI Speaking</h1></section>
    <section className="sentence-card speaking-picker" aria-label="Chọn bài nói">
      <label>Chủ đề <select aria-label="Chủ đề" value={topicIndex} onChange={(event) => {
        const next = Number(event.target.value);
        setTopicIndex(next);
        setLevel((currentLevel) => {
          setQuestions([...speakingTopics[next].levels[currentLevel]]);
          return currentLevel;
        });
        setQuestionIndex(0);
        setTranscript("");
        setOriginalTranscript("");
        setFeedback(null);
        setSummary(false);
        setNoteDirty(false);
        noteDirtyRef.current = false;
      }}>
        {speakingTopics.map((entry, index) => <option key={entry.id} value={index}>{entry.title}</option>)}
      </select></label>
      <label>Trình độ <select aria-label="Trình độ" value={level} onChange={(event) => {
        const next = Number(event.target.value);
        pickedSettings.current = true;
        if (profileId) void saveAccountPreference(profileId, "speaking-level", next).catch(() => {});
        setLevel(next);
        setQuestions([...topic.levels[next]]);
        setQuestionIndex(0);
        setTranscript("");
        setOriginalTranscript("");
        setFeedback(null);
        setSummary(false);
        setNoteDirty(false);
        noteDirtyRef.current = false;
      }}>
        {speakingLevels.map((entry, index) => <option key={entry.label} value={index}>{entry.label}</option>)}
      </select></label>
      <label>Câu hỏi <select aria-label="Câu hỏi" value={questionIndex} onChange={(event) => { setNoteDirty(false); noteDirtyRef.current = false; setQuestionIndex(Number(event.target.value)); }}>
        {questions.map((entry, index) => <option key={entry.question} value={index}>Câu {index + 1} / 5</option>)}
      </select></label>
      <div className="sentence-actions" role="group" aria-label="Chế độ luyện">
        <button type="button" className="button button-outline" aria-pressed={mode === "normal"} onClick={() => choosePracticeMode("normal")}>Luyện thường</button>
        <button type="button" className="button button-outline" aria-pressed={mode === "ai"} onClick={() => choosePracticeMode("ai")}>Luyện với AI</button>
      </div>
      {mode === "ai" && <button type="button" className="button button-outline" disabled={generating} onClick={() => void generateQuestions()}>
        Tạo 5 câu hỏi theo sở thích của tôi
      </button>}
    </section>

    <progress className="ai-speaking-progress" value={questionIndex + 1} max={5} aria-label="Tiến độ 5 câu" />
    <p className="ai-speaking-count">Câu {questionIndex + 1}/5</p>

    <section className="sentence-card ai-speaking-question">
      <h2 lang="en">{item.question}</h2>
      <p lang="en">{item.chunk}</p>
      <details><summary>Gợi ý & câu mẫu</summary><p lang="en">{item.model} · {item.chunk}</p><p lang="vi">{item.vi}</p></details>
    </section>

    <section className="sentence-card ai-speaking-recording">
      <PracticeRecorder
        cue={item.question}
        onSave={saveTurn}
        pauseHints
        autoSave
        hideSaveAction
        hideCue
        onInterim={(text) => { setLiveTranscript(text); setTranscript(text); }}
        onTranscriptStop={(text) => {
          if (!text.trim()) return;
          setLiveTranscript(text.trim());
          setTranscript((current) => text.trim() || current);
          setOriginalTranscript((current) => text.trim() || current);
        }}
        onStatus={setRecordingStatus}
        onNoSpeech={() => {
          setStatus("Mình chưa nghe rõ, thử lại nhé.");
          setSttFallback("Ghi âm dưới 1 giây hoặc không phát hiện giọng. Nói lại hoặc gõ bản chép thủ công.");
        }}
      />
      {recordingStatus === "recording" && <p role="status">Đang nghe…</p>}
      {!browserSttAvailable && <p className="stt-fallback" role="status">
        Trình duyệt này không hỗ trợ nhận dạng giọng sẵn. Ghi âm vẫn hoạt động; bạn có thể gõ/sửa hoặc dùng đọc chính tả.
      </p>}
    </section>

    <section className="sentence-card speaking-form ai-speaking-transcript">
      <label> Bạn đã nói — có thể sửa trực tiếp
        <textarea value={transcript} maxLength={1500} onChange={(event) => setTranscript(event.target.value)}
          placeholder="Bản chép lời sẽ tự hiện ở đây…" />
      </label>
      <label>Ghi chú hoặc cụm để ôn
        <textarea data-clarity-mask="true" value={note} maxLength={1500} onChange={(event) => { setNoteDirty(true); noteDirtyRef.current = true; setNote(event.target.value); }} />
      </label>
      <p className="stt-note">Bản chép có thể sai. Hãy kiểm tra trước khi gửi.</p>
      {sttFallback && <p className="stt-fallback" role="status">{sttFallback}</p>}
      <div className="sentence-actions">
        <button type="button" className="button button-outline" onClick={() => listenText(transcript)}><Volume2 size={18} /> Nghe lại</button>
        <button type="button" className="button button-outline" onClick={retryTranscript}>Nói lại</button>
        <button type="button" className="button button-outline" onClick={() => void copyText(transcript)}>Sao chép bản chép</button>
        <button type="button" className="button button-outline" onClick={() => void copyText(aiPrompt())}>Sao chép lệnh nhờ AI</button>
        <button type="button" className="button button-primary" onClick={() => void saveLegacyNote()}>Lưu để ôn</button>
        <button type="button" className="button button-primary" onClick={() => void analyze()}>
          {mode === "ai" ? "Nhận góp ý" : "Tự đối chiếu"}
        </button>
      </div>
      {status && <p role="status">{status}</p>}
    </section>

    {feedbackOpen && feedback && <section className="sentence-card ai-speaking-feedback">
      <h2>{mode === "ai" ? "Góp ý ngắn" : "Tự đối chiếu"}</h2>
      <ol className="ai-speaking-feedback-summary">
        <li>{feedback.understood}</li>
        <li>{feedback.errors[0]?.fix || "Ý của bạn đã rõ. Bạn có thể nói thêm một ví dụ."}</li>
        <li>{feedback.reuse_phrase}</li>
      </ol>
      <details>
        <summary>Xem chi tiết</summary>
        <article><h3>A. Bản gốc của bạn</h3><p>{highlightedOriginal(originalTranscript || transcript)}</p></article>
        <article className="corrected-text"><h3>B. Bản đã sửa</h3><p lang="en">{feedback.corrected_text}</p><button type="button" className="button button-outline" onClick={() => listenText(feedback.corrected_text)}>Nghe bản đã sửa</button></article>
        {feedback.errors.length > 0 && <article>
          <h3>C. Giải thích từng lỗi</h3>
          {feedback.errors.map((error, index) => <div className="speaking-error-card" key={`${error.span}-${index}`}>
            <strong>{error.span}</strong><p lang="en">Bản sửa: {error.fix}</p><p>{error.explain_vi}</p><p lang="en">Ví dụ: {error.example_en}</p>
          </div>)}
        </article>}
      </details>
      <div className="sentence-actions">
        <button type="button" className="button button-outline" onClick={() => listenText(feedback.natural_version)}>Bản dễ hơn / tự nhiên hơn</button>
        <button type="button" className="button button-outline" onClick={() => void saveNotebook()}>Lưu vào Sổ tay</button>
        <button type="button" className="button button-primary" onClick={retryTranscript}>Nói lại — không xem mẫu</button>
      </div>
      {notebookStatus && <p role="status">{notebookStatus}</p>}
      {notebookRows.length > 0 && <p>{notebookRows.length} mục gợi ý có thể lưu: {notebookRows.map((row) => row.content).join(" · ")}</p>}
      <button type="button" className="button button-primary" onClick={nextQuestion}>{questionIndex === 4 ? "Hoàn thành buổi" : "Câu tiếp theo"}</button>
    </section>}
  </div>;
}
