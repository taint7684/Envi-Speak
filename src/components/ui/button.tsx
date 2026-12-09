"use client";

import * as React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "destructive";
  size?: "default" | "sm" | "lg" | "icon";
}

const Component = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    const base = "inline-flex items-center justify-center gap-3 font-bold rounded-xl border transition-all disabled:opacity-80 disabled:pointer-events-none outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400 focus-visible:ring-offset-2";
    const variants: Record<string, string> = {
      default: "bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-[#092624] dark:hover:bg-teal-300",
      outline: "border border-line bg-surface text-ink hover:border-teal-600 dark:hover:text-teal-400",
      ghost: "bg-transparent text-ink hover:bg-surface-soft",
      destructive: "bg-transparent text-ink border border-line hover:bg-notice-bg hover:text-notice-text",
    };
    const sizes: Record<string, string> = {
      default: "min-h-[44px] px-4 text-base",
      sm: "min-h-[36px] px-3 text-sm",
      lg: "min-h-[56px] px-6 text-lg",
      icon: "min-h-[44px] min-w-[44px] px-0",
    };
    return (
      <button
        ref={ref}
        className={[base, variants[variant], sizes[size], className].filter(Boolean).join(" ")}
        {...props}
      />
    );
  },
);
Component.displayName = "Button";

export type { ButtonProps };
export { Component as Button };
