import { expect, test } from "@playwright/test";

test("Flashcards cho xem nghĩa, lật đáp án và lưu lịch ôn FSRS", async ({ page, request }) => {
  const response = await request.get("/data/batch1_from_pdf.json");
  expect(response.ok()).toBe(true);
  const [first, second] = await response.json() as { en: string; vi_hint: string }[];

  await page.addInitScript(() => {
    speechSynthesis.speak = (utterance) => {
      document.documentElement.dataset.sample = utterance.text;
    };
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const output = context.createMediaStreamDestination();
      const oscillator = context.createOscillator();
      oscillator.connect(output);
      oscillator.start();
      return output.stream;
    };
  });
  await page.goto("/flashcards");
  const front = page.getByRole("region", { name: "Mặt trước" });
  const back = page.getByRole("region", { name: "Mặt sau" });
  await expect(front.getByRole("heading", { name: first.vi_hint, exact: true })).toBeVisible();
  await expect(front.getByText(first.en, { exact: true })).toHaveCount(0);
  await expect(front.getByRole("button", { name: "Bật mic" })).toBeVisible();
  await front.getByRole("button", { name: "Bật mic" }).click();
  await expect(front.getByRole("button", { name: "Dừng ghi" })).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-sample", /./);
  await page.waitForTimeout(350);
  await front.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(back.getByRole("heading", { name: first.en, exact: true })).toBeVisible();
  await expect(back.getByText(first.vi_hint, { exact: true })).toBeVisible();
  await expect(back.locator("audio")).toBeVisible();
  await back.getByRole("button", { name: "Nói lại" }).click();
  await expect(front.getByRole("heading", { name: first.vi_hint, exact: true })).toBeVisible();
  await front.getByRole("button", { name: "Nghe Audio" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-sample", first.en);
  await front.getByRole("button", { name: "Xem kết quả" }).click();
  for (const button of ["Again", "Hard", "Good", "Easy"]) {
    await expect(back.getByRole("button", { name: button, exact: true })).toBeEnabled();
  }
  await back.getByRole("button", { name: "Good", exact: true }).click();
  await expect(front.getByRole("heading", { name: second.vi_hint, exact: true })).toBeVisible();
  await page.reload();
  await expect(front.getByRole("heading", { name: second.vi_hint, exact: true })).toBeVisible();
});
