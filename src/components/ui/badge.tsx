"use client";

import * as React from "react";

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline";
  className?: string;
  children: React.ReactNode;
}

export function Badge({ className, variant = "default", children, ...props }: BadgeProps) {
  const variants: Record<string, string> = {
    default: "bg-teal-600 text-white",
    secondary: "bg-surface-soft text-ink",
    outline: "border border-line bg-surface text-ink",
  };
  return (
    <div
      className={[
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border",
        variants[variant],
        className,
      ].filter(Boolean).join(" ")}
      {...props}
    >
      {children}
    </div>
  );
}
