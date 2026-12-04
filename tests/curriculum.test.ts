import { describe, expect, it } from "vitest";
import { getDayPlan } from "../src/lib/curriculum";

const emptyStats = { completedSentenceIds: [], knownWords: 1200 };
const profile = {
  interests: ["Bản thân & routine"],
  role: "IT" as const,
  dailyMinutes: 30 as const,
};

describe("getDayPlan", () => {
  it.each([
    [1, "G1", 1, 1, 1],
    [30, "G1", 5, 5, 1],
    [31, "G2", 5, 5, 1],
    [90, "G3", 13, 13, 1],
    [91, "G4", 13, 13, 1],
    [135, "G4", 20, 7, 2],
    [136, "G5", 20, 7, 2],
    [180, "G5", 26, 13, 2],
  ])(
    "maps day %i to its curriculum week, topic, round and phase",
    (day, phaseId, weekIndex, topicId, round) => {
      const plan = getDayPlan(day, emptyStats, profile);
      expect(plan).toMatchObject({
        dayIndex: day,
        phaseId,
        weekIndex,
        topicId,
        round,
        contentLabel: "[MOCK]",
      });
    },
  );

  it("chooses the next uncompleted sentence deterministically", () => {
    const first = getDayPlan(1, emptyStats, profile);
    const next = getDayPlan(
      1,
      {
        ...emptyStats,
        completedSentenceIds: ["MOCK-S-0001", "MOCK-S-0002"],
      },
      profile,
    );

    expect(first.nextSentence?.id).toBe("MOCK-S-0001");
    expect(next.nextSentence?.id).toBe("MOCK-S-0003");
    expect(next.interestMatched).toBe(true);
    expect(next.dailyMinutes).toBe(30);
    expect(next.estimatedNewWordTarget).toBe(11);
  });

  it.each([0, 181, 1.5])("rejects invalid day index %s", (day) => {
    expect(() => getDayPlan(day, emptyStats, profile)).toThrow(RangeError);
  });
});
