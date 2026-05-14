"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, QrCode, RefreshCw, X } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import { Modal } from "@/src/component/admin/ui/modal"
import type { TutorPayrollPaymentInfo } from "@/src/type/payroll"

const ACCENT_COLOR = "#111827"
const BODY_TEXT_COLOR = "#374151"

const formatCurrencyValue = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value)

type TutorPayrollQrModalProps = {
  payrollId: string | null
  fallback?: {
    accountName?: string | null
    accountNumber?: string | null
    bankName?: string | null
    amount?: number | null
  }
  payment: TutorPayrollPaymentInfo | null
  isOpen: boolean
  isLoading: boolean
  error: string | null
  onClose: () => void
  onRetry: () => void
}

const TutorPayrollQrModal = ({ payrollId, fallback, payment, isOpen, isLoading, error, onClose, onRetry }: TutorPayrollQrModalProps) => {
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (!isOpen || !payment?.qrCode?.expiresIn) {
      setCountdown(0)
      return
    }
    const initial = Math.max(0, Math.round(payment.qrCode.expiresIn ?? 0))
    setCountdown(initial)
    if (initial <= 0) {
      return
    }
    const timer = window.setInterval(() => {
      setCountdown((current) => (current > 0 ? current - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isOpen, payment?.qrCode?.expiresIn])

  const qrImage = payment?.qrCode?.data?.qrDataURL ?? null
  const qrRawData = payment?.qrCode?.data?.qrCode ?? null

  const downloadButtonProps = useMemo(() => {
    if (!qrImage) {
      return null
    }
    return {
      href: qrImage,
      download: `qr-${payrollId ?? "payment"}.png`,
    }
  }, [qrImage, payrollId])

  if (!isOpen || !payrollId) {
    return null
  }

  const accountName = payment?.accountName ?? fallback?.accountName ?? "—"
  const accountNumber = payment?.accountNumber ?? fallback?.accountNumber ?? "—"
  const bankName = payment?.bankName ?? fallback?.bankName ?? "—"
  const amount = payment?.totalAmount ?? fallback?.amount ?? 0

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className="mx-auto w-full max-w-4xl rounded-[32px] border border-[#E5E7EB] bg-white p-0 shadow-[0_30px_80px_-32px_rgba(15,23,42,0.25)]"
      overlayClassName="fixed inset-0 h-full w-full bg-black/25"
    >
      <div className="relative max-h-[90vh] overflow-hidden rounded-[32px] bg-white">
        <div className="relative z-[1] space-y-6 overflow-y-auto p-8 text-slate-600">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">Mã {payrollId}</p>
              <h3 className="mt-3 text-3xl font-black text-slate-900">Mã QR thanh toán</h3>
              <p className="mt-2 text-sm text-slate-500">Dùng mã này để chuyển khoản nhanh tới gia sư.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#E5E7EB] bg-white/90 p-2 text-slate-500 shadow-sm transition hover:border-white/60 hover:text-slate-700"
                disabled={isLoading}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3" style={{ color: BODY_TEXT_COLOR }}>
              <Loader2 className="h-6 w-6 animate-spin" style={{ color: ACCENT_COLOR }} />
              <p>Đang tạo mã QR…</p>
            </div>
          ) : error ? (
            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 text-sm text-rose-600 shadow">
              <p>{error}</p>
              <div className="mt-4 flex justify-end">
                <Button size="sm" onClick={onRetry} className="rounded-xl border border-[#E5E7EB] bg-white px-4 text-slate-900">
                  Thử lại
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]" style={{ maxHeight: "75vh", overflowY: "auto" }}>
              <div className="rounded-[32px] border border-[#E5E7EB] bg-white p-6 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.3)]">
                <div>
                  <p className="text-xs text-slate-900">Chủ tài khoản</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{accountName}</p>
                </div>
                <p className="mt-6 text-3xl font-black text-slate-900">{formatCurrencyValue(amount)}</p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
                    <p className="text-xs text-slate-900">Ngân hàng</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{bankName}</p>
                  </div>
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
                    <p className="text-xs text-slate-900">Số tài khoản</p>
                    <p className="mt-2 font-mono text-lg font-semibold text-slate-900">{accountNumber}</p>
                  </div>
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
                    <p className="text-xs text-slate-900">Số tiền cần chuyển</p>
                    <p className="mt-2 text-base font-semibold text-slate-900">{formatCurrencyValue(amount)}</p>
                  </div>
                  <div className="rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3">
                    <p className="text-xs text-slate-900">Thời hạn mã QR</p>
                    <p className="mt-2 text-sm text-slate-700">
                      {countdown > 0 ? `Còn ${countdown}s trước khi hết hạn.` : "Không có thông tin hết hạn."}
                    </p>
                  </div>
                </div>
                <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#374151]">
                  <p>
                    <span className="font-semibold text-slate-900">Gợi ý:</span> tải mã QR hoặc dùng dữ liệu mã thô để chuyển khoản chính xác.
                  </p>
                </div>
                {!qrImage ? (
                  <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    <p>Không có ảnh QR, vui lòng sử dụng dữ liệu mã dưới đây:</p>
                    <pre className="mt-3 max-h-48 overflow-y-auto rounded-2xl bg-white p-4 text-xs text-slate-800">
                      {qrRawData ?? "Chưa có dữ liệu mã QR."}
                    </pre>
                  </div>
                ) : null}
              </div>

              <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.3em] text-[#94a3b8]">Mã VietQR</p>
                {qrImage ? (
                  <div className="mt-4 flex flex-col items-center gap-4">
                    <img
                      src={qrImage}
                      alt="Mã QR thanh toán"
                      className="h-80 w-80 rounded-3xl border border-[#E5E7EB] bg-white object-contain p-4"
                    />
                    {countdown > 0 ? <p className="text-xs text-[#374151]">Hết hạn sau {countdown}s</p> : null}
                    <div className="flex flex-col gap-2">
                      {downloadButtonProps ? (
                        <a
                          {...downloadButtonProps}
                          className="rounded-xl bg-primary px-5 py-2 text-center text-sm font-semibold text-white transition hover:bg-primary/90"
                        >
                          Tải xuống PNG
                        </a>
                      ) : null}
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-xl border border-[#E5E7EB] text-slate-900 hover:border-slate-400"
                        onClick={onRetry}
                        startIcon={<QrCode className="h-4 w-4" />}
                      >
                        Làm mới mã QR
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-[#374151]">Chưa có mã VietQR hiển thị.</p>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl border border-[#E5E7EB] bg-white text-slate-900 hover:border-slate-400"
              disabled={isLoading}
            >
              Đóng
            </Button>
            {!isLoading && error ? (
              <Button size="sm" onClick={onRetry} className="rounded-xl border border-[#E5E7EB] bg-white px-5 text-slate-900 hover:border-slate-400">
                Thử lại
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default TutorPayrollQrModal
