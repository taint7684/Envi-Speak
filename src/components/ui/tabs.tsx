"use client";

import * as React from "react";

interface TabsListProps extends React.HTMLAttributes<HTMLUListElement> {
  children: React.ReactNode;
}

interface TabsTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

interface TabsContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const TabsList = React.forwardRef<HTMLUListElement, TabsListProps>(({ className, children, ...props }, ref) => (
  <ul
    ref={ref}
    className={["inline-flex h-10 items-center gap-1 border-b border-line p-1", className].filter(Boolean).join(" ")}
    {...props}
  >
    {children}
  </ul>
));
TabsList.displayName = "TabsList";

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(({ className, children, ...props }, ref) => (
  <button
    ref={ref}
    className={[
      "flex items-center justify-center px-4 py-2 text-sm font-medium transition-all rounded-lg border border-transparent text-ink-soft hover:text-teal-600 dark:hover:text-teal-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:focus-visible:ring-teal-400",
      className,
    ].filter(Boolean).join(" ")}
    {...props}
  >
    {children}
  </button>
));
TabsTrigger.displayName = "TabsTrigger";

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(({ className, children, ...props }, ref) => (
  <div ref={ref} className={["mt-4", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </div>
));
TabsContent.displayName = "TabsContent";

export { TabsList, TabsTrigger, TabsContent };
