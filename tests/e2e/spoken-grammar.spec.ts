import { expect, test } from "@playwright/test";

test("mở 16 chủ điểm, mỗi chủ điểm có lý thuyết và bộ 15 câu", async ({ page }) => {
  await page.goto("/spoken-grammar");
  const selector = page.getByLabel("Chọn bài ngữ pháp");
  for (const [tab, count] of [["Xây câu từng lớp", 5], ["6 thì để nói", 6], ["Ngữ pháp B2", 5]] as const) {
    await page.getByRole("button", { name: tab, exact: true }).click();
    await expect(selector.locator("option")).toHaveCount(count + 1);
    await expect(page.getByRole("heading", { name: "Công thức và cách dùng" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Nói về chính bạn/ })).toBeVisible();
    await page.getByRole("button", { name: "Bài tập · 15 câu" }).click();
    await page.getByRole("button", { name: "Bắt đầu luyện · 15 câu" }).click();
    await expect(page.getByText(/Câu 1\/15/)).toBeVisible();
    await selector.selectOption({ label: "Bài tập tổng hợp · 30 câu" });
    await page.getByRole("button", { name: "Bắt đầu luyện · 30 câu" }).click();
    await expect(page.getByText(/Câu 1\/30/)).toBeVisible();
  }
  await page.getByRole("button", { name: "Kiểm tra", exact: true }).click();
  await page.getByRole("button", { name: "Bắt đầu kiểm tra · 24 câu" }).click();
  await expect(page.getByText(/Câu 1\/24/)).toBeVisible();
});

test("chấm ngay từng câu và làm được bộ mới", async ({ page }) => {
  await page.goto("/spoken-grammar");
  await page.getByRole("button", { name: "Bài tập · 15 câu" }).click();
  await page.getByRole("button", { name: "Bắt đầu luyện · 15 câu" }).click();
  for (let index = 0; index < 15; index++) {
    const section = page.locator("section.speaking-form").filter({ has: page.locator("h2") });
    const field = section.getByRole("textbox", { name: "Đáp án tiếng Anh" });
    const check = section.getByRole("button", { name: "Kiểm tra câu", exact: true });
    if (await field.count()) {
      await field.fill("test");
      await check.click();
    } else if (await check.count()) {

      // Word buttons belong to the first action group for this exercise.
      const pieces = section.locator(".sentence-actions").first().getByRole("button");
      for (const piece of await pieces.all()) await piece.click();
      await check.click();
    } else {
      await section.locator(".sentence-actions").first().getByRole("button").first().click();
    }
    await expect(section.getByRole("button", { name: "Nghe mẫu rồi nói lại" })).toBeVisible();
    await section.getByRole("button", { name: index === 14 ? "Xem kết quả" : "Câu tiếp theo" }).click();
  }
  await expect(page.getByRole("heading", { name: "Kết quả" })).toBeVisible();
  await page.getByRole("button", { name: "Làm bộ mới" }).click();
  await expect(page.getByText(/Câu 1\/15/)).toBeVisible();
});

test("Reading và Ngữ pháp lưu từ vào Danh sách chưa biết", async ({ page }) => {
  for (const [route, word] of [["/reading", "home"], ["/spoken-grammar", "report"]]) {
    await page.goto(route);
    await page.getByText("Lưu từ chưa biết", { exact: true }).click();
    await page.getByLabel("Từ tiếng Anh").fill(word);
    await page.getByRole("button", { name: "Thêm vào Danh sách chưa biết" }).click();
    await expect(page.getByText(/Đã lưu.*Danh sách chưa biết/)).toBeVisible();
  }
  await page.goto("/vocabulary");
  await page.getByRole("button", { name: "Danh sách chưa biết", exact: true }).click();
  await expect(page.locator(".deck-list").getByText("home", { exact: true })).toBeVisible();
  await expect(page.locator(".deck-list").getByText("report", { exact: true })).toBeVisible();
});
