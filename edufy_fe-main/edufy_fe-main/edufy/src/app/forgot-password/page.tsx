"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { GraduationCap, Loader2, Mail, Send, XCircle } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { Card } from "@/src/component/ui/Card"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import { Separator } from "@/src/component/ui/Separator"
import { getKeycloakLoginUrl } from "@/src/lib/keycloak"
import type { MailType, SendOtpPayload } from "@/src/type/auth"
import authService from "@/src/service/auth"
import { extractServerMessage } from "@/src/util/error"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const messageStyles = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
const FORGOT_PASSWORD_TYPE: MailType = "FORGOT_PASSWORD"
const FORGOT_PASSWORD_EMAIL_KEY = "forgotPasswordEmail"
const FORGOT_PASSWORD_VERIFIED_KEY = "forgotPasswordOtpVerified"

const ForgotPasswordPage = () => {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [serverError, setServerError] = useState<string | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const sendOtpMutation = useMutation<string, unknown, SendOtpPayload>({
    mutationFn: async (payload) => authService.sendOtp(payload),
    onMutate: () => {
      setServerError(null)
    },
    onSuccess: () => {
      const normalizedEmail = email.trim().toLowerCase()
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(FORGOT_PASSWORD_EMAIL_KEY, normalizedEmail)
        window.sessionStorage.removeItem(FORGOT_PASSWORD_VERIFIED_KEY)
      }
      setIsSubmitted(true)
      setServerError(null)
      router.push(`/forgot-password/otp?email=${encodeURIComponent(normalizedEmail)}`)
    },
    onError: (error: unknown) => {
      const message = extractServerMessage(error)
      setServerError(message)
    },
  })

  const interactiveInputClass = useMemo(
    () => "hover:border-orange-400 focus-visible:border-orange-500 focus-visible:ring-orange-200",
    [],
  )

  const emailError = useMemo(() => {
    const trimmed = email.trim()
    if (!trimmed) {
      return "Vui lòng nhập email"
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      return "Email không hợp lệ"
    }
    return null
  }, [email])

  const handleSubmit = async () => {
    const trimmedEmail = email.trim()
    if (!trimmedEmail || emailError) {
      setIsSubmitted(true)
      return
    }

    const payload: SendOtpPayload = {
      email: trimmedEmail,
      type: FORGOT_PASSWORD_TYPE,
    }

    await sendOtpMutation.mutateAsync(payload)
  }

  const disableSubmit = sendOtpMutation.isPending

  return (
    <main className="min-h-screen">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-4 py-16 sm:px-6 lg:px-8">
        <Card className="w-full border border-border/70 bg-card/95 p-8 shadow-xl">
          <div className="mb-8 text-center space-y-4">
            <Link href="/" className="inline-flex items-center justify-center space-x-2">
              <GraduationCap className="h-10 w-10 text-primary" />
              <span className="text-3xl font-black text-primary font-montserrat">Edufy</span>
            </Link>
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-foreground">Quên mật khẩu</h2>
              <p className="text-muted-foreground">
                Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="hocvien@example.com"
                  className={`pl-10 ${interactiveInputClass}`}
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(isSubmitted && emailError)}
                  disabled={disableSubmit}
                />
              </div>
              {isSubmitted && emailError && <p className="text-sm text-destructive">{emailError}</p>}
            </div>

            {serverError && (
              <div className={`${messageStyles} bg-destructive/10 text-destructive`} role="alert">
                <XCircle className="h-4 w-4" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="flex justify-center">
              <Button
                type="button"
                className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground"
                onClick={handleSubmit}
                disabled={disableSubmit}
              >
                {disableSubmit ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang gửi...
                  </span>
                ) : (
                  <span className="inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Send className="h-4 w-4" />
                    Gửi mã OTP
                  </span>
                )}
              </Button>
            </div>
          </div>
          <Separator className="my-2" />
          <div className="space-y-3 text-center text-sm text-muted-foreground">
            <p>
              Đã nhớ mật khẩu? {" "}
              <Button
                type="button"
                variant="link"
                className="p-0 text-primary hover:text-primary/90 cursor-pointer"
                onClick={() => getKeycloakLoginUrl()}
              >
                Đăng nhập ngay
              </Button>
            </p>
          </div>
        </Card>
      </div>
    </main>
  )
}

export default ForgotPasswordPage
