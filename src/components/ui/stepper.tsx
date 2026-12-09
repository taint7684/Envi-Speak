"use client";

import * as React from "react";

interface StepperProps {
  current: number;
  total: number;
  labels?: string[];
  className?: string;
}

export function Stepper({ current, total, labels, className }: StepperProps) {
  return (
    <div className={["stepper", className].filter(Boolean).join(" ")}>
      <div className="stepper-line">
        {Array.from({ length: Math.max(1, total - 1) }, (_, i) => (
          <div key={i} className={`stepper-line-segment ${i < current ? "is-done" : ""}`} />
        ))}
      </div>
      <div className="stepper-dots">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className={`stepper-dot ${i < current ? "is-done" : i === current ? "is-current" : "is-pending"}`} aria-current={i === current ? "true" : undefined}>
            {i === current && labels ? labels[i] : String(i + 1)}
          </div>
        ))}
      </div>
    </div>
  );
}
