import { expect, test } from "@playwright/test";

for (const width of [1366, 1920]) {
  test(`AI Speaking fits the core practice in the first viewport at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 1080 });
    await page.goto("/ai-speaking");
    await expect(page.getByRole("heading", { name: "AI Speaking", exact: true })).toBeVisible();
    const controls = [
      page.locator(".ai-speaking-question h2"),
      page.getByRole("button", { name: "Bật mic", exact: true }),
      page.getByLabel("Bạn đã nói — có thể sửa trực tiếp"),
      page.getByRole("button", { name: "Tự đối chiếu", exact: true }),
    ];
    for (const control of controls) await expect(control).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.screenshot({ path: testInfo.outputPath(`ai-speaking-${width}.png`) });
    await controls[2].fill("I work as a business analyst.");
    await controls[3].click();
    await expect(page.getByRole("button", { name: "Câu tiếp theo", exact: true })).toBeInViewport({ ratio: 1 });
  });
}

test("Reading renders one passage with intact word spacing at 768px", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/reading");
  await expect(page.locator(".read-aloud-text")).toHaveCount(1);
  await expect(page.getByText("I wanted to leave home on time.", { exact: true })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
});

test("AI Speaking changes the complete sample with the selected level", async ({ page }) => {
  await page.goto("/ai-speaking");
  for (const [index, opening] of ["I smile and say", "Last month", "People often focus"].entries()) {
    const settings = page.locator(".speaking-task-settings:has(.speaking-picker)");
    if ((await settings.getAttribute("open")) === null) await settings.locator("summary").click();
    await page.getByLabel("Trình độ", { exact: true }).selectOption(String(index));
    await settings.locator("summary").click();
    const panel = page.locator(".speaking-model-panel");
    if ((await panel.getAttribute("open")) === null) await panel.locator("summary").click();
    await expect(panel.locator(".speaking-model-answer p")).toContainText(opening);
  }
});

test("Mobile routes stay within the viewport and the feature menu opens Notebook", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const route of ["/", "/practice", "/ai-speaking", "/picture-talk", "/conversation", "/shadowing", "/pronunciation", "/flashcards", "/vocabulary", "/spoken-grammar", "/reading", "/progress", "/notebook", "/guide", "/settings", "/milestones", "/study-plan"]) {
    await page.goto(route);
    await expect(page.locator("main h1:visible").first(), route).toBeVisible({ timeout: 15_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(360);
    if (["/ai-speaking", "/progress", "/notebook", "/guide"].includes(route)) {
      await page.screenshot({ path: testInfo.outputPath(`mobile-${route.slice(1)}.png`) });
    }
  }
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  const menu = page.getByRole("dialog", { name: "Các chức năng" });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Sổ tay" }).click();
  await expect(page).toHaveURL(/\/notebook$/);
  await expect(menu).toBeHidden();
});

test("Mobile AI Speaking shows the prompt and mic, then accepts a transcript", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/ai-speaking");
  await expect(page.locator(".ai-speaking-question h2")).toBeInViewport();
  await expect(page.getByRole("button", { name: "Bật mic", exact: true })).toBeInViewport({ ratio: 1 });
  await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill("I explain what I do and ask about their work.");
  await page.getByRole("button", { name: "Tự đối chiếu", exact: true }).click();
  await expect(page.getByRole("button", { name: "Câu tiếp theo", exact: true })).toBeVisible();
});
