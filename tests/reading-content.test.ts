import { describe, expect, it } from "vitest";
import passages from "../data/reading_passages.json";
import vocabulary from "../data/ngsl_vocab.json";
import { getReadingGrammarFocus, readingGrammarFocuses } from "../src/lib/reading-grammar";
import { b2Grammar, sentenceLayers, tenses } from "../src/lib/spoken-grammar";

const irregularForms: Record<string, string> = {
  am: "be", are: "be", been: "be", being: "be", is: "be", was: "be", were: "be",
  had: "have", did: "do", does: "do", done: "do", went: "go", gone: "go",
  made: "make", took: "take", taken: "take", left: "leave", felt: "feel",
  kept: "keep", said: "say", told: "tell", wrote: "write", written: "write",
  read: "read", found: "find", thought: "think", brought: "bring", bought: "buy",
  came: "come", saw: "see", seen: "see", gave: "give", given: "give",
  knew: "know", known: "know", got: "get", ran: "run", sat: "sit",
  stood: "stand", slept: "sleep", lost: "lose", sent: "send", spent: "spend",
  built: "build", met: "meet", paid: "pay", led: "lead", became: "become",
  began: "begin", begun: "begin", chose: "choose", chosen: "choose",
  drove: "drive", driven: "drive", ate: "eat", eaten: "eat", fell: "fall",
  grew: "grow", ridden: "ride", rose: "rise", swam: "swim", wore: "wear",
  would: "will", could: "can", should: "shall", might: "may",
  understood: "understand", children: "child", spoke: "speak", sold: "sell",
  better: "good", best: "good", farther: "far", further: "far",
  earlier: "early", easier: "easy", happier: "happy", safer: "safe",
  closer: "close", later: "late", latest: "late", heard: "hear",
  planned: "plan", putting: "put", sitting: "sit", stopped: "stop",
};

const grammarAndFunctionWords = new Set([
  "my", "me", "an", "their", "them", "our", "us", "him", "her", "theo",
]);

function isInProjectVocabulary(word: string, vocabularyWords: Set<string>) {
  if (vocabularyWords.has(word) || grammarAndFunctionWords.has(word)) return true;
  const root = irregularForms[word];
  if (root && vocabularyWords.has(root)) return true;

  const candidates = [
    word.endsWith("ies") ? `${word.slice(0, -3)}y` : "",
    word.endsWith("ied") ? `${word.slice(0, -3)}y` : "",
    word.endsWith("ing") ? word.slice(0, -3) : "",
    word.endsWith("ing") ? `${word.slice(0, -3)}e` : "",
    word.endsWith("ed") ? word.slice(0, -2) : "",
    word.endsWith("ed") ? word.slice(0, -1) : "",
    word.endsWith("es") ? word.slice(0, -2) : "",
    word.endsWith("s") ? word.slice(0, -1) : "",
    word.endsWith("er") ? word.slice(0, -2) : "",
    word.endsWith("est") ? word.slice(0, -3) : "",
  ];
  return candidates.some((candidate) => candidate && vocabularyWords.has(candidate));
}

describe("Reading content", () => {
  it("keeps 90 graded articles and distributes all 16 grammar targets", () => {
    expect(passages).toHaveLength(90);
    expect(passages.filter(({ level }) => level === "A2")).toHaveLength(30);
    expect(passages.filter(({ level }) => level === "B1")).toHaveLength(30);
    expect(passages.filter(({ level }) => level === "B2")).toHaveLength(30);
    expect(readingGrammarFocuses).toHaveLength(16);

    const coverage = new Map(readingGrammarFocuses.map(({ id }) => [id, 0]));
    const coverageByLevel = new Map(["A2", "B1", "B2"].map((level) => [
      level,
      new Map(readingGrammarFocuses.map(({ id }) => [id, 0])),
    ]));
    for (const passage of passages) {
      expect(passage.paragraphs).toHaveLength(3);
      expect(passage.questions).toHaveLength(3);
      const wordCount = passage.paragraphs.join(" ").match(/[a-z]+(?:'[a-z]+)?/gi)?.length ?? 0;
      expect(wordCount).toBeGreaterThanOrEqual(150);
      expect(wordCount).toBeLessThanOrEqual(300);
      const focus = getReadingGrammarFocus(passage.id);
      coverage.set(focus.id, (coverage.get(focus.id) ?? 0) + 1);
      const levelCoverage = coverageByLevel.get(passage.level)?.get(focus.id);
      coverageByLevel.get(passage.level)?.set(focus.id, (levelCoverage ?? 0) + 1);
      expect(focus.options).toHaveLength(3);
      expect(new Set(focus.options).size).toBe(3);
      expect(focus.answer).toBeGreaterThanOrEqual(0);
      expect(focus.answer).toBeLessThan(focus.options.length);
    }
    expect([...coverage.values()].every((count) => count === 5 || count === 6)).toBe(true);
    expect([...coverageByLevel.values()].every((level) => [...level.values()].every((count) => count > 0))).toBe(true);
    for (const id of ["conditionals", "passive", "relative-clauses", "connectors", "hedging"]) {
      const examples = passages
        .map(({ id: passageId }) => getReadingGrammarFocus(passageId))
        .filter((focus) => focus.id === id)
        .map(({ example }) => example);
      expect(new Set(examples).size).toBeGreaterThanOrEqual(4);
    }
  });

  it("keeps Reading and grammar practice within the 3,000-word list plus a 5% limit", () => {
    const vocabularyWords = new Set(vocabulary.map(({ en }) => en.toLowerCase()));
    const english = passages.flatMap((passage) => {
      const focus = getReadingGrammarFocus(passage.id);
      return [
        passage.title,
        ...passage.paragraphs,
        ...passage.questions.flatMap(({ question, options }) => [question, ...options]),
        ...passage.summary,
        ...passage.chunks,
        focus.example,
        focus.question,
        ...focus.options,
      ];
    });
    const grammarExamples = [...tenses, ...b2Grammar].flatMap((lesson) => [
      ...lesson.uses.map(({ example }) => example),
      ...lesson.questions.flatMap(({ scene, frame, answer, options }) => [scene, frame, answer, ...options]),
    ]);
    const sentenceBuilding = sentenceLayers.flatMap((layer) =>
      layer.exercises.flatMap(({ cue, chunks }) => [cue, ...chunks]),
    );
    const allEnglish = [...english, ...grammarExamples, ...sentenceBuilding]
      .join(" ").toLowerCase().replace(/[’‘]/g, "'");
    const expandedEnglish = allEnglish
      .replace(/\bwon't\b/g, "will not")
      .replace(/\bcan't\b/g, "can not")
      .replace(/\b([a-z]+)'t\b/g, "$1 not")
      .replace(/\b([a-z]+)'m\b/g, "$1 am")
      .replace(/\b([a-z]+)'re\b/g, "$1 are")
      .replace(/\b([a-z]+)'ve\b/g, "$1 have")
      .replace(/\b([a-z]+)'ll\b/g, "$1 will")
      .replace(/\b([a-z]+)'d\b/g, "$1 would")
      .replace(/\b([a-z]+)'s\b/g, "$1 is");
    const tokens = expandedEnglish.match(/[a-z]+/g) ?? [];
    const outsideVocabulary = tokens.filter((word) => !isInProjectVocabulary(word, vocabularyWords));

    expect(outsideVocabulary.length / tokens.length).toBeLessThanOrEqual(0.05);
  });
});
