"use client"

import { useEffect, useMemo } from "react"
import { TriangleAlert } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation } from "@tanstack/react-query"

import { Button } from "@/src/component/ui/Button"
import AppLoader from "@/src/component/ui/AppLoader"
import { useAuth } from "@/src/hook/useAuth"
import { tokenToUser } from "@/src/lib/token"
import { getKeycloakLoginUrl } from "@/src/lib/keycloak"
import { signIn } from "@/src/redux/slices/reduce"
import type { BaseResponse } from "@/src/type/response"
import authService from "@/src/service/auth"
import { persistAccessTokenCookie } from "@/src/util/auth-cookie"

const DEFAULT_CALLBACK_ERROR = "Không thể xác thực tài khoản. Vui lòng thử lại."

const extractMessage = (error: unknown): string => {
  if (error && typeof error === "object" && "message" in error && error.message) {
    return String(error.message)
  }
  return DEFAULT_CALLBACK_ERROR
}

const AuthCallback = () => {
  const searchParams = useSearchParams()
  const code = searchParams.get("code")
  const router = useRouter()
  const { dispatch } = useAuth()
  const {
    mutate,
    isError,
    error,
  } = useMutation({
    mutationFn: (authCode: string) => authService.getToken(authCode),
    onSuccess: (res) => {
      const token = res?.data
      if (!token) {
        throw new Error(DEFAULT_CALLBACK_ERROR)
      }
      const user = tokenToUser(token.accessToken)
      dispatch(signIn({ user, accessToken: token.accessToken, refreshToken: token.refreshToken }))
      persistAccessTokenCookie(token.accessToken)

      const normalizedRole = user?.role?.toLowerCase()
      const roleCollection = Array.isArray(user?.roles)
        ? user.roles.map((role: string) => (typeof role === "string" ? role.toLowerCase() : ""))
        : []

      const isAdmin = normalizedRole === "admin" || roleCollection.includes("admin")
      const isFinance = normalizedRole === "finance" || roleCollection.includes("finance")
      const isSchedule = normalizedRole === "schedule" || roleCollection.includes("schedule")
      const isCustomer = normalizedRole === "customer" || roleCollection.includes("customer")
      const isAccount = normalizedRole === "account" || roleCollection.includes("account")
      const isTutor = normalizedRole === "tutor" || roleCollection.includes("tutor")

      if (isAdmin) {
        router.replace("/admin/cv-management")
        return
      }

      if (isFinance || isSchedule) {
        router.replace("/admin")
        return
      }

      if (isCustomer) {
        router.replace("/admin/supports")
        return
      }

      if (isAccount) {
        router.replace("/admin/accounts")
        return
      }

      if (isTutor) {
        router.replace("/tutor/home")
        return
      }

      router.replace("/home")
    },
  })

  useEffect(() => {
    if (!code) {
      return
    }
    mutate(code)
  }, [code, mutate])

  const errorMessage = useMemo(() => {
    if (!isError) {
      return null
    }
    if (error && typeof error === "object" && "response" in error) {
      const res = (error as { response?: { data?: BaseResponse<unknown> } }).response?.data
      if (res?.message) {
        return res.message
      }
    }
    return extractMessage(error)
  }, [error, isError])

  const handleRetry = () => {
    if (!code) {
      getKeycloakLoginUrl()
      return
    }
    mutate(code)
  }

  if (!isError) {
    return <AppLoader />
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-100">
      <div className="container mx-auto flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white/80 p-10 shadow-2xl shadow-orange-100 backdrop-blur">
          <div className="absolute inset-x-12 -top-24 h-48 rounded-full bg-gradient-to-b from-primary/30 to-transparent blur-3xl" aria-hidden="true" />
          <div className="relative z-[1] flex flex-col items-center space-y-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <TriangleAlert className="h-8 w-8 text-destructive" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-foreground">Đăng nhập không thành công</h1>
              <p className="text-sm text-muted-foreground">
                {errorMessage ?? DEFAULT_CALLBACK_ERROR}
              </p>
            </div>
            <div className="flex flex-col items-center space-y-3">
              <Button onClick={handleRetry} className="bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer">
                Thử lại đăng nhập
              </Button>
              <Button variant="link" className="cursor-pointer" onClick={() => router.replace("/home")}>Quay về trang chủ</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthCallback
