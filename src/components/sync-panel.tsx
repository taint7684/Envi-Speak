"use client";

import { appendEvent, getLocalDb, GUEST_PROFILE_ID } from "@/lib/db";
import { importGuestEvents, syncAccount } from "@/lib/sync";
import { getSupabaseClient } from "@/lib/supabase";
import { useState, type FormEvent } from "react";

export function SyncPanel() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const enableSync = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    setErrorMessage("");

    try {
      const client = getSupabaseClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw new Error(`Supabase session check failed: ${error.message}`);

      const session = data.session;
      if (!session) {
        await appendEvent(GUEST_PROFILE_ID, "sync_requested", { v: 1 });
        const { error: signInError } = await client.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/settings`,
          },
        });
        if (signInError) {
          throw new Error(`Supabase sign-in failed: ${signInError.message}`);
        }
        setStatus("Bật đồng bộ");
        return;
      }

      await appendEvent(session.user.id, "sync_enabled", { v: 1 });
      const guestEvents = await getLocalDb().events
        .where("profileId")
        .equals(GUEST_PROFILE_ID)
        .count();
      if (guestEvents > 0) await importGuestEvents(session.user.id);

      const result = await syncAccount(session.user.id);
      setStatus(
        result.status === "synced"
          ? "Tiến độ đã được đồng bộ."
          : result.status === "offline"
            ? "Đang ngoại tuyến. Bạn vẫn có thể luyện với các bài đã tải."
            : "Đăng nhập lại",
      );
    } catch (caught) {
      const message =
        caught instanceof Error ? caught.message : "The sync operation failed.";
      console.error("Could not enable Supabase sync.", caught);
      setErrorMessage(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="sync-panel" onSubmit={enableSync}>
      <label className="sync-email">
        <span>Email</span>
        <input
          autoComplete="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <button className="button button-primary" type="submit" disabled={busy}>
        Bật đồng bộ
      </button>
      <p className="sync-status" aria-live="polite">
        {status}
      </p>
      {errorMessage && (
        <p className="sync-error" role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
