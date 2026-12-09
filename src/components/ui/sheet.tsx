"use client";

import * as React from "react";

interface SheetProps extends React.HTMLAttributes<HTMLDivElement> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

interface SheetContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface SheetHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface SheetTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  children: React.ReactNode;
}

interface SheetDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode;
}

const Sheet = React.forwardRef<HTMLDivElement, SheetProps>(({ open, onOpenChange, children, ...props }, ref) => (
  <div ref={ref} {...props}>
    {open && (
      <>
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={() => onOpenChange(false)} />
        <div className="fixed inset-0 z-50 flex items-end">
          <div className="relative w-full max-w-md m-4">{children}</div>
        </div>
      </>
    )}
  </div>
));
Sheet.displayName = "Sheet";

const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={[
      "relative rounded-2xl-t border border-line bg-surface p-6 shadow-xl outline-none focus:outline-none",
      className,
    ].filter(Boolean).join(" ")}
    {...props}
  >
    {children}
  </div>
));
SheetContent.displayName = "SheetContent";

const SheetHeader = React.forwardRef<HTMLDivElement, SheetHeaderProps>(({ className, children, ...props }, ref) => (
  <div ref={ref} className={["flex flex-col space-y-1.5 text-center sm:text-left", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </div>
));
SheetHeader.displayName = "SheetHeader";

const SheetTitle = React.forwardRef<HTMLHeadingElement, SheetTitleProps>(({ className, children, ...props }, ref) => (
  <h2 ref={ref} className={["text-2xl font-semibold tracking-tight text-ink", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </h2>
));
SheetTitle.displayName = "SheetTitle";

const SheetDescription = React.forwardRef<HTMLParagraphElement, SheetDescriptionProps>(({ className, children, ...props }, ref) => (
  <p ref={ref} className={["text-sm text-ink-soft", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </p>
));
SheetDescription.displayName = "SheetDescription";

export { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription };
