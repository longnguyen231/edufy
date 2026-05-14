"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { CheckCircle2, Eye, EyeOff, GraduationCap, Loader2, Lock, XCircle } from "lucide-react"
import { Button } from "@/src/component/ui/Button"
import { Card } from "@/src/component/ui/Card"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import { Separator } from "@/src/component/ui/Separator"
import { getKeycloakLoginUrl } from "@/src/lib/keycloak"
import type { ResetPasswordPayload } from "@/src/type/auth"
import authService from "@/src/service/auth"

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/
const messageStyles = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm"
const FORGOT_PASSWORD_EMAIL_KEY = "forgotPasswordEmail"
const FORGOT_PASSWORD_VERIFIED_KEY = "forgotPasswordOtpVerified"

const ForgotPasswordResetPage = () => {
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const redirectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }
    const storedEmail = window.sessionStorage.getItem(FORGOT_PASSWORD_EMAIL_KEY)
    const verified = window.sessionStorage.getItem(FORGOT_PASSWORD_VERIFIED_KEY)

    if (!storedEmail || verified !== "true") {
      router.replace("/forgot-password")
      return
    }

    setEmail(storedEmail)
  }, [router])

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current)
      }
    }
  }, [])

  const interactiveInputClass = useMemo(
    () => "hover:border-orange-400 focus-visible:border-orange-500 focus-visible:ring-orange-200",
    [],
  )

  const passwordError = useMemo(() => {
    if (!password) {
      return "Vui lòng nhập mật khẩu mới"
    }
    if (!PASSWORD_REGEX.test(password)) {
      return "Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt"
    }
    return null
  }, [password])

  const confirmPasswordError = useMemo(() => {
    if (!confirmPassword) {
      return "Vui lòng xác nhận mật khẩu"
    }
    if (confirmPassword !== password) {
      return "Mật khẩu và xác nhận không trùng khớp"
    }
    return null
  }, [confirmPassword, password])

  const mutation = useMutation<string, unknown, ResetPasswordPayload>({
    mutationFn: async (payload) => authService.resetPassword(payload),
    onMutate: () => {
      setServerError(null)
      setSuccessMessage(null)
    },
    onSuccess: (message) => {
      setSuccessMessage(message || "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.")
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(FORGOT_PASSWORD_EMAIL_KEY)
        window.sessionStorage.removeItem(FORGOT_PASSWORD_VERIFIED_KEY)
      }
      redirectTimeoutRef.current = setTimeout(() => {
        getKeycloakLoginUrl()
      }, 2000)
    },
    onError: (error: unknown) => {
      if (error instanceof Error && error.message) {
        setServerError(error.message)
      } else {
        setServerError("Không thể đặt lại mật khẩu. Vui lòng thử lại sau.")
      }
    },
  })

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)

    if (!email) {
      router.replace("/forgot-password")
      return
    }

    if (passwordError || confirmPasswordError) {
      return
    }

    const payload: ResetPasswordPayload = {
      email,
      password,
    }

    await mutation.mutateAsync(payload)
  }

  if (!email) {
    return null
  }

  return (
    <main className="w-full max-w-3xl mx-auto">
      <Card className="p-8 bg-card/90 backdrop-blur border border-border shadow-xl">
        <div className="mb-8 text-center space-y-4">
          <Link href="/" className="inline-flex items-center justify-center space-x-2">
            <GraduationCap className="h-10 w-10 text-primary" />
            <span className="text-3xl font-black text-primary font-montserrat">Edufy</span>
          </Link>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-foreground">Đặt lại mật khẩu</h1>
            <p className="text-muted-foreground">
              Nhập mật khẩu mới cho tài khoản <span className="text-primary font-medium">{email}</span>.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu mới</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Nhập mật khẩu mạnh"
                className={`pl-10 pr-10 ${interactiveInputClass}`}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(submitted && passwordError)}
                disabled={mutation.isPending}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              Mật khẩu phải có tối thiểu 8 ký tự và bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
            </p>
            {submitted && passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Nhập lại mật khẩu"
                className={`pl-10 pr-10 ${interactiveInputClass}`}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                aria-invalid={Boolean(submitted && confirmPasswordError)}
                disabled={mutation.isPending}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showConfirmPassword ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {submitted && confirmPasswordError && (
              <p className="text-sm text-destructive">{confirmPasswordError}</p>
            )}
          </div>

          {serverError && (
            <div className={`${messageStyles} bg-destructive/10 text-destructive`} role="alert">
              <XCircle className="h-4 w-4" />
              <span>{serverError}</span>
            </div>
          )}

          {successMessage && (
            <div className={`${messageStyles} bg-emerald-100 text-emerald-700`} role="status">
              <CheckCircle2 className="h-4 w-4" />
              <span>{successMessage}</span>
            </div>
          )}

          <Button
            type="submit"
            className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang đặt lại...
              </span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <Lock className="h-4 w-4" />
                Lưu mật khẩu mới
              </span>
            )}
          </Button>
        </form>

        <Separator className="my-8" />
        <div className="text-center text-sm text-muted-foreground">
          <p>
            Nhớ lại mật khẩu? {" "}
            <Link href="/register" className="text-primary hover:underline font-medium">
              Quay lại đăng ký
            </Link>
          </p>
        </div>
      </Card>
    </main>
  )
}

export default ForgotPasswordResetPage
