import mockSentenceData from "../../data/mock_sentences_P1.json";

export interface Sentence {
  id: string;
  label?: "[MOCK]";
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
    (sentence.label === undefined || sentence.label === "[MOCK]") &&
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

const mockData: unknown = mockSentenceData;
if (!Array.isArray(mockData) || !mockData.every(isSentence)) {
  throw new Error("The P1 mock sentence data is invalid.");
}

export const mockSentences: Sentence[] = mockData;

const sourceTopics = [1, 3, 10, 11, 7, 12, 1, 7, 6, 3, 5, 11, 3, 9, 3, 4, 9];

export function parseSourceBatch(value: unknown): Sentence[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Tệp không có danh sách câu.");
  }
  return value.map((item: unknown) => {
    if (isSentence(item) && !item.label) return item;
    const row = item as Record<string, unknown> | null;
    const id = typeof row?.id === "string" ? /^S-(\d{4})$/.exec(row.id) : null;
    const source = row?.source as { section?: unknown } | undefined;
    const section = typeof source?.section === "string"
      ? /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII)\./.exec(source.section)
      : null;
    const sections = "I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII".split(" ");
    if (!id || !section || typeof row?.en !== "string" || !row.en.trim() ||
      typeof row.vi_hint !== "string") {
      throw new Error("Tệp có câu chưa đủ dữ liệu nguồn.");
    }
    return {
      ...row,
      id: id[0],
      pack: `P-${String(Math.ceil(Number(id[1]) / 10)).padStart(3, "0")}`,
      topic: sourceTopics[sections.indexOf(section[1])],
      round: 1,
      layer: "L1",
      cefr: "B1",
      en: row.en,
      vi_hint: row.vi_hint,
      cue_en: "Listen, then say the phrase.",
      slots: [],
      review_status: "draft",
    };
  });
}
