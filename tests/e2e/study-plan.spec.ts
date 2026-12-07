import { expect, test } from "@playwright/test";

test("builds a three-hour plan from the sidebar study reference", async ({ page }) => {
  await page.goto("/study-plan");

  await expect(page.getByRole("heading", { name: "Tham khảo cách học" })).toBeVisible();
  await expect(page.locator(".sidebar").getByRole("link", { name: "Tham khảo cách học" })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".learning-nav").getByRole("link", { name: "Tham khảo cách học" })).toHaveCount(0);

  await page.getByLabel("Thời gian học mỗi ngày (giờ)").fill("3");
  await page.getByRole("button", { name: "Tạo lịch tham khảo" }).click();

  await expect(page.getByRole("heading", { name: "3 giờ học" })).toBeVisible();
  await expect(page.getByText("165 phút luyện tập · 15 phút nghỉ")).toBeVisible();
  await expect(page.locator(".study-plan-result").getByRole("link", { name: "Mở Ngữ pháp nói" }).first()).toBeVisible();
  await expect(page.locator(".study-plan-result").getByRole("link", { name: "Reading" })).toHaveCount(0);
  await expect(page.getByText(/cuối A2–đầu B1/)).toBeVisible();
});
