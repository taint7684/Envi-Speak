import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type VocabularyRow = { id: string; en: string; ipa: string };

function readCatalog(path: string) {
  return JSON.parse(readFileSync(path, "utf8")) as VocabularyRow[];
}

describe("NGSL pronunciation catalog", () => {
  it("serves identical valid IPA for all 3,000 words", () => {
    const source = readCatalog("data/ngsl_vocab.json");
    const published = readCatalog("public/data/ngsl_vocab.json");

    expect(source).toHaveLength(3000);
    expect(published).toEqual(source);
    expect(source.every(({ ipa }) => !ipa.includes("?") && (!ipa || /^\/.+\/$/.test(ipa)))).toBe(true);
    expect(source.find(({ en }) => en === "and")?.ipa).toBe("/\u00e6nd/");
  });
});
