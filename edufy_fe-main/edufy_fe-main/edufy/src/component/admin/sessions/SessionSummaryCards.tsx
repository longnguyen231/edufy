import ComponentCard from "@/src/component/admin/common/ComponentCard";
import type { SessionMetrics } from "@/src/type/admin/session";

interface SessionSummaryCardsProps {
  metrics?: SessionMetrics;
  isLoading?: boolean;
}

const cardConfig: Array<{
  key: keyof SessionMetrics;
  label: string;
  format?: (value: number) => string;
  accent?: string;
}> = [
  { key: "totalSessions", label: "Tổng buổi học", accent: "text-brand-500" },
  { key: "upcomingSessions", label: "Sắp diễn ra", accent: "text-info-500" },
  { key: "completedSessions", label: "Hoàn thành", accent: "text-success-500" },
  { key: "cancelledSessions", label: "Đã hủy", accent: "text-error-500" },
];

const SessionSummaryCards = ({ metrics, isLoading }: SessionSummaryCardsProps) => {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {cardConfig.map(({ key, label, format, accent }) => {
        const value = metrics?.[key] ?? 0;
        const display = format ? format(value) : new Intl.NumberFormat("vi-VN").format(value);
        return (
          <ComponentCard key={key} title={label}>
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500 dark:text-slate-300">
                {isLoading ? "Đang tính toán..." : label}
              </span>
              <span className={`text-2xl font-semibold ${accent ?? "text-slate-800 dark:text-white"}`}>
                {isLoading ? "…" : display}
              </span>
            </div>
          </ComponentCard>
        );
      })}
    </div>
  );
};

export default SessionSummaryCards;
