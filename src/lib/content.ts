import mockSentenceData from "../../data/mock_sentences_P1.json";

export interface Sentence {
  id: string;
  label: "[MOCK]";
  pack: string;
  topic: number;
  round: number;
  layer: "L1" | "L2" | "L3";
  cefr: string;
  en: string;
  slots: string[];
  cue_en: string;
  vi_hint?: string;
  review_status: "draft" | "auto_checked" | "approved";
}

function isSentence(value: unknown): value is Sentence {
  if (!value || typeof value !== "object") return false;
  const sentence = value as Record<string, unknown>;

  return (
    typeof sentence.id === "string" &&
    sentence.label === "[MOCK]" &&
    typeof sentence.pack === "string" &&
    typeof sentence.topic === "number" &&
    typeof sentence.round === "number" &&
    (sentence.layer === "L1" ||
      sentence.layer === "L2" ||
      sentence.layer === "L3") &&
    typeof sentence.cefr === "string" &&
    typeof sentence.en === "string" &&
    Array.isArray(sentence.slots) &&
    sentence.slots.every((slot) => typeof slot === "string") &&
    typeof sentence.cue_en === "string" &&
    (sentence.vi_hint === undefined || typeof sentence.vi_hint === "string") &&
    (sentence.review_status === "draft" ||
      sentence.review_status === "auto_checked" ||
      sentence.review_status === "approved")
  );
}

if (!Array.isArray(mockSentenceData) || !mockSentenceData.every(isSentence)) {
  throw new Error("The P1 mock sentence data is invalid.");
}

export const mockSentences: Sentence[] = mockSentenceData;
