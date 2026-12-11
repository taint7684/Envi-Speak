import { expect, test } from "@playwright/test";

const batchPath = /\/data\/batch\d+_from_pdf\.json$/;
const oldCacheName = "envi-speak-shell-v6";

test("Cụm từ phản xạ hợp nhất 1.000 câu và chuyển hướng Reflex cũ", async ({ page }) => {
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
  await expect(page).toHaveURL(/\/flashcards$/);
  await expect(page.getByRole("heading", { name: "Cụm từ phản xạ" })).toBeVisible();
  await expect(page.getByText(/1000 câu/)).toBeVisible();
  const learningNav = page.getByRole("navigation", { name: "Chọn bài luyện" });
  await expect(learningNav.getByRole("link", { name: "Reflex" })).toHaveCount(0);
  await expect(learningNav.getByRole("link", { name: "Cụm từ phản xạ" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Kiểm tra mốc" })).toBeVisible();
  expect(fetchedBatches.size).toBe(10);
  await page.getByRole("button", { name: "Học từ câu đầu PDF" }).click();
  await expect(page.getByText("Lái xe cẩn thận.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Danh sách", exact: true }).click();
  const cards = page.locator(".deck-list li");
  expect(await cards.count()).toBeGreaterThanOrEqual(20);
  await expect(cards.first().getByRole("button", { name: "Luyện thẻ này" })).toBeVisible();
  await expect(cards.first().getByRole("link", { name: "Luyện sâu 6 bước" })).toHaveAttribute("href", "/speak/S-0001");
  const storedIds = await page.evaluate(() => new Promise<string[]>((resolve, reject) => {
    const request = indexedDB.open("envi-speak");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const keys = db.transaction("sentences", "readonly").objectStore("sentences").getAllKeys();
      keys.onerror = () => { db.close(); reject(keys.error); };
      keys.onsuccess = () => { db.close(); resolve(keys.result.map(String)); };
    };
  }));
  expect(storedIds).toEqual(Array.from({ length: 1000 }, (_, index) => `S-${String(index + 1).padStart(4, "0")}`));
  await expect(page.getByRole("searchbox")).toBeVisible();
  expect(hydrationErrors).toEqual([]);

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
  await expect(page.getByRole("heading", { name: "Cụm từ phản xạ" })).toBeVisible();
  await expect(page.getByText(/1000 câu/)).toBeVisible();
  await expect.poll(() => page.evaluate((cacheName) => caches.has(cacheName), oldCacheName)).toBe(false);
  expect(hydrationErrors).toEqual([]);

  await page.goto("/");
  const start = page.getByRole("link", { name: "Bắt đầu", exact: true });
  await expect(start).toHaveCount(1);
  expect((await start.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
});

test("Picture Talk tải cả 52 ảnh thật từ Pexels", async ({ page }) => {
  await page.goto("/picture-talk");
  const set = page.getByRole("combobox", { name: "Bộ ảnh" });
  await expect(set.locator("option")).toHaveCount(52);
  const photo = page.locator("figure img");

  for (let index = 0; index < 52; index += 1) {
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
