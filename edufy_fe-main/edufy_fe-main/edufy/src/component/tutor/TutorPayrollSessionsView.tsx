"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"

import payrollService from "@/src/service/payroll"
import type { TutorPayrollSessionItem } from "@/src/type/payroll"

const formatCurrencyValue = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

const TutorPayrollSessionsView = ({ payrollId }: { payrollId: string }) => {
  const [sessions, setSessions] = useState<TutorPayrollSessionItem[]>([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchSessions = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await payrollService.getTutorPayrollSessions(payrollId)
        setSessions(data)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Không thể tải danh sách buổi học."
        setError(message)
      } finally {
        setLoading(false)
      }
    }
    void fetchSessions()
  }, [payrollId])

  return (
    <section className="container mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-orange-500">Danh sách buổi học</p>
          <h1 className="text-3xl font-black text-slate-900">Các buổi học trong kỳ lương</h1>
          <p className="text-sm text-slate-500">Danh sách buổi học góp phần tạo kỳ lương này.</p>
        </div>
        <Link
          href="/tutor/payroll/list"
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
        >
          Quay lại danh sách lương
        </Link>
      </div>

      <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white/95 shadow-[0_24px_64px_-32px_rgba(249,115,22,0.5)]">
        <div className="max-w-full overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/60 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3 text-left">Tên buổi</th>
                <th className="px-6 py-3 text-left">Ngày</th>
                <th className="px-6 py-3 text-left">Thời gian</th>
                <th className="px-6 py-3 text-left">Gia sư</th>
                <th className="px-6 py-3 text-right">Giá</th>
                <th className="px-6 py-3 text-left">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    <div className="flex items-center justify-center gap-3">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      <span>Đang tải dữ liệu...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-rose-500">
                    {error}
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Chưa có buổi học nào cho kỳ lương này.
                  </td>
                </tr>
              ) : (
                sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-orange-50/40">
                    <td className="px-6 py-4 font-semibold text-slate-900">{session.name}</td>
                    <td className="px-6 py-4">{session.date ?? session.startDate ?? "—"}</td>
                    <td className="px-6 py-4">
                      {session.startHour} - {session.endHour}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{session.tutor?.username ?? "—"}</p>
                      <p className="text-xs text-slate-500">Chủ đề: {session.subjectName ?? "Đang cập nhật"}</p>
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-orange-500">{formatCurrencyValue(session.price)}</td>
                    <td className="px-6 py-4 text-slate-600">{session.status ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

export default TutorPayrollSessionsView
