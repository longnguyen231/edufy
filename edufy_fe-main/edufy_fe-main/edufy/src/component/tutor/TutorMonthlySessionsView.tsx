"use client"

/** @jsxImportSource react */
import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowLeft, CalendarDays, Clock4, Loader2, RefreshCcw } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import payrollService from "@/src/service/payroll"
import type { TutorMonthlySession } from "@/src/type/payroll"

const currencyFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" })

const formatCurrencyValue = (value: number) => currencyFormatter.format(value ?? 0)

const formatDate = (value: string) => {
  if (!value) {
    return "Chưa cập nhật"
  }
  try {
    const date = new Date(value)
    return date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })
  } catch (error) {
    return value
  }
}

const formatHour = (value: string) => (value ? value.slice(0, 5) : "--:--")

interface TutorMonthlySessionsViewProps {
  month?: number
  year?: number
}

const TutorMonthlySessionsView: React.FC<TutorMonthlySessionsViewProps> = ({ month, year }) => {
  const normalizedMonth = typeof month === "number" && Number.isFinite(month) ? month : undefined
  const normalizedYear = typeof year === "number" && Number.isFinite(year) ? year : undefined

  const [sessions, setSessions] = useState<TutorMonthlySession[]>([])
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isMounted = true
    const fetchSessions = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await payrollService.getTutorMonthlySessions({ month: normalizedMonth, year: normalizedYear })
        if (isMounted) {
          setSessions(data)
        }
      } catch (fetchError) {
        if (isMounted) {
          const message = fetchError instanceof Error ? fetchError.message : "Không thể tải danh sách buổi học."
          setError(message)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }
    void fetchSessions()
    return () => {
      isMounted = false
    }
  }, [normalizedMonth, normalizedYear, reloadKey])

  const fallbackDate = useMemo(() => new Date(), [])
  const displayMonth = normalizedMonth ?? fallbackDate.getMonth() + 1
  const displayYear = normalizedYear ?? fallbackDate.getFullYear()

  let listContent: React.ReactNode
  if (isLoading) {
    listContent = (
      <div className="rounded-[32px] border border-orange-100 bg-white/90 p-10 text-center text-slate-500">
        <Loader2 className="mx-auto mb-4 h-6 w-6 animate-spin text-orange-500" />
        Đang tải danh sách buổi học...
      </div>
    )
  } else if (error) {
    listContent = (
      <div className="rounded-[32px] border border-rose-100 bg-white/90 p-10 text-center">
        <p className="text-sm font-semibold text-rose-600">{error}</p>
        <Button onClick={() => setReloadKey((prev) => prev + 1)} className="mt-4 rounded-full bg-rose-500 text-white">
          Thử lại
        </Button>
      </div>
    )
  } else if (sessions.length === 0) {
    listContent = (
      <div className="rounded-[32px] border border-dashed border-slate-200 bg-white/80 p-10 text-center text-slate-500">
        <p className="text-lg font-semibold text-slate-700">Chưa có dữ liệu</p>
        <p className="mt-2 text-sm">Tháng này chưa ghi nhận buổi học nào đủ điều kiện thanh toán.</p>
      </div>
    )
  } else {
    listContent = (
      <div className="space-y-4">
        {sessions.map((session) => (
          <article
            key={session.id}
            className="rounded-3xl border border-white/80 bg-white/95 p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(249,115,22,0.15)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">{session.name}</h2>
                <p className="mt-1 text-sm text-slate-500">{session.subjectName ?? "Chưa cập nhật môn học"}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-orange-500">Thù lao</p>
                <p className="mt-2 text-3xl font-black text-orange-500">{formatCurrencyValue(session.price)}</p>
                <p className="mt-1 text-sm text-slate-500">Trạng thái: <span className="font-semibold text-slate-900">{session.status ?? "--"}</span></p>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 text-sm text-slate-600">
                <CalendarDays className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Ngày học</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">{formatDate(session.date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 text-sm text-slate-600">
                <Clock4 className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Thời gian</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">
                    {formatHour(session.startHour)} - {formatHour(session.endHour)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-4 text-sm text-slate-600">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-orange-500">
                  VNĐ
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Giá trị</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">{formatCurrencyValue(session.price)}</p>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    )
  }

  return (
    <section className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-100 py-16">
      <div className="container mx-auto max-w-5xl space-y-8">
        <div className="rounded-[32px] border border-orange-100 bg-white/90 p-8 shadow-[0_30px_80px_-40px_rgba(249,115,22,0.7)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-orange-500">Chi tiết thu nhập</p>
              <h1 className="mt-2 text-3xl font-black text-slate-900">
                Buổi học tháng {displayMonth.toString().padStart(2, "0")}/{displayYear}
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-500">
                Danh sách các buổi đã hoàn thành trong tháng được lựa chọn. Những buổi này được dùng để tính toán tổng thu nhập hiển thị ở trang yêu cầu nhận lương.
              </p>
            </div>
            <div className="flex flex-col items-end gap-3 text-right">
              <Link
                href={{
                  pathname: "/tutor/payroll/request",
                  query: normalizedMonth && normalizedYear ? { month: normalizedMonth, year: normalizedYear } : undefined,
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-orange-600 underline-offset-4 transition hover:text-orange-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Quay lại tạo đơn
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReloadKey((prev) => prev + 1)}
                className="inline-flex items-center gap-2 rounded-full border-orange-200 text-orange-600 hover:bg-orange-50"
              >
                <RefreshCcw className="h-4 w-4" />
                Tải lại dữ liệu
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-6">{listContent}</div>
      </div>
    </section>
  )
}

export default TutorMonthlySessionsView
