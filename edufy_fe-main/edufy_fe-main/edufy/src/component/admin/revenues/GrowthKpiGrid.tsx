"use client";

import ComponentCard from "@/src/component/admin/common/ComponentCard";
import type { RevenueGrowthKpi } from "@/src/type/admin/revenue";

interface Props {
  kpis?: RevenueGrowthKpi[];
}

const formatCurrency = (value?: number | null) => {
  if (value == null) return "—";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);
};

const formatPercent = (value?: number | null) => {
  if (value == null) return "—";
  return `${value.toFixed(2)}%`;
};

const GrowthKpiGrid = ({ kpis }: Props) => {
  if (!kpis || kpis.length === 0) {
    return null;
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi) => (
        <ComponentCard key={kpi.label + kpi.bucket} title={kpi.label}>
          <div className="space-y-1">
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(kpi.value)}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.bucket || "—"}</p>
            <p className="text-xs font-semibold text-emerald-500">
              {kpi.delta != null && kpi.deltaRate != null
                ? `${formatCurrency(kpi.delta)} • ${formatPercent(kpi.deltaRate)}`
                : "—"}
            </p>
          </div>
        </ComponentCard>
      ))}
    </div>
  );
};

export default GrowthKpiGrid;
