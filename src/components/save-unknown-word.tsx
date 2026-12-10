"use client";

import { useState } from "react";
import { appendReviewEvent, getLocalVocabulary } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { Button } from "@/components/ui/button";

export function SaveUnknownWord({ text }: { text: string }) {
  const words = [...new Set((text.toLowerCase().replace(/’/g, "'").match(/[\p{L}]+(?:'[\p{L}]+)?/gu) ?? [])
    .filter((value) => /^[a-z]+(?:'[a-z]+)?$/.test(value)))].sort();
  const [word, setWord] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  if (!words.length) return null;
  async function save() {
    if (!word || saving) return;
    setSaving(true);
    try {
      const [entries, profile] = await Promise.all([getLocalVocabulary(), getActiveProfileId()]);
      const candidates = [word, word.replace(/'s$/, ""), word.replace(/ies$/, "y"), word.replace(/s$/, ""),
        word.replace(/es$/, ""), word.replace(/ed$/, ""), word.replace(/d$/, ""), word.replace(/ing$/, ""),
        word.replace(/ing$/, "e"), word.replace(/(.)\1ing$/, "$1")];
      const commonForms: Record<string, string> = { am: "be", is: "be", are: "be", was: "be", were: "be", been: "be",
        has: "have", had: "have", does: "do", did: "do", done: "do", went: "go", gone: "go", sent: "send",
        wrote: "write", written: "write", said: "say", took: "take", taken: "take", made: "make",
        "i'm": "be", "i've": "have", "don't": "do", "doesn't": "do", "won't": "will", "can't": "can" };
      if (commonForms[word]) candidates.push(commonForms[word]);
      const query = [...new Set(candidates)];
      const entry = query.map((candidate) => entries.find(({ en }) => en.toLowerCase() === candidate)).find(Boolean);
      if (!entry) {
        setStatus("Chưa tìm thấy thẻ. Hãy nhập từ gốc, ví dụ «write» thay cho «wrote».");
        return;
      }
      await appendReviewEvent(profile, entry.id, 1, "flashcards:ngsl");
      setStatus(`Đã lưu «${entry.en}» vào Danh sách chưa biết.`);
    } catch { setStatus("Chưa lưu được từ. Bạn có thể thử lại."); }
    finally { setSaving(false); }
  }
  return <details className="sentence-card">
    <summary>Lưu từ chưa biết</summary>
    <label>Từ tiếng Anh <input autoComplete="off" placeholder="Chọn hoặc nhập từ" list="lesson-word-options"
      value={word} onChange={(event) => { setWord(event.target.value.trim().toLowerCase()); setStatus(""); }} /></label>
    <datalist id="lesson-word-options">{words.map((value) => <option key={value} value={value} />)}</datalist>
    <Button type="button" variant="outline" disabled={!word || saving} onClick={() => void save()}>Thêm vào Danh sách chưa biết</Button>
    {status && <p role="status">{status}</p>}
  </details>;
}
