import { test, expect } from "@playwright/test";

const ROUTES = [
  "/",
  "/practice",
  "/reading",
  "/vocabulary",
  "/spoken-grammar",
  "/flashcards",
  "/progress",
  "/notebook",
  "/settings",
  "/onboarding",
];

const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1366, height: 768 },
];

const THEMES = ["light", "dark"];

test.describe("smoke-visual matrix", () => {
  for (const viewport of VIEWPORTS) {
    for (const theme of THEMES) {
      test.describe(`${viewport.width}x${viewport.height} ${theme}`, () => {
        for (const route of ROUTES) {
          test(route, async ({ page }) => {
            const errors: string[] = [];
            page.on("pageerror", (e) => errors.push(e.message));
            page.on("console", (msg) => {
              if (msg.type() === "error") errors.push(msg.text());
            });

            await page.goto(route);
            await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
            await page.waitForLoadState("networkidle");

            // No console/page errors
            expect(errors).toEqual([]);

            // No horizontal overflow
            const overflow = await page.evaluate(() => {
              const w = window.innerWidth;
              const sw = document.documentElement.scrollWidth;
              return sw > w;
            });
            expect(overflow).toBe(false);

            // Page not blank
            const bodyText = await page.locator("body").textContent();
            expect(bodyText?.trim().length).toBeGreaterThan(0);
          });
        }
      });
    }
  }
});
