import { expect, test } from "@playwright/test";

test("Shadowing giữ player khi giao diện cập nhật và xử lý lỗi phát tại chỗ", async ({ page }) => {
  await page.route("**/api/youtube?*", (route) => route.fulfill({ json: { embeddable: true } }));
  await page.route("https://www.youtube.com/iframe_api", (route) => route.fulfill({
    contentType: "application/javascript",
    body: `window.YT = { Player: class {
      constructor(node, options) {
        window.playerStarts = (window.playerStarts || 0) + 1;
        window.playerOffset = options.playerVars.start;
        window.failPlayer = () => options.events.onError({ data: 150 });
        node.textContent = "Player kiểm thử";
        this.node = node;
        setTimeout(() => options.events.onReady({ target: this }), 0);
      }
      getAvailablePlaybackRates() { if (!this.node.isConnected) throw new Error("Stale player"); return [1, 1.25]; }
      setPlaybackRate() {}
      destroy() { this.node.remove(); }
    } };`,
  }));
  await page.goto("/shadowing");
  await page.getByPlaceholder("Dán link YouTube vào đây").fill("https://www.youtube.com/watch?v=erjMqola4fQ&t=10s");
  await page.getByRole("button", { name: "Mở video" }).click();
  await expect(page.getByText("Player kiểm thử")).toBeVisible();
  await expect(page.getByText(/tốc độ: 1, 1.25/)).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, "playerStarts"))).toBe(1);
  expect(await page.evaluate(() => Reflect.get(window, "playerOffset"))).toBe(10);
  await page.evaluate(() => Reflect.get(window, "failPlayer")());
  await expect(page.getByText(/YouTube chưa phát được/)).toBeVisible();
  await expect(page.locator("audio")).toBeVisible();
});
