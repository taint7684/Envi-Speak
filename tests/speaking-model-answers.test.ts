import { expect, test } from "vitest";
import { speakingModelAnswer } from "../src/lib/speaking-model-answers";
import { speakingTopics } from "../src/lib/speaking-topics";

test("the daily speaking bank has a full model answer for every level and question", () => {
  const examples = new Set<string>();
  speakingTopics.forEach(({ levels }, topic) => levels.forEach((questions, level) => questions.forEach(({ chunk }, index) => {
    const answer = speakingModelAnswer(topic, level, index, chunk);
    expect(answer).not.toMatch(/…|___/);
    expect(answer.trim().split(/\s+/).length).toBeGreaterThan(18);
    examples.add(answer);
  })));
  expect(examples.size).toBe(450);
});
