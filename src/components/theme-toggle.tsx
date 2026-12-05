"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  return (
    <div className="theme-options">
      <button
        className="theme-choice"
        type="button"
        onClick={() => {
          document.documentElement.dataset.theme = "light";
        }}
        aria-label="Giao diện sáng"
        title="Sáng"
      >
        <Sun size={20} aria-hidden="true" />
      </button>
      <button
        className="theme-choice"
        type="button"
        onClick={() => {
          document.documentElement.dataset.theme = "dark";
        }}
        aria-label="Giao diện tối"
        title="Tối"
      >
        <Moon size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
