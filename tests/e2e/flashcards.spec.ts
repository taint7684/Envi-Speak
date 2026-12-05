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

test("Chuyển giữa PDF và NGSL, giữ mặt thẻ và lịch ôn riêng theo mã", async ({ page, request }) => {
  const [pdfResponse, vocabularyResponse] = await Promise.all([
    request.get("/data/batch1_from_pdf.json"), request.get("/data/ngsl_vocab.json"),
  ]);
  expect(pdfResponse.ok()).toBe(true);
  expect(vocabularyResponse.ok()).toBe(true);
  const [phrase] = await pdfResponse.json();
  const vocabulary = await vocabularyResponse.json();
  expect(vocabulary).toHaveLength(300);
  const [first, second] = vocabulary;
  const fetchedVocabulary: string[] = [];
  page.on("request", (req) => {
    if (new URL(req.url()).pathname === "/data/ngsl_vocab.json") fetchedVocabulary.push(req.url());
  });

  await page.goto("/flashcards");
  const pdf = page.getByRole("button", { name: /Giao tiếp phản xạ/ });
  const ngsl = page.getByRole("button", { name: /Từ vựng NGSL/ });
  const front = page.getByRole("region", { name: "Mặt trước" });
  const back = page.getByRole("region", { name: "Mặt sau" });
  await expect(front.getByRole("heading", { name: phrase.vi_hint, exact: true })).toBeVisible();
  expect(fetchedVocabulary).toHaveLength(0);

  await ngsl.click();
  await expect(ngsl).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/300 từ NGSL/)).toBeVisible();
  await expect(front.getByRole("heading", { name: first.vi, exact: true })).toBeVisible();
  await front.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(back.getByRole("heading", { name: first.en, exact: true })).toBeVisible();
  for (const field of ["ipa", "example_en", "example_vi"]) {
    await expect(back.getByText(first[field], { exact: true })).toBeVisible();
  }

  await pdf.click();
  await expect(front.getByRole("heading", { name: phrase.vi_hint, exact: true })).toBeVisible();
  await ngsl.click();
  await expect(back.getByRole("heading", { name: first.en, exact: true })).toBeVisible();
  await back.getByRole("button", { name: "Good", exact: true }).click();
  await expect(front.getByRole("heading", { name: second.vi, exact: true })).toBeVisible();

  await page.reload();
  await expect(front.getByRole("heading", { name: phrase.vi_hint, exact: true })).toBeVisible();
  await ngsl.click();
  await expect(front.getByRole("heading", { name: second.vi, exact: true })).toBeVisible();
  expect(fetchedVocabulary).toHaveLength(1);
});
