import { expect, test } from "@playwright/test";

test("Picture Talk keeps the active photo visible and switchable", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/picture-talk");

  const picture = page.locator(".picture-reference");
  const image = picture.locator("img");
  await expect(page.getByRole("heading", { name: "Picture Talk" })).toBeVisible();
  await expect(picture).toHaveCSS("position", "sticky");
  expect(await page.locator(".picture-workspace").evaluate((element) =>
    getComputedStyle(element).gridTemplateColumns.split(" ").length,
  )).toBe(2);

  await page.getByRole("combobox", { name: "Bộ ảnh" }).selectOption("1");
  await expect(image).toHaveAttribute("alt", "A family sharing dinner around a table indoors");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => picture.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(112);
  await expect(image).toBeInViewport();
});
