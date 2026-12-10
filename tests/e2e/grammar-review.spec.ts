import { expect, test } from "@playwright/test";
import { grammarReview } from "../../src/lib/grammar-review";

test("mở được ba bộ tổng hợp, chấm một câu và chuyển đến nhóm cuối", async ({ page }) => {
  await page.goto("/spoken-grammar");
  for (const [section, tab] of [["build", "Xây câu từng lớp"], ["tenses", "6 thì để nói"], ["b2", "Ngữ pháp B2"]] as const) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    await page.getByLabel("Chọn bài ngữ pháp").selectOption({ label: "Bài tập tổng hợp · 100 câu" });
    const first = page.locator(".grammar-exercise-card").first();
    await expect(page.locator(".grammar-exercise-card")).toHaveCount(10);
    await first.getByRole("button", { name: grammarReview(section)[0].answer, exact: true }).click();
    await first.getByRole("button", { name: "Kiểm tra câu 1", exact: true }).click();
    await expect(first.getByText("Đúng rồi.")).toBeVisible();
    await page.getByLabel("Nhóm câu").selectOption("9");
    await expect(page.getByText("Câu 100 / 100")).toBeVisible();
    await expect(page.getByText(/Đã kiểm 1\/100/)).toBeVisible();
    await page.getByLabel("Nhóm câu").selectOption("0");
    await expect(first.getByText("Đúng rồi.")).toBeVisible();
  }
});
