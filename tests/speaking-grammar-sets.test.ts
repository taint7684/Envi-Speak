import { expect, test } from "vitest";
import { drawGrammarSet, formats, grammarTopics, usesCourseVocabulary, type Exercise } from "../src/lib/speaking-grammar-sets";
import { getSpeakingTheory } from "../src/lib/speaking-grammar-theory";

test("16 topics produce fresh sets of 15 with varied exercises", () => {
  const seenFormats = new Set<string>();
  for (let topic = 0; topic < grammarTopics.length; topic++) {
    let previous: Exercise[] = [];
    for (let run = 0; run < 20; run++) {
      const rows = drawGrammarSet([topic], 15, previous);
      expect(rows).toHaveLength(15);
      expect(rows.map(({ difficulty }) => difficulty)).toEqual([...Array(6).fill("easy"), ...Array(6).fill("medium"), ...Array(3).fill("hard")]);
      expect(new Set(rows.map(({ example }) => example)).size).toBe(15);
      expect(rows.some(({ example }) => previous.some((row) => row.example === example))).toBe(false);
      expect(new Set(rows.map(({ format }) => format)).size).toBeGreaterThanOrEqual(3);
      for (const row of rows) {
        seenFormats.add(row.format);
        expect(usesCourseVocabulary(row.example), row.example).toBe(true);
      }
      previous = rows;
    }
    expect(getSpeakingTheory(topic).examples).toHaveLength(3);
    expect(getSpeakingTheory(topic).dialogue).toHaveLength(3);
    for (const line of [...getSpeakingTheory(topic).examples, ...getSpeakingTheory(topic).dialogue]) {
      expect(usesCourseVocabulary(line), line).toBe(true);
    }
  }
  expect(seenFormats).toEqual(new Set(formats));
});

test("mixed sets have 30 items and the test balances all 16 topics", () => {
  for (const [start, count] of [[0, 5], [5, 6], [11, 5]]) {
    const rows = drawGrammarSet(Array.from({ length: count }, (_, i) => start + i), 30);
    expect(rows).toHaveLength(30);
    expect(new Set(rows.map(({ topicId }) => topicId)).size).toBe(count);
    const next = drawGrammarSet(Array.from({ length: count }, (_, i) => start + i), 30, rows);
    expect(next.some(({ example }) => rows.some((row) => row.example === example))).toBe(false);
  }
  const rows = drawGrammarSet(Array.from({ length: 16 }, (_, i) => i), 24, [], true);
  const counts = Array.from({ length: 16 }, (_, i) => rows.filter(({ topicId }) => topicId === i).length);
  expect(counts.every((count) => count === 1 || count === 2)).toBe(true);
  const next = drawGrammarSet(Array.from({ length: 16 }, (_, i) => i), 24, rows, true);
  expect(next.some(({ example }) => rows.some((row) => row.example === example))).toBe(false);
});
