import { ProgressDashboard } from "@/components/progress-dashboard";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function ProgressPage() {
  return (
    <PracticeLayout title="Tiến bộ" left={<ProgressDashboard />} right={null} />
  );
}
