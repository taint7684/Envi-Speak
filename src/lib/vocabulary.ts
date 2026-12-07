export interface VocabularyEntry {
  id: string;
  en: string;
  vi: string;
  ipa: string;
  part_of_speech?: string;
  def_en?: string;
  example_en: string;
  example_vi: string;
}

// Bump with revisions to public/data/ngsl_vocab.json.
export const vocabularyRevision = 4;

const requiredFields = ["id", "en", "vi", "ipa", "example_en", "example_vi"] as const;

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
    if (requiredFields.some((key) => typeof entry[key] !== "string") ||
      typeof entry.en !== "string" || !entry.en.trim() ||
      typeof entry.vi !== "string" || !entry.vi.trim() ||
      typeof entry.ipa !== "string" ||
      (entry.ipa.length > 0 && (!/^\/.+\/$/.test(entry.ipa) || entry.ipa.includes("?"))) ||
      entry.id !== `V-${String(index + 1).padStart(4, "0")}`) {
      throw new Error("Invalid NGSL entry fields or order.");
    }
    if (entry.def_en !== undefined && typeof entry.def_en !== "string") {
      throw new Error("def_en must be a string when present.");
    }
    return row as VocabularyEntry;
  });
}
