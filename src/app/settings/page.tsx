import Link from "next/link";
import { SyncPanel } from "@/components/sync-panel";
import { ThemeToggle } from "@/components/theme-toggle";
import { ReminderSettings } from "@/components/reminder-settings";

export default function SettingsPage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <h1>Cài đặt</h1>
      </section>

      <section className="settings-section">
        <ThemeToggle />
      </section>

      <section className="settings-section">
        <SyncPanel />
      </section>
      <ReminderSettings />

      <Link className="button button-outline onboarding-link" href="/onboarding">
        Bắt đầu
      </Link>
    </div>
  );
}
