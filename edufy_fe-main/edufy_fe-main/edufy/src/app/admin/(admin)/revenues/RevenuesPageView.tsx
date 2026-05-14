"use client";

// import dynamic from "next/dynamic";
import { SetStateAction, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { type Dayjs } from "dayjs";

import ComponentCard from "@/src/component/admin/common/ComponentCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/src/component/admin/ui/table";
import Button from "@/src/component/admin/ui/button/Button";
import {
  // useRevenueChart,
  // useRevenueComparison,
  useRevenueExport,
  useRevenueSummary,
  useRevenueTimeseries,
  // useStudentRevenue,
  // useTutorRevenue,
  usePackageRevenue,
  // useSessionRevenue,
} from "@/src/hook/admin/useRevenue";
import RevenueTrendChart from "@/src/component/admin/revenues/RevenueTrendChart";
// import YoYComparisonChart from "@/src/component/admin/revenues/YoYComparisonChart";
// import GrowthKpiGrid from "@/src/component/admin/revenues/GrowthKpiGrid";
import BaseDateRangePicker from "@/src/component/common/BaseDateRangePicker";
import { toApiDate } from "@/src/util/date";
import type {
  // RevenueChart as RevenueChartType,
  RevenueCompareTo,
  RevenueExportPayload,
  RevenueGroupBy,
  RevenueRange,
  RevenueSummary as RevenueSummaryType,
  RevenueTableParams,
  RevenueTimeSeriesFilter,
  // RevenueComparisonFilter,
} from "@/src/type/admin/revenue";
import type { PageResponse } from "@/src/type/admin/session";

// const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

const RANGE_OPTIONS: { label: string; value: RevenueRange }[] = [
  { label: "Tuần", value: "WEEK" },
  { label: "Tháng", value: "MONTH" },
  { label: "Quý", value: "QUARTER" },
  { label: "Năm", value: "YEAR" },
  { label: "Tùy chọn", value: "CUSTOM" },
];

const GROUP_BY_OPTIONS: { label: string; value: RevenueGroupBy }[] = [
  { label: "Ngày", value: "DAY" },
  { label: "Tuần", value: "WEEK" },
  { label: "Tháng", value: "MONTH" },
  { label: "Quý", value: "QUARTER" },
  { label: "Năm", value: "YEAR" },
];

const COMPARE_OPTIONS: { label: string; value: RevenueCompareTo }[] = [
  { label: "Kỳ trước", value: "PREVIOUS_PERIOD" },
  { label: "Cùng kỳ năm trước", value: "PREVIOUS_YEAR" },
];

const formatCurrency = (value?: number | null) => {
  if (value == null) return "—";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(parsed);
};

const RevenueSummaryCards = ({ data, isLoading }: { data?: RevenueSummaryType; isLoading: boolean }) => {
  if (!data && isLoading) {
    // eslint-disable-next-line react/no-children-prop
    return <ComponentCard title="Đang tải" children={undefined} />;
  }
  const cards = (data?.periods ?? []).map((item) => ({
    label: item.period.toUpperCase(),
    revenue: item.netRevenue,
    detail: `${formatCurrency(item.sessionRevenue)} (buổi) • ${formatCurrency(item.subscriptionRevenue)} (gói)`,
  }));
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <ComponentCard key={card.label} title={card.label}>
          <div className="space-y-1">
            <p className="text-sm text-slate-500 dark:text-slate-300">Tổng doanh thu</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">
              {isLoading ? "…" : formatCurrency(card.revenue)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{card.detail}</p>
          </div>
        </ComponentCard>
      ))}
    </div>
  );
};

// const RevenuePieChart = ({ distribution }: { distribution?: RevenueChartType["distribution"] }) => {
//   const labels = distribution?.map((d) => d.label) ?? [];
//   const values = distribution?.map((d) => d.amount ?? 0) ?? [];
//   const options = useMemo(
//     () => ({
//       labels,
//       colors: ["#22c55e", "#06b6d4", "#f97316", "#0ea5e9"],
//       legend: { position: "bottom" as const },
//       dataLabels: { enabled: true },
//     }),
//     [labels],
//   );
//   return (
//     <ComponentCard title="Cơ cấu doanh thu" desc="Phân bổ theo nguồn doanh thu.">
//       <div className="flex items-center gap-4">
//         <PieChartIcon className="hidden h-10 w-10 text-emerald-500 md:block" />
//         <ReactApexChart options={options} series={values} type="pie" height={300} />
//       </div>
//     </ComponentCard>
//   );
// };

const buildTableFooter = (
  data?: PageResponse<unknown>,
  onPrev?: () => void,
  onNext?: () => void,
) => {
  if (!data) return null;
  const { page, totalPages } = data;
  return (
    <div className="flex items-center justify-between pt-3 text-sm text-slate-500 dark:text-slate-300">
      <div>Trang {page + 1} / {Math.max(totalPages, 1)}</div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 0}
          onClick={onPrev}
          className="rounded-lg border border-gray-200 px-3 py-1 disabled:opacity-50 dark:border-white/10"
        >
          Trước
        </button>
        <button
          type="button"
          disabled={page + 1 >= totalPages}
          onClick={onNext}
          className="rounded-lg border border-gray-200 px-3 py-1 disabled:opacity-50 dark:border-white/10"
        >
          Sau
        </button>
      </div>
    </div>
  );
};

// const StudentsTable = ({ filter }: { filter: RevenueTableParams }) => {
//   const [page, setPage] = useState(0);
//   const [keyword, setKeyword] = useState("");
//   const [sort, setSort] = useState("netRevenue,DESC");
//   const params = useMemo(() => ({ ...filter, page, size: 10, keyword: keyword || undefined, sort }), [filter, page, keyword, sort]);
//   const { data, isLoading } = useStudentRevenue(params);
//   return (
//     <ComponentCard title="Học viên đóng góp doanh thu" desc="Tổng hợp theo học viên, có thể tìm kiếm và xuất Excel.">
//       <div className="mb-3 flex flex-wrap items-center gap-3">
//         <input
//           value={keyword}
//           onChange={(e) => { setKeyword(e.target.value); setPage(0); }}
//           placeholder="Tìm theo tên hoặc ID học viên"
//           className="h-10 w-full max-w-sm rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
//         />
//         <select
//           value={sort}
//           onChange={(e) => setSort(e.target.value)}
//           className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
//         >
//           <option value="netRevenue,DESC">Net giảm dần</option>
//           <option value="netRevenue,ASC">Net tăng dần</option>
//           <option value="sessionCount,DESC">Số buổi giảm dần</option>
//           <option value="lastSession,DESC">Mới nhất</option>
//         </select>
//         <ExportButton type="students" filter={params} />
//       </div>
//       <div className="overflow-x-auto">
//         <Table>
//           <TableHeader>
//             <TableRow>
//               <TableCell>Học viên</TableCell>
//               <TableCell>Net</TableCell>
//               <TableCell>Doanh thu</TableCell>
//               <TableCell>Hoàn</TableCell>
//               <TableCell>Buổi</TableCell>
//               <TableCell>Buổi gần nhất</TableCell>
//             </TableRow>
//           </TableHeader>
//           <TableBody>
//             {data?.content.map((row) => (
//               <TableRow key={row.studentId}>
//                 <TableCell>{row.studentName || row.studentId || "—"}</TableCell>
//                 <TableCell className="font-semibold text-emerald-600">{formatCurrency(row.netRevenue)}</TableCell>
//                 <TableCell>{formatCurrency(row.totalRevenue)}</TableCell>
//                 <TableCell>{formatCurrency(row.refundedAmount)}</TableCell>
//                 <TableCell>{row.sessionCount}</TableCell>
//                 <TableCell>{formatDate(row.lastSessionDate)}</TableCell>
//               </TableRow>
//             ))}
//             {!isLoading && (data?.content?.length ?? 0) === 0 && (
//               <TableRow>
//                 <TableCell colSpan={6} className="text-center text-sm text-slate-500">
//                   Không có dữ liệu.
//                 </TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </div>
//       {buildTableFooter(data, () => setPage((p) => Math.max(p - 1, 0)), () => setPage((p) => (p + 1 < (data?.totalPages ?? 0) ? p + 1 : p)))}
//     </ComponentCard>
//   );
// };

// const TutorsTable = ({ filter }: { filter: RevenueTableParams }) => {
//   const [page, setPage] = useState(0);
//   const [keyword, setKeyword] = useState("");
//   const [sort, setSort] = useState("netRevenue,DESC");
//   const params = useMemo(() => ({ ...filter, page, size: 10, keyword: keyword || undefined, sort }), [filter, page, keyword, sort]);
//   const { data, isLoading } = useTutorRevenue(params);
//   return (
//     <ComponentCard title="Thu nhập theo gia sư" desc="Số liệu dựa trên buổi học hoàn tất.">
//       <div className="mb-3 flex flex-wrap items-center gap-3">
//         <input
//           value={keyword}
//           onChange={(e) => { setKeyword(e.target.value); setPage(0); }}
//           placeholder="Tìm theo gia sư"
//           className="h-10 w-full max-w-sm rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
//         />
//         <select
//           value={sort}
//           onChange={(e) => setSort(e.target.value)}
//           className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
//         >
//           <option value="netRevenue,DESC">Net giảm dần</option>
//           <option value="netRevenue,ASC">Net tăng dần</option>
//           <option value="completedSessions,DESC">Buổi hoàn tất</option>
//           <option value="lastSession,DESC">Mới nhất</option>
//         </select>
//         <ExportButton type="tutors" filter={params} />
//       </div>
//       <div className="overflow-x-auto">
//         <Table>
//           <TableHeader>
//             <TableRow>
//               <TableCell>Gia sư</TableCell>
//               <TableCell>Net</TableCell>
//               <TableCell>Doanh thu</TableCell>
//               <TableCell>Hoàn</TableCell>
//               <TableCell>Buổi hoàn tất</TableCell>
//               <TableCell>Buổi gần nhất</TableCell>
//             </TableRow>
//           </TableHeader>
//           <TableBody>
//             {data?.content.map((row) => (
//               <TableRow key={row.tutorId}>
//                 <TableCell>{row.tutorName || row.tutorId || "—"}</TableCell>
//                 <TableCell className="font-semibold text-emerald-600">{formatCurrency(row.netRevenue)}</TableCell>
//                 <TableCell>{formatCurrency(row.totalRevenue)}</TableCell>
//                 <TableCell>{formatCurrency(row.refundedAmount)}</TableCell>
//                 <TableCell>{row.completedSessions}</TableCell>
//                 <TableCell>{formatDate(row.lastSessionDate)}</TableCell>
//               </TableRow>
//             ))}
//             {!isLoading && (data?.content?.length ?? 0) === 0 && (
//               <TableRow>
//                 <TableCell colSpan={6} className="text-center text-sm text-slate-500">
//                   Không có dữ liệu.
//                 </TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </div>
//       {buildTableFooter(data, () => setPage((p) => Math.max(p - 1, 0)), () => setPage((p) => (p + 1 < (data?.totalPages ?? 0) ? p + 1 : p)))}
//     </ComponentCard>
//   );
// };

const PackagesTable = ({ filter }: { filter: RevenueTableParams }) => {
  const [page, setPage] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [sort, setSort] = useState("revenue,DESC");
  const params = useMemo(() => ({ ...filter, page, size: 10, keyword: keyword || undefined, sort }), [filter, page, keyword, sort]);
  const { data, isLoading } = usePackageRevenue(params);
  return (
    <ComponentCard title="Gói / Subscription" desc="Doanh thu từ tutor subscription, kèm số lượt mua.">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input
          value={keyword}
          onChange={(e) => { setKeyword(e.target.value); setPage(0); }}
          placeholder="Tìm gói"
          className="h-10 w-full max-w-sm rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
        >
          <option value="revenue,DESC">Doanh thu giảm dần</option>
          <option value="revenue,ASC">Doanh thu tăng dần</option>
          <option value="purchaseCount,DESC">Lượt mua</option>
          <option value="lastPurchaseAt,DESC">Mới nhất</option>
        </select>
        <ExportButton type="packages" filter={params} />
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableCell>Gói</TableCell>
              <TableCell>Doanh thu</TableCell>
              <TableCell>Số lượt</TableCell>
              <TableCell>Mua gần nhất</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data?.content.map((row) => (
              <TableRow key={row.planId}>
                <TableCell>{row.planName || row.planId || "—"}</TableCell>
                <TableCell className="font-semibold text-emerald-600">{formatCurrency(row.totalRevenue)}</TableCell>
                <TableCell>{row.purchaseCount}</TableCell>
                <TableCell>{formatDate(row.lastPurchaseAt)}</TableCell>
              </TableRow>
            ))}
            {!isLoading && (data?.content?.length ?? 0) === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-sm text-slate-500">
                  Không có dữ liệu.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {buildTableFooter(data, () => setPage((p) => Math.max(p - 1, 0)), () => setPage((p) => (p + 1 < (data?.totalPages ?? 0) ? p + 1 : p)))}
    </ComponentCard>
  );
};

// const SessionsTable = ({ filter }: { filter: RevenueTableParams }) => {
//   const [page, setPage] = useState(0);
//   const [keyword, setKeyword] = useState("");
//   const [sort, setSort] = useState("date,DESC");
//   const params = useMemo(() => ({ ...filter, page, size: 10, keyword: keyword || undefined, sort }), [filter, page, keyword, sort]);
//   const { data, isLoading } = useSessionRevenue(params);
//   return (
//     <ComponentCard title="Doanh thu từng buổi học" desc="Theo dõi từng buổi, trạng thái thanh toán.">
//       <div className="mb-3 flex flex-wrap items-center gap-3">
//         <input
//           value={keyword}
//           onChange={(e) => { setKeyword(e.target.value); setPage(0); }}
//           placeholder="Tìm buổi học, học viên, gia sư"
//           className="h-10 w-full max-w-sm rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
//         />
//         <select
//           value={sort}
//           onChange={(e) => setSort(e.target.value)}
//           className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
//         >
//           <option value="date,DESC">Ngày mới nhất</option>
//           <option value="date,ASC">Ngày cũ nhất</option>
//           <option value="price,DESC">Giá giảm dần</option>
//           <option value="price,ASC">Giá tăng dần</option>
//         </select>
//         <ExportButton type="sessions" filter={params} />
//       </div>
//       <div className="overflow-x-auto">
//         <Table>
//           <TableHeader>
//             <TableRow>
//               <TableCell>Buổi học</TableCell>
//               <TableCell>Ngày</TableCell>
//               <TableCell>Gia sư</TableCell>
//               <TableCell>Học viên</TableCell>
//               <TableCell>Giá</TableCell>
//               <TableCell>Trạng thái</TableCell>
//               <TableCell>Thanh toán</TableCell>
//             </TableRow>
//           </TableHeader>
//           <TableBody>
//             {data?.content.map((row) => (
//               <TableRow key={row.sessionId}>
//                 <TableCell>{row.sessionName || row.sessionId}</TableCell>
//                 <TableCell>{formatDate(row.date)}</TableCell>
//                 <TableCell>{row.tutorName || "—"}</TableCell>
//                 <TableCell>{row.studentName || "—"}</TableCell>
//                 <TableCell>{formatCurrency(row.price)}</TableCell>
//                 <TableCell>{row.status ?? "—"}</TableCell>
//                 <TableCell>{row.paymentStatus ?? "—"}</TableCell>
//               </TableRow>
//             ))}
//             {!isLoading && (data?.content?.length ?? 0) === 0 && (
//               <TableRow>
//                 <TableCell colSpan={7} className="text-center text-sm text-slate-500">
//                   Không có dữ liệu.
//                 </TableCell>
//               </TableRow>
//             )}
//           </TableBody>
//         </Table>
//       </div>
//       {buildTableFooter(data, () => setPage((p) => Math.max(p - 1, 0)), () => setPage((p) => (p + 1 < (data?.totalPages ?? 0) ? p + 1 : p)))}
//     </ComponentCard>
//   );
// };

const ExportButton = ({ type, filter }: { type: RevenueExportPayload["type"]; filter: RevenueTableParams }) => {
  const exportMutation = useRevenueExport();
  return (
    <Button
      startIcon={<Download className="h-4 w-4" />}
      onClick={() => exportMutation.mutate({ ...filter, type })}
      disabled={exportMutation.isPending}
    >
      Xuất Excel
    </Button>
  );
};

const RevenuesPageView = () => {
  const [range, setRange] = useState<RevenueRange>("MONTH");
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [groupBy, setGroupBy] = useState<RevenueGroupBy>("MONTH");
  const [compareTo, setCompareTo] = useState<RevenueCompareTo>("PREVIOUS_PERIOD");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [showGrowth, setShowGrowth] = useState(true);
  const filter = useMemo<RevenueTableParams>(
    () => ({
      range,
      from: toApiDate(dateRange[0]) || undefined,
      to: toApiDate(dateRange[1]) || undefined,
    }),
    [range, dateRange],
  );
  const timeseriesFilter = useMemo<RevenueTimeSeriesFilter>(() => ({ ...filter, groupBy }), [filter, groupBy]);
  // const comparisonFilter = useMemo<RevenueComparisonFilter | undefined>(
  //   () => (compareEnabled || showGrowth ? { ...timeseriesFilter, compareTo } : undefined),
  //   [compareEnabled, showGrowth, timeseriesFilter, compareTo],
  // );

  const summaryQuery = useRevenueSummary(filter);
  const timeseriesQuery = useRevenueTimeseries(timeseriesFilter);
  // const comparisonQuery = useRevenueComparison(comparisonFilter);
  // const chartQuery = useRevenueChart(filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Revenue Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            Tổng hợp doanh thu, phân bổ và bảng chi tiết cho quản trị viên tài chính.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as RevenueRange)}
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
          >
            {RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <BaseDateRangePicker
            value={dateRange}
            onChange={(range: SetStateAction<[Dayjs | null, Dayjs | null]>) => setDateRange(range)}
            allowClear
            size="middle"
            className="h-10"
          />
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as RevenueGroupBy)}
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white"
          >
            {GROUP_BY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-200">
            <input
              type="checkbox"
              checked={compareEnabled}
              onChange={(e) => setCompareEnabled(e.target.checked)}
              className="h-4 w-4"
            />
            So sánh
          </label>
          <select
            value={compareTo}
            onChange={(e) => setCompareTo(e.target.value as RevenueCompareTo)}
            disabled={!compareEnabled && !showGrowth}
            className="h-10 rounded-lg border border-gray-200 px-3 text-sm dark:border-white/10 dark:bg-gray-900 dark:text-white disabled:opacity-60"
          >
            {COMPARE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-200">
            <input
              type="checkbox"
              checked={showGrowth}
              onChange={(e) => setShowGrowth(e.target.checked)}
              className="h-4 w-4"
            />
            KPIs tăng trưởng
          </label>
        </div>
      </div>

      <RevenueSummaryCards data={summaryQuery.data} isLoading={summaryQuery.isLoading} />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <RevenueTrendChart
          series={timeseriesQuery.data?.series}
          groupBy={groupBy}
          isLoading={timeseriesQuery.isLoading}
        />
        {/* <RevenuePieChart distribution={chartQuery.data?.distribution} /> */}
      </div>

      {/* {(compareEnabled || showGrowth) && (
        <>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <YoYComparisonChart
              current={comparisonQuery.data?.currentSeries}
              previous={comparisonQuery.data?.compareSeries}
            />
            <ComponentCard title="Biến động net revenue" desc="So sánh kỳ hiện tại và kỳ tham chiếu.">
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-200">
                <div className="flex items-center justify-between">
                  <span>Hiện tại</span>
                  <span className="font-semibold">{formatCurrency(comparisonQuery.data?.current?.netRevenue)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Kỳ tham chiếu</span>
                  <span>{formatCurrency(comparisonQuery.data?.previous?.netRevenue)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Chênh lệch</span>
                  <span className="font-semibold text-emerald-600">
                    {formatCurrency(comparisonQuery.data?.delta?.netDelta)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Tỷ lệ</span>
                  <span className="font-semibold text-emerald-600">
                    {comparisonQuery.data?.delta?.netDeltaRate != null
                      ? `${comparisonQuery.data.delta.netDeltaRate.toFixed(2)}%`
                      : "—"}
                  </span>
                </div>
              </div>
            </ComponentCard>
          </div>
          {showGrowth && <GrowthKpiGrid kpis={comparisonQuery.data?.growthKpis} />}
        </>
      )} */}

      {/* <div className="grid gap-4 lg:grid-cols-2">
        <StudentsTable filter={filter} />
        <TutorsTable filter={filter} />
      </div> */}

      <div className="grid gap-4 lg:grid-cols-2">
        <PackagesTable filter={filter} />
        {/* <SessionsTable filter={filter} /> */}
      </div>
    </div>
  );
};

export default RevenuesPageView;
