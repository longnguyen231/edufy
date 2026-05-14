"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

import ComponentCard from "@/src/component/admin/common/ComponentCard";
import type { SessionMetrics } from "@/src/type/admin/session";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface SessionStatusChartProps {
  metrics?: SessionMetrics;
  isLoading?: boolean;
}

const SessionStatusChart = ({ metrics, isLoading }: SessionStatusChartProps) => {
  const data = useMemo(() => {
    const items = [
      { label: "Sắp diễn ra", value: metrics?.upcomingSessions ?? 0 },
      { label: "Hoàn thành", value: metrics?.completedSessions ?? 0 },
      { label: "Đã hủy", value: metrics?.cancelledSessions ?? 0 },
    ];
    const total = items.reduce((sum, item) => sum + item.value, 0);
    return { items, total };
  }, [metrics]);

  const chartOptions = useMemo(
    () => ({
      chart: { type: "donut" as const },
      labels: data.items.map((item) => item.label),
      colors: ["#38bdf8", "#34d399", "#f97316"],
      legend: { position: "bottom" as const, labels: { colors: "#475569" } },
      dataLabels: {
        formatter: (val: number) => `${val.toFixed(1)}%`,
        style: { fontSize: "13px", fontWeight: 600 },
      },
      stroke: { width: 0 },
      plotOptions: {
        pie: {
          donut: {
            labels: {
              show: true,
              total: {
                label: "Tổng",
                formatter: () => new Intl.NumberFormat("vi-VN").format(data.total),
              },
            },
          },
        },
      },
    }),
    [data.items, data.total],
  );

  return (
    <ComponentCard title="Biểu đồ trạng thái buổi học" desc="Tỉ trọng theo các trạng thái chính trong hệ thống.">
      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Đang tải dữ liệu...
        </div>
      ) : data.total === 0 ? (
        <p className="text-sm text-slate-500">Chưa có dữ liệu để hiển thị biểu đồ.</p>
      ) : (
        <ReactApexChart type="donut" height={320} series={data.items.map((item) => item.value)} options={chartOptions} />
      )}
    </ComponentCard>
  );
};

export default SessionStatusChart;

