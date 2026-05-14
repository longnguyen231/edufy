"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { Loader2, TrendingUp, Users, MessageSquare, BookOpen, BarChart3 } from "lucide-react"
import dynamic from "next/dynamic"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import { sessionAdminService } from "@/src/service/admin/session"
import adminSubscriptionPlanService from "@/src/service/admin/subscription-plan"
import adminFeedbackService from "@/src/service/admin/feedback"
import type { SessionSummary } from "@/src/type/admin/session"
import { useRevenueSummary } from "@/src/hook/admin/useRevenue"
import { useAuth } from "@/src/hook/useAuth"
import { resolveAdminScope } from "@/src/util/admin-access"

const StatCard = ({ label, value, icon, tone = "default" }: { label: string; value: string | number; icon?: React.ReactNode; tone?: "default" | "success" | "warning" }) => {
  const toneClasses =
    tone === "success"
      ? "bg-emerald-50 text-emerald-700 border-emerald-100"
      : tone === "warning"
        ? "bg-amber-50 text-amber-700 border-amber-100"
        : "bg-slate-50 text-slate-800 border-slate-100"
  return (
    <div className={`flex items-center justify-between rounded-2xl border p-4 shadow-sm ${toneClasses}`}>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
      </div>
      {icon && <div className="text-slate-400">{icon}</div>}
    </div>
  )
}

const formatDateTime = (value?: string | null) => {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date)
}

const formatCurrency = (value?: number | null) => {
  if (typeof value !== "number") return "—"
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value)
}

const RecentSessions = ({ data, isLoading }: { data: SessionSummary[]; isLoading: boolean }) => (
  <ComponentCard title="Buổi học gần đây" desc="Theo dõi nhanh các buổi học mới nhất.">
    <div className="max-h-full overflow-x-auto overflow-y-auto">
      <Table className="min-w-[900px] divide-y divide-slate-100">
        <TableHeader className="sticky top-0 z-10 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <TableRow>
            <TableCell isHeader className="px-4 py-3 text-left">Tên buổi</TableCell>
            <TableCell isHeader className="px-4 py-3 text-left">Môn</TableCell>
            <TableCell isHeader className="px-4 py-3 text-left">Gia sư</TableCell>
            <TableCell isHeader className="px-4 py-3 text-left">Học viên</TableCell>
            <TableCell isHeader className="px-4 py-3 text-left">Trạng thái</TableCell>
            <TableCell isHeader className="px-4 py-3 text-left">Thanh toán</TableCell>
            <TableCell isHeader className="px-4 py-3 text-left">Thời gian</TableCell>
            <TableCell isHeader className="px-4 py-3 text-right">Giá</TableCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={8} className="px-6 py-10 text-center text-slate-600">
                <div className="flex items-center justify-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  Đang tải...
                </div>
              </TableCell>
            </TableRow>
          ) : data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} className="px-6 py-10 text-center text-slate-500">
                Chưa có buổi học nào.
              </TableCell>
            </TableRow>
          ) : (
            data.map((item) => (
              <TableRow key={item.id} className="border-b border-slate-50 last:border-0">
                <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">{item.name}</TableCell>
                <TableCell className="px-4 py-3 text-sm text-slate-700">{item.subjectName ?? "—"}</TableCell>
                <TableCell className="px-4 py-3 text-sm text-slate-700">{item.tutor?.fullName ?? item.tutorName ?? "—"}</TableCell>
                <TableCell className="px-4 py-3 text-sm text-slate-700">{item.student?.fullName ?? item.studentName ?? "—"}</TableCell>
                <TableCell className="px-4 py-3">
                  <Badge variant="light" color="info">{item.status ?? "—"}</Badge>
                </TableCell>
                <TableCell className="px-4 py-3">
                  <Badge variant="light" color="light">{item.paymentStatus ?? "—"}</Badge>
                </TableCell>
                <TableCell className="px-4 py-3 text-sm text-slate-700">{formatDateTime(item.scheduledAt ?? item.date)}</TableCell>
                <TableCell className="px-4 py-3 text-right text-sm text-slate-700">{formatCurrency(item.lessonFee ?? item.price ?? null)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  </ComponentCard>
)

const PopularPlans = ({
  items,
  isLoading,
}: {
  items: Array<{ plan: { name: string; code: string }; totalRegistrations: number }>
  isLoading: boolean
}) => (
  <ComponentCard title="Gói subscription phổ biến" desc="Top gói đăng ký gia sư được chọn nhiều nhất.">
    {isLoading ? (
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Đang tải...
      </div>
    ) : items.length === 0 ? (
      <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>
    ) : (
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.plan.code} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 shadow-sm">
            <div>
              <p className="text-sm font-semibold text-slate-900">{item.plan.name}</p>
              <p className="text-xs text-slate-500">Mã: {item.plan.code}</p>
            </div>
            <Badge variant="light" color="success">{item.totalRegistrations} lượt</Badge>
          </div>
        ))}
      </div>
    )}
  </ComponentCard>
)

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false })

const ChartCard = ({
  title,
  categories,
  series,
  colors,
  description,
}: {
  title: string
  categories: string[]
  series: number[]
  colors: string[]
  description?: string
}) => {
  const options = useMemo(
    () => ({
      chart: { type: "bar" as const, toolbar: { show: false }, height: 300, animations: { enabled: true, easing: "easeinout", speed: 700 } },
      plotOptions: {
        bar: {
          horizontal: true,
          borderRadius: 10,
          barHeight: "65%",
          distributed: true,
        },
      },
      dataLabels: { enabled: true, style: { fontSize: "12px", colors: ["#0f172a"] } },
      xaxis: {
        categories,
        labels: { style: { colors: "#475569", fontSize: "12px" } },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: { labels: { style: { colors: "#475569", fontSize: "12px", fontWeight: 600 } } },
      tooltip: { theme: "light" },
      colors: colors,
      grid: { borderColor: "#e2e8f0", strokeDashArray: 4 },
    }),
    [categories, colors],
  )

  const dataSeries = [{ name: title, data: series }]

  return (
    <ComponentCard title={title} desc={description ?? ""}>
      <div className="relative">
        <ReactApexChart options={options} series={dataSeries} type="bar" height={300} />
      </div>
    </ComponentCard>
  )
}

const FeedbackSnapshot = ({
  total,
  average,
  good,
  bad,
  isLoading,
}: {
  total: number
  average: number
  good: number
  bad: number
  isLoading: boolean
}) => (
  <ComponentCard title="Feedback" desc="Ảnh hưởng của học viên tới gia sư.">
    {isLoading ? (
      <div className="flex items-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Đang tải...
      </div>
    ) : (
      <div className="grid gap-3 md:grid-cols-2">
        <StatCard label="Tổng feedback" value={total} icon={<MessageSquare className="h-5 w-5" />} />
        <StatCard label="Rating TB" value={average.toFixed(2)} icon={<TrendingUp className="h-5 w-5" />} />
        <StatCard label="Tốt" value={good} tone="success" />
        <StatCard label="Xấu" value={bad} tone="warning" />
      </div>
    )}
  </ComponentCard>
)

const SimpleBarChart = ({
  title,
  data,
  color,
}: {
  title: string
  data: Array<{ label: string; value: number }>
  color: string
}) => {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ComponentCard title={title} desc="Phân bổ nhanh theo trạng thái.">
      <div className="space-y-3">
        {data.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between text-sm text-slate-700">
              <span>{item.label}</span>
              <span className="font-semibold">{item.value}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full"
                style={{
                  width: `${(item.value / max) * 100}%`,
                  backgroundColor: color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </ComponentCard>
  )
}

export default function AdminOverview() {
  const { user } = useAuth()
  const adminScope = resolveAdminScope(user)
  const isFinanceView = adminScope === "finance"
  const isScheduleView = adminScope === "schedule"
  const sessionMetricsQuery = useQuery({
    queryKey: ["dashboard", "session-metrics"],
    queryFn: () => sessionAdminService.getSessionMetrics(),
    enabled: !isFinanceView || isScheduleView,
  })
  const revenueSummaryQuery = useRevenueSummary({ range: "WEEK" }, { enabled: !isFinanceView && !isScheduleView })

  const recentSessionsQuery = useQuery({
    queryKey: ["dashboard", "recent-sessions"],
    queryFn: async () => {
      const res = await sessionAdminService.searchSessions({ page: 0, size: 5, sort: "createdDate,desc" })
      return res.content ?? []
    },
    enabled: !isFinanceView || isScheduleView,
  })

  const planPopularityQuery = useQuery({
    queryKey: ["dashboard", "plan-popularity"],
    queryFn: () => adminSubscriptionPlanService.popularity(5),
    enabled: !isScheduleView,
  })

  const feedbackQuery = useQuery({
    queryKey: ["dashboard", "feedback-summary"],
    queryFn: () => adminFeedbackService.search({ page: 0, size: 1, sort: "createdDate,desc" }),
    enabled: !isFinanceView || isScheduleView,
  })

  const metrics = sessionMetricsQuery.data
  const revenueWeek = useMemo(() => {
    const periods = revenueSummaryQuery.data?.periods ?? []
    return periods.find((p) => p.period?.toLowerCase() === "week")?.netRevenue ?? 0
  }, [revenueSummaryQuery.data])
  const cards = useMemo(
    () => [
      { label: "Tổng buổi học", value: metrics?.totalSessions ?? 0, icon: <BookOpen className="h-5 w-5" /> },
      { label: "Sắp diễn ra", value: metrics?.upcomingSessions ?? 0, icon: <Users className="h-5 w-5" />, tone: "success" as const },
      { label: "Hoàn thành", value: metrics?.completedSessions ?? 0, icon: <TrendingUp className="h-5 w-5" /> },
      { label: "Đã hủy", value: metrics?.cancelledSessions ?? 0, icon: <MessageSquare className="h-5 w-5" />, tone: "warning" as const },
      { label: "Doanh thu tuần", value: formatCurrency(revenueWeek), icon: <TrendingUp className="h-5 w-5" /> },
    ],
    [metrics, revenueWeek],
  )

  const feedbackSummary = feedbackQuery.data?.summary

  const statusChartData = useMemo(
    () => [
      { label: "Sắp diễn ra", value: metrics?.upcomingSessions ?? 0 },
      { label: "Hoàn thành", value: metrics?.completedSessions ?? 0 },
      { label: "Đã hủy", value: metrics?.cancelledSessions ?? 0 },
    ],
    [metrics],
  )

  const planChartData = useMemo(() => {
    const items = planPopularityQuery.data ?? []
    if (items.length === 0) {
      return { labels: ["Chưa có dữ liệu"], values: [0] }
    }
    return {
      labels: items.map((item) => item.plan.name),
      values: items.map((item) => item.totalRegistrations),
    }
  }, [planPopularityQuery.data])

  if (isFinanceView) {
    return (
      <div className="space-y-6">
        <PopularPlans items={planPopularityQuery.data ?? []} isLoading={planPopularityQuery.isLoading} />
        <ChartCard
          title="Phổ biến gói subscription"
          categories={planChartData.labels}
          series={planChartData.values}
          colors={["#fb923c", "#f97316", "#fdba74", "#6366f1", "#a5b4fc"]}
          description="Top gói đăng ký được chọn nhiều nhất."
        />
      </div>
    )
  }

  if (isScheduleView) {
    return (
      <div className="space-y-6">
        <RecentSessions data={recentSessionsQuery.data ?? []} isLoading={recentSessionsQuery.isLoading} />
        <FeedbackSnapshot
          total={feedbackSummary?.total ?? 0}
          average={feedbackSummary?.average ?? 0}
          good={feedbackSummary?.goodCount ?? 0}
          bad={feedbackSummary?.badCount ?? 0}
          isLoading={feedbackQuery.isLoading}
        />
        <ChartCard
          title="Trạng thái buổi học"
          categories={statusChartData.map((d) => d.label)}
          series={statusChartData.map((d) => d.value)}
          colors={["#fb923c", "#fdba74", "#fed7aa"]}
          description="Phân bổ số buổi theo trạng thái chính."
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <StatCard key={card.label} label={card.label} value={card.value} icon={card.icon} tone={card.tone as any} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <RecentSessions data={recentSessionsQuery.data ?? []} isLoading={recentSessionsQuery.isLoading} />
        <div className="space-y-4">
          <PopularPlans items={planPopularityQuery.data ?? []} isLoading={planPopularityQuery.isLoading} />
          <FeedbackSnapshot
            total={feedbackSummary?.total ?? 0}
            average={feedbackSummary?.average ?? 0}
            good={feedbackSummary?.goodCount ?? 0}
            bad={feedbackSummary?.badCount ?? 0}
            isLoading={feedbackQuery.isLoading}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Trạng thái buổi học"
          categories={statusChartData.map((d) => d.label)}
          series={statusChartData.map((d) => d.value)}
          colors={["#fb923c", "#fdba74", "#fed7aa"]}
          description="Phân bổ số buổi theo trạng thái chính."
        />
        <ChartCard
          title="Phổ biến gói subscription"
          categories={planChartData.labels}
          series={planChartData.values}
          colors={["#fb923c", "#f97316", "#fdba74", "#6366f1", "#a5b4fc"]}
          description="Top gói đăng ký được chọn nhiều nhất."
        />
      </div>

    </div>
  )
}
