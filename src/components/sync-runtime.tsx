"use client";

import { liveQuery } from "dexie";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cloudChanged } from "@/lib/account-data";
import { getLocalDb } from "@/lib/db";
import { getSupabaseClient } from "@/lib/supabase";
import { syncAccount } from "@/lib/sync";

const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
type Status = "idle" | "syncing" | "synced" | "offline" | "retry";
const AccountContext = createContext<{
  configured: boolean;
  ready: boolean;
  user: User | null;
  status: Status;
  synchronize: () => Promise<void>;
}>({ configured, ready: !configured, user: null, status: "idle", synchronize: async () => {} });

export function useSyncAccount() {
  return useContext(AccountContext);
}

export function SyncRuntime({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!configured);
  const [syncStatus, setSyncStatus] = useState<{ id: string; value: Status }>();
  const active = useRef<User | null>(null);
  const id = user?.id;

  useEffect(() => {
    if (!configured) return;
    try {
      const { data } = getSupabaseClient().auth.onAuthStateChange((_event, session) => {
        active.current = session?.user ?? null;
        setUser(active.current);
        setReady(true);
      });
      return () => data.subscription.unsubscribe();
    } catch {
      const timer = window.setTimeout(() => setReady(true), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  const synchronize = useCallback(async () => {
    if (!id || active.current?.id !== id) return;
    if (!navigator.onLine) {
      setSyncStatus({ id, value: "offline" });
      return;
    }
    setSyncStatus({ id, value: "syncing" });
    try {
      const result = await syncAccount(id);
      if (active.current?.id !== id) return;
      setSyncStatus({ id, value: result.status === "signed_out" ? "idle" : result.status });
      if (result.pulled) window.dispatchEvent(new Event(cloudChanged));
    } catch {
      if (active.current?.id === id) setSyncStatus({ id, value: navigator.onLine ? "retry" : "offline" });
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let debounce: number;
    const refresh = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => void synchronize(), 350);
    };
    const visible = () => { if (document.visibilityState === "visible") refresh(); };
    const subscription = liveQuery(() => getLocalDb().outbox.where("profileId").equals(id).count())
      .subscribe({ next: (count) => { if (count) refresh(); }, error: refresh });
    refresh();
    const timer = window.setInterval(visible, 60_000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    document.addEventListener("visibilitychange", visible);
    return () => {
      subscription.unsubscribe();
      window.clearInterval(timer);
      window.clearTimeout(debounce);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [id, synchronize]);

  return <AccountContext.Provider value={{
    configured, ready, user, synchronize, status: syncStatus && syncStatus.id === id ? syncStatus.value : "idle",
  }}>{children}</AccountContext.Provider>;
}
