"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronDown,
  Filter,
  GraduationCap,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Search,
  Wallet,
} from "lucide-react"
import { z } from "zod"
import { toast } from "sonner"

import Footer from "@/src/component/Footer"
import Header from "@/src/component/Header"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import FilterSelect, { type FilterSelectOption } from "@/src/component/ui/FilterSelect"
import { useAuth } from "@/src/hook/useAuth"
import bankService from "@/src/service/bank"
import sessionService, {
  type CancelledStudentSession,
  type SessionListResult,
  type SessionStatus,
  type StudentRefundRequestPayload,
} from "@/src/service/session"
import type { BankInfo, StudentBankAccount } from "@/src/type/bank"

const refundFormSchema = z.object({
  sessionId: z.string().trim().min(1, "Vui lòng chọn buổi học cần hoàn."),
  bankCode: z.string().trim().min(1, "Vui lòng chọn ngân hàng nhận hoàn tiền."),
  accountName: z.string().trim().min(1, "Vui lòng nhập tên chủ tài khoản."),
  accountNumber: z
    .string()
    .trim()
    .min(6, "Số tài khoản phải có ít nhất 6 ký tự."),
  reason: z.string().trim().min(10, "Lý do hoàn tiền cần ít nhất 10 ký tự."),
})

type RefundFormValues = z.infer<typeof refundFormSchema>

const defaultRefundFormValues: RefundFormValues = {
  sessionId: "",
  bankCode: "",
  accountName: "",
  accountNumber: "",
  reason: "",
}

const SESSION_FILTER_OPTIONS: FilterSelectOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "CONFIRMED", label: "Đang xác nhận" },
  { value: "COMPLETED", label: "Đã hoàn tất" },
  { value: "CANCELLED", label: "Đã huỷ" },
];

type SessionDropdownProps = {
  field: {
    name: string
    value: string | null | undefined
    onChange: (value: string) => void
    onBlur: () => void
    ref: (instance: HTMLInputElement | null) => void
  }
  sessions: CancelledStudentSession[]
  disabled?: boolean
  isLoading?: boolean
  error?: string
}

const RefundFormCard = () => {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth()

  const [sessionFilters, setSessionFilters] = useState<{ keyword: string; status: "all" | SessionStatus }>(() => ({ keyword: "", status: "all" }))
  const [sessionPage, setSessionPage] = useState(1)

  const sessionQueryFilters = useMemo(() => ({
    name: sessionFilters.keyword.trim() || undefined,
    status: sessionFilters.status !== "all" ? sessionFilters.status : undefined,
  }), [sessionFilters])

  const {
    data: cancelledSessionResult,
    isLoading: isSessionsLoading,
    isError: isSessionsError,
    error: sessionsError,
    refetch: refetchCancelledSessions,
  } = useQuery<SessionListResult>({
    queryKey: ["student-sessions", { page: sessionPage, filters: sessionQueryFilters }],
    queryFn: () =>
      sessionService.getSessions("student", {
        page: sessionPage - 1,
        size: 10,
        filters: sessionQueryFilters,
      }),
    enabled: isAuthenticated,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  })

  const cancelledSessions = useMemo<CancelledStudentSession[]>(() => {
    const raw: SessionListResult["data"] = cancelledSessionResult?.data ?? []
    return raw
      .map((session) => ({
        id: session.id ?? "",
        name: session.name?.trim() || session.subjectName?.trim() || "Buổi học chưa đặt tên",
      }))
      .filter((session) => session.id.length > 0)
  }, [cancelledSessionResult?.data])

  const sessionTotalItems = cancelledSessionResult?.metadata.total ?? cancelledSessions.length
  const sessionTotalPages = Math.max(1, Math.ceil(sessionTotalItems / 10))

  const {
    data: banks = [],
    isLoading: isBankListLoading,
    isError: isBankListError,
    refetch: refetchBanks,
  } = useQuery<BankInfo[]>({
    queryKey: ["bank-directory"],
    queryFn: () => bankService.getBanks(),
    enabled: isAuthenticated,
    staleTime: 60 * 60 * 1000,
  })

  const {
    data: studentBankAccount,
    isLoading: isStudentBankAccountLoading,
    isError: isStudentBankAccountError,
    refetch: refetchStudentBankAccount,
  } = useQuery<StudentBankAccount | null>({
    queryKey: ["student-bank-account"],
    queryFn: () => bankService.getStudentBankAccount(),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  })

  const refundForm = useForm<RefundFormValues>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: defaultRefundFormValues,
  })

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
    control,
  } = refundForm

  const selectedSessionId = watch("sessionId")
  const selectedBankCode = watch("bankCode")
  const [bankKeyword, setBankKeyword] = useState("")
  const [hasPrefilledAccount, setHasPrefilledAccount] = useState(false)

  const selectedSession = useMemo(() => {
    return cancelledSessions.find((item) => item.id === selectedSessionId) ?? null
  }, [cancelledSessions, selectedSessionId])

  const sortedBanks = useMemo(() => {
    if (!banks || banks.length === 0) {
      return []
    }
    return [...banks].sort((a, b) => {
      const left = (a.shortName || a.name).trim()
      const right = (b.shortName || b.name).trim()
      return left.localeCompare(right, "vi")
    })
  }, [banks])

  const getBankInitial = (bank: BankInfo) => {
    const label = (bank.shortName || bank.name || "").trim()
    return label ? label.charAt(0).toUpperCase() : "?"
  }

  const selectedBank = useMemo(() => {
    if (!selectedBankCode) {
      return null
    }
    return sortedBanks.find((bank) => bank.acqId === selectedBankCode) ?? null
  }, [sortedBanks, selectedBankCode])

  const filteredBanks = useMemo(() => {
    if (sortedBanks.length === 0) {
      return []
    }
    const keyword = bankKeyword.trim().toLowerCase()
    const normalizeText = (value: string) =>
      value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]/g, "")
    const normalizedKeyword = keyword.length > 0 ? normalizeText(keyword) : ""
    const matches = normalizedKeyword.length === 0
      ? sortedBanks
      : sortedBanks.filter((bank) => {
        const combined = `${bank.shortName ?? ""} ${bank.name}`.trim()
        const normalizedCombined = normalizeText(combined)
        return normalizedCombined.includes(normalizedKeyword)
      })
    if (selectedBankCode && matches.every((bank) => bank.acqId !== selectedBankCode)) {
      const selected = sortedBanks.find((bank) => bank.acqId === selectedBankCode)
      if (selected) {
        return [selected, ...matches]
      }
    }
    return matches
  }, [sortedBanks, bankKeyword, selectedBankCode])

  const bankFilterOptions = useMemo(() => {
    return filteredBanks
      .map((bank) => {
        const value = bank.acqId?.trim() || bank.shortName?.trim() || bank.name || ""
        if (!value) {
          return null
        }
        const shortLabel = (bank.shortName || bank.name || "Ngân hàng VietQR").trim()
        const fullName = (bank.name || "").trim()
        const initialsSource = (bank.shortName || bank.name || "").trim()
        const fallbackInitial = initialsSource ? initialsSource.charAt(0).toUpperCase() : "?"
        const option: FilterSelectOption = {
          value,
          label: shortLabel,
          iconUrl: bank.logo ?? null,
          iconAlt: shortLabel || fullName || "Ngân hàng VietQR",
          iconText: bank.logo ? null : fallbackInitial,
        }
        if (fullName && fullName !== shortLabel) {
          option.description = fullName
        }
        return option
      })
      .filter((option): option is FilterSelectOption => Boolean(option && option.value.length > 0))
  }, [filteredBanks])

  useEffect(() => {
    if (!studentBankAccount || hasPrefilledAccount) {
      return
    }
    if (studentBankAccount.accountName) {
      setValue("accountName", studentBankAccount.accountName, { shouldValidate: true })
    }
    if (studentBankAccount.accountNumber) {
      setValue("accountNumber", studentBankAccount.accountNumber, { shouldValidate: true })
    }
    if (studentBankAccount.bankBin) {
      setValue("bankCode", studentBankAccount.bankBin, { shouldValidate: true })
    }
    setHasPrefilledAccount(true)
  }, [studentBankAccount, hasPrefilledAccount, setValue])

  const createRefundMutation = useMutation({
    mutationFn: (payload: StudentRefundRequestPayload) => sessionService.requestStudentRefund(payload),
    onSuccess: (_, variables) => {
      toast.success("Đã gửi yêu cầu hoàn tiền", {
        description: "Edufy sẽ xử lý và cập nhật kết quả trong thời gian sớm nhất.",
      })
      reset(defaultRefundFormValues)
      setHasPrefilledAccount(false)
      void queryClient.invalidateQueries({ queryKey: ["student-sessions"] })
      void queryClient.invalidateQueries({ queryKey: ["student-session-detail", variables.sessionId] })
      void queryClient.invalidateQueries({ queryKey: ["student-sessions"] })
      router.push("/sessions")
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Không thể gửi yêu cầu hoàn tiền. Vui lòng thử lại."
      toast.error("Gửi yêu cầu thất bại", {
        description: message,
      })
    },
  })

  const isBankDirectoryReady = sortedBanks.length > 0 && !isBankListLoading && !isBankListError
  const bankSelectDisabled = createRefundMutation.isPending || isBankListLoading || sortedBanks.length === 0
  const isSubmitDisabled =
    createRefundMutation.isPending || !isBankDirectoryReady || isSessionsLoading || isSessionsError

  const handleRefundSubmit = (values: RefundFormValues) => {
    const selectedBank = banks.find((bank) => bank.acqId === values.bankCode)
    if (!selectedBank) {
      toast.error("Vui lòng chọn ngân hàng VietQR hợp lệ.")
      return
    }
    createRefundMutation.mutate({
      sessionId: values.sessionId,
      bankName: selectedBank.name,
      accountName: values.accountName,
      accountNumber: values.accountNumber,
      reason: values.reason,
      acqId: selectedBank.acqId,
      shortName: selectedBank.shortName,
      logo: selectedBank.logo,
    })
  }

  if (!isAuthenticated) {
    return (
      <div className="mt-12 rounded-[28px] border border-white/50 bg-white/90 p-10 text-center shadow-[0_32px_72px_-32px_rgba(15,23,42,0.18)]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-orange-100 text-orange-500">
          <GraduationCap className="h-8 w-8" />
        </div>
        <h2 className="mt-6 text-2xl font-semibold text-slate-900">Bạn cần đăng nhập để tạo yêu cầu hoàn tiền</h2>
        <p className="mt-3 text-sm text-slate-600">
          Hãy đăng nhập bằng tài khoản học viên để hệ thống hiển thị các buổi học đủ điều kiện hoàn học phí.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Link href="/">Đăng nhập ngay</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
            onClick={() => router.push("/tutor")}
          >
            Khám phá gia sư
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-[32px] border border-white/40 bg-white/95 shadow-[0_40px_80px_-32px_rgba(15,23,42,0.28)]">
      <div
        className="pointer-events-none absolute inset-x-0 -top-36 h-48 bg-gradient-to-b from-orange-100/80 via-transparent to-transparent blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-[1] p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-orange-500">
              <Sparkles className="h-3 w-3" />
              Trung tâm hoàn tiền
            </p>
            <h2 className="mt-4 text-3xl font-black text-slate-900">Tạo yêu cầu hoàn học phí</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
              Chọn buổi học đã hủy và cung cấp thông tin tài khoản nhận tiền để đội ngũ Edufy xử lý hoàn học phí trong 1–3 ngày làm việc.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-center gap-2 text-slate-500 hover:text-slate-700 lg:w-auto"
            onClick={() => router.push("/sessions")}
            disabled={createRefundMutation.isPending}
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại buổi học
          </Button>
        </div>

        {isSessionsError ? (
          <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 px-6 py-5 text-center text-sm text-rose-600">
            <AlertCircle className="h-5 w-5" />
            <p>{
              sessionsError instanceof Error
                ? sessionsError.message
                : "Không thể tải danh sách buổi học đã hủy."
            }</p>
            <Button
              type="button"
              variant="ghost"
              className="mt-1 gap-2 text-rose-600 hover:text-rose-700"
              onClick={() => refetchCancelledSessions()}
              disabled={isSessionsLoading}
            >
              <RefreshCcw className="h-4 w-4" />
              Thử tải lại
            </Button>
          </div>
        ) : (
          <form className="mt-8 space-y-7" onSubmit={handleSubmit(handleRefundSubmit)}>
            <div className="space-y-2">
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
                  <div className="space-y-1">
                    <Label htmlFor="session-search">Tìm buổi học cần hoàn</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/50" />
                      <Input
                        id="session-search"
                        placeholder="Nhập tên buổi học"
                        value={sessionFilters.keyword}
                        onChange={(event) => {
                          setSessionFilters((prev) => ({ ...prev, keyword: event.target.value }))
                          setSessionPage(1)
                        }}
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="session-status-filter">Trạng thái</Label>
                    <FilterSelect
                      id="session-status-filter"
                      value={sessionFilters.status}
                      options={SESSION_FILTER_OPTIONS}
                      onChange={(value) => {
                        setSessionFilters((prev) => ({ ...prev, status: value as "all" | SessionStatus }))
                        setSessionPage(1)
                      }}
                      placeholder="Tất cả trạng thái"
                      icon={<Filter className="h-4 w-4 text-primary" />}
                    />
                  </div>
                </div>

                <Controller
                  control={control}
                  name="sessionId"
                  render={({ field }) => (
                    <SessionDropdown
                      field={field}
                      sessions={cancelledSessions}
                      isLoading={isSessionsLoading}
                      disabled={isSessionsLoading || cancelledSessions.length === 0 || createRefundMutation.isPending}
                      error={errors.sessionId?.message}
                    />
                  )}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <span>Trang {sessionPage} / {sessionTotalPages}</span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSessionPage((prev) => Math.max(1, prev - 1))}
                      disabled={sessionPage === 1 || isSessionsLoading}
                    >
                      Trước
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSessionPage((prev) => Math.min(sessionTotalPages, prev + 1))}
                      disabled={sessionPage >= sessionTotalPages || isSessionsLoading}
                    >
                      Tiếp
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {selectedSession && (
              <div className="rounded-2xl border border-orange-200/70 bg-gradient-to-r from-orange-50 via-white to-orange-50 px-6 py-5 text-sm text-slate-700 shadow-sm">
                <div className="flex items-center gap-3">
                  <CalendarClock className="h-5 w-5 text-orange-500" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-orange-500/80">Buổi học đã chọn</p>
                    <p className="font-semibold text-slate-900">{selectedSession.name}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-3 sm:col-span-2">
                <Label htmlFor="bankCode">Ngân hàng nhận hoàn tiền</Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="text"
                    value={bankKeyword}
                    onChange={(event) => setBankKeyword(event.target.value)}
                    disabled={bankSelectDisabled}
                    placeholder="Tìm nhanh theo tên hoặc mã ngân hàng"
                    className="h-11 rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-700 shadow-inner focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <Controller
                  control={control}
                  name="bankCode"
                  render={({ field }) => (
                    <FilterSelect
                      id="bankCode"
                      value={field.value ?? ""}
                      onChange={(value) => field.onChange(value)}
                      options={bankFilterOptions}
                      placeholder="Chọn ngân hàng hỗ trợ VietQR"
                      disabled={bankSelectDisabled}
                      isLoading={isBankListLoading}
                      emptyText={bankKeyword.trim().length > 0 ? `Không tìm thấy ngân hàng khớp từ khóa “${bankKeyword.trim()}”.` : "Không có ngân hàng phù hợp."}
                      errorText={isBankListError ? "Không thể tải danh sách ngân hàng." : undefined}
                      icon={<Wallet className="h-4 w-4 text-primary" />}
                    />
                  )}
                />
                {selectedBank ? (
                  <div className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                    {selectedBank.logo ? (
                      <img
                        src={selectedBank.logo}
                        alt={selectedBank.shortName ?? selectedBank.name}
                        className="h-10 w-10 rounded-full object-contain"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-semibold uppercase text-slate-500 shadow-inner">
                        {getBankInitial(selectedBank)}
                      </span>
                    )}
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-900">{selectedBank.shortName ?? selectedBank.name}</span>
                      {selectedBank.shortName && selectedBank.shortName !== selectedBank.name ? (
                        <span className="text-xs text-slate-500">{selectedBank.name}</span>
                      ) : null}
                      {studentBankAccount?.bankBin === selectedBank.acqId ? (
                        <span className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
                          <ShieldCheck className="h-3.5 w-3.5" /> Khớp với tài khoản đã lưu
                        </span>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {studentBankAccount && hasPrefilledAccount ? (
                  <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                    Đã tự động điền thông tin tài khoản {studentBankAccount.bankName}. Bạn có thể chỉnh sửa nếu cần.
                  </p>
                ) : isStudentBankAccountLoading ? (
                  <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    Đang tải tài khoản ngân hàng đã lưu…
                  </p>
                ) : isStudentBankAccountError ? (
                  <p className="mt-2 flex items-center gap-2 text-xs text-rose-500">
                    <AlertCircle className="h-4 w-4" />
                    Không thể tải tài khoản ngân hàng đã lưu.
                    <button
                      type="button"
                      onClick={() => void refetchStudentBankAccount()}
                      disabled={isStudentBankAccountLoading}
                      className="font-semibold text-rose-600 underline-offset-2 hover:underline"
                    >
                      Thử lại
                    </button>
                  </p>
                ) : null}
                {errors.bankCode ? (
                  <p className="text-xs text-rose-500">{errors.bankCode.message}</p>
                ) : null}
                {isBankListError ? (
                  <p className="text-xs text-rose-500">
                    Không thể tải danh sách ngân hàng.{" "}
                    <button
                      type="button"
                      className="font-semibold underline underline-offset-2"
                      onClick={() => void refetchBanks()}
                      disabled={isBankListLoading}
                    >
                      Thử lại
                    </button>
                  </p>
                ) : filteredBanks.length === 0 && bankKeyword.trim().length > 0 ? (
                  <p className="text-xs text-amber-600">
                    Không tìm thấy ngân hàng khớp từ khóa "{bankKeyword.trim()}". Vui lòng thử lại với cách viết khác.
                  </p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Danh sách cập nhật {sortedBanks.length} ngân hàng VietQR, giúp kế toán chuyển khoản chính xác.
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="accountName">Tên chủ tài khoản</Label>
                <Input
                  id="accountName"
                  placeholder="Ví dụ: Nguyễn Văn A"
                  {...register("accountName")}
                  disabled={createRefundMutation.isPending}
                  aria-invalid={Boolean(errors.accountName)}
                />
                {errors.accountName ? (
                  <p className="text-xs text-rose-500">{errors.accountName.message}</p>
                ) : null}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="accountNumber">Số tài khoản</Label>
                <Input
                  id="accountNumber"
                  placeholder="Ví dụ: 0123456789"
                  {...register("accountNumber")}
                  inputMode="numeric"
                  disabled={createRefundMutation.isPending}
                  aria-invalid={Boolean(errors.accountNumber)}
                />
                {errors.accountNumber ? (
                  <p className="text-xs text-rose-500">{errors.accountNumber.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Lý do hoàn tiền</Label>
              <textarea
                id="reason"
                placeholder="Ví dụ: Hoàn tiền do giao dịch thất bại"
                {...register("reason")}
                rows={4}
                disabled={createRefundMutation.isPending}
                aria-invalid={Boolean(errors.reason)}
                className="min-h-[140px] w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400"
              />
              {errors.reason ? (
                <p className="text-xs text-rose-500">{errors.reason.message}</p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-white via-orange-50 to-white px-6 py-5 text-sm text-slate-600 shadow-sm">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <p className="font-semibold text-slate-900">Bảo mật thông tin</p>
                </div>
                <p className="text-sm text-slate-600">
                  Edufy chỉ sử dụng thông tin tài khoản để xử lý hoàn học phí và sẽ xóa dữ liệu sau khi giao dịch hoàn tất.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                className="justify-center gap-2 text-slate-500 hover:text-slate-700"
                onClick={() => reset(defaultRefundFormValues)}
                disabled={createRefundMutation.isPending}
              >
                Tôi sẽ nhập sau
              </Button>
              <Button
                type="submit"
                className="gap-2 rounded-2xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-[0_12px_40px_-18px_rgba(249,115,22,0.8)] hover:bg-primary/90"
                disabled={isSubmitDisabled}
              >
                {createRefundMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang gửi…
                  </>
                ) : !isBankDirectoryReady ? (
                  <>Đang tải danh sách ngân hàng…</>
                ) : isSessionsLoading ? (
                  <>Đang tải buổi học đủ điều kiện…</>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    Gửi yêu cầu hoàn tiền
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

const SessionDropdown = ({ field, sessions, disabled, error, isLoading }: SessionDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const { name, value, onChange, onBlur, ref } = field
  const currentValue = value ?? ""

  const selectedSession = sessions.find((session) => session.id === currentValue) ?? null

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        onBlur()
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen, onBlur])

  useEffect(() => {
    if (disabled) {
      setIsOpen(false)
    }
  }, [disabled])

  const handleSelect = (sessionId: string) => {
    onChange(sessionId)
    setIsOpen(false)
    onBlur()
  }

  const handleToggle = () => {
    if (disabled || sessions.length === 0) {
      return
    }
    setIsOpen((previous) => !previous)
  }

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name={name} value={currentValue} ref={ref} />
      <button
        type="button"
        onClick={handleToggle}
        onBlur={(event) => {
          const nextFocused = event.relatedTarget as Node | null
          if (!nextFocused || !event.currentTarget.contains(nextFocused)) {
            onBlur()
          }
        }}
        className={`flex w-full items-center justify-between gap-3 rounded-2xl border bg-white/90 px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${error
            ? "border-rose-300 focus:ring-rose-200"
            : "border-slate-200 hover:border-primary/40 focus:border-primary"
          }`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={Boolean(error)}
      >
        <span className="truncate">
          {selectedSession ? selectedSession.name : "Chọn buổi học đã hủy…"}
        </span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>
      {isOpen ? (
        <div
          className="absolute left-0 top-full z-30 mt-2 w-full overflow-hidden rounded-2xl border border-orange-200/70 bg-white/95 shadow-[0_32px_64px_-24px_rgba(15,23,42,0.25)] backdrop-blur"
          role="listbox"
          aria-label="Buổi học đã hủy"
        >
          <div className="max-h-64 overflow-y-auto p-2">
            {isLoading ? (
              <p className="px-3 py-2 text-center text-xs text-slate-500">Đang tải danh sách...</p>
            ) : sessions.length === 0 ? (
              <p className="px-3 py-2 text-center text-xs text-slate-500">Không có buổi học cần hoàn.</p>
            ) : (
              sessions.map((session) => {
                const isActive = currentValue === session.id
                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => handleSelect(session.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${isActive ? "bg-primary/10 text-primary" : "hover:bg-primary/5"
                      }`}
                    role="option"
                    aria-selected={isActive}
                  >
                    <span className="truncate">{session.name}</span>
                    {isActive ? <Check className="h-4 w-4" /> : null}
                  </button>
                )
              })
            )}
          </div>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-xs text-rose-500">{error}</p> : null}
    </div>
  )
}

const RefundTipsPanel = () => (
  <div className="space-y-6 rounded-[32px] border border-white/40 bg-white/90 p-10 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.22)]">
    <div className="space-y-2">
      <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
        <Sparkles className="h-3.5 w-3.5" />
        Hướng dẫn nhanh
      </p>
      <h2 className="text-2xl font-semibold text-slate-900">3 bước để nhận hoàn học phí nhanh chóng</h2>
      <p className="text-sm text-slate-600">
        Điền thông tin chính xác để bộ phận tài chính của Edufy xử lý hoàn học phí trong 1–3 ngày làm việc.
      </p>
    </div>
    <div className="space-y-4 text-sm text-slate-600">
      <div className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CalendarClock className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">Bước 1: Chọn buổi học cần hoàn</p>
          <p className="text-sm text-slate-600">
            Chỉ những buổi học đã hủy và đủ điều kiện hoàn học phí mới xuất hiện trong danh sách.
          </p>
        </div>
      </div>
      <div className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Wallet className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">Bước 2: Nhập thông tin tài khoản nhận tiền</p>
          <p className="text-sm text-slate-600">
            Sử dụng tài khoản ngân hàng chính chủ để đảm bảo giao dịch được xử lý suôn sẻ.
          </p>
        </div>
      </div>
      <div className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">Bước 3: Gửi yêu cầu</p>
          <p className="text-sm text-slate-600">
            Hệ thống sẽ gửi thông báo ngay khi yêu cầu được duyệt. Bạn có thể theo dõi tiến trình tại mục "Buổi học của tôi".
          </p>
        </div>
      </div>
    </div>
  </div>
)

const CreateRefundPage = () => {
  return (
    <>
      <Header />
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-24 pt-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.2),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.28),transparent_65%)]" />
          <div className="relative z-[1]">
            <div className="container mx-auto px-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-2">
                  <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary shadow-sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Hoàn học phí
                  </p>
                  <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Trung tâm hỗ trợ hoàn tiền Edufy</h1>
                  <p className="max-w-2xl text-sm text-slate-600">
                    Chúng tôi luôn đồng hành cùng học viên trong mọi tình huống. Gửi yêu cầu hoàn học phí ngay khi buổi học bị hủy để nhận hỗ trợ nhanh chóng.
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
                  asChild
                >
                  <Link href="/sessions">
                    <CalendarClock className="h-4 w-4" />
                    Xem buổi học của tôi
                  </Link>
                </Button>
              </div>

              <div className="mt-12 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
                <RefundFormCard />
                <RefundTipsPanel />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default CreateRefundPage
