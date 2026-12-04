import { getLocalDb, type LocalEvent } from "@/lib/db";
import { replaySchedule } from "./scheduler";
import {
  replayReviewState,
  type Rating,
  type ReviewRatedEvent,
} from "@/lib/replay";

function isRating(value: unknown): value is Rating {
  return value === 1 || value === 2 || value === 3 || value === 4;
}

function toReviewEvent(event: LocalEvent): ReviewRatedEvent | null {
  if (event.type !== "review_rated") return null;
  const { v, sentence_id, rating } = event.payload;
  if (
    v !== 1 ||
    typeof sentence_id !== "string" ||
    !sentence_id ||
    !isRating(rating)
  ) {
    throw new Error(`Local review event ${event.id} has an invalid payload.`);
  }

  return {
    id: event.id,
    device_id: event.device_id,
    ts: event.ts,
    type: "review_rated",
    payload: { v: 1, sentence_id, rating },
  };
}

export async function getReviewProgress(profileId: string) {
  const events = await getLocalDb().events
    .where("profileId")
    .equals(profileId)
    .toArray();
  const reviewEvents = events
    .map(toReviewEvent)
    .filter((event): event is ReviewRatedEvent => event !== null);
  const reviews = replayReviewState(reviewEvents);
  const cards = replaySchedule(reviewEvents);
  const completedSentenceIds = new Set(
    reviews.map((review) => review.sentenceId),
  );
  const onsetLatencies: number[] = [];

  for (const event of events) {
    if (event.type !== "sentence_completed") continue;
    const sentenceId = event.payload.sentence_id;
    if (
      event.payload.v !== 1 ||
      typeof sentenceId !== "string" ||
      !sentenceId
    ) {
      throw new Error(
        `Local completion event ${event.id} has an invalid payload.`,
      );
    }
    completedSentenceIds.add(sentenceId);
    const latency = event.payload.onset_latency_ms;
    if (latency !== undefined && latency !== null) {
      if (typeof latency !== "number" || !Number.isFinite(latency) || latency < 0) {
        throw new Error(
          `Local completion event ${event.id} has an invalid onset latency.`,
        );
      }
      onsetLatencies.push(latency);
    }
  }

  return {
    reviews,
    cards,
    completedSentenceIds: [...completedSentenceIds].sort(),
    completedCount: completedSentenceIds.size,
    reviewCount: reviews.reduce((sum, review) => sum + review.reviewCount, 0),
    averageOnsetLatencyMs:
      onsetLatencies.length > 0
        ? Math.round(
            onsetLatencies.reduce((sum, latency) => sum + latency, 0) /
              onsetLatencies.length,
          )
        : null,
  };
}
