export interface VocabularyEntry {
  id: string;
  en: string;
  vi: string;
  ipa: string;
  example_en: string;
  example_vi: string;
}

// Bump with revisions to public/data/ngsl_vocab.json.
export const vocabularyRevision = 1;

const fields = ["id", "en", "vi", "ipa", "example_en", "example_vi"] as const;

export async function fetchVocabulary(): Promise<VocabularyEntry[]> {
  const response = await fetch("/data/ngsl_vocab.json", { cache: "no-store" });
  if (!response.ok) throw new Error("The NGSL vocabulary file could not be loaded.");
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || !rows.length || rows.length > 3000) {
    throw new Error("The NGSL vocabulary file has an invalid size.");
  }
  return rows.map((row: unknown, index) => {
    if (!row || typeof row !== "object") throw new Error("Invalid NGSL entry.");
    const entry = row as Record<string, unknown>;
    if (fields.some((key) => typeof entry[key] !== "string" || !(entry[key] as string).trim()) ||
      entry.id !== `V-${String(index + 1).padStart(4, "0")}`) {
      throw new Error("Invalid NGSL entry fields or order.");
    }
    return row as VocabularyEntry;
  });
}
