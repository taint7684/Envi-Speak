"use client";

import { useEffect, useRef, useState } from "react";
import { cloudChanged, saveAccountPreference, saveNotebookItems } from "@/lib/account-data";
import { Volume2 } from "lucide-react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { connectionLost } from "@/components/connection-gate";
import { askAi } from "@/lib/ai-client";
import { appendEvent, getLocalDb, type NotebookItem } from "@/lib/db";
import { downloadSpeechModel, localModelEnabled, transcribeTurn, type SpeechEngine } from "@/lib/speech-engines";
import { countConnectors, dueReviewDays, estimateWpm, monologueTopics, retryMatches, workplaceTasks } from "@/lib/b2-speaking";
import { FluencyPractice } from "@/components/fluency-practice";
import { getLocalVocabulary } from "@/lib/db";
import { getReviewProgress } from "@/lib/reviews";
import { getActiveProfileId } from "@/lib/profile";
import { saveRecording } from "@/lib/recordings";
import { speakingLevels, speakingTopics } from "@/lib/speaking-topics";
import { parseSpeakingFeedback, type SpeakingFeedback } from "@/lib/speaking-feedback";
import { createUuid } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { speakingModelAnswer } from "@/lib/speaking-model-answers";
import { Badge } from "@/components/ui/badge";
import { PracticeLayout } from "@/components/layout/practice-layout";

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
  const [isSelfCheck, setIsSelfCheck] = useState(true);
  const sample = useRef<HTMLDetailsElement>(null);
  const [generating, setGenerating] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [sessionAnswers, setSessionAnswers] = useState<{ transcript: string; feedback?: SpeakingFeedback }[]>([]);
  const [summary, setSummary] = useState(false);
  const [notebookStatus, setNotebookStatus] = useState("");
  const [note, setNote] = useState("");
  const [noteDirty, setNoteDirty] = useState(false);
  const noteDirtyRef = useRef(false);
  const [task, setTask] = useState<"daily" | "monologue" | "workplace" | "fluency">("daily");
  const [taskIndex, setTaskIndex] = useState(0);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [engine, setEngine] = useState<SpeechEngine>("Nhập tay");
  const [download, setDownload] = useState<number>();
  const [modelReady, setModelReady] = useState(false);
  const [external, setExternal] = useState("");
  const [detail, setDetail] = useState("");
  const [knownWords, setKnownWords] = useState<Set<string>>(new Set());
  const [latest, setLatest] = useState<{ turn: CapturedTurn; words: string }>();
  const [previous, setPrevious] = useState<{ turn: CapturedTurn; words: string; originals: string[] }>();
  const [reviewed, setReviewed] = useState(false);
  const selfChecks = useRef<string[]>([]);
  const edited = useRef(false);
  const finalEngine = useRef(false);
  const analyzing = useRef(false);
  const sessionSaved = useRef(false);
  const [sttFallback, setSttFallback] = useState("");
  const controller = useRef<AbortController | null>(null);
  const pickedSettings = useRef(false);
  const topic = speakingTopics[topicIndex];
  const workplace = workplaceTasks[taskIndex % workplaceTasks.length];
  const framework = task === "monologue" ? ["Opinion", "At least two reasons", "Specific example", "Connectors", "Conclusion"]
    : task === "workplace" ? workplace.framework : [];
  const item = task === "monologue" ? {
    question: `What is your view on ${monologueTopics[taskIndex]}? Speak for two to three minutes.`,
    vi: "Nêu ý kiến, hai lý do, ví dụ, từ nối và kết luận.", model: "In my view… One reason is… For example… To sum up…", chunk: "In my view…",
  } : task === "workplace" ? {
    question: `Your partner is the ${workplace.role}. ${workplace.scenes[sceneIndex]} ${workplace.instruction}`,
    vi: workplace.label, model: workplace.phrase, chunk: workplace.phrase,
  } : questions[questionIndex];
  const criterion = task === "workplace" ? "workplace" : "monologue";
  const [recordingId, setRecordingId] = useState("");
  const evidenceId = useRef("");
  const fluentPrompts = [topic.levels[0][0].question, topic.levels[0][1].question, topic.levels[0][2].question,
    "What happened the last time you tried that?", "What would you do differently next time?", "What advice would you give a friend?"];

  useEffect(() => { void Promise.resolve().then(() => setModelReady(localModelEnabled())); }, []);
  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    void getActiveProfileId().then(setProfileId).catch(() => {});
    void Promise.resolve().then(() => {
      const query = new URLSearchParams(window.location.search);
      const index = speakingTopics.findIndex(({ id }) => id === query.get("topic"));
      if (index >= 0) {
        const requested = Number(query.get("level"));
        const nextLevel = requested === 1 || requested === 2 ? requested : 0;
        pickedSettings.current = true;
        setTopicIndex(index);
        setLevel(nextLevel);
        setQuestions([...speakingTopics[index].levels[nextLevel]]);
      } else if (query.get("task") === "monologue") {
        setTask("monologue");
        setTaskIndex(Math.min(monologueTopics.length - 1, Math.max(0, Math.trunc(Number(query.get("index"))) || 0)));
      } else if (query.get("task") === "workplace") {
        setTask("workplace");
        const index = Math.min(workplaceTasks.length - 1, Math.max(0, Math.trunc(Number(query.get("index"))) || 0));
        setTaskIndex(index);
        setSceneIndex(Math.min(workplaceTasks[index].scenes.length - 1, Math.max(0, Math.trunc(Number(query.get("scene"))) || 0)));
      } else if (query.get("task") === "fluency") {
        setTask("fluency");
      }
    });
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
        void storedMode;
      }).catch(() => {});
    load();
    window.addEventListener(cloudChanged, load);
    return () => { active = false; window.removeEventListener(cloudChanged, load); };
  }, [profileId, topicIndex]);

  function choosePracticeMode(value: "normal" | "ai") {
    pickedSettings.current = true;
    if (value === "normal") controller.current?.abort();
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
    const savedId = await saveRecording(profile, id, turn.blob, turn.onset, {
      module: "ai-speaking",
      duration: turn.duration,
      longest: turn.longest,
      pauses: turn.pauses,
      completeSentence: false, criterion,
    });
    setRecordingId(savedId);
    evidenceId.current = savedId;
    setLatest({ turn, words: "" });
    void appendEvent(profile, "ai_speaking_turn", {
      v: 1,
      topic_id: topic.id,
      level: levelNames[level],
      question_index: questionIndex,
      speech_seconds: turn.duration,
    }).catch(() => {});

    if (turn.elapsed < 1 && turn.blob.size < 2000) {
      setStatus("Mình chưa nghe rõ, thử lại nhé.");
      setSttFallback("Ghi âm dưới 1 giây hoặc không phát hiện giọng. Nói lại hoặc gõ bản chép thủ công.");
      return;
    }

    const liveText = turn.transcript?.trim() || liveTranscript.trim();
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setSttFallback("");
    try {
      const result = await transcribeTurn({ blob: turn.blob, live: liveText, ai: mode === "ai", signal: active.signal,
        report: (source, message) => { setEngine(source); setStatus(message); } });
      if (active.signal.aborted) return;
      setEngine(result.engine);
      if (result.text) {
        finalEngine.current = true;
        if (!edited.current) setTranscript(result.text);
        setOriginalTranscript(result.text);
        setStatus("");
      }
      setLatest({ turn, words: result.text });
      const metrics = { v: 1, recording_id: savedId, taskType: task, topic: item.question, level: speakingLevels[level].label,
        durationMs: Math.round(turn.duration * 1000), elapsedMs: Math.round(turn.elapsed * 1000),
        onsetMs: turn.onset, pauses3s: turn.pauses, wpm: estimateWpm(result.text, turn.duration),
        connectors: countConnectors(result.text), engine: result.engine, criterion, transcript: result.text,
        workplaceTask: task === "workplace" ? taskIndex : null };
      await appendEvent(profile, "speaking_attempt", metrics);
      if (previous) await appendEvent(profile, "retry_compare", {
        v: 1, recording_id: savedId, criterion, wpm: metrics.wpm, onsetMs: turn.onset, pauses3s: turn.pauses,
        repeatedErrors: retryMatches(result.text, previous.originals),
      });
    } catch {
      if (!active.signal.aborted) setStatus("Chưa chép được lời. Bản ghi vẫn còn, bạn có thể nhập bản chép.");
    }
  }

  async function downloadModel() {
    setDownload(0);
    try {
      await downloadSpeechModel(AbortSignal.timeout(300_000), setDownload);
      setModelReady(true);
      setStatus("Whisper trên máy đã sẵn sàng. Bật mic để thử.");
    } catch { setStatus("Chưa tải được mô hình. Bạn vẫn có thể nhập tay hoặc dùng phương án dự phòng."); }
    finally { setDownload(undefined); }
  }

  function localFeedback(): SpeakingFeedback {
    return {
      understood: "Đọc lại lời bạn nói và so với câu mẫu hoặc khung bên trên.",
      corrected_text: transcript.trim(),
      errors: [], natural_version: transcript.trim(), reuse_phrase: item.chunk, vocab: [], confidence: "low",
    };
  }

  function applyFeedback(value: SpeakingFeedback, selfCheck = false) {
    setFeedback(value);
    setIsSelfCheck(selfCheck);
    setFeedbackOpen(true);
    setDetail("");
    if (profileId && value.vocab.length) {
      void Promise.all([getLocalVocabulary(), getReviewProgress(profileId),
        getLocalDb().events.where("profileId").equals(profileId).toArray()])
        .then(([words, progress, events]) => {
          const ids = new Set(progress.reviews.filter(({ latestRating }) => latestRating >= 3).map(({ sentenceId }) => sentenceId));
          setKnownWords(new Set([...words.filter(({ id }) => ids.has(id)).map(({ en }) => en.toLowerCase()),
            ...events.filter(({ type }) => type === "word_produced" || type === "word_understood")
              .flatMap(({ payload }) => typeof payload.word === "string" ? [payload.word.toLowerCase()] : [])]));
        }).catch(() => {});
    }
    if (profileId) void appendEvent(profileId, "feedback_viewed", {
      v: 1, recording_id: evidenceId.current || null, criterion, taskType: task,
    }).catch(() => {});
  }

  function pasteFeedback() {
    const parsed = parseSpeakingFeedback(external);
    if (!parsed) { setStatus("Chưa đọc được kết quả. Hãy dán lại JSON theo lệnh của app."); return; }
    setOriginalTranscript(transcript.trim());
    applyFeedback(parsed);
    setStatus("");
  }

  async function explainError(fix: string, original: string) {
    if (mode !== "ai") return;
    setDetail("Đang mở giải thích…");
    try {
      const extra = await askAi({ enabled: true, mode: "explain", level: levelNames[level],
        messages: [{ role: "user", content: JSON.stringify({ original, fix }) }] }, AbortSignal.timeout(8000));
      setDetail(extra);
    } catch { setDetail("Bạn vẫn có thể xem giải thích và ví dụ đã có."); }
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
    if (!transcript.trim()) { setStatus("Hãy nhập hoặc dán bản chép trước."); return; }
    setOriginalTranscript(transcript.trim());
    if (mode === "normal") { applyFeedback(localFeedback(), true); return; }
    if (analyzing.current) return;
    analyzing.current = true;
    controller.current?.abort();
    const active = new AbortController();
    controller.current = active;
    setStatus("Đang chuẩn bị góp ý…");
    try {
      const text = await askAi({ enabled: true, mode: "speaking", level: levelNames[level],
        messages: [{ role: "user", content: JSON.stringify({ question: item.question, transcript, framework }) }],
      }, AbortSignal.any([active.signal, AbortSignal.timeout(10_000)]));
      if (active.signal.aborted) return;
      const parsed = parseSpeakingFeedback(text);
      if (!parsed) throw new Error("Chưa đọc được phản hồi AI.");
      applyFeedback(parsed);
      setStatus("");
    } catch (error) {
      if (!active.signal.aborted) {
        const reason = error instanceof Error ? error.message : "AI chưa sẵn sàng.";
        setMode("normal");
        applyFeedback(localFeedback(), true);
        setStatus(`${reason} Đã chuyển sang Tự đối chiếu.`);
      }
    } finally { analyzing.current = false; }
  }

  function retryTranscript() {
    controller.current?.abort();
    if (sample.current) sample.current.open = false;
    edited.current = false;
    finalEngine.current = false;
    setReviewed(false);
    setPrevious(latest ? { ...latest, words: transcript || latest.words, originals: feedback?.errors.map(({ span }) => span) ?? [] } : undefined);
    setLatest(undefined);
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
    const candidatesToSave = candidates();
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
      recording_id: recordingId || evidenceId.current || null,
      errors: rows.filter(({ kind }) => kind === "error").map(({ content }) => content),
    }).catch(() => {});
    setNotebookStatus(`Đã lưu ${rows.length} mục vào Sổ tay.`);
  }

  function nextQuestion() {
    controller.current?.abort();
    const answers = [...sessionAnswers, { transcript, feedback: feedback ?? undefined }];
    setSessionAnswers(answers);
    setReviewed(false);
    edited.current = false;
    finalEngine.current = false;
    setPrevious(undefined);
    setLatest(undefined);
    setTranscript("");
    setOriginalTranscript("");
    setLiveTranscript("");
    setFeedback(null);
    setFeedbackOpen(false);
    setNotebookStatus("");
    setStatus("");
    setRecordingId("");
    evidenceId.current = "";
    if (questionIndex < 4) setQuestionIndex((value) => value + 1);
    else {
      setSummary(true);
      void finishSummary(answers);
    }
  }

  async function finishSummary(answers: typeof sessionAnswers) {
    if (sessionSaved.current) return;
    sessionSaved.current = true;
    try {
      const profile = profileId || await getActiveProfileId();
      await appendEvent(profile, "ai_speaking_session_completed", {
        v: 1,
        topic_id: topic.id,
        level: levelNames[level],
        mode,
        answer_count: answers.length,
        review_of: new URLSearchParams(window.location.search).get("review"),
        review_slot: new URLSearchParams(window.location.search).get("slot"),
        answers: answers.map(({ transcript, feedback }) => ({ transcript, ...(feedback ? { feedback } : {}) })),
        review_days: dueReviewDays(new Date().toISOString()),
      });
    } catch {
      sessionSaved.current = false;
      setStatus("Chưa lưu được buổi luyện. Bạn có thể thử lưu lại.");
    }
  }

  function changeTask(value: typeof task, nextIndex = 0, nextScene = 0) {
    controller.current?.abort();
    edited.current = false;
    finalEngine.current = false;
    setTask(value);
    setTaskIndex(nextIndex);
    setSceneIndex(nextScene);
    setRecordingId("");
    evidenceId.current = "";
    selfChecks.current = [];
    setPrevious(undefined);
    setLatest(undefined);
    setFeedback(null);
    setFeedbackOpen(false);
    setReviewed(false);
    setTranscript("");
    setOriginalTranscript("");
    setLiveTranscript("");
    setStatus("");
    setSttFallback("");
  }

  async function confirmEvidence() {
    if (!recordingId || !latest || framework.some((component) => !selfChecks.current.includes(component))) {
      setStatus("Hãy nghe lại bản ghi và xác nhận đủ các phần của bài nói.");
      return;
    }
    const elapsed = latest.turn.elapsed;
    if ((task === "monologue" && (elapsed < 120 || elapsed > 180)) ||
      (task === "workplace" && (elapsed < 90 || elapsed > 120))) {
      setStatus("Lượt nói đã được giữ. Hãy thử lại đủ thời lượng yêu cầu.");
      return;
    }
    const profile = profileId || await getActiveProfileId();
    await appendEvent(profile, "gate_evidence", {
      v: 1, gate: criterion, status: "confirmed", confirmedBy: "self", recording_id: recordingId,
      topic: item.question, criterion, transcript, elapsedMs: Math.round(elapsed * 1000),
      workplaceTask: task === "workplace" ? taskIndex : null,
      taskIndex, sceneIndex,
      review_of: new URLSearchParams(window.location.search).get("review"),
      review_slot: new URLSearchParams(window.location.search).get("slot"),
      checks: selfChecks.current,
      wpm: estimateWpm(transcript, latest.turn.duration), connectors: countConnectors(transcript),
      onsetMs: latest.turn.onset, pauses3s: latest.turn.pauses,
      review_days: dueReviewDays(new Date().toISOString()),
    });
    setStatus("Đã lưu bằng chứng vào Hồ sơ B2.");
  }

  const notebookRows = candidates();
  if (!item) return null;

  if (summary) {
    const repeatError = sessionAnswers.map((answer) => answer.feedback?.errors[0]?.fix).filter(Boolean)[0];
    return (
      <PracticeLayout
        title="Tóm tắt buổi luyện"
        subtitle="Bạn đã hoàn thành cả 5 câu và thấy rõ cách mình đã nói."
        currentStep={5}
        totalSteps={5}
        showBack={false}
        left={
          <div className="ai-speaking-summary">
            <Card className="ai-speaking-summary-card">
              <CardHeader>
                <CardTitle>Điều làm tốt</CardTitle>
                <CardDescription>Bạn đã hoàn thành cả 5 câu và thấy rõ cách mình đã nói.</CardDescription>
              </CardHeader>
              <CardContent>
                <h2>Lỗi lặp lại cần chú ý</h2>
                <p>{repeatError || "Tiếp tục giữ câu ngắn, rõ ý và thêm một ví dụ."}</p>
                <h2>Cụm nên dùng lại</h2>
                <p lang="en">{notebookRows[0]?.content ?? item.chunk}</p>
                <p>{notebookStatus || "Nhắc ôn: buổi hôm nay và một buổi tối nay."}</p>
                {status && <p role="status">{status} <button type="button" className="button button-outline" onClick={() => void finishSummary(sessionAnswers)}>Thử lưu lại</button></p>}
              </CardContent>
            </Card>
          </div>
        }
        right={
          <div className="ai-speaking-summary-actions">
            <Button variant="outline" onClick={() => {
              setQuestionIndex(0);
              setTranscript("");
              setOriginalTranscript("");
              setFeedback(null);
              setSessionAnswers([]);
              setSummary(false);
              sessionSaved.current = false;
              setStatus("");
            }}>Luyện lại 5 câu</Button>
          </div>
        }
        primaryAction={
          <Button variant="outline" onClick={() => {
            setQuestionIndex(0);
            setTranscript("");
            setOriginalTranscript("");
            setFeedback(null);
            setSessionAnswers([]);
            setSummary(false);
            sessionSaved.current = false;
            setStatus("");
          }}>Luyện lại 5 câu</Button>
        }
      />
    );
  }

  const standardQuestion = task === "daily" && item.question === topic.levels[level][questionIndex]?.question;
  const fullSample = task !== "daily" ? null : standardQuestion
    ? speakingModelAnswer(topicIndex, level, questionIndex, item.chunk)
    : item.model.trim().split(/\s+/).length >= 15 && !/…|\.\.\.|___/.test(item.model) ? item.model : null;
  const displayedQuestion = item.question.replace("people often miss when they try to introduce yourself", "people often miss when they try to introduce themselves");
  const dailyProgress = task === "daily" ? (
    <div className="speaking-segmented-progress" role="progressbar" aria-label="Tiến độ 5 câu" aria-valuemin={0} aria-valuemax={5} aria-valuenow={questionIndex + 1}>
      <strong>Câu {questionIndex + 1}/5</strong>
      {Array.from({ length: 5 }, (_, index) => <span key={index} data-active={index <= questionIndex} />)}
    </div>
  ) : null;

  return (
    <PracticeLayout
      title="AI Speaking"
      className="ai-speaking-workspace"
      subtitle="Luyện trả lời theo chủ đề và trình độ của bạn."
      progress={dailyProgress}
      headerExtra={
        <div className="speaking-header-controls">
          <details className="speaking-task-settings" open={task === "fluency" || undefined}>
            <summary>Đổi nhiệm vụ</summary>
          <Select
            label="Nhiệm vụ"
            value={task}
            onChange={(event) => changeTask(event.target.value as typeof task)}
          >
            <option value="daily">Chủ đề đời sống</option>
            <option value="monologue">Monologue B2</option>
            <option value="workplace">Workplace BA/IT</option>
            <option value="fluency">Fluency 10 phút</option>
          </Select>
          </details>
          {task !== "fluency" && (
            <details className="speaking-task-settings">
                <summary>{task === "daily" ? topic.title : "Cấu hình bài nói"} · {speakingLevels[level].label} <strong>Đổi bài</strong></summary>
              <section className="speaking-picker" aria-label="Chọn bài nói">
                {task === "daily" && (
                  <Select aria-label="Chủ đề" value={topicIndex} onChange={(event) => {
                    const next = Number(event.target.value);
                    changeTask("daily");
                    setSessionAnswers([]);
                    sessionSaved.current = false;
                    setTopicIndex(next);
                    setQuestions([...speakingTopics[next].levels[level]]);
                    setQuestionIndex(0);
                    setTranscript("");
                    setOriginalTranscript("");
                    setFeedback(null);
                    setSummary(false);
                    setNoteDirty(false);
                    noteDirtyRef.current = false;
                  }}>
                    {speakingTopics.map((entry, index) => <option key={entry.id} value={index}>{entry.title}</option>)}
                  </Select>
                )}
                <Select aria-label="Trình độ" value={level} onChange={(event) => {
                  const next = Number(event.target.value);
                  changeTask(task, taskIndex, sceneIndex);
                  setSessionAnswers([]);
                  sessionSaved.current = false;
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
                </Select>
                {task === "daily" && (
                  <Select aria-label="Câu hỏi" value={questionIndex} onChange={(event) => {
                    changeTask("daily");
                    setNoteDirty(false);
                    noteDirtyRef.current = false;
                    setQuestionIndex(Number(event.target.value));
                  }}>
                    {questions.map((entry, index) => <option key={entry.question} value={index}>Câu {index + 1} / 5</option>)}
                  </Select>
                )}
                <div className="sentence-actions" role="group" aria-label="Chế độ luyện">
                  <Button variant="outline" aria-pressed={mode === "normal"} onClick={() => choosePracticeMode("normal")}>Luyện thường</Button>
                  <Button variant="outline" aria-pressed={mode === "ai"} onClick={() => choosePracticeMode("ai")}>Luyện với AI</Button>
                </div>
                {task === "daily" && mode === "ai" && (
                  <Button variant="outline" disabled={generating} onClick={() => void generateQuestions()}>
                    Tạo 5 câu hỏi theo sở thích của tôi
                  </Button>
                )}
              </section>
            </details>
          )}
        </div>
      }
      showBack={false}
      left={
        <div>
          {task === "fluency" ? <FluencyPractice prompts={fluentPrompts} /> : (
            <div>
              {task === "monologue" && (
                <Select label="Chọn đề" value={taskIndex} onChange={(event) => changeTask(task, Number(event.target.value))}>
                  {monologueTopics.map((title, index) => <option key={title} value={index}>{title}</option>)}
                </Select>
              )}
              {task === "workplace" && (
                <Card className="ai-speaking-task-card">
                  <CardHeader>
                    <CardTitle>Tác vụ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select aria-label="Tác vụ" value={taskIndex} onChange={(event) => changeTask(task, Number(event.target.value))}>
                      {workplaceTasks.map(({ label: lbl }, i) => <option key={lbl} value={i}>{lbl}</option>)}
                    </Select>
                    <Select label="Tình huống" value={sceneIndex} onChange={(event) => changeTask(task, taskIndex, Number(event.target.value))}>
                      {workplace.scenes.map((scene, i) => <option key={scene} value={i}>{scene}</option>)}
                    </Select>
                  </CardContent>
                </Card>
              )}
              <section className="sentence-card ai-speaking-question">
                {task === "daily" && <p className="speaking-question-label">Câu hỏi {questionIndex + 1}</p>}
                <h2 lang="en">{displayedQuestion}</h2>
                <div className="sentence-actions">
                <Button variant="outline" type="button" disabled={recordingStatus === "recording"} onClick={() => listenText(displayedQuestion)}>Nghe câu hỏi</Button>
                <details><summary>Xem nghĩa tiếng Việt</summary><p lang="vi">{item.vi}</p></details>
                </div>
                {framework.length > 0 && (
                  <ul className="sentence-actions" lang="en">{framework.map((part) => <li key={part}>{part}</li>)}</ul>
                )}
                <details className="speaking-model-panel" ref={sample}><summary>Gợi ý & câu mẫu</summary>
                  {fullSample !== item.model && <p lang="en">{item.model}</p>}
                  {fullSample && <div className="speaking-model-answer">
                    <h3>Câu trả lời mẫu · {speakingLevels[level].label}</h3>
                    <p lang="en">{fullSample}</p>
                    <Button variant="outline" type="button" disabled={recordingStatus === "recording"}
                      onClick={() => listenText(fullSample)}>Nghe câu trả lời mẫu</Button>
                  </div>}
                  <span className="speaking-chunk" lang="en">{item.chunk}</span>
                </details>
              </section>
            </div>
          )}
        </div>
      }
      right={task === "fluency" ? null : (
        <div>
          <section className="sentence-card ai-speaking-recording">
            <PracticeRecorder
              key={item.question}
              cue={displayedQuestion}
              onSave={saveTurn}
              pauseHints
              autoSave
              hideSaveAction
              hideCue
              maxSeconds={task === "monologue" ? 180 : task === "workplace" ? 120 : undefined}
              onInterim={(text) => {
                if (!text) finalEngine.current = false;
                if (finalEngine.current) return;
                setLiveTranscript(text);
                if (text && !edited.current) setTranscript(text);
              }}
              onTranscriptStop={(text) => {
                if (!text.trim() || finalEngine.current) return;
                setLiveTranscript(text.trim());
                if (!edited.current) setTranscript(text.trim());
                setOriginalTranscript((current) => text.trim() || current);
              }}
              onStatus={setRecordingStatus}
              onNoSpeech={() => {
                setStatus("Mình chưa nghe rõ, thử lại nhé.");
                setSttFallback("Ghi âm dưới 1 giây hoặc không phát hiện giọng. Nói lại hoặc gõ bản chép thủ công.");
              }}
            />
            <p className="speaking-mic-state">{recordingStatus === "recording" ? "Đang ghi âm" : recordingStatus === "processing" ? "Đang xử lý" : recordingStatus === "recorded" ? "Đã ghi âm" : "Sẵn sàng"}</p>
            <p className="speaking-mic-tip">Bấm mic hoặc nhấn <kbd>Space</kbd></p>
            {!modelReady && (
              <Button variant="outline" disabled={download !== undefined || recordingStatus === "recording"} onClick={() => void downloadModel()}>
                Tải mô hình giọng nói (một lần)
              </Button>
            )}
            {download !== undefined && <progress max={100} value={download} aria-label="Tiến độ tải Whisper" />}
          </section>
          <section className="sentence-card speaking-form ai-speaking-transcript">
            <label className="transcript-label" htmlFor="speaking-transcript">Bạn đã nói — có thể sửa trực tiếp</label>
            <textarea id="speaking-transcript" data-clarity-mask="true" value={transcript} maxLength={8000} onChange={(event) => { edited.current = true; setReviewed(false); setTranscript(event.target.value); }}
              placeholder="Bản chép lời sẽ tự hiện ở đây…" />
            {!feedbackOpen && <p className="speaking-feedback-placeholder">Sau khi kiểm tra bản chép, chọn {mode === "ai" ? "Nhận góp ý" : "Tự đối chiếu"} để xem phần phản hồi.</p>}
            {mode === "ai" && <label className="transcript-reviewed"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} /> Tôi đã soát bản chép</label>}
            {(status || sttFallback || engine !== "Nhập tay") && <p role="status" className="stt-note">{status || sttFallback || `Đã chép lời bằng ${engine}.`}</p>}
            <div className="sentence-actions" aria-label="Hành động chính">
              {task === "daily" && feedbackOpen && feedback
                ? <Button variant="default" onClick={nextQuestion}>{questionIndex === 4 ? "Hoàn thành buổi" : "Câu tiếp theo"}</Button>
                : <Button variant="default" onClick={analyze} disabled={mode === "ai" && !reviewed}>{mode === "ai" ? "Nhận góp ý" : "Tự đối chiếu"}</Button>}
              <Button variant="outline" onClick={retryTranscript}>Nói lại</Button>
            </div>
            <details><summary>Ghi chú và công cụ</summary>
            <label className="note-label" htmlFor="speaking-note">Ghi chú hoặc cụm để ôn</label>
            <textarea id="speaking-note" data-clarity-mask="true" value={note} maxLength={1500} onChange={(event) => { setNoteDirty(true); noteDirtyRef.current = true; setNote(event.target.value); }} />
            <div className="sentence-actions">
              <Button variant="outline" onClick={() => listenText(transcript)}><Volume2 size={18} aria-hidden="true" /> Nghe lại</Button>
              <Button variant="outline" onClick={() => void copyText(transcript)}>Sao chép bản chép</Button>
              <Button variant="outline" onClick={() => void copyText(aiPrompt())}>Sao chép lệnh nhờ AI</Button>
              <Button variant="outline" onClick={() => void saveLegacyNote()}>Lưu để ôn</Button>
            </div>
            <details><summary>Dán kết quả AI</summary><label>Kết quả AI</label><textarea data-clarity-mask="true" value={external} onChange={(event) => setExternal(event.target.value)} />
              <Button variant="outline" onClick={pasteFeedback}>Đọc kết quả</Button>
            </details>
            </details>
          </section>
          {previous && latest && (
            <section className="sentence-card">
              <h2>Lần đầu và lần nói lại</h2>
              <p>WPM ước tính: {estimateWpm(previous.words, previous.turn.duration)} → {estimateWpm(transcript, latest.turn.duration)}</p>
              <p>Onset ước tính: {previous.turn.onset ?? "—"} → {latest.turn.onset ?? "—"} ms · Dừng trên 3 giây: {previous.turn.pauses} → {latest.turn.pauses}</p>
              <p>Cụm lỗi cũ còn khớp bản chép: {transcript ? retryMatches(transcript, previous.originals) : "Chờ bản chép"}</p>
            </section>
          )}
          {framework.length > 0 && recordingId && (
            <details className="sentence-card">
              <summary>Xác nhận bằng chứng sau khi nghe lại</summary>
              {framework.map((part) => (
                <label className="b2-check" key={part}>
                  <input type="checkbox" onChange={(event) => {
                    selfChecks.current = event.target.checked ? [...selfChecks.current, part] : selfChecks.current.filter((value) => value !== part);
                  }} /> {part}
                </label>
              ))}
              <Button variant="outline" onClick={() => void confirmEvidence().catch(() => setStatus("Bạn có thể thử lưu bằng chứng lại."))}>Xác nhận và lưu bằng chứng</Button>
            </details>
          )}
          {feedbackOpen && feedback && (
            <section className="sentence-card ai-speaking-feedback" data-clarity-mask="true">
              <h2>{isSelfCheck ? "Tự đối chiếu" : "Góp ý ngắn"}</h2>
              <ol className="ai-speaking-feedback-summary">
                <li>{feedback.understood}</li>
                <li>{feedback.errors[0]?.fix || "Ý của bạn đã rõ. Bạn có thể nói thêm một ví dụ."}</li>
                <li>{feedback.reuse_phrase}</li>
              </ol>
              <details>
                <summary>Xem chi tiết</summary>
                <article><h3>A. Bản gốc của bạn</h3><p>{highlightedOriginal(originalTranscript || transcript)}</p></article>
                <article className="corrected-text"><h3>B. Bản đã sửa</h3><p lang="en">{feedback.corrected_text}</p><Button variant="outline" onClick={() => listenText(feedback.corrected_text)}>Nghe bản đã sửa</Button></article>
                {feedback.errors.length > 0 && (
                  <article>
                    <h3>C. Giải thích từng lỗi</h3>
                    {feedback.errors.map((error, index) => (
                      <div className="speaking-error-card" key={`${error.span}-${index}`}>
                        <strong>{error.span}</strong><p lang="en">Bản sửa: {error.fix}</p><p>{error.explain_vi}</p><p lang="en">Ví dụ: {error.example_en}</p>
                        {mode === "ai" && <Button variant="outline" onClick={() => void explainError(error.fix, error.span)}>Hỏi kỹ hơn về lỗi này</Button>}
                      </div>
                    ))}
                  </article>
                )}
              </details>
              {detail && <p role="status">{detail}</p>}
              {feedback.framework_check?.length ? (
                <details><summary>Đối chiếu khung bài nói</summary><ul>
                  {feedback.framework_check.map(({ component, present, comment }) => (
                    <li key={component}>{component} · {present ? "Có" : "Cần bổ sung"} · {comment}</li>
                  ))}
                </ul></details>
              ) : null}
              {feedback.vocab.length > 0 && (
                <ul>{feedback.vocab.map(({ word, meaning_vi }) => (
                  <li key={word}>{word} · {meaning_vi}{knownWords.has(word.toLowerCase()) ? "" : " · Chưa có trong nhóm đã học"}</li>
                ))}</ul>
              )}
              <div className="sentence-actions">
                <Button variant="outline" onClick={() => listenText(feedback.natural_version)}>Bản dễ hơn / tự nhiên hơn</Button>
                <Button variant="outline" onClick={() => void saveNotebook()}>Lưu vào Sổ tay</Button>
                <Button variant="outline" onClick={retryTranscript}>Nói lại — không xem mẫu</Button>
              </div>
              {notebookStatus && <p role="status">{notebookStatus}</p>}
              {notebookRows.length > 0 && <p>{notebookRows.length} mục gợi ý có thể lưu: {notebookRows.map((row) => row.content).join(" · ")}</p>}
            </section>
          )}
        </div>
      )}
    />
  );
}
