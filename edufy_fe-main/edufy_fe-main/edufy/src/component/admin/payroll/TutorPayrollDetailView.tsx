"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { useRouter } from "next/navigation"
import { Loader2, RefreshCw, QrCode, XCircle } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import Pagination from "@/src/component/admin/tables/Pagination"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import BaseDatePicker from "@/src/component/common/BaseDatePicker"
import tutorPayrollAdminService from "@/src/service/admin/payroll"
import subjectService from "@/src/service/subject"
import type { Subject } from "@/src/type/subject"
import type {
  TutorPayrollPaymentInfo,
  TutorPayrollSessionItem,
  TutorPayrollSessionListFilters,
} from "@/src/type/payroll"
import TutorPayrollQrModal from "./TutorPayrollQrModal"
import { toApiDate } from "@/src/util/date"


const formatCurrencyValue = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

const createDefaultFilterState = () => ({
  name: "",
  subjectId: "all",
  startDate: null as Dayjs | null,
  endDate: null as Dayjs | null,
  startHour: "",
  endHour: "",
  minPrice: "",
  maxPrice: "",
})

type FilterState = ReturnType<typeof createDefaultFilterState>

const parsePriceInput = (value: string): number | null => {
  if (!value || value.trim().length === 0) {
    return null
  }
  const parsed = Number(value)
  return Number.isNaN(parsed) ? null : parsed
}

const TutorPayrollDetailView = ({ payrollId }: { payrollId: string }) => {
  const router = useRouter()
  const [filterForm, setFilterForm] = useState<FilterState>(() => createDefaultFilterState())
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(() => createDefaultFilterState())
  const [sessions, setSessions] = useState<TutorPayrollSessionItem[]>([])
  const [sessionsTotal, setSessionsTotal] = useState(0)
  const [sessionsPage, setSessionsPage] = useState(0)
  const [isSessionsLoading, setSessionsLoading] = useState(false)
  const [sessionsError, setSessionsError] = useState<string | null>(null)

  const [subjects, setSubjects] = useState<Subject[]>([])
  const [isSubjectsLoading, setSubjectsLoading] = useState(false)
  const [subjectsError, setSubjectsError] = useState<string | null>(null)

  const [qrTargetId, setQrTargetId] = useState<string | null>(null)
  const [qrPaymentInfo, setQrPaymentInfo] = useState<TutorPayrollPaymentInfo | null>(null)
  const [isQrLoading, setQrLoading] = useState(false)
  const [qrError, setQrError] = useState<string | null>(null)

  const pageSize = 10

  const filtersPayload = useMemo<TutorPayrollSessionListFilters>(() => {
    return {
      name: appliedFilters.name.trim() || null,
      subjectId: appliedFilters.subjectId !== "all" ? appliedFilters.subjectId : null,
      startDate: toApiDate(appliedFilters.startDate),
      endDate: toApiDate(appliedFilters.endDate),
      startHour: appliedFilters.startHour || null,
      endHour: appliedFilters.endHour || null,
      minPrice: parsePriceInput(appliedFilters.minPrice),
      maxPrice: parsePriceInput(appliedFilters.maxPrice),
    }
  }, [appliedFilters])

  const totalPages = useMemo(() => {
    if (pageSize <= 0) {
      return 1
    }
    return Math.max(1, Math.ceil(sessionsTotal / pageSize))
  }, [pageSize, sessionsTotal])

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true)
    setSessionsError(null)
    try {
      const result = await tutorPayrollAdminService.getPayrollSessions(payrollId, {
        page: sessionsPage,
        size: pageSize,
        filters: filtersPayload,
      })
      setSessions(result.data)
      setSessionsTotal(result.metadata.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách buổi."
      setSessionsError(message)
    } finally {
      setSessionsLoading(false)
    }
  }, [filtersPayload, pageSize, payrollId, sessionsPage])

  const loadSubjects = useCallback(async () => {
    setSubjectsLoading(true)
    setSubjectsError(null)
    try {
      const subjectList = await subjectService.getSubjects()
      setSubjects(subjectList)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách môn học."
      setSubjectsError(message)
    } finally {
      setSubjectsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!payrollId) {
      return
    }
    void loadSessions()
  }, [loadSessions, payrollId])

  useEffect(() => {
    void loadSubjects()
  }, [loadSubjects])

  const handleApplyFilters = () => {
    setAppliedFilters(filterForm)
    setSessionsPage(0)
  }

  const handleResetFilters = () => {
    const defaults = createDefaultFilterState()
    setFilterForm(defaults)
    setAppliedFilters(defaults)
    setSessionsPage(0)
  }

  const handleChangePage = (nextPage: number) => {
    const normalized = Math.max(1, Math.min(nextPage, totalPages))
    setSessionsPage(normalized - 1)
  }

  const loadQrPayment = async (targetId: string) => {
    setQrLoading(true)
    setQrError(null)
    try {
      const paymentInfo = await tutorPayrollAdminService.getPayrollPaymentInfo(targetId)
      setQrPaymentInfo(paymentInfo)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể lấy mã QR."
      setQrError(message)
    } finally {
      setQrLoading(false)
    }
  }

  const handleOpenQrModal = () => {
    setQrTargetId(payrollId)
    setQrPaymentInfo(null)
    void loadQrPayment(payrollId)
  }

  const handleCloseQrModal = () => {
    if (isQrLoading) {
      return
    }
    setQrTargetId(null)
    setQrPaymentInfo(null)
    setQrError(null)
  }

  const handleRetryLoadQr = () => {
    if (!qrTargetId) {
      return
    }
    void loadQrPayment(qrTargetId)
  }

  const subjectOptions = useMemo(() => {
    return [{ id: "all", name: "Tất cả môn học" }, ...subjects]
  }, [subjects])

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() => router.push("/admin/tutor-refunds")}
        >
          Quay lại
        </Button>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" className="rounded-xl" onClick={() => void loadSessions()} startIcon={<RefreshCw className="h-4 w-4" />}>
            Làm mới danh sách
          </Button>
          <Button
            className="rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary/90"
            onClick={handleOpenQrModal}
            startIcon={<QrCode className="h-4 w-4" />}
          >
            Xem mã QR
          </Button>
        </div>
      </div>

      <div className="rounded-3xl border border-white/60 bg-white/95 p-6 shadow-[0_24px_48px_-28px_rgba(17,24,39,0.15)]">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">Theo dõi buổi học trong kỳ lương</h2>
          <p className="text-sm text-slate-500">
            Trang này chỉ tập trung vào danh sách buổi học và mã QR thanh toán cho bảng lương này.
          </p>
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-white/60 bg-white/95 p-6 shadow-[0_24px_48px_-28px_rgba(17,24,39,0.15)]">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold text-slate-900">Buổi học trong kỳ lương</h3>
          <div className="text-sm text-slate-500">Tổng {sessionsTotal} buổi</div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Tên buổi</label>
            <input
              type="text"
              value={filterForm.name}
              onChange={(event) => setFilterForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Ví dụ: Ôn tập chương 1"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Môn học</label>
            <select
              value={filterForm.subjectId}
              onChange={(event) => setFilterForm((prev) => ({ ...prev, subjectId: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {subjectOptions.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            {subjectsError ? <p className="text-xs text-amber-600">{subjectsError}</p> : null}
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Từ ngày</label>
            <BaseDatePicker
              value={filterForm.startDate}
              onChange={(value) => setFilterForm((prev) => ({ ...prev, startDate: value }))}
              allowClear
              size="middle"
              className="w-full"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Đến ngày</label>
            <BaseDatePicker
              value={filterForm.endDate}
              onChange={(value) => setFilterForm((prev) => ({ ...prev, endDate: value }))}
              allowClear
              size="middle"
              className="w-full"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Giờ bắt đầu</label>
            <input
              type="time"
              value={filterForm.startHour}
              onChange={(event) => setFilterForm((prev) => ({ ...prev, startHour: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Giờ kết thúc</label>
            <input
              type="time"
              value={filterForm.endHour}
              onChange={(event) => setFilterForm((prev) => ({ ...prev, endHour: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Giá tối thiểu</label>
            <input
              type="number"
              min={0}
              value={filterForm.minPrice}
              onChange={(event) => setFilterForm((prev) => ({ ...prev, minPrice: event.target.value }))}
              placeholder="Ví dụ: 100000"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Giá tối đa</label>
            <input
              type="number"
              min={0}
              value={filterForm.maxPrice}
              onChange={(event) => setFilterForm((prev) => ({ ...prev, maxPrice: event.target.value }))}
              placeholder="Ví dụ: 500000"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" className="rounded-xl" onClick={handleResetFilters}>
            Xóa lọc
          </Button>
          <Button className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer" onClick={handleApplyFilters}>
            Áp dụng bộ lọc
          </Button>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-100">
          <div className="max-w-full overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <TableRow>
                  <TableCell isHeader className="px-6 py-3 text-left">Mã buổi</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Tên buổi</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Ngày</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Thời gian</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Gia sư</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right">Giá</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Trạng thái</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 text-sm text-slate-700">
                {isSessionsLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="px-6 py-10 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span>Đang tải danh sách buổi...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : sessionsError ? (
                  <TableRow>
                    <TableCell colSpan={6} className="px-6 py-10 text-center text-rose-500">
                      {sessionsError}
                    </TableCell>
                  </TableRow>
                ) : sessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <XCircle className="h-10 w-10 text-slate-300" />
                        <span>Chưa có buổi học nào phù hợp bộ lọc.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  sessions.map((session) => (
                    <TableRow key={session.id} className="hover:bg-slate-50/70">
                      <TableCell className="px-6 py-4 font-mono text-xs text-slate-500">{session.id}</TableCell>
                      <TableCell className="px-6 py-4 font-medium text-slate-900">{session.name}</TableCell>
                      <TableCell className="px-6 py-4">{session.date ?? session.startDate ?? "—"}</TableCell>
                      <TableCell className="px-6 py-4">
                        {session.startHour} - {session.endHour}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="text-sm text-slate-700">{session.tutor?.username ?? "—"}</div>
                        <p className="text-xs text-slate-500">ID: {session.tutor?.id ?? "—"}</p>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right font-semibold text-orange-500">
                        {formatCurrencyValue(session.price)}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-slate-600">{session.status ?? "—"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-4 text-sm text-slate-500 md:flex-row">
          <span>
            Trang {sessionsPage + 1} / {totalPages}
          </span>
          <Pagination currentPage={sessionsPage + 1} totalPages={totalPages} onPageChange={handleChangePage} />
        </div>
      </div>

      <TutorPayrollQrModal
        payrollId={qrTargetId}
        payment={qrPaymentInfo}
        isOpen={Boolean(qrTargetId)}
        isLoading={isQrLoading}
        error={qrError}
        onClose={handleCloseQrModal}
        onRetry={handleRetryLoadQr}
      />
    </section>
  )
}

export default TutorPayrollDetailView
