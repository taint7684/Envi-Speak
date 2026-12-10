import { expect, test } from "@playwright/test";

async function openDetails(page: import("@playwright/test").Page, selector: string) {
  const details = page.locator(selector);
  if (await details.getAttribute("open") === null) await details.locator(":scope > summary").click();
}


test("Whisper được ưu tiên cho khách và bản chép có thể sửa", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { value: undefined, configurable: true });
    Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined, configurable: true });
    window.speechSynthesis.speak = (utterance) => {
      setTimeout(() => utterance.dispatchEvent(new Event("end")), 10);
    };
    const OriginalWorker = window.Worker;
    window.Worker = class extends OriginalWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        if (!String(url).includes("whisper")) {
          super(url, options);
          return;
        }
        const script = `self.onmessage = ({data}) => {
          self.postMessage({ id: data.id, progress: 100 });
          self.postMessage({ id: data.id, text: data.samples?.length ? "I work as a business analyst." : "" });
        };`;
        super(URL.createObjectURL(new Blob([script], { type: "text/javascript" })), options);
      }
    };
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      const destination = context.createMediaStreamDestination();
      const tone = context.createOscillator();
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0.09, context.currentTime + 0.6);
      tone.connect(gain).connect(destination);
      tone.start();
      return destination.stream;
    };
  });
  let requests = 0;
  await page.route("**/api/conversation", (route) => { requests += 1; return route.abort(); });
  await page.goto("/ai-speaking");
  await page.getByRole("button", { name: /Tải mô hình giọng nói/ }).click();
  await expect(page.getByRole("status")).toContainText("đã sẵn sàng");
  await page.getByRole("button", { name: "Bật mic" }).click();
  await expect(page.getByRole("button", { name: "Dừng ghi" })).toBeVisible();
  await page.waitForTimeout(2200);
  await page.getByRole("button", { name: "Dừng ghi" }).click();
  const transcript = page.getByLabel("Bạn đã nói — có thể sửa trực tiếp");
  await expect(transcript).toHaveValue("I work as a business analyst.");
  await transcript.fill("I work as a business analyst in Da Nang.");
  await page.getByRole("button", { name: "Tự đối chiếu" }).click();
  await expect(page.getByRole("heading", { name: "Tự đối chiếu" })).toBeVisible();
  expect(requests).toBe(0);
});

for (const scenario of [403, 429, 503, "timeout"] as const) {
  test(`góp ý ${scenario} giữ bản chép, chỉ có một lượt gửi`, async ({ page }) => {
    let requests = 0;
    await page.route("**/api/conversation", (route) => {
      requests++;
      if (scenario === "timeout") return new Promise<void>((resolve) => setTimeout(() => resolve(), 11_000));
      return route.fulfill({ status: scenario, json: { fallback: true } });
    });
    await page.goto("/ai-speaking");
    await openDetails(page, ".speaking-task-settings:has(.speaking-picker)");
    await page.getByRole("button", { name: "Luyện với AI" }).click();
    const transcript = page.getByLabel("Bạn đã nói — có thể sửa trực tiếp");
    await transcript.fill("I am work as a business analyst.");
    await page.getByLabel("Tôi đã soát bản chép").check();
    await page.getByRole("button", { name: "Nhận góp ý" }).click();
    await expect(page.getByRole("heading", { name: "Tự đối chiếu" })).toBeVisible({ timeout: 15_000 });
    await expect(transcript).toHaveValue("I am work as a business analyst.");
    expect(requests).toBe(1);
  });
}

test("ngân hàng đề B2 và nơi ghi nhận người nghe có thể mở trực tiếp", async ({ page }) => {
  await page.goto("/ai-speaking");
  await openDetails(page, ".speaking-task-settings:not(:has(.speaking-picker))");
  await page.getByLabel("Nhiệm vụ").selectOption("monologue");
  await expect(page.getByLabel("Chọn đề").locator("option")).toHaveCount(30);
  await openDetails(page, ".speaking-task-settings:not(:has(.speaking-picker))");
  await page.getByLabel("Nhiệm vụ").selectOption("workplace");
  const task = page.getByLabel("Tác vụ");
  await expect(task.locator("option")).toHaveCount(5);
  for (const index of [0, 1, 2, 3, 4]) {
    await task.selectOption(String(index));
    await expect(page.getByLabel("Tình huống").locator("option")).toHaveCount(10);
  }
  await openDetails(page, ".speaking-task-settings:not(:has(.speaking-picker))");
  await page.getByLabel("Nhiệm vụ").selectOption("fluency");
  await expect(page.getByText(/0 \/ 600 giây/)).toBeVisible();
  await page.goto("/conversation");
  await page.getByText("Ghi buổi tương tác", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Bắt đầu tính giờ" })).toBeEnabled();
  await page.goto("/milestones");
  await page.getByRole("button", { name: "Đánh giá", exact: true }).click();
  await page.getByRole("button", { name: /Độ dễ hiểu/ }).click();
  await expect(page.getByRole("heading", { name: "Gửi một bản ghi cho người nghe" })).toBeVisible();
});
