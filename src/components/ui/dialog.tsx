"use client";

import * as React from "react";

interface DialogProps extends React.HTMLAttributes<HTMLDivElement> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface DialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface DialogTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  children: React.ReactNode;
}

interface DialogDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children: React.ReactNode;
}

const Dialog = React.forwardRef<HTMLDivElement, DialogProps>(({ open, onOpenChange, children, ...props }, ref) => (
  <div ref={ref} {...props}>
    {open && (
      <>
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={() => onOpenChange(false)} />
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="relative w-full max-w-lg m-4">{children}</div>
        </div>
      </>
    )}
  </div>
));
Dialog.displayName = "Dialog";

const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={[
      "relative rounded-2xl border border-line bg-surface p-6 shadow-lg outline-none focus:outline-none",
      className,
    ].filter(Boolean).join(" ")}
    {...props}
  >
    {children}
  </div>
));
DialogContent.displayName = "DialogContent";

const DialogHeader = React.forwardRef<HTMLDivElement, DialogHeaderProps>(({ className, children, ...props }, ref) => (
  <div ref={ref} className={["flex flex-col space-y-1.5 text-center sm:text-left", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </div>
));
DialogHeader.displayName = "DialogHeader";

const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(({ className, children, ...props }, ref) => (
  <h2 ref={ref} className={["text-2xl font-semibold tracking-tight text-ink", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </h2>
));
DialogTitle.displayName = "DialogTitle";

const DialogDescription = React.forwardRef<HTMLParagraphElement, DialogDescriptionProps>(({ className, children, ...props }, ref) => (
  <p ref={ref} className={["text-sm text-ink-soft", className].filter(Boolean).join(" ")} {...props}>
    {children}
  </p>
));
DialogDescription.displayName = "DialogDescription";

export { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription };
