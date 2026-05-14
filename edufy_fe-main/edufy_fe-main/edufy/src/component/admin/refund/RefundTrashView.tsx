"use client"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { Loader2, RotateCcw, Search, Trash2, Undo2, XCircle } from "lucide-react"
import { toast } from "sonner"

import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import Pagination from "@/src/component/admin/tables/Pagination"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import refundAdminService from "@/src/service/admin/refund"
import bankService from "@/src/service/bank"
import type { BankInfo } from "@/src/type/bank"
import type { RefundListFilters, RefundSummary } from "@/src/type/refund"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import {
  buildBankDirectoryIndex,
  buildRefundFiltersPayload,
  defaultRefundFilterValues,
  formatRefundCurrencyValue,
  mergeRefundsWithBankDirectory,
  type RefundFilterFormValues,
} from "./refundShared"

const statusBadgeConfig: Record<RefundSummary["status"], { label: string; color: "warning" | "info" | "success" | "error" }> = {
  PENDING: { label: "Chờ duyệt", color: "warning" },
  PENDING_PAYMENT: { label: "Chờ chuyển khoản", color: "info" },
  COMPLETED: { label: "Đã hoàn tất", color: "success" },
  REJECTED: { label: "Đã từ chối", color: "error" },
}

type TrashAction = {
  type: "restore" | "hard-delete"
  refund: RefundSummary
}

const RefundTrashView = () => {
  const [page, setPage] = useState(0)
  const [pageSize] = useState(10)
  const [filters, setFilters] = useState<RefundListFilters>({})
  const [data, setData] = useState<RefundSummary[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bankDirectory, setBankDirectory] = useState<BankInfo[]>([])
  const [isBankDirectoryLoading, setBankDirectoryLoading] = useState(false)
  const [bankDirectoryError, setBankDirectoryError] = useState<string | null>(null)
  const [actionTarget, setActionTarget] = useState<TrashAction | null>(null)
  const [isActionLoading, setActionLoading] = useState(false)

  const filterForm = useForm<RefundFilterFormValues>({ defaultValues: defaultRefundFilterValues })

  const bankDirectoryIndex = useMemo(() => buildBankDirectoryIndex(bankDirectory), [bankDirectory])
  const displayRefunds = useMemo(
    () => mergeRefundsWithBankDirectory(data, bankDirectoryIndex),
    [data, bankDirectoryIndex],
  )

  const totalPages = useMemo(() => {
    if (pageSize <= 0) {
      return 1
    }
    return Math.max(1, Math.ceil(totalItems / pageSize))
  }, [pageSize, totalItems])

  const fetchTrashRefunds = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await refundAdminService.getTrashRefunds({
        page,
        size: pageSize,
        filters,
      })
      setData(result.data)
      setTotalItems(result.metadata.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách thùng rác."
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [filters, page, pageSize])

  useEffect(() => {
    void fetchTrashRefunds()
  }, [fetchTrashRefunds])

  const loadBankDirectory = useCallback(async () => {
    setBankDirectoryLoading(true)
    setBankDirectoryError(null)
    try {
      const banks = await bankService.getBanks()
      setBankDirectory(banks)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách ngân hàng VietQR."
      setBankDirectoryError(message)
    } finally {
      setBankDirectoryLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadBankDirectory()
  }, [loadBankDirectory])

  const handleFilterSubmit = (values: RefundFilterFormValues) => {
    setFilters(buildRefundFiltersPayload(values))
    setPage(0)
  }

  const handleResetFilters = () => {
    filterForm.reset(defaultRefundFilterValues)
    setFilters({})
    setPage(0)
  }

  const handleChangePage = (nextPage: number) => {
    const normalized = Math.max(1, Math.min(nextPage, totalPages))
    setPage(normalized - 1)
  }

  const handleRetryLoadBanks = () => {
    if (isBankDirectoryLoading) {
      return
    }
    void loadBankDirectory()
  }

  const handleConfirmAction = async () => {
    if (!actionTarget) {
      return
    }
    setActionLoading(true)
    const { type, refund } = actionTarget
    const actionPromise = (async () => {
      if (type === "restore") {
        await refundAdminService.restoreRefund(refund.id)
      } else {
        await refundAdminService.hardDeleteRefund(refund.id)
      }
      await fetchTrashRefunds()
    })()

    toast.promise(actionPromise, {
      loading: type === "restore" ? "Đang khôi phục yêu cầu..." : "Đang xóa yêu cầu...",
      success: type === "restore" ? "Đã khôi phục yêu cầu thành công." : "Đã xóa vĩnh viễn yêu cầu.",
      error: type === "restore" ? "Không thể khôi phục yêu cầu." : "Không thể xóa vĩnh viễn yêu cầu.",
    })

    try {
      await actionPromise
      setActionTarget(null)
    } finally {
      setActionLoading(false)
    }
  }

  const hasActiveFilters = Object.values(filters ?? {}).some((value) => value !== null && value !== undefined)
  const emptyCopy = hasActiveFilters
    ? "Không tìm thấy yêu cầu phù hợp với bộ lọc."
    : "Hiện chưa có yêu cầu nào trong thùng rác."

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/60 bg-white/95 p-6 shadow-[0_24px_48px_-28px_rgba(17,24,39,0.15)] dark:border-white/10 dark:bg-white/10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Bộ lọc tìm kiếm</h2>
            <p className="text-sm text-slate-500">Tìm kiếm lại những yêu cầu hoàn tiền đã bị xóa.</p>
          </div>
        </div>
        <form
          onSubmit={filterForm.handleSubmit(handleFilterSubmit)}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Ngân hàng</label>
            <input
              type="text"
              {...filterForm.register("bankName")}
              placeholder="Ví dụ: Vietcombank"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Chủ tài khoản</label>
            <input
              type="text"
              {...filterForm.register("accountName")}
              placeholder="Ví dụ: Nguyễn Văn A"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Số tài khoản</label>
            <input
              type="text"
              {...filterForm.register("accountNumber")}
              placeholder="Ví dụ: 0123456789"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Trạng thái yêu cầu</label>
            <select
              {...filterForm.register("status")}
              className="w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="ALL">Tất cả</option>
              <option value="PENDING">Chờ xử lý</option>
              <option value="PENDING_PAYMENT">Chờ chuyển khoản</option>
              <option value="COMPLETED">Đã hoàn tất</option>
              <option value="REJECTED">Đã từ chối</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Số tiền tối thiểu</label>
            <input
              type="number"
              min="0"
              step="1000"
              {...filterForm.register("minAmount")}
              placeholder="Từ"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Số tiền tối đa</label>
            <input
              type="number"
              min="0"
              step="1000"
              {...filterForm.register("maxAmount")}
              placeholder="Đến"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="flex items-center justify-end gap-3 md:col-span-2 xl:col-span-3">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Đặt lại
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_12px_32px_-18px_rgba(234,88,12,0.5)] transition hover:bg-primary/90"
            >
              <Search className="h-4 w-4" />
              Lọc kết quả
            </button>
          </div>
        </form>
        {bankDirectoryError ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-700">
            <p>{bankDirectoryError}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-amber-700">
              <span>Mã VietQR có thể không hiển thị cho một số yêu cầu.</span>
              <button
                type="button"
                onClick={handleRetryLoadBanks}
                disabled={isBankDirectoryLoading}
                className="inline-flex items-center rounded-xl border border-amber-300 px-3 py-1 font-semibold text-amber-700 transition hover:bg-amber-100 disabled:opacity-60"
              >
                {isBankDirectoryLoading ? "Đang thử lại..." : "Thử tải lại danh sách ngân hàng"}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-3xl border border-white/60 bg-white/95 p-6 shadow-[0_32px_64px_-32px_rgba(17,24,39,0.18)] dark:border-white/10 dark:bg-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Danh sách trong thùng rác</h2>
            <p className="text-sm text-slate-500">Các yêu cầu đã xóa tạm thời có thể khôi phục hoặc xóa vĩnh viễn.</p>
          </div>
          <div className="text-sm text-slate-500">
            Tổng cộng <span className="font-semibold text-slate-900">{totalItems}</span> yêu cầu
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-100">
          <div className="max-w-full overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <TableRow>
                  <TableCell isHeader className="px-6 py-3 text-left">Mã yêu cầu</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Học viên</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Ngân hàng</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Số tài khoản</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right">Số tiền</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Trạng thái</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Lý do</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right">Hành động</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 text-sm text-slate-700">
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="px-6 py-10 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span>Đang tải dữ liệu thùng rác…</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} className="px-6 py-10 text-center text-rose-500">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : displayRefunds.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="px-6 py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <XCircle className="h-10 w-10 text-slate-300" />
                        <span>{emptyCopy}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayRefunds.map((refund) => {
                    const badge = statusBadgeConfig[refund.status]
                    const isPendingAction = actionTarget?.refund.id === refund.id && isActionLoading
                    return (
                      <TableRow key={refund.id} className="hover:bg-slate-50/70">
                        <TableCell className="px-6 py-4 font-medium text-slate-900">{refund.id}</TableCell>
                        <TableCell className="px-6 py-4">
                          <p className="font-semibold text-slate-900">{refund.studentName}</p>
                          <p className="text-xs text-slate-500">{refund.accountName}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="font-medium">{refund.bankName}</div>
                          <p className="text-xs text-slate-500">{refund.shortName ?? refund.acqId ?? ""}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-slate-600">{refund.accountNumber}</TableCell>
                        <TableCell className="px-6 py-4 text-right font-semibold text-orange-500">
                          {formatRefundCurrencyValue(refund.amount)}
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <Badge color={badge.color} variant="light" size="sm">
                            {badge.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-slate-600">
                          <p className="max-w-[260px] text-sm leading-relaxed">{refund.reason}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPendingAction}
                              onClick={() => setActionTarget({ type: "restore", refund })}
                              startIcon={<Undo2 className="h-4 w-4" />}
                              className="rounded-xl border-emerald-200 text-emerald-600 hover:border-emerald-300 hover:text-emerald-700"
                            >
                              Khôi phục
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPendingAction}
                              onClick={() => setActionTarget({ type: "hard-delete", refund })}
                              startIcon={<Trash2 className="h-4 w-4" />}
                              className="rounded-xl border-rose-200 text-rose-600 hover:border-rose-300 hover:text-rose-700"
                            >
                              Xóa hẳn
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-slate-100 pt-4 text-sm text-slate-500 md:flex-row">
          <span>
            Trang {page + 1} / {totalPages}
          </span>
          <Pagination currentPage={page + 1} totalPages={totalPages} onPageChange={handleChangePage} />
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(actionTarget)}
        onClose={() => {
          if (isActionLoading) {
            return
          }
          setActionTarget(null)
        }}
        onConfirm={handleConfirmAction}
        title={actionTarget?.type === "restore" ? "Khôi phục yêu cầu?" : "Xóa vĩnh viễn yêu cầu?"}
        description={
          actionTarget ? (
            <p>
              Bạn có chắc chắn muốn
              {" "}
              <span className="font-semibold">
                {actionTarget.type === "restore" ? "khôi phục" : "xóa"}
              </span>
              {" "}yêu cầu của học viên
              {" "}
              <span className="font-semibold">{actionTarget.refund.studentName}</span>
              {" "}
              với số tiền
              {" "}
              <span className="font-semibold">{formatRefundCurrencyValue(actionTarget.refund.amount)}</span>
              ?
            </p>
          ) : null
        }
        confirmText={actionTarget?.type === "restore" ? "Khôi phục" : "Xóa vĩnh viễn"}
        cancelText="Hủy"
        isLoading={isActionLoading}
      />
    </section>
  )
}

export default RefundTrashView
