import { expect, test } from "@playwright/test";

test("B2 assessment saves microphone evidence and listener notes separately", async ({ page }) => {
  let aiRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/conversation") aiRequests++;
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const out = context.createMediaStreamDestination();
      const source = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0.09;
      source.connect(gain).connect(out);
      source.start();
      return out.stream;
    };
  });
  await page.goto("/milestones");
  const open = page.getByRole("button", { name: "Đánh giá", exact: true });
  await open.click();
  await expect(page.getByRole("heading", { name: "Cổng đánh giá B2" })).toBeVisible();
  await page.getByRole("button", { name: "Bật mic" }).click();
  const stop = page.getByRole("button", { name: "Dừng ghi" });
  await expect(stop).toBeVisible();
  await page.waitForTimeout(600);
  await stop.click();
  await page.getByRole("button", { name: "Lưu lượt nói" }).click();
  await expect(page.locator('audio[aria-label="Bản ghi bằng chứng"]')).toBeVisible();
  await page.getByRole("button", { name: /Tương tác đời sống/ }).click();
  await page.getByLabel("Thời lượng cuộc trò chuyện (phút)").fill("16");
  for (const box of await page.getByRole("checkbox").all()) await box.check();
  await page.getByLabel("Bằng chứng từ người đối thoại hoặc người nghe").fill("The conversation partner confirmed the examples.");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("button", { name: /Tương tác đời sống.*Đang tích lũy/ })).toBeVisible();
  await expect(page.getByText("Đủ tiêu chí theo bằng chứng đã lưu")).toBeVisible();
  await page.reload();
  await open.click();
  await expect(page.locator('audio[aria-label="Bản ghi bằng chứng"]')).toBeVisible();
  await page.getByRole("button", { name: /Họp BA\/IT/ }).click();
  await expect(page.getByRole("combobox", { name: "Bài kiểm tra" }).locator("option")).toHaveCount(5);
  await page.getByRole("button", { name: /Tốc độ phản xạ/ }).click();
  await expect(page.getByRole("combobox", { name: "Bài kiểm tra" }).locator("option")).toHaveCount(3);
  await page.getByRole("button", { name: /Độ dễ hiểu/ }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(3);
  expect(aiRequests).toBe(0);
});

for (const [label, size] of Object.entries({ desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } })) {
  for (const theme of ["light", "dark"] as const) {
    test(`Ảnh cổng B2 – ${label} ${theme}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/milestones");
      await page.getByRole("button", { name: "Đánh giá", exact: true }).click();
      await expect(page.getByRole("button", { name: "Bật mic" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/b2-assessment-${label}-${theme}.png`, fullPage: true });
    });
  }
}
