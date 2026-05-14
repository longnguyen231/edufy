"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  ChevronDown,
  Clock3,
  GraduationCap,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
  XCircle,
  X,
} from "lucide-react"

import Footer from "@/src/component/Footer"
import Header from "@/src/component/Header"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import { getSessionStatusBadgeClass, getSessionStatusLabel } from "@/src/constant/session"
import { useAuth } from "@/src/hook/useAuth"
import { useChat } from "@/src/hook/useChat"
import bankService from "@/src/service/bank"
import sessionService, { type StudentRefundRequestPayload } from "@/src/service/session"
import type { BankInfo, StudentBankAccount } from "@/src/type/bank"
import type { SessionStatus, StudentSessionDetail } from "@/src/type/session"
import { formatSessionDate, formatSessionHour, formatSessionPrice } from "@/src/util/session"
import { toast } from "sonner"
import SessionFeedbackSection from "./SessionFeedbackSection"

const genderToLabel = (value: number | null | undefined) => {
  if (value === 1) {
    return "Nam"
  }
  if (value === 2) {
    return "Nữ"
  }
  if (value === 3) {
    return "Khác"
  }
  return "Chưa cập nhật"
}

const ACCOUNT_NAME_PATTERN = /^[\p{L} .'-]+$/u

const refundFormSchema = z.object({
  bankCode: z.string().trim().min(1, "Vui lòng chọn ngân hàng nhận tiền."),
  accountName: z
    .string()
    .trim()
    .min(1, "Tên chủ tài khoản không được để trống")
    .min(2, "Tên chủ tài khoản phải từ 2 đến 100 ký tự")
    .max(100, "Tên chủ tài khoản phải từ 2 đến 100 ký tự")
    .regex(ACCOUNT_NAME_PATTERN, "Tên chủ tài khoản chỉ được chứa chữ, khoảng trắng và các ký tự . ' -"),
  accountNumber: z
    .string()
    .trim()
    .min(1, "Số tài khoản không được để trống")
    .regex(/^[0-9]{6,20}$/u, "Số tài khoản chỉ được chứa số và dài từ 6 đến 20 ký tự"),
  reason: z.string().trim().min(10, "Lý do hoàn tiền cần ít nhất 10 ký tự."),
})

type RefundFormValues = z.infer<typeof refundFormSchema>

const MS_PER_HOUR = 60 * 60 * 1000

const parseSessionDateTime = (dateStr?: string | null, timeStr?: string | null) => {
  if (!dateStr) {
    return null
  }
  const parsedDate = new Date(dateStr)
  if (Number.isNaN(parsedDate.getTime())) {
    return null
  }
  if (!timeStr) {
    return new Date(parsedDate)
  }
  const [hourPart = "0", minutePart = "0"] = timeStr.split(":")
  const hours = Number(hourPart)
  const minutes = Number(minutePart)
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return new Date(parsedDate)
  }
  const result = new Date(parsedDate)
  result.setHours(hours, minutes, 0, 0)
  return result
}

const defaultRefundFormValues: RefundFormValues = {
  bankCode: "",
  accountName: "",
  accountNumber: "",
  reason: "",
}

const StudentSessionDetailPage = () => {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const sessionId = params?.id ?? ""
  const { isAuthenticated } = useAuth()
  const { openConversation } = useChat()
  const queryClient = useQueryClient()
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false)
  const refundForm = useForm<RefundFormValues>({
    resolver: zodResolver(refundFormSchema),
    defaultValues: defaultRefundFormValues,
  })
  const {
    register: refundRegister,
    handleSubmit: handleRefundFormSubmit,
    formState: refundFormState,
    setValue: setRefundValue,
    watch: watchRefundField,
  } = refundForm
  const bankCodeRegistration = refundRegister("bankCode")
  const [hasPrefilledBankAccount, setHasPrefilledBankAccount] = useState(false)

  const {
    data: banks = [],
    isLoading: isBankListLoading,
    isError: isBankListError,
    refetch: refetchBanks,
  } = useQuery<BankInfo[]>({
    queryKey: ["bank-directory"],
    queryFn: () => bankService.getBanks(),
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 60,
  })

  const {
    data: studentBankAccount,
    isLoading: isStudentBankAccountLoading,
    isError: isStudentBankAccountError,
    refetch: refetchStudentBankAccount,
  } = useQuery<StudentBankAccount | null>({
    queryKey: ["student-bank-account"],
    queryFn: () => bankService.getStudentBankAccount(),
    enabled: isCancelDialogOpen && isAuthenticated,
    staleTime: 5 * 60 * 1000,
  })

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<StudentSessionDetail>({
    queryKey: ["student-session-detail", sessionId],
    queryFn: () => sessionService.getStudentSessionDetail(sessionId),
    enabled: Boolean(sessionId) && isAuthenticated,
    staleTime: 60 * 1000,
  })

  const cancelSessionMutation = useMutation({
    mutationFn: (payload: StudentRefundRequestPayload) =>
      sessionService.requestStudentRefund(payload),
    onSuccess: () => {
      toast.success("Đã gửi yêu cầu hoàn tiền", {
        description: "Edufy sẽ xử lý và cập nhật trạng thái buổi học trong thời gian sớm nhất.",
      })
      refundForm.reset(defaultRefundFormValues)
      setIsCancelDialogOpen(false)
      void queryClient.invalidateQueries({ queryKey: ["student-sessions"] })
      void queryClient.invalidateQueries({ queryKey: ["student-session-detail", sessionId] })
      router.push("/sessions")
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Không thể gửi yêu cầu hoàn tiền. Vui lòng thử lại."
      toast.error("Gửi yêu cầu hoàn tiền thất bại", { description: message })
    },
  })

  const openRefundDialog = () => {
    refundForm.reset(defaultRefundFormValues)
    setHasPrefilledBankAccount(false)
    setIsCancelDialogOpen(true)
    if (!isBankListLoading && banks.length === 0) {
      void refetchBanks()
    }
    if (isAuthenticated) {
      void refetchStudentBankAccount()
    }
  }

  const closeRefundDialog = () => {
    if (cancelSessionMutation.isPending) {
      return
    }
    setIsCancelDialogOpen(false)
  }

  const handleRefundSubmit = (values: RefundFormValues) => {
    if (!sessionId) {
      toast.error("Không xác định được buổi học để hoàn tiền.")
      return
    }
    const selectedBank = banks.find((bank) => bank.acqId === values.bankCode)
    if (!selectedBank) {
      toast.error("Vui lòng chọn ngân hàng từ danh sách VietQR.")
      return
    }
    cancelSessionMutation.mutate({
      sessionId,
      bankName: selectedBank.name,
      accountName: values.accountName,
      accountNumber: values.accountNumber,
      reason: values.reason,
      acqId: selectedBank.acqId,
      shortName: selectedBank.shortName,
      logo: selectedBank.logo,
    })
  }

  const tutor = data?.tutor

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

  const isBankDirectoryReady = sortedBanks.length > 0 && !isBankListLoading && !isBankListError
  const bankSelectDisabled = cancelSessionMutation.isPending || isBankListLoading || sortedBanks.length === 0
  const isRefundSubmitDisabled = cancelSessionMutation.isPending || !isBankDirectoryReady
  const selectedBankCode = watchRefundField("bankCode")
  const selectedBank = useMemo(() => {
    if (!selectedBankCode) {
      return null
    }
    return sortedBanks.find((bank) => bank.acqId === selectedBankCode) ?? null
  }, [sortedBanks, selectedBankCode])
  const [isBankDropdownOpen, setBankDropdownOpen] = useState(false)
  const [bankSearchKeyword, setBankSearchKeyword] = useState("")
  const bankDropdownRef = useRef<HTMLDivElement | null>(null)

  const filteredBanks = useMemo(() => {
    if (sortedBanks.length === 0) {
      return []
    }
    const keyword = bankSearchKeyword.trim().toLowerCase()
    if (keyword.length === 0) {
      return sortedBanks
    }
    const normalizeText = (value: string) =>
      value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]/g, "")
    const normalizedKeyword = normalizeText(keyword)
    if (normalizedKeyword.length === 0) {
      return sortedBanks
    }
    return sortedBanks.filter((bank) => {
      const combined = `${bank.shortName ?? ""} ${bank.name}`.trim()
      const normalizedCombined = normalizeText(combined)
      return normalizedCombined.includes(normalizedKeyword)
    })
  }, [sortedBanks, bankSearchKeyword])

  useEffect(() => {
    if (!isCancelDialogOpen || hasPrefilledBankAccount || !studentBankAccount) {
      return
    }
    setRefundValue("accountName", studentBankAccount.accountName ?? "")
    setRefundValue("accountNumber", studentBankAccount.accountNumber ?? "")
    if (studentBankAccount.bankBin) {
      setRefundValue("bankCode", studentBankAccount.bankBin)
    }
    setHasPrefilledBankAccount(true)
  }, [isCancelDialogOpen, hasPrefilledBankAccount, studentBankAccount, setRefundValue])

  const getBankInitial = (bank: BankInfo) => {
    const label = (bank.shortName || bank.name || "").trim()
    return label ? label.charAt(0) : "?"
  }

  useEffect(() => {
    if (!isBankDropdownOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(event.target as Node)) {
        setBankDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isBankDropdownOpen])

  useEffect(() => {
    if (bankSelectDisabled) {
      setBankDropdownOpen(false)
    }
  }, [bankSelectDisabled])

  useEffect(() => {
    if (!isBankDropdownOpen) {
      setBankSearchKeyword("")
    }
  }, [isBankDropdownOpen])

  const handleSelectBank = (bank: BankInfo) => {
    setRefundValue("bankCode", bank.acqId, { shouldValidate: true })
    setBankDropdownOpen(false)
    setBankSearchKeyword("")
  }

  const handleToggleBankDropdown = () => {
    if (bankSelectDisabled) {
      return
    }
    setBankDropdownOpen((previous) => !previous)
  }

  const tutorDisplayName = useMemo(() => {
    if (!tutor) {
      return "Gia sư Edufy"
    }
    const segments = [tutor.firstName, tutor.lastName]
      .map((part) => (typeof part === "string" ? part.trim() : ""))
      .filter((part) => part.length > 0)
    if (segments.length > 0) {
      return segments.join(" ")
    }
    return tutor.username
  }, [tutor])

  const handleChatWithTutor = () => {
    if (!tutor || !isAuthenticated) {
      return
    }
    openConversation({
      username: tutor.username,
      displayName: tutorDisplayName,
      avatar: tutor.avatar,
    })
  }

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-white/85 p-10 text-center">
          <h2 className="text-xl font-semibold text-slate-900">Bạn cần đăng nhập để xem chi tiết buổi học</h2>
          <p className="mt-3 text-sm text-slate-600">
            Vui lòng đăng nhập bằng tài khoản học viên để hệ thống hiển thị thông tin buổi học.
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

    if (isLoading) {
      return (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-3xl border border-orange-100 bg-white/90 p-10">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-600">Đang tải thông tin chi tiết buổi học…</p>
        </div>
      )
    }

    if (isError) {
      const message = error instanceof Error ? error.message : "Không thể tải chi tiết buổi học."
      return (
        <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-10 text-center text-rose-700">
          <h2 className="text-xl font-semibold">Đã xảy ra lỗi</h2>
          <p className="mt-2 text-sm">{message}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-6 gap-2 border-rose-300 text-rose-600 hover:border-rose-400 hover:bg-rose-100"
            onClick={() => refetch()}
          >
            Thử tải lại
          </Button>
        </div>
      )
    }

    if (!data) {
      return (
        <div className="rounded-3xl border border-orange-100 bg-white/90 p-10 text-center">
          <h2 className="text-xl font-semibold text-slate-900">Không tìm thấy buổi học</h2>
          <p className="mt-2 text-sm text-slate-600">
            Có thể đường dẫn không còn hiệu lực hoặc bạn không có quyền truy cập buổi học này.
          </p>
        </div>
      )
    }

    const now = new Date()
    const startDateTime = parseSessionDateTime(data.date, data.startHour)
    const endDateTime = parseSessionDateTime(data.date, data.endHour ?? data.startHour)
    const studentNotices: Array<{ label: string; message: string }> = []

    if (startDateTime && now < startDateTime) {
      const diff = startDateTime.getTime() - now.getTime()
      if (diff >= 24 * MS_PER_HOUR) {
        studentNotices.push({
          label: "Buổi học chưa kết thúc",
          message: "Bạn có thể huỷ/yêu cầu hoàn tiền trước giờ học 24 giờ (nếu đủ điều kiện).",
        })
      } else {
        studentNotices.push({
          label: "Trong vòng 24 giờ trước giờ học",
          message: "Bạn không thể huỷ/yêu cầu hoàn tiền trong vòng 24 giờ trước khi buổi học bắt đầu.",
        })
      }
    }

    if (endDateTime && now >= endDateTime) {
      const diffAfter = now.getTime() - endDateTime.getTime()
      if (diffAfter < 24 * MS_PER_HOUR) {
        studentNotices.push({
          label: "Buổi học đã kết thúc",
          message: "Buổi học đã kết thúc. Gia sư có tối đa 24 giờ để đánh dấu hoàn tất và tải bằng chứng. Bạn có thể yêu cầu hoàn tiền sau khi hết 24 giờ nếu buổi học chưa được hoàn tất.",
        })
      } else if (data.status !== "COMPLETED") {
        studentNotices.push({
          label: "Quá 24 giờ sau khi kết thúc",
          message: "Đã quá 24 giờ kể từ khi buổi học kết thúc nhưng chưa được hoàn tất. Bạn có thể tạo yêu cầu hoàn tiền ngay bây giờ.",
        })
      }
    }

    if (data.status === "PENDING" && endDateTime && now >= endDateTime) {
      studentNotices.push({
        label: "Buổi học PENDING và đã là quá khứ",
        message: "Buổi học đã kết thúc nhưng chưa được gia sư xác nhận. Hệ thống sẽ tự xử lý trạng thái vào 00:00 (giờ Việt Nam). Sau đó bạn có thể thực hiện các thao tác theo trạng thái mới.",
      })
    }

    if (data.status === "CANCELLED_BY_TUTOR") {
      studentNotices.push({
        label: "Gia sư đã huỷ buổi học",
        message: "Nếu buổi học bị gia sư huỷ, hệ thống sẽ tự động tạo yêu cầu hoàn tiền (nếu bạn đã thanh toán). Bạn không cần tạo đơn thủ công.",
      })
    }

    const disallowedRefundStatuses: Array<SessionStatus> = [
      "COMPLETED",
      "CANCELLED",
    ]
    const isRefundRequestAllowed =
      data.status != null && !disallowedRefundStatuses.includes(data.status as SessionStatus)
    const isCancelling = cancelSessionMutation.isPending
    const isCancelledByStudent = data.status === "CANCELLED_BY_STUDENT"
    const canShowFeedbackSection = data.status === "COMPLETED"
    const isCancelledByTutor = data.status === "CANCELLED_BY_TUTOR"
    const isCancelledFinal = data.status === "CANCELLED"
    const cancelButtonLabel = isCancelledFinal || isCancelledByTutor
      ? "Làm đơn hoàn tiền"
      : isCancelledByStudent
        ? "Đang chờ xử lý"
        : "Hủy buổi học"
    const cancelButtonLoadingLabel = isCancelledFinal || isCancelledByTutor
      ? "Đang gửi..."
      : isCancelledByStudent
        ? "Đang cập nhật..."
        : "Đang hủy..."
    const canNavigateToTutorProfile = !data.status && Boolean(data.tutor?.id)

    return (
      <div className="space-y-8">
        {studentNotices.length > 0 ? (
          <div className="rounded-3xl border border-slate-100 bg-white/95 p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 text-orange-500">
                <Info className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.4em] text-orange-400">Lưu ý quan trọng</p>
                <h3 className="text-base font-semibold text-slate-900">Theo dõi trạng thái buổi học để hành động đúng hạn</h3>
              </div>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              {studentNotices.map((notice) => (
                <div key={notice.label} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{notice.label}</p>
                  <p className="mt-1 text-sm text-slate-700">{notice.message}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/90 p-10 shadow-[0_32px_64px_-32px_rgba(247,148,29,0.35)] backdrop-blur-xl">
            <div className="absolute inset-x-16 -top-24 h-48 rounded-full bg-white/70 blur-3xl" aria-hidden="true" />
            <div className="relative z-[1] space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-orange-500">
                    <Sparkles className="h-3 w-3" />
                    Edufy Session
                  </p>
                  <h1 className="mt-4 text-3xl font-black text-slate-900 sm:text-4xl">{data.name}</h1>
                </div>
                <div className="flex flex-col items-end gap-3 sm:flex-row sm:items-center">
                  <span
                    className={`rounded-full px-4 py-1 text-xs font-semibold ${getSessionStatusBadgeClass(data.status)}`}
                  >
                    {getSessionStatusLabel(data.status)}
                  </span>
                  {isRefundRequestAllowed ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2 border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      disabled={isCancelling || isCancelledByStudent}
                      onClick={() => {
                        if (isCancelledByStudent) {
                          return
                        }
                        openRefundDialog()
                      }}
                    >
                      {isCancelling ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      {isCancelling ? cancelButtonLoadingLabel : cancelButtonLabel}
                    </Button>
                  ) : null}
                  {canNavigateToTutorProfile && data.tutor?.id ? (
                    <Button asChild className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                      <Link href={`/tutor/${data.tutor.id}`}>
                        <Sparkles className="h-4 w-4" />
                        Đặt ngay
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-3xl border border-orange-100 bg-orange-50/60 p-5">
                  <div className="flex items-center gap-3">
                    <CalendarClock className="h-6 w-6 text-orange-500" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-orange-500">Ngày học</p>
                      <p className="text-base font-semibold text-slate-900">{formatSessionDate(data.date)}</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-inner">
                  <div className="flex items-center gap-3">
                    <Clock3 className="h-6 w-6 text-slate-600" />
                    <div className="text-base font-semibold text-slate-900">
                      {formatSessionHour(data.startHour)}
                      <span className="mx-2 text-sm text-slate-400">→</span>
                      {formatSessionHour(data.endHour)}
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Giờ Việt Nam (GMT+7)</p>
                </div>
                <div className="rounded-3xl border border-emerald-200 bg-emerald-50/80 p-5 shadow-inner">
                  <div className="flex items-center gap-3">
                    <Wallet className="h-6 w-6 text-emerald-600" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-emerald-600">Học phí</p>
                      <p className="text-lg font-bold text-emerald-700">{formatSessionPrice(data.price)}</p>
                    </div>
                  </div>
                  {data.transactionCode ? (
                    <div className="mt-4 flex items-start gap-3 rounded-2xl bg-white/80 px-4 py-3 text-sm text-emerald-700">
                      <Receipt className="mt-0.5 h-4 w-4" />
                      <div>
                        <p className="font-semibold">Mã giao dịch</p>
                        <p>{data.transactionCode}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-inner">
                  <div className="flex items-center gap-3">
                    <GraduationCap className="h-6 w-6 text-primary" />
                    <div>
                      <p className="text-xs uppercase tracking-wide text-primary">Môn học</p>
                      <p className="text-base font-semibold text-slate-900">{data.subjectName}</p>
                    </div>
                  </div>
                  {data.bankName ? (
                    <div className="mt-4 flex items-start gap-3 rounded-2xl bg-primary/5 px-4 py-3 text-sm text-primary">
                      <Building2 className="mt-0.5 h-4 w-4" />
                      <div>
                        <p className="font-semibold">Ngân hàng thanh toán</p>
                        <p>{data.bankName}</p>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  Ghi chú cho học viên
                </h2>
                <ul className="mt-4 space-y-3 text-sm text-slate-600">
                  <li>Kiểm tra đường truyền và tài liệu trước ít nhất 15 phút để đảm bảo buổi học diễn ra suôn sẻ.</li>
                  <li>Trong trường hợp cần thay đổi lịch, hãy thông báo sớm cho gia sư để được hỗ trợ kịp thời.</li>
                  <li>Mọi thông tin giao dịch được bảo mật theo chính sách bảo vệ học viên của Edufy.</li>
                </ul>
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-3xl border border-white/60 bg-white/90 p-8 shadow-[0_24px_48px_-28px_rgba(17,24,39,0.25)] backdrop-blur-xl">
              <h2 className="text-lg font-semibold text-slate-900">Gia sư phụ trách</h2>
              <p className="mt-2 text-sm text-slate-500">Kết nối trực tiếp với gia sư để trao đổi thêm về buổi học.</p>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
                    {tutorDisplayName.charAt(0)}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-slate-900">{tutorDisplayName}</p>
                    <p className="text-sm text-slate-500">{tutor?.username}</p>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-slate-600">
                  <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                    <UserRound className="h-4 w-4 text-slate-500" />
                    <span>Giới tính: {genderToLabel(tutor?.gender ?? null)}</span>
                  </div>
                  {tutor?.phoneNumber ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                      <Phone className="h-4 w-4 text-slate-500" />
                      <a href={`tel:${tutor.phoneNumber}`} className="text-sm font-medium text-slate-700 hover:text-primary">
                        {tutor.phoneNumber}
                      </a>
                    </div>
                  ) : null}
                  {tutor?.email ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                      <MessageCircle className="h-4 w-4 text-slate-500" />
                      <a href={`mailto:${tutor.email}`} className="text-sm font-medium text-slate-700 hover:text-primary">
                        {tutor.email}
                      </a>
                    </div>
                  ) : null}
                  {tutor?.address ? (
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                      <MapPin className="h-4 w-4 text-slate-500" />
                      <span>{tutor.address}</span>
                    </div>
                  ) : null}
                </div>

                <Button
                  type="button"
                  className="mt-4 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                  onClick={handleChatWithTutor}
                >
                  <MessageCircle className="h-4 w-4" />
                  Nhắn tin với gia sư
                </Button>
              </div>
            </div>

            <div className="rounded-3xl border border-orange-100 bg-white/95 p-6 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">Cần hỗ trợ thêm?</h3>
              <p className="mt-2 text-sm text-slate-600">
                Đội ngũ Edufy luôn sẵn sàng hỗ trợ 24/7 qua hotline <a href="tel:19001234" className="font-semibold text-primary">1900 1234</a> hoặc email
                <a href="mailto:hotro@edufy.vn" className="ml-1 font-semibold text-primary">hotro@edufy.vn</a>.
              </p>
            </div>
          </aside>
        </div>
        {canShowFeedbackSection ? (
          <SessionFeedbackSection tutorId={tutor?.id ?? null} sessionId={sessionId} />
        ) : null}
      </div>
    )
  }

  return (
    <>
      {isCancelDialogOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={closeRefundDialog}
          />
          <div className="relative z-10 mx-4 w-full max-w-3xl overflow-hidden rounded-[32px] border border-white/40 bg-white/95 shadow-[0_40px_80px_-32px_rgba(15,23,42,0.35)]">
            <div
              className="pointer-events-none absolute inset-x-0 -top-40 h-60 bg-gradient-to-b from-orange-100/80 via-transparent to-transparent blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-12 h-52 w-52 rounded-full bg-primary/10 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative z-[1] max-h-[calc(100vh-6rem)] overflow-y-auto p-10">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <p className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-orange-500">
                    <Sparkles className="h-3 w-3" />
                    Trung tâm hoàn tiền
                  </p>
                  <h2 className="mt-4 text-3xl font-black text-slate-900">Yêu cầu hoàn tiền</h2>
                  <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
                    Điền thông tin tài khoản nhận tiền để Edufy hỗ trợ hoàn học phí và cập nhật trạng thái buổi học ngay khi xử lý xong.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeRefundDialog}
                  className="rounded-full border border-slate-200 bg-white/80 p-2 text-slate-400 shadow-sm transition hover:border-slate-300 hover:text-slate-600 disabled:opacity-50"
                  disabled={cancelSessionMutation.isPending}
                >
                  <X className="h-4 w-4 cursor-pointer" />
                </button>
              </div>

              <form
                onSubmit={handleRefundFormSubmit(handleRefundSubmit)}
                className="mt-8 space-y-7"
              >
                {isStudentBankAccountLoading ? (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-500">
                    Đang tải thông tin tài khoản trước đó để điền sẵn cho bạn...
                  </div>
                ) : studentBankAccount && isCancelDialogOpen ? (
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-700">
                    Đã điền sẵn thông tin tài khoản ngân hàng {studentBankAccount.bankName} từ lần lưu gần nhất. Hãy kiểm tra trước khi gửi.
                  </div>
                ) : isStudentBankAccountError ? (
                  <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                    Không thể tải thông tin ngân hàng đã lưu. Bạn vẫn có thể nhập thủ công.
                  </div>
                ) : null}
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="bankCode">Ngân hàng nhận hoàn tiền</Label>
                    <div className="relative" ref={bankDropdownRef}>
                      <input type="hidden" {...bankCodeRegistration} />
                      <button
                        type="button"
                        onClick={handleToggleBankDropdown}
                        disabled={bankSelectDisabled}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border bg-white/90 px-4 py-3 text-left text-sm text-slate-700 shadow-inner transition focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
                          refundFormState.errors.bankCode
                            ? "border-rose-300 focus:ring-rose-200"
                            : "border-slate-200 hover:border-primary/40 focus:border-primary"
                        }`}
                        aria-haspopup="listbox"
                        aria-expanded={isBankDropdownOpen}
                      >
                        {selectedBank ? (
                          <div className="flex flex-1 items-center gap-3">
                            {selectedBank.logo ? (
                              <img
                                src={selectedBank.logo}
                                alt={selectedBank.shortName ?? selectedBank.name}
                                className="h-8 w-8 rounded-full border border-slate-100 object-contain"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-500">
                                {getBankInitial(selectedBank)}
                              </div>
                            )}
                            <div className="flex flex-col text-left">
                              <span className="text-sm font-semibold text-slate-900">
                                {selectedBank.shortName ?? selectedBank.name}
                              </span>
                              <span className="text-xs text-slate-500">{selectedBank.name}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Chọn ngân hàng hỗ trợ VietQR</span>
                        )}
                        {isBankListLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                        ) : (
                          <ChevronDown
                            className={`h-4 w-4 text-slate-400 transition-transform ${isBankDropdownOpen ? "rotate-180" : ""}`}
                          />
                        )}
                      </button>
                      {isBankDropdownOpen ? (
                        <div className="absolute left-0 top-full z-50 mt-2 w-full rounded-2xl border border-orange-200/70 bg-white/95 shadow-[0_32px_64px_-24px_rgba(15,23,42,0.3)]">
                          <div className="border-b border-orange-100 p-2">
                            <div className="relative">
                              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                              <input
                                type="text"
                                value={bankSearchKeyword}
                                onChange={(event) => setBankSearchKeyword(event.target.value)}
                                placeholder="Tìm ngân hàng theo tên hoặc mã"
                                autoFocus
                                className="h-10 w-full rounded-xl border border-slate-200 bg-white/90 pl-9 pr-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                              />
                            </div>
                          </div>
                          <div className="max-h-64 overflow-y-auto p-2">
                            {filteredBanks.length === 0 ? (
                              <p className="px-3 py-2 text-sm text-slate-500">Không tìm thấy ngân hàng phù hợp.</p>
                            ) : (
                              filteredBanks.map((bank) => {
                                const isActive = bank.acqId === selectedBank?.acqId
                                return (
                                  <button
                                    type="button"
                                    key={`${bank.acqId}-${bank.shortName}`}
                                    onClick={() => handleSelectBank(bank)}
                                    className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-orange-50 ${
                                      isActive ? "bg-orange-50/80" : ""
                                    }`}
                                  >
                                    {bank.logo ? (
                                      <img
                                        src={bank.logo}
                                        alt={bank.shortName ?? bank.name}
                                        className="h-8 w-8 rounded-full border border-slate-100 object-contain"
                                      />
                                    ) : (
                                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-500">
                                        {getBankInitial(bank)}
                                      </div>
                                    )}
                                    <div className="flex flex-col">
                                      <span className="text-sm font-semibold text-slate-900">
                                        {bank.shortName ?? bank.name}
                                      </span>
                                      <span className="text-xs text-slate-500">{bank.name}</span>
                                    </div>
                                  </button>
                                )
                              })
                            )}
                          </div>
                        </div>
                      ) : null}
                    </div>
                    {refundFormState.errors.bankCode ? (
                      <p className="text-xs text-rose-500">{refundFormState.errors.bankCode.message}</p>
                    ) : null}
                    {isBankListError ? (
                      <p className="text-xs text-rose-500">
                        Không thể tải danh sách ngân hàng.{" "}
                        <button
                          type="button"
                          onClick={() => void refetchBanks()}
                          className="font-semibold underline underline-offset-2"
                          disabled={isBankListLoading}
                        >
                          Thử lại
                        </button>
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500">
                        Dữ liệu VietQR cập nhật {sortedBanks.length} ngân hàng Napas, đảm bảo chuyển khoản chính xác.
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="accountName">Tên chủ tài khoản</Label>
                    <Input
                      id="accountName"
                      placeholder="Ví dụ: Nguyễn Văn A"
                      {...refundRegister("accountName")}
                      disabled={cancelSessionMutation.isPending}
                      aria-invalid={Boolean(refundFormState.errors.accountName)}
                    />
                    {refundFormState.errors.accountName ? (
                      <p className="text-xs text-rose-500">{refundFormState.errors.accountName.message}</p>
                    ) : null}
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="accountNumber">Số tài khoản</Label>
                    <Input
                      id="accountNumber"
                      placeholder="Ví dụ: 0123456789"
                      {...refundRegister("accountNumber")}
                      inputMode="numeric"
                      disabled={cancelSessionMutation.isPending}
                      aria-invalid={Boolean(refundFormState.errors.accountNumber)}
                    />
                    {refundFormState.errors.accountNumber ? (
                      <p className="text-xs text-rose-500">{refundFormState.errors.accountNumber.message}</p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="refundReason">Lý do hoàn tiền</Label>
                  <textarea
                    id="refundReason"
                    placeholder="Ví dụ: Hoàn tiền do giao dịch thất bại"
                    {...refundRegister("reason")}
                    rows={4}
                    disabled={cancelSessionMutation.isPending}
                    aria-invalid={Boolean(refundFormState.errors.reason)}
                    className="min-h-[140px] w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                  {refundFormState.errors.reason ? (
                    <p className="text-xs text-rose-500">{refundFormState.errors.reason.message}</p>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-orange-200/70 bg-gradient-to-r from-orange-50 via-white to-orange-50 px-5 py-4 text-sm text-orange-700 shadow-sm">
                  <p className="font-semibold">Gợi ý nhỏ</p>
                  <p className="mt-1 leading-6">
                    Thông tin chính xác giúp bộ phận tài chính xử lý hoàn tiền trong 1–3 ngày làm việc. Bạn sẽ nhận được thông báo ngay khi yêu cầu được duyệt.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    className="justify-center gap-2 text-slate-500 hover:text-slate-700 cursor-pointer"
                    onClick={closeRefundDialog}
                    disabled={cancelSessionMutation.isPending}
                  >
                    Tôi sẽ cập nhật sau
                  </Button>
                  <Button
                    type="submit"
                    className="gap-2 rounded-2xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-[0_12px_40px_-18px_rgba(249,115,22,0.8)] hover:bg-primary/90 cursor-pointer"
                    disabled={isRefundSubmitDisabled}
                  >
                    {cancelSessionMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Đang gửi…
                      </>
                    ) : !isBankDirectoryReady ? (
                      <>Đang tải danh sách ngân hàng…</>
                    ) : (
                      <>Gửi yêu cầu hoàn tiền</>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      ) : null}
      <Header />
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-24 pt-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.18),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.22),transparent_65%)]" />
          <div className="relative z-[1]">
            <div className="container mx-auto px-6">
              <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  className="gap-2 text-slate-600 hover:text-primary cursor-pointer"
                  onClick={() => router.back()}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Quay lại danh sách
                </Button>
                <Button asChild variant="outline" className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50">
                  <Link href="/sessions">Xem tất cả buổi học</Link>
                </Button>
              </div>
              {renderContent()}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

export default StudentSessionDetailPage
