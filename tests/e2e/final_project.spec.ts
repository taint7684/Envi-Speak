import { expect, test } from "@playwright/test";

async function openDetails(page: import("@playwright/test").Page, selector: string) {
  const details = page.locator(selector);
  if (await details.getAttribute("open") === null) await details.locator(":scope > summary").click();
}


test("AI Speaking có 30 chủ đề, 3 tầng, 5 câu mỗi tầng và lưu ghi chú AI-off", async ({ page }) => {
  const aiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/conversation") aiRequests.push(request.url());
  });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Chọn bài luyện" }).getByRole("link", { name: "AI Speaking" }).click();
  await expect(page.getByRole("heading", { name: "AI Speaking" })).toBeVisible();
  const topic = page.getByLabel("Chủ đề", { exact: true });
  const level = page.getByRole("combobox", { name: "Trình độ", exact: true });
  const question = page.getByRole("combobox", { name: "Câu hỏi", exact: true });
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await expect(topic.locator("option")).toHaveCount(30);
  await expect(level.locator("option")).toHaveCount(3);
  await topic.selectOption("8");
  for (const index of ["0", "1", "2"]) {
    await level.selectOption(index);
    await expect(question.locator("option")).toHaveCount(5);
  }
  await question.selectOption("1");
  await expect(page.locator("section.sentence-card > p[lang=en]")).toContainText("check what a requirement means");
  await expect(page.getByRole("button", { name: "Luyện thường" })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill("Could you give me an example?");
  await openDetails(page, ".ai-speaking-transcript > details");
  await page.getByLabel("Ghi chú hoặc cụm để ôn").fill("check what a requirement means");
  await page.getByRole("button", { name: "Lưu để ôn" }).click();
  await expect(page.getByRole("status")).toContainText("Đã lưu vào ghi chú ôn tập.");
  await page.reload();
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await topic.selectOption("8");
  await level.selectOption("2");
  await question.selectOption("1");
  await openDetails(page, ".ai-speaking-transcript > details");
  await expect(page.getByLabel("Ghi chú hoặc cụm để ôn")).toHaveValue("check what a requirement means");
  expect(aiRequests).toEqual([]);
});

test("Mất mạng và endpoint chậm vẫn giữ bài cùng bản nháp", async ({ page, context }) => {
  await page.goto("/ai-speaking");
  const topic = page.getByLabel("Chủ đề", { exact: true });
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await topic.selectOption("8");
  await openDetails(page, ".ai-speaking-transcript > details");
  await page.getByLabel("Ghi chú hoặc cụm để ôn").fill("I need to keep this draft.");
  await context.setOffline(true);
  await expect(page.locator(".connection-notice")).toBeVisible();
  await expect(topic).toBeVisible();
  await page.getByLabel("Ghi chú hoặc cụm để ôn").fill("I can keep writing offline.");
  await context.setOffline(false);
  await expect(topic).toHaveValue("8");
  await openDetails(page, ".ai-speaking-transcript > details");
  await expect(page.getByLabel("Ghi chú hoặc cụm để ôn")).toHaveValue("I can keep writing offline.");
  await page.route("**/api/connection", (route) => route.fulfill({ status: 503, body: "unavailable" }));
  await expect(page.locator(".connection-notice")).toBeVisible({ timeout: 12_000 });
  await page.unroute("**/api/connection");
  await expect(page.locator(".connection-notice")).toBeHidden({ timeout: 12_000 });
  await expect(topic).toBeVisible({ timeout: 12_000 });
  await expect(topic).toHaveValue("8");
});

test("Quyền mic treo tối đa 12 giây rồi mở lại nút Bật mic", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => new Promise<MediaStream>(() => {});
  });
  await page.goto("/ai-speaking");
  await page.getByRole("button", { name: "Bật mic" }).click();
  await expect(page.getByText(/Đang mở quyền mic/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Bật mic" })).toBeEnabled({ timeout: 15000 });
  await expect(page.getByText(/kiểm tra quyền mic/)).toBeVisible();
});

test("Brave không có SpeechRecognition vẫn giữ lượt nói và mở fallback nhờ AI", async ({ page }) => {
  const aiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/conversation") aiRequests.push(request.url());
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { value: undefined, configurable: true });
    Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined, configurable: true });
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0.09;
      tone.connect(gain).connect(destination);
      tone.start();
      return destination.stream;
    };
  });

  await page.goto("/ai-speaking");
  await page.getByRole("button", { name: "Bật mic" }).click();
  await expect(page.getByRole("button", { name: "Dừng ghi" })).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Dừng ghi" }).click();
  await expect(page.getByRole("status").filter({ hasText: /trình duyệt|chưa tự chép|lời mình|chưa nghe rõ/i }).first()).toBeVisible();

  const transcript = page.getByLabel("Bạn đã nói — có thể sửa trực tiếp");
  await transcript.fill("Could you explain the requirement clearly?");
  await expect(transcript).toBeEnabled();
  await openDetails(page, ".ai-speaking-transcript > details");
  await expect(page.getByRole("button", { name: "Nghe lại" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nói lại", exact: true }).last()).toBeEnabled();
  await openDetails(page, ".ai-speaking-transcript > details");
  await expect(page.getByRole("button", { name: "Sao chép bản chép" })).toBeEnabled();
  await openDetails(page, ".ai-speaking-transcript > details");
  await expect(page.getByRole("button", { name: "Sao chép lệnh nhờ AI" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Tự đối chiếu" })).toBeEnabled();
  await page.getByRole("button", { name: "Tự đối chiếu" }).click();
  await expect(page.getByRole("heading", { name: "Tự đối chiếu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lưu vào Sổ tay" })).toBeEnabled();
  await page.getByRole("button", { name: "Lưu vào Sổ tay" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Đã lưu" }).first()).toBeVisible();
  expect(aiRequests).toEqual([]);
});

for (const layout of [
  { width: 360, height: 800, theme: "light" as const },
  { width: 390, height: 844, theme: "dark" as const },
  { width: 768, height: 1024, theme: "light" as const },
  { width: 1366, height: 768, theme: "dark" as const },
]) {
  test(`AI Speaking không tràn ngang · ${layout.width}px · ${layout.theme}`, async ({ page }) => {
    await page.setViewportSize({ width: layout.width, height: layout.height });
    await page.emulateMedia({ colorScheme: layout.theme });
    await page.goto("/ai-speaking");
    await expect(page.getByRole("heading", { name: "AI Speaking" })).toBeVisible();
    await page.keyboard.press("Tab");
    await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill("Could you explain it again?");
    await openDetails(page, ".ai-speaking-transcript > details");
    await expect(page.getByRole("button", { name: "Sao chép lệnh nhờ AI" })).toBeEnabled();
    const widths = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
  });
}

test("AI gặp lỗi hoặc timeout chuyển về luồng tự đối chiếu", async ({ page }) => {
  await page.route("**/api/conversation", async (route) => {
    await route.fulfill({ status: 503, body: JSON.stringify({ fallback: true }), headers: { "Content-Type": "application/json" } });
  });
  await page.goto("/ai-speaking");
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await page.getByRole("button", { name: "Luyện với AI" }).click();
  await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill("I need to check the requirement.");
  await page.getByLabel("Tôi đã soát bản chép").check();
  await page.getByRole("button", { name: "Nhận góp ý" }).click();
  await expect(page.getByText(/không nhận được phản hồi|chuyển sang Tự đối chiếu|bạn có thể/i).first()).toBeVisible({ timeout: 12_000 });
});

test("Groq STT refuses a guest before processing audio", async ({ request }) => {
  const response = await request.post("/api/conversation", {
    multipart: { enabled: "true", audio: { name: "turn.wav", mimeType: "audio/wav", buffer: Buffer.from("audio") } },
  });
  expect(response.status()).toBe(403);
  expect(await response.json()).toMatchObject({ fallback: true, reason: "unauthorized" });
});
test("AI 429 và JSON hỏng đều fallback không mất bản chép", async ({ page }) => {
  await page.route("**/api/conversation", async (route) => {
    const body = route.request().postData();
    if (body?.includes('"mode":"speaking"')) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: "not valid json" }) });
      return;
    }
    await route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ fallback: true, reason: "daily-limit" }) });
  });
  await page.goto("/ai-speaking");
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await page.getByRole("button", { name: "Luyện với AI" }).click();
  const field = page.getByLabel("Bạn đã nói — có thể sửa trực tiếp");
  await field.fill("I need to confirm the requirement.");
  await page.getByLabel("Tôi đã soát bản chép").check();
  await page.getByRole("button", { name: "Nhận góp ý" }).click();
  await expect(field).toHaveValue("I need to confirm the requirement.");
  await expect(page.getByRole("button", { name: "Tự đối chiếu" })).toBeVisible({ timeout: 12_000 });
});

test("Luyện thường đủ 5 câu, copy, lưu Sổ tay chống trùng và tóm tắt", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/ai-speaking");
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await page.getByLabel("Chủ đề", { exact: true }).selectOption("0");
  await page.getByLabel("Trình độ", { exact: true }).selectOption("1");
  await expect(page.getByText("Câu 1/5")).toBeVisible();
  await expect(page.getByText(/nghĩa tiếng Việt mặc định/)).toHaveCount(0);
  await page.getByText("Gợi ý & câu mẫu").click();
  await expect(page.getByRole("heading", { name: "Tell me about a time you had to introduce yourself to someone new. What happened next?", exact: true })).toBeVisible();
  await page.getByText("Gợi ý & câu mẫu").click();

  await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill("I can introduce myself and ask about work.");
  await openDetails(page, ".ai-speaking-transcript > details");
  await page.getByRole("button", { name: "Sao chép bản chép" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("I can introduce myself and ask about work.");
  await openDetails(page, ".ai-speaking-transcript > details");
  await page.getByRole("button", { name: "Sao chép lệnh nhờ AI" }).click();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain("Câu hỏi:");
  expect(prompt).toContain("Trình độ:");
  expect(prompt).toContain("Bản chép:");

  for (let index = 0; index < 5; index += 1) {
    await expect(page.getByText(`Câu ${index + 1}/5`)).toBeVisible();
    await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill(`My answer for question ${index + 1}.`);
    await page.getByRole("button", { name: "Tự đối chiếu" }).click();
    await expect(page.getByRole("heading", { name: "Tự đối chiếu" })).toBeVisible();
    await page.getByRole("button", { name: "Lưu vào Sổ tay" }).click();
    await page.getByRole("button", { name: "Lưu vào Sổ tay" }).click();
    await page.getByRole("button", { name: index === 4 ? "Hoàn thành buổi" : "Câu tiếp theo" }).click();
  }

  await expect(page.getByRole("heading", { name: "Tóm tắt buổi luyện" })).toBeVisible();
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Buổi AI Speaking gần đây" })).toBeVisible();
  await page.goto("/notebook");
  await expect(page.getByRole("heading", { name: "Sổ tay" })).toBeVisible();
  await page.getByRole("button", { name: /^Từ vựng \(/ }).click();
  await expect(page.getByText("introduce yourself to someone new", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Luyện lại nhanh" }).first()).toBeEnabled();
});

test("Luyện với AI chép thành công và JSON hỏng được fallback", async ({ page }) => {
  await page.route("**/api/conversation", async (route) => {
    const request = route.request();
    if (request.postDataBuffer() && request.headers()["content-type"]?.includes("multipart/form-data")) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: "I need to check the requirement." }) });
      return;
    }
    const data = route.request().postDataJSON() as { mode?: string };
    if (data.mode === "speaking") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          text: JSON.stringify({
            understood: "Bạn muốn xác nhận yêu cầu.",
            corrected_text: "I need to check the requirement.",
            errors: [{ span: "check", type: "word", fix: "clarify", explain_vi: "Nên dùng clarify để hỏi rõ ý.", example_en: "Could you clarify the requirement?" }],
            natural_version: "Could you clarify the requirement?",
            reuse_phrase: "Could you clarify the requirement?",
            vocab: [{ word: "requirement", meaning_vi: "yêu cầu", example_en: "What is the requirement?" }],
            confidence: "high",
          }),
        }),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ text: "not-json" }) });
  });

  await page.goto("/ai-speaking");
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await page.getByRole("button", { name: "Luyện với AI" }).click();
  await page.getByLabel("Bạn đã nói — có thể sửa trực tiếp").fill("I need to check the requirement.");
  await page.getByLabel("Tôi đã soát bản chép").check();
  await page.getByRole("button", { name: "Nhận góp ý" }).click();
  await expect(page.getByRole("heading", { name: "Góp ý ngắn" })).toBeVisible();
  await expect(page.getByText("Could you clarify the requirement?", { exact: true })).toBeVisible();
  await page.getByText("Xem chi tiết").click();
  await expect(page.getByRole("heading", { name: "B. Bản đã sửa" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lưu từ mới & lỗi vào Sổ tay" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lưu vào Sổ tay" })).toBeEnabled();
});

test("Luồng dữ liệu mẫu giữ transcript sau Dừng và copy lệnh đủ dữ liệu", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    class MockRecognition {
      lang = "en-US";
      continuous = true;
      interimResults = true;
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      start() {
        const text = "Hi, my name is Minh. I am work as a business analyst in Ho Chi Minh City.";
        const interim = "Yesterday I meet a new client";
        const results = {
          0: { 0: { transcript: text }, isFinal: true },
          1: { 0: { transcript: interim }, isFinal: false },
          length: 2,
        };
        setTimeout(() => this.onresult?.({ resultIndex: 0, results }), 120);
      }
      stop() {
        const finalText = "Hi, my name is Minh. I am work as a business analyst in Ho Chi Minh City.";
        const finalTail = "Yesterday I meet a new client and we talk about the project.";
        const results = {
          0: { 0: { transcript: finalText }, isFinal: true },
          1: { 0: { transcript: finalTail }, isFinal: true },
          length: 2,
        };
        this.onresult?.({ resultIndex: 0, results });
        this.onend?.();
      }
    }
    Object.defineProperty(window, "SpeechRecognition", { value: MockRecognition, configurable: true });
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0.09;
      tone.connect(gain).connect(destination);
      tone.start();
      return destination.stream;
    };
  });
  await page.goto("/ai-speaking");
  await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
  await page.getByLabel("Chủ đề", { exact: true }).selectOption("0");
  await page.getByLabel("Trình độ", { exact: true }).selectOption("0");
  await page.getByRole("button", { name: "Luyện thường" }).click();
  await page.getByRole("button", { name: "Bật mic" }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Dừng ghi" }).click();
  const field = page.getByLabel("Bạn đã nói — có thể sửa trực tiếp");
  await expect(field).toContainText("");
  await expect(field).toHaveValue(/Hi, my name is Minh|Yesterday I meet/i);
  await openDetails(page, ".ai-speaking-transcript > details");
  await page.getByRole("button", { name: "Sao chép lệnh nhờ AI" }).click();
  const prompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(prompt).toContain("Câu hỏi:");
  expect(prompt).toContain("Trình độ:");
  expect(prompt).toContain("Bản chép:");
});

test("SpeechRecognition ghép final + interim và Dừng không ghi đè bằng chuỗi rỗng", async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      lang = "en-US";
      continuous = true;
      interimResults = true;
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      start() {
        const finalResult = { 0: { transcript: "I checked the requirement" }, isFinal: true };
        const interimResult = { 0: { transcript: "with my team" }, isFinal: false };
        const results = { 0: finalResult, 1: interimResult, length: 2 };
        setTimeout(() => this.onresult?.({ resultIndex: 0, results }), 120);
      }
      stop() {
        const finalResult = { 0: { transcript: "I checked the requirement" }, isFinal: true };
        const lastResult = { 0: { transcript: "with my team" }, isFinal: true };
        const results = { 0: finalResult, 1: lastResult, length: 2 };
        this.onresult?.({ resultIndex: 0, results });
        this.onend?.();
      }
    }
    Object.defineProperty(window, "SpeechRecognition", { value: MockRecognition, configurable: true });
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      tone.connect(destination);
      tone.start();
      return destination.stream;
    };
  });

  await page.goto("/ai-speaking");
  await page.getByRole("button", { name: "Bật mic" }).click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Dừng ghi" }).click();
  await expect(page.getByLabel("Bạn đã nói — có thể sửa trực tiếp")).toHaveValue(/I checked the requirement|with my team/i);
});

for (const layout of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  for (const theme of ["light", "dark"] as const) {
    test(`Ảnh AI Speaking và Phát âm · ${layout.width} · ${theme}`, async ({ page }) => {
      await page.setViewportSize(layout);
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/ai-speaking");
      await expect(page.getByRole("heading", { name: "AI Speaking" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/final-speaking-${layout.width}-${theme}.png`, fullPage: true });
      await page.getByRole("navigation", { name: "Chọn bài luyện" }).getByRole("link", { name: "Phát âm" }).click();
      await expect(page.getByRole("heading", { name: "Phát âm" })).toBeVisible();
      await expect(page.getByRole("combobox").locator("option")).toHaveCount(10);
      await expect(page.getByRole("button", { name: "Nghe mẫu" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Bật mic" })).toBeVisible();
      await page.screenshot({ path: `docs/screenshots/final-pronunciation-${layout.width}-${theme}.png`, fullPage: true });
    });
  }
}

test("Mất mạng giữa lượt vẫn ghi âm và giữ bản ghi nháp trong Dexie", async ({ page, context }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0.09;
      tone.connect(gain).connect(destination);
      tone.start();
      return destination.stream;
    };
  });
  await page.goto("/pronunciation");
  await page.getByRole("button", { name: "Bật mic" }).click();
  await expect(page.getByRole("button", { name: "Dừng ghi" })).toBeVisible();
  await page.waitForTimeout(700);
  await context.setOffline(true);
  await expect(page.locator(".connection-notice")).toBeVisible();
  await expect(page.getByRole("button", { name: "Dừng ghi" })).toBeVisible();
  await page.getByRole("button", { name: "Dừng ghi" }).click();
  await expect(page.getByRole("button", { name: "Lưu lượt nói" })).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole("button", { name: "Lưu lượt nói" })).toBeVisible();
  await page.getByRole("button", { name: "Lưu lượt nói" }).click();
  await expect(page.getByText("Đã lưu lượt nói.")).toBeVisible();
});
