"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowLeft,
  CalendarClock,
  Clock3,
  GraduationCap,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Receipt,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wallet,
  Ban,
  CheckCircle2,
  Trophy,
  X,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { toast } from "sonner"

import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import FileUploadZone from "@/src/component/ui/FileUploadZone"
import { getSessionStatusBadgeClass, getSessionStatusLabel } from "@/src/constant/session"
import { useAuth } from "@/src/hook/useAuth"
import { useChat } from "@/src/hook/useChat"
import sessionService from "@/src/service/session"
import { uploadFileToS3 } from "@/src/service/s3Upload"
import type { SessionStatus, TutorSessionDetail } from "@/src/type/session"
import { cn } from "@/src/lib/utils"
import { formatSessionDate, formatSessionHour, formatSessionPrice } from "@/src/util/session"

const COMPLETION_PROOF_DIRECTORY = "sessions/completion-proof"

const formatStudentName = (student?: TutorSessionDetail["student"]) => {
  if (!student) {
    return "Học viên Edufy"
  }
  const segments = [student.firstName, student.lastName]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter((part) => part.length > 0)
  if (segments.length > 0) {
    return segments.join(" ")
  }
  return student.username
}

const formatStudentContact = (value?: string | null) => {
  if (!value) {
    return "Chưa cập nhật"
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : "Chưa cập nhật"
}

const formatBirthday = (value?: string | null) => {
  if (!value) {
    return "Chưa cập nhật"
  }
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "Chưa cập nhật"
  }
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(parsed)
}

const TutorSessionDetailPage = () => {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const sessionId = params?.id ?? ""
  const { isAuthenticated } = useAuth()
  const { openConversation } = useChat()
  const queryClient = useQueryClient()
  const [pendingStatus, setPendingStatus] = useState<SessionStatus | null>(null)
  const [isCompletionDialogOpen, setIsCompletionDialogOpen] = useState(false)
  const [completionFiles, setCompletionFiles] = useState<File[]>([])
  const [completionFieldError, setCompletionFieldError] = useState<string | null>(null)
  const [completionError, setCompletionError] = useState<string | null>(null)
  const [isSubmittingCompletion, setIsSubmittingCompletion] = useState(false)

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<TutorSessionDetail>({
    queryKey: ["tutor-session-detail", sessionId],
    queryFn: () => sessionService.getTutorSessionDetail(sessionId),
    enabled: Boolean(sessionId) && isAuthenticated,
    staleTime: 60 * 1000,
  })

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { status: SessionStatus; images?: string[] | null }) =>
      sessionService.updateTutorSessionStatus(sessionId, payload),
    onSuccess: (_data, payload) => {
      toast.success("Đã cập nhật trạng thái buổi dạy", {
        description: `Buổi dạy đã chuyển sang trạng thái ${getSessionStatusLabel(payload.status)}.`,
      })
      void queryClient.invalidateQueries({ queryKey: ["tutor-session-detail", sessionId] })
      void queryClient.invalidateQueries({ queryKey: ["tutor-sessions"] })
      void queryClient.invalidateQueries({ queryKey: ["sessions"] })
      void refetch()
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Không thể cập nhật trạng thái buổi dạy. Vui lòng thử lại."
      toast.error("Cập nhật thất bại", { description: message })
    },
    onSettled: () => {
      setPendingStatus(null)
    },
  })

  const student = data?.student

  const studentDisplayName = useMemo(() => formatStudentName(student), [student])
  const studentEmail = useMemo(() => formatStudentContact(student?.email), [student?.email])
  const studentPhone = useMemo(() => formatStudentContact(student?.phone), [student?.phone])
  const studentDob = useMemo(() => formatBirthday(student?.dateOfBirth), [student?.dateOfBirth])

  const handleChatWithStudent = () => {
    if (!student || !isAuthenticated) {
      return
    }
    openConversation({
      username: student.username,
      displayName: studentDisplayName,
      avatar: student.avatar,
    })
  }

  const handleStatusAction = (status: SessionStatus) => {
    if (status === "COMPLETED") {
      setCompletionFieldError(null)
      setCompletionError(null)
      setIsCompletionDialogOpen(true)
      return
    }
    setPendingStatus(status)
  }

  const handleCloseCompletionDialog = () => {
    if (isSubmittingCompletion || updateStatusMutation.isPending) {
      return
    }
    setIsCompletionDialogOpen(false)
    setCompletionFiles([])
    setCompletionFieldError(null)
    setCompletionError(null)
  }

  const handleSubmitCompletion = async () => {
    if (completionFiles.length === 0) {
      setCompletionFieldError("Vui lòng tải lên ít nhất một ảnh minh chứng.")
      return
    }
    setCompletionFieldError(null)
    setCompletionError(null)
    setIsSubmittingCompletion(true)
    try {
      const uploadedUrls = await Promise.all(
        completionFiles.map(async (file) => {
          const { fileUrl } = await uploadFileToS3(file, { directory: COMPLETION_PROOF_DIRECTORY })
          return fileUrl
        }),
      )

      await updateStatusMutation.mutateAsync({ status: "COMPLETED", images: uploadedUrls })
      setIsCompletionDialogOpen(false)
      setCompletionFiles([])
      setCompletionFieldError(null)
      setCompletionError(null)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Không thể cập nhật trạng thái buổi dạy. Vui lòng thử lại."
      setCompletionError(message)
    } finally {
      setIsSubmittingCompletion(false)
    }
  }

  const isUpdatingStatus = updateStatusMutation.isPending
  const isCompletionBusy = isSubmittingCompletion || isUpdatingStatus

  const renderContent = () => {
    if (!isAuthenticated) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-white/85 p-10 text-center">
          <h2 className="text-xl font-semibold text-slate-900">Bạn cần đăng nhập để xem chi tiết buổi dạy</h2>
          <p className="mt-3 text-sm text-slate-600">
            Hãy đăng nhập bằng tài khoản gia sư để hệ thống hiển thị thông tin buổi dạy đã được đặt.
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
              Về trang gia sư
            </Button>
          </div>
        </div>
      )
    }

    if (isLoading) {
      return (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-3xl border border-orange-100 bg-white/90 p-10">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-sm font-medium text-slate-600">Đang tải thông tin buổi dạy…</p>
        </div>
      )
    }

    if (isError) {
      const message = error instanceof Error ? error.message : "Không thể tải chi tiết buổi dạy."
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
          <h2 className="text-xl font-semibold text-slate-900">Không tìm thấy buổi dạy</h2>
          <p className="mt-2 text-sm text-slate-600">
            Có thể đường dẫn không còn hiệu lực hoặc bạn không có quyền truy cập buổi dạy này.
          </p>
        </div>
      )
    }

    const isUnbooked = data.status == null
    const statusBadgeClass = isUnbooked
      ? "bg-slate-100 text-slate-600 border border-slate-200"
      : getSessionStatusBadgeClass(data.status)
    const statusLabel = isUnbooked ? "Chưa có học viên đặt" : getSessionStatusLabel(data.status)

    const statusOptions: Array<{
      value: SessionStatus
      icon: LucideIcon
      label: string
      className: string
      activeClassName: string
      iconWrapperClass: string
      iconActiveClass: string
    }> = [
      {
        value: "CONFIRMED",
        icon: CheckCircle2,
        label: "Xác nhận lịch",
        className:
          "border-emerald-200 bg-emerald-50/40 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50",
        activeClassName:
          "border-emerald-400 bg-emerald-100 text-emerald-800 shadow-[0_18px_42px_-24px_rgba(16,185,129,0.8)]",
        iconWrapperClass: "border-emerald-200 bg-white text-emerald-500",
        iconActiveClass: "border-emerald-400 bg-emerald-500 text-white",
      },
      {
        value: "CANCELLED_BY_TUTOR",
        icon: Ban,
        label: "Hủy buổi dạy",
        className:
          "border-rose-200 bg-rose-50/40 text-rose-600 hover:border-rose-300 hover:bg-rose-50",
        activeClassName:
          "border-rose-400 bg-rose-100 text-rose-700 shadow-[0_18px_42px_-24px_rgba(244,63,94,0.65)]",
        iconWrapperClass: "border-rose-200 bg-white text-rose-500",
        iconActiveClass: "border-rose-400 bg-rose-500 text-white",
      },
      {
        value: "COMPLETED",
        icon: Trophy,
        label: "Đánh dấu hoàn tất",
        className:
          "border-amber-200 bg-amber-50/50 text-amber-600 hover:border-amber-300 hover:bg-amber-50",
        activeClassName:
          "border-amber-400 bg-amber-100 text-amber-700 shadow-[0_18px_42px_-24px_rgba(245,158,11,0.65)]",
        iconWrapperClass: "border-amber-200 bg-white text-amber-500",
        iconActiveClass: "border-amber-400 bg-amber-500 text-white",
      },
    ]

    const isCancelledByStudent = data.status === "CANCELLED_BY_STUDENT"
    const isCancelledByTutor = data.status === "CANCELLED_BY_TUTOR"
    const isCompleted = data.status === "COMPLETED"
    const isFullyCancelled = data.status === "CANCELLED"

    const visibleStatusOptions = statusOptions.filter((option) => {
      if (!data.status || data.status === "PENDING") {
        return option.value === "CONFIRMED" || option.value === "CANCELLED_BY_TUTOR"
      }
      if (data.status === "CONFIRMED") {
        return option.value === "COMPLETED"
      }
      return false
    })

    return (
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative overflow-hidden rounded-3xl border border-white/60 bg-white/90 p-10 shadow-[0_32px_64px_-32px_rgba(247,148,29,0.35)] backdrop-blur-xl">
          <div className="absolute inset-x-16 -top-24 h-48 rounded-full bg-white/70 blur-3xl" aria-hidden="true" />
          <div className="relative z-[1] space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-orange-500">
                  <Sparkles className="h-3 w-3" />
                  Edufy Tutor
                </p>
                <h1 className="mt-4 text-3xl font-black text-slate-900 sm:text-4xl">{data.name}</h1>
              </div>
              <span className={`rounded-full px-4 py-1 text-xs font-semibold ${statusBadgeClass}`}>
                {statusLabel}
              </span>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-inner">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">Quản lý trạng thái buổi dạy</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Chọn trạng thái phù hợp, hệ thống sẽ tự động gửi thông báo đến học viên.
                    </p>
                  </div>
                  <div className="rounded-full border border-slate-200 bg-white px-4 py-1 text-xs font-semibold text-slate-500 shadow-sm">
                    Trạng thái hiện tại:
                    <span className="ml-1 text-slate-900">{statusLabel}</span>
                  </div>
                </div>
                <div className="mt-6 grid gap-3 lg:grid-cols-3">
                  {isCancelledByStudent ? (
                    <div className="lg:col-span-3 rounded-2xl border border-rose-200 bg-rose-50/70 px-5 py-4 text-sm text-rose-600">
                      Học viên đã huỷ buổi học. Vui lòng chờ đội ngũ hỗ trợ liên hệ và xử lý yêu cầu.
                    </div>
                  ) : isCompleted || isFullyCancelled || isCancelledByTutor ? (
                    <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
                      Trạng thái hiện tại không thể cập nhật thêm.
                    </div>
                  ) : visibleStatusOptions.length > 0 ? (
                    visibleStatusOptions.map((option) => {
                      const Icon = option.icon
                      const isActive = data.status === option.value
                      return (
                        <Button
                          key={option.value}
                          type="button"
                          variant="outline"
                          className={cn(
                            "group flex h-full w-full cursor-pointer flex-col items-start gap-3 rounded-2xl border px-5 py-4 text-left transition-all duration-200",
                            option.className,
                            isActive ? option.activeClassName : "",
                          )}
                          disabled={isUpdatingStatus || isActive}
                          onClick={() => handleStatusAction(option.value)}
                        >
                          <span className="flex items-center gap-3">
                            <span
                              className={cn(
                                "flex h-10 w-10 items-center justify-center rounded-full border text-base transition-all",
                                option.iconWrapperClass,
                                isActive ? option.iconActiveClass : "",
                              )}
                            >
                              <Icon className="h-5 w-5" />
                            </span>
                            <span className="text-sm font-semibold">{option.label}</span>
                          </span>
                        </Button>
                      )
                    })
                  ) : (
                    <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600">
                      Chưa có hành động nào khả dụng cho trạng thái hiện tại.
                    </div>
                  )}
                </div>
              </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-orange-100 bg-orange-50/60 p-5">
                <div className="flex items-center gap-3">
                  <CalendarClock className="h-6 w-6 text-orange-500" />
                  <div>
                    <p className="text-xs uppercase tracking-wide text-orange-500">Ngày dạy</p>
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
                    <ShieldCheck className="mt-0.5 h-4 w-4" />
                    <div>
                      <p className="font-semibold">Ngân hàng học viên sử dụng</p>
                      <p>{data.bankName}</p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Ghi chú cho gia sư
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li>Chuẩn bị giáo án và tài liệu giảng dạy phù hợp với học viên trước giờ học.</li>
                <li>Chủ động liên hệ khi cần điều chỉnh lịch để học viên nhận thông tin kịp thời.</li>
                <li>Cập nhật trạng thái buổi dạy ngay sau khi hoàn tất để hệ thống đồng bộ.</li>
              </ul>
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-3xl border border-white/60 bg-white/90 p-8 shadow-[0_24px_48px_-28px_rgba(17,24,39,0.25)] backdrop-blur-xl">
            <h2 className="text-lg font-semibold text-slate-900">Học viên của buổi dạy</h2>
            <p className="mt-2 text-sm text-slate-500">Thông tin liên hệ giúp bạn dễ dàng trao đổi và hỗ trợ học viên.</p>

            <div className="mt-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
                  {studentDisplayName.charAt(0)}
                </div>
                <div>
                  <p className="text-base font-semibold text-slate-900">{studentDisplayName}</p>
                  <p className="text-sm text-slate-500">{student?.username}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                  <Mail className="h-4 w-4 text-slate-500" />
                  <span>{studentEmail}</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                  <Phone className="h-4 w-4 text-slate-500" />
                  <span>{studentPhone}</span>
                </div>
                <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 px-4 py-3">
                  <UserRound className="h-4 w-4 text-slate-500" />
                  <span>Ngày sinh: {studentDob}</span>
                </div>
              </div>

              <Button
                type="button"
                className="mt-4 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
                onClick={handleChatWithStudent}
              >
                <MessageCircle className="h-4 w-4" />
                Nhắn tin với học viên
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border border-orange-100 bg-white/95 p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">Cần hỗ trợ thêm?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Đội ngũ Edufy sẵn sàng hỗ trợ 24/7 qua hotline <a href="tel:19001234" className="font-semibold text-primary">1900 1234</a> hoặc email
              <a href="mailto:hotro@edufy.vn" className="ml-1 font-semibold text-primary">hotro@edufy.vn</a>.
            </p>
          </div>
        </aside>
      </div>
    )
  }

  return (
    <>
      {isCompletionDialogOpen ? (
        <div className="fixed inset-0 z-[120000] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => {
              if (!isCompletionBusy) {
                handleCloseCompletionDialog()
              }
            }}
          />
          <div className="relative z-10 w-full max-w-2xl rounded-3xl border border-white/70 bg-white p-8 shadow-[0_30px_72px_-30px_rgba(0,0,0,0.3)] mx-4">
            <button
              type="button"
              onClick={handleCloseCompletionDialog}
              className="absolute right-4 top-3 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 disabled:opacity-50 cursor-pointer"
              disabled={isCompletionBusy}
            >
              <X className="h-5 w-5" />
            </button>
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-900">Xác nhận buổi dạy đã hoàn tất</h2>
                <p className="text-sm text-slate-600">
                  Vui lòng tải lên ảnh chụp điểm danh, màn hình lớp học hoặc tài liệu chứng minh buổi dạy đã diễn ra. Edufy sẽ
                  dùng thông tin này để bảo vệ quyền lợi của bạn khi đối soát.
                </p>
              </div>
              <FileUploadZone
                value={completionFiles}
                onChange={(files) => {
                  setCompletionFiles(files)
                  if (files.length > 0) {
                    setCompletionFieldError(null)
                  }
                }}
                accept="image/png,image/jpeg"
                maxFiles={5}
                helperText="Hỗ trợ định dạng JPG/PNG, dung lượng mỗi ảnh tối đa 15MB."
                error={completionFieldError ?? undefined}
                emptyText="Chưa có tệp nào được chọn."
              />
              {completionError ? <p className="text-sm text-rose-600">{completionError}</p> : null}
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-100"
                  onClick={handleCloseCompletionDialog}
                  disabled={isCompletionBusy}
                >
                  Để sau
                </Button>
                <Button
                  type="button"
                  className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
                  onClick={handleSubmitCompletion}
                  disabled={isCompletionBusy}
                >
                  {isCompletionBusy ? "Đang tải minh chứng..." : "Gửi minh chứng"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <ConfirmDialog
        isOpen={pendingStatus !== null}
        onClose={() => {
          if (!updateStatusMutation.isPending) {
            setPendingStatus(null)
          }
        }}
        onConfirm={() => {
          if (!pendingStatus || updateStatusMutation.isPending) {
            return
          }
          updateStatusMutation.mutate({ status: pendingStatus })
        }}
        title="Cập nhật trạng thái buổi dạy?"
        description={pendingStatus ? (
          <span>
            Bạn chuẩn bị chuyển trạng thái sang <span className="font-semibold text-primary">{getSessionStatusLabel(pendingStatus)}</span>.
            Edufy sẽ gửi thông báo cho học viên ngay sau khi bạn xác nhận.
          </span>
        ) : undefined}
        confirmText="Xác nhận"
        cancelText="Để sau"
        isLoading={updateStatusMutation.isPending}
        closeButtonClassName="absolute right-4 top-2 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-slate-400 shadow transition hover:bg-slate-50 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200"
      />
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
                  <Link href="/tutor/sessions">Xem tất cả buổi dạy</Link>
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

export default TutorSessionDetailPage
