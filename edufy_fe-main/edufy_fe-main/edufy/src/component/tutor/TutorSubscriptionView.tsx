"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import axios from "axios"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

import { Button } from "@/src/component/ui/Button"
import subscriptionService from "@/src/service/subscription"
import contractApi from "@/src/service/tutor-contact-signing/contact"
import type {
  SubscriptionPlan,
  TutorSubscriptionEligibility,
  TutorSubscriptionQrResponse,
} from "@/src/type/subscription"

interface TutorSubscriptionViewProps {
  tutorId: string | null
  emailFromLink?: string | null
  tokenFromLink?: string | null
  onQrGenerated?: (data: TutorSubscriptionQrResponse) => void
  onSubscriptionActivated?: () => void
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value)

const buildPlanHighlights = (plan: SubscriptionPlan) => [
  `${plan.durationMonths} tháng hiệu lực`,
  `${plan.weeklyMaxSessions} buổi/tuần`,
  `Đặt cọc ${formatCurrency(plan.depositAmount)}`,
  `Tăng hạng tìm kiếm x${plan.searchBoostWeight}`,
]

const isActiveSubscription = (eligibility: TutorSubscriptionEligibility | null) => {
  return eligibility != null && eligibility.eligible === false && eligibility.reason === "SUBSCRIPTION_ALREADY_ACTIVE"
}

export default function TutorSubscriptionView({
  tutorId,
  emailFromLink,
  tokenFromLink,
  onQrGenerated,
  onSubscriptionActivated,
}: TutorSubscriptionViewProps) {
  const router = useRouter()
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [qrInfo, setQrInfo] = useState<TutorSubscriptionQrResponse | null>(null)
  const [eligibility, setEligibility] = useState<TutorSubscriptionEligibility | null>(null)
  const [eligibilityBlockedMessage, setEligibilityBlockedMessage] = useState<string | null>(null)
  const hasRedirectedAfterPaymentRef = useRef(false)
  const pollingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollAttemptsRef = useRef(0)
  const isActivatingRef = useRef(false)
  const redirectedToPasswordRef = useRef(false)

  const { data: plans, isLoading, isError, refetch } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: subscriptionService.getSubscriptionPlans,
    enabled: Boolean(tutorId),
  })

  const stopPolling = () => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current)
      pollingTimerRef.current = null
    }
  }

  const handleEligibilityError = (error: unknown) => {
    const blockWithMessage = (message?: string) => {
      setEligibilityBlockedMessage(
        message || "Hệ thống tạm thời không cho phép đăng ký subscription. Vui lòng liên hệ hỗ trợ."
      )
      stopPolling()
      return true
    }

    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      if (status === 409 || status === 410) {
        const message =
          (error.response?.data as any)?.message ||
          (error.response?.data as any)?.metadata?.message ||
          error.message
        return blockWithMessage(message)
      }
    }

    const rawMessage = error instanceof Error ? error.message : null
    if (rawMessage && rawMessage.toLowerCase().includes("hợp đồng hiệu lực")) {
      return blockWithMessage(rawMessage)
    }

    return false
  }

  const handleActivated = useCallback(async (options?: { forcePreview?: boolean }) => {
    if (hasRedirectedAfterPaymentRef.current || isActivatingRef.current) {
      return
    }
    isActivatingRef.current = true
    onSubscriptionActivated?.()

    try {
      const status = await contractApi.getTutorContractStatus(tutorId!)
      if (status?.contractId) {
        hasRedirectedAfterPaymentRef.current = true
        const params = new URLSearchParams()
        if (emailFromLink) params.set("email", emailFromLink)
        if (tokenFromLink) params.set("token", tokenFromLink)
        const duongDan = params.toString()
          ? `/sign/${status.contractId}?${params.toString()}`
          : `/sign/${status.contractId}`
        router.push(duongDan)
        return
      }
      toast.info("Đã nhận thanh toán nhưng chưa tìm thấy hợp đồng để ký. Vui lòng thử lại sau.")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Không thể tải thông tin hợp đồng sau khi thanh toán."
      toast.error(message)
    } finally {
      stopPolling()
      isActivatingRef.current = false
    }
  }, [onSubscriptionActivated, router, tutorId, emailFromLink, tokenFromLink])

  const buildRegisterUrl = useCallback(
    (contractIdOverride?: string | null) => {
      const params = new URLSearchParams()
      if (contractIdOverride) params.set("contractId", contractIdOverride)
      if (emailFromLink) params.set("email", emailFromLink)
      if (tokenFromLink) params.set("token", tokenFromLink)
      const query = params.toString()
      return query ? `/register/tutor?${query}` : "/register/tutor"
    },
    [emailFromLink, tokenFromLink],
  )

  const redirectToPasswordPage = useCallback(async () => {
    if (redirectedToPasswordRef.current || !tutorId) {
      return
    }
    redirectedToPasswordRef.current = true
    try {
      const status = await contractApi.getTutorContractStatus(tutorId)
      router.push(buildRegisterUrl(status?.contractId ?? undefined))
    } catch {
      router.push(buildRegisterUrl())
    }
  }, [buildRegisterUrl, router, tutorId])

  const handleEligibilityByReason = useCallback(
    async (result: TutorSubscriptionEligibility | null) => {
      if (!result) return false
      if (result.eligible) return false

      switch (result.reason) {
        case "CONTRACT_ALREADY_SIGNED":
          await redirectToPasswordPage()
          return true
        case "SUBSCRIPTION_ALREADY_ACTIVE":
          await handleActivated()
          return true
        default:
          return false
      }
    },
    [handleActivated, redirectToPasswordPage],
  )

  useEffect(() => {
    if (!tutorId) {
      return
    }

    let cancelled = false
    const fetchEligibility = async () => {
      try {
        const result = await subscriptionService.getTutorSubscriptionEligibility(tutorId)
        if (cancelled) return
        setEligibility(result)
        const daXuLy = await handleEligibilityByReason(result)
        if (!daXuLy && isActiveSubscription(result)) {
          await handleActivated()
        }
      } catch (error: any) {
        if (handleEligibilityError(error)) {
          return
        }
        // bỏ qua lỗi kiểm tra ban đầu
      }
    }

    void fetchEligibility()
    return () => {
      cancelled = true
    }
  }, [handleActivated, handleEligibilityByReason, tutorId])

  useEffect(() => {
    if (!selectedPlanId && plans && plans.length > 0) {
      setSelectedPlanId(plans[0].id)
    }
  }, [plans, selectedPlanId])

  useEffect(() => {
    hasRedirectedAfterPaymentRef.current = false
  }, [qrInfo?.tutorSubscription.purchaseTransactionId, tutorId])

  useEffect(() => {
    if (!tutorId || !qrInfo) {
      stopPolling()
      return
    }

    stopPolling()
    pollAttemptsRef.current = 0

    const poll = async () => {
      pollAttemptsRef.current += 1
      try {
        const result = await subscriptionService.getTutorSubscriptionEligibility(tutorId)
        setEligibility(result)
        const daXuLy = await handleEligibilityByReason(result)
        if (daXuLy) return
        if (isActiveSubscription(result)) {
          await handleActivated()
          return
        }
      } catch {
        // bỏ qua lỗi, tiếp tục poll
      }

      if (pollAttemptsRef.current >= 36) {
        stopPolling()
      }
    }

    pollingTimerRef.current = setInterval(poll, 3000)
    void poll()

    return () => {
      stopPolling()
    }
  }, [handleActivated, handleEligibilityByReason, qrInfo, tutorId])

  const selectedPlan = useMemo(
    () => plans?.find((plan) => plan.id === selectedPlanId) ?? null,
    [plans, selectedPlanId],
  )

  const { mutate, isPending } = useMutation({
    mutationFn: (planId: string) => {
      if (!tutorId) {
        throw new Error("Không tìm thấy thông tin tài khoản. Vui lòng đăng nhập lại.")
      }
      return subscriptionService.generateTutorSubscriptionQr({
        tutorId,
        planId,
      })
    },
    onSuccess: (data) => {
      setQrInfo(data)
      toast.success("Đã tạo mã QR đăng ký thành công.")
      onQrGenerated?.(data)
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể tạo mã QR đăng ký."
      toast.error(message)
    },
  })

  const handleGenerate = () => {
    if (!selectedPlanId) {
      toast.error("Vui lòng chọn một gói đăng ký trước khi tiếp tục.")
      return
    }
    mutate(selectedPlanId)
  }

  const handleCopyQrCode = async () => {
    if (!qrInfo?.qrCodeDTO.data.qrCode) {
      toast.error("Không tìm thấy mã QR để sao chép.")
      return
    }
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error("Trình duyệt không hỗ trợ sao chép.")
      return
    }
    try {
      await navigator.clipboard.writeText(qrInfo.qrCodeDTO.data.qrCode)
      toast.success("Đã sao chép mã QR vào bộ nhớ tạm.")
    } catch (error) {
      console.error(error)
      toast.error("Không thể sao chép mã QR. Vui lòng thử lại.")
    }
  }

  if (!tutorId) {
    return (
      <div className="rounded-3xl border border-orange-100 bg-white/90 p-6 shadow-sm">
        <p className="text-sm text-slate-600">
          Không tìm thấy thông tin tài khoản gia sư. Vui lòng đăng nhập lại để tiếp tục đăng ký.
        </p>
      </div>
    )
  }

  if (eligibilityBlockedMessage) {
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50/90 p-6 shadow-sm">
        <p className="text-sm font-semibold text-rose-700">Không thể tiếp tục đăng ký/khởi động gói.</p>
        <p className="mt-2 text-sm text-rose-600">{eligibilityBlockedMessage}</p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="rounded-3xl border border-orange-100 bg-white/90 p-6 shadow-sm">
        <p className="text-sm text-slate-600">Đang tải danh sách gói đăng ký...</p>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50/80 p-6 shadow-sm">
        <p className="text-sm font-semibold text-red-600">
          Không thể tải danh sách gói đăng ký. Vui lòng thử lại.
        </p>
        <Button className="mt-4 bg-red-500 text-white hover:bg-red-600" onClick={() => refetch()}>
          Thử lại
        </Button>
      </div>
    )
  }

  if (!plans || plans.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm">
        <p className="text-sm text-slate-600">Chưa có gói đăng ký nào được cấu hình. Vui lòng liên hệ quản trị viên.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 rounded-3xl border border-orange-100 bg-white/95 p-6 shadow-xl shadow-orange-100/40 backdrop-blur">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold text-slate-900">Chọn gói đăng ký dành cho gia sư</h2>
        <p className="text-sm text-slate-600">
          Hoàn tất đăng ký bằng cách quét mã QR. Gói sẽ được kích hoạt sau khi hệ thống ghi nhận thanh toán thành công.
        </p>
        {isActiveSubscription(eligibility) && (
          <p className="text-sm font-semibold text-emerald-600">
            Gói subscription đã được kích hoạt. Hệ thống đang chuyển bạn tới bước ký hợp đồng...
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => {
          const isSelected = selectedPlanId === plan.id
          const highlights = buildPlanHighlights(plan)

          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlanId(plan.id)}
              className={`flex h-full flex-col rounded-2xl border p-5 text-left transition ${isSelected
                ? "border-emerald-500 bg-emerald-50/80 shadow-md"
                : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/40"
                }`}
            >
              <div className="flex-1 space-y-2">
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {plan.code}
                </span>
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                <p className="text-sm text-slate-600">{plan.description}</p>
                <ul className="mt-3 space-y-1 text-sm text-slate-600">
                  {highlights.map((highlight) => (
                    <li key={highlight}>• {highlight}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  Hoàn tiền{" "}
                  {plan.refundAmountType === "PERCENT"
                    ? `${plan.refundAmountValue}%`
                    : formatCurrency(plan.refundAmountValue)}
                </span>
                <span className="text-lg font-semibold text-emerald-600">{formatCurrency(plan.depositAmount)}</span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-600 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-medium text-slate-700">
            {selectedPlan ? `Gói đã chọn: ${selectedPlan.name}` : "Chưa chọn gói đăng ký"}
          </p>
          {selectedPlan && (
            <p className="text-xs text-slate-500">
              Hạn đăng ký có thể hoàn tiền trong {selectedPlan.refundEligibilityDays} ngày kể từ thời điểm thanh toán.
            </p>
          )}
        </div>
        <Button
          className="bg-emerald-500 text-white hover:bg-emerald-600"
          disabled={!selectedPlanId || !tutorId || isPending}
          onClick={handleGenerate}
        >
          {isPending ? "Đang tạo mã QR..." : "Lấy mã QR thanh toán"}
        </Button>
      </div>

      {qrInfo && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-emerald-700">Thông tin thanh toán</p>
              <p className="text-sm text-emerald-600">{qrInfo.qrCodeDTO.desc}</p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-white px-3 py-1 text-xs font-medium text-emerald-700 shadow-sm">
                  Mã giao dịch: {qrInfo.tutorSubscription.purchaseTransactionId}
                </span>
                <Button
                  type="button"
                  className="bg-emerald-500 text-white hover:bg-emerald-600"
                  onClick={handleCopyQrCode}
                >
                  Sao chép mã QR
                </Button>
              </div>
              <p className="text-xs text-slate-500">
                Quét mã bằng ứng dụng ngân hàng hỗ trợ VietQR để hoàn tất đăng ký gói.
              </p>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-[30px] border border-emerald-100 bg-white p-4 shadow-[0_25px_60px_-35px_rgba(16,185,129,0.7)]">
                <img
                  src={qrInfo.qrCodeDTO.data.qrDataURL}
                  alt="Mã QR đăng ký gói gia sư"
                  className="h-[18rem] w-[18rem] max-w-full object-contain sm:h-[22rem] sm:w-[22rem]"
                />
              </div>
              <span className="max-w-[16rem] break-all text-center text-xs text-slate-500">
                {qrInfo.qrCodeDTO.data.qrCode}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
