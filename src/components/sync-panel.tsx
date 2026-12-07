"use client";

import { useState } from "react";
import Image from "next/image";
import { getSupabaseClient } from "@/lib/supabase";
import { useSyncAccount } from "@/components/sync-runtime";

const signals = {
  idle: "Đang chuẩn bị đồng bộ…",
  syncing: "Đang đồng bộ…",
  synced: "Đã đồng bộ với tài khoản Google.",
  offline: "Chờ kết nối mạng.",
  retry: "Dữ liệu đã lưu trên máy. Bạn có thể thử đồng bộ lại.",
};

export function SyncPanel() {
  const { configured, ready, user, status, synchronize } = useSyncAccount();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const picture = user?.user_metadata?.avatar_url;
  const avatar = typeof picture === "string" && /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(picture) ? picture : undefined;

  async function openGoogle() {
    setBusy(true);
    setNotice("");
    try {
      const { error } = await getSupabaseClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/settings`, queryParams: { prompt: "select_account" } },
      });
      if (error) throw error;
    } catch {
      setNotice("Chưa mở được Google. Hãy kiểm tra cấu hình rồi thử lại.");
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setNotice("");
    try {
      const { error } = await getSupabaseClient().auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      setNotice("Bạn có thể thử đăng xuất lại.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="sync-panel" aria-label="Tài khoản và đồng bộ">
    <h2>Tài khoản và đồng bộ</h2>
    {!configured ? <p>Đồng bộ chưa được cấu hình. Bạn vẫn có thể học và lưu trên máy này.</p>
      : !ready ? <p role="status">Đang kiểm tra tài khoản…</p>
      : user ? <>
        {avatar && <Image src={avatar} alt="" width={36} height={36} unoptimized referrerPolicy="no-referrer" />}
        <p>{typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "Tài khoản của bạn"}</p>
        {user.email && <p>{user.email}</p>}
        <p role="status">{signals[status]}</p>
        <div className="sentence-actions">
          <button type="button" className="button button-primary" disabled={busy || status === "syncing"}
            onClick={() => void synchronize()}>Đồng bộ ngay</button>
          <button type="button" className="button button-outline" disabled={busy} onClick={() => void signOut()}>Đăng xuất</button>
        </div>
      </> : <>
        <p>Bạn đang học ở chế độ khách. Đăng nhập để lưu tiến độ theo tài khoản của bạn.</p>
        <button type="button" className="button button-primary" disabled={busy} onClick={() => void openGoogle()}>Đăng nhập bằng Google</button>
      </>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
