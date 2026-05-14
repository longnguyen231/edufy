"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowUpRight, Loader2, RefreshCcw } from "lucide-react"

import payrollService from "@/src/service/payroll"
import type { TutorMonthlyStatistic } from "@/src/type/payroll"

const currencyFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" })

const formatCurrencyValue = (value: number) => currencyFormatter.format(value ?? 0)

interface TutorMonthlyStatisticCardProps {
  month?: number
  year?: number
}

const TutorMonthlyStatisticCard = ({ month, year }: TutorMonthlyStatisticCardProps) => {
  const normalizedMonth = typeof month === "number" && Number.isFinite(month) ? month : undefined
  const normalizedYear = typeof year === "number" && Number.isFinite(year) ? year : undefined

  const [statistic, setStatistic] = useState<TutorMonthlyStatistic | null>(null)
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isMounted = true
    const fetchStatistic = async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await payrollService.getTutorMonthlyStatistic({ month: normalizedMonth, year: normalizedYear })
        if (isMounted) {
          setStatistic(result)
        }
      } catch (fetchError) {
        if (isMounted) {
          const message = fetchError instanceof Error ? fetchError.message : "Không thể tải thống kê."
          setError(message)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }
    void fetchStatistic()
    return () => {
      isMounted = false
    }
  }, [normalizedMonth, normalizedYear, reloadKey])

  const referenceMonth = normalizedMonth ?? statistic?.month
  const referenceYear = normalizedYear ?? statistic?.year
  const fallbackDate = useMemo(() => new Date(), [])
  const displayMonth = referenceMonth ?? fallbackDate.getMonth() + 1
  const displayYear = referenceYear ?? fallbackDate.getFullYear()
  const detailHref = useMemo(() => {
    const params = new URLSearchParams()
    if (referenceMonth) {
      params.set("month", String(referenceMonth))
    }
    if (referenceYear) {
      params.set("year", String(referenceYear))
    }
    const query = params.toString()
    return query ? `/tutor/payroll/request/monthly?${query}` : "/tutor/payroll/request/monthly"
  }, [referenceMonth, referenceYear])

  const hasSessions = (statistic?.totalSessions ?? 0) > 0

  return (
    <aside className="relative isolate rounded-[32px] border border-orange-100 bg-gradient-to-b from-white/80 via-orange-50/40 to-white/80 p-6 text-slate-900 shadow-[0_30px_60px_-40px_rgba(249,115,22,0.7)]">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-orange-500">Thống kê nhanh</p>
        <h2 className="text-2xl font-black">
          Kết quả tháng {displayMonth.toString().padStart(2, "0")}/{displayYear}
        </h2>
        <p className="text-sm text-slate-600">
          Số liệu tổng hợp theo bộ lọc tháng, năm bạn đang nhập trong biểu mẫu bên cạnh.
        </p>
      </div>

      <div className="mt-6 space-y-4" aria-live="polite">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-white/60 bg-white/70 p-6 text-center text-sm text-slate-500">
            <Loader2 className="mb-3 h-5 w-5 animate-spin text-orange-500" />
            Đang tải thống kê thu nhập...
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-100 bg-white/80 p-6 text-center">
            <p className="text-sm font-medium text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((prev) => prev + 1)}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-orange-200 px-4 py-2 text-sm font-semibold text-orange-600 transition hover:border-orange-300 hover:text-orange-700"
            >
              <RefreshCcw className="h-4 w-4" />
              Thử tải lại
            </button>
          </div>
        ) : !hasSessions ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white/80 p-6 text-center text-slate-600">
            <p className="text-sm font-semibold text-slate-700">Tháng này không có buổi học nào.</p>
            <p className="mt-2 text-xs text-slate-500">Hãy cập nhật lại bộ lọc tháng, năm nếu cần xem kỳ khác.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-3xl border border-white/60 bg-gradient-to-r from-orange-500 via-pink-500 to-orange-400 p-6 text-white shadow-lg">
              <p className="text-xs uppercase tracking-[0.3em] text-white/80">Tổng tiền dự kiến</p>
              <p className="mt-3 text-3xl font-black leading-tight">{formatCurrencyValue(statistic?.totalAmount ?? 0)}</p>
              <p className="mt-2 text-sm text-white/80">Tương ứng {statistic?.totalSessions ?? 0} buổi học hoàn thành.</p>
              <div className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80">
                <ArrowUpRight className="h-4 w-4" />
                Cập nhật tự động
              </div>
              <Link
                href={detailHref}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/30"
              >
                <ArrowUpRight className="h-4 w-4" />
                Xem chi tiết buổi học
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/70 bg-white/90 p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Số buổi</p>
                <p className="mt-3 text-4xl font-black text-slate-900">{statistic?.totalSessions ?? 0}</p>
                <p className="mt-1 text-sm text-slate-500">Đã hoàn tất và đủ điều kiện thanh toán.</p>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/90 p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Tổng thu nhập</p>
                <p className="mt-3 text-2xl font-black text-orange-500">{formatCurrencyValue(statistic?.totalAmount ?? 0)}</p>
                <p className="mt-1 text-sm text-slate-500">Sẽ được chuyển khoản sau khi đơn được duyệt.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-xs text-slate-500">
        Mẹo: Nếu để trống tháng/năm, hệ thống sẽ tự động lấy thống kê theo thời điểm hiện tại.
      </p>
    </aside>
  )
}

export default TutorMonthlyStatisticCard
