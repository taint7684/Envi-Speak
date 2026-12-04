import { describe, expect, it } from "vitest";
import { northStar, studyDate } from "../src/lib/north-star";

describe("North Star", () => {
  it("cuts the Vietnamese study day at 03:00", () => {
    const before = Date.parse("2026-12-04T19:59:59Z");
    expect(studyDate(before + 1000)).toBe(studyDate(before) + 1);
  });
  it("counts only actual speaking events and keeps unavailable WPM empty", () => {
    const ts = "2026-12-04T01:00:00Z";
    const events = [
      { ts, type: "practice_recorded", payload: { speech_seconds: 190, onset_latency_ms: 800, layer: "L1" } },
      { ts, type: "review_rated", payload: { speech_seconds: 999 } },
      { ts, type: "real_world_completed", payload: {} },
    ];
    const now = Date.parse("2026-12-05T01:00:00Z");
    expect(northStar(events, now)).toMatchObject({
      totalSeconds: 190, dayIndex: 2, realWorld: 1, freeWpm: null,
      latency: [{ layer: "L1", ms: 800 }],
    });
  });
});
