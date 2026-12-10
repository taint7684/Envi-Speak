import { expect, test } from "@playwright/test";
import { b2Grammar, completedSentence, tenses } from "../../src/lib/spoken-grammar";

test("Ngữ pháp: xây câu và học đủ 50 bài cho sáu thì, năm chủ điểm B2", async ({ page }) => {
  const ai: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/conversation") ai.push(request.url());
  });
  await page.goto("/practice");
  await page.getByRole("navigation", { name: "Chọn bài luyện" }).getByRole("link", { name: "Ngữ pháp nói" }).click();
  await expect(page).toHaveURL(/\/spoken-grammar$/);
  const select = page.getByRole("combobox", { name: "Chọn bài ngữ pháp" });
  await expect(select.locator("option")).toHaveCount(6);
  await select.selectOption("4");
  const buildItems = page.getByTestId("grammar-build-item");
  await expect(buildItems).toHaveCount(50);
  const firstBuildItem = buildItems.first();
  const pieces = firstBuildItem.locator('[aria-label^="Cụm để chọn cho câu"]');
  for (const part of ["I", "usually", "drink", "tea", "at home", "at seven", "on Mondays"]) {
    await pieces.getByRole("button", { name: part, exact: true }).click();
  }
  await page.getByRole("button", { name: "Kiểm tra 50 câu" }).click();
  await expect(page.getByText(/Đúng 1\/50/).first()).toBeVisible();
  await expect(firstBuildItem.locator(".grammar-result")).toContainText("Đúng");
  await expect(buildItems.nth(1).locator(".grammar-result")).toContainText("Chưa làm");
  await expect(page.getByRole("button", { name: "Bài tiếp theo" })).toHaveCount(0);

  await page.getByRole("button", { name: "6 thì để nói" }).click();
  await expect(select.locator("option")).toHaveCount(7);
  for (const [i, lesson] of tenses.entries()) {
    await select.selectOption(String(i));
    await expect(page.getByText(lesson.uses[0].example, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Bỏ qua lý thuyết/ }).click();
    await expect(page.getByTestId("grammar-question-item")).toHaveCount(50);
    await expect(page.getByText("Câu 1 / 50", { exact: true })).toBeVisible();
  }
  await select.selectOption("0");
  await page.getByRole("button", { name: /Bỏ qua lý thuyết/ }).click();
  const firstQuestion = page.getByTestId("grammar-question-item").nth(0);
  const firstQuestionData = tenses[0].questions[0];
  const wrongAnswer = firstQuestionData.options.find((option) => option !== firstQuestionData.answer)!;
  await firstQuestion.getByRole("button", { name: wrongAnswer, exact: true }).click();
  const secondQuestion = page.getByTestId("grammar-question-item").nth(1);
  await secondQuestion.getByRole("button", { name: tenses[0].questions[1].answer, exact: true }).click();
  const fillIndex = tenses[0].questions.findIndex(({ mode }) => mode === "fill");
  const fillQuestion = tenses[0].questions[fillIndex];
  await page.getByRole("textbox", { name: `Câu ${fillIndex + 1}: điền từ còn thiếu` })
    .fill(`  ${fillQuestion.answer.toUpperCase()} `);
  await page.getByRole("button", { name: "Kiểm tra 50 câu" }).click();
  await expect(page.getByText(/Đúng 2\/50 · Sai 1 · Chưa làm 47/).first()).toBeVisible();
  await expect(firstQuestion.locator(".grammar-explanation")).toContainText("Đáp án đúng");
  await expect(firstQuestion.getByText(completedSentence(firstQuestionData.frame, firstQuestionData.answer), { exact: true })).toBeVisible();
  await expect(secondQuestion.locator(".grammar-explanation")).toContainText("Đúng");
  await expect(page.getByTestId("grammar-question-item").nth(fillIndex).locator(".grammar-explanation")).toContainText("Đúng");

  await page.getByRole("button", { name: "Ngữ pháp B2", exact: true }).click();
  await expect(select.locator("option")).toHaveCount(6);
  for (const [i, lesson] of b2Grammar.entries()) {
    await select.selectOption(String(i));
    await expect(page.getByText(lesson.uses[0].example, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Bỏ qua lý thuyết/ }).click();
    await expect(page.getByTestId("grammar-question-item")).toHaveCount(50);
  }
  await expect(page.getByRole("button", { name: "Bật mic" })).toHaveCount(0);
  expect(ai).toEqual([]);
});

test("Grammar fill-in answers are checked with the full set", async ({ page }) => {
  await page.goto("/spoken-grammar");
  await page.getByRole("button", { name: "6 thì để nói" }).click();
  const select = page.getByRole("combobox", { name: "Chọn bài ngữ pháp" });
  await select.selectOption("0");
  await page.getByRole("button", { name: /Bỏ qua lý thuyết/ }).click();

  const fillIndex = tenses[0].questions.findIndex(({ mode }) => mode === "fill");
  const question = tenses[0].questions[fillIndex];
  const input = page.getByRole("textbox", { name: `Câu ${fillIndex + 1}: điền từ còn thiếu` });
  await expect(input).toBeVisible();
  await input.fill(`  ${question.answer.toUpperCase()} `);
  await page.getByRole("button", { name: "Kiểm tra 50 câu" }).click();
  const result = page.getByTestId("grammar-question-item").nth(fillIndex).locator(".grammar-explanation");
  await expect(result).toContainText("Đúng");
  await expect(result).toContainText(completedSentence(question.frame, question.answer));
});

for (const [size, viewport] of Object.entries({ desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } })) {
  for (const theme of ["light", "dark"] as const) {
    test(`Ảnh Ngữ pháp nói · ${size} ${theme}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/spoken-grammar");
      if (theme === "dark") await page.getByRole("button", { name: "Giao diện tối" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.getByRole("combobox", { name: "Chọn bài ngữ pháp" }).selectOption("4");
      await expect(page.getByRole("heading", { name: "Lắp câu" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/spoken-grammar-${size}-${theme}.png`, fullPage: true });
      if (size === "desktop" && theme === "light") {
        for (const [name, slug] of [["6 thì để nói", "tenses"], ["Ngữ pháp B2", "b2"]]) {
          await page.getByRole("button", { name, exact: true }).click();
          await expect(page.getByRole("heading", { name: "Công thức và cách dùng" })).toBeVisible();
          await page.screenshot({ path: `docs/screenshots/spoken-grammar-${slug}.png`, fullPage: true });
        }
      }
    });
  }
}
