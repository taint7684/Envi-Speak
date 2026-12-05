import { readFileSync, statSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const publicOnly = process.argv.includes("--public");
const countOnly = process.argv.includes("--counts-only");
const errors = [];
const outside = new Map();
const vocabulary = read("data/vocabulary_3000.json");
const clean = (text) => text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replaceAll("’", "'");
const allowed = new Set(vocabulary.flat().map(clean));
const contractions = new Map(Object.entries({
  "can't": "can not", "won't": "will not", "shan't": "shall not",
  "let's": "let us", "i'm": "i am", "ain't": "am not",
}));
const tokenize = (text) => clean(text).match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];

function unlisted(token) {
  if (allowed.has(token)) return [];
  const expanded = contractions.get(token);
  if (expanded) return expanded.split(" ").filter((word) => !allowed.has(word));
  if (token.endsWith("n't") && allowed.has(token.slice(0, -3))) return [];
  const base = token.replace(/'(?:s|re|ve|ll|d|m)$/, "");
  return allowed.has(base) ? [] : [token];
}

function checkFields(group, id, fields, vocabularyExempt = false) {
  for (const value of fields.flat(Infinity)) {
    if (typeof value !== "string" || !value.trim()) {
      errors.push(`${group}/${id}: missing English text`);
      continue;
    }
    if (/[\uFFFD\u25A0\u25A1]/u.test(value)) errors.push(`${group}/${id}: damaged character`);
    if (countOnly || vocabularyExempt) continue;
    for (const word of new Set(tokenize(value).flatMap(unlisted))) {
      if (!outside.has(group)) outside.set(group, new Map());
      const found = outside.get(group);
      if (!found.has(word)) found.set(word, new Set());
      found.get(word).add(id);
    }
  }
}

function verifySet(name, rows, count, key = "id") {
  if (rows.length !== count) errors.push(`${name}: expected ${count}, got ${rows.length}`);
  if (rows.some((row) => !row[key]) || new Set(rows.map((row) => row[key])).size !== rows.length) {
    errors.push(`${name}: missing or duplicate ${key}`);
  }
}

if (vocabulary.length !== 3000 || new Set(vocabulary.map(([lemma]) => lemma)).size !== 3000) {
  errors.push("Vocabulary: expected 3,000 distinct lemmas");
}
const pdf = [];
if (!publicOnly) {
  for (let i = 1; i <= 10; i += 1) {
    try {
      pdf.push(...read(`public/data/batch${i}_from_pdf.json`));
    } catch {
      errors.push(`Missing or invalid local PDF batch ${i}`);
    }
  }
  verifySet("PDF", pdf, 856);
}
const generated = read("data/batch_ai_generated.json");
verifySet("Generated Reflex", generated, 144);
const sentences = [...pdf, ...generated];
verifySet("Reflex", sentences, publicOnly ? 144 : 1000);
const sentenceKey = (text) => clean(text).match(/[\p{L}\p{N}]+/gu)?.join(" ");
if (new Set(sentences.map(({ en }) => sentenceKey(en))).size !== sentences.length) {
  errors.push("Reflex: duplicate English sentences");
}
for (const row of pdf) {
  checkFields("PDF — Ngoại lệ giao tiếp", row.id, [row.en, row.vi_hint, row.cue_en ?? []], true);
}
for (const row of generated) {
  if (row.origin !== "ai_generated" || !(row.topic >= 1 && row.topic <= 13)) errors.push(`${row.id}: missing AI source or topic`);
  checkFields("Reflex AI", row.id, [row.en, row.cue_en]);
}

const pictures = read("data/picture_sets_P7.json");
verifySet("Picture Talk", pictures, 52);
if (new Set(pictures.map(({ image }) => image?.url)).size !== 52) errors.push("Picture Talk: duplicate image URL");
for (let topic = 1; topic <= 13; topic += 1) {
  if (pictures.filter((row) => row.topic === topic).length !== 4) errors.push(`Picture Talk topic ${topic}: expected 4 photos`);
}
for (const { id, scene, question, details, image } of pictures) {
  if (!/^https:\/\/images\.pexels\.com\/photos\//.test(image?.url) ||
      !/^https:\/\/www\.pexels\.com\/photo\//.test(image?.source) || !image?.credit ||
      !(image?.width > 0 && image?.height > 0) || details?.length !== 5) errors.push(`${id}: incomplete photo set`);
  checkFields("Picture Talk", id, [scene, question, details, image?.alt]);
}

const shadowing = read("data/shadowing_P7.json");
verifySet("Shadowing", shadowing, 60);
for (const { id, title, lines } of shadowing) {
  if (!Array.isArray(lines) || lines.length < 6 || lines.length > 10) errors.push(`${id}: expected 6–10 lines`);
  checkFields("Shadowing", id, [title, lines]);
  try {
    if (statSync(new URL(`public/shadowing/${id}.wav`, root)).size <= 44) errors.push(`${id}: empty audio`);
  } catch {
    errors.push(`${id}: WAV missing`);
  }
}

const missions = read("data/missions.json");
verifySet("Mission", missions, 60);
for (const { id, title, goal, opening, twist, followup } of missions) {
  checkFields("Mission", id, [title, goal, opening, twist, followup]);
}

const speaking = read("data/speaking_topics.json");
verifySet("AI Speaking", speaking, 30);
const speakingTerms = new Set(["demo", "it"]);
const speakingQuestions = speaking.flatMap(({ id, review_status: status, levels }) => {
  if (status !== "draft" || levels.length !== 3 || levels.some((level) => level.length !== 5)) {
    errors.push(`${id}: expected three draft levels with five questions each`);
  }
  return levels.flat().map((item, index) => {
    const fields = [item.question, item.model, item.chunk];
    if (!item.vi?.trim()) errors.push(`${id}: missing Vietnamese hint`);
    checkFields("AI Speaking", `${id}:${index + 1}`, fields, true);
    if (!countOnly) {
      const words = fields.flatMap(tokenize);
      const outside = words.flatMap(unlisted);
      const invalid = [...new Set(outside.filter((word) => !speakingTerms.has(word)))];
      if (invalid.length || outside.length > 0.05 * words.length) {
        errors.push(`${id}:${index + 1}: ${invalid.join(", ") || "IT vocabulary exceeds 5%"}`);
      }
    }
    return item.question;
  });
});
if (new Set(speakingQuestions).size !== 450) errors.push("AI Speaking: expected 450 distinct questions");

const reading = read("data/reading_passages.json");
verifySet("Reading", reading, 90);
if (new Set(reading.map(({ paragraphs }) => paragraphs.join(" "))).size !== reading.length) errors.push("Reading: duplicate passage");
for (const { id, title, level, paragraphs, chunks, questions, summary } of reading) {
  const story = paragraphs.join(" ");
  const words = tokenize(story).length;
  if (words < 150 || words > 300 || !["A2", "B1", "B2"].includes(level)) errors.push(`${id}: invalid reading length or level (${words})`);
  if (chunks.length !== 2 || new Set(chunks).size !== 2 || chunks.some((chunk) => !clean(story).includes(clean(chunk)))) {
    errors.push(`${id}: expected 2 distinct chunks found in the reading`);
  }
  if (questions.length < 3 || questions.length > 5 || summary.length !== 3 ||
      questions.some(({ options, answer }) => new Set(options).size !== 3 || !Number.isInteger(answer) ||
        !options[answer] || !clean(story).includes(clean(options[answer])))) {
    errors.push(`${id}: invalid quiz or summary checklist`);
  }
  checkFields("Reading", id, [title, paragraphs, chunks, summary,
    questions.map(({ question, options }) => [question, options])]);
}

console.log(`Reflex ${sentences.length} (PDF ${pdf.length}, AI ${generated.length}) | Picture Talk ${pictures.length} | Shadowing ${shadowing.length} | Mission ${missions.length} | Reading ${reading.length}`);
console.log(`AI Speaking ${speaking.length} chủ đề | ${speakingQuestions.length} câu hỏi nháp`);
if (pdf.length) console.log(`Ngoại lệ giao tiếp: ${pdf.length} câu PDF được miễn kiểm danh sách 3.000 từ.`);
for (const [group, words] of outside) {
  const affected = new Set([...words.values()].flatMap((ids) => [...ids]));
  errors.push(`${group}: ${words.size} distinct out-of-list forms in ${affected.size} records`);
  console.error(`[${group}]`, [...words].sort(([left], [right]) => left.localeCompare(right))
    .map(([word, ids]) => `${word}:${[...ids].join(",")}`).join(" "));
}
for (const error of errors) console.error(`ERROR: ${error}`);
if (errors.length) process.exitCode = 1;
