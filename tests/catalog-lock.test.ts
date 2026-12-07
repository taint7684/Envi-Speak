import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

it("locks the 1,000 fixed Reflex sentence catalog", () => {
  const root = path.resolve(process.cwd());
  const rows: { id: string; en: string }[] = [];
  for (let index = 1; index <= 10; index += 1) {
    const file = path.join(root, "public", "data", `batch${index}_from_pdf.json`);
    rows.push(...JSON.parse(fs.readFileSync(file, "utf8")));
  }
  rows.push(...JSON.parse(fs.readFileSync(path.join(root, "data", "batch_ai_generated.json"), "utf8")));
  const sorted = rows
    .map(({ id, en }) => ({ id, en }))
    .sort((left, right) => left.id.localeCompare(right.id));
  const hash = crypto.createHash("sha256").update(JSON.stringify(sorted)).digest("hex");
  expect(rows).toHaveLength(1000);
  expect(hash).toBe("ed7a9eda809f2b73e1cd59f9b82257491b757a28cd45da16cc1ff055f8abbce9");
});

it("keeps the 52 Picture Talk, 60 Mission, and 90 Reading inventories", () => {
  const root = path.resolve(process.cwd());
  const picture = JSON.parse(fs.readFileSync(path.join(root, "data", "picture_sets_P7.json"), "utf8"));
  const mission = JSON.parse(fs.readFileSync(path.join(root, "data", "missions.json"), "utf8"));
  const reading = JSON.parse(fs.readFileSync(path.join(root, "data", "reading_passages.json"), "utf8"));
  expect(picture).toHaveLength(52);
  expect(mission).toHaveLength(60);
  expect(reading).toHaveLength(90);
});
