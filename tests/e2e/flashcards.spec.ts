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
  await expect(back.getByRole("button", { name: "Chưa biết", exact: true })).toBeEnabled();
  await back.getByRole("button", { name: "Chưa biết", exact: true }).click();
  await expect(page.getByText(/^Ôn lại:/)).toBeVisible();
  await expect(front.getByRole("heading", { name: second.vi_hint, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Danh sách chưa biết", exact: true }).click();
  await expect(page.locator(".deck-list").getByText(first.en, { exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Danh sách chưa biết", exact: true }).click();
  await expect(page.locator(".deck-list").getByText(first.en, { exact: true })).toBeVisible();
});

test("Từ vựng riêng, ôn thẻ chưa biết và trắc nghiệm cập nhật tiến độ", async ({ page, request }) => {
  const response = await request.get("/data/ngsl_vocab.json");
  expect(response.ok()).toBe(true);
  const vocabulary = await response.json();
  expect(vocabulary).toHaveLength(3000);
  const [first, second] = vocabulary;

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/flashcards");
  await expect(page.getByText(/1000 câu/)).toBeVisible();
  await page.getByRole("button", { name: "Thêm" }).click();
  await page.getByRole("link", { name: "Từ vựng" }).waitFor({ state: "visible" });
  await page.getByRole("link", { name: "Từ vựng" }).click();
  await expect(page).toHaveURL(/\/vocabulary$/);
  const front = page.getByRole("region", { name: "Mặt trước" });
  const back = page.getByRole("region", { name: "Mặt sau" });
  const ratings = page.getByRole("group", { name: "Tự đánh giá" });
  await expect(page.getByText(/3000 từ/)).toBeVisible();
  await expect(front.getByRole("heading", { name: first.en, exact: true })).toBeVisible();
  await expect(front.getByText(first.ipa, { exact: true })).toBeVisible();
  await expect(front.getByRole("button", { name: "Nghe phát âm" })).toBeVisible();
  await expect(front.getByRole("button", { name: "Bật mic" })).toHaveCount(0);
  await expect(front.getByRole("button", { name: "Đã biết" })).toHaveCount(0);
  await front.getByRole("checkbox", { name: "Tôi đã nói một câu chứa từ này" }).check();
  await front.getByRole("button", { name: "Xem nghĩa" }).click();
  await expect(back.getByRole("heading", { name: first.vi, exact: true })).toBeVisible();
  await expect(back.getByText(`Từ loại: ${first.part_of_speech}`, { exact: true })).toBeVisible();
  await expect(back.getByText(first.example_en, { exact: true })).toBeVisible();
  await ratings.getByRole("button", { name: "Chưa biết", exact: true }).click();
  await expect(front.getByRole("heading", { name: second.en, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".deck-list").getByText(first.en, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trắc nghiệm" }).click();
  const quiz = page.getByRole("region", { name: "Câu hỏi trắc nghiệm" });
  await expect(quiz.getByRole("heading", { name: first.en, exact: true })).toBeVisible();
  await expect(quiz.getByRole("button")).toHaveCount(4);
  await quiz.getByRole("button").filter({ hasNotText: first.vi }).first().click();
  await expect(quiz.getByRole("status")).toContainText("Đã thêm vào thẻ chưa biết.");
  await page.getByRole("button", { name: "Flashcard", exact: true }).click();
  await front.getByRole("checkbox", { name: "Tôi đã nói một câu chứa từ này" }).check();
  await ratings.getByRole("button", { name: "Đã biết", exact: true }).click();
  await expect(page.getByText("Bạn đã ôn hết thẻ chưa biết trong lượt này.")).toBeVisible();
  await page.getByRole("button", { name: "Danh sách", exact: true }).click();
  await page.getByRole("button", { name: "Tất cả", exact: true }).click();
  await page.getByRole("searchbox").fill(vocabulary.at(-1).en);
  await expect(page.locator(".deck-list").getByText(vocabulary.at(-1).en, { exact: true })).toBeVisible();
});

test("Kiểm tra mốc chọn ngẫu nhiên câu đã đánh dấu biết và chỉ hiện gợi ý tiếng Việt", async ({ page }) => {
  await page.goto("/flashcards");
  await expect(page.getByText(/1000 câu/)).toBeVisible();

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("envi-speak");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("events", "readwrite");
      const events = transaction.objectStore("events");
      const now = Date.now();
      for (let index = 0; index < 50; index += 1) {
        events.add({
          id: `milestone-test-${index + 1}`,
          profileId: "guest",
          device_id: "playwright",
          ts: new Date(now - index).toISOString(),
          type: "review_rated",
          payload: {
            v: 1,
            sentence_id: `S-${String(index + 1).padStart(4, "0")}`,
            rating: 3,
          },
        });
      }
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onerror = () => { db.close(); reject(transaction.error); };
    };
  }));
  await page.reload();

  await expect(page.getByText("50 câu đã biết", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Học thêm 10 câu mới" }).click();
  await expect(page.getByText("Thẻ 1 / 10")).toBeVisible();
  await page.getByRole("button", { name: "Kiểm tra mốc" }).click();
  await expect(page.getByRole("heading", { name: "Mốc 50 câu đã biết" })).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu kiểm tra 10 câu" }).click();
  await expect(page.locator(".milestone-question h2[lang='vi']")).toBeVisible();
  await expect(page.locator(".milestone-question h2[lang='en']")).toHaveCount(0);
});

test("Thẻ học vừa màn hình điện thoại mà không bị thanh điều hướng che", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/flashcards");
  const card = page.getByRole("region", { name: "Mặt trước" });
  await expect(card).toBeVisible();
  await expect(page.getByRole("button", { name: "Danh sách chưa biết", exact: true })).toHaveCount(0);

  const cardBox = await card.boundingBox();
  const navigationBox = await page.getByRole("navigation", { name: "Điều hướng chính" }).boundingBox();
  if (!cardBox || !navigationBox) throw new Error("Không đo được bố cục thẻ học trên điện thoại.");
  expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(navigationBox.y - 8);

  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
});
