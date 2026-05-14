"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { ArrowLeft, ArrowRight, Eye, ImageUp, Loader2, Search, Trash2, X, XCircle } from "lucide-react"
import { toast } from "sonner"

import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import Pagination from "@/src/component/admin/tables/Pagination"
import { Modal } from "@/src/component/admin/ui/modal"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import refundAdminService from "@/src/service/admin/refund"
import bankService from "@/src/service/bank"
import type { BankInfo } from "@/src/type/bank"
import type {
  RefundApprovalStatus,
  RefundDetailData,
  RefundListFilters,
  RefundStatus,
  RefundSummary,
} from "@/src/type/refund"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import FileUploadZone from "@/src/component/ui/FileUploadZone"
import { uploadFileToS3 } from "@/src/service/s3Upload"
import {
  buildBankDirectoryIndex,
  buildRefundFiltersPayload,
  defaultRefundFilterValues,
  formatRefundCurrencyValue,
  mergeRefundsWithBankDirectory,
  type RefundFilterFormValues,
} from "./refundShared"

type BadgeColor = "primary" | "success" | "error" | "warning" | "info" | "light" | "dark"

const statusBadgeConfig: Record<RefundStatus, { label: string; color: BadgeColor }> = {
  PENDING: { label: "Chờ duyệt", color: "warning" },
  PENDING_PAYMENT: { label: "Chờ chuyển khoản", color: "info" },
  COMPLETED: { label: "Đã hoàn tất", color: "success" },
  REJECTED: { label: "Đã từ chối", color: "error" },
}

const MAX_PROOF_FILE_SIZE_MB = 15
const MAX_PROOF_FILE_SIZE = MAX_PROOF_FILE_SIZE_MB * 1024 * 1024
const PROOF_UPLOAD_DIRECTORY = "refund-transfer-proof"
const REFUND_PROOF_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"]
const REFUND_PROOF_ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"]

const isSupportedRefundProofFile = (file: File) => {
  const mime = file.type?.toLowerCase() ?? ""
  if (REFUND_PROOF_ALLOWED_MIME_TYPES.includes(mime)) {
    return true
  }
  const name = file.name?.toLowerCase() ?? ""
  return REFUND_PROOF_ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext))
}

const isImageUrl = (value: string) => {
  const normalized = value.trim().toLowerCase()
  if (normalized.startsWith("data:image")) {
    return true
  }
  const [cleanUrl] = normalized.split(/[?#]/)
  return /\.(png|jpe?g|gif|bmp|webp|svg)$/.test(cleanUrl)
}

const formatMoneyInput = (value: string | number): string => {
  const stringValue = String(value).replace(/\D/g, "")
  if (stringValue === "") {
    return ""
  }
  return new Intl.NumberFormat("vi-VN").format(Number(stringValue))
}

type PendingRefundAction = {
  id: string
  status: RefundApprovalStatus
  studentName: string
  amount: number
}

const actionMessageMap: Record<RefundApprovalStatus, { loading: string; success: string; error: string }> = {
  PENDING_PAYMENT: {
    loading: "Đang duyệt yêu cầu...",
    success: "Đã chuyển yêu cầu sang trạng thái chờ chuyển khoản.",
    error: "Không thể duyệt yêu cầu hoàn tiền.",
  },
  REJECTED: {
    loading: "Đang từ chối yêu cầu...",
    success: "Đã từ chối yêu cầu hoàn tiền.",
    error: "Không thể từ chối yêu cầu hoàn tiền.",
  },
  COMPLETED: {
    loading: "Đang đánh dấu chuyển khoản thành công...",
    success: "Đã đánh dấu hoàn tất chuyển khoản cho học viên.",
    error: "Không thể đánh dấu chuyển khoản thành công.",
  },
}

const RefundListView = () => {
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
  const isMountedRef = useRef(true)
  const [activeActionId, setActiveActionId] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingRefundAction | null>(null)
  const [decisionTarget, setDecisionTarget] = useState<{ refund: RefundSummary; status: RefundApprovalStatus } | null>(null)
  const [decisionFiles, setDecisionFiles] = useState<File[]>([])
  const [decisionReason, setDecisionReason] = useState("")
  const [decisionReasonError, setDecisionReasonError] = useState<string | null>(null)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [isDecisionSubmitting, setDecisionSubmitting] = useState(false)
  const [detailTarget, setDetailTarget] = useState<RefundSummary | null>(null)
  const [detailData, setDetailData] = useState<RefundDetailData | null>(null)
  const [isDetailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RefundSummary | null>(null)
  const [isDeleting, setDeleting] = useState(false)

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
  }, [totalItems, pageSize])

  const fetchRefunds = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await refundAdminService.getRefunds({
        page,
        size: pageSize,
        filters,
      })
      setData(result.data)
      setTotalItems(result.metadata.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách hoàn tiền."
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [filters, page, pageSize])

  useEffect(() => {
    void fetchRefunds()
  }, [fetchRefunds])

  useEffect(() => {
    return () => {
      isMountedRef.current = false
    }
  }, [])

  const loadBankDirectory = useCallback(async () => {
    setBankDirectoryLoading(true)
    setBankDirectoryError(null)
    try {
      const banks = await bankService.getBanks()
      if (isMountedRef.current) {
        setBankDirectory(banks)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách ngân hàng VietQR."
      if (isMountedRef.current) {
        setBankDirectoryError(message)
      }
    } finally {
      if (isMountedRef.current) {
        setBankDirectoryLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadBankDirectory()
  }, [loadBankDirectory])

  const handleOpenDecisionModal = (refund: RefundSummary, status: RefundApprovalStatus) => {
    setDecisionTarget({ refund, status })
    setDecisionFiles([])
    setDecisionReason("")
    setDecisionReasonError(null)
    setDecisionError(null)
  }

  const handleCloseDecisionModal = () => {
    if (isDecisionSubmitting) {
      return
    }
    setDecisionTarget(null)
    setDecisionFiles([])
    setDecisionReason("")
    setDecisionReasonError(null)
    setDecisionError(null)
  }

  const handleDecisionFilesChange = (files: File[]) => {
    if (!files || files.length === 0) {
      setDecisionFiles([])
      setDecisionError(null)
      return
    }
    const hasInvalidType = files.some((file) => !isSupportedRefundProofFile(file))
    if (hasInvalidType) {
      setDecisionError("Chỉ chấp nhận tệp JPG/JPEG/PNG/GIF/WebP.")
      return
    }
    const overLimit = files.find((file) => file.size > MAX_PROOF_FILE_SIZE)
    if (overLimit) {
      setDecisionError(`Mỗi tệp chứng từ phải nhỏ hơn ${MAX_PROOF_FILE_SIZE_MB}MB.`)
      return
    }
    setDecisionFiles(files)
    setDecisionError(null)
  }

  const loadRefundDetail = useCallback(async (refundId: string) => {
    setDetailLoading(true)
    setDetailError(null)
    try {
      const detail = await refundAdminService.getRefundDetail(refundId)
      setDetailData(detail)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải chi tiết hoàn tiền."
      setDetailError(message)
    } finally {
      setDetailLoading(false)
    }
  }, [])

  const handleOpenDetailModal = (refund: RefundSummary) => {
    setDetailTarget(refund)
    setDetailData(null)
    setDetailError(null)
    void loadRefundDetail(refund.id)
  }

  const handleCloseDetailModal = () => {
    if (isDetailLoading) {
      return
    }
    setDetailTarget(null)
    setDetailData(null)
    setDetailError(null)
  }

  const handleRetryDetail = () => {
    if (!detailTarget) {
      return
    }
    void loadRefundDetail(detailTarget.id)
  }

  const handleRetryLoadBanks = () => {
    if (isBankDirectoryLoading) {
      return
    }
    void loadBankDirectory()
  }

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

  const handleUpdateStatus = (
    refundId: string,
    status: RefundApprovalStatus,
    options?: {
      transferProofUrl?: string | null
      reason?: string | null
      images?: string[] | null
    },
  ) => {
    const messages = actionMessageMap[status]
    const actionPromise = (async () => {
      setActiveActionId(refundId)
      await refundAdminService.updateRefundStatus(refundId, status, options)
      await fetchRefunds()
    })()

    toast.promise(actionPromise, messages)

    actionPromise.finally(() => {
      setActiveActionId((current) => (current === refundId ? null : current))
    })

    return actionPromise
  }

  const handleSubmitDecision = async () => {
    if (!decisionTarget) {
      return
    }
    const requiresReason = decisionTarget.status === "REJECTED"
    const requiresProof = decisionTarget.status === "COMPLETED"
    if (requiresReason && decisionReason.trim().length === 0) {
      setDecisionReasonError("Vui lòng nhập lý do từ chối.")
      return
    }
    if (requiresProof && decisionFiles.length === 0) {
      setDecisionError("Vui lòng tải lên ít nhất một ảnh chứng từ trước khi xác nhận đã chuyển khoản.")
      return
    }
    setDecisionReasonError(null)
    setDecisionError(null)
    setDecisionSubmitting(true)
    let uploadedUrls: string[] = []
    try {
      if (decisionFiles.length > 0) {
        const uploads = await Promise.all(
          decisionFiles.map(async (file) => {
            const { fileUrl } = await uploadFileToS3(file, { directory: PROOF_UPLOAD_DIRECTORY })
            return fileUrl
          }),
        )
        uploadedUrls = uploads
      }
      await handleUpdateStatus(decisionTarget.refund.id, decisionTarget.status, {
        reason: requiresReason ? decisionReason.trim() : null,
        images: uploadedUrls.length > 0 ? uploadedUrls : null,
      })
      setDecisionTarget(null)
      setDecisionFiles([])
      setDecisionReason("")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể cập nhật yêu cầu. Vui lòng thử lại."
      setDecisionReasonError(null)
      setDecisionError(message)
    } finally {
      setDecisionSubmitting(false)
    }
  }

  const handleDeleteRefund = async () => {
    if (!deleteTarget) {
      return
    }

    setDeleting(true)
    const deletePromise = (async () => {
      await refundAdminService.deleteRefund(deleteTarget.id)
      await fetchRefunds()
    })()

    toast.promise(deletePromise, {
      loading: "Đang chuyển yêu cầu vào thùng rác...",
      success: "Đã chuyển yêu cầu vào thùng rác.",
      error: "Không thể xóa yêu cầu. Vui lòng thử lại.",
    })

    try {
      await deletePromise
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const handleConfirmAction = () => {
    if (!pendingAction) {
      return
    }

    const { id, status } = pendingAction
    setPendingAction(null)
    void handleUpdateStatus(id, status).catch((error) => {
      console.error("Không thể cập nhật trạng thái hoàn tiền:", error)
    })
  }

  const confirmCopy = pendingAction
    ? (() => {
      switch (pendingAction.status) {
        case "PENDING_PAYMENT":
          return {
            title: "Xác nhận duyệt yêu cầu hoàn tiền",
            confirmText: "Duyệt yêu cầu",
            description: (
              <p>
                Bạn có chắc chắn muốn
                {" "}
                <span className="font-semibold">duyệt</span>
                {" "}
                yêu cầu hoàn tiền của học viên
                {" "}
                <span className="font-semibold">{pendingAction.studentName}</span>
                {" "}
                với số tiền
                {" "}
                <span className="font-semibold">{formatRefundCurrencyValue(pendingAction.amount)}</span>
                ?
              </p>
            ),
          }
        default:
          return null
      }
    })()
    : null

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/60 bg-white/95 p-6 shadow-[0_24px_48px_-28px_rgba(17,24,39,0.15)] dark:border-white/10 dark:bg-white/10">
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
            <label className="text-sm font-medium text-slate-600">Trạng thái</label>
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
            <Controller
              control={filterForm.control}
              name="minAmount"
              render={({ field }) => (
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatMoneyInput(field.value || "")}
                  onChange={(event) => field.onChange(formatMoneyInput(event.target.value))}
                  placeholder="Từ"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              )}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Số tiền tối đa</label>
            <Controller
              control={filterForm.control}
              name="maxAmount"
              render={({ field }) => (
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatMoneyInput(field.value || "")}
                  onChange={(event) => field.onChange(formatMoneyInput(event.target.value))}
                  placeholder="Đến"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              )}
            />
          </div>
          <div className="flex items-center justify-end gap-3 md:col-span-2 xl:col-span-3">
            <button
              type="button"
              onClick={() => {
                handleResetFilters()
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
            >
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
            <h2 className="text-lg font-semibold text-slate-900">Danh sách yêu cầu hoàn tiền</h2>
            <p className="text-sm text-slate-500">Quản trị viên duyệt hoặc từ chối các yêu cầu hoàn tiền của học viên.</p>
          </div>
          <div className="text-sm text-slate-500">
            Tổng cộng <span className="font-semibold text-slate-900">{totalItems}</span> yêu cầu
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-100">
          <div className="overflow-x-auto">
            <Table className="w-full table-auto">
              <colgroup>
                <col className="w-[120px]" />
                <col className="w-[200px]" />
                <col className="w-[200px]" />
                <col className="w-[180px]" />
                <col className="w-[140px]" />
                <col className="w-[320px]" />
                <col className="w-[180px]" />
                <col className="w-[260px] min-w-[230px]" />
              </colgroup>
              <TableHeader className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <TableRow>
                  <TableCell isHeader className="px-6 py-3 text-left">Mã yêu cầu</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Học viên</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Ngân hàng</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Số tài khoản</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right">Số tiền</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Lý do</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Trạng thái</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-center">Hành động/Chi tiết</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 text-sm text-slate-700">
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="px-6 py-10 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span>Đang tải dữ liệu hoàn tiền…</span>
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
                        <span>Hiện chưa có yêu cầu hoàn tiền nào.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayRefunds.map((refund) => {
                    const badge = statusBadgeConfig[refund.status]
                    const isProcessing = activeActionId === refund.id
                    const isPending = refund.status === "PENDING"
                    const isPendingPayment = refund.status === "PENDING_PAYMENT"
                    const isAwaitingConfirmation = pendingAction?.id === refund.id
                    return (
                      <TableRow key={refund.id} className="hover:bg-slate-50/70">
                        <TableCell className="px-6 py-4 font-medium text-slate-900">{refund.id}</TableCell>
                        <TableCell className="px-6 py-4 whitespace-nowrap">
                          <p className="font-semibold text-slate-900">{refund.studentName}</p>
                          <p className="text-xs text-slate-500">{refund.accountName}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="font-medium">{refund.bankName}</div>
                          <p className="text-xs text-slate-500">{refund.accountName}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-slate-600">{refund.accountNumber}</TableCell>
                        <TableCell className="px-6 py-4 text-right font-semibold text-orange-500">
                          {formatRefundCurrencyValue(refund.amount)}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-slate-600">
                          <p className="text-sm leading-relaxed">{refund.reason}</p>
                        </TableCell>
                        <TableCell className="pl-6 pr-4 py-4 whitespace-nowrap">
                          <Badge color={badge.color} variant="light" size="sm">
                            <span className="whitespace-nowrap">{badge.label}</span>
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6 py-4 min-w-[230px] pl-2 text-center sm:pl-10">
                          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-nowrap sm:items-center sm:justify-center sm:gap-4">
                            <Button
                              size="sm"
                              variant="outline"
                              startIcon={<Eye className="h-4 w-4" />}
                              onClick={() => handleOpenDetailModal(refund)}
                              className="w-full whitespace-nowrap rounded-xl border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:border-slate-300 hover:text-slate-800 sm:w-auto"
                            >
                              Chi tiết
                            </Button>
                            {isPending ? (
                              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-nowrap sm:gap-3">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isProcessing}
                                  onClick={() => handleOpenDecisionModal(refund, "REJECTED")}
                                  className="w-full whitespace-nowrap rounded-xl border-rose-200 px-4 py-2 text-rose-600 hover:border-rose-300 hover:text-rose-700 sm:w-auto"
                                >
                                  Từ chối
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={isProcessing || isAwaitingConfirmation}
                                  onClick={() =>
                                    setPendingAction({
                                      id: refund.id,
                                      status: "PENDING_PAYMENT",
                                      studentName: refund.studentName,
                                      amount: refund.amount,
                                    })
                                  }
                                  className="w-full whitespace-nowrap rounded-xl bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 sm:w-auto"
                                >
                                  {isProcessing ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                      Đang xử lý
                                    </>
                                  ) : (
                                    <>Duyệt hoàn tiền</>
                                  )}
                                </Button>
                              </div>
                            ) : isPendingPayment ? (
                              <Button
                                size="sm"
                                disabled={isProcessing}
                                onClick={() => handleOpenDecisionModal(refund, "COMPLETED")}
                                className="w-full whitespace-nowrap rounded-xl bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 sm:w-auto"
                              >
                                {isProcessing ? (
                                  <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Đang xử lý
                                  </>
                                ) : (
                                  <>
                                    <ImageUp className="h-4 w-4" />
                                    Chuyển khoản
                                  </>
                                )}
                              </Button>
                            ) : (
                              <span className="rounded-xl bg-slate-100 px-3 py-1 text-center text-xs font-medium text-slate-500">
                                Đã xử lý
                              </span>
                            )}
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
        isOpen={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        title={confirmCopy?.title ?? ""}
        description={confirmCopy?.description}
        confirmText={confirmCopy?.confirmText}
      />
      <RefundDetailModal
        refund={detailTarget}
        detail={detailData}
        isLoading={isDetailLoading}
        error={detailError}
        onClose={handleCloseDetailModal}
        onRetry={handleRetryDetail}
      />
      <RefundDecisionModal
        target={decisionTarget}
        reason={decisionReason}
        reasonError={decisionReasonError}
        files={decisionFiles}
        error={decisionError}
        isSubmitting={isDecisionSubmitting}
        onReasonChange={(value) => {
          setDecisionReason(value)
          setDecisionReasonError(null)
        }}
        onFilesChange={handleDecisionFilesChange}
        onClose={handleCloseDecisionModal}
        onSubmit={handleSubmitDecision}
      />
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (isDeleting) {
            return
          }
          setDeleteTarget(null)
        }}
        onConfirm={handleDeleteRefund}
        title="Chuyển yêu cầu vào thùng rác?"
        description={
          deleteTarget ? (
            <p>
              Bạn có muốn chuyển yêu cầu hoàn tiền của học viên
              {" "}
              <span className="font-semibold">{deleteTarget.studentName}</span>
              {" "}
              với số tiền
              {" "}
              <span className="font-semibold">{formatRefundCurrencyValue(deleteTarget.amount)}</span>
              {" "}
              vào thùng rác?
            </p>
          ) : null
        }
        confirmText="Đồng ý"
        cancelText="Bỏ qua"
        isLoading={isDeleting}
      />
    </section>
  )
}

type RefundDecisionModalProps = {
  target: { refund: RefundSummary; status: RefundApprovalStatus } | null
  reason: string
  reasonError: string | null
  files: File[]
  error: string | null
  isSubmitting: boolean
  onReasonChange: (value: string) => void
  onFilesChange: (files: File[]) => void
  onClose: () => void
  onSubmit: () => void
}

const RefundDecisionModal = ({
  target,
  reason,
  reasonError,
  files,
  error,
  isSubmitting,
  onReasonChange,
  onFilesChange,
  onClose,
  onSubmit,
}: RefundDecisionModalProps) => {
  if (!target) {
    return null
  }

  const { refund, status } = target
  const isRejectFlow = status === "REJECTED"
  const title = isRejectFlow ? "Từ chối yêu cầu hoàn tiền" : "Đánh dấu đã chuyển khoản"
  const description = isRejectFlow
    ? "Nhập lý do từ chối và đính kèm chứng từ để học viên được thông báo rõ ràng."
    : "Tải lên biên nhận chuyển khoản để hệ thống ghi nhận trạng thái hoàn tiền."

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      showCloseButton={!isSubmitting}
      className="mx-auto w-full max-w-3xl rounded-3xl bg-white p-0 shadow-2xl"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/40 backdrop-blur-sm"
    >
      <div className="space-y-6 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary/70">Mã {refund.id}</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">{title}</h3>
          <p className="mt-2 text-sm text-slate-500">{description}</p>
        </div>

        <div className="grid gap-4 rounded-3xl border border-slate-100 bg-slate-50/80 p-5 text-sm text-slate-600 md:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Học viên</p>
            <p className="mt-1 font-semibold text-slate-900">{refund.studentName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Số tiền</p>
            <p className="mt-1 text-lg font-semibold text-orange-500">{formatRefundCurrencyValue(refund.amount)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Ngân hàng</p>
            <p className="mt-1 font-semibold text-slate-900">{refund.bankName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Số tài khoản</p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900">{refund.accountNumber}</p>
          </div>
        </div>

        {isRejectFlow ? (
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Lý do từ chối *</label>
            <textarea
              rows={4}
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              disabled={isSubmitting}
              className={`w-full rounded-2xl border px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 ${reasonError ? "border-rose-300" : "border-slate-200"
                }`}
              placeholder="Mô tả lý do từ chối để học viên dễ dàng theo dõi."
            />
            {reasonError ? <p className="text-xs text-rose-500">{reasonError}</p> : null}
          </div>
        ) : null}

        <FileUploadZone
          value={files}
          onChange={(nextFiles) => {
            if (isSubmitting) {
              return
            }
            onFilesChange(nextFiles)
          }}
          accept="image/jpeg,image/png,image/gif,image/webp"
          maxFiles={5}
          error={error ?? undefined}
          helperText={`Hỗ trợ JPG/JPEG/PNG/GIF/WebP, tối đa 5 ảnh, dung lượng mỗi ảnh &lt; ${MAX_PROOF_FILE_SIZE_MB}MB.`}
          emptyText="Kéo thả hoặc chọn ảnh biên nhận / chứng từ."
        />

        <div className="flex flex-wrap justify-end gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl"
          >
            Để sau
          </Button>
          <Button
            size="sm"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary/90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tải ảnh…
              </>
            ) : isRejectFlow ? (
              <>Xác nhận từ chối</>
            ) : (
              <>Xác nhận đã chuyển</>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default RefundListView

type RefundDetailModalProps = {
  refund: RefundSummary | null
  detail: RefundDetailData | null
  isLoading: boolean
  error: string | null
  onClose: () => void
  onRetry: () => void
}

const RefundDetailModal = ({ refund, detail, isLoading, error, onClose, onRetry }: RefundDetailModalProps) => {
  if (!refund) {
    return null
  }

  const paymentInfo = detail?.refund ?? null
  const studentInfo = detail?.student ?? null
  const sessionInfo = detail?.session ?? null
  const orderInfo = detail?.orderItem ?? null
  const status = paymentInfo?.status ?? refund.status
  const badge = statusBadgeConfig[status]
  const qrImage = paymentInfo?.urlQr ?? refund.urlQr ?? null
  const proofImages = (() => {
    const sources: Array<string | null | undefined> = []
    if (Array.isArray(paymentInfo?.images)) {
      sources.push(...paymentInfo.images)
    }
    if (Array.isArray(paymentInfo?.urls)) {
      sources.push(...paymentInfo.urls)
    }
    sources.push(paymentInfo?.transferProofUrl)
    sources.push(refund.transferProofUrl)

    return Array.from(
      new Set(
        sources
          .map((url) => (typeof url === "string" ? url.trim() : ""))
          .filter((url) => url.length > 0 && isImageUrl(url)),
      ),
    )
  })()

  const formatDate = (value?: string | null) => {
    if (!value) {
      return "—"
    }
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) {
      return value
    }
    return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(parsed)
  }

  const [isProofViewerOpen, setProofViewerOpen] = useState(false)
  const [activeProofIndex, setActiveProofIndex] = useState(0)
  const proofImageCount = proofImages.length
  const representativeProofImage = proofImageCount > 0 ? proofImages[0] : null

  useEffect(() => {
    setProofViewerOpen(false)
    setActiveProofIndex(0)
  }, [refund?.id])

  useEffect(() => {
    if (!isProofViewerOpen) {
      return
    }
    if (proofImages.length === 0) {
      setProofViewerOpen(false)
      setActiveProofIndex(0)
      return
    }
    if (activeProofIndex >= proofImages.length) {
      setActiveProofIndex(0)
    }
  }, [isProofViewerOpen, proofImages.length, activeProofIndex])

  const openProofViewer = (index: number) => {
    if (proofImages.length === 0) {
      return
    }
    setActiveProofIndex(index)
    setProofViewerOpen(true)
  }

  const closeProofViewer = () => setProofViewerOpen(false)

  const showPrevProofImage = () => {
    if (proofImages.length <= 1) {
      return
    }
    setActiveProofIndex((current) => (current - 1 + proofImages.length) % proofImages.length)
  }

  const showNextProofImage = () => {
    if (proofImages.length <= 1) {
      return
    }
    setActiveProofIndex((current) => (current + 1) % proofImages.length)
  }

  const studentFullName = studentInfo
    ? [studentInfo.firstName, studentInfo.lastName].filter((part) => Boolean(part && part.trim())).join(" ") ||
    refund.studentName
    : refund.studentName

  return (
    <>
      <Modal
        isOpen={Boolean(refund)}
        onClose={onClose}
        overlayClassName="fixed inset-0 h-full w-full bg-slate-900/40 backdrop-blur-sm"
        className="mx-auto w-full max-w-5xl rounded-[32px] border border-slate-200 bg-white p-0 shadow-2xl"
        showCloseButton={false}
        disableOuterScroll
      >
        <div className="relative max-h-[90vh] overflow-hidden rounded-[32px] bg-white">
          <div className="relative z-[1] space-y-6 overflow-y-auto p-8 text-slate-600">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Mã {refund.id}</p>
              
                <p className="mt-2 text-sm text-slate-500">Theo dõi toàn bộ thông tin giao dịch và trạng thái xử lý.</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge color={badge.color} variant="light">
                  {badge.label}
                </Badge>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-slate-200 bg-white/90 p-2 text-slate-500 shadow-sm transition hover:border-white/60 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
                <p>Đang tải chi tiết hoàn tiền…</p>
              </div>
            ) : error ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm text-rose-600 shadow">
                <p>{error}</p>
                <div className="mt-4 flex justify-end">
                  <Button size="sm" onClick={onRetry} className="rounded-xl border border-slate-200 bg-white px-4 text-slate-900">
                    Thử lại
                  </Button>
                </div>
              </div>
            ) : paymentInfo ? (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]" style={{ maxHeight: "75vh", overflowY: "auto" }}>
                  <div className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.3)]">
                    <div>
                      <p className="text-xs text-slate-900">Chủ tài khoản</p>
                      <p className="mt-1 text-2xl font-bold text-slate-900">{paymentInfo.accountName}</p>
                    </div>
                    <p className="mt-6 text-3xl font-black text-slate-900">{formatRefundCurrencyValue(paymentInfo.amount)}</p>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-900">Ngân hàng</p>
                        <p className="mt-2 text-base font-semibold text-slate-900">{paymentInfo.bankName}</p>
                        {paymentInfo.shortName ? <p className="text-xs text-slate-900">({paymentInfo.shortName})</p> : null}
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-900">Số tài khoản</p>
                        <p className="mt-2 font-mono text-lg font-semibold text-slate-900">{paymentInfo.accountNumber}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-900">Lý do hoàn</p>
                        <p className="mt-2 text-sm text-slate-700">{paymentInfo.reason}</p>
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-xs text-slate-900">Ghi chú hệ thống</p>
                        <p className="mt-2 text-sm text-slate-700">Hệ thống tự động ghi nhận khi tạo yêu cầu.</p>
                      </div>
                    </div>
                    <div className="mt-6 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                      <p>
                        <span className="font-semibold text-slate-900">Gợi ý:</span> gửi mã QR và ảnh chứng từ rõ nét để đội ngũ dễ dàng đối soát.
                      </p>
                    </div>
                    {representativeProofImage ? (
                      <div className="mt-6 space-y-3">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                          <span>Ảnh chứng từ</span>
                          <span className="rounded-full border border-slate-200 bg-white px-3 py-1">{proofImageCount} ảnh</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openProofViewer(0)}
                          className="block w-full cursor-pointer"
                        >
                          <div className="relative flex h-80 w-full items-center justify-center rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
                            <img
                              src={representativeProofImage}
                              alt="Ảnh chứng từ hoàn tiền"
                              className="max-h-full max-w-full object-contain"
                            />
                            {proofImageCount > 1 ? (
                              <span className="absolute left-4 top-4 rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-xs font-semibold text-slate-900">
                                +{proofImageCount - 1}
                              </span>
                            ) : null}
                          </div>
                        </button>
                        {isProofViewerOpen && proofImages.length > 0 ? (
                          <p className="text-xs text-slate-500">Đang mở ảnh chứng từ toàn màn hình...</p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Mã VietQR</p>
                      {qrImage ? (
                        <div className="mt-4 flex flex-col items-center gap-4">
                          <img
                            src={qrImage}
                            alt="Mã VietQR hoàn tiền"
                            className="h-80 w-80 rounded-3xl border border-slate-200 bg-white object-contain"
                          />
                          <p className="text-xs text-slate-600">Quét để đối soát khoản hoàn nhanh chóng.</p>
                        </div>
                      ) : (
                        <p className="mt-2 text-sm text-slate-600">Yêu cầu này chưa có mã VietQR.</p>
                      )}
                    </div>

                    <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Học viên</p>
                        <p className="mt-2 text-lg font-semibold text-slate-900">{studentFullName}</p>
                        {studentInfo ? (
                          <div className="mt-2 space-y-2 text-sm text-slate-600">
                            <p>Email: <span className="font-medium text-slate-900">{studentInfo.email}</span></p>
                            <p>Tài khoản: <span className="font-medium text-slate-900">{studentInfo.username}</span></p>
                            {studentInfo.phone ? <p>Điện thoại: <span className="font-medium text-slate-900">{studentInfo.phone}</span></p> : null}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-slate-500">Không có thông tin học viên chi tiết.</p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Buổi học</p>
                        {sessionInfo ? (
                          <div className="mt-2 space-y-2 text-sm text-slate-600">
                            <p className="text-base font-semibold text-slate-900">{sessionInfo.name}</p>
                            <div className="grid gap-2 rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">
                              <p className="flex justify-between"><span>Ngày học:</span> <span className="font-medium text-slate-900">{formatDate(sessionInfo.date)}</span></p>
                              <p className="flex justify-between"><span>Thời gian:</span> <span className="font-medium text-slate-900">{sessionInfo.startHour} – {sessionInfo.endHour}</span></p>
                              <p className="flex justify-between"><span>Giá:</span> <span className="font-medium text-slate-900">{formatRefundCurrencyValue(sessionInfo.price)}</span></p>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-slate-500">Yêu cầu hoàn tiền không gắn với buổi học nào.</p>
                        )}
                      </div>

                      <div>
                        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Đơn hàng</p>
                        {orderInfo ? (
                          <div className="mt-2 space-y-2 text-sm text-slate-600">
                            <p className="flex justify-between text-base font-semibold text-slate-900"><span>Mã đơn</span><span>{orderInfo.id}</span></p>
                            <p className="flex justify-between"><span>Trạng thái</span><span className="font-medium text-slate-900">{orderInfo.status}</span></p>
                            <p className="flex justify-between"><span>Giá trị</span><span className="font-medium text-slate-900">{formatRefundCurrencyValue(orderInfo.price)}</span></p>
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-slate-500">Chưa có đơn hàng liên kết.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <p className="text-sm text-slate-600">Không tìm thấy dữ liệu chi tiết cho yêu cầu này.</p>
            )}

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white text-slate-900 hover:border-slate-400"
              >
                Đóng
              </Button>
              {error ? (
                <Button size="sm" onClick={onRetry} className="rounded-xl border border-slate-200 bg-white px-5 text-slate-900 hover:border-slate-400">
                  Thử lại
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </Modal>
      {isProofViewerOpen && proofImages.length > 0 ? (
        <div
          className="fixed inset-0 z-[120000] flex items-center justify-center bg-black/70 px-6 py-10 backdrop-blur-sm"
          onClick={closeProofViewer}
        >
          <button
            type="button"
            onClick={closeProofViewer}
            className="absolute right-6 top-6 rounded-full bg-white/20 p-2 text-white transition hover:bg-white/40"
          >
            <X className="h-5 w-5" />
            <span className="sr-only">Đóng ảnh chứng từ</span>
          </button>
          <div
            className="relative flex w-full max-w-5xl items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            {proofImages.length > 1 ? (
              <button
                type="button"
                onClick={showPrevProofImage}
                className="absolute left-0 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-3 text-white transition hover:bg-white/40"
                aria-label="Ảnh trước"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : null}
            <img
              src={proofImages[activeProofIndex]}
              alt={`Ảnh chứng từ ${activeProofIndex + 1}`}
              className="max-h-[80vh] w-full max-w-4xl rounded-2xl object-contain shadow-2xl"
            />
            {proofImages.length > 1 ? (
              <button
                type="button"
                onClick={showNextProofImage}
                className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full bg-white/20 p-3 text-white transition hover:bg-white/40"
                aria-label="Ảnh tiếp theo"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : null}
            {proofImages.length > 1 ? (
              <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/50 px-4 py-1 text-xs font-medium text-white">
                <span>
                  {activeProofIndex + 1}/{proofImages.length}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  )
}
