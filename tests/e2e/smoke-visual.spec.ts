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
  "/milestones",
  "/study-plan",
  "/guide",
  "/conversation",
  "/pronunciation",
  "/picture-talk",
  "/shadowing",
  "/ai-speaking",
  "/drill",
];

test.describe("smoke-visual", () => {
  for (const route of ROUTES) {
    test(route, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await page.goto(route);
      await page.waitForLoadState("networkidle");

      expect(errors).toEqual([]);

      const overflow = await page.evaluate(() => {
        const w = window.innerWidth;
        const sw = document.documentElement.scrollWidth;
        return sw > w;
      });
      expect(overflow).toBe(false);

      const bodyText = await page.locator("body").textContent();
      expect(bodyText?.trim().length).toBeGreaterThan(0);

      const smallInteractives = await page.evaluate(() => {
        const els = document.querySelectorAll(
          "button, a, input, select, textarea, [role='button'], [role='link'], [role='tab']",
        );
        const small: string[] = [];
        for (const el of els) {
          const rect = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          // Skip hidden elements
          if (rect.width === 0 && rect.height === 0) continue;
          if (style.display === "none" || style.visibility === "hidden") continue;
          // Skip native radio/checkbox (styled by wrapper)
          if (el.tagName === "INPUT") {
            const type = (el as HTMLInputElement).type;
            if (type === "radio" || type === "checkbox" || type === "file") continue;
          }
          if (Math.floor(rect.width) < 44 || Math.floor(rect.height) < 44) {
            small.push(`${el.tagName}#${el.id || el.getAttribute("role") || ""} ${Math.round(rect.width)}x${Math.round(rect.height)}`);
          }
        }
        return small;
      });
      expect(smallInteractives).toEqual([]);
    });
  }
});
