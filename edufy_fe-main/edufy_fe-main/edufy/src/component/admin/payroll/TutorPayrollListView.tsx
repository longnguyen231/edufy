"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import Link from "next/link"
import dynamic from "next/dynamic"
import { Eye, ImageUp, Loader2, Paperclip, QrCode, RefreshCw, Trash2, XCircle } from "lucide-react"
import { toast } from "sonner"

import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import Pagination from "@/src/component/admin/tables/Pagination"
import { Modal } from "@/src/component/admin/ui/modal"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import FileUploadZone from "@/src/component/ui/FileUploadZone"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import tutorPayrollAdminService from "@/src/service/admin/payroll"
import bankService from "@/src/service/bank"
import { uploadFileToS3 } from "@/src/service/s3Upload"
import type { BankInfo } from "@/src/type/bank"
import type {
  PayrollStatus,
  TutorPayrollListFilters,
  TutorPayrollPaymentInfo,
  TutorPayrollSummary,
} from "@/src/type/payroll"
import {
  buildPayrollBankDirectoryIndex,
  buildTutorPayrollFiltersPayload,
  defaultTutorPayrollFilterValues,
  formatTutorPayrollCurrencyValue,
  mergePayrollsWithBankDirectory,
  type TutorPayrollFilterFormValues,
} from "./payrollShared"
const TutorPayrollQrModal = dynamic(() => import("./TutorPayrollQrModal"), { ssr: false })

const MAX_PROOF_FILE_SIZE_MB = 15
const MAX_PROOF_FILE_SIZE = MAX_PROOF_FILE_SIZE_MB * 1024 * 1024
const PROOF_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"]
const PROOF_ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"]

const isSupportedProofFile = (file: File) => {
  const mime = file.type?.toLowerCase() ?? ""
  if (PROOF_ALLOWED_MIME_TYPES.includes(mime)) {
    return true
  }
  const name = file.name?.toLowerCase() ?? ""
  return PROOF_ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext))
}
const PROOF_UPLOAD_DIRECTORY = "tutor-payroll-proof"

type BadgeColor = "primary" | "success" | "error" | "warning" | "info" | "light" | "dark"

const statusBadgeConfig: Record<PayrollStatus, { label: string; color: BadgeColor }> = {
  PENDING: { label: "Chờ duyệt", color: "warning" },
  APPROVED: { label: "Đã duyệt", color: "info" },
  REJECTED: { label: "Đã từ chối", color: "error" },
  COMPLETED: { label: "Đã chuyển khoản", color: "success" },
}

const isImageUrl = (value: string) => {
  const normalized = value.trim().toLowerCase()
  if (normalized.startsWith("data:image")) {
    return true
  }
  const [cleanUrl] = normalized.split(/[?#]/)
  return /\.(png|jpe?g|gif|bmp|webp|svg)$/.test(cleanUrl)
}


type PendingPayrollAction = {
  id: string
  status: PayrollStatus
  accountName: string
  amount: number
}

const actionMessageMap: Record<PayrollStatus, { loading: string; success: string; error: string }> = {
  APPROVED: {
    loading: "Đang duyệt bảng lương…",
    success: "Đã duyệt bảng lương cho gia sư.",
    error: "Không thể duyệt bảng lương.",
  },
  REJECTED: {
    loading: "Đang xử lý yêu cầu từ chối…",
    success: "Đã từ chối yêu cầu thanh toán của gia sư.",
    error: "Không thể từ chối yêu cầu này.",
  },
  COMPLETED: {
    loading: "Đang ghi nhận chuyển khoản…",
    success: "Đã đánh dấu đã chuyển khoản cho gia sư.",
    error: "Không thể cập nhật trạng thái chuyển khoản.",
  },
  PENDING: {
    loading: "",
    success: "",
    error: "",
  },
}

const TutorPayrollListView = () => {
  const [page, setPage] = useState(0)
  const [pageSize] = useState(10)
  const [filters, setFilters] = useState<TutorPayrollListFilters>({})
  const [data, setData] = useState<TutorPayrollSummary[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [bankDirectory, setBankDirectory] = useState<BankInfo[]>([])
  const [isBankDirectoryLoading, setBankDirectoryLoading] = useState(false)
  const [bankDirectoryError, setBankDirectoryError] = useState<string | null>(null)
  const [decisionTarget, setDecisionTarget] = useState<{ payroll: TutorPayrollSummary; status: PayrollStatus } | null>(null)
  const [decisionFiles, setDecisionFiles] = useState<File[]>([])
  const [decisionReason, setDecisionReason] = useState("")
  const [decisionReasonError, setDecisionReasonError] = useState<string | null>(null)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [isDecisionSubmitting, setDecisionSubmitting] = useState(false)
  const [activeActionId, setActiveActionId] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingPayrollAction | null>(null)
  const [qrTarget, setQrTarget] = useState<{
    id: string
    accountName: string
    accountNumber: string
    bankName: string
    amount: number
  } | null>(null)
  const [qrPaymentInfo, setQrPaymentInfo] = useState<TutorPayrollPaymentInfo | null>(null)
  const [isQrLoading, setQrLoading] = useState(false)
  const [qrError, setQrError] = useState<string | null>(null)
  const [evidenceTarget, setEvidenceTarget] = useState<TutorPayrollSummary | null>(null)
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([])
  const [isEvidenceLoading, setEvidenceLoading] = useState(false)
  const [evidenceError, setEvidenceError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TutorPayrollSummary | null>(null)
  const [isDeleting, setDeleting] = useState(false)
  const isMountedRef = useRef(true)

  const filterForm = useForm<TutorPayrollFilterFormValues>({ defaultValues: defaultTutorPayrollFilterValues })

  const bankDirectoryIndex = useMemo(() => buildPayrollBankDirectoryIndex(bankDirectory), [bankDirectory])

  const displayPayrolls = useMemo(
    () => mergePayrollsWithBankDirectory(data, bankDirectoryIndex),
    [data, bankDirectoryIndex],
  )

  const totalPages = useMemo(() => {
    if (pageSize <= 0) {
      return 1
    }
    return Math.max(1, Math.ceil(totalItems / pageSize))
  }, [pageSize, totalItems])

  const fetchPayrolls = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await tutorPayrollAdminService.getPayrolls({ page, size: pageSize, filters })
      setData(result.data)
      setTotalItems(result.metadata.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải danh sách bảng lương."
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [filters, page, pageSize])

  useEffect(() => {
    void fetchPayrolls()
  }, [fetchPayrolls])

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
      const message = err instanceof Error ? err.message : "Không thể tải danh sách ngân hàng."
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

  const handleFilterSubmit = (values: TutorPayrollFilterFormValues) => {
    setFilters(buildTutorPayrollFiltersPayload(values))
    setPage(0)
  }

  const handleResetFilters = () => {
    filterForm.reset(defaultTutorPayrollFilterValues)
    setFilters({})
    setPage(0)
  }

  const handleChangePage = (nextPage: number) => {
    const normalized = Math.max(1, Math.min(nextPage, totalPages))
    setPage(normalized - 1)
  }

  const handleDecisionFilesChange = (files: File[]) => {
    if (!files || files.length === 0) {
      setDecisionFiles([])
      setDecisionError(null)
      return
    }

    const hasInvalidType = files.some((file) => !isSupportedProofFile(file))
    if (hasInvalidType) {
      setDecisionError("Chỉ chấp nhận tệp JPG/JPEG/PNG/GIF/WebP.")
      return
    }

    const overLimit = files.find((file) => file.size > MAX_PROOF_FILE_SIZE)
    if (overLimit) {
      setDecisionError(`Mỗi tệp phải nhỏ hơn ${MAX_PROOF_FILE_SIZE_MB}MB.`)
      return
    }

    setDecisionFiles(files)
    setDecisionError(null)
  }

  const handleOpenDecisionModal = (payroll: TutorPayrollSummary, status: PayrollStatus) => {
    setDecisionTarget({ payroll, status })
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

  const loadQrPayment = async (payrollId: string) => {
    setQrLoading(true)
    setQrError(null)
    try {
      const paymentInfo = await tutorPayrollAdminService.getPayrollPaymentInfo(payrollId)
      setQrPaymentInfo(paymentInfo)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể lấy mã QR."
      setQrError(message)
    } finally {
      setQrLoading(false)
    }
  }

  const handleOpenQrModal = (payroll: TutorPayrollSummary) => {
    setQrTarget({
      id: payroll.id,
      accountName: payroll.accountName,
      accountNumber: payroll.accountNumber,
      bankName: payroll.bankName,
      amount: payroll.amount,
    })
    setQrPaymentInfo(null)
    void loadQrPayment(payroll.id)
  }

  const handleCloseQrModal = () => {
    if (isQrLoading) {
      return
    }
    setQrTarget(null)
    setQrPaymentInfo(null)
    setQrError(null)
  }

  const handleRetryLoadQr = () => {
    if (!qrTarget) {
      return
    }
    void loadQrPayment(qrTarget.id)
  }

  const loadEvidence = async (payrollId: string) => {
    setEvidenceLoading(true)
    setEvidenceError(null)
    try {
      const urls = await tutorPayrollAdminService.getPayrollAttachments(payrollId)
      setEvidenceUrls(urls)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể tải chứng từ."
      setEvidenceError(message)
    } finally {
      setEvidenceLoading(false)
    }
  }

  const handleOpenEvidenceModal = (payroll: TutorPayrollSummary) => {
    setEvidenceTarget(payroll)
    setEvidenceUrls([])
    setEvidenceError(null)
    void loadEvidence(payroll.id)
  }

  const handleCloseEvidenceModal = () => {
    if (isEvidenceLoading) {
      return
    }
    setEvidenceTarget(null)
    setEvidenceUrls([])
    setEvidenceError(null)
  }

  const handleRetryEvidence = () => {
    if (!evidenceTarget) {
      return
    }
    void loadEvidence(evidenceTarget.id)
  }

  const handleDeletePayroll = async () => {
    if (!deleteTarget) {
      return
    }

    setDeleting(true)
    const deletePromise = (async () => {
      await tutorPayrollAdminService.deletePayroll(deleteTarget.id)
      await fetchPayrolls()
    })()

    toast.promise(deletePromise, {
      loading: "Đang chuyển bảng lương vào thùng rác...",
      success: "Đã chuyển bảng lương vào thùng rác.",
      error: "Không thể chuyển bảng lương vào thùng rác.",
    })

    try {
      await deletePromise
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const handleUpdateStatus = (
    payrollId: string,
    status: PayrollStatus,
    options?: {
      adminReason?: string | null
      urls?: string[] | null
    },
  ) => {
    const messages = actionMessageMap[status]
    const actionPromise = (async () => {
      setActiveActionId(payrollId)
      await tutorPayrollAdminService.updatePayrollStatus(payrollId, status, options)
      await fetchPayrolls()
    })()

    toast.promise(actionPromise, messages)

    actionPromise.finally(() => {
      setActiveActionId((current) => (current === payrollId ? null : current))
    })

    return actionPromise
  }

  const handleSubmitDecision = async () => {
    if (!decisionTarget) {
      return
    }
    const requiresReason = decisionTarget.status === "REJECTED"
    const requiresProof = decisionTarget.status === "COMPLETED"
    const normalizedReason = decisionReason.trim()

    if (requiresReason && normalizedReason.length === 0) {
      setDecisionReasonError("Vui lòng nhập lý do chi tiết.")
      return
    }
    if (requiresProof && decisionFiles.length === 0) {
      setDecisionError("Vui lòng tải lên ít nhất một ảnh chứng từ trước khi xác nhận đã chuyển.")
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
      await handleUpdateStatus(decisionTarget.payroll.id, decisionTarget.status, {
        adminReason: normalizedReason.length > 0 ? normalizedReason : null,
        urls: uploadedUrls.length > 0 ? uploadedUrls : null,
      })
      setDecisionTarget(null)
      setDecisionFiles([])
      setDecisionReason("")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể cập nhật trạng thái."
      setDecisionError(message)
    } finally {
      setDecisionSubmitting(false)
    }
  }

  const handleConfirmAction = () => {
    if (!pendingAction) {
      return
    }
    const { id, status } = pendingAction
    setPendingAction(null)
    handleUpdateStatus(id, status)
  }

  const confirmCopy = pendingAction
    ? {
        title: "Xác nhận duyệt bảng lương",
        description: (
          <p>
            Bạn chắc chắn muốn duyệt bảng lương cho
            {" "}
            <span className="font-semibold">{pendingAction.accountName}</span>
            {" "}
            với số tiền
            {" "}
            <span className="font-semibold">{formatTutorPayrollCurrencyValue(pendingAction.amount)}</span>
            ?
          </p>
        ),
        confirmText: "Duyệt bảng lương",
      }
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
              <option value="PENDING">Chờ duyệt</option>
              <option value="APPROVED">Đã duyệt</option>
              <option value="REJECTED">Đã từ chối</option>
              <option value="COMPLETED">Đã chuyển khoản</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Số tiền tối thiểu</label>
            <input
              type="number"
              min={0}
              step="1000"
              {...filterForm.register("minAmount")}
              placeholder="Ví dụ: 500000"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Số tiền tối đa</label>
            <input
              type="number"
              min={0}
              step="1000"
              {...filterForm.register("maxAmount")}
              placeholder="Ví dụ: 5000000"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Tháng</label>
            <input
              type="number"
              min={1}
              max={12}
              {...filterForm.register("month")}
              placeholder="Ví dụ: 11"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-600">Năm</label>
            <input
              type="number"
              min={2020}
              {...filterForm.register("year")}
              placeholder="Ví dụ: 2025"
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </form>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          <Button type="button" variant="outline" className="rounded-xl" onClick={handleResetFilters}>
            Xóa lọc
          </Button>
          <Button type="button" className="rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer" onClick={filterForm.handleSubmit(handleFilterSubmit)}>
            Áp dụng bộ lọc
          </Button>
        </div>

        {bankDirectoryError ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {bankDirectoryError}
            <button
              type="button"
              className="ml-2 font-semibold underline"
              disabled={isBankDirectoryLoading}
              onClick={() => {
                if (!isBankDirectoryLoading) {
                  void loadBankDirectory()
                }
              }}
            >
              Thử lại
            </button>
          </div>
        ) : null}

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-100">
          <div className="max-w-full overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                <TableRow>
                  <TableCell isHeader className="px-6 py-3 text-left">Mã bảng lương</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Chủ tài khoản</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Ngân hàng</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Số tài khoản</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Lý do gia sư</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Lý do admin</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Kỳ lương</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right">Số tiền</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left">Trạng thái</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-center">Chi tiết</TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right">Hành động</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100 text-sm text-slate-700">
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="px-6 py-10 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span>Đang tải danh sách bảng lương…</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={11} className="px-6 py-10 text-center text-rose-500">
                      {error}
                    </TableCell>
                  </TableRow>
                ) : displayPayrolls.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="px-6 py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <XCircle className="h-10 w-10 text-slate-300" />
                        <span>Chưa có yêu cầu hoàn tiền cho gia sư.</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  displayPayrolls.map((payroll) => {
                    const badge = statusBadgeConfig[payroll.status]
                    const isProcessing = activeActionId === payroll.id
                    const isPending = payroll.status === "PENDING"
                    const isApproved = payroll.status === "APPROVED"
                    const isTerminal = payroll.status === "REJECTED" || payroll.status === "COMPLETED"
                    const payrollPeriod = payroll.month && payroll.year ? `Tháng ${payroll.month}/${payroll.year}` : "—"
                    return (
                      <TableRow key={payroll.id} className="hover:bg-slate-50/70">
                        <TableCell className="px-6 py-4 font-medium text-slate-900">{payroll.id}</TableCell>
                        <TableCell className="px-6 py-4">
                          <p className="font-semibold text-slate-900">{payroll.tutorName ?? payroll.accountName}</p>
                          <p className="text-xs text-slate-500">{payroll.accountName}</p>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {payroll.logo ? (
                              <img src={payroll.logo} alt={payroll.bankName} className="h-8 w-8 rounded-full border border-slate-100 object-contain" />
                            ) : null}
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Ngân hàng</p>
                              <p className="font-medium text-slate-900">{payroll.bankName}</p>
                              {payroll.shortName ? <p className="text-xs text-slate-500">{payroll.shortName}</p> : null}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 font-mono text-sm text-slate-600">{payroll.accountNumber}</TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600">
                          {payroll.tutorReason?.trim() ? (
                            <p className="max-w-xs text-sm text-slate-700">{payroll.tutorReason.trim()}</p>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">Không có</span>
                          )}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600">
                          {payroll.adminReason?.trim() ? (
                            <p className="max-w-xs text-sm text-slate-700">{payroll.adminReason.trim()}</p>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">Không có</span>
                          )}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-slate-600">{payrollPeriod}</TableCell>
                        <TableCell className="px-6 py-4 text-right font-semibold text-orange-500">
                          {formatTutorPayrollCurrencyValue(payroll.amount)}
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <Badge color={badge.color} variant="light" size="sm">
                            {badge.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <Link
                              href={`/admin/tutor-refunds/${payroll.id}`}
                              className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
                            >
                              <Eye className="h-4 w-4" />
                              Chi tiết
                            </Link>
                            <Button
                              size="sm"
                              variant="outline"
                              startIcon={<QrCode className="h-4 w-4" />}
                              onClick={() => handleOpenQrModal(payroll)}
                              className="w-full rounded-full border-primary/30 text-primary hover:border-primary/60 hover:text-primary"
                            >
                              Xem mã QR
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              startIcon={<Paperclip className="h-4 w-4" />}
                              onClick={() => handleOpenEvidenceModal(payroll)}
                              className="w-full rounded-full border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-800"
                            >
                              Xem bằng chứng
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          <div className="flex flex-wrap justify-end gap-2">
                            {isPending ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={isProcessing}
                                  onClick={() => handleOpenDecisionModal(payroll, "REJECTED")}
                                  className="rounded-xl border-rose-200 text-rose-600 hover:border-rose-300 hover:text-rose-700"
                                >
                                  Từ chối
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={isProcessing}
                                  onClick={() =>
                                    setPendingAction({
                                      id: payroll.id,
                                      status: "APPROVED",
                                      accountName: payroll.accountName,
                                      amount: payroll.amount,
                                    })
                                  }
                                  className="rounded-xl bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
                                >
                                  {isProcessing ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                      Đang xử lý
                                    </>
                                  ) : (
                                    <>Duyệt bảng lương</>
                                  )}
                                </Button>
                              </>
                            ) : isApproved ? (
                              <Button
                                size="sm"
                                disabled={isProcessing}
                                onClick={() => handleOpenDecisionModal(payroll, "COMPLETED")}
                                className="rounded-xl bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90"
                              >
                                {isProcessing ? (
                                  <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Đang xử lý
                                  </>
                                ) : (
                                  <>
                                    <ImageUp className="h-4 w-4" />
                                    Chuyển khoản thành công
                                  </>
                                )}
                              </Button>
                            ) : isTerminal ? (
                              <span className="rounded-xl bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                                Đã xử lý
                              </span>
                            ) : null}
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isProcessing || isDeleting}
                              onClick={() => setDeleteTarget(payroll)}
                              className="rounded-xl border-rose-200 text-rose-600 hover:border-rose-300 hover:text-rose-700"
                              startIcon={<Trash2 className="h-4 w-4" />}
                            >
                              Xóa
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
        isOpen={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmAction}
        title={confirmCopy?.title ?? ""}
        description={confirmCopy?.description}
        confirmText={confirmCopy?.confirmText}
      />

      <TutorPayrollQrModal
        payrollId={qrTarget?.id ?? null}
        fallback={{
          accountName: qrTarget?.accountName,
          accountNumber: qrTarget?.accountNumber,
          bankName: qrTarget?.bankName,
          amount: qrTarget?.amount,
        }}
        payment={qrPaymentInfo}
        isOpen={Boolean(qrTarget)}
        isLoading={isQrLoading}
        error={qrError}
        onClose={handleCloseQrModal}
        onRetry={handleRetryLoadQr}
      />

      <TutorPayrollEvidenceModal
        target={evidenceTarget}
        urls={evidenceUrls}
        isLoading={isEvidenceLoading}
        error={evidenceError}
        onClose={handleCloseEvidenceModal}
        onRetry={handleRetryEvidence}
      />
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          if (isDeleting) {
            return
          }
          setDeleteTarget(null)
        }}
        onConfirm={handleDeletePayroll}
        title="Chuyển bảng lương vào thùng rác?"
        description={
          deleteTarget ? (
            <p>
              Bạn có muốn chuyển bảng lương của
              {" "}
              <span className="font-semibold">{deleteTarget.accountName}</span>
              {" "}
              với số tiền
              {" "}
              <span className="font-semibold">{formatTutorPayrollCurrencyValue(deleteTarget.amount)}</span>
              {" "}
              vào thùng rác?
            </p>
          ) : null
        }
        confirmText="Đồng ý"
        cancelText="Bỏ qua"
        isLoading={isDeleting}
      />

      <TutorPayrollDecisionModal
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
    </section>
  )
}

type TutorPayrollDecisionModalProps = {
  target: { payroll: TutorPayrollSummary; status: PayrollStatus } | null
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

const TutorPayrollDecisionModal = ({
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
}: TutorPayrollDecisionModalProps) => {
  if (!target) {
    return null
  }

  const { payroll, status } = target
  const isRejectFlow = status === "REJECTED"
  const isCompleteFlow = status === "COMPLETED"
  const title = isRejectFlow
    ? "Từ chối yêu cầu thanh toán"
    : "Đánh dấu đã chuyển khoản"
  const description = isRejectFlow
    ? "Nhập rõ lý do từ chối để gia sư được thông báo chính xác."
    : "Tải lên biên nhận chuyển khoản để hoàn tất bảng lương."

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      showCloseButton={!isSubmitting}
      className="mx-auto w-full max-w-3xl rounded-[28px] border border-white/30 bg-white/95 p-0 shadow-[0_32px_96px_-32px_rgba(15,23,42,0.35)]"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <div className="space-y-6 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary/70">Mã {payroll.id}</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">{title}</h3>
          <p className="mt-2 text-sm text-slate-500">{description}</p>
        </div>

        <div className="grid gap-4 rounded-3xl border border-slate-100 bg-slate-50/80 p-5 text-sm text-slate-600 md:grid-cols-2">
          <div>
            <p className="text-xs text-slate-400">Gia sư</p>
            <p className="mt-1 font-semibold text-slate-900">{payroll.tutorName ?? payroll.accountName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Số tiền</p>
            <p className="mt-1 text-lg font-semibold text-orange-500">{formatTutorPayrollCurrencyValue(payroll.amount)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Ngân hàng</p>
            <p className="mt-1 font-semibold text-slate-900">{payroll.bankName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Số tài khoản</p>
            <p className="mt-1 font-mono text-base font-semibold text-slate-900">{payroll.accountNumber}</p>
          </div>
        </div>

        {(isRejectFlow || isCompleteFlow) ? (
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">
              {isRejectFlow ? "Ghi chú cho gia sư *" : "Ghi chú cho gia sư (không bắt buộc)"}
            </label>
            <textarea
              rows={4}
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              disabled={isSubmitting}
              className={`w-full rounded-2xl border px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 ${reasonError ? "border-rose-300" : "border-slate-200"}`}
              placeholder={isRejectFlow ? "Mô tả lý do từ chối." : "Nhập ghi chú gửi kèm biên nhận chuyển khoản (nếu có)."}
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
          helperText={`Hỗ trợ JPG/JPEG/PNG/GIF/WebP, tối đa 5 ảnh, mỗi ảnh < ${MAX_PROOF_FILE_SIZE_MB}MB.`}
          emptyText="Kéo thả hoặc chọn ảnh biên nhận rõ nét để lưu trữ."
        />

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting} className="rounded-xl">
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

export default TutorPayrollListView

type TutorPayrollEvidenceModalProps = {
  target: TutorPayrollSummary | null
  urls: string[]
  isLoading: boolean
  error: string | null
  onClose: () => void
  onRetry: () => void
}

const TutorPayrollEvidenceModal = ({ target, urls, isLoading, error, onClose, onRetry }: TutorPayrollEvidenceModalProps) => {
  if (!target) {
    return null
  }

  const hasImages = urls.length > 0

  return (
    <Modal
      isOpen={Boolean(target)}
      onClose={onClose}
      className="mx-auto w-full max-w-3xl rounded-[28px] border border-white/20 bg-white/95 p-0 shadow-[0_32px_96px_-32px_rgba(15,23,42,0.45)]"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/40 backdrop-blur-sm"
    >
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary/70">Mã {target.id}</p>
            <h3 className="mt-2 text-2xl font-bold text-slate-900">Bằng chứng chuyển khoản</h3>
            <p className="mt-1 text-sm text-slate-500">Xem các ảnh/đường dẫn mà admin đã gửi cho gia sư.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-slate-100 bg-white/90 px-6 py-16 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p>Đang tải chứng từ…</p>
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50 px-6 py-6 text-center text-rose-600">
            <p>{error}</p>
            <Button
              size="sm"
              className="mt-4 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={onRetry}
              startIcon={<RefreshCw className="h-4 w-4" />}
            >
              Thử lại
            </Button>
          </div>
        ) : hasImages ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {urls.map((url, index) => (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-col items-center gap-3 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm transition hover:border-primary/30 hover:bg-primary/5"
              >
                {isImageUrl(url) ? (
                  <img src={url} alt={`Chứng từ ${index + 1}`} className="h-40 w-full rounded-2xl object-cover" />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                    <Paperclip className="h-6 w-6" />
                  </div>
                )}
                <span className="text-sm font-medium text-primary">Xem chứng từ #{index + 1}</span>
              </a>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-100 bg-slate-50/80 px-4 py-6 text-center text-sm text-slate-500">
            Chưa có chứng từ nào được tải lên.
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="outline" className="rounded-xl" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  )
}
