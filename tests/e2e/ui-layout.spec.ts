import { expect, test } from "@playwright/test";

test("light theme is the default even when the device prefers dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/spoken-grammar");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Giao diện tối" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("Vocabulary controls stay aligned and navigation remains usable across screen sizes", async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/vocabulary");
    await expect(page.getByRole("heading", { name: "Từ vựng" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Mặt trước" })).toBeVisible();
    await expect(page.locator(".flashcard-ipa")).not.toContainText("?");

    const views = await page.locator(".deck-views .button").evaluateAll((buttons) =>
      buttons.map((button) => {
        const { top, height } = button.getBoundingClientRect();
        return { top, height };
      }),
    );
    expect(new Set(views.map(({ top }) => top)).size).toBe(1);
    expect(new Set(views.map(({ height }) => height)).size).toBe(1);

    const ratings = await page.locator(".flashcard-ratings .button").evaluateAll((buttons) =>
      buttons.map((button) => {
        const { top, height, width } = button.getBoundingClientRect();
        return { top, height, width };
      }),
    );
    expect(ratings).toHaveLength(2);
    expect(ratings[0].top).toBe(ratings[1].top);
    expect(ratings[0].height).toBe(ratings[1].height);
    expect(ratings[0].width).toBe(ratings[1].width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true);

    const nav = page.locator(".learning-nav");
    await page.evaluate(() => window.scrollTo(0, 500));
    if (viewport.width <= 680) {
      await expect.poll(() => nav.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(62);
      expect(await nav.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
    } else {
      await expect.poll(() => nav.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(72);
    }
  }
});
