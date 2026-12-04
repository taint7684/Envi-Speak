"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { isSupportedPushEndpoint } from "@/lib/push-endpoint";

export function ReminderSettings() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const publicKey = process.env.NEXT_PUBLIC_VAPID_KEY;
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let active = true;
    void navigator.serviceWorker.getRegistration().then(async (registration) => {
      const subscription = await registration?.pushManager?.getSubscription();
      if (active) setEnabled(Boolean(subscription));
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  async function toggle() {
    if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setNotice("Thiết bị hoặc bản triển khai này chưa có nhắc luyện.");
      return;
    }
    setBusy(true);
    try {
      if (!enabled && await Notification.requestPermission() !== "granted") {
        setNotice("Bạn có thể bật quyền thông báo trong cài đặt thiết bị.");
        return;
      }
      const client = getSupabaseClient();
      const { data } = await client.auth.getSession();
      if (!data.session) { setNotice("Đăng nhập để bật hoặc tắt nhắc luyện."); return; }
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration?.active) { setNotice("Mở lại app rồi thử nhắc luyện."); return; }
      const existing = await registration.pushManager.getSubscription();
      const userId = data.session.user.id;
      if (enabled && existing) {
        const removed = await client.from("reminder_subscriptions").delete()
          .eq("user_id", userId).eq("endpoint", existing.endpoint);
        if (removed.error) throw removed.error;
        await existing.unsubscribe();
        setEnabled(false);
        setNotice("Đã tắt nhắc luyện.");
        return;
      }
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: publicKey,
      });
      if (!isSupportedPushEndpoint(subscription.endpoint)) {
        if (!existing) await subscription.unsubscribe();
        setNotice("Dịch vụ thông báo của trình duyệt này chưa được hỗ trợ.");
        return;
      }
      const saved = await client.from("reminder_subscriptions").upsert({
        user_id: userId, endpoint: subscription.endpoint, subscription: subscription.toJSON(),
      });
      if (saved.error) {
        if (!existing) await subscription.unsubscribe();
        throw saved.error;
      }
      setEnabled(true);
      setNotice("Đã bật nhắc luyện hằng ngày.");
    } catch {
      setNotice("Bạn có thể thử lại khi có mạng.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="sentence-card">
    <h2>Nhắc luyện</h2>
    <button type="button" className="button button-outline" disabled={busy || !publicKey} onClick={() => void toggle()}>
      {enabled ? "Tắt nhắc luyện" : "Bật nhắc luyện"}
    </button>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
