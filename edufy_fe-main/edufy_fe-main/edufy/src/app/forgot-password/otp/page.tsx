"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { CheckCircle2, Clock, GraduationCap, Loader2, LockKeyhole, RefreshCw, XCircle } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { Card } from "@/src/component/ui/Card"
import { Input } from "@/src/component/ui/Input"
import { Separator } from "@/src/component/ui/Separator"
import type { MailType, SendOtpPayload, VerifyOtpCodePayload } from "@/src/type/auth"
import authService from "@/src/service/auth"
import { extractServerMessage } from "@/src/util/error"

const OTP_LENGTH = 6
const RESEND_COOLDOWN_SECONDS = 10
const messageStyles = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
const FORGOT_PASSWORD_TYPE: MailType = "FORGOT_PASSWORD"
const FORGOT_PASSWORD_EMAIL_KEY = "forgotPasswordEmail"
const FORGOT_PASSWORD_VERIFIED_KEY = "forgotPasswordOtpVerified"

const createInitialOtpValues = () => Array.from({ length: OTP_LENGTH }, () => "")

const normalizeEmail = (email: string | null) => email?.trim().toLowerCase() ?? null

const ForgotPasswordOtpPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailFromQuery = normalizeEmail(searchParams.get("email"))

  const [email, setEmail] = useState<string | null>(null)
  const [otpDigits, setOtpDigits] = useState<string[]>(() => createInitialOtpValues())
  const [serverError, setServerError] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [verifySuccessMessage, setVerifySuccessMessage] = useState<string | null>(null)

  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const otpValue = useMemo(() => otpDigits.join(""), [otpDigits])
  const isOtpComplete = otpValue.length === OTP_LENGTH

  const focusInput = useCallback((index: number) => {
    if (typeof window === "undefined") {
      return
    }
    const clampedIndex = Math.max(0, Math.min(index, OTP_LENGTH - 1))
    const input = document.getElementById(`forgot-otp-digit-${clampedIndex}`) as HTMLInputElement | null
    if (input) {
      input.focus()
      input.select()
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }
    const storedEmail = normalizeEmail(window.sessionStorage.getItem(FORGOT_PASSWORD_EMAIL_KEY))

    if (!storedEmail) {
      router.replace("/forgot-password")
      return
    }

    if (emailFromQuery && storedEmail !== emailFromQuery) {
      router.replace("/forgot-password")
      return
    }

    setEmail(storedEmail)
    focusInput(0)
  }, [emailFromQuery, focusInput, router])

  useEffect(() => {
    if (resendCooldown <= 0) {
      return
    }
    const intervalId = window.setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [resendCooldown])

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [])

  const handleDigitChange = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value.replace(/\D/g, "")
    if (!rawValue) {
      setOtpDigits((prev) => {
        const next = [...prev]
        next[index] = ""
        return next
      })
      return
    }

    const firstDigit = rawValue.charAt(0)
    setOtpDigits((prev) => {
      const next = [...prev]
      next[index] = firstDigit
      return next
    })

    if (index < OTP_LENGTH - 1) {
      focusInput(index + 1)
    }
  }

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      if (otpDigits[index]) {
        setOtpDigits((prev) => {
          const next = [...prev]
          next[index] = ""
          return next
        })
        return
      }

      if (index > 0) {
        focusInput(index - 1)
      }
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault()
      focusInput(index - 1)
    }

    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault()
      focusInput(index + 1)
    }
  }

  const handleOtpPaste = (index: number) => (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "")
    if (!pasted) {
      return
    }

    const digits = pasted.slice(0, OTP_LENGTH - index).split("")
    setOtpDigits((prev) => {
      const next = [...prev]
      digits.forEach((digit, offset) => {
        next[index + offset] = digit
      })
      return next
    })

    const targetIndex = Math.min(index + digits.length, OTP_LENGTH - 1)
    focusInput(targetIndex)
  }

  const verifyMutation = useMutation<string, unknown, VerifyOtpCodePayload>({
    mutationFn: async (payload) => authService.verifyOtpCode(payload),
    onMutate: () => {
      setServerError(null)
      setVerifySuccessMessage(null)
    },
    onSuccess: (message) => {
      const feedback = message || "Xác minh thành công. Đang chuyển hướng..."
      setVerifySuccessMessage(feedback)
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(FORGOT_PASSWORD_VERIFIED_KEY, "true")
      }
      redirectTimeoutRef.current = setTimeout(() => {
        router.replace("/forgot-password/reset")
      }, 1200)
    },
    onError: (error: unknown) => {
      setServerError(extractServerMessage(error))
    },
  })

  const resendMutation = useMutation<string, unknown, SendOtpPayload>({
    mutationFn: async (payload) => authService.sendOtp(payload),
    onMutate: () => {
      setServerError(null)
    },
    onSuccess: () => {
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
    },
    onError: (error: unknown) => {
      setServerError(extractServerMessage(error))
    },
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!email) {
      router.replace("/forgot-password")
      return
    }
    if (!isOtpComplete) {
      setServerError("Vui lòng nhập đầy đủ mã OTP gồm 6 ký tự.")
      return
    }

    const payload: VerifyOtpCodePayload = {
      email,
      code: otpValue,
      type: FORGOT_PASSWORD_TYPE,
    }

    await verifyMutation.mutateAsync(payload)
  }

  const handleResendOtp = () => {
    if (!email || resendCooldown > 0) {
      return
    }
    const payload: SendOtpPayload = {
      email,
      type: FORGOT_PASSWORD_TYPE,
    }
    resendMutation.mutate(payload)
  }

  const isVerifying = verifyMutation.isPending
  const isResending = resendMutation.isPending
  const disableResend = resendCooldown > 0 || isResending

  if (!email) {
    return null
  }

  return (
    <main className="w-full max-w-xl mx-auto">
      <Card className="p-8 bg-card/90 backdrop-blur border border-border shadow-xl">
        <div className="mb-8 text-center space-y-4">
          <Link href="/" className="inline-flex items-center justify-center space-x-2">
            <GraduationCap className="h-10 w-10 text-primary" />
            <span className="text-3xl font-black text-primary font-montserrat">Edufy</span>
          </Link>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Nhập mã xác nhận</h1>
            <p className="text-muted-foreground">
              Mã OTP đã được gửi đến email <span className="text-primary font-medium">{email}</span>. Vui lòng nhập mã gồm 6 ký tự để tiếp tục.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center justify-center gap-3">
            {otpDigits.map((digit, index) => (
              <div key={index} className="relative">
                <Input
                  id={`forgot-otp-digit-${index}`}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  className="w-14 h-14 text-center text-2xl font-semibold tracking-widest"
                  value={digit}
                  onChange={handleDigitChange(index)}
                  onKeyDown={handleKeyDown(index)}
                  onPaste={handleOtpPaste(index)}
                  aria-label={`OTP digit ${index + 1}`}
                  disabled={isVerifying}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center gap-2">
            <Button
              type="submit"
              className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={!isOtpComplete || isVerifying}
            >
              {isVerifying ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang xác minh...
                </span>
              ) : (
                <span className="inline-flex items-center gap-2">
                  <LockKeyhole className="h-4 w-4" />
                  Xác minh mã OTP
                </span>
              )}
            </Button>

            <button
              type="button"
              className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-2"
              onClick={handleResendOtp}
              disabled={disableResend}
            >
              <RefreshCw className="h-4 w-4" />
              {disableResend ? `Gửi lại sau ${resendCooldown}s` : "Gửi lại mã OTP"}
            </button>
            {isResending && (
              <span className="text-xs text-muted-foreground inline-flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" />
                Đang gửi lại mã...
              </span>
            )}
          </div>
        </form>

        <div className="space-y-3 mt-6">
          {serverError && (
            <div className={`${messageStyles} bg-destructive/10 text-destructive`} role="alert">
              <XCircle className="h-4 w-4" />
              <span>{serverError}</span>
            </div>
          )}

          {verifySuccessMessage && (
            <div className={`${messageStyles} bg-emerald-100 text-emerald-700`} role="status">
              <CheckCircle2 className="h-4 w-4" />
              <span>{verifySuccessMessage}</span>
            </div>
          )}

          {!serverError && resendCooldown > 0 && !isResending && (
            <div className={`${messageStyles} bg-muted text-muted-foreground`} role="status">
              <Clock className="h-4 w-4" />
              <span>Vui lòng chờ {resendCooldown}s trước khi gửi lại mã.</span>
            </div>
          )}
        </div>

        <Separator className="my-8" />
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Nhập sai email? {" "}
            <button
              type="button"
              onClick={() => router.replace("/forgot-password")}
              className="text-primary hover:underline font-medium"
            >
              Quay lại nhập email
            </button>
          </p>
        </div>
      </Card>
    </main>
  )
}

export default ForgotPasswordOtpPage
