import { b2Grammar, completedSentence, sentenceLayers, tenses, type GrammarDifficulty } from "./spoken-grammar";

export type ReviewSection = "build" | "tenses" | "b2";
export type ReviewQuestion = {
  topic: string;
  difficulty: GrammarDifficulty;
  kind: "choice" | "fill" | "rewrite" | "order" | "identify";
  context: string;
  prompt: string;
  answer: string;
  example: string;
  options?: string[];
  explanation: string;
};

const layerRules = [
  "Khung cơ bản là chủ ngữ + động từ + tân ngữ.",
  "Trạng từ thường đứng trước động từ thường hoặc sau động từ be.",
  "Chọn giới từ phù hợp và đặt cụm nơi chốn sau phần chính của câu.",
  "Trong mẫu đang luyện, đặt cụm chỉ giờ hoặc thời điểm sau nơi chốn.",
  "Trong mẫu đang luyện, đặt ngày hoặc thứ sau cụm chỉ giờ.",
];
const layerParts = ["Tân ngữ", "Trạng từ", "Nơi chốn", "Giờ hoặc thời điểm", "Ngày hoặc thứ"];

function punctuate(text: string) {
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

function rotate<T>(items: T[], by: number) {
  const index = by % items.length;
  return [...items.slice(index), ...items.slice(0, index)];
}

export function grammarReview(section: ReviewSection): ReviewQuestion[] {
  const difficulties = ["easy", "medium", "hard"] as const;
  const lessons = section === "tenses" ? tenses : b2Grammar;
  return Array.from({ length: 100 }, (_, index) => {
    const band = index < 34 ? 0 : index < 67 ? 1 : 2;
    const difficulty = difficulties[band];
    const kind = (["choice", "fill", "rewrite", "order", "identify"] as const)[index % 5];
    if (section === "build") {
      const layerIndex = (Math.floor(index / 5) + index % 5) % sentenceLayers.length;
      const layer = sentenceLayers[layerIndex];
      const examples = layer.exercises.filter((exercise) => exercise.difficulty === difficulty);
      const { cue, chunks } = examples[Math.floor(index / 5) % examples.length];
      const example = punctuate(chunks.join(" "));
      const swapped = [chunks[1], chunks[0], ...chunks.slice(2)];
      const wrong = punctuate(swapped.join(" "));
      const hidden = chunks.length - 1;
      const frame = punctuate(chunks.map((chunk, i) => i === hidden ? "___" : chunk).join(" "));
      const base = { topic: layer.title, context: cue, difficulty, example, explanation: layerRules[layerIndex] };
      if (kind === "order") return { ...base, kind, prompt: "Xếp các cụm thành câu.", answer: example, options: swapped };
      if (kind === "fill") return { ...base, kind, prompt: frame, answer: chunks[hidden] };
      if (kind === "rewrite") return { ...base, kind, prompt: wrong, answer: example };
      if (kind === "identify") {
        const focus = layerIndex === 1 ? (["am", "is", "are", "was", "were"].includes(chunks[1]) ? 2 : 1) : hidden;
        return { ...base, kind, prompt: punctuate(chunks.map((chunk, i) => i === focus ? `[${chunk}]` : chunk).join(" ")),
          answer: layerParts[layerIndex], options: rotate(layerParts, index) };
      }
      return { ...base, kind: "choice", prompt: "Chọn câu có trật tự phù hợp với mẫu đang luyện.", answer: example, options: rotate([example, wrong], index) };
    }

    const lesson = lessons[section === "tenses" ? index % lessons.length : (Math.floor(index / 5) + index % 5) % lessons.length];
    const questions = lesson.questions.filter((question) => question.difficulty === difficulty);
    const selectable = kind === "choice" || kind === "rewrite"
      ? questions.filter(({ options, answer }) => options.some((option) => option !== answer)) : questions;
    const pool = selectable.length ? selectable : questions;
    const question = pool[Math.floor(index / lessons.length) % pool.length];
    const example = completedSentence(question.frame, question.answer);
    const incorrect = question.options.find((option) => option !== question.answer);
    const base = { topic: lesson.title, context: question.scene, difficulty, example,
      explanation: `${lesson.title}. ${lesson.whenToUse[0]} Đối chiếu với câu mẫu bên dưới.` };
    if (kind === "rewrite" && incorrect) return { ...base, kind, prompt: completedSentence(question.frame, incorrect), answer: example };
    if (kind === "order") {
      const words = example.replace(/[.!?]$/, "").split(/\s+/);
      return { ...base, kind, prompt: "Xếp các từ thành câu.", answer: example, options: rotate(words, 2).reverse() };
    }
    if (kind === "identify") {
      return { ...base, kind, prompt: completedSentence(question.frame, `[${question.answer}]`), answer: lesson.title,
        options: rotate([lesson.title, ...lessons.filter((entry) => entry !== lesson).slice(0, 2).map(({ title }) => title)], index) };
    }
    if (kind === "fill") return { ...base, kind, prompt: question.frame, answer: question.answer };
    if (!incorrect) return { ...base, kind: "fill", prompt: question.frame, answer: question.answer };
    return { ...base, kind: "choice", prompt: question.frame, answer: question.answer, options: rotate([...new Set([question.answer, ...question.options])], index) };
  });
}
