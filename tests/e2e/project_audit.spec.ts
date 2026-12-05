import { expect, test } from "@playwright/test";

const batchPath = /\/data\/batch\d+_from_pdf\.json$/;
const oldCacheName = "envi-speak-shell-v6";

test("Reflex nạp đủ 856 câu thật từ localhost và thay catalog cũ", async ({ page }) => {
  const fetchedBatches = new Set<string>();
  const hydrationErrors: string[] = [];
  page.on("response", (response) => {
    const { pathname } = new URL(response.url());
    if (batchPath.test(pathname) && response.ok()) fetchedBatches.add(pathname);
  });
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    if (/hydrat/i.test(error.message)) hydrationErrors.push(error.message);
  });

  // Simulate an extension adding a class before React hydrates the root.
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.documentElement) return;
      document.documentElement.classList.add("mdl-js");
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });

  await page.goto("/reflex");
  await page.waitForTimeout(2_000);
  await expect(page.getByRole("status")).toHaveText("856 câu");
  await expect(page.getByText(/Choose file|Nhập bộ câu trên thiết bị|\[MOCK\]/i)).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);

  const cards = page.locator(".sentence-list article");
  expect(await cards.count()).toBeGreaterThanOrEqual(20);
  await expect(cards.first().getByRole("link")).toHaveAttribute("href", /\/speak\/S-\d{4}$/);
  await expect(cards.first().locator('.sentence-cue[lang="en"]')).toBeVisible();
  await expect(page.locator(".sentence-hint")).toHaveCount(0);
  expect(fetchedBatches.size).toBe(10);
  expect(hydrationErrors).toEqual([]);
  expect(await cards.first().locator("button, a").evaluateAll(
    (buttons) => buttons.every((button) => {
      const { width, height } = button.getBoundingClientRect();
      return width >= 44 && height >= 44;
    }),
  )).toBe(true);

  const firstCard = cards.first();
  const borderColor = () => firstCard.evaluate((card) => getComputedStyle(card).borderColor);
  const restingBorder = await borderColor();
  await firstCard.hover();
  await expect.poll(borderColor).not.toBe(restingBorder);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: "docs/screenshots/reflex_fixed.png" });
  await cards.first().getByRole("button", { name: "Xem gợi ý" }).click();
  await expect(cards.first().locator('.sentence-hint[lang="vi"]')).toBeVisible();

  await page.evaluate(async (cacheName) => {
    const oldCache = await caches.open(cacheName);
    await oldCache.put("/reflex", new Response("Old Reflex shell"));
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open("envi-speak");
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction("sentences", "readwrite");
        transaction.objectStore("sentences").put({ id: "legacy-mock" });
        transaction.oncomplete = () => { db.close(); resolve(); };
        transaction.onerror = () => { db.close(); reject(transaction.error); };
      };
    });
  }, oldCacheName);

  await page.reload();
  await expect(page.getByRole("status")).toHaveText("856 câu");
  await expect.poll(() => page.evaluate((cacheName) => caches.has(cacheName), oldCacheName)).toBe(false);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  expect(hydrationErrors).toEqual([]);

  await page.goto("/");
  const start = page.getByRole("link", { name: "Bắt đầu", exact: true });
  await expect(start).toHaveCount(1);
  expect((await start.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(58);
});

test("Picture Talk tải cả 16 ảnh thật từ Pexels", async ({ page }) => {
  await page.goto("/picture-talk");
  const set = page.getByRole("combobox", { name: "Bộ ảnh" });
  await expect(set.locator("option")).toHaveCount(16);
  const photo = page.locator("figure img");

  for (let index = 0; index < 16; index += 1) {
    await set.selectOption(String(index));
    await expect(photo).toHaveAttribute("src", /^https:\/\/images\.pexels\.com\//);
    await photo.scrollIntoViewIfNeeded();
    await expect.poll(() => photo.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }

  await set.selectOption("0");
  await expect.poll(() => photo.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("figcaption a")).toHaveAttribute("href", /^https:\/\/www\.pexels\.com\/photo\//);
  await page.screenshot({ path: "docs/screenshots/picture_talk_fixed.png" });
});
