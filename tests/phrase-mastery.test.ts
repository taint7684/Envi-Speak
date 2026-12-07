import { describe, expect, it } from "vitest";
import {
  getKnownPhraseCount,
  getNewPhrasesLearnedToday,
  getNextPhraseMilestone,
  matchesSpokenPhrase,
  parsePhraseMilestoneResult,
  pickRandomKnownPhrases,
  PHRASE_MILESTONE_PASS_SCORE,
  PHRASE_MILESTONE_TEST_SIZE,
  type PhraseCandidate,
} from "../src/lib/phrase-mastery";
import type { LocalEvent } from "../src/lib/db";

function phrase(id: number): PhraseCandidate {
  return { id: `S-${id}`, en: `Phrase ${id}.`, vi_hint: `Câu ${id}.` };
}

describe("phrase mastery checks", () => {
  it("counts only phrases explicitly rated as known", () => {
    expect(
      getKnownPhraseCount([
        { latestRating: 1 },
        { latestRating: 2 },
        { latestRating: 3 },
        { latestRating: 4 },
      ]),
    ).toBe(2);
  });

  it("counts first reviews within the project's 03:00 Vietnam study day", () => {
    const now = new Date("2026-12-06T05:00:00.000Z");
    expect(
      getNewPhrasesLearnedToday(
        [
          { reviewCount: 1, lastReviewedAt: "2026-12-06T04:30:00.000Z" },
          { reviewCount: 2, lastReviewedAt: "2026-12-06T04:40:00.000Z" },
          { reviewCount: 1, lastReviewedAt: "2026-12-05T19:30:00.000Z" },
        ],
        now,
      ),
    ).toBe(1);
  });

  it("requires each reached 50-phrase milestone once and otherwise shows the next threshold", () => {
    expect(getNextPhraseMilestone(0, new Set())).toBe(50);
    expect(getNextPhraseMilestone(50, new Set())).toBe(50);
    expect(getNextPhraseMilestone(70, new Set([50]))).toBe(100);
    expect(getNextPhraseMilestone(100, new Set([50]))).toBe(100);
    expect(getNextPhraseMilestone(100, new Set([50, 100]))).toBe(150);
    const allPassed = new Set(Array.from({ length: 20 }, (_, index) => (index + 1) * 50));
    expect(getNextPhraseMilestone(1000, allPassed)).toBeNull();
  });

  it("samples distinct known phrases without replacement", () => {
    const known = Array.from({ length: 50 }, (_, index) => phrase(index + 1));
    const picked = pickRandomKnownPhrases(known, PHRASE_MILESTONE_TEST_SIZE, () => 0.5);
    expect(picked).toHaveLength(PHRASE_MILESTONE_TEST_SIZE);
    expect(new Set(picked.map(({ id }) => id)).size).toBe(PHRASE_MILESTONE_TEST_SIZE);
    expect(picked.every(({ id }) => known.some((candidate) => candidate.id === id))).toBe(true);
  });

  it("normalizes punctuation and capitalization but still checks the spoken words", () => {
    expect(matchesSpokenPhrase("I'm fine, thank you.", "i’m fine thank you")).toBe(true);
    expect(matchesSpokenPhrase("How was the movie?", "How was movie")).toBe(false);
  });

  it("parses a completed 10-phrase milestone test", () => {
    const event: LocalEvent = {
      id: "event-id",
      profileId: "guest",
      device_id: "device-id",
      ts: "2026-12-06T00:00:00.000Z",
      type: "phrase_milestone_test",
      payload: {
        v: 1,
        milestone: 50,
        question_count: 10,
        question_ids: Array.from({ length: 10 }, (_, index) => `S-${index + 1}`),
        first_try_correct: PHRASE_MILESTONE_PASS_SCORE,
        mean_onset_ms: 1800,
        passed: true,
      },
    };

    expect(parsePhraseMilestoneResult(event)).toMatchObject({
      milestone: 50,
      firstTryCorrect: 8,
      passed: true,
    });
  });
});
