import { appendEvent } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";

export type WordStatus = "seen" | "understood" | "produced";

export async function appendWordStatus(
  status: WordStatus,
  { word, sentenceId }: { word: string; sentenceId?: string },
): Promise<void> {
  const profileId = await getActiveProfileId();
  await appendEvent(profileId, `word_${status}`, {
    v: 1,
    word,
    ...(sentenceId ? { sentence_id: sentenceId } : {}),
  });
}

export async function appendGrammarAttempt({
  sentenceId,
  structure,
  ok,
}: {
  sentenceId: string;
  structure: string;
  ok: boolean;
}): Promise<void> {
  const profileId = await getActiveProfileId();
  await appendEvent(profileId, "grammar_attempt", {
    v: 1,
    sentence_id: sentenceId,
    structure,
    ok,
  });
}
