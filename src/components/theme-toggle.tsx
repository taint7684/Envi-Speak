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
        aria-label="Light"
        title="Light"
      >
        <Sun size={20} aria-hidden="true" />
      </button>
      <button
        className="theme-choice"
        type="button"
        onClick={() => {
          document.documentElement.dataset.theme = "dark";
        }}
        aria-label="Dark"
        title="Dark"
      >
        <Moon size={20} aria-hidden="true" />
      </button>
    </div>
  );
}
