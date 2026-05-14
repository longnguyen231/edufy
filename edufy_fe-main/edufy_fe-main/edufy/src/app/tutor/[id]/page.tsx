"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Copy,
  Download,
  Filter,
  FileDown,
  GraduationCap,
  Loader2,
  MapPin,
  MessageCircle,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  UserRound,
  Users,
  X,
} from "lucide-react"
import { format, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import { toast } from "sonner"

import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import tutorService, { BookTutorSessionsPayload } from "@/src/service/tutor"
import sessionService, { type TutorWeeklySessionFilters } from "@/src/service/session"
import subjectService from "@/src/service/subject"
import TutorFeedbackSection from "./TutorFeedbackSection"
import type { TutorDetail } from "@/src/type/tutor"
import type { Subject } from "@/src/type/subject"
import type { SessionSummary, StudentSessionDetail } from "@/src/type/session"
import { cn } from "@/src/lib/utils"
import { formatVndInput, parseVndInputToNumber } from "@/src/util/currency"
import { useAuth } from "@/src/hook/useAuth"
import { useChat } from "@/src/hook/useChat"
import { useWebSocket } from "@/src/context/WebSocketContext"
import TutorRecommendationList from "./TutorRecommendationList"

type TutorDetailPageProps = {
  params: {
    id: string
  }
}

type TransactionNotification = {
  status?: string | null
  message?: string | null
}

const translatePaymentMessage = (message?: string | null) => {
  const fallback = "Thanh toán giữ chỗ đã hoàn tất. Edufy sẽ sớm liên hệ với bạn."
  if (typeof message !== "string") {
    return fallback
  }

  const normalized = message.trim().toLowerCase()
  if (!normalized) {
    return fallback
  }

  if (normalized === "payment completed successfully") {
    return fallback
  }

  return fallback
}

type BookingSuccessDialogData = {
  message: string
  desc: string
  qrCode: string
  qrDataURL: string
  expiresIn?: number | null
}

type VietQrDialogPayload = {
  qrCode: string
  qrDataURL: string
  expiresIn?: number | null
}

type StoredVietQrBooking = {
  booking: BookingSuccessDialogData
  expiresAt: number
  sessionIds?: string[]
}

const VIETQR_STORAGE_KEY = "edufy_vietqr_booking"

const detectQrExpiresInSeconds = (expiresIn?: number | null): number | null => {
  if (expiresIn == null) {
    return null
  }

  const numericValue = Number(expiresIn)
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return null
  }

  const seconds = numericValue <= 120 ? numericValue : numericValue * 60
  return Math.max(0, Math.floor(seconds))
}

const normalizeSessionIds = (ids?: string[] | null): string[] => {
  if (!Array.isArray(ids)) {
    return []
  }

  return ids
    .map((sessionId) => (typeof sessionId === "string" ? sessionId.trim() : ""))
    .filter((sessionId): sessionId is string => Boolean(sessionId))
}

const PAYMENT_SUCCESS_STATUSES = new Set(["PENDING", "CONFIRMED", "COMPLETED"])

const waitFor = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(() => resolve(), ms)
  })

const formatCurrency = (value: number | null | undefined) => {
  if (value == null || Number.isNaN(value)) {
    return "Thoả thuận"
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value)
}

const formatTutorName = (tutor?: TutorDetail | null) => {
  if (!tutor) {
    return "Gia sư Edufy"
  }

  const fullName = tutor.fullName?.trim()
  if (fullName) {
    return fullName
  }

  return [tutor.lastName, tutor.firstName]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ") || "Gia sư Edufy"
}

const formatSessionDate = (value: string | null) => {
  if (!value) {
    return "Ngày linh hoạt"
  }

  try {
    const parsed = parseISO(value)
    return format(parsed, "EEEE, dd/MM/yyyy", { locale: vi })
  } catch (error) {
    return value
  }
}

const formatTimeLabel = (value: string | null) => {
  if (!value) {
    return "--:--"
  }

  return value.slice(0, 5)
}

const describePriceRange = (tutor: TutorDetail | null | undefined) => {
  if (!tutor) {
    return "Liên hệ Edufy để được tư vấn học phí chi tiết"
  }

  if (tutor.pricePerHour != null) {
    return `${formatCurrency(tutor.pricePerHour)} / giờ`
  }

  if (tutor.minPrice != null && tutor.maxPrice != null) {
    return `${formatCurrency(tutor.minPrice)} - ${formatCurrency(tutor.maxPrice)} / giờ`
  }

  if (tutor.minPrice != null) {
    return `Từ ${formatCurrency(tutor.minPrice)} / giờ`
  }

  if (tutor.maxPrice != null) {
    return `Đến ${formatCurrency(tutor.maxPrice)} / giờ`
  }

  return "Liên hệ Edufy để được tư vấn học phí chi tiết"
}

const ATTACHMENT_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png"])

const getAttachmentExtension = (value?: string | null) => {
  if (!value) {
    return null
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  const sanitized = trimmed.split(/[?#]/)[0] ?? trimmed
  const lastDot = sanitized.lastIndexOf(".")
  if (lastDot === -1) {
    return null
  }

  const ext = sanitized.slice(lastDot + 1).trim().toLowerCase()
  return ext || null
}

const getAttachmentFileName = (value?: string | null) => {
  if (!value) {
    return null
  }

  let fallbackPath = value
  try {
    const url = new URL(value)
    const name = url.pathname.split("/").pop()
    if (name && name.includes(".")) {
      return name
    }
    fallbackPath = url.pathname
  } catch {
    fallbackPath = value
  }

  const sanitized = fallbackPath.split(/[?#]/)[0] ?? fallbackPath
  const name = sanitized.split("/").pop()
  if (name && name.includes(".")) {
    return name
  }

  return null
}

const isImageAttachmentUrl = (value?: string | null) => {
  const ext = getAttachmentExtension(value)
  if (!ext) {
    return false
  }

  return ATTACHMENT_IMAGE_EXTENSIONS.has(ext)
}

const SESSION_PAGE_SIZE = 3
const ATTACHMENT_PREVIEW_LIMIT = 3

const createDefaultFilterState = () => ({
  name: "",
  subjectId: "all",
  startDate: "",
  endDate: "",
  startHour: "",
  endHour: "",
  minPrice: "",
  maxPrice: "",
})

type TutorSessionFilterState = ReturnType<typeof createDefaultFilterState>

const TutorDetailPage = ({ params }: TutorDetailPageProps) => {
  const { id } = params
  const { user, isAuthenticated } = useAuth()
  const { openConversation, syncPartnerMeta } = useChat()
  const { subscribe, connected } = useWebSocket()
  const queryClient = useQueryClient()
  const [selectedSessionsMap, setSelectedSessionsMap] = useState<Record<string, SessionSummary>>({})
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [paymentSuccessMessage, setPaymentSuccessMessage] = useState<string | null>(null)
  const [bookingSuccess, setBookingSuccess] = useState<BookingSuccessDialogData | null>(null)
  const [pendingVietQrSessionIds, setPendingVietQrSessionIds] = useState<string[]>([])
  const [isQrPopupVisible, setQrPopupVisible] = useState(true)
  const [qrCountdown, setQrCountdown] = useState<number | null>(null)
  const qrTimerRef = useRef<number | null>(null)
  const [showCancelBookingConfirm, setShowCancelBookingConfirm] = useState(false)
  const [filterFormState, setFilterFormState] = useState<TutorSessionFilterState>(() => createDefaultFilterState())
  const [appliedFilters, setAppliedFilters] = useState<TutorSessionFilterState>(() => createDefaultFilterState())
  const [currentPage, setCurrentPage] = useState(1)
  const [isAttachmentViewerOpen, setAttachmentViewerOpen] = useState(false)
  const [activeAttachmentIndex, setActiveAttachmentIndex] = useState(0)

  const { data, isLoading, isError, error, refetch } = useQuery<TutorDetail>({
    queryKey: ["tutor-detail", id],
    queryFn: () => tutorService.getTutorDetail(id),
    enabled: Boolean(id),
  })

  const {
    data: subjects = [],
    isLoading: isLoadingSubjects,
    isError: isErrorSubjects,
  } = useQuery<Subject[]>({
    queryKey: ["subjects", "tutor-detail"],
    queryFn: () => subjectService.getSubjects(),
    staleTime: 5 * 60 * 1000,
  })

  const bookSessionsMutation = useMutation({
    mutationFn: (payload: BookTutorSessionsPayload) =>
      tutorService.bookTutorSessions(payload),
    onSuccess: (response, variables) => {
      const friendlyMessage = "Đặt lịch giữ chỗ thành công"
      const friendlyDesc = "Quét mã VietQR để hoàn tất thanh toán giữ chỗ."
      const vietQrResponse = response?.data ?? null
      const qrPayload = vietQrResponse?.data as VietQrDialogPayload | undefined
      const normalizedExpiresIn = detectQrExpiresInSeconds(vietQrResponse?.expiresIn)
      const normalizedSessionIds = normalizeSessionIds(variables?.sessionIds)
      toast.success(friendlyMessage, {
        description: friendlyDesc,
      })
      setPaymentSuccessMessage(null)
      if (qrPayload?.qrDataURL) {
        const bookingData: BookingSuccessDialogData = {
          message: friendlyMessage,
          desc: friendlyDesc,
          qrCode: qrPayload.qrCode,
          qrDataURL: qrPayload.qrDataURL,
          expiresIn: normalizedExpiresIn,
        }

        setPendingVietQrSessionIds(normalizedSessionIds)
        setBookingSuccess(bookingData)
        setQrPopupVisible(true)

        if (typeof normalizedExpiresIn === "number" && normalizedExpiresIn > 0) {
          const expiresAt = Date.now() + normalizedExpiresIn * 1000
          startQrCountdown(normalizedExpiresIn)

          if (typeof window !== "undefined") {
            const serialized: StoredVietQrBooking = {
              booking: bookingData,
              expiresAt,
              sessionIds: normalizedSessionIds,
            }
            window.localStorage.setItem(VIETQR_STORAGE_KEY, JSON.stringify(serialized))
          }
        }
      } else {
        setPendingVietQrSessionIds([])
      }

      queryClient.invalidateQueries({ queryKey: ["tutor-detail", id] })
      queryClient.invalidateQueries({ queryKey: ["tutor-weekly-sessions", id] })
      setSelectedSessionsMap({})
    },
    onError: (bookingError) => {
      const message = bookingError instanceof Error
        ? bookingError.message
        : "Không thể đặt lịch. Vui lòng thử lại."
      toast.error("Đặt lịch thất bại", {
        description: message,
      })
    },
  })

  const cancelQrBookingMutation = useMutation({
    mutationFn: () => sessionService.cancelStudentBookingHold(),
    onSuccess: () => {
      handleClearQrBooking()
      toast.success("Đã huỷ đơn hàng", {
        description: "Bạn có thể chọn lại buổi học và tạo mã VietQR mới khi sẵn sàng.",
      })
      queryClient.invalidateQueries({ queryKey: ["tutor-detail", id] })
      queryClient.invalidateQueries({ queryKey: ["tutor-weekly-sessions", id] })
    },
    onError: (cancelError) => {
      const message = cancelError instanceof Error
        ? cancelError.message
        : "Không thể huỷ đơn hàng. Vui lòng thử lại."
      toast.error("Huỷ đơn hàng thất bại", {
        description: message,
      })
    },
  })


  const subjectLabelMap = useMemo(() => {
    return subjects.reduce<Record<string, string>>((acc, subject) => {
      acc[subject.id] = subject.name
      return acc
    }, {})
  }, [subjects])

  const subjectFilterOptions = useMemo(() => {
    return [
      { value: "all", label: "Tất cả môn học" },
      ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
    ]
  }, [subjects])

  const selectedSubjectHelper = useMemo(() => {
    if (isLoadingSubjects) {
      return "Đang tải danh sách môn học..."
    }
    if (isErrorSubjects) {
      return "Không thể tải danh sách môn học."
    }
    if (filterFormState.subjectId === "all") {
      return "Đang hiển thị tất cả môn học."
    }
    const label = subjectLabelMap[filterFormState.subjectId]
    return label ? `Đang lọc theo môn ${label}` : "Đang lọc theo môn học tuỳ chỉnh."
  }, [filterFormState.subjectId, isErrorSubjects, isLoadingSubjects, subjectLabelMap])

  const priceError = useMemo(() => {
    const minValue = parseVndInputToNumber(filterFormState.minPrice)
    const maxValue = parseVndInputToNumber(filterFormState.maxPrice)
    if (minValue != null && maxValue != null && minValue > maxValue) {
      return "Giá tối thiểu không được lớn hơn giá tối đa"
    }
    return ""
  }, [filterFormState.maxPrice, filterFormState.minPrice])

  const hasActiveFilters = useMemo(() => {
    return Boolean(
      appliedFilters.name.trim() ||
      appliedFilters.subjectId !== "all" ||
      appliedFilters.startDate ||
      appliedFilters.endDate ||
      appliedFilters.startHour ||
      appliedFilters.endHour ||
      appliedFilters.minPrice ||
      appliedFilters.maxPrice,
    )
  }, [appliedFilters])

  const queryFilters = useMemo<TutorWeeklySessionFilters>(() => {
    const minPrice = parseVndInputToNumber(appliedFilters.minPrice)
    const maxPrice = parseVndInputToNumber(appliedFilters.maxPrice)

    return {
      name: appliedFilters.name.trim() || null,
      subjectId: appliedFilters.subjectId !== "all" ? appliedFilters.subjectId : null,
      startDate: appliedFilters.startDate || null,
      endDate: appliedFilters.endDate || null,
      startHour: appliedFilters.startHour || null,
      endHour: appliedFilters.endHour || null,
      minPrice,
      maxPrice,
    }
  }, [appliedFilters])

  const {
    data: weeklySessions,
    isLoading: isLoadingSessions,
    isError: isErrorSessions,
    error: sessionsError,
    isFetching: isFetchingSessions,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ["tutor-weekly-sessions", id, { page: currentPage, filters: queryFilters }],
    queryFn: () =>
      sessionService.getTutorWeeklySessions(id, {
        page: Math.max(0, currentPage - 1),
        size: SESSION_PAGE_SIZE,
        filters: queryFilters,
      }),
    placeholderData: keepPreviousData,
    enabled: Boolean(id),
  })

  const sessions = weeklySessions?.data ?? []
  const sessionMetadata = weeklySessions?.metadata ?? { page: currentPage - 1, size: SESSION_PAGE_SIZE, total: 0 }
  const totalSessions = sessionMetadata.total ?? 0
  const totalPages = Math.max(1, Math.ceil(Math.max(0, totalSessions) / SESSION_PAGE_SIZE))

  useEffect(() => {
    if (!isLoadingSessions && currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, isLoadingSessions, totalPages])

  const displayName = useMemo(() => formatTutorName(data), [data])
  const tutorAddress = data?.address?.trim() || "Online"
  const tutorUsername = data?.username?.trim() || null
  const displayInitials = useMemo(() => {
    return (
      displayName
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0]?.toUpperCase())
        .slice(0, 2)
        .join("") || "E"
    )
  }, [displayName])
  const selectedSessions = useMemo(() => Object.values(selectedSessionsMap), [selectedSessionsMap])
  const selectedSessionIds = useMemo(() => Object.keys(selectedSessionsMap), [selectedSessionsMap])
  const attachments = data?.attachments ?? []
  const imageAttachmentIndexes = useMemo(() => {
    return attachments.reduce<number[]>((acc, url, index) => {
      if (isImageAttachmentUrl(url)) {
        acc.push(index)
      }
      return acc
    }, [])
  }, [attachments])
  const nonImageAttachmentIndexes = useMemo(() => {
    return attachments.reduce<number[]>((acc, url, index) => {
      if (!isImageAttachmentUrl(url)) {
        acc.push(index)
      }
      return acc
    }, [])
  }, [attachments])
  const hasActiveImageAttachment = imageAttachmentIndexes.includes(activeAttachmentIndex)
  const shouldShowAttachmentViewer = isAttachmentViewerOpen && hasActiveImageAttachment
  const canNavigateAttachments = imageAttachmentIndexes.length > 1
  const currentAttachment = shouldShowAttachmentViewer ? attachments[activeAttachmentIndex] : null
  const activeImageDisplayIndex = shouldShowAttachmentViewer
    ? imageAttachmentIndexes.indexOf(activeAttachmentIndex)
    : -1
  const totalImageAttachments = imageAttachmentIndexes.length
  const viewerDisplayIndex = activeImageDisplayIndex >= 0 ? activeImageDisplayIndex + 1 : 1

  const canBook = selectedSessionIds.length > 0 && !bookSessionsMutation.isPending

  const totalSelectedPrice = useMemo(() => {
    if (selectedSessions.length === 0) {
      return null
    }

    const sum = selectedSessions.reduce((acc, session) => {
      return acc + (session.price ?? 0)
    }, 0)

    return sum > 0 ? sum : null
  }, [selectedSessions])


  useEffect(() => {
    if (!tutorUsername) {
      return
    }
    syncPartnerMeta({
      username: tutorUsername,
      displayName,
      avatar: data?.avatar ?? null,
    })
  }, [syncPartnerMeta, tutorUsername, displayName, data?.avatar])

  useEffect(() => {
    if (attachments.length === 0) {
      setAttachmentViewerOpen(false)
      setActiveAttachmentIndex(0)
    }
  }, [attachments.length])

  useEffect(() => {
    if (!isAttachmentViewerOpen) {
      return
    }

    if (imageAttachmentIndexes.length === 0) {
      setAttachmentViewerOpen(false)
      return
    }

    if (!imageAttachmentIndexes.includes(activeAttachmentIndex)) {
      setActiveAttachmentIndex(imageAttachmentIndexes[0])
    }
  }, [activeAttachmentIndex, imageAttachmentIndexes, isAttachmentViewerOpen])

  const handleContactTutor = () => {
    if (!tutorUsername) {
      toast.error("Gia sư chưa sẵn sàng nhận tin nhắn")
      return
    }

    if (!isAuthenticated) {
      toast.warning("Bạn cần đăng nhập", {
        description: "Đăng nhập để trò chuyện với gia sư này.",
      })
      return
    }

    openConversation({
      username: tutorUsername,
      displayName,
      avatar: data?.avatar ?? null,
    })
  }

  const handleDownloadAttachment = useCallback(
    (index: number) => {
      const attachmentUrl = attachments[index]
      if (!attachmentUrl) {
        return
      }

      if (typeof window === "undefined") {
        return
      }

      const anchor = document.createElement("a")
      anchor.href = attachmentUrl
      const derivedFileName = getAttachmentFileName(attachmentUrl)
      const extension = getAttachmentExtension(attachmentUrl)
      const fallbackName = derivedFileName ?? `chung-chi-edufy-${index + 1}${extension ? `.${extension}` : ""}`
      anchor.download = fallbackName
      anchor.target = "_blank"
      anchor.rel = "noopener noreferrer"

      const body = document.body
      if (!body) {
        window.open(attachmentUrl, "_blank", "noopener,noreferrer")
        return
      }

      body.appendChild(anchor)
      anchor.click()
      body.removeChild(anchor)
    },
    [attachments],
  )

  const handleOpenAttachmentViewer = useCallback(
    (index: number) => {
      if (attachments.length === 0) {
        return
      }

      const safeIndex = Math.min(Math.max(index, 0), attachments.length - 1)
      const targetAttachment = attachments[safeIndex]
      if (!isImageAttachmentUrl(targetAttachment)) {
        handleDownloadAttachment(safeIndex)
        return
      }

      setActiveAttachmentIndex(safeIndex)
      setAttachmentViewerOpen(true)
    },
    [attachments, handleDownloadAttachment],
  )

  const handleCloseAttachmentViewer = () => {
    setAttachmentViewerOpen(false)
  }

  const handleNextAttachment = useCallback(() => {
    if (imageAttachmentIndexes.length === 0) {
      return
    }

    setActiveAttachmentIndex((prev) => {
      const currentPosition = imageAttachmentIndexes.indexOf(prev)
      if (currentPosition === -1) {
        return imageAttachmentIndexes[0]
      }

      const nextPosition = (currentPosition + 1) % imageAttachmentIndexes.length
      return imageAttachmentIndexes[nextPosition]
    })
  }, [imageAttachmentIndexes])

  const handlePreviousAttachment = useCallback(() => {
    if (imageAttachmentIndexes.length === 0) {
      return
    }

    setActiveAttachmentIndex((prev) => {
      const currentPosition = imageAttachmentIndexes.indexOf(prev)
      if (currentPosition === -1) {
        return imageAttachmentIndexes[0]
      }

      const nextPosition = (currentPosition - 1 + imageAttachmentIndexes.length) % imageAttachmentIndexes.length
      return imageAttachmentIndexes[nextPosition]
    })
  }, [imageAttachmentIndexes])

  const toggleSessionSelection = (session: SessionSummary) => {
    setSelectedSessionsMap((prev) => {
      const next = { ...prev }
      if (session.id in next) {
        delete next[session.id]
        return next
      }
      next[session.id] = session
      return next
    })
  }

  const handleApplyFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (priceError) {
      toast.warning("Vui lòng kiểm tra lại mức học phí", {
        description: priceError,
      })
      return
    }
    setAppliedFilters(filterFormState)
    setCurrentPage(1)
  }

  const handleResetFilters = () => {
    const defaults = createDefaultFilterState()
    setFilterFormState(defaults)
    setAppliedFilters(defaults)
    setCurrentPage(1)
  }

  const handleGoPrevPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1))
  }

  const handleGoNextPage = () => {
    setCurrentPage((prev) => (prev < totalPages ? prev + 1 : prev))
  }

  const handleBookSessions = async () => {
    if (selectedSessionIds.length === 0) {
      toast.warning("Vui lòng chọn ít nhất một buổi học")
      return
    }

    if (!isAuthenticated) {
      toast.error("Bạn cần đăng nhập", {
        description: "Vui lòng đăng nhập để đặt lịch học với gia sư",
      })
      return
    }
    setShowConfirmDialog(true)
  }

  const stopQrCountdown = useCallback(() => {
    if (qrTimerRef.current != null) {
      window.clearInterval(qrTimerRef.current)
      qrTimerRef.current = null
    }
  }, [])

  const startQrCountdown = useCallback(
    (seconds: number | null | undefined) => {
      if (seconds == null || Number.isNaN(seconds)) {
        stopQrCountdown()
        setQrCountdown(null)
        return
      }

      const normalizedSeconds = Math.max(0, Math.floor(seconds))
      stopQrCountdown()
      setQrCountdown(normalizedSeconds)

      if (normalizedSeconds <= 0 || typeof window === "undefined") {
        return
      }

      qrTimerRef.current = window.setInterval(() => {
        setQrCountdown((previous) => {
          if (previous == null) {
            return previous
          }
          if (previous <= 0) {
            return 0
          }
          return previous - 1
        })
      }, 1000)
    },
    [stopQrCountdown],
  )

  const handleClearQrBooking = useCallback(() => {
    stopQrCountdown()
    setBookingSuccess(null)
    setPendingVietQrSessionIds([])
    setQrCountdown(null)
    setQrPopupVisible(false)
    setShowCancelBookingConfirm(false)
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(VIETQR_STORAGE_KEY)
    }
  }, [stopQrCountdown])

  const handleHideQrPopup = useCallback(() => {
    if (qrCountdown === 0) {
      handleClearQrBooking()
      return
    }
    setQrPopupVisible(false)
  }, [handleClearQrBooking, qrCountdown])

  const handleShowQrPopup = useCallback(() => {
    if (!bookingSuccess) {
      return
    }
    if (qrCountdown == null || qrCountdown <= 0) {
      return
    }
    setQrPopupVisible(true)
  }, [bookingSuccess, qrCountdown])

  const hasPendingQrBooking = Boolean(bookingSuccess && pendingVietQrSessionIds.length > 0)

  const verifyPendingTransactionCompletion = useCallback(async () => {
    if (!hasPendingQrBooking) {
      return false
    }

    try {
      const detailResults = await Promise.allSettled(
        pendingVietQrSessionIds.map((sessionId) => sessionService.getStudentSessionDetail(sessionId)),
      )

      const details = detailResults
        .map((result) => (result.status === "fulfilled" ? result.value : null))
        .filter((detail): detail is StudentSessionDetail => Boolean(detail))

      if (!details.length) {
        return false
      }

      return details.some((detail) => {
        const transactionCode = typeof detail.transactionCode === "string" ? detail.transactionCode.trim() : ""
        if (transactionCode) {
          return true
        }

        const normalizedStatus = typeof detail.status === "string" ? detail.status.trim().toUpperCase() : ""
        return PAYMENT_SUCCESS_STATUSES.has(normalizedStatus)
      })
    } catch (error) {
      console.error("Không thể kiểm tra trạng thái thanh toán:", error)
      return false
    }
  }, [hasPendingQrBooking, pendingVietQrSessionIds])

  const verifyPaymentWithRetry = useCallback(async () => {
    const MAX_ATTEMPTS = 3
    const RETRY_DELAY_MS = 1500

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const isCompleted = await verifyPendingTransactionCompletion()
      if (isCompleted) {
        return true
      }

      if (attempt < MAX_ATTEMPTS - 1) {
        await waitFor(RETRY_DELAY_MS)
      }
    }

    return false
  }, [verifyPendingTransactionCompletion])

  const handleConfirmBooking = () => {
    setShowConfirmDialog(false)
    bookSessionsMutation.mutate({
      sessionIds: selectedSessionIds,
    })
  }

  const handleCopyQrCode = async () => {
    if (!bookingSuccess?.qrCode) {
      return
    }

    try {
      const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : null
      if (!clipboard) {
        throw new Error("Trình duyệt không hỗ trợ sao chép tự động.")
      }
      await clipboard.writeText(bookingSuccess.qrCode)
      toast.success("Đã sao chép mã VietQR", {
        description: "Dán mã tại ứng dụng ngân hàng để thanh toán nhanh chóng.",
      })
    } catch (copyError) {
      toast.error("Không thể sao chép mã VietQR", {
        description: copyError instanceof Error ? copyError.message : "Vui lòng thử lại hoặc nhập thủ công.",
      })
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    const raw = window.localStorage.getItem(VIETQR_STORAGE_KEY)
    if (!raw) {
      setPendingVietQrSessionIds([])
      return
    }

    try {
      const parsed = JSON.parse(raw) as StoredVietQrBooking | null
      if (!parsed?.booking || typeof parsed.expiresAt !== "number") {
        window.localStorage.removeItem(VIETQR_STORAGE_KEY)
        setPendingVietQrSessionIds([])
        return
      }

      const remainingSeconds = Math.floor((parsed.expiresAt - Date.now()) / 1000)
      if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) {
        window.localStorage.removeItem(VIETQR_STORAGE_KEY)
        setPendingVietQrSessionIds([])
        return
      }

      const storedSessionIds = normalizeSessionIds(parsed.sessionIds)
      setBookingSuccess(parsed.booking)
      setPendingVietQrSessionIds(storedSessionIds)
      setQrPopupVisible(false)
      startQrCountdown(remainingSeconds)
    } catch (error) {
      window.localStorage.removeItem(VIETQR_STORAGE_KEY)
      setPendingVietQrSessionIds([])
    }
  }, [startQrCountdown])

  useEffect(() => {
    if (!isAuthenticated) {
      handleClearQrBooking()
      setPaymentSuccessMessage(null)
    }
  }, [handleClearQrBooking, isAuthenticated])

  const handleTransactionNotification = useCallback(async (payload: TransactionNotification) => {
    if (!hasPendingQrBooking) {
      return
    }

    const normalizedStatus = typeof payload?.status === "string" ? payload.status.trim().toLowerCase() : ""
    if (normalizedStatus !== "success") {
      return
    }

    const isPaymentCompleted = await verifyPaymentWithRetry()
    if (!isPaymentCompleted) {
      console.warn("Không xác nhận được trạng thái thanh toán nhưng đã nhận tín hiệu thành công từ WS.")
    }

    const friendlyMessage = translatePaymentMessage(payload?.message)
    console.log(
      "📡 Đã nhận thông báo thanh toán thành công từ WS:",
      payload?.message ?? payload,
    )
    handleClearQrBooking()
    setPaymentSuccessMessage(friendlyMessage)
    toast.success("Chuyển khoản thành công", {
      description: friendlyMessage,
    })
    queryClient.invalidateQueries({ queryKey: ["tutor-detail", id] })
    void queryClient.refetchQueries({ queryKey: ["tutor-detail", id] })
    queryClient.invalidateQueries({ queryKey: ["tutor-weekly-sessions", id] })
    void queryClient.refetchQueries({ queryKey: ["tutor-weekly-sessions", id] })
  }, [handleClearQrBooking, hasPendingQrBooking, id, queryClient, verifyPaymentWithRetry])

  useEffect(() => {
    if (!connected || !isAuthenticated || !user?.username) {
      return
    }

    const unsubscribe = subscribe<TransactionNotification>("/user/queue/transaction", (payload) => {
      void handleTransactionNotification(payload)
    })

    return () => {
      unsubscribe()
    }
  }, [connected, handleTransactionNotification, isAuthenticated, subscribe, user?.username])

  useEffect(() => {
    if (!bookingSuccess) {
      return
    }

    if (qrCountdown == null || qrCountdown > 0) {
      return
    }

    handleClearQrBooking()
    toast.warning("Mã QR đã hết hạn. Vui lòng tạo lại.")
  }, [bookingSuccess, handleClearQrBooking, qrCountdown])

  const shouldShowNotFound = !isLoading && !isError && (!data || !data.id)

  const renderLoading = () => (
    <div className="space-y-10">
      <div className="relative overflow-hidden rounded-[40px] border border-white/60 bg-white p-10 shadow-[0_30px_70px_-34px_rgba(255,255,255,0.88)]">
        <div className="grid gap-8 lg:grid-cols-[1fr_0.85fr]">
          <div className="space-y-8">
            <div className="flex items-start gap-6">
              <div className="h-32 w-32 rounded-3xl bg-white" />
              <div className="flex-1 space-y-4">
                <div className="h-6 w-1/2 rounded-full bg-slate-200" />
                <div className="h-4 w-1/3 rounded-full bg-slate-200" />
                <div className="h-4 w-full rounded-full bg-slate-200" />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={`chip-${index}`} className="h-10 rounded-2xl bg-slate-100/80" />
              ))}
            </div>
          </div>
          <div className="h-64 rounded-[32px] bg-white shadow-inner" />
        </div>
      </div>
      <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr]">
        <div className="space-y-6 rounded-[32px] border border-white/60 bg-white p-8 shadow-[0_24px_54px_-24px_rgba(255,255,255,0.85)]">
          <div className="h-5 w-36 rounded-full bg-slate-200" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={`info-${index}`} className="h-4 rounded-full bg-slate-100/90" />
            ))}
          </div>
        </div>
        <div className="space-y-4 rounded-[32px] border border-white/60 bg-white p-8 shadow-[0_26px_60px_-26px_rgba(255,255,255,0.85)]">
          <div className="h-6 w-40 rounded-full bg-slate-200" />
          {Array.from({ length: 3 }).map((_, sectionIndex) => (
            <div key={`session-${sectionIndex}`} className="space-y-3 rounded-3xl border border-white/60 bg-white p-5">
              <div className="h-4 w-1/3 rounded-full bg-slate-100" />
              <div className="h-3 w-1/2 rounded-full bg-slate-100" />
              <div className="h-10 rounded-2xl bg-primary/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  const renderError = () => (
    <div className="flex flex-col items-center gap-4 rounded-[32px] border border-destructive/30 bg-white p-12 text-center shadow-[0_26px_60px_-26px_rgba(255,255,255,0.85)]">
      <Users className="h-12 w-12 text-destructive" />
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">Không thể dữ liệu gia sư</h2>
        <p className="text-sm text-slate-600">
          {error instanceof Error
            ? error.message
            : "Đã có lỗi bất ngờ xảy ra. Vui lòng thử lại sau ít phút."}
        </p>
      </div>
      <Button
        type="button"
        onClick={() => refetch()}
        className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Thử tải lại
      </Button>
    </div>
  )

  const renderNotFound = () => (
    <div className="flex flex-col items-center gap-4 rounded-[32px] border border-white/70 bg-white p-12 text-center shadow-[0_26px_60px_-26px_rgba(255,255,255,0.85)]">
      <GraduationCap className="h-12 w-12 text-primary" />
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">Gia sư không tồn tại</h2>
        <p className="text-sm text-slate-600">
          Có thể hồ sơ đã bị gỡ hoặc liên kết không còn hiệu lực. Bạn hãy quay lại danh sách để tiếp tục lựa chọn.
        </p>
      </div>
      <Button asChild type="button" variant="outline" className="gap-2 border-primary/50 text-primary hover:bg-primary/10">
        <Link href="/tutor">
          <ArrowLeft className="h-4 w-4" />
          Quay về danh sách gia sư
        </Link>
      </Button>
    </div>
  )

  const renderSessionList = (): ReactNode => {
    if (isLoadingSessions) {
      return (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-3xl border border-orange-100 bg-white/90 p-8 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-slate-500">Đang tải lịch dạy phù hợp, vui lòng chờ trong giây lát…</p>
        </div>
      )
    }

    if (isErrorSessions) {
      const message = sessionsError instanceof Error ? sessionsError.message : "Không thể tải lịch dạy."
      return (
        <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-8 text-center text-rose-600">
          <p className="text-sm">{message}</p>
          <Button
            type="button"
            variant="outline"
            className="mt-5 gap-2 border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
            onClick={() => refetchSessions()}
          >
            <RefreshCw className="h-4 w-4" />
            Thử tải lại
          </Button>
        </div>
      )
    }

    if (sessions.length === 0) {
      return (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-orange-50/60 p-10 text-center text-sm text-slate-600">
          <p className="font-semibold text-slate-800">Chưa có buổi học phù hợp với bộ lọc hiện tại</p>
          <p className="mt-2">Hãy thay đổi điều kiện lọc hoặc quay lại sau khi gia sư mở thêm lịch dạy.</p>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-slate-500">
            Tìm thấy
            <span className="mx-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-600 shadow-sm">
              {totalSessions} buổi
            </span>
            theo yêu cầu của bạn.
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetchSessions()}
            className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
          >
            <RefreshCw className={isFetchingSessions ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            Làm mới
          </Button>
        </div>

        <div className="space-y-5">
          {sessions.map((session) => {
            const isSelected = Boolean(selectedSessionsMap[session.id])
            return (
              <div
                key={session.id}
                className={cn(
                  "relative overflow-hidden rounded-3xl border-2 px-6 py-6 transition-all",
                  isSelected
                    ? "border-orange-400 bg-primary/5 shadow-[0_26px_60px_-28px_rgba(255,255,255,0.88)]"
                    : "border-orange-200 bg-white shadow-[0_22px_48px_-26px_rgba(255,255,255,0.82)] hover:border-orange-300 hover:bg-primary/5",
                )}
              >
                <div className="absolute right-6 top-2">
                  {isSelected ? <CheckCircle2 className="h-5 w-5 text-primary" /> : null}
                </div>
                <div className="relative z-[1] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-base font-semibold text-slate-900">{session.name}</p>
                      <p className="text-xs uppercase tracking-[0.2em] text-orange-500">
                        {session.subjectName || "Môn học đang cập nhật"}
                      </p>
                    </div>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-600">
                      {formatSessionDate(session.date)}
                    </span>
                  </div>
                  <div className="grid gap-4 text-sm text-slate-600 md:grid-cols-2">
                    <div className="rounded-2xl border border-white/60 bg-white p-4">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                        <Clock className="h-4 w-4" />
                        Khung giờ
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-900">
                        {formatTimeLabel(session.startHour)} - {formatTimeLabel(session.endHour)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/60 bg-white p-4">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-600">
                        <Coins className="h-4 w-4" />
                        Học phí
                      </p>
                      <p className="mt-2 text-base font-semibold text-emerald-600">
                        {formatCurrency(session.price)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/60 bg-white p-4">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <CalendarClock className="h-4 w-4" />
                        Ngày học
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-900">{formatSessionDate(session.date)}</p>
                    </div>
                    <div className="rounded-2xl border border-white/60 bg-white p-4">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                        <MapPin className="h-4 w-4" />
                        Hình thức
                      </p>
                      <p className="mt-2 text-base font-semibold text-slate-800">{tutorAddress}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => toggleSessionSelection(session)}
                    disabled={bookSessionsMutation.isPending}
                    className={cn(
                      "mt-4 w-full rounded-2xl py-3 text-sm font-semibold cursor-pointer",
                      isSelected ? "bg-emerald-500 hover:bg-emerald-500/90" : "bg-primary hover:bg-primary/90",
                      bookSessionsMutation.isPending && "cursor-wait opacity-80",
                    )}
                    data-selected={isSelected}
                  >
                    {isSelected ? "Đã chọn buổi học này" : "Đặt lịch buổi này"}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-orange-200 bg-white/90 px-5 py-3 text-sm text-slate-600">
          <div>
            Trang <span className="font-semibold text-slate-800">{currentPage}</span> / {totalPages}
            <span className="ml-2 text-xs text-slate-500">(tổng {totalSessions} buổi)</span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handleGoPrevPage}
              disabled={currentPage === 1 || isFetchingSessions || isLoadingSessions}
            >
              <ArrowLeft className="h-4 w-4" />
              Trang trước
            </Button>
            <Button
              type="button"
              variant="outline"
              className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handleGoNextPage}
              disabled={currentPage >= totalPages || isFetchingSessions || isLoadingSessions}
            >
              Trang sau
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  let pageBody: ReactNode

  if (isLoading) {
    pageBody = renderLoading()
  } else if (isError) {
    pageBody = renderError()
  } else if (shouldShowNotFound) {
    pageBody = renderNotFound()
  } else if (!data) {
    pageBody = null
  } else {
    const visibleImageAttachmentIndexes = imageAttachmentIndexes.slice(0, ATTACHMENT_PREVIEW_LIMIT)
    const hiddenAttachmentCount = Math.max(0, imageAttachmentIndexes.length - visibleImageAttachmentIndexes.length)
    pageBody = (
      <div className="space-y-12">
        <div className="relative overflow-hidden rounded-[40px] border border-white/70 bg-white p-12 shadow-[0_30px_72px_-30px_rgba(255,255,255,0.92)] backdrop-blur">
          <div className="pointer-events-none absolute -left-32 top-0 h-72 w-72 rounded-full bg-white blur-3xl" />
          <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-white/60 blur-[120px]" />
          <div className="relative z-[1] grid gap-10 xl:grid-cols-[1.15fr_0.85fr] xl:items-center">
            <div className="space-y-8">
              <div className="flex flex-wrap items-start gap-6">
                <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-[28px] border border-white/80 bg-white shadow-[0_22px_48px_-24px_rgba(255,255,255,0.85)]">
                  {data.avatar ? (
                    <Image
                      src={data.avatar}
                      alt={displayName}
                      fill
                      className="object-cover"
                      priority
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-white text-4xl font-semibold text-primary">
                      {displayInitials}
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-white px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    Gia sư cao cấp
                  </div>
                  <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">
                    {displayName}
                  </h1>
                  <p className="text-sm text-slate-600 sm:text-base">
                    {data.description?.trim() || "Gia sư Edufy cam kết đồng hành cùng học viên trên từng chặng đường chinh phục tri thức."}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                    <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-white px-3 py-1 text-primary">
                      <Users className="h-4 w-4" />
                      {data.address?.trim() || "Dạy online toàn quốc"}
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-emerald-600">
                      <Coins className="h-4 w-4" />
                      {describePriceRange(data)}
                    </div>
                    {typeof data.rating === "number" && (
                      <div className="inline-flex items-center gap-2 rounded-full border border-yellow-200 bg-white px-3 py-1 text-yellow-700">
                        <Star className="h-4 w-4" />
                        {data.rating.toFixed(1)} / 5.0
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleContactTutor}
                      disabled={!tutorUsername}
                      className="gap-2 rounded-2xl border border-primary/40 bg-white px-5 py-2 text-primary shadow-[0_14px_28px_-22px_rgba(255,255,255,0.8)] transition hover:border-primary/60 hover:bg-primary/5 cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Nhắn tin
                    </Button>
                    {!isAuthenticated && (
                      <span className="text-xs text-slate-400">Đăng nhập để trò chuyện cùng gia sư</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {data.subjects.length > 0 ? (
                  data.subjects.map((subject) => (
                    <span
                      key={subject.id}
                      className="inline-flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 px-5 py-2 text-sm font-semibold text-primary"
                    >
                      <BookOpenCheck className="h-4 w-4" />
                      {subject.name}
                    </span>
                  ))
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-primary/40 px-5 py-2 text-sm text-primary">
                    <BookOpenCheck className="h-4 w-4" />
                    Gia sư đang cập nhật danh sách môn giảng dạy
                  </span>
                )}
              </div>

              <div className="rounded-3xl border border-primary/15 bg-primary/5 p-6 shadow-[0_30px_70px_-45px_rgba(255,255,255,0.95)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-primary">Chứng chỉ</p>
                  </div>
                  <span className="rounded-full border border-white/70 bg-white px-3 py-1 text-xs text-slate-500">
                    {attachments.length} tài liệu
                  </span>
                </div>
                {attachments.length > 0 ? (
                  <>
                    {imageAttachmentIndexes.length > 0 ? (
                      <div className="mt-4 grid gap-3 sm:grid-cols-3">
                        {visibleImageAttachmentIndexes.map((attachmentIndex, entryOrder) => {
                          const link = attachments[attachmentIndex]
                          const isLastPreviewWithMore =
                            entryOrder === visibleImageAttachmentIndexes.length - 1 && hiddenAttachmentCount > 0

                          return (
                            <button
                              type="button"
                              key={`${link}-${attachmentIndex}`}
                              onClick={() => handleOpenAttachmentViewer(attachmentIndex)}
                              className="group flex flex-col gap-2 text-left cursor-pointer"
                              aria-label={`Xem chứng chỉ ${entryOrder + 1}`}
                            >
                              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/70 bg-white shadow-[0_22px_50px_-30px_rgba(255,255,255,0.9)]">
                                <Image
                                  src={link}
                                  alt={`Chứng chỉ ${entryOrder + 1}`}
                                  fill
                                  sizes="(max-width: 768px) 100vw, 33vw"
                                  className="object-cover transition duration-300 group-hover:scale-[1.02]"
                                  unoptimized
                                />
                                {isLastPreviewWithMore ? (
                                  <div className="absolute inset-0 z-[2] flex flex-col items-center justify-center bg-slate-950/60 text-white">
                                    <span className="text-xs uppercase tracking-[0.3em] text-white/80">+{hiddenAttachmentCount}</span>
                                    <span className="text-lg font-semibold">Chứng chỉ khác</span>
                                  </div>
                                ) : null}
                              </div>
                              <span className="text-sm font-semibold text-slate-800">
                                Chứng chỉ {entryOrder + 1}
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    ) : null}

                    {nonImageAttachmentIndexes.length > 0 ? (
                      <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-white/70 p-4">
                        <div className="space-y-2">
                          {nonImageAttachmentIndexes.map((attachmentIndex, order) => {
                            const link = attachments[attachmentIndex]
                            const fileName =
                              getAttachmentFileName(link) ?? `Tài liệu tải xuống ${order + 1}`
                            const extensionLabel = getAttachmentExtension(link)?.toUpperCase() ?? "FILE"

                            return (
                              <button
                                type="button"
                                key={`${link}-${attachmentIndex}`}
                                onClick={() => handleDownloadAttachment(attachmentIndex)}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-700 transition hover:border-primary/40 hover:bg-primary/5 cursor-pointer"
                                aria-label={`Tải xuống ${fileName}`}
                              >
                                <div>
                                  <p className="font-semibold text-slate-900">{fileName}</p>
                                  <p className="text-xs text-slate-500">Định dạng {extensionLabel}</p>
                                </div>
                                <Download className="h-5 w-5 text-primary" />
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="mt-4 rounded-2xl border border-dashed border-primary/30 bg-white/60 px-4 py-3 text-sm text-slate-500">
                    Gia sư đang bổ sung thêm chứng chỉ minh chứng.
                  </div>
                )}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[32px] border border-white/70 bg-white p-10 shadow-[0_28px_68px_-32px_rgba(255,255,255,0.88)]">
              <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-white/60 blur-3xl" />
              <div className="pointer-events-none absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-white/50 blur-[100px]" />
              <div className="relative z-[1] space-y-6">
                <h2 className="text-xl font-semibold text-slate-900">Hồ sơ chuyên sâu</h2>
                <div className="grid gap-4 text-sm text-slate-600">
                  <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-primary" />
                    <span>
                      <span className="font-semibold text-slate-800">Kinh nghiệm:</span> {data.description ? "Đã có minh chứng giảng dạy chuyên sâu" : "Đội ngũ Edufy đang thẩm định thêm thông tin"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <MapPin className="h-4 w-4 text-orange-500" />
                    <span>
                      <span className="font-semibold text-slate-800">Địa điểm linh hoạt:</span> {data.address?.trim() || "Online / toàn quốc"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CalendarClock className="h-4 w-4 text-primary" />
                    <span>
                      <span className="font-semibold text-slate-800">Lịch học linh động:</span> Sắp xếp tối đa theo nhu cầu học viên
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Coins className="h-4 w-4 text-emerald-500" />
                    <span>
                      <span className="font-semibold text-slate-800">Học phí dự kiến:</span> {describePriceRange(data)}
                    </span>
                  </div>
                  {(data.email || data.phoneNumber) && (
                    <div className="flex flex-col gap-2 rounded-2xl border border-primary/20 bg-primary/5 p-5 text-sm text-primary">
                      <p className="font-semibold text-slate-800">Kênh liên hệ trực tiếp</p>
                      {data.phoneNumber && <span>SĐT: {data.phoneNumber}</span>}
                      {data.email && <span>Email: {data.email}</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-10 xl:grid-cols-[1.05fr_0.85fr]">
          <div className="space-y-6 rounded-[32px] border border-white/70 bg-white p-10 shadow-[0_26px_60px_-26px_rgba(255,255,255,0.85)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Lịch học khả dụng</h2>
                <p className="text-sm text-slate-500">Lọc nhanh để tìm các buổi học phù hợp nhất với nhu cầu của bạn.</p>
              </div>
              <span className="text-sm text-slate-500">Chọn buổi phù hợp để giữ chỗ ngay</span>
            </div>

            <div className="rounded-3xl border border-white/70 bg-white p-6 shadow-[0_28px_56px_-36px_rgba(3,7,18,0.12)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Bộ lọc buổi học</h3>
                  <p className="text-sm text-slate-500">Điều chỉnh điều kiện để xem đúng lịch dạy bạn đang cần.</p>
                </div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                  <Filter className="h-4 w-4" />
                  {hasActiveFilters ? "Đã tuỳ chỉnh" : "Mặc định"}
                </div>
              </div>

              <form className="mt-6 space-y-6" onSubmit={handleApplyFilterSubmit}>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="session-name">Tên buổi học</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <Input
                        id="session-name"
                        placeholder="Ví dụ: Toán nâng cao"
                        value={filterFormState.name}
                        onChange={(event) => setFilterFormState((prev) => ({ ...prev, name: event.target.value }))}
                        className="pl-9"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-subject">Môn học</Label>
                    <FilterSelect
                      id="session-subject"
                      value={filterFormState.subjectId}
                      onChange={(nextValue) => setFilterFormState((prev) => ({ ...prev, subjectId: nextValue }))}
                      options={subjectFilterOptions}
                      placeholder="Chọn môn học"
                      disabled={isLoadingSubjects}
                      isLoading={isLoadingSubjects}
                      errorText={isErrorSubjects ? "Không thể tải danh sách môn học" : undefined}
                      icon={<GraduationCap className="h-4 w-4 text-primary" />}
                    />
                    <p className="text-xs text-slate-500">{selectedSubjectHelper}</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-start-date">Từ ngày</Label>
                    <Input
                      id="session-start-date"
                      type="date"
                      value={filterFormState.startDate}
                      onChange={(event) => setFilterFormState((prev) => ({ ...prev, startDate: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-end-date">Đến ngày</Label>
                    <Input
                      id="session-end-date"
                      type="date"
                      value={filterFormState.endDate}
                      onChange={(event) => setFilterFormState((prev) => ({ ...prev, endDate: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-start-hour">Từ giờ</Label>
                    <Input
                      id="session-start-hour"
                      type="time"
                      value={filterFormState.startHour}
                      onChange={(event) => setFilterFormState((prev) => ({ ...prev, startHour: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-end-hour">Đến giờ</Label>
                    <Input
                      id="session-end-hour"
                      type="time"
                      value={filterFormState.endHour}
                      onChange={(event) => setFilterFormState((prev) => ({ ...prev, endHour: event.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-min-price">Giá tối thiểu</Label>
                    <Input
                      id="session-min-price"
                      inputMode="numeric"
                      placeholder="Ví dụ: 150.000"
                      value={filterFormState.minPrice}
                      onChange={(event) => setFilterFormState((prev) => ({ ...prev, minPrice: formatVndInput(event.target.value) }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-max-price">Giá tối đa</Label>
                    <Input
                      id="session-max-price"
                      inputMode="numeric"
                      placeholder="Ví dụ: 2.000.000"
                      value={filterFormState.maxPrice}
                      onChange={(event) => setFilterFormState((prev) => ({ ...prev, maxPrice: formatVndInput(event.target.value) }))}
                    />
                  </div>
                </div>

                {priceError ? <p className="text-sm text-rose-500">{priceError}</p> : null}

                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer" disabled={Boolean(priceError)}>
                    Áp dụng bộ lọc
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
                    onClick={handleResetFilters}
                  >
                    Xoá bộ lọc
                  </Button>
                </div>
              </form>
            </div>

            {renderSessionList()}
          </div>

          <aside className="space-y-6 rounded-[32px] border border-white/70 bg-white p-10 shadow-[0_26px_60px_-26px_rgba(255,255,255,0.8)]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Phiếu đặt lịch</h2>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                {selectedSessions.length} buổi đã chọn
              </span>
            </div>
            {selectedSessions.length > 0 ? (
              <div className="space-y-5">
                <div className="space-y-4">
                  {selectedSessions.map((session, order) => (
                    <div
                      key={session.id || `${session.name}-${order}`}
                      className="rounded-3xl border border-primary/30 bg-primary/5 p-6 text-sm text-primary"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-lg font-semibold text-slate-900">{session.name}</p>
                          <p className="text-xs uppercase tracking-[0.2em] text-orange-500">
                            {session.subjectName || "Môn học đang cập nhật"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSessionSelection(session)}
                          className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Bỏ chọn
                        </button>
                      </div>
                      <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
                        <div className="flex items-center gap-2">
                          <CalendarClock className="h-4 w-4 text-primary" />
                          <span>{formatSessionDate(session.date)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-primary" />
                          <span>
                            {formatTimeLabel(session.startHour)} - {formatTimeLabel(session.endHour)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Coins className="h-4 w-4 text-emerald-600" />
                          <span>{formatCurrency(session.price)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-slate-500" />
                          <span>{tutorAddress}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {totalSelectedPrice != null && (
                  <div className="flex items-center justify-between rounded-3xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
                    <span className="font-semibold text-slate-800">Tổng học phí dự kiến</span>
                    <span className="text-base font-bold text-primary">{formatCurrency(totalSelectedPrice)}</span>
                  </div>
                )}
                <Button
                  type="button"
                  onClick={handleBookSessions}
                  disabled={!canBook}
                  className="w-full gap-2 rounded-2xl bg-primary py-3 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                >
                  {bookSessionsMutation.isPending ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5" />
                  )}
                  {bookSessionsMutation.isPending ? "Đang đặt lịch..." : `Xác nhận giữ chỗ ${selectedSessions.length} buổi`}
                </Button>
                <p className="text-xs text-slate-500">
                  Edufy sẽ liên hệ trong vòng 24 giờ để chốt lịch học chi tiết và hướng dẫn bước thanh toán.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-sm text-slate-600">
                <p>Hãy chọn ít nhất một buổi học ở danh sách bên trái để hoàn tất đặt lịch.</p>
                <div className="rounded-3xl border border-dashed border-primary/40 bg-primary/5 p-6 text-primary">
                  <Users className="h-5 w-5" />
                  <p className="mt-3 text-sm">
                    Edufy sẽ ưu tiên giữ chỗ cho học viên đăng ký sớm. Chọn lịch ngay để không bỏ lỡ buổi học phù hợp nhất.
                  </p>
                </div>
                <Button disabled className="w-full rounded-2xl py-3 text-base font-semibold">
                  Chọn lịch trước để tiếp tục
                </Button>
              </div>
            )}
          </aside>
        </div>
        <TutorFeedbackSection tutorId={id} />
        <TutorRecommendationList userId={user?.id ?? null} currentTutorId={id} />
      </div>
    )
  }

  return (
    <>
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.2),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.3),transparent_65%)]" />
          <div className="relative z-[1] pt-20">
            <section className="container mx-auto px-4">
              <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Button asChild type="button" variant="outline" className="gap-2 border-primary/40 text-primary hover:bg-primary/10">
                    <Link href="/tutor">
                      <ArrowLeft className="h-4 w-4" />
                      Quay lại danh sách
                    </Link>
                  </Button>
                  <Button
                    asChild
                    type="button"
                    variant="secondary"
                    className="gap-2 rounded-2xl border border-orange-200 bg-white text-orange-600 shadow-[0_10px_24px_-16px_rgba(249,115,22,0.4)] hover:border-orange-300 hover:bg-orange-50"
                  >
                    <Link href={`/tutor/preview/${id}`}>
                      <Sparkles className="h-4 w-4" />
                      Xem hồ sơ gia sư
                    </Link>
                  </Button>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm text-slate-600 shadow-[0_18px_40px_-20px_rgba(255,255,255,0.8)]">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Hồ sơ gia sư nổi bật của Edufy
                </div>
              </div>

              {pageBody}
            </section>
          </div>
        </section>
      </main>
      <Footer />

      {shouldShowAttachmentViewer ? (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/80 px-4 py-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Xem tài liệu ${viewerDisplayIndex}`}
          onClick={handleCloseAttachmentViewer}
        >
          <div
            className="relative w-full max-w-5xl rounded-[32px] bg-white/95 p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.4em] text-primary">Chứng chỉ</p>
                <p className="text-base font-semibold text-slate-900">
                  Tài liệu {viewerDisplayIndex}/{Math.max(totalImageAttachments, 1)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseAttachmentViewer}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:text-slate-700 cursor-pointer"
                aria-label="Đóng xem tài liệu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 relative h-[60vh] w-full overflow-hidden rounded-3xl bg-slate-100">
              {currentAttachment ? (
                <Image
                  src={currentAttachment}
                  alt={`Chứng chỉ ${viewerDisplayIndex}`}
                  fill
                  sizes="(max-width: 768px) 100vw, 60vw"
                  className="object-contain"
                  unoptimized
                />
              ) : null}

              {canNavigateAttachments ? (
                <>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      handlePreviousAttachment()
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-slate-700 shadow-lg transition hover:bg-white cursor-pointer"
                    aria-label="Xem tài liệu trước"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      handleNextAttachment()
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-3 text-slate-700 shadow-lg transition hover:bg-white cursor-pointer"
                    aria-label="Xem tài liệu tiếp theo"
                  >
                    <ArrowRight className="h-5 w-5" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {bookingSuccess && isQrPopupVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={handleHideQrPopup}
          />
          <div className="relative z-[1] mx-4 w-full max-w-lg overflow-hidden rounded-[36px] border border-primary/10 bg-gradient-to-b from-[#fff4dd] via-white to-white">
            <div className="flex flex-col items-center gap-6 px-8 py-10 text-center sm:px-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.35em] text-primary">
                <QrCode className="h-4 w-4" />
                VietQR
              </div>
              <div className="space-y-3">
                <h3 className="text-2xl font-bold text-slate-900">Sẵn sàng thanh toán</h3>
                <p className="text-sm text-slate-600">Quét mã VietQR bên dưới để hoàn tất thanh toán giữ chỗ.</p>
              </div>

              <div className="flex w-full justify-center">
                <div className="rounded-[36px] border border-primary/10 bg-white p-7 shadow-[0_18px_50px_-24px_rgba(252,165,3,0.25)]">
                  <Image
                    src={bookingSuccess.qrDataURL}
                    alt="Mã VietQR thanh toán giữ chỗ"
                    width={520}
                    height={520}
                    className="h-[24rem] w-[24rem] max-w-full object-contain"
                    unoptimized
                  />
                </div>
              </div>

              {typeof qrCountdown === "number" ? (
                <div className="rounded-xl bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700 border border-amber-300 shadow-sm">
                  Mã QR sẽ hết hạn sau {qrCountdown}s
                </div>
              ) : null}

              <div className="flex w-full flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  onClick={handleCopyQrCode}
                  className="flex-1 gap-2 rounded-2xl bg-primary py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 cursor-pointer"
                >
                  <Copy className="h-4 w-4" />
                  Sao chép nội dung VietQR
                </Button>
                <Button
                  asChild
                  type="button"
                  variant="outline"
                  className="flex-1 gap-2 rounded-2xl border-primary/40 py-3 text-sm font-semibold text-primary hover:bg-primary/10"
                >
                  <a href={bookingSuccess.qrDataURL} download="vietqr-edufy.png">
                    <Download className="h-4 w-4" />
                    Tải ảnh mã QR
                  </a>
                </Button>
              </div>

              <div className="space-y-1 text-xs text-slate-500">
                <p>Edufy sẽ giữ chỗ ngay khi giao dịch hoàn tất.</p>
                <p>Liên hệ đội ngũ hỗ trợ nếu bạn cần xác nhận trạng thái.</p>
                <p className="text-rose-600">
                  Lưu ý: Khi mã QR đã hết hạn, vui lòng không chuyển khoản vì giao dịch có thể không được ghi nhận.
                </p>
              </div>

              <Button
                type="button"
                variant="destructive"
                disabled={cancelQrBookingMutation.isPending}
                onClick={() => setShowCancelBookingConfirm(true)}
                className="w-full gap-2 rounded-2xl py-3 text-sm font-semibold text-white hover:bg-destructive/90 disabled:text-white/80 cursor-pointer"
              >
                {cancelQrBookingMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang huỷ đơn hàng...
                  </>
                ) : (
                  "Huỷ đơn hàng"
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={handleHideQrPopup}
                className="w-full rounded-2xl border border-transparent py-3 text-sm font-semibold text-slate-600 hover:border-slate-200 hover:bg-slate-100 cursor-pointer"
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}

      {bookingSuccess && !isQrPopupVisible && qrCountdown != null && qrCountdown > 0 ? (
        <button
          type="button"
          onClick={handleShowQrPopup}
          aria-label="Hiển thị lại mã QR VietQR"
          className="fixed bottom-6 right-6 z-40 flex max-w-xs items-center gap-3 rounded-2xl border border-primary/30 bg-white/95 px-5 py-4 text-left shadow-[0_24px_60px_-30px_rgba(14,165,233,0.6)] transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10 cursor-pointer"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <QrCode className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">Hiển thị lại mã QR</p>
            <p className="text-xs text-slate-500">Mã sẽ hết hạn sau {qrCountdown}s</p>
          </div>
        </button>
      ) : null}

      {paymentSuccessMessage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setPaymentSuccessMessage(null)}
          />
          <div className="relative z-[1] mx-4 w-full max-w-md overflow-hidden rounded-[32px] border border-emerald-100 bg-white shadow-[0_26px_60px_-26px_rgba(16,185,129,0.45)]">
            <div className="flex flex-col items-center gap-6 px-8 py-10 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-slate-900">Chuyển khoản thành công</h3>
                <p className="text-sm text-slate-600">{paymentSuccessMessage}</p>
                <p className="text-xs text-slate-500">Edufy sẽ sớm cập nhật lịch học sau khi xác nhận giao dịch.</p>
              </div>
              <Button
                type="button"
                onClick={() => setPaymentSuccessMessage(null)}
                className="w-full rounded-2xl bg-emerald-500 py-3 text-sm font-semibold text-white hover:bg-emerald-500/90 cursor-pointer"
              >
                Đóng
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={handleConfirmBooking}
        title="Xác nhận đặt lịch"
        description={
          <div className="space-y-3">
            <p>
              Bạn đang đặt <strong className="font-semibold text-slate-900">{selectedSessions.length} buổi học</strong> với gia sư{" "}
              <strong className="font-semibold text-slate-900">{displayName}</strong>.
            </p>
            {totalSelectedPrice != null && (
              <p className="text-base font-medium text-primary">
                Tổng học phí: {formatCurrency(totalSelectedPrice)}
              </p>
            )}
            <p className="text-xs text-slate-500">
              Edufy sẽ liên hệ để xác nhận chi tiết buổi học với bạn.
            </p>
          </div>
        }
        confirmText="Xác nhận đặt lịch"
        cancelText="Huỷ"
        isLoading={bookSessionsMutation.isPending}
      />

      <ConfirmDialog
        isOpen={showCancelBookingConfirm}
        onClose={() => setShowCancelBookingConfirm(false)}
        onConfirm={() =>
          cancelQrBookingMutation.mutate(undefined, {
            onSettled: () => setShowCancelBookingConfirm(false),
          })
        }
        title="Huỷ đơn hàng"
        description={
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Bạn có chắc chắn hủy không</p>
          </div>
        }
        confirmText="Đồng ý huỷ"
        cancelText="Không"
        isLoading={cancelQrBookingMutation.isPending}
      />
    </>
  )
}

type FilterSelectOption = { value: string; label: string }

type FilterSelectProps = {
  id: string
  value: string
  onChange: (value: string) => void
  options: FilterSelectOption[]
  placeholder: string
  disabled?: boolean
  isLoading?: boolean
  emptyText?: string
  errorText?: string
  icon?: ReactNode
}

const FilterSelect = ({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  isLoading = false,
  emptyText = "Không có dữ liệu phù hợp.",
  errorText,
  icon,
}: FilterSelectProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const listboxId = `${id}-listbox`

  const selectedOption = options.find((option) => option.value === value) ?? null

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [isOpen])

  useEffect(() => {
    if (disabled) {
      setIsOpen(false)
    }
  }, [disabled])

  const handleToggle = () => {
    if (disabled) {
      return
    }
    setIsOpen((previous) => !previous)
  }

  const handleSelect = (optionValue: string) => {
    onChange(optionValue)
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className="relative">
      {icon ? (
        <span className="pointer-events-none absolute left-4 top-1/2 z-[1] -translate-y-1/2" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <button
        id={id}
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        className={`relative flex w-full items-center gap-3 rounded-2xl border bg-white/95 py-3 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50 ${icon ? "pl-11" : "pl-4"
          } pr-12 ${disabled ? "border-slate-200" : "border-slate-200 hover:border-orange-200"}`}
      >
        <span className="truncate text-left">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown className={`absolute right-4 h-4 w-4 transition ${isOpen ? "rotate-180" : "rotate-0"}`} />
      </button>
      {isOpen ? (
        <div
          id={listboxId}
          role="listbox"
          className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-xl"
        >
          {isLoading ? (
            <div className="flex items-center gap-2 px-4 py-3 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang tải dữ liệu…
            </div>
          ) : errorText ? (
            <div className="px-4 py-3 text-sm text-rose-500">{errorText}</div>
          ) : options.length === 0 ? (
            <div className="px-4 py-3 text-sm text-slate-500">{emptyText}</div>
          ) : (
            <ul>
              {options.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    className={`flex w-full items-center justify-between px-4 py-3 text-sm ${option.value === value ? "bg-orange-50 text-orange-600" : "text-slate-700 hover:bg-orange-50/60"
                      }`}
                    onClick={() => handleSelect(option.value)}
                  >
                    <span>{option.label}</span>
                    {option.value === value ? <CheckCircle2 className="h-4 w-4 text-orange-500" /> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}

export default TutorDetailPage
