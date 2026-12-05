import type { Sentence } from "./content";
import { getLocalDb } from "./db";

const levels = { A2: "L1", B1: "L2", B2: "L3" } as const;

export async function getCompletedReadingIds(profileId: string): Promise<Set<string>> {
  const events = await getLocalDb().events.where("profileId").equals(profileId).toArray();
  return new Set(events.flatMap(({ type, payload }) =>
    type === "reading_completed" && typeof payload.sentence_id === "string" ? [payload.sentence_id] : [],
  ));
}

export async function getReadingChunks(completed: ReadonlySet<string>): Promise<Sentence[]> {
  if (!completed.size) return [];
  const { default: passages } = await import("../../data/reading_passages.json");
  return passages.filter(({ id }) => completed.has(id)).flatMap((passage) =>
    passage.chunks.map((chunk, index) => ({
      id: `${passage.id}-C${index + 1}`,
      pack: passage.id,
      topic: passage.topic,
      round: passage.level === "B2" ? 2 : 1,
      layer: levels[passage.level as keyof typeof levels],
      cefr: passage.level,
      en: chunk,
      slots: [],
      cue_en: "Use this phrase to talk about something from your own life.",
      review_status: "draft",
      origin: "reading",
    })));
}
