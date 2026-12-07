"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { cloudChanged, saveAccountPreference } from "@/lib/account-data";
import { GUEST_PROFILE_ID, getLocalDb } from "@/lib/db";
import { useSyncAccount } from "@/components/sync-runtime";

export function ThemeToggle() {
  const { ready, user } = useSyncAccount();
  const profileId = user?.id ?? GUEST_PROFILE_ID;
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const load = () => void getLocalDb().preferences.get([profileId, "theme"]).then((entry) => {
      if (!active) return;
      if (entry?.value === "light" || entry?.value === "dark") document.documentElement.dataset.theme = entry.value;
      else delete document.documentElement.dataset.theme;
    }).catch(() => {});
    load();
    window.addEventListener(cloudChanged, load);
    return () => { active = false; window.removeEventListener(cloudChanged, load); };
  }, [ready, profileId]);

  function choose(theme: "light" | "dark") {
    if (!ready) return;
    document.documentElement.dataset.theme = theme;
    void saveAccountPreference(profileId, "theme", theme).catch(() => {});
  }
  return (
    <div className="theme-options">
      <button
        className="theme-choice"
        type="button"
        onClick={() => choose("light")}
        aria-label="Giao diện sáng"
        title="Sáng"
      >
        <Sun size={20} aria-hidden="true" />
      </button>
      <button
        className="theme-choice"
        type="button"
        onClick={() => choose("dark")}
        aria-label="Giao diện tối"
        title="Tối"
      >
        <Moon size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
