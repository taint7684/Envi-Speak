"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, Mic, Volume2, Edit3, CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

interface PracticeLayoutProps {
  title: string;
  subtitle?: string;
  currentStep?: number;
  totalSteps?: number;
  left: ReactNode;
  right: ReactNode;
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  showBack?: boolean;
}

export function PracticeLayout({ title, subtitle, currentStep, totalSteps, left, right, primaryAction, secondaryActions, showBack = true }: PracticeLayoutProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="practice-layout">
      <header className="practice-layout-header">
        {showBack && (
          <button type="button" className="icon-button" onClick={() => { window.history.back(); }} aria-label="Về trang trước">
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
        )}
        <div className="practice-layout-header-content">
          <h1 className="practice-layout-title">{title}</h1>
          {subtitle && <p className="practice-layout-subtitle">{subtitle}</p>}
        </div>
        <div className="practice-layout-header-actions">
          <Button variant="ghost" size="icon" aria-label="Cài đặt">
            <Volume2 size={18} aria-hidden="true" />
          </Button>
        </div>
      </header>

      {currentStep !== undefined && totalSteps !== undefined && (
        <div className="practice-layout-stepper">
          <Progress value={(currentStep / totalSteps) * 100} aria-label="Tiến độ bài học" />
          <div className="practice-layout-step-labels">
            <span className={`practice-layout-step-label ${currentStep >= 0 ? "is-current" : ""}`}>Bắt đầu</span>
            {Array.from({ length: totalSteps }, (_, i) => (
              <span key={i} className={`practice-layout-step-label ${i < currentStep ? "is-done" : i === currentStep ? "is-current" : "is-pending"}`}>
                Bước {i + 1}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="practice-layout-body">
        <div className="practice-layout-left">{left}</div>
        <div className="practice-layout-right">{right}</div>
      </div>

      <footer className={`practice-layout-footer ${scrolled ? "is-visible" : ""}`}>
        <div className="practice-layout-footer-inner">
          <div className="practice-layout-secondary">{secondaryActions}</div>
          <div className="practice-layout-primary">{primaryAction}</div>
        </div>
      </footer>
    </div>
  );
}
