import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const vocabulary = JSON.parse(fs.readFileSync(path.join(root, "public/data/ngsl_vocab.json"), "utf8"));
const vocab = new Set(vocabulary.map(({ en }) => String(en).toLocaleLowerCase("en").replace(/[^a-z]/g, "")));
const sources = [
  "data/reading_passages.json",
  "data/picture_sets_P7.json",
  "data/missions.json",
  "data/speaking_topics.json",
];
const allowedTextKeys = new Set([
  "question", "opening", "twist", "followup", "goal", "title", "scene",
  "details", "model", "chunk", "question", "en", "cue_en", "paragraph",
  "paragraphs", "summary", "options", "example", "chunks", "text", "answer",
]);
const words = new Map();
for (const source of sources) {
  const parsed = JSON.parse(fs.readFileSync(path.join(root, source), "utf8"));
  const visit = (value, key) => {
    if (typeof value === "string" && (allowedTextKeys.has(key) || key === "scene")) {
      for (const match of value.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) ?? []) {
        const word = match.toLocaleLowerCase("en").replace(/^'|'$/g, "");
        if (word.length >= 2) words.set(word, (words.get(word) ?? 0) + 1);
      }
    } else if (Array.isArray(value)) {
      value.forEach((item) => visit(item, key));
    } else if (value && typeof value === "object") {
      Object.entries(value).forEach(([childKey, child]) => visit(child, childKey));
    }
  };
  visit(parsed, "");
}
const forms = (word) => {
  const candidates = new Set([word]);
  if (word.endsWith("ies") && word.length > 4) candidates.add(`${word.slice(0, -3)}y`);
  if (word.endsWith("ing") && word.length > 5) {
    candidates.add(word.slice(0, -3));
    candidates.add(`${word.slice(0, -3)}e`);
  }
  if (word.endsWith("ed") && word.length > 4) {
    candidates.add(word.slice(0, -2));
    candidates.add(`${word.slice(0, -1)}e`);
  }
  if (word.endsWith("s") && word.length > 3) candidates.add(word.slice(0, -1));
  if (word.endsWith("er") && word.length > 4) candidates.add(word.slice(0, -2));
  if (word.endsWith("est") && word.length > 5) candidates.add(word.slice(0, -3));
  return [...candidates];
};
const outside = [...words.keys()].filter((word) => !forms(word).some((candidate) => vocab.has(candidate))).sort();
const total = words.size;
const percent = total ? Number((outside.length * 100 / total).toFixed(2)) : 0;
console.log(JSON.stringify({ vocabulary: vocabulary.length, uniqueContentWords: total, outsideVocabulary: outside.length, outsidePercent: percent, outsideSample: outside.slice(0, 100) }, null, 2));
