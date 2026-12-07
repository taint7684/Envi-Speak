"use client";

import { useEffect, useState } from "react";
import { getLocalDb, type NotebookItem } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { cloudChanged, saveNotebookItems } from "@/lib/account-data";

export default function NotebookPage() {
  const [tab, setTab] = useState<"vocab" | "error">("vocab");
  const [items, setItems] = useState<NotebookItem[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    function load() {
      void getActiveProfileId().then(async (profileId) => {
      const db = getLocalDb();
      const rows = await db.notebook.where("profileId").equals(profileId).reverse().sortBy("updatedAt");
      const preferences = await db.preferences.where("profileId").equals(profileId).toArray();
      const legacy = preferences.filter((preference) => preference.key.startsWith("speaking-note:"));
      const seen = new Map(rows.map((row) => [`${row.kind}:${row.content.trim().toLocaleLowerCase("vi")}`, row]));
      for (const preference of legacy) {
        const value = preference.value as { transcript?: string; note?: string } | undefined;
        const content = value?.note?.trim();
        if (!content) continue;
        const key = `vocab:${content.toLocaleLowerCase("vi")}`;
        if (seen.has(key)) continue;
        const [, topicId, , questionIndex] = preference.key.split(":");
        const now = new Date().toISOString();
        const item: NotebookItem = {
          id: `legacy:${preference.profileId}:${preference.key}`,
          profileId,
          kind: "vocab",
          content,
          sourceSentence: value?.transcript?.trim(),
          sourceQuestion: `Câu ${Number(questionIndex) + 1}/5`,
          topic: topicId || "AI Speaking",
          status: "new",
          createdAt: now,
          updatedAt: now,
          reviewCount: 0,
        };
        rows.push(item);
        seen.set(key, item);
      }
      if (active) setItems(rows);
      }).catch(() => { if (active) setStatus("Chưa mở được Sổ tay."); });
    }
    load();
    window.addEventListener(cloudChanged, load);
    return () => { active = false; window.removeEventListener(cloudChanged, load); };
  }, []);

  async function updateStatus(item: NotebookItem, next: NotebookItem["status"]) {
    const updated = {
      status: next,
      updatedAt: new Date().toISOString(),
      reviewCount: item.reviewCount + 1,
    };
    const profileId = await getActiveProfileId();
    if (item.profileId !== profileId) return;
    try {
      await saveNotebookItems(profileId, [{ ...item, ...updated }]);
      setItems((current) => current.map((row) => row.id === item.id ? { ...row, ...updated } : row));
    } catch { setStatus("Bạn có thể thử lưu trạng thái lại."); }
  }

  const visible = items.filter((item) => item.kind === tab);
  const labels = { new: "Mới", review: "Cần ôn", known: "Đã thuộc" } as const;

  return <div className="page-stack notebook-page">
    <section className="welcome-row"><h1>Sổ tay</h1></section>
    <div className="deck-views" role="group" aria-label="Loại mục">
      <button type="button" className="button button-outline" aria-pressed={tab === "vocab"} onClick={() => setTab("vocab")}>Từ vựng mới</button>
      <button type="button" className="button button-outline" aria-pressed={tab === "error"} onClick={() => setTab("error")}>Lỗi thường gặp</button>
    </div>
    {status && <p role="status">{status}</p>}
    {visible.length === 0 && <section className="sentence-card"><p>Chưa có mục nào trong mục này.</p></section>}
    <div className="notebook-list">
      {visible.map((item) => <article className="sentence-card notebook-item" key={item.id}>
        <h2 lang="en">{item.content}</h2>
        {item.meaning && <p>{item.meaning}</p>}
        {item.sourceSentence && <p lang="en">Ví dụ: {item.sourceSentence}</p>}
        <p className="notebook-source">{item.topic} · {item.sourceQuestion}</p>
        <p><strong>Trạng thái:</strong> {labels[item.status]}</p>
        <div className="sentence-actions">
          <button type="button" className="button button-outline" onClick={() => void updateStatus(item, "review")}>Cần ôn</button>
          <button type="button" className="button button-outline" onClick={() => void updateStatus(item, "known")}>Đã thuộc</button>
          <button type="button" className="button button-primary" onClick={() => {
            window.speechSynthesis?.cancel();
            const text = item.sourceSentence || item.content;
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = "en-US";
            window.speechSynthesis?.speak(utterance);
          }}>Luyện lại nhanh</button>
        </div>
      </article>)}
    </div>
  </div>;
}
