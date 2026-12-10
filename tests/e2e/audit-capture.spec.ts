/**
 * GIAI ĐOẠN 0 — KHẢO SÁT: chụp ảnh mọi route ở 4 viewport × 2 theme,
 * phát hiện tràn ngang, xuất báo cáo vào audit/before/.
 */
import { test, expect } from "@playwright/test";
import fs from "fs";
import path from "path";

const ROUTES = [
  { name: "home", path: "/" },
  { name: "ai-speaking", path: "/ai-speaking" },
  { name: "conversation", path: "/conversation" },
  { name: "drill", path: "/drill" },
  { name: "flashcards", path: "/flashcards" },
  { name: "guide", path: "/guide" },
  { name: "milestones", path: "/milestones" },
  { name: "notebook", path: "/notebook" },
  { name: "onboarding", path: "/onboarding" },
  { name: "picture-talk", path: "/picture-talk" },
  { name: "practice", path: "/practice" },
  { name: "progress", path: "/progress" },
  { name: "pronunciation", path: "/pronunciation" },
  { name: "reading", path: "/reading" },
  { name: "reflex", path: "/reflex" },
  { name: "settings", path: "/settings" },
  { name: "shadowing", path: "/shadowing" },
  { name: "spoken-grammar", path: "/spoken-grammar" },
  { name: "study-plan", path: "/study-plan" },
  { name: "vocabulary", path: "/vocabulary" },
];

const VIEWPORTS = [
  { width: 390, height: 844, label: "390x844" },
  { width: 768, height: 1024, label: "768x1024" },
  { width: 1366, height: 768, label: "1366x768" },
  { width: 1920, height: 1080, label: "1920x1080" },
];

const THEMES = ["light", "dark"];

const AUDIT_DIR = path.resolve("audit", process.env.ENVI_AUDIT_STAGE === "before" ? "before" : "after");
const OVERFLOW_REPORT = path.join(AUDIT_DIR, "overflow-report.md");

const overflowEntries: string[] = [];

test.describe("audit capture all routes", () => {
  test.beforeAll(() => {
    fs.mkdirSync(AUDIT_DIR, { recursive: true });
  });

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      test.describe(`${vp.label} ${theme}`, () => {
        for (const r of ROUTES) {
          test(`${r.name}`, async ({ page }) => {
            const errors: string[] = [];
            page.on("pageerror", (e) => errors.push(e.message));

            await page.setViewportSize(vp);
            await page.goto(r.path, { waitUntil: "domcontentloaded" });
            await expect(page.getByRole("main")).toBeVisible();
            await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);

            // Detect horizontal overflow + list overflowing elements
            await page.evaluate(() => document.fonts.ready.then(() => undefined));
            const overflowInfo = await page.evaluate(() => {
              const doc = document.documentElement;
              const pageOverflow = doc.scrollWidth > window.innerWidth;
              const offenders: Array<{ tag: string; class: string; right: number; width: number }> = [];
              if (pageOverflow) {
                const all = doc.querySelectorAll("*");
                for (const el of all) {
                  const rect = el.getBoundingClientRect();
                  if (rect.right > window.innerWidth + 1) {
                    offenders.push({
                      tag: el.tagName,
                      class: el.className ?? "",
                      right: Math.round(rect.right * 100) / 100,
                      width: Math.round(rect.width * 100) / 100,
                    });
                  }
                }
              }
              return { pageOverflow, offenders };
            });

            if (overflowInfo.pageOverflow) {
              const tag = `[${vp.label}] [${theme}] ${r.path}`;
              overflowEntries.push(`### ${tag}\n- ${overflowInfo.offenders.length} phần tử vượt mép viewport\n`);
              for (const o of overflowInfo.offenders.slice(0, 10)) {
                overflowEntries.push(`  - <${o.tag} class="${o.class}"> right=${o.right} width=${o.width}\n`);
              }
            }




            await page.screenshot({
              path: path.join(AUDIT_DIR, `${r.name}-${vp.label}-${theme}.png`),
              fullPage: true,
            });
            expect.soft(errors).toEqual([]);
            expect(overflowInfo.pageOverflow).toBe(false);
          });
        }
      });
    }
  }

  test.afterAll(async () => {
    const lines: string[] = [];
    lines.push("# Báo cáo tràn ngang (overflow) — Giai Đoạn 0 (trước sửa)");
    lines.push(`Thời gian: ${new Date().toISOString()}\n`);
    if (overflowEntries.length === 0) {
      lines.push("✅ **Không có route nào tràn ngang ở 4 viewport × 2 theme.**\n");
    } else {
      lines.push(`⚠️ **${overflowEntries.length / 1} khu vực tràn ngang phát hiện.**\n`);
      lines.push(...overflowEntries);
    }
    fs.writeFileSync(OVERFLOW_REPORT, lines.join("\n"), "utf8");
  });
});
