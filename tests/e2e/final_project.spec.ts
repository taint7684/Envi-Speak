import { expect, test } from "@playwright/test";

test("AI Speaking có 30 chủ đề, 3 tầng, 5 câu mỗi tầng và lưu ghi chú AI-off", async ({ page }) => {
  const aiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/conversation") aiRequests.push(request.url());
  });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Chọn bài luyện" }).getByRole("link", { name: "AI Speaking" }).click();
  await expect(page.getByRole("heading", { name: "AI Speaking" })).toBeVisible();
  const topic = page.getByLabel("Chủ đề", { exact: true });
  const level = page.getByRole("combobox", { name: "Trình độ", exact: true });
  const question = page.getByRole("combobox", { name: "Câu hỏi", exact: true });
  await expect(topic.locator("option")).toHaveCount(30);
  await expect(level.locator("option")).toHaveCount(3);
  await topic.selectOption("8");
  for (const index of ["0", "1", "2"]) {
    await level.selectOption(index);
    await expect(question.locator("option")).toHaveCount(5);
  }
  await question.selectOption("1");
  await expect(page.locator("section.sentence-card > p[lang=en]")).toContainText("check what a requirement means");
  await expect(page.getByRole("button", { name: "Luyện thường" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Bản chép hoặc ý chính").fill("Could you give me an example?");
  await page.getByLabel("Ghi chú hoặc cụm để ôn").fill("check what a requirement means");
  await page.getByRole("button", { name: "Lưu để ôn" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu vào ghi chú ôn tập.");
  await page.reload();
  await topic.selectOption("8");
  await level.selectOption("2");
  await question.selectOption("1");
  await expect(page.getByLabel("Ghi chú hoặc cụm để ôn")).toHaveValue("check what a requirement means");
  expect(aiRequests).toEqual([]);
});

test("ConnectionGate khóa khi endpoint mất kết nối và mở lại đúng câu", async ({ page, context }) => {
  await page.goto("/ai-speaking");
  const topic = page.getByLabel("Chủ đề", { exact: true });
  await topic.selectOption("8");
  await page.getByLabel("Ghi chú hoặc cụm để ôn").fill("I need to keep this draft.");
  await context.setOffline(true);
  await expect(page.getByRole("heading", { name: "Đang chờ kết nối mạng" })).toBeVisible();
  await expect(topic).toBeHidden();
  await context.setOffline(false);
  await expect(topic).toHaveValue("8");
  await expect(page.getByLabel("Ghi chú hoặc cụm để ôn")).toHaveValue("I need to keep this draft.");
  await page.route("**/api/connection", (route) => route.fulfill({ status: 503, body: "unavailable" }));
  await expect(page.getByRole("heading", { name: "Đang chờ kết nối mạng" })).toBeVisible({ timeout: 12_000 });
  await page.unroute("**/api/connection");
  await page.getByRole("button", { name: "Kiểm tra lại" }).click();
  await expect(topic).toBeVisible();
});

for (const layout of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  for (const theme of ["light", "dark"] as const) {
    test(`Ảnh AI Speaking và Phát âm · ${layout.width} · ${theme}`, async ({ page }) => {
      await page.setViewportSize(layout);
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/ai-speaking");
      await expect(page.getByRole("heading", { name: "AI Speaking" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/final-speaking-${layout.width}-${theme}.png`, fullPage: true });
      await page.getByRole("navigation", { name: "Chọn bài luyện" }).getByRole("link", { name: "Phát âm" }).click();
      await expect(page.getByRole("heading", { name: "Phát âm" })).toBeVisible();
      await expect(page.getByRole("combobox").locator("option")).toHaveCount(10);
      await expect(page.getByRole("button", { name: "Nghe mẫu" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Bật mic" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/final-pronunciation-${layout.width}-${theme}.png`, fullPage: true });
    });
  }
}

test("Mất mạng giữa lượt dừng mic và giữ bản ghi nháp trong Dexie", async ({ page, context }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0.09;
      tone.connect(gain).connect(destination);
      tone.start();
      return destination.stream;
    };
  });
  await page.goto("/pronunciation");
  await page.getByRole("button", { name: "Bật mic" }).click();
  await expect(page.getByRole("button", { name: "Dừng ghi" })).toBeVisible();
  await page.waitForTimeout(700);
  await context.setOffline(true);
  await expect(page.getByRole("heading", { name: "Đang chờ kết nối mạng" })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByRole("button", { name: "Lưu lượt nói" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Lưu lượt nói" })).toBeVisible();
  await page.getByRole("button", { name: "Lưu lượt nói" }).click();
  await expect(page.getByText("Đã lưu lượt nói.")).toBeVisible();
});
