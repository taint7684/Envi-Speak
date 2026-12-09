"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SyncPanel } from "@/components/sync-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { ReminderSettings } from "@/components/reminder-settings";
import { PracticeLayout } from "@/components/layout/practice-layout";
import { useSyncAccount } from "@/components/sync-runtime";
import { getLocalDb, GUEST_PROFILE_ID } from "@/lib/db";
import { getActiveProfileId } from "@/lib/profile";
import { importGuestEvents } from "@/lib/sync";
import { cloudChanged } from "@/lib/account-data";

export default function SettingsPage() {
  const router = useRouter();
  const { user, configured, ready, status, synchronize } = useSyncAccount();
  const [exportBusy, setExportBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [mergePrompt, setMergePrompt] = useState(false);
  const [mergeBusy, setMergeBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const syncNoticeRef = useRef("");

  useEffect(() => {
    if (!configured || !ready) return;
    void (async () => {
      const profileId = await getActiveProfileId();
      if (profileId !== GUEST_PROFILE_ID && user) {
        // Check if guest data exists that hasn't been merged
        const db = getLocalDb();
        const guestCount = await db.events.where("profileId").equals(GUEST_PROFILE_ID).count();
        if (guestCount > 0 && !mergePrompt && !syncNoticeRef.current) {
          setMergePrompt(true);
        }
      }
    })();
  }, [configured, ready, user, mergePrompt]);

  async function handleExport() {
    setExportBusy(true);
    setNotice("");
    try {
      const db = getLocalDb();
      const events = await db.events.toArray();
      const preferences = await db.preferences.toArray();
      const notebook = await db.notebook.toArray();
      const data = { events, preferences, notebook, exportedAt: new Date().toISOString() };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `envi-speak-export-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice("Đã xuất dữ liệu ra file JSON.");
    } catch {
      setNotice("Không xuất được dữ liệu. Thử lại sau.");
    } finally {
      setExportBusy(false);
    }
  }

  async function handleDelete() {
    setDeleteBusy(true);
    try {
      const db = getLocalDb();
      const profileId = await getActiveProfileId();
      await db.transaction("rw", db.events, db.preferences, db.notebook, db.outbox, async () => {
        await db.events.where("profileId").equals(profileId).delete();
        await db.preferences.where("profileId").equals(profileId).delete();
        await db.notebook.where("profileId").equals(profileId).delete();
        await db.outbox.where("profileId").equals(profileId).delete();
      });
      setNotice("Đã xóa dữ liệu tài khoản trên máy này.");
      window.dispatchEvent(new Event(cloudChanged));
    } catch {
      setNotice("Không xóa được dữ liệu. Thử lại sau.");
    } finally {
      setDeleteBusy(false);
      setDeleteConfirm(false);
    }
  }

  async function handleMerge() {
    setMergeBusy(true);
    setNotice("");
    try {
      const profileId = await getActiveProfileId();
      if (profileId === GUEST_PROFILE_ID || !user) throw new Error("Cần đăng nhập.");
      const imported = await importGuestEvents(profileId);
      setNotice(`Đã gộp ${imported} sự kiện khách vào tài khoản Google.`);
      window.dispatchEvent(new Event(cloudChanged));
      setMergePrompt(false);
    } catch {
      setNotice("Không gộp được dữ liệu khách. Bạn có thể thử lại sau.");
    } finally {
      setMergeBusy(false);
    }
  }

  return (
    <PracticeLayout title="Cài đặt" left={
      <>
        <section className="settings-section">
          <ThemeToggle />
        </section>
        <section className="settings-section">
          <SyncPanel />
        </section>
        <ReminderSettings />

        {configured && ready && user && (
          <Card className="settings-section">
            <h2>Dữ liệu tài khoản</h2>
            <p role="status">{signals[status]}</p>
            <div className="sentence-actions" style={{ gap: "8px", flexWrap: "wrap" }}>
              <Button variant="outline" disabled={exportBusy || status === "syncing"} onClick={handleExport}>
                {exportBusy ? "Đang xuất…" : "Xuất dữ liệu"}
              </Button>
              <Button variant="outline" disabled={deleteBusy || status === "syncing"} onClick={() => setDeleteConfirm(true)}>
                Xóa dữ liệu tài khoản
              </Button>
            </div>
            {deleteConfirm && (
              <div className="sentence-actions" style={{ marginTop: "8px", gap: "8px" }}>
                <p style={{ margin: 0, fontSize: "12px", color: "var(--ink-soft)" }}>
                  Xóa sẽ xóa mọi tiến độ, sổ tay, tùy chọn trên máy này. Không khôi phục.
                </p>
                <Button variant="destructive" disabled={deleteBusy} onClick={handleDelete}>
                  Xác nhận xóa
                </Button>
                <Button variant="outline" onClick={() => setDeleteConfirm(false)}>Hủy</Button>
              </div>
            )}
          </Card>
        )}

        {mergePrompt && (
          <Card className="settings-section">
            <h2>Gộp dữ liệu khách</h2>
            <p>Bạn có dữ liệu học trên máy này chưa gộp vào tài khoản Google. Gộp bây giờ?</p>
            <div className="sentence-actions" style={{ gap: "8px" }}>
              <Button variant="default" disabled={mergeBusy} onClick={handleMerge}>
                {mergeBusy ? "Đang gộp…" : "Có, gộp dữ liệu"}
              </Button>
              <Button variant="outline" onClick={() => { setMergePrompt(false); syncNoticeRef.current = "skipped"; }}>Bỏ qua</Button>
            </div>
          </Card>
        )}

        <Button variant="outline" className="onboarding-link" onClick={() => router.push("/onboarding")}>
          Bắt đầu
        </Button>
        {notice && <p role="status">{notice}</p>}
      </>
    } right={null} />
  );
}

const signals: Record<string, string> = {
  idle: "Đang chuẩn bị đồng bộ…",
  syncing: "Đang đồng bộ…",
  synced: "Đã đồng bộ với tài khoản Google.",
  offline: "Chờ kết nối mạng.",
  retry: "Dữ liệu đã lưu trên máy. Bạn có thể thử đồng bộ lại.",
};
