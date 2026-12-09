"use client";

import * as React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string;
  error?: string;
}

export function Input({ className, label, helper, error, ...props }: InputProps) {
  const id = React.useId();
  return (
    <div className="w-full">
      {label && <label htmlFor={id} className="block text-xs font-semibold text-ink-soft mb-1">{label}</label>}
      <input
        id={id}
        className={[
          "w-full min-h-[44px] px-3 py-1 rounded-xl border border-line bg-page text-ink placeholder:text-ink-soft",
          "focus:outline-none focus:border-teal-600 dark:focus:border-teal-600 focus:ring-1 focus:ring-teal-600 dark:focus:ring-teal-600",
          error ? "border-notice-text focus:border-notice-text focus:ring-notice-text" : "",
          className,
        ].filter(Boolean).join(" ")}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-notice-text">{error}</p>}
      {!error && helper && <p className="mt-1 text-xs text-ink-soft">{helper}</p>}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helper?: string;
  error?: string;
}

export function Textarea({ className, label, helper, error, ...props }: TextareaProps) {
  const id = React.useId();
  return (
    <div className="w-full">
      {label && <label htmlFor={id} className="block text-xs font-semibold text-ink-soft mb-1">{label}</label>}
      <textarea
        id={id}
        className={[
          "w-full min-h-[100px] px-3 py-1.5 rounded-xl border border-line bg-page text-ink placeholder:text-ink-soft",
          "focus:outline-none focus:border-teal-600 dark:focus:border-teal-600 focus:ring-1 focus:ring-teal-600 dark:focus:ring-teal-600",
          error ? "border-notice-text focus:border-notice-text focus:ring-notice-text" : "",
          className,
        ].filter(Boolean).join(" ")}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-notice-text">{error}</p>}
      {!error && helper && <p className="mt-1 text-xs text-ink-soft">{helper}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helper?: string;
  error?: string;
}

export function Select({ className, label, helper, error, children, ...props }: SelectProps) {
  const id = React.useId();
  return (
    <div className="w-full">
      {label && <label htmlFor={id} className="block text-xs font-semibold text-ink-soft mb-1">{label}</label>}
      <select
        id={id}
        className={[
          "w-full min-h-[44px] px-3 py-1 rounded-xl border border-line bg-page text-ink appearance-none",
          "focus:outline-none focus:border-teal-600 dark:focus:border-teal-600 focus:ring-1 focus:ring-teal-600 dark:focus:ring-teal-600",
          error ? "border-notice-text focus:border-notice-text focus:ring-notice-text" : "",
          className,
        ].filter(Boolean).join(" ")}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-notice-text">{error}</p>}
      {!error && helper && <p className="mt-1 text-xs text-ink-soft">{helper}</p>}
    </div>
  );
}
