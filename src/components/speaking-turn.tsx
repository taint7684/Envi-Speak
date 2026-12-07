"use client";

import { useCallback, useState } from "react";
import { PracticeRecorder, type CapturedTurn } from "@/components/practice-recorder";
import { saveRecording } from "@/lib/recordings";
import { getActiveProfileId } from "@/lib/profile";
import type { SpeakingCriterion } from "@/lib/recordings";

type TurnMode = "free" | "drill";

type SpeakingTurnProps = {
  cue: string;
  module: string;
  criterion?: SpeakingCriterion;
  mode?: TurnMode;
  sampleEn?: string;
  rubric?: string[];
  onComplete?: (turn: CapturedTurn & { criterion?: SpeakingCriterion }) => void;
};


export function SpeakingTurn({
  cue,
  module,
  criterion,
  mode = "free",
  sampleEn,
  rubric,
  onComplete,
}: SpeakingTurnProps) {
  const [saved, setSaved] = useState<CapturedTurn | null>(null);
  const [feedbackShown, setFeedbackShown] = useState(false);
  const [tickChecklist, setTickChecklist] = useState<Record<string, boolean>>({});

  const save = useCallback(
    async (turn: CapturedTurn) => {
      const profileId = await getActiveProfileId();
      await saveRecording(profileId, `${module}:${turn.duration}`, turn.blob, turn.onset, {
        module,
        duration: turn.duration,
        longest: turn.longest,
        pauses: turn.pauses,
        completeSentence: false,
        criterion,
      });
      setSaved(turn);
    },
    [module, criterion],
  );

  const toggleTick = (item: string) => {
    setTickChecklist((old) => ({ ...old, [item]: !old[item] }));
  };

  const resetTurn = () => {
    setSaved(null);
    setFeedbackShown(false);
    setTickChecklist({});
  };

  const checklist = (rubric ?? []).map((item) => item.trim()).filter(Boolean);

  return (
    <section className="sentence-card speaking-turn" aria-label="Lượt nói">
      <p className="card-overline">{mode === "drill" ? "Bài 4/3/2" : "Luyện nói"}</p>
      <p lang="en" style={{ fontSize: "1.25rem", lineHeight: "1.6" }}>{cue}</p>
      {sampleEn && !feedbackShown && (
        <details className="speaking-hints"><summary>Mẫu câu (ẩn khi nói)</summary>
          <p lang="en">{sampleEn}</p>
        </details>
      )}
      <PracticeRecorder
        cue={cue}
        onSave={save}
        pauseHints
        maxSeconds={mode === "drill" ? 90 : undefined}
      />
      {saved && !feedbackShown && (
        <>
          <p role="status">Đã lưu lượt nói.</p>
          <button
            className="button button-outline"
            type="button"
            onClick={() => {
              setFeedbackShown(true);
              onComplete?.({ ...saved, criterion });
            }}
          >
            Xem phản hồi
          </button>
          <button
            className="button button-outline"
            type="button"
            onClick={resetTurn}
          >
            Nói lại (ẩn mẫu)
          </button>
        </>
      )}
      {feedbackShown && (
        <section className="speaking-turn-feedback" aria-label="Phản hồi 3 ý">
          <h3>Phản hồi sau lượt</h3>
          <ul>
            <li>
              <strong>Người nghe hiểu:</strong> bạn nói đủ ý chính theo đề gợi ý.
            </li>
            <li>
              <strong>Điểm sửa ưu tiên:</strong> {/* AI-on sẽ điền */}
              {rubric ? "Đối chiếu với mẫu câu/rubric ở dưới." : "Không có rubric — tự nghe lại bản ghi."}
            </li>
            <li>
              <strong>Cụm nên dùng lại:</strong> Well… · Because… · For example…
            </li>
          </ul>
          {checklist.length > 0 && (
            <>
              <p>Checklist cụm (tự tick):</p>
              <ul className="sentence-actions">
                {checklist.map((item) => (
                  <label key={item} style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                    <input type="checkbox" checked={!!tickChecklist[item]} onChange={() => toggleTick(item)} aria-label={`Đã dùng: ${item}`} />
                    <span lang="en">{item}</span>
                  </label>
                ))}
              </ul>
            </>
          )}
          <button className="button button-outline" type="button" onClick={resetTurn}>
            Nói lại
          </button>
        </section>
      )}
    </section>
  );
}
