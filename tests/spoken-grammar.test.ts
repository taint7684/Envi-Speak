import { describe, expect, it } from "vitest";
import { arrangeChunks, b2Grammar, completedSentence, normalizeGrammarAnswer, sentenceLayers, tenses } from "../src/lib/spoken-grammar";

describe("spoken grammar content", () => {
  it("provides 50 gradually harder sentence-building tasks for every layer", () => {
    expect(sentenceLayers.map(({ exercises }) => exercises.length)).toEqual([50, 50, 50, 50, 50]);
    expect(sentenceLayers[4].exercises[0].chunks).toEqual(["I", "usually", "drink", "tea", "at home", "at seven", "on Mondays"]);
    expect(sentenceLayers[1].exercises[7].chunks).toEqual(["The room", "was", "very", "warm"]);
    const chunks = sentenceLayers[4].exercises[0].chunks;
    expect(arrangeChunks(chunks).map((index) => chunks[index])).toEqual([...chunks].reverse());
  });

  it("provides 50 varied, levelled exercises and explanations for every tense and B2 lesson", () => {
    expect(tenses).toHaveLength(6);
    expect(b2Grammar).toHaveLength(5);
    for (const item of [...tenses, ...b2Grammar]) {
      expect(item.questions).toHaveLength(50);
      expect(new Set(item.questions.map(({ frame }) => frame)).size).toBe(50);
      expect(item.uses.length).toBeGreaterThanOrEqual(3);
      expect(item.speak).toBeTruthy();
      expect(item.explanations).toHaveLength(3);
      expect(item.questions.filter(({ difficulty }) => difficulty === "easy")).toHaveLength(15);
      expect(item.questions.filter(({ difficulty }) => difficulty === "medium")).toHaveLength(21);
      expect(item.questions.filter(({ difficulty }) => difficulty === "hard")).toHaveLength(14);
      for (const question of item.questions) {
        expect(question.frame.match(/___/g)).toHaveLength(1);
        if (question.mode === "fill") {
          expect(question.options).toHaveLength(0);
        } else {
          expect(new Set(question.options).size).toBe(3);
          expect(question.options.filter((option) => option === question.answer)).toHaveLength(1);
        }
        expect(completedSentence(question.frame, question.answer)).not.toContain("___");
      }
      expect(item.questions.filter(({ mode }) => mode === "choice")).toHaveLength(14);
      expect(item.questions.filter(({ mode }) => mode === "fill")).toHaveLength(14);
      expect(item.questions.filter(({ mode }) => mode === "correction")).toHaveLength(12);
      expect(item.questions.filter(({ mode }) => mode === "completion")).toHaveLength(10);
    }
  });

  it("normalizes case, punctuation, and repeated spaces for typed answers", () => {
    expect(normalizeGrammarAnswer("  Usually,  he   checks! ")).toBe("usually he checks");
  });
});
