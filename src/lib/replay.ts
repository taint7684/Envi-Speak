export type Rating = 1 | 2 | 3 | 4;

export interface ReviewRatedEvent {
  id: string;
  device_id: string;
  ts: string;
  type: "review_rated";
  payload: {
    v: 1;
    sentence_id: string;
    rating: Rating;
  };
}

export interface ReviewProjection {
  sentenceId: string;
  reviewCount: number;
  latestRating: Rating;
  lastReviewedAt: string;
  lastEventId: string;
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function orderEventsForReplay<T extends ReviewRatedEvent>(
  input: readonly T[],
): T[] {
  const unique = new Map<string, T>();

  for (const event of input) {
    const previous = unique.get(event.id);
    if (
      previous &&
      (previous.device_id !== event.device_id ||
        previous.ts !== event.ts ||
        previous.type !== event.type ||
        previous.payload.v !== event.payload.v ||
        previous.payload.sentence_id !== event.payload.sentence_id ||
        previous.payload.rating !== event.payload.rating)
    ) {
      throw new Error(`Conflicting event content for UUID ${event.id}.`);
    }
    if (!Number.isFinite(Date.parse(event.ts))) {
      throw new Error(`Event ${event.id} has an invalid timestamp.`);
    }
    if (!previous) unique.set(event.id, event);
  }

  return [...unique.values()].sort((left, right) => {
    const byTimestamp = Date.parse(left.ts) - Date.parse(right.ts);
    if (byTimestamp !== 0) return byTimestamp;
    const byDevice = compareText(
      left.device_id.toLowerCase(),
      right.device_id.toLowerCase(),
    );
    return byDevice || compareText(left.id.toLowerCase(), right.id.toLowerCase());
  });
}

export function replayReviewState(
  input: readonly ReviewRatedEvent[],
): ReviewProjection[] {
  const projection = new Map<string, ReviewProjection>();

  for (const event of orderEventsForReplay(input)) {
    const sentenceId = event.payload.sentence_id;
    const current = projection.get(sentenceId);

    projection.set(sentenceId, {
      sentenceId,
      reviewCount: (current?.reviewCount ?? 0) + 1,
      latestRating: event.payload.rating,
      lastReviewedAt: event.ts,
      lastEventId: event.id,
    });
  }

  return [...projection.values()].sort((left, right) =>
    compareText(left.sentenceId, right.sentenceId),
  );
}
