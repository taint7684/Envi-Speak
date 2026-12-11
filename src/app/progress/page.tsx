import { ProgressDashboard } from "@/components/progress-dashboard";
import { PracticeLayout } from "@/components/layout/practice-layout";

export default function ProgressPage() {
  return (
    <PracticeLayout title="Tiến bộ" subtitle="Theo dõi thời gian nói, lịch sử luyện và các mốc B2." className="personal-workspace" left={<ProgressDashboard />} right={null} />
  );
}
