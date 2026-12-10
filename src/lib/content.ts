import generatedSentenceData from "../../data/batch_ai_generated.json";

export interface Sentence {
  id: string;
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
  origin?: "ai_generated" | "reading";
}

function isSentence(value: unknown): value is Sentence {
  if (!value || typeof value !== "object") return false;
  const sentence = value as Record<string, unknown>;

  return (
    typeof sentence.id === "string" &&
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

const sourceBatchSizes = [20, 100, 100, 100, 100, 100, 100, 100, 100, 36];
export const sourceSentenceCount = sourceBatchSizes.reduce((sum, size) => sum + size, 0);
export const generatedSentences = parseSourceBatch(generatedSentenceData);
export const courseSentenceCount = sourceSentenceCount + generatedSentences.length;

export function isSourceSentence({ id }: Pick<Sentence, "id">) {
  return /^S-\d{4}$/.test(id) && Number(id.slice(2)) >= 1 && Number(id.slice(2)) <= sourceSentenceCount;
}

export function isCompleteSourceCatalog(rows: readonly Sentence[]) {
  return rows.length === sourceSentenceCount && rows.every(
    ({ id }, index) => id === `S-${String(index + 1).padStart(4, "0")}`,
  );
}

export async function fetchSourceCatalog(): Promise<Sentence[]> {
  const first = await fetch("/data/batch1_from_pdf.json", { cache: "no-store" });
  // Keep the supplementary bank available if the source assets cannot be served.
  if (first.status === 404) return [];
  const rows = (await Promise.all(sourceBatchSizes.map(async (expectedSize, index) => {
    const response = index === 0
      ? first
      : await fetch(`/data/batch${index + 1}_from_pdf.json`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Không tải được lô câu ${index + 1}.`);
    const batch = parseSourceBatch(await response.json());
    if (batch.length !== expectedSize) throw new Error(`Lô câu ${index + 1} chưa đủ dữ liệu.`);
    return batch;
  }))).flat();
  if (!isCompleteSourceCatalog(rows)) throw new Error("Danh sách câu nguồn chưa đầy đủ.");
  return rows;
}

const sourceTopics = [1, 3, 10, 11, 7, 12, 1, 7, 6, 3, 5, 11, 3, 9, 3, 4, 9];

export function parseSourceBatch(value: unknown): Sentence[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("Tệp không có danh sách câu.");
  }
  return value.map((item: unknown) => {
    if (isSentence(item)) return item;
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
