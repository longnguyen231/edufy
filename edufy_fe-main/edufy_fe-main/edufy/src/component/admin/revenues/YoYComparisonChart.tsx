"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import ComponentCard from "@/src/component/admin/common/ComponentCard";
import type { RevenueSeriesPoint } from "@/src/type/admin/revenue";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

interface Props {
  current?: RevenueSeriesPoint[];
  previous?: RevenueSeriesPoint[];
}

const buildSeriesData = (points?: RevenueSeriesPoint[]) => {
  const map = new Map<string, number>();
  const labelMap = new Map<string, string>();
  (points ?? []).forEach((p) => {
    const key = p.bucket || p.bucketStart || "";
    if (!key) return;
    map.set(key, p.netRevenue ?? 0);
    labelMap.set(key, p.label || key);
  });
  return { map, labelMap };
};

const YoYComparisonChart = ({ current, previous }: Props) => {
  const { categories, currentData, previousData } = useMemo(() => {
    const currentMaps = buildSeriesData(current);
    const prevMaps = buildSeriesData(previous);
    const keys = Array.from(new Set([...currentMaps.map.keys(), ...prevMaps.map.keys()])).sort();
    const labels = keys.map((key) => currentMaps.labelMap.get(key) || prevMaps.labelMap.get(key) || key);
    const currentSeries = keys.map((key) => currentMaps.map.get(key) ?? 0);
    const previousSeries = keys.map((key) => prevMaps.map.get(key) ?? 0);
    return { categories: labels, currentData: currentSeries, previousData: previousSeries };
  }, [current, previous]);

  const options = useMemo(
    () => ({
      chart: { toolbar: { show: false } },
      stroke: { curve: "smooth" as const, width: 3 },
      dataLabels: { enabled: false },
      xaxis: { categories, labels: { rotate: -20 } },
      colors: ["#22c55e", "#94a3b8"],
      tooltip: { shared: true },
      grid: { strokeDashArray: 4 },
    }),
    [categories],
  );

  const series = [
    { name: "Hiện tại", data: currentData },
    { name: "Kỳ so sánh", data: previousData },
  ];

  return (
    <ComponentCard title="So sánh kỳ trước" desc="Đường net revenue giữa kỳ hiện tại và kỳ tham chiếu.">
      <ReactApexChart options={options} series={series} type="line" height={300} />
    </ComponentCard>
  );
};

export default YoYComparisonChart;
