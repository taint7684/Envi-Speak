import { describe, expect, it } from "vitest";
import { reflexRating, replaySchedule } from "../src/lib/scheduler";
import type { ReviewRatedEvent } from "../src/lib/replay";

describe("Reflex FSRS", () => {
  it("replays a retry and late review into the same due date", () => {
    const first: ReviewRatedEvent = {
      id: "a", ts: "2026-12-01T00:00:00Z", device_id: "x", type: "review_rated",
      payload: { v: 1, sentence_id: "S-0001", rating: 3 },
    };
    const second: ReviewRatedEvent = {
      ...first, id: "b", ts: "2026-12-02T00:00:00Z",
    };
    expect(replaySchedule([second, first, first])).toEqual(replaySchedule([first, second]));
    expect(replaySchedule([first]).get("S-0001")?.due.getTime()).toBeGreaterThan(Date.parse(first.ts));
  });

  it("uses the hint and measured onset when mapping self-assessment", () => {
    expect(reflexRating(4, 1000, true)).toBe(1);
    expect(reflexRating(4, 6500, false)).toBe(1);
    expect(reflexRating(4, 5000, false)).toBe(2);
    expect(reflexRating(4, 2500, false)).toBe(3);
    expect(reflexRating(4, 1000, false)).toBe(4);
  });
});
