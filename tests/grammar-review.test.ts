import { describe, expect, it } from "vitest";
import { grammarReview } from "../src/lib/grammar-review";
import { normalizeGrammarAnswer } from "../src/lib/spoken-grammar";

describe("mixed grammar practice", () => {
  for (const [section, topicCount] of [["build", 5], ["tenses", 6], ["b2", 5]] as const) {
    it(`covers ${section} in 100 graded, answerable items`, () => {
      const questions = grammarReview(section);
      expect(questions).toHaveLength(100);
      expect(new Set(questions.map(({ topic }) => topic)).size).toBe(topicCount);
      expect(new Set(questions.map(({ kind }) => kind)).size).toBe(5);
      expect(questions.map(({ difficulty }) => difficulty)).toEqual([
        ...Array(34).fill("easy"), ...Array(33).fill("medium"), ...Array(33).fill("hard"),
      ]);
      for (const question of questions) {
        expect(question.answer.trim()).not.toBe("");
        expect(question.example.trim()).not.toBe("");
        if (question.kind === "order") {
          expect(normalizeGrammarAnswer(question.options!.join(" ")).split(" ").sort())
            .toEqual(normalizeGrammarAnswer(question.answer).split(" ").sort());
        } else if (question.options) {
          expect(new Set(question.options).size).toBeGreaterThan(1);
          expect(question.options).toContain(question.answer);
        }
      }
    });
  }
});
