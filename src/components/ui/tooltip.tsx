"use client";

import * as React from "react";

interface TooltipProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  side?: "top" | "right" | "bottom" | "left";
}

interface TooltipTriggerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface TooltipContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const Tooltip = React.forwardRef<HTMLDivElement, TooltipProps>(({ children, ...props }, ref) => (
  <div ref={ref} {...props}>{children}</div>
));
Tooltip.displayName = "Tooltip";

const TooltipTrigger = React.forwardRef<HTMLDivElement, TooltipTriggerProps>(({ children, ...props }, ref) => (
  <div ref={ref} {...props}>{children}</div>
));
TooltipTrigger.displayName = "TooltipTrigger";

const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={[
      "absolute z-50 rounded-xl border border-line bg-surface px-3 py-1 text-sm text-ink shadow-lg whitespace-nowrap",
      className,
    ].filter(Boolean).join(" ")}
    {...props}
  >
    {children}
  </div>
));
TooltipContent.displayName = "TooltipContent";

export { Tooltip, TooltipTrigger, TooltipContent };
