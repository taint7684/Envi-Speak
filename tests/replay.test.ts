import { describe, expect, it } from "vitest";
import {
  orderEventsForReplay,
  replayReviewState,
  type ReviewRatedEvent,
} from "../src/lib/replay";

function review(
  id: string,
  device_id: string,
  ts: string,
  sentence_id: string,
  rating: 1 | 2 | 3 | 4,
): ReviewRatedEvent {
  return {
    id,
    device_id,
    ts,
    type: "review_rated",
    payload: { v: 1, sentence_id, rating },
  };
}

describe("review event replay", () => {
  it("orders by timestamp, device ID, and event UUID", () => {
    const events = [
      review("c", "device-b", "2026-01-01T10:00:00.000Z", "S-1", 3),
      review("b", "device-a", "2026-01-01T10:00:00.000Z", "S-1", 2),
      review("a", "device-a", "2026-01-01T10:00:00.000Z", "S-1", 1),
    ];

    expect(orderEventsForReplay(events).map((event) => event.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(replayReviewState(events)[0]).toMatchObject({
      sentenceId: "S-1",
      reviewCount: 3,
      latestRating: 3,
      lastEventId: "c",
    });
  });

  it("deduplicates an exact retry and rejects a conflicting UUID", () => {
    const event = review(
      "event-1",
      "device-a",
      "2026-01-01T10:00:00.000Z",
      "S-1",
      3,
    );
    expect(replayReviewState([event, event])).toHaveLength(1);
    expect(() =>
      orderEventsForReplay([
        event,
        review(
          "event-1",
          "device-a",
          "2026-01-01T10:00:00.000Z",
          "S-2",
          3,
        ),
      ]),
    ).toThrow(/Conflicting event content/);
  });
});
