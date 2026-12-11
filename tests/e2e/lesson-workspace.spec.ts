import { expect, test } from "@playwright/test";

const routes = ["/flashcards", "/pronunciation", "/conversation", "/shadowing", "/spoken-grammar", "/vocabulary"];

for (const width of [1440, 390, 360]) {
  test(`six lesson layouts fit the ${width}px viewport`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width < 1000 ? 844 : 900 });
    for (const route of routes) {
      await page.goto(route);
      await expect(page.locator("main .lesson-workspace h1")).toBeVisible();
      if (route === "/flashcards" || route === "/vocabulary") await expect(page.locator(".deck-workspace")).toBeVisible();
      if (route === "/vocabulary") {
        await page.getByRole("button", { name: "Danh sách", exact: true }).click();
        await expect(page.locator(".deck-list li").first()).toBeVisible();
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width !== 360) await page.screenshot({ path: testInfo.outputPath(`${route.slice(1)}-${width}.png`) });
    }
    await page.getByRole("button", { name: "Xem chi tiết", exact: true }).nth(1).click();
    await expect(page.locator("#vocabulary-detail")).toBeInViewport();
    if (width < 1000) {
      await expect(page.getByRole("navigation", { name: "Điều hướng chính" })).toBeVisible();
      await page.getByRole("button", { name: "Thêm", exact: true }).click();
      await expect(page.locator("#mobile-more-sheet")).toBeVisible();
      await page.getByRole("button", { name: "Đóng", exact: true }).click();
      await expect(page.locator("#mobile-more-sheet")).toBeHidden();
    }
  });
}
