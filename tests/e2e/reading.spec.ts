import { expect, test } from "@playwright/test";
import passages from "../../data/reading_passages.json";
import { getReadingGrammarFocus } from "../../src/lib/reading-grammar";

test("Reading: đọc, áp dụng ngữ pháp, trả lời và lưu hai cụm để ôn", async ({ page }) => {
  await page.addInitScript(() => {
    speechSynthesis.speak = (utterance) => {
      setTimeout(() => utterance.onend?.(new SpeechSynthesisEvent("end", { utterance })), 120);
    };
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const output = context.createMediaStreamDestination();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0.08, context.currentTime + 0.9);
      oscillator.connect(gain).connect(output);
      oscillator.start();
      return output.stream;
    };
  });

  const passage = passages[0];
  const grammarFocus = getReadingGrammarFocus(passage.id);
  await page.goto("/reading");
  await expect(page.getByRole("heading", { name: passage.title })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Bài đọc" }).locator("option")).toHaveCount(90);
  await expect(page.getByRole("region", { name: "Ngữ pháp vận dụng" })).toContainText(grammarFocus.title);
  await expect(page.getByText(grammarFocus.example, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trả lời câu hỏi" }).click();
  const fields = page.locator(".reading-question");
  const questions = [...passage.questions, grammarFocus];
  await expect(fields).toHaveCount(4);
  await page.getByText("Xem lại bài đọc và ngữ pháp", { exact: true }).click();
  await expect(page.getByRole("region", { name: "Ngữ pháp vận dụng" })).toContainText(grammarFocus.example);
  for (const [index, question] of questions.entries()) {
    const wrongFirst = index === 0 ? (question.answer + 1) % question.options.length : question.answer;
    await fields.nth(index).getByRole("radio").nth(wrongFirst).check();
  }
  await page.getByRole("button", { name: "Kiểm tra và tiếp tục" }).click();
  await expect(page.getByText("Đáp án chưa đúng. Xem lại bài đọc và mục ngữ pháp rồi thử lại.")).toBeVisible();
  await fields.first().getByRole("radio").nth(passage.questions[0].answer).check();
  await page.getByRole("button", { name: "Kiểm tra và tiếp tục" }).click();
  await expect(page.getByRole("heading", { name: "Tóm tắt bằng lời của bạn" })).toBeVisible();
  await expect(page.locator("ol[lang=en] li")).toHaveCount(3);

  await page.getByRole("button", { name: "Bật mic" }).click();
  const stop = page.getByRole("button", { name: "Dừng ghi" });
  await expect(stop).toBeVisible();
  await page.waitForTimeout(1_400);
  await stop.click();
  await page.getByRole("button", { name: "Lưu lượt nói" }).click();
  await expect(page.getByRole("heading", { name: "Đã thêm 2 cụm vào Reflex" })).toBeVisible();
  await page.getByRole("link", { name: "Ôn trong Cụm từ phản xạ" }).click();
  await expect(page).toHaveURL(/\/flashcards$/);
  await page.goto(`/speak/${passage.id}-C1`);
  await expect(page).toHaveURL(/\/speak\/R-001-C1$/);
  await expect(page.getByRole("button", { name: "Nghe câu mẫu" })).toBeVisible();
});

test("P7: mở được Shadowing mới và biến cố Mission khi AI tắt", async ({ page }) => {
  await page.goto("/shadowing");
  const lessons = page.getByRole("combobox", { name: "Bài audio" });
  await expect(lessons.locator("option")).toHaveCount(60);
  await lessons.selectOption("59");
  const player = page.locator("audio").first();
  await expect(player).toHaveAttribute("src", "/shadowing/companion-060.wav");
  await expect.poll(() => player.evaluate((element: HTMLAudioElement) => element.duration)).toBeGreaterThan(0);

  const aiRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/conversation")) aiRequests.push(request.url());
  });
  await page.goto("/conversation");
  await page.getByRole("button", { name: "Mission" }).click();
  const missions = page.getByRole("combobox", { name: "Nhiệm vụ" });
  await expect(missions.locator("option")).toHaveCount(60);
  await missions.selectOption("59");
  await page.getByRole("button", { name: "Nói thêm chi tiết" }).click();
  await expect(page.getByText("How will you change the plan?", { exact: false })).toBeVisible();
  expect(aiRequests).toEqual([]);
});
