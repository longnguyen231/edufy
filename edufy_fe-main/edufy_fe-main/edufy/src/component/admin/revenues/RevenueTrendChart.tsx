"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import ComponentCard from "@/src/component/admin/common/ComponentCard";
import type { RevenueGroupBy, RevenueSeriesPoint } from "@/src/type/admin/revenue";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface Props {
  series?: RevenueSeriesPoint[];
  groupBy: RevenueGroupBy;
  isLoading?: boolean;
}

const formatCurrency = (value?: number | null) => {
  if (value == null) return 0;
  return Number.isFinite(value) ? Math.round(value) : 0;
};

const RevenueTrendChart = ({ series, groupBy, isLoading }: Props) => {
  const categories = series?.map((p) => p.label) ?? [];
  const chartSeries = [
    { name: "Net", type: "line" as const, data: series?.map((p) => formatCurrency(p.netRevenue)) ?? [] },
    { name: "Buổi học", type: "column" as const, data: series?.map((p) => formatCurrency(p.sessionRevenue)) ?? [] },
    { name: "Subscription", type: "column" as const, data: series?.map((p) => formatCurrency(p.subscriptionRevenue)) ?? [] },
  ];

  const options = useMemo(
    () => ({
      chart: {
        stacked: true,
        toolbar: { show: false },
        animations: { enabled: true, speed: 500 },
      },
      stroke: { curve: "smooth" as const, width: [3, 0, 0] },
      plotOptions: { bar: { columnWidth: "55%", borderRadius: 4 } },
      dataLabels: { enabled: false },
      xaxis: { categories, labels: { rotate: -15 } },
      yaxis: { labels: { formatter: (val: number) => `${Math.round(val / 1000000)}m` } },
      colors: ["#4f46e5", "#22c55e", "#0ea5e9"],
      tooltip: { shared: true, intersect: false },
      grid: { strokeDashArray: 4 },
    }),
    [categories],
  );

  return (
    <ComponentCard
      title="Revenue trend"
      desc={`Nhóm theo ${groupBy.toLowerCase()}, bao gồm net, buổi học và subscription.`}
    >
      {isLoading && <div className="h-8 w-24 rounded bg-slate-100 dark:bg-white/10" />}
      <ReactApexChart options={options} series={chartSeries} type="line" height={340} />
    </ComponentCard>
  );
};

export default RevenueTrendChart;
