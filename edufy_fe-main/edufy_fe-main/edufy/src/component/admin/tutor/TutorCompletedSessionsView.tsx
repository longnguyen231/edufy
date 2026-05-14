"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import tutorSettlementService from "@/src/service/admin/tutor-settlement"
import type { TutorSettlementSession } from "@/src/type/admin/tutor-settlement"

interface TutorCompletedSessionsViewProps {
  tutorId: string
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value)

const formatTime = (value: string | null) => {
  if (!value) {
    return null
  }
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(value)) {
    return value.slice(0, 5)
  }
  return value
}

const buildDateLabel = (value: string | null) => {
  if (!value) {
    return null
  }
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) {
    return value
  }
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short" }).format(new Date(timestamp))
}

const formatSessionSchedule = (session: TutorSettlementSession) => {
  const dateLabel = buildDateLabel(session.date)
  const startLabel = formatTime(session.startHour)
  const endLabel = formatTime(session.endHour)

  if (!dateLabel && !startLabel && !endLabel) {
    return "Chưa cập nhật"
  }

  const timeRange =
    startLabel || endLabel
      ? `${startLabel ?? "?"}${endLabel ? ` - ${endLabel}` : ""}`
      : null

  if (!dateLabel) {
    return timeRange ?? "Chưa cập nhật"
  }

  return timeRange ? `${dateLabel} • ${timeRange}` : dateLabel
}

const toSessionTimestamp = (session: TutorSettlementSession) => {
  if (!session.date) {
    return 0
  }
  const baseDate = session.date.includes("T") ? session.date : `${session.date}T00:00:00`
  const startHour = session.startHour
    ? session.startHour.length === 5
      ? `${session.startHour}:00`
      : session.startHour
    : "00:00:00"
  const combined = session.date.includes("T") ? session.date : `${session.date}T${startHour}`
  const parsed = Date.parse(combined)
  if (!Number.isNaN(parsed)) {
    return parsed
  }
  const fallback = Date.parse(baseDate)
  return Number.isNaN(fallback) ? 0 : fallback
}

const sortSessions = (sessions: TutorSettlementSession[]) =>
  [...sessions].sort((a, b) => toSessionTimestamp(b) - toSessionTimestamp(a))

export default function TutorCompletedSessionsView({
  tutorId,
}: TutorCompletedSessionsViewProps) {
  const {
    data,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["tutor-completed-sessions", tutorId],
    queryFn: () => tutorSettlementService.getTutorCompletedSessions(tutorId),
    enabled: Boolean(tutorId),
  })

  const sessions = useMemo(() => sortSessions(data?.sessions ?? []), [data?.sessions])

  const totalTuition = useMemo(
    () =>
      sessions.reduce((acc, session) => {
        const fee = Number.isFinite(session.tuitionFee) ? session.tuitionFee : 0
        return acc + fee
      }, 0),
    [sessions],
  )

  return (
    <ComponentCard
      title={data?.tutorName ? `Buổi học đã hoàn tất - ${data.tutorName}` : "Buổi học đã hoàn tất"}
      desc="Theo dõi các buổi học hoàn thành để đảm bảo dữ liệu học phí chính xác."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
          <p className="text-sm text-slate-500 dark:text-slate-300">Số buổi hoàn tất</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
            {isLoading ? "..." : sessions.length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5">
          <p className="text-sm text-slate-500 dark:text-slate-300">Tổng học phí</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">
            {isLoading ? "..." : formatCurrency(totalTuition)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-transparent">
        <div className="border-b border-gray-100 px-4 py-3 dark:border-white/10 sm:px-6">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-200">
            Danh sách buổi học đã hoàn tất
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-300">
            {sessions.length > 0
              ? "Kiểm tra kỹ thông tin từng buổi và báo cáo khi phát hiện sai lệch."
              : "Chưa ghi nhận buổi học hoàn tất nào cho gia sư này."}
          </p>
        </div>
        <div className="max-w-full overflow-x-auto">
          <Table className="min-w-[720px] divide-y divide-gray-100 dark:divide-white/5">
            <TableHeader className="bg-slate-50 dark:bg-white/[0.02]">
              <TableRow>
                <TableCell
                  isHeader
                  className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Buổi học
                </TableCell>
                <TableCell
                  isHeader
                  className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Môn học
                </TableCell>
                <TableCell
                  isHeader
                  className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Thời gian
                </TableCell>
                <TableCell
                  isHeader
                  className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Học phí
                </TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white dark:bg-transparent">
              {isLoading ? (
                <TableRow>
                  <td className="px-6 py-4 text-center text-sm text-slate-500" colSpan={4}>
                    Đang tải dữ liệu buổi học...
                  </td>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <td className="px-6 py-4 text-center text-sm text-red-500" colSpan={4}>
                    Không thể tải danh sách buổi học. Vui lòng thử lại sau.
                  </td>
                </TableRow>
              ) : sessions.length === 0 ? (
                <TableRow>
                  <td className="px-6 py-4 text-center text-sm text-slate-500" colSpan={4}>
                    Chưa có buổi học hoàn tất để hiển thị.
                  </td>
                </TableRow>
              ) : (
                sessions.map((session) => (
                  <TableRow key={session.id} className="border-b border-gray-100 last:border-none dark:border-white/10">
                    <TableCell className="px-6 py-4 text-sm font-medium text-slate-700 dark:text-slate-100">
                      {session.name}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-500 dark:text-slate-300">
                      {session.subjectName ?? "Chưa cập nhật"}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-500 dark:text-slate-300">
                      {formatSessionSchedule(session)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-right text-sm font-semibold text-slate-700 dark:text-slate-100">
                      {formatCurrency(session.tuitionFee)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-slate-700 dark:text-white">Tổng học phí các buổi đã hoàn tất</p>
          <p>{isLoading ? "..." : formatCurrency(totalTuition)}</p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-300">
          Dữ liệu cập nhật tự động khi buổi học chuyển trạng thái “ĐÃ HOÀN TẤT”.
        </div>
      </div>
    </ComponentCard>
  )
}
